#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { sha, openWorkspace, confirmationStatus, confirmCurrent } from './confirmation.mjs';
const version = '1.0';
const json = path => {
  const bytes = readFileSync(path);
  if (bytes.length > 2_000_000) throw new Error('packet exceeds 2 MB');
  return {data: JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes)), sha256:sha(bytes)};
};
const allowedSchemaKeys = new Set(['$schema','title','type','properties','required','additionalProperties','items','minItems','minLength','pattern','enum','const']);
function validate(s, x, p, issues) {
  for (const k of Object.keys(s)) if (!allowedSchemaKeys.has(k)) throw new Error('Unsupported schema keyword: '+k);
  if ('const' in s && x!==s.const) return issues.push(p+': expected '+s.const);
  if (s.enum && !s.enum.includes(x)) return issues.push(p+': expected '+s.enum.join(' | '));
  if (s.type==='string') {
    if (typeof x!=='string'||x.trim().length<(s.minLength??0)||s.pattern&&!new RegExp(s.pattern).test(x)) issues.push(p+': invalid string');
  } else if (s.type==='boolean') {
    if (typeof x!=='boolean') issues.push(p+': expected boolean');
  } else if (s.type==='array') {
    if (!Array.isArray(x)||x.length<(s.minItems??0)) return issues.push(p+': invalid array');
    x.forEach((v,i)=>validate(s.items,v,p+'['+i+']',issues));
  } else if (s.type==='object') {
    if (!x||typeof x!=='object'||Array.isArray(x)) return issues.push(p+': expected object');
    for(const k of s.required??[]) if (!Object.hasOwn(x,k)) issues.push(p+'.'+k+': required');
    for(const [k,v] of Object.entries(x)){
      if(Object.hasOwn(s.properties,k))validate(s.properties[k],v,p+'.'+k,issues);
      else if(s.additionalProperties===false) issues.push(p+'.'+k+': unknown key');
    }
  } else if(s.type) throw new Error('Unsupported schema type: '+s.type);
}
function packet(path,kind) {
  const p=json(path), s=json(new URL('../schemas/'+kind+'.schema.json',import.meta.url)).data, issues=[];
  validate(s,p.data,kind,issues);
  if(issues.length) stop({error:'invalid_'+kind,issues},2);
  return p;
}
function unique(xs,where){
  if(new Set(xs).size!==xs.length)stop({error:'duplicate_id',where},2);
}
function review(p){
  const b=p.data, ids=b.scenes.map(s=>s.id);
  unique(ids,'before.scenes');
  unique((b.valueMeasures??[]).map(m=>m.id),'before.valueMeasures');
  unique(b.scenes.flatMap(s=>s.scenarios.map(q=>q.id)),'before.scenarios');
  if(b.prototype)unique(b.prototype.sceneIds,'before.prototype.sceneIds');
  for(const id of [...b.gaps.map(g=>g.sceneId),...(b.prototype?.sceneIds??[])])
    if(!ids.includes(id))stop({error:'unknown_scene_id',sceneId:id},2);
  const blockers=b.gaps.filter(g=>g.blocking&&g.status==='open');
  const must=b.scenes.filter(s=>s.mustProve);
  const missing=must.filter(s=>!s.scenarios.length).map(s=>s.id);
  const disposition=!must.length||blockers.some(g=>g.type==='discovery')?'needs_discovery':
    blockers.some(g=>g.type==='feasibility')?'needs_feasibility_proof':
    blockers.length||missing.length?'needs_evidence_plan':'ready_for_contract_review';
  return {schemaVersion:version,storyId:b.storyId,revision:b.revision,beforeSha256:p.sha256,fixtureClass:b.fixtureClass,disposition,blockers,missingScenarioSceneIds:missing,proof:'structural and traceability check only; this result does not confirm intent'};
}
function reconcile(b,a){
  if(a.storyId!==b.data.storyId||a.beforeRevision!==b.data.revision)
    stop({error:'wrong_before_revision'},2);
  if(a.beforeSha256!==b.sha256) stop({error:'before_sha256_mismatch'},2);
  unique(a.scenes.map(s=>s.id),'after.scenes');
  unique(a.scenes.flatMap(s=>s.evidence.map(e=>e.id)),'after.evidence');
  if(a.scenes.some(s=>!b.data.scenes.some(v=>v.id===s.id)))stop({error:'unknown_after_scene'},2);
  if(a.release.claim==='deployment'&&(a.release.fixtureClass!=='real'||b.data.fixtureClass!=='real'))
    stop({error:'synthetic_story_or_release_cannot_claim_deployment'},2);
  const measures=b.data.valueMeasures??[], observations=a.valueObservations??[];
  unique(observations.map(o=>o.measureId),'after.valueObservations');
  for(const o of observations) {
    if(!measures.some(m=>m.id===o.measureId)) stop({error:'unknown_measure_id',measureId:o.measureId},2);
    if(o.status==='measured'&&!o.evidenceRef) stop({error:'measured_value_missing_evidence',measureId:o.measureId},2);
    if((b.data.fixtureClass==='synthetic'||a.release.fixtureClass==='synthetic')&&o.status==='measured') stop({error:'synthetic_fixture_cannot_claim_measured_business_or_customer_value',measureId:o.measureId},2);
  }
  if(a.release.fixtureClass!==b.data.fixtureClass)stop({error:'fixture_class_mismatch'},2);
  const valueReview=measures.map(m=>({id:m.id,kind:m.kind,criterion:m.criterion,observation:observations.find(o=>o.measureId===m.id)??{status:'not_measured'}}));
  const scenes=b.data.scenes.map(s=>{
    const row=a.scenes.find(v=>v.id===s.id),gaps=[];
    if(!row)return {id:s.id,mustProve:s.mustProve,status:'not_demonstrated',gaps:['missing After scene']};
    const known=new Set(s.scenarios.map(q=>q.id));
    if(row.evidence.some(e=>!known.has(e.scenarioId)))stop({error:'evidence_scenario_outside_scene',sceneId:s.id},2);
    const applicable=e=>e.kind==='finished_workflow_run'&&e.build===a.release.build&&e.target===a.release.target&&e.fixtureClass===a.release.fixtureClass;
    for(const sc of s.scenarios){
      const runs=row.evidence.filter(e=>e.scenarioId===sc.id&&applicable(e));
      if(!runs.some(e=>e.outcome==='passed'))gaps.push(sc.id+': no applicable passing finished-workflow evidence');
      if(runs.some(e=>e.outcome!=='passed'))gaps.push(sc.id+': conflicting or inconclusive applicable evidence; reconcile explicitly');
    }
    if(s.mustProve && !s.scenarios.length)gaps.push('no declared scenario can be traced from the Before packet');
    return {id:s.id,mustProve:s.mustProve,status:row.status==='not_met'?'not_met':gaps.length?'not_demonstrated':row.status,gaps,nextAction:row.nextAction};
  });
  const ready=review(b);
  return {schemaVersion:version,storyId:a.storyId,beforeSha256:b.sha256,release:a.release,
    complete:ready.disposition==='ready_for_contract_review'&&scenes.filter(s=>s.mustProve).every(s=>s.status==='met'),
    meaning:'submitted metadata consistency only; not an adoption, authenticated evidence check, release or production attestation',scenes,valueReview};
}
function print(v){process.stdout.write(JSON.stringify(v,null,2)+'\n');}
const finished=Symbol('finished');
function stop(v,n){print(v);process.exitCode=n;throw finished;}
const [cmd,...args]=process.argv.slice(2);
try{
  const counts={'check-before':1,review:1,confirm:2,candidate:1,prototype:2,reconcile:2};
  if(!Object.hasOwn(counts,cmd)||args.length!==counts[cmd])stop({usage:['check-before BEFORE','review WORKSPACE','confirm WORKSPACE REVIEWED_SHA256','candidate WORKSPACE','prototype BEFORE SCENE_ID','reconcile BEFORE AFTER']},2);
  const workspace=['review','confirm','candidate'].includes(cmd)?openWorkspace(args[0]):null;
  const before=packet(workspace?.beforePath??args[0],'before'), b=before.data, r=review(before);
  if(cmd==='check-before')stop(r,r.disposition==='ready_for_contract_review'?0:1);
  if(cmd==='review')stop({...r,story:b,confirmation:confirmationStatus(workspace,before)},0);
  if(cmd==='confirm'||cmd==='candidate'){
    if(r.disposition!=='ready_for_contract_review')stop(r,1);
    const result=cmd==='confirm'?confirmCurrent(workspace,before,args[1]):confirmationStatus(workspace,before);
    if(cmd==='confirm'||result.error)stop({...r,...result},result.error?1:0);
    if(sha(readFileSync(workspace.beforePath))!==before.sha256)stop({...r,error:'stale_confirmation'},1);
    stop({schemaVersion:version,kind:'unadopted_kbd_vlbv_candidate',adopted:false,
      storyId:b.storyId,revision:b.revision,beforeSha256:before.sha256,fixtureClass:b.fixtureClass,
      owner:b.owner,scope:b.scope,confirmationKind:'explicit_local_host_review',userValue:b.narrative.customerValue,valueMeasures:b.valueMeasures??[],scenarios:b.scenes.flatMap(s=>s.scenarios.map(q=>({sceneId:s.id,mustProve:s.mustProve,...q})))},0);
  }
  if(cmd==='prototype'){
    const p=b.prototype,id=args[1];
    if(b.fixtureClass!=='synthetic')stop({error:'only_synthetic_prototype_briefs_in_phase_one'},1);
    if(!p?.sceneIds.includes(id))stop({error:'prototype_not_scoped_to_scene'},1);
    // Export only authored design-brief fields; never serialize baseline notes or the whole packet.
    stop({schemaVersion:version,storyId:b.storyId,revision:b.revision,sceneIds:[id],
      evidenceClass:'prototype_only',allowedData:'synthetic_only',requiresHumanReviewBeforeTransfer:true,
      question:p.question,task:p.task,decisionRule:p.decisionRule,devices:p.devices,designInputs:p.designInputs,simulationBoundary:p.simulationBoundary},0);
  }
  stop(reconcile(before,packet(args[1],'after').data),0);
}catch(e){if(e!==finished){print({error:'cannot_read_or_process_packet',detail:e.message});process.exitCode=2;}}
