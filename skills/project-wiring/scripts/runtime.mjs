import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { assertSchema, contract, digestObject, fail, freeze, mergePresentation, sha } from './contracts.mjs';
import { encode, exclusive, inside, json, locked, owned, read, replace, roots } from './files.mjs';
import { registry } from './registry.mjs';

function operator(state,...parts) {
  return owned(state.dirs.home,'.throughline','operator-v1',sha(state.dirs.project),...parts);
}
function trustFile(state,id) { return operator(state,'permissions',id+'.json'); }
function binding(state,row) {
  return digestObject({project:state.dirs.project,manifest:state.digest,id:row.id,handler:row.handlerDigest,point:row.point,version:row.contractVersion,capability:row.kind});
}
function entry(state,id) {
  const row=state.effective.find(e=>e.id===id); if(!row)fail('unknown extension ID'); return row;
}
function permission(state,row) {
  const record=json(trustFile(state,row.id));
  return record?.binding===binding(state,row)&&!row.disabled ? record : null;
}
export function describe(project) {
  const state=registry(project);
  return {project:state.dirs.project,digest:state.digest,sources:state.sources.map(({scope,file,revision})=>({scope,file,revision})),
    entries:state.effective.map(row=>({...row,trusted:Boolean(permission(state,row)),capability:row.kind}))};
}
function destination(state,chosen) {
  if(!path.isAbsolute(chosen))fail('select absolute existing export directory');
  const actual=fs.realpathSync(chosen);
  if(path.normalize(chosen)!==actual || !fs.statSync(actual).isDirectory())fail('export destination must be a resolved directory');
  if(inside(owned(state.dirs.home,'.throughline'),actual)||inside(owned(state.dirs.project,'.throughline'),actual))fail('export into extension control directories rejected');
  return actual;
}
export function setPermission(op,project,id,digest,chosen) {
  const state=registry(project);
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id))fail('invalid extension ID');
  const file=trustFile(state,id);
  return locked(file,()=>{
    if(op==='revoke') {
      replace(file,encode({binding:null,destination:null}));
      return {project:state.dirs.project,id,revoked:true};
    }
    const current=registry(project),row=entry(current,id);
    if(current.digest!==digest || row.disabled)fail('reviewed effective identity is stale or disabled');
    if(row.handler==='pinned-js')fail('custom JavaScript requires an explicitly trusted isolation adapter; none is installed');
    const currentBinding=binding(current,row);
    if(op==='trust') {
      const prior=permission(current,row);
      replace(file,encode({binding:currentBinding,destination:prior?.destination??null}));
      return {project:current.dirs.project,id,trusted:true,binding:currentBinding};
    }
    if(op!=='grant'||row.kind!=='action'||!permission(current,row))fail('action trust required before granting destination');
    const dest=destination(current,chosen);
    replace(file,encode({binding:currentBinding,destination:dest}));
    return {id,destination:dest,effect:'export-review-reference',binding:currentBinding};
  });
}
function bounded(row,fn) {
  const start=performance.now();
  const result=fn();
  if(performance.now()-start>row.limits.milliseconds)fail('handler time limit exceeded');
  if(Buffer.byteLength(JSON.stringify(result))>row.limits.outputBytes)fail('handler output limit exceeded');
  return result;
}
function evaluate(row,point,context,projection) {
  const spec=contract(point);
  const input=freeze(structuredClone({context,projection}));
  assertSchema(input,spec.input,'extension input');
  if(row.kind==='filter') {
    const delta=bounded(row,()=>structuredClone(row.options));
    return {presentation:mergePresentation(point,input.projection,delta)};
  }
  if(row.kind==='validator') {
    const output=bounded(row,()=>({decision:row.options.decision,diagnostics:[row.options.message]}));
    assertSchema(output,spec.validator,'validator output');
    return {validation:output};
  }
  return {proposedEffect:'export-review-reference',requiresSeparateDestinationGrant:true};
}
export function preview(project,id) {
  const state=registry(project),row=entry(state,id);
  if(row.handler==='pinned-js')fail('preview refuses executable JavaScript');
  return {synthetic:true,performedEffect:false,id,point:row.point,
    ...evaluate(row,row.point,{originDigest:'0'.repeat(64),sceneId:'synthetic-preview'},{})};
}
export function beforeCommit(project,point,context,projection={}) {
  const state=registry(project);
  assertSchema({context,projection},contract(point).input,'before commit');
  let presentation=freeze(structuredClone(projection));
  const warnings=[];
  for (const row of state.effective.filter(r=>r.point===point&&r.kind!=='action'&&!r.disabled)) {
    if(!permission(state,row)) {warnings.push({id:row.id,reason:'not enabled for this identity'});continue;}
    const result=evaluate(row,point,context,presentation);
    if(result.validation && result.validation.decision!=='continue')fail(row.id+' '+result.validation.decision+': '+result.validation.diagnostics.join(', '));
    if(result.presentation)presentation=result.presentation;
  }
  return {presentation,warnings};
}
function effectFiles(state,key) {
  if(!/^[0-9a-f]{64}$/.test(key))fail('invalid replay key');
  return {attempt:operator(state,'effects',key+'.attempt.json'),result:operator(state,'effects',key+'.result.json')};
}
function receipt(state,key) {
  const files=effectFiles(state,key);
  const result=json(files.result);
  if(result)return result;
  const attempt=json(files.attempt);
  return attempt?{key,status:'unknown',id:attempt.id,destination:attempt.destination,reason:'recorded attempt awaiting destination reconciliation'}:null;
}
function effect(state,row,context,recordDigest) {
  const grant=permission(state,row);
  if(!grant?.destination)return {id:row.id,status:'pending-grant'};
  const dest=grant.destination;
  const envelope={effect:'export-review-reference',point:row.point,originDigest:context.originDigest,sceneId:context.sceneId,recordDigest};
  assertSchema(envelope,contract(row.point).action,'committed event');
  // Registry trust changes can require a new authorization. An unrelated
  // registry edit must never turn an already delivered event into a new effect.
  const key=digestObject({project:state.dirs.project,entry:row.id,handlerDigest:row.handlerDigest,
    version:row.handlerVersion,options:row.options,event:envelope,destination:dest});
  const files=effectFiles(state,key),existing=receipt(state,key);
  if(existing)return {...existing,replay:true};
  const output={schemaVersion:1,key,...envelope};
  const payload=encode(output);
  const attempt={schemaVersion:1,id:row.id,key,destination:dest,filename:'throughline-'+key+'.json',sha256:sha(payload),startedAt:new Date().toISOString()};
  try {exclusive(files.attempt,encode(attempt));}
  catch(error){if(error.code==='EEXIST')return receipt(state,key);throw error;}
  try {
    destination(state,dest);
    bounded(row,()=>output);
    if(Buffer.byteLength(payload)>row.limits.outputBytes)fail('encoded export exceeds granted limit');
  } catch(error) {
    const result={id:row.id,key,status:'failed',reason:String(error.message).slice(0,256)};
    exclusive(files.result,encode(result));return result;
  }
  const current=registry(state.dirs.project),check=entry(current,row.id);
  if (current.digest!==state.digest||permission(current,check)?.destination!==dest) {
    const denied={id:row.id,key,status:'failed',reason:'effect grant changed before dispatch'};
    exclusive(files.result,encode(denied));return denied;
  }
  const file=owned(dest,attempt.filename);
  try {
    exclusive(file,payload);
    const bytes=read(file); if(bytes===null||sha(bytes)!==attempt.sha256)fail('destination cannot corroborate write');
    const result={id:row.id,key,status:'completed',destination:file,sha256:attempt.sha256,observedAt:new Date().toISOString()};
    exclusive(files.result,encode(result));return result;
  } catch(error) {
    // A durable intent exists. Never redispatch after an ambiguous write.
    return {id:row.id,key,status:'unknown',reason:String(error.message).slice(0,256)};
  }
}
export function afterCommit(project,point,context,recordDigest) {
  const state=registry(project),spec=contract(point);
  assertSchema({context,projection:{}},spec.input,'post-commit context');
  if(typeof recordDigest!=='string'||!/^[a-f0-9]{64}$/.test(recordDigest))fail('expected committed record SHA-256');
  const statuses=[];
  for (const row of state.effective.filter(r=>r.point===point&&r.kind==='action'&&!r.disabled)) {
    if(!permission(state,row)){statuses.push({id:row.id,status:'disabled'});continue;}
    try {statuses.push(effect(state,row,context,recordDigest));}
    catch(error){statuses.push({id:row.id,status:'failed',reason:String(error.message).slice(0,256)});}
    if(statuses.at(-1).status==='unknown')break;
  }
  return statuses;
}
export function receipts(project) {
  const state={dirs:roots(project)};
  const dir=operator(state,'effects');
  if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir).filter(n=>/^[0-9a-f]{64}\.attempt\.json$/.test(n)).sort().map(n=>receipt(state,n.slice(0,64)));
}
export function reconcileEffect(project,key) {
  const state={dirs:roots(project)},files=effectFiles(state,key);
  const existing=receipt(state,key); if(!existing)fail('no recorded attempt');
  if(existing.status!=='unknown')return existing;
  const attempt=json(files.attempt),dest=destination(state,attempt.destination);
  const file=owned(dest,'throughline-'+key+'.json'),bytes=read(file);
  if(bytes===null||sha(bytes)!==attempt.sha256)return {...existing,reason:'destination absent or mismatched; no retry performed'};
  const result={id:attempt.id,key,status:'completed',destination:file,sha256:attempt.sha256,observedAt:new Date().toISOString(),reconciled:true};
  try {exclusive(files.result,encode(result));} catch(error){if(error.code!=='EEXIST')throw error;}
  return json(files.result);
}
