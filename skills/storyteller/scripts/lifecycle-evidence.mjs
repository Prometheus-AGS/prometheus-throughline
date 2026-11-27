import {createPublicKey,verify} from 'node:crypto';
import {realpathSync} from 'node:fs';
import {relative,isAbsolute,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {sha} from './confirmation.mjs';
import {invariant,readBytes,ownedPath,parse,schemaFile,validate} from './lifecycle-store.mjs';

export function legacy(command,...args) {
  const run = spawnSync(process.execPath,[fileURLToPath(new URL('./throughline.mjs',import.meta.url)),command,...args],
    {encoding:'utf8',timeout:10000,maxBuffer:4_000_000,windowsHide:true,shell:false});
  if(run.error) throw run.error;
  const report = JSON.parse(run.stdout);
  invariant(run.status === 0,report.error ?? report.disposition ?? 'Legacy packet validation failed');
  return report;
}

export function outcome(ctx,r,keyPath) {
  const afterPath = ownedPath(ctx.root,r.after);
  const afterBytes = readBytes(afterPath);
  const after = parse(afterBytes);
  const report = legacy('reconcile',ctx.workspace.beforePath,afterPath);
  invariant(sha(readBytes(afterPath)) === sha(afterBytes),'Outcome packet changed during reconciliation');
  const afterDigest = ctx.store.keep(afterBytes);
  const targetRecord = ctx.last('target');
  const decision = ctx.last('decision');
  const gaps = [];
  if (!report.complete) gaps.push('Submitted reconciliation is incomplete');
  if (decision.record.data.decision !== 'adopt') gaps.push('Human decision remains '+decision.record.data.decision);
  let proof = null;
  let provenance = null;
  if (r.proof || r.signature || keyPath) {
    invariant(r.proof && r.signature && keyPath,'Supply the complete detached proof, signature and operator-selected verifier');
    const verifierPath = realpathSync(keyPath);
    const rel = relative(ctx.root,verifierPath);
    invariant(isAbsolute(rel) || rel.split(sep)[0] === '..','Verifier must be selected outside the project');
    const pem = readBytes(verifierPath,16384);
    invariant(/^-----BEGIN PUBLIC KEY-----\r?\n[A-Za-z0-9+/=\r\n]+-----END PUBLIC KEY-----\s*$/.test(pem.toString('utf8')), 'Supply one public SPKI PEM block');
    const key = createPublicKey(pem);
    invariant(key.asymmetricKeyType === 'ed25519','Expected independently trusted Ed25519 verifier public key');
    const body = readBytes(ownedPath(ctx.root,r.proof));
    const signature = readBytes(ownedPath(ctx.root,r.signature),1024);
    invariant(signature.length === 64 && verify(null,body,key,signature),'Independent observation signature rejected');
    proof = parse(body);
    validate(schemaFile('vlbv-proof'),proof,'proof');
    invariant(proof.originDigest === ctx.origin.digest && proof.afterDigest === afterDigest &&
      proof.targetRecord === targetRecord.digest && proof.decisionRecord === decision.digest &&
      proof.build === after.release.build && proof.target === after.release.target,'Proof applies to different source, decision, target or build');
    const seen=new Set();
    for (const item of proof.scenes) {
      const scene=ctx.before.scenes.find(s=>s.id===item.sceneId);
      invariant(scene?.scenarios.some(q=>q.id===item.scenarioId),'Observation outside Origin scenes');
      const row=after.scenes.find(x=>x.id===item.sceneId);
      const evidence=row?.evidence.find(x=>x.id===item.evidenceId);
      invariant(evidence && evidence.scenarioId===item.scenarioId && evidence.artifactSha256===item.artifactSha256 &&
        evidence.kind==='finished_workflow_run' && evidence.build===proof.build && evidence.target===proof.target &&
        evidence.fixtureClass===after.release.fixtureClass && evidence.outcome===item.result,
        'Proof references an unknown, conflicting or inapplicable observation');
      invariant(!seen.has(item.evidenceId),'Duplicate proof evidence identifier');
      seen.add(item.evidenceId);
    }
    const when = Date.parse(proof.observedAt);
    invariant(Number.isFinite(when) && when >= Date.parse(decision.record.recordedAt) && when <= Date.now(),'Invalid boundary observation time');
    const der=key.export({type:'spki',format:'der'});
    provenance = {receipt:ctx.store.keep(body),signature:ctx.store.keep(signature),verifierFingerprint:sha(der),
      boundary:proof.boundary,admissionRef:proof.admissionRef,runRef:proof.runRef,observer:proof.observer,observedAt:proof.observedAt};
  } else gaps.push('Independent signed boundary observation missing');
  const scenes = ctx.before.scenes.map(scene=>{
    const row=report.scenes.find(x=>x.id===scene.id);
    const local=after.scenes.find(x=>x.id===scene.id);
    const observations=[];
    let met=row.status==='met' && row.gaps.length===0 && scene.scenarios.length>0;
    for(const scenario of scene.scenarios) {
      const proofs=proof?.scenes.filter(x=>x.sceneId===scene.id && x.scenarioId===scenario.id) ?? [];
      if(!proofs.length) met=false;
      for(const item of proofs) {
        const matched = local?.evidence.find(e=>e.id===item.evidenceId && e.scenarioId===item.scenarioId &&
          e.artifactSha256===item.artifactSha256 && e.build===after.release.build && e.target===after.release.target &&
          e.kind==='finished_workflow_run' && e.fixtureClass===after.release.fixtureClass);
        if (!matched || matched.outcome!=='passed' || item.result!=='passed') met=false;
        observations.push({...item,matched:Boolean(matched)});
      }
    }
    return {id:scene.id,mustProve:scene.mustProve,status:met?'demonstrated':'open',submitted:row,observations};
  });
  if (scenes.some(s=>s.mustProve && s.status!=='demonstrated')) gaps.push('Required scene lacks applicable independent passing observations');
  const measuredImpact=(proof?.impact??[]).filter(i=>report.valueReview.some(m=>m.id===i.measureId &&
    m.observation.status==='measured' && m.observation.result===i.result && m.observation.evidenceRef===i.evidenceRef));
  return {status:gaps.length?'open':'verified',gaps,afterDigest,metadataComplete:report.complete,build:after.release.build,
    target:after.release.target,targetRecord:targetRecord.digest,decisionRecord:decision.digest,scenes,provenance,measuredImpact};
}
