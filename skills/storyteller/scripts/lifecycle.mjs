#!/usr/bin/env node
import {realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openWorkspace,confirmationStatus,sha} from './confirmation.mjs';
import {invariant,ledger,ownedPath,parse,readBytes,schemaFile,validate} from './lifecycle-store.mjs';
import {render} from './lifecycle-render.mjs';
import {prototypeOperations} from './lifecycle-prototype.mjs';
import {legacy,outcome} from './lifecycle-evidence.mjs';

const operations={
  ...prototypeOperations,
  target(ctx,r) {
    invariant(!ctx.store.records.length,'A Target Outcome already exists for this Origin revision');
    return {originalValue:ctx.before.narrative.customerValue,intendedOutcome:ctx.before.narrative.target,
      success:r.success,disproof:r.disproof,verifier:r.verifier,iterationLimit:r.iterationLimit,
      sourceScenes:ctx.before.scenes.map(s=>({id:s.id,mustProve:s.mustProve,promise:s.promise,scenarios:s.scenarios}))};
  },
  outcome,
  reflection(ctx,r) {
    const out=ctx.last('outcome'),target=ctx.last('target');
    invariant(out.digest===r.outcome,'Reflection requires latest Outcome');
    const frozen=ctx.store.records.slice(0,ctx.store.records.indexOf(out)+1);
    const newer=ctx.store.records.slice(frozen.length);
    invariant(newer.every(x=>x.record.kind==='reflection'),'Workflow changed after this Outcome; obtain a current decision and Outcome before reflecting');
    const reviews=frozen.filter(x=>x.record.kind==='review');
    const data=out.record.data;
    const provenanceFor=(id,ref)=>{
      const scene=data.scenes.find(s=>s.id===id);
      if(!scene) return 'unknown scene';
      if(ref===out.digest) return 'observed Outcome status';
      if (ref===data.provenance?.receipt && scene.observations.some(x=>x.matched)) return 'independent observation';
      if (reviews.some(v=>v.digest===ref && v.record.data.sceneId===id)) return 'user signal';
      return 'unproved';
    };
    const classify=row=>({...row,basis:provenanceFor(row.sceneId,row.evidenceRef)});
    const conclusions=r.conclusions.map(classify),followUps=r.followUps.map(classify);
    const missing=data.scenes.filter(s=>s.mustProve && !conclusions.some(c=>c.sceneId===s.id));
    const gaps=[...data.gaps,...missing.map(s=>s.id+': missing comparison')];
    for(const row of [...conclusions,...followUps]){
      if(['unknown scene','unproved'].includes(row.basis)) gaps.push(row.sceneId+': untraceable reference '+row.evidenceRef);
    }
    return {status:gaps.length?'open':'evidence-reviewed',gaps,targetRecord:target.digest,outcomeRecord:out.digest,
      originalValue:target.record.data.originalValue,expected:target.record.data.intendedOutcome,actual:data.scenes,
      conclusions,followUps,measuredImpact:data.measuredImpact,userSignal:reviews.map(x=>({
        source:x.digest,reviewer:x.record.data.reviewer,findings:x.record.data.findings}))};
  }
};
function lifecyclePoints(kind,data) {
  switch(kind) {
    case 'target': return ['origin.loaded','origin.review-ready'];
    case 'prompt': return ['brief.prepared','prompt.prepared'];
    case 'prompt-review': return [];
    case 'import': return [data.intakeKind==='generated'?'prototype.generated':'prototype.imported',...(data.version>1?['iteration.completed']:[])];
    case 'review': return ['prototype.reviewed',...(data.path==='approved-external'?['feedback.accepted']:[])];
    case 'packet': return ['adoption.packet-prepared'];
    case 'decision': return ['adoption.decision-recorded'];
    case 'outcome': return ['evidence.received','evidence.reconciled','outcome.drafted',...(data.status==='verified'?['outcome.finalized']:[])];
    case 'reflection': return ['reflection.prepared',...(data.status==='evidence-reviewed'?['reflection.finalized']:[])];
    default: throw new Error('Unknown lifecycle record');
  }
}
export async function runLifecycle(args) {
  const [location,kind,requestName,keyPath]=args;
  invariant(location && kind && (kind==='status'?args.length===2:args.length===3 || (kind==='outcome' && args.length===4)),
    'Usage: lifecycle WORKSPACE status | WORKSPACE COMMAND REQUEST.json [VERIFIER-PUBLIC.pem]');
  const root=realpathSync(location),workspace=openWorkspace(root);
  const originBytes=readBytes(workspace.beforePath);
  const before=parse(originBytes);
  validate(schemaFile('before'),before,'Origin Story');
  const origin={storyId:before.storyId,revision:before.revision,digest:sha(originBytes),sceneIds:before.scenes.map(s=>s.id)};
  if(kind!=='status') {
    invariant(Object.hasOwn(operations,kind),'Unknown lifecycle command');
    const confirmed=confirmationStatus(workspace,{data:before,sha256:origin.digest});
    invariant(confirmed.confirmed,confirmed.error);
  }
  const store=ledger(root,origin.digest);
  if(kind==='status')return {originDigest:origin.digest,origin,parent:store.parent,
    records:store.records.map(({digest,record})=>({digest,kind:record.kind,recordedAt:record.recordedAt}))};
  const requestBytes=readBytes(ownedPath(root,requestName));
  const r=parse(requestBytes);
  const requestSchema=schemaFile('lifecycle-request').$defs[kind];
  validate(requestSchema,r,'request');
  invariant(r.originDigest===origin.digest && r.parent===store.parent,'Stale Origin or parent; reload status');
  for(const field of ['reviewedAt','decidedAt','capabilityCheckedAt']) if(field in r){
    const t=Date.parse(r[field]);
    invariant(Number.isFinite(t) && t<=Date.now(), 'Supply actual past or current '+field);
  }
  if(kind==='target') legacy('check-before',workspace.beforePath);
  function entries(k){return store.records.filter(x=>x.record.kind===k);}
  function last(k){const found=entries(k).at(-1);invariant(found,'Missing preceding '+k);return found;}
  function find(d,k){const found=entries(k).find(x=>x.digest===d);invariant(found,'Unknown '+k+' reference');return found;}
  // A new prototype cycle after an adoption requires a new decision before evidence can close.
  if(kind==='outcome') {
    const index=store.records.indexOf(last('decision'));
    invariant(!store.records.slice(index+1).some(x=>!['outcome','reflection'].includes(x.record.kind)),'New prototype work requires an updated human decision');
  }
  const ctx={root,workspace,before,origin,store,last,find,entries};
  const data=operations[kind](ctx,r,keyPath);
  return commitLifecycle(ctx,kind,data,originBytes,requestBytes);
}

export async function commitLifecycle(ctx,kind,data,originBytes,requestBytes) {
  const {root,workspace,before,origin,store}=ctx;
  const record={version:1,kind,origin,parent:store.parent,requestDigest:sha(requestBytes),recordedAt:new Date().toISOString(),data};
  validate(schemaFile('lifecycle-record'),record,'record');
  const entry={digest:sha(JSON.stringify(record)),record};
  const points=lifecyclePoints(kind,data);
  const ext=await import('../../project-wiring/scripts/runtime.mjs');
  const context={originDigest:origin.digest,sceneId:data.sceneId??'all'};
  const presentation=points.map(point=>{
    const view=ext.beforeCommit(root,point,context,{});
    const output=render(record,point,view.presentation);
    const digest=store.keep(Buffer.from(JSON.stringify(output)));
    return {point,...view,output,digest};
  });
  entry.views=presentation.map(({point,digest,presentation:fields})=>({point,digest,customized:Object.keys(fields).length>0}));
  invariant(sha(readBytes(workspace.beforePath))===origin.digest,'Origin changed during preparation');
  const confirmed=confirmationStatus(workspace,{data:before,sha256:origin.digest});
  invariant(confirmed.confirmed,confirmed.error);
  store.keep(originBytes);
  store.keep(requestBytes);
  store.append(entry);
  const actions=[];
  for (const point of points) {
    try {
      const results=ext.afterCommit(root,point,context,entry.digest);
      actions.push({point,results});
      if(results.some(r=>r.status==='unknown')) break;
    } catch(error) {
      actions.push({point,status:'reconciliation-required',detail:error.message});
      break;
    }
  }
  return {...entry,presentation,actions};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try {console.log(JSON.stringify(await runLifecycle(process.argv.slice(2)),null,2));}
  catch(error){console.error(JSON.stringify({error:error.message}));process.exitCode=2;}
}
