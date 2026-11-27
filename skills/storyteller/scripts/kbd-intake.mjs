import {spawnSync} from 'node:child_process';
import {lstatSync, realpathSync} from 'node:fs';
import {dirname, isAbsolute, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha} from './confirmation.mjs';
import {invariant, ownedPath, parse, readBytes, schemaFile, validate} from './lifecycle-store.mjs';
import {intakeWorkflow} from './workflow-intake.mjs';
import {inside, roots} from '../../project-wiring/scripts/files.mjs';

const string = {type:'string', minLength:1, maxLength:4096};
const digest = {type:'string', pattern:'^[a-f0-9]{64}$'};
const closed = (properties, required = Object.keys(properties)) =>
  ({type:'object', properties, required, additionalProperties:false});
const observerSchema = closed({verifierPath:string, verifierSha256:digest, closeEvidence:string,
  runRef:string, admissionRef:string});
const bindingFields = {schema:{const:'throughline.kbd-intake/v1'}, projectRoot:string, projectId:string,
  runId:string, phaseId:string, contractDigest:digest, kbdPath:string, kbdSha256:digest,
  workspace:string, origin:schemaFile('workflow-intake').properties.origin, decisionRecord:digest, request:string};
const bindingSchema = closed({...bindingFields, dataDir:string, observer:observerSchema},Object.keys(bindingFields));
const packetSchema = closed({after:string, proof:string, signature:string},['after']);
const deferred = detail => ({version:1, disposition:'deferred', detail});

function checkOwnerPath(file) {
  if (typeof process.getuid !== 'function') return;
  for (let path=file;;path=dirname(path)) {
    const st=lstatSync(path);
    const protectedParent = path !== file && st.isDirectory() && st.uid === 0 && (st.mode & 0o1000);
    invariant((st.uid === process.getuid() || st.uid === 0) && (!(st.mode & 0o022) || protectedParent),
      'Operator-selected file or ancestor is writable by another account: '+path);
    if (dirname(path) === path) break;
  }
}

function pinnedFile(project, path, digest, maxSize) {
  invariant(isAbsolute(path) && realpathSync(path) === path && !inside(project,path),
    'Select a canonical operator-controlled file outside the project');
  checkOwnerPath(path);
  invariant(sha(readBytes(path,maxSize)) === digest,'Operator-selected file digest changed: '+path);
  return path;
}

function readBinding(root, home, phaseId) {
  const file = join(home,'.throughline','kbd-intake',sha(root),sha(phaseId)+'.json');
  invariant(realpathSync(file) === file,'Unsafe operator KBD binding path');
  checkOwnerPath(file);
  invariant(lstatSync(file).nlink === 1,'Operator binding must not be hard linked');
  const binding = parse(readBytes(file,64_000));
  validate(bindingSchema,binding,'operator KBD binding');
  invariant(binding.projectRoot === root && binding.phaseId === phaseId,'Wrong project or phase in operator binding');
  return binding;
}

function readStatus(root, home, binding) {
  const manifest = parse(readBytes(ownedPath(root,'.prometheus/project.json')));
  invariant(manifest.projectId === binding.projectId,'Project manifest identity differs from binding');
  invariant(lstatSync(ownedPath(root,'.kbd-orchestrator')).isDirectory(),'Select the KBD project root itself');
  const exe = pinnedFile(root,binding.kbdPath,binding.kbdSha256,256_000_000);
  const env = process.platform === 'win32'
    ? {USERPROFILE:home, HOME:home, SystemRoot:process.env.SystemRoot, PATH:join(process.env.SystemRoot,'System32')}
    : {HOME:home, PATH:'/usr/bin:/bin:/usr/sbin:/sbin'};
  if (binding.dataDir) {
    const dir = binding.dataDir;
    invariant(isAbsolute(dir) && realpathSync(dir) === dir && !inside(root,dir) &&
      lstatSync(dir).isDirectory(),'Select a canonical external KBD data directory');
    checkOwnerPath(dir);
    env.PROMETHEUS_DATA_DIR = dir;
  }
  const result = spawnSync(exe,['kbd','--path',root,'status','--json'],{cwd:home, env,
    timeout:15_000, maxBuffer:16_000_000, shell:false, windowsHide:true});
  if (result.error) throw result.error;
  invariant(result.status === 0,'Local canonical KBD status read failed');
  const status = parse(result.stdout);
  invariant(status.readSource === 'local' && status.schemaVersion === '2' &&
    status.projectId === binding.projectId && status.runId === binding.runId,'KBD source, project or run differs from binding');
  return status;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
}

function observe(status, binding, key) {
  const phases = status.phaseClosure?.phases;
  const phase = phases && Object.hasOwn(phases,binding.phaseId) ? phases[binding.phaseId] : undefined;
  const terminal = phase?.terminal;
  if (!terminal) return deferred('Phase has no committed terminal disposition; inspect canonical KBD status');
  invariant(terminal.closureKey === key && terminal.runId === binding.runId &&
    terminal.contractDigest === binding.contractDigest && phase.binding?.contractDigest === binding.contractDigest,
    'Terminal closure key, run or adopted contract differs from selection');
  validate(digest,terminal.evidenceDigest,'terminal evidence digest');
  const disposition = new Map([['pass','completed'],['unmet','unmet'],['superseded','superseded']]).get(terminal.disposition);
  invariant(disposition,'Unsupported terminal disposition');
  const scopeGaps = [];
  for (const w of terminal.operatorExit?.withdrawn ?? []) scopeGaps.push('Withdrawn '+w.kind+' '+w.id+' to '+w.destination);
  for (const limit of terminal.operatorExit?.limits ?? []) scopeGaps.push('Operator exit limit: '+limit);
  if (terminal.disposition === 'pass' && terminal.admissionVersion !== 2)
    scopeGaps.push('Closure lacks recognized KBD v2 evidence admission');
  const sourceBytes = Buffer.from(JSON.stringify(canonical({projectId:status.projectId,phaseId:binding.phaseId,terminal})));
  const host = {projectId:status.projectId,runId:terminal.runId,phaseId:binding.phaseId,closureKey:key,
    disposition,scopeGaps,sourceDigest:sha(sourceBytes)};
  return {host, sourceBytes};
}

export async function runKbdIntake(args) {
  const [projectFlag,root,phaseFlag,phaseId,keyFlag,key] = args;
  invariant(args.length === 6 && projectFlag === '--project-root' && phaseFlag === '--phase-id' &&
    keyFlag === '--closure-key' && isAbsolute(root) && realpathSync(root) === root,
    'Use --project-root CANONICAL_ROOT --phase-id PHASE --closure-key KEY');
  validate(string,phaseId,'phase id');
  validate(digest,key,'closure key');
  const {home} = roots(root);
  let binding;
  try { binding = readBinding(root,home,phaseId); }
  catch (error) {
    if (error.code === 'ENOENT') return deferred('Supply operator binding at '+join(home,'.throughline','kbd-intake',sha(root),sha(phaseId)+'.json'));
    throw error;
  }
  const status = readStatus(root,home,binding);
  const observation = observe(status,binding,key);
  if (observation.disposition === 'deferred') return observation;
  let packet;
  try { packet = parse(readBytes(ownedPath(root,binding.request),64_000)); }
  catch (error) {
    if (error.code === 'ENOENT') return deferred('Supply the selected project request: '+binding.request);
    throw error;
  }
  validate(packetSchema,packet,'KBD story evidence selection');
  let verifier;
  if (packet.proof || packet.signature) {
    invariant(packet.proof && packet.signature,'Supply proof and detached signature together');
    const selected = binding.observer;
    invariant(selected,'Observer selection missing in operator binding');
    verifier = pinnedFile(root,selected.verifierPath,selected.verifierSha256,16_384);
    const evidence = readBytes(ownedPath(root,selected.closeEvidence),16_000_000);
    const closure = status.phaseClosure.phases[phaseId].terminal;
    invariant(sha(evidence) === closure.evidenceDigest,'Evidence file differs from committed KBD evidence');
    const boundary = parse(evidence).throughlineBoundary;
    invariant(boundary?.runRef === selected.runRef && boundary?.admissionRef === selected.admissionRef,
      'Canonical close evidence does not bind the selected VLBV run and admission');
    observation.runRef = boundary.runRef;
    observation.admissionRef = boundary.admissionRef;
  }
  const request = {version:1,source:'kbd',projectKey:sha(root),workspace:binding.workspace,host:observation.host,
    origin:binding.origin,decisionRecord:binding.decisionRecord,...packet};
  return intakeWorkflow({project:root,source:'kbd',request,verifier,hostObservation:observation});
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const receipt = await runKbdIntake(process.argv.slice(2));
    console.log(JSON.stringify(receipt));
    if (receipt.disposition === 'deferred') process.exitCode = 3;
  } catch (error) { console.error(JSON.stringify({error:error.message})); process.exitCode = 2; }
}
