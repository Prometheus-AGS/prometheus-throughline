#!/usr/bin/env node
import {readdirSync, realpathSync} from 'node:fs';
import {basename, dirname, isAbsolute, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha} from './confirmation.mjs';
import {invariant, ownedPath, parse, readBytes, schemaFile, validate} from './lifecycle-store.mjs';
import {load as loadYaml, JSON_SCHEMA} from '../vendor/js-yaml-4.3.2/js-yaml.mjs';
import {intakeWorkflow} from './workflow-intake.mjs';

const expectedVersion = {openspec:'2.1.1', speckit:'1.4.5'};
const atom = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = {type:'string', minLength:1, maxLength:1024};
const digest = {type:'string', pattern:'^[0-9a-f]{64}$'};
const required = ['version','source','projectKey','subject','workspace','origin','decisionRecord','scenes','after'];
const baseFields = {version:{const:1}, projectKey:digest, subject:text, workspace:text,
  origin:schemaFile('workflow-intake').properties.origin, decisionRecord:digest,
  scenes:{type:'object',additionalProperties:true}, after:text, proof:text, signature:text};
// v1.4.5 implementation template, including the three native invocation notes
// inserted by Spec Kit's SkillsIntegration when rendering the command.
const hookSectionDigests = new Set([
  'f8fea921efbf03d58785a2228faf4391fd1a7897cb73ba1d3b6e8a316b431e8f',
  'b9a5683327d0bb435730a6c9637ba4b52218af71c7fd64436f4224432e87e86e',
  'c5aa9085d5c411950f716bfd3212a4b342dd4b622a2ea591049700c7ed3c613c',
  '43bdf00055972687e407d5e84f62a70320ce40e395844d5cfdd2212ebecb8f00',
]);
const deferred = detail => ({version:1, disposition:'deferred', detail});
const usage = 'host-finalize PROJECT openspec|speckit SELECTION.json HOST-METADATA [--verifier PUBLIC.pem] [--manual-evidence | --after-implement FEATURE-ID]';

function flags(args) {
  const result = {manual:false};
  while (args.length) {
    const name = args.shift();
    if (name === '--manual-evidence' && !result.manual) result.manual = true;
    else if (name === '--after-implement' && !result.feature && args[0] && atom.test(args[0])) result.feature = args.shift();
    else if (name === '--verifier' && !result.verifier && args[0] && !args[0].startsWith('--')) result.verifier = args.shift();
    else throw Error(usage);
  }
  invariant(!(result.manual && result.feature),usage);
  return result;
}

function installationVersion(source, file) {
  invariant(isAbsolute(file),'Select absolute installed host package metadata independently of selection JSON');
  const path = realpathSync(file);
  const bytes = readBytes(path);
  if (source === 'openspec') {
    const pkg = parse(bytes);
    invariant(basename(path) === 'package.json' && pkg.name === '@fission-ai/openspec','Expected installed OpenSpec package.json');
    validate(text,pkg.version,'OpenSpec version');
    return pkg.version;
  }
  invariant(basename(path) === 'METADATA' && /^specify_cli-.+\.dist-info$/i.test(basename(dirname(path))),
    'Expected installed specify_cli distribution METADATA');
  const headers = bytes.toString('utf8').split(/\r?\n\r?\n/,1)[0].split(/\r?\n/);
  const names = headers.filter(line => /^Name:/i.test(line));
  const versions = headers.filter(line => /^Version:/i.test(line));
  invariant(names.length === 1 && /^Name:\s*specify[-_]cli\s*$/i.test(names[0]) && versions.length === 1,'Unrecognized specify-cli package metadata');
  const version = versions[0].slice('Version:'.length).trim();
  validate(text,version,'Spec Kit version');
  return version;
}

const read = (root,name) => readBytes(ownedPath(root,name));
function specKitTemplate(root,selection) {
  if (!selection.template || !selection.integration) return {matches:false,detail:'No generated implementation template selected'};
  invariant(atom.test(selection.integration),'Use the installed integration ID');
  try {
    const options = parse(read(root,'.specify/init-options.json'));
    const manifest = parse(read(root,'.specify/integrations/'+selection.integration+'.manifest.json'));
    const bytes = read(root,selection.template);
    const templateDigest = sha(bytes);
    const body = bytes.toString('utf8').replaceAll('\r\n','\n');
    const section = /^## Mandatory Post-Execution Hooks\n[\s\S]*?(?=^## Completion Report\s*$)/m.exec(body)?.[0];
    const matches = (options.integration || options.ai) === selection.integration &&
      options.speckit_version === expectedVersion.speckit && manifest.integration === selection.integration &&
      manifest.version === expectedVersion.speckit && manifest.files?.[selection.template] === templateDigest &&
      !manifest.recovered_files?.includes(selection.template) && !!section && hookSectionDigests.has(sha(section));
    return {matches,detail:matches?'Matching generated implementation template':'Template version, manifest or post-implementation hook section differs',
      version:manifest.version, template:selection.template, templateDigest};
  } catch (error) {
    if (error.code === 'ENOENT') return {matches:false,detail:'Installed template or its Spec Kit project metadata is missing'};
    throw error;
  }
}

function activePostHook(config) {
  // Spec Kit emits ordinary mappings and sequences. An inherited merge key
  // would be interpreted differently by its YAML 1.1 reader.
  const mapping = value => value !== null && typeof value === 'object' &&
    !Array.isArray(value) && !Object.hasOwn(value,'<<');
  if (!mapping(config) || !mapping(config.hooks)) return false;
  let found = 0;
  for (const [event,entries] of Object.entries(config.hooks)) {
    if (!Array.isArray(entries)) return false;
    for (const entry of entries) {
      if (!mapping(entry)) return false;
      if (entry.extension !== 'throughline' && entry.command !== 'speckit.throughline.finalize') continue;
      if (event !== 'after_implement' || entry.extension !== 'throughline' ||
          entry.command !== 'speckit.throughline.finalize' || entry.optional !== false ||
          (Object.hasOwn(entry,'enabled') && entry.enabled !== true) ||
          (entry.condition !== undefined && entry.condition !== null && entry.condition !== '')) return false;
      found++;
    }
  }
  return found === 1;
}

function enabledHook(root,selection) {
  if (!selection.hookConfigDigest) return false;
  try {
    const registry = parse(read(root,'.specify/extensions/.registry'));
    const extension = registry.extensions?.throughline;
    if (registry.schema_version !== '1.0' || extension?.version !== '1.0.0' || extension.enabled !== true) return false;
    const bytes = readBytes(ownedPath(root,'.specify/extensions.yml'),256_000);
    if (sha(bytes) !== selection.hookConfigDigest) return false;
    const config = loadYaml(new TextDecoder('utf-8',{fatal:true}).decode(bytes),{
      schema:JSON_SCHEMA, maxDepth:32, maxTotalMergeKeys:0,
    });
    return activePostHook(config);
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

// Only source Markdown headings and task rows can identify work. Ignore example
// code and HTML comments in host templates.
function lines(bytes) {
  const body = new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/<!--[\s\S]*?(?:-->|$)/g,'');
  const result=[];
  let fence;
  for (const line of body.split(/\r?\n/)) {
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (delimiter && delimiter[1][0] === fence[0] && delimiter[1].length >= fence.length && !delimiter[2].trim()) fence=undefined;
    } else if (delimiter) fence=delimiter[1];
    else result.push(line);
  }
  return result;
}

function snapshot(root) {
  const files = [];
  return {files, load(name) {
    const bytes=read(root,name);
    files.push({path:name,sha256:sha(bytes)});
    return lines(bytes);
  }};
}

function addReference(references,id) {
  invariant(!references.has(id),'Ambiguous host reference: '+id);
  references.add(id);
}

function taskRows(lines) {
  return lines.filter(line=>/^\s*[-*] \[[ xX]\]\s+/.test(line));
}

function openSpecArchive(root,selection,snap) {
  const match = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(selection.subject);
  invariant(match,'Select one dated OpenSpec archive directory name');
  const archive = 'openspec/changes/archive/'+selection.subject;
  const caps = readdirSync(ownedPath(root,archive+'/specs')).sort();
  invariant(caps.length>0 && caps.length<=256,'Expected 1–256 archived capability directories');
  const references = new Set();
  for (const cap of caps) {
    invariant(atom.test(cap),'Unrecognized archived capability name');
    let requirement;
    for (const line of snap.load(archive+'/specs/'+cap+'/spec.md')) {
      if (/^#{1,3}\s/.test(line)) requirement = /^### Requirement:\s*(.+?)\s*$/.exec(line)?.[1];
      const scenario = /^#### Scenario:\s*(.+?)\s*$/.exec(line)?.[1];
      if (requirement && scenario) addReference(references,[cap,requirement,scenario].join(' / '));
    }
  }
  let tasks = [];
  try { tasks=taskRows(snap.load(archive+'/tasks.md')); }
  catch (error) { if (error.code!=='ENOENT') throw error; }
  return {subjectPath:archive,runId:selection.subject,phaseId:match[2],references,tasks};
}

function specKitFeature(selection,snap) {
  invariant(atom.test(selection.subject),'Select the feature directory name under specs/');
  const feature = 'specs/'+selection.subject;
  const references = new Set();
  for (const line of snap.load(feature+'/spec.md')) {
    const match = /^### User Story (\d+)\s+[-–—:]\s*\S/.exec(line);
    if (match) addReference(references,'US'+match[1]);
  }
  snap.load(feature+'/plan.md');
  const tasks=taskRows(snap.load(feature+'/tasks.md'));
  invariant(tasks.length,'No recognized Spec Kit task rows in selected feature');
  for (const ref of Object.values(selection.scenes)) {
    invariant(tasks.some(task=>task.includes('['+ref+']')),'No selected feature task references '+ref);
  }
  return {subjectPath:feature,runId:selection.subject,phaseId:selection.subject,references,tasks};
}

export async function finalizeHost(args) {
  const [project,source,selectionFile,metadata,...rest]=args;
  invariant(project && Object.hasOwn(expectedVersion,source) && selectionFile && metadata,usage);
  const opts=flags(rest);
  invariant(!opts.feature || source==='speckit','Only Spec Kit supports after_implement');
  const root=realpathSync(project);
  const selection=parse(read(root,selectionFile));
  const properties = {...baseFields,source:{const:source}};
  if (source==='speckit') Object.assign(properties,{integration:text,template:text,hookConfigDigest:digest});
  validate({type:'object',properties,required},selection,'host selection');
  invariant(selection.projectKey===sha(root),'Selection belongs to a different project');
  const mapping=Object.entries(selection.scenes).sort(([a],[b])=>a<b?-1:a>b?1:0);
  invariant(mapping.length>0 && mapping.length<=256,'Map 1–256 Origin scenes to selected host references');
  for (const [scene,reference] of mapping) {validate(text,scene,'scene ID'); validate(text,reference,'host reference');}
  const version=installationVersion(source,metadata);
  const template=source==='speckit'?specKitTemplate(root,selection):undefined;
  const compatibility={source,version,expected:expectedVersion[source],template};
  if ((version!==expectedVersion[source] || template?.matches===false) && !opts.manual) {
    return {...deferred('Combination outside the pinned adapter target. Review the selected source and explicitly use --manual-evidence for a recognized format.'),compatibility};
  }
  if (opts.feature && (selection.subject!==opts.feature || !enabledHook(root,selection))) {
    return {...deferred('Select the actual completed feature and the reviewed, enabled Spec Kit after_implement registration'),compatibility};
  }
  const snap=snapshot(root);
  let observed, origin;
  try {
    observed=source==='openspec'?openSpecArchive(root,selection,snap):specKitFeature(selection,snap);
    const workspace=selection.workspace==='.'?root:ownedPath(root,selection.workspace);
    const before=read(workspace,'before.json');
    invariant(sha(before)===selection.origin.digest,'Selected Origin digest changed');
    origin=parse(before);
    validate(schemaFile('before'),origin,'selected Origin');
  } catch (error) {
    if (error.code==='ENOENT') return {...deferred('Select an existing archived change or feature and a story workspace with before.json'),compatibility};
    throw error;
  }
  const sceneIds=new Set(origin.scenes.map(scene=>scene.id));
  invariant(sceneIds.size===mapping.length && mapping.every(([scene])=>sceneIds.has(scene)),
    'Map every selected Origin scene exactly once');
  for (const [,ref] of mapping) invariant(observed.references.has(ref),'Missing source scenario or story: '+ref);
  const unchecked=observed.tasks.filter(line=>/^\s*[-*] \[ \]/.test(line));
  const scopeGaps=unchecked.length?[unchecked.length+' unfinished host task(s) in '+observed.subjectPath]:[];
  const sourceBytes=Buffer.from(JSON.stringify({version:1,source,subject:observed.subjectPath,compatibility,
    files:snap.files,scenes:Object.fromEntries(mapping)}));
  const host={projectId:selection.projectKey,runId:observed.runId,phaseId:observed.phaseId,
    closureKey:sha(sourceBytes),disposition:scopeGaps.length?'partial':'completed',scopeGaps,sourceDigest:sha(sourceBytes)};
  const {workspace,decisionRecord,after}=selection;
  const request={version:1,source,projectKey:selection.projectKey,workspace,origin:selection.origin,decisionRecord,after,host};
  if (selection.proof!==undefined) request.proof=selection.proof;
  if (selection.signature!==undefined) request.signature=selection.signature;
  const receipt=await intakeWorkflow({project:root,source,request,verifier:opts.verifier,hostObservation:{host,sourceBytes}});
  return {...receipt,compatibility};
}

if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const receipt=await finalizeHost(process.argv.slice(2));
    console.log(JSON.stringify(receipt,null,2));
    if (receipt.disposition==='deferred') process.exitCode=3;
  } catch (error) { console.error(JSON.stringify({error:error.message})); process.exitCode=2; }
}
