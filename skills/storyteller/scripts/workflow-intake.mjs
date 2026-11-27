#!/usr/bin/env node
import {realpathSync} from 'node:fs';
import {isAbsolute,relative,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {confirmationStatus,openWorkspace,sha} from './confirmation.mjs';
import {outcome} from './lifecycle-evidence.mjs';
import {commitLifecycle} from './lifecycle.mjs';
import {invariant,ledger,ownedPath,parse,readBytes,schemaFile,validate} from './lifecycle-store.mjs';

const sources=['kbd','openspec','speckit'];
const usage='Select project and source: workflow-intake PROJECT kbd|openspec|speckit REQUEST.json [VERIFIER-PUBLIC.pem]';
const deferred=detail=>({version:1,disposition:'deferred',detail});
const hashParts=(...parts)=>sha(JSON.stringify(parts));

function receipt(disposition,entry) {
  const {status,gaps,workflow}=entry.record.data;
  return {version:1,disposition,record:entry.digest,status,gaps,closureId:workflow.closureId,
    evidenceId:workflow.evidenceId,previousOutcome:workflow.previousOutcome};
}

function openStory(project,request) {
  let root,workspace,originBytes;
  try {
    root=request.workspace==='.'?project:ownedPath(project,request.workspace);
    workspace=openWorkspace(root);
    originBytes=readBytes(workspace.beforePath);
  } catch(error) {
    if(error.code==='ENOENT') return deferred('Select an existing story workspace containing before.json');
    throw error;
  }
  const before=parse(originBytes);
  validate(schemaFile('before'),before,'Origin Story');
  const digest=sha(originBytes);
  invariant(request.origin.storyId===before.storyId && request.origin.revision===before.revision && request.origin.digest===digest,
    'Selected Origin identity does not match the workspace');
  const confirmed=confirmationStatus(workspace,{data:before,sha256:digest});
  if(!confirmed.confirmed) return deferred('Review and confirm the selected Origin: '+confirmed.error);
  // Intake cannot create the target or a human decision, including on replay.
  try { ownedPath(root,'.throughline-story/'+digest+'/00000000.json'); }
  catch(error) {
    if(error.code==='ENOENT') return deferred('Record a Target Outcome and human decision for this Origin before intake');
    throw error;
  }
  const store=ledger(root,digest,{existing:true});
  const last=kind=>store.records.findLast(entry=>entry.record.kind===kind);
  const decision=last('decision');
  if(!last('target') || !decision) return deferred('Record the Target Outcome and human decision before intake');
  invariant(request.decisionRecord===decision.digest,'Select the current human decision for this Origin');
  const later=store.records.slice(store.records.indexOf(decision)+1);
  if(later.some(entry=>!['outcome','reflection'].includes(entry.record.kind))) {
    return deferred('Review the new prototype work and record an updated human decision');
  }
  const origin={storyId:before.storyId,revision:before.revision,digest,sceneIds:before.scenes.map(scene=>scene.id)};
  return {root,workspace,before,origin,originBytes,store,last};
}

export async function intakeWorkflow({project,source,request,verifier,hostObservation}) {
  invariant(project && sources.includes(source),usage);
  const projectRoot=realpathSync(project);
  const schema=schemaFile('workflow-intake');
  validate(schema,request,'workflow intake');
  invariant(request.projectKey===sha(projectRoot) && source===request.source,'Request does not match the explicitly selected project and source');
  if(source==='kbd' && !hostObservation) return deferred('Use KBD reconciliation to read the canonical terminal disposition');
  const host=hostObservation?.host??request.host;
  let sourceBytes;
  if(hostObservation) {
    validate(schema.properties.host,hostObservation.host,'host observation');
    invariant(isDeepStrictEqual(request.host,host),'Submitted closure differs from selected host source');
    if(source==='kbd' || hostObservation.sourceBytes!==undefined) {
      const snapshot=hostObservation.sourceBytes;
      invariant(Buffer.isBuffer(snapshot) && snapshot.length>0 && snapshot.length<=16_000_000,
        'Supply bounded canonical host snapshot bytes');
      sourceBytes=Buffer.from(snapshot);
      invariant(sha(sourceBytes)===host.sourceDigest,'Canonical host snapshot digest mismatch');
    }
  }
  if(request.proof || request.signature || verifier) {
    invariant(request.proof && request.signature && verifier,'Supply proof, signature, and a separately selected verifier together');
    verifier=realpathSync(verifier);
    const rel=relative(projectRoot,verifier);
    invariant(isAbsolute(rel) || rel.split(sep)[0]==='..','Select a verifier outside the project');
  }
  const closureId=hashParts(source,request.projectKey,host.projectId,host.runId,host.phaseId,host.closureKey,
    request.origin.storyId,request.origin.revision,request.origin.digest,request.decisionRecord);
  const requestBytes=Buffer.from(JSON.stringify(request));
  // No delivery flag or lock file survives a crash. A committed outcome is the receipt.
  for(let attempt=0;attempt<8;attempt++) {
    const ctx=openStory(projectRoot,request);
    if(ctx.disposition==='deferred') return ctx;
    try { ownedPath(ctx.root,request.after); }
    catch(error) {
      if(error.code==='ENOENT') return deferred('Supply the local Outcome reconciliation packet named by after');
      throw error;
    }
    // Always verify what was supplied, including on replay. Failed signatures and
    // mismatched source, build or observations never reach the store append.
    const data=outcome(ctx,request,verifier);
    const proof=data.provenance;
    if(source==='kbd' && proof) {
      invariant(proof.runRef===hostObservation.runRef && proof.admissionRef===hostObservation.admissionRef,
        'Independent proof does not match the canonical run and admission');
    }
    if(host.disposition!=='completed') data.gaps.push('Host disposition: '+host.disposition);
    data.gaps.push(...host.scopeGaps);
    if(data.gaps.length) data.status='open';
    const sourceBasis=hostObservation?'adapter-observation':'manual-input';
    const evidenceId=hashParts(closureId,sourceBasis,host.sourceDigest,host.disposition,host.scopeGaps,data.afterDigest,
      proof?.receipt??null,proof?.signature??null,proof?.verifierFingerprint??null);
    const history=ctx.store.records.filter(entry=>entry.record.kind==='outcome' && entry.record.data.workflow?.closureId===closureId);
    const previous=history.at(-1);
    if(previous) {
      invariant(isDeepStrictEqual(previous.record.data.workflow.host,host),'Conflicting host disposition for this closure');
      const existing=history.find(entry=>entry.record.data.workflow.evidenceId===evidenceId);
      if(existing) return receipt('reused',existing);
      invariant(previous.record.data.status!=='verified' || data.status==='verified','Fresh incomplete evidence cannot downgrade a verified closure');
    }
    if(sourceBytes) ctx.store.keep(sourceBytes);
    data.workflow={version:1,source,projectKey:request.projectKey,host,closureId,evidenceId,
      sourceBasis,previousOutcome:previous?.digest??null};
    try {
      const entry=await commitLifecycle(ctx,'outcome',data,ctx.originBytes,requestBytes);
      return {...receipt('appended',entry),actions:entry.actions};
    } catch(error) {
      if(!error.ledgerConflict) throw error;
    }
  }
  return deferred('Concurrent story changes continued; reconcile this same closure again');
}

export async function runWorkflowIntake(args) {
  const [project,source,requestFile,verifier]=args;
  invariant((args.length===3 || args.length===4) && sources.includes(source),usage);
  const root=realpathSync(project);
  const request=parse(readBytes(ownedPath(root,requestFile)));
  return intakeWorkflow({project:root,source,request,verifier});
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await runWorkflowIntake(process.argv.slice(2)),null,2)); }
  catch(error) { console.error(JSON.stringify({error:error.message}));process.exitCode=2; }
}
