import {ownedPath,readBytes,invariant} from './lifecycle-store.mjs';

function prompt(ctx,r) {
  ctx.last('target');
  const b=ctx.before, scene=b.scenes.find(s=>s.id===r.sceneId);
  invariant(scene && b.prototype?.sceneIds.includes(scene.id),'Scene outside scoped prototype brief');
  invariant(b.fixtureClass==='synthetic','Prototype inputs must be synthetic');
  const brief=b.prototype;
  const criteria=scene.scenarios.map(s=>({id:s.id,success:s.observable,disproof:s.disproof}));
  invariant(criteria.length,'Missing scene criteria');
  const neutral=[
    'Design a prototype for '+scene.actor+' to '+brief.task+'.',
    'The scene starts when '+scene.trigger+'. The user should be able to '+scene.promise+'.',
    'Test this question: '+brief.question,
    'Success criteria:',...criteria.map(c=>'- '+c.success+'; disproof: '+c.disproof),
    'Device: '+brief.devices,'Accessibility: '+r.accessibility,'Synthetic fixtures only: '+r.syntheticData,
    'Simulated: '+brief.simulationBoundary,'Required export: '+r.export,
    'Decision rule: '+brief.decisionRule
  ].join('\n');
  const variant=[neutral,'Selected tool or handoff: '+r.tool,'Verified local capability: '+r.capability,
    'Prepare the specified artifact using these instructions: '+r.toolInstructions].join('\n');
  return {sceneId:scene.id,tool:r.tool,capability:r.capability,capabilitySource:r.capabilitySource,
    capabilityCheckedAt:r.capabilityCheckedAt,criteria,neutral,variant,simulation:brief.simulationBoundary,
    export:r.export,dataClass:'synthetic',transfer:'requires separate human approval'};
}

function reviewedView(entry,point,supplied) {
  const view=entry.views.find(v=>v.point===point);
  invariant(view && ((!view.customized && !supplied) || view.digest===supplied),'Display digest required for customized or explicitly reviewed presentation');
  return view.digest;
}

function approvePrompt(ctx,r) {
  const p=ctx.last('prompt');
  invariant(p.digest===r.prompt,'Review must bind the latest prompt version');
  return {prompt:p.digest,presentationDigest:reviewedView(p,'prompt.prepared',r.presentationDigest),sceneId:p.record.data.sceneId,reviewer:r.reviewer,reviewedAt:r.reviewedAt};
}

function intake(ctx,r) {
  const reviewed=ctx.last('prompt-review');
  const p=ctx.last('prompt');
  invariant(reviewed.digest===r.promptReview && reviewed.record.data.prompt===p.digest,'Prompt review stale');
  const sceneId=p.record.data.sceneId;
  const versions=ctx.entries('import').filter(x=>x.record.data.sceneId===sceneId);
  const previous=versions.at(-1);
  const review=ctx.entries('review').filter(x=>x.record.data.artifact===previous?.digest).at(-1);
  invariant(!previous || review,'Review previous artifact before iteration');
  invariant(versions.length <= ctx.last('target').record.data.iterationLimit,'Iteration limit reached');
  const bytes=readBytes(ownedPath(ctx.root,r.file),12_000_000);
  const digest=ctx.store.keep(bytes);
  invariant(!previous || previous.record.data.artifactDigest!==digest,'Iteration requires a changed artifact');
  return {sceneId,version:versions.length+1,prompt:p.digest,promptReview:reviewed.digest,
    intakeKind:r.intakeKind??'imported',artifactDigest:digest,artifactBytes:bytes.length,source:r.artifactSource,toolVersion:r.toolVersion,
    priorArtifact:previous?.digest??null,findingRecord:review?.digest??null,revisionNote:r.revisionNote,evidenceClass:'prototype_only'};
}

function review(ctx,r) {
  const a=ctx.find(r.artifact,'import');
  const sceneId=a.record.data.sceneId;
  const versions=ctx.entries('import').filter(v=>v.record.data.sceneId===sceneId);
  invariant(versions.at(-1).digest===a.digest,'Review must use latest artifact for the scene');
  const criteria=ctx.find(a.record.data.prompt,'prompt').record.data.criteria.map(x=>x.id);
  invariant(r.findings.every(f=>criteria.includes(f.scenarioId)),'Finding outside selected scene');
  invariant(new Set(r.findings.map(f=>f.scenarioId)).size===r.findings.length,'Duplicate reviewed criterion');
  if(r.path==='approved-external') invariant(r.consentRef.trim(),'External feedback requires an actual consent reference');
  return {sceneId,artifact:a.digest,reviewer:r.reviewer,reviewedAt:r.reviewedAt,conditions:r.conditions,
    device:r.device,task:r.task,findings:r.findings,path:r.path,consentRef:r.consentRef,classification:'user signal'};
}

function packet(ctx,r) {
  const target=ctx.last('target');
  const gaps=[];
  const rows=(ctx.before.prototype?.sceneIds??[]).map(sceneId=>{
    const scene=ctx.before.scenes.find(s=>s.id===sceneId);
    const versions=ctx.entries('import').filter(v=>v.record.data.sceneId===sceneId);
    const history=versions.map(v=>({artifact:v.digest,...v.record.data,
      prompts:ctx.find(v.record.data.prompt,'prompt').record.data,
      reviews:ctx.entries('review').filter(x=>x.record.data.artifact===v.digest).map(x=>({ref:x.digest,...x.record.data}))}));
    const latest=history.at(-1);
    if(!latest) gaps.push(sceneId+': missing artifact');
    if(!latest?.reviews.length) gaps.push(sceneId+': missing review provenance');
    for(const scenario of scene.scenarios) {
      const results=latest?.reviews.flatMap(x=>x.findings.filter(f=>f.scenarioId===scenario.id).map(f=>f.result))??[];
      if(!results.length || results.includes('inconclusive') || new Set(results).size>1) gaps.push(scenario.id+': missing, conflicting or inconclusive findings');
      if(r.recommendation==='adopt' && results.includes('not_met')) gaps.push(scenario.id+': unmet criterion for adoption');
    }
    return {sceneId,history};
  });
  if(!rows.length) gaps.push('No scoped prototype scenes');
  return {status:gaps.length?'incomplete':'ready-for-human-decision',gaps,rows,targetRecord:target.digest,
    recommendation:r.recommendation,reason:r.reason,remainingRisks:r.risks,decisionRule:ctx.before.prototype?.decisionRule??null};
}

function decision(ctx,r) {
  const p=ctx.last('packet');
  invariant(p.digest===r.packet && p.record.data.status==='ready-for-human-decision','Cannot record adoption against incomplete or superseded packet');
  invariant(ctx.store.parent===p.digest,'Packet is no longer current');
  if(r.decision==='adopt') invariant(p.record.data.rows.every(row=>row.history.at(-1).reviews.every(rev=>rev.findings.every(f=>f.result==='met'))),'Unmet criteria require iterate/stop');
  return {packet:p.digest,presentationDigest:reviewedView(p,'adoption.packet-prepared',r.presentationDigest),human:r.human,decidedAt:r.decidedAt,decision:r.decision,reason:r.reason,authority:'local human decision record'};
}

export const prototypeOperations={prompt,'prompt-review':approvePrompt,import:intake,review,packet,decision};
