import path from 'node:path';
import { assertSchema, catalog, contract, digestObject, fail, implementation, registrySchema, sha } from './contracts.mjs';
import { encode, fingerprint, locked, owned, read, replace, roots } from './files.mjs';

const empty = () => ({schemaVersion:1,entries:[]});
function scopeRoot(dirs,scope) {
  if (!['user','project'].includes(scope)) fail('select project or user scope');
  return scope==='user' ? dirs.home : dirs.project;
}
function location(dirs,scope) {
  return owned(scopeRoot(dirs,scope),'.throughline','extensions.json');
}
function pinned(dirs,scope,row) {
  if (row.handler!=='pinned-js') return implementation;
  if (!/^handlers\/[A-Za-z0-9_-]+\.mjs$/.test(row.source)) fail('pinned JavaScript must be one owned handlers/NAME.mjs file');
  const bytes=read(owned(scopeRoot(dirs,scope),'.throughline',...row.source.split('/')));
  if (!bytes || sha(bytes)!==row.sha256) fail('pinned handler digest mismatch');
  if (row.failure!==(row.kind==='action'?'record':'block')) fail('incompatible pinned failure policy');
  return row.sha256;
}
function declarations(dirs,scope,replacement) {
  const file=location(dirs,scope),bytes=read(file);
  const value=replacement ?? (bytes===null?empty():JSON.parse(bytes.toString('utf8')));
  assertSchema(value,registrySchema,scope+' manifest');
  if (new Set(value.entries.map(e=>e.id)).size!==value.entries.length) fail('duplicate ID in '+scope+' manifest');
  return {scope,file,revision:fingerprint(replacement?Buffer.from(encode(value)):bytes),value};
}
function compare(a,b) { return a===b?0:a<b?-1:1; }
export function registry(project,scope,replacement) {
  const dirs=roots(project);
  const sources=['user','project'].map(s=>declarations(dirs,s,s===scope?replacement:undefined));
  const rows=new Map();
  for (const source of sources) {
    for (const raw of source.value.entries) {
      const inherited=rows.get(raw.id);
      if (raw.override) {
        if (source.scope!=='project'||!inherited) fail('override requires inherited user entry');
        if (!Object.hasOwn(raw,'disabled')&&!Object.hasOwn(raw,'options')) fail('empty project override');
        const def=contract(inherited.point).builtins.find(b=>b.handler===inherited.handler);
        const options={...inherited.options};
        for (const [k,v] of Object.entries(raw.options??{})) {
          if (!def?.overridable.includes(k)) fail('inherited option cannot be overridden: '+k);
          options[k]=v;
        }
        if(def)assertSchema(options,def.options,'effective options');
        rows.set(raw.id,{...inherited,options,disabled:raw.disabled??false,provenance:[...inherited.provenance,source.file]});
      } else {
        if (inherited) fail('duplicate inherited ID requires explicit override');
        rows.set(raw.id,{...raw,handlerDigest:pinned(dirs,source.scope,raw),disabled:false,provenance:[source.file]});
      }
    }
  }
  const effective=[...rows.values()].sort((a,b)=>a.order-b.order||compare(a.id,b.id));
  const digest=digestObject({sources:sources.map(s=>[s.file,s.revision]),effective});
  return {dirs,sources,effective,digest};
}
function buildEntry(args) {
  const [preset,id,point,value]=args;
  const defaults=catalog.defaults;
  const def=contract(point);
  let options,handler,kind;
  if (preset==='branded') {
    if (!value) fail('provide label or wording');
    const fields=def.delta.properties;
    const key=['wordingGuidance','caption','title','explanation','labels','groupLabels','style'].find(k=>Object.hasOwn(fields,k));
    if (!key) fail('unsupported branded rendering point');
    options={ [key]:fields[key].type==='array'?[value]:value };
    handler='render';kind='filter';
  } else if(preset==='packet' && point==='adoption.packet-prepared') {
    options={layout:value||'table'};handler='render';kind='filter';
  } else if(preset==='reviewed-action' && point==='prototype.reviewed' && !value) {
    options={};handler='review-export';kind='action';
  } else if(preset==='gate' && ['block','request-revision','continue'].includes(value)) {
    options={decision:value,message:'Configured review gate'};handler='review-gate';kind='validator';
  } else fail('unsupported preset; an adapter is required');
  return {id,point,contractVersion:1,kind,handler,handlerVersion:1,options,order:defaults.order,limits:defaults.limits,failure:kind==='action'?'record':'block'};
}
function change(state,scope,args) {
  const source=state.sources.find(s=>s.scope===scope);
  if (!source) fail('select project or user scope');
  const value=structuredClone(source.value);
  const [op,...rest]=args;
  const id=op==='preset'||op==='rotate'?rest[1]:rest[0];
  const index=value.entries.findIndex(e=>e.id===id);
  if (op==='preset'||op==='rotate') {
    if (rest.length<3||rest.length>4) fail('expected PRESET ID POINT [VALUE]');
    const entry=buildEntry(rest);
    if (op==='preset'&&index===-1)value.entries.push(entry);
    else if(op==='rotate'&&index!==-1&&!value.entries[index].override)value.entries[index]=entry;
    else fail('preset requires new ID; rotate requires an owned declaration');
  } else if (op==='disable'&&rest.length===1) {
    if(index===-1) {
      if(scope!=='project') fail('no owned entry to disable');
      value.entries.push({id,override:true,disabled:true});
    } else if(value.entries[index].override) value.entries[index].disabled=true;
    else value.entries.splice(index,1);
  } else if(op==='inherit'&&scope==='project'&&rest.length===1&&index>=0&&value.entries[index].override) {
    value.entries.splice(index,1);
  } else if(op==='override'&&scope==='project'&&rest.length===3) {
    const [,field,option]=rest;
    const base=state.effective.find(e=>e.id===id);
    if (!base||base.provenance[0]!==state.sources[0].file)fail('override requires inherited ID');
    const schema=contract(base.point).delta.properties[field];
    if(!schema)fail('unknown option');
    const opts=index>=0?value.entries[index].options??{}:{};
    const override={id,override:true,options:{...opts,[field]:schema.type==='array'?[option]:option}};
    if(index===-1)value.entries.push(override);else value.entries[index]=override;
  } else fail('unsupported scoped operation or arguments');
  return {source,value};
}
export function plan(project,scope,args) {
  const before=registry(project);
  const {source,value}=change(before,scope,args);
  const after=registry(project,scope,value);
  const details={scope,destination:source.file,beforeRevision:source.revision,before:source.value,after:value,
    previousEffective:before.effective,effective:after.effective,previousDigest:before.digest,nextDigest:after.digest,
    declaredEffects:after.effective.filter(e=>e.kind==='action'&&!e.disabled).map(e=>({id:e.id,effect:'export-review-reference',requiresDestinationGrant:true}))};
  return {...details,reviewDigest:digestObject(details)};
}
export function apply(project,scope,reviewDigest,args) {
  const before=plan(project,scope,args);
  if (before.reviewDigest!==reviewDigest)fail('reviewed plan digest mismatch');
  return locked(before.destination,()=>{
    const current=plan(project,scope,args);
    if (current.reviewDigest!==reviewDigest)fail('concurrent manifest change; preview again');
    replace(current.destination,encode(current.after));
    return {destination:current.destination,scope,reviewDigest,effectiveDigest:registry(project).digest};
  });
}
