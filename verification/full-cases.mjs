import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash, generateKeyPairSync, sign, verify} from 'node:crypto';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import * as host from './full-host.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => fs.readFileSync(file);
const json = file => JSON.parse(read(file));
const save = (file, value) => fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{mode:0o600});
function entries(story, digest) {
  const root=path.join(story,'.throughline-story',digest);
  return fs.readdirSync(root).filter(n=>/^\d{8}\.json$/.test(n)).sort().map(n=>json(path.join(root,n)));
}
function seed(ctx, h, label) {
  const story=path.join(h.project,'story'), from=ctx.standalone.storyA;
  fs.mkdirSync(story);
  const origin=json(path.join(from,'before.json'));
  if(label==='negative') {
    origin.revision += '-missing-control';
    origin.scenes[0].scenarios.push({...origin.scenes[0].scenarios[0],id:'RESTORE-2',observable:'The independently tested second entry remains unselected.'});
    save(path.join(story,'before.json'),origin);
  } else fs.copyFileSync(path.join(from,'before.json'),path.join(story,'before.json'));
  const originDigest=sha(read(path.join(story,'before.json')));
  const after=json(path.join(from,'after.json'));
  Object.assign(after,{beforeSha256:originDigest,beforeRevision:origin.revision});
  save(path.join(story,'after.json'),after);
  const cmd=(tag,args)=>JSON.parse(ctx.run(label+'-'+tag,process.execPath,[h.cli,...args],{cwd:h.project,env:h.env}));
  assert.equal(cmd('review-origin',['review',story]).beforeSha256,originDigest);
  assert.equal(cmd('confirm',['confirm',story,originDigest]).confirmed,true);
  const prior={}; let parent=null;
  for(const command of ['target','prompt','prompt-review','import','review','packet','decision']){
    const req=json(path.join(from,command+'.request.json'));
    req.originDigest=originDigest;req.parent=parent;
    if(command==='prompt-review') {req.prompt=prior.prompt.digest;req.presentationDigest=prior.prompt.presentation.find(v=>v.point==='prompt.prepared').digest;}
    if(command==='import'){req.promptReview=prior['prompt-review'].digest;fs.copyFileSync(path.join(from,req.file),path.join(story,req.file));}
    if(command==='review'){req.artifact=prior.import.digest;if(label==='negative')req.findings.push({...req.findings[0],scenarioId:'RESTORE-2',observation:'Scripted fixture records the static second entry. Runtime proof is missing.'});}
    if(command==='packet') {req.recommendation='adopt';req.reason='Synthetic integration fixture approval for testing the enabled local handoff.';}
    if(command==='decision'){req.packet=prior.packet.digest;req.presentationDigest=prior.packet.presentation.find(v=>v.point==='adoption.packet-prepared').digest; req.decision='adopt';req.reason='Scripted synthetic choice for qualification only; no real human adoption.';req.decidedAt=new Date().toISOString();}
    const name=command+'.request.json';save(path.join(story,name),req);
    const record=cmd('story-'+command,['lifecycle',story,command,name]);prior[command]=record;parent=record.digest;
  }
  return {story,origin:{storyId:origin.storyId,revision:origin.revision,digest:originDigest},targetRecord:prior.target.digest,decisionRecord:prior.decision.digest};
}
function select(h,opts={}) {
  const selected=path.join(h.home,'.throughline','kbd-intake',sha(h.project),sha(h.phaseId)+'.json');
  fs.mkdirSync(path.dirname(selected),{recursive:true,mode:0o700});
  const verifier=opts.verifier??h.verifier;
  const binding={schema:'throughline.kbd-intake/v1',projectRoot:h.project,projectId:h.projectId,runId:h.runId,phaseId:h.phaseId,
    contractDigest:h.contractDigest,kbdPath:h.binary,kbdSha256:sha(read(h.binary)),dataDir:h.dataDir,workspace:opts.missing?'missing-story':'story',origin:h.origin,
    decisionRecord:h.decisionRecord,request:'selection.json',observer:{verifierPath:verifier,verifierSha256:sha(read(verifier)),closeEvidence:path.relative(h.project,h.evidenceFile),runRef:h.runRef,admissionRef:h.admissionRef}};
  save(selected,binding);
  const {after='after.json',proof,signature}=opts;
  save(path.join(h.project,'selection.json'),{after,...(proof?{proof,signature}:{})});
}
async function askWitness(ctx,h){
  const request={project:h.project,story:h.story,originDigest:h.origin.digest,targetRecord:h.targetRecord,decisionRecord:h.decisionRecord,runRef:h.runRef,admissionRef:h.admissionRef};
  const file=path.join(ctx.packet.evidence,h.label+'.proof-request.json'), ready=path.join(ctx.packet.evidence,h.label+'.proof-ready.json');
  save(file+'.new',request);fs.linkSync(file+'.new',file);
  const end=Date.now()+120000;
  while(!fs.existsSync(ready) && Date.now()<end) {
    const failed=path.join(ctx.packet.evidence,h.label+'.proof-error.json');
    if(fs.existsSync(failed))throw new Error('Witness proof unavailable: '+json(failed).error);
    await delay(200);
  }
  assert.ok(fs.existsSync(ready),'No fresh witness proof for '+h.label);
}
const observed={after:'observed-after.json',proof:'observed-proof.json',signature:'observed-proof.sig'};
const records=h=>entries(h.story,h.origin.digest).filter(e=>e.record.data.workflow);
const snapshot=h=>records(h).map(e=>e.digest);
function checkOutcome(h,status) {
  const matches=records(h).filter(r=>r.record.data.workflow.host.closureKey===h.closureKey);
  assert.ok(matches.length);
  const entry=matches.at(-1), d=entry.record.data, w=d.workflow;
  assert.equal(entry.record.origin.digest,h.origin.digest);
  assert.equal(d.status,status);assert.equal(w.host.projectId,h.projectId);assert.equal(w.host.phaseId,h.phaseId);
  if(status==='verified'){
    const proof=json(path.join(h.story,observed.proof));
    assert.equal(d.build,proof.build);assert.equal(d.target,proof.target);assert.equal(d.decisionRecord,h.decisionRecord);
    assert.equal(d.provenance.receipt,sha(read(path.join(h.story,observed.proof))));
    assert.ok(d.scenes.every(s=>!s.mustProve || s.observations.some(o=>o.matched)));
  }
  return entry;
}
function completeLedger(h) {
  const ledger=path.join(h.story,'.throughline-story');
  return fs.readdirSync(ledger,{recursive:true,withFileTypes:true}).map(item=>{
    const file=path.join(item.parentPath,item.name);
    assert(item.isFile() || item.isDirectory(),'Unexpected special ledger entry');
    return [path.relative(ledger,file),item.isDirectory()?'directory':sha(read(file))];
  }).sort(([a],[b])=>Buffer.compare(Buffer.from(a),Buffer.from(b)));
}
const args=h=>[h.cli,'kbd-reconcile','--project-root',h.project,'--phase-id',h.phaseId,'--closure-key',h.closureKey];
function recover(ctx,h,tag,expectedStatus=0){
  return ctx.run(h.label+'-'+tag,process.execPath,args(h),{cwd:h.project,env:h.env,expectedStatus});
}
async function concurrent(ctx,h,index){
  const proc=spawn(process.execPath,args(h),{cwd:h.project,env:h.env,timeout:60000,stdio:['ignore','pipe','pipe']});
  let stdout='',stderr='';proc.stdout.on('data',b=>stdout+=b);proc.stderr.on('data',b=>stderr+=b);
  const status=await new Promise((res,rej)=>{proc.once('error',rej);proc.once('close',res);});
  save(path.join(ctx.packet.evidence,'commands','race-'+index+'.json'),{args:args(h),cwd:h.project,status,stdout,stderr});
  assert.equal(status,0,stderr);return JSON.parse(stdout);
}

function output(ctx,label) {
  return json(path.join(ctx.packet.evidence,'commands',label+'.json'));
}
function delivery(ctx,h,status) {
  const captured=output(ctx,h.label+'-'+h.mode+'-close');
  const messages=captured.stderr.split('\n').filter(line=>line.startsWith('{')).map(line=>{
    try {return JSON.parse(line);} catch {return null;}
  }).filter(message=>message?.schema==='kbd.close-delivery/v1');
  assert.equal(messages.length,1,'Expected exactly one host consumer notification');
  assert.equal(messages[0].closureKey,h.closureKey);
  assert.equal(messages[0].delivery.status,status);
}
async function checkpoint(ctx,h,name) {
  const base=path.join(ctx.packet.evidence,name+'.snapshot');
  const request={label:h.label,project:h.project,story:h.story,originDigest:h.origin.digest};
  save(base+'-request.new',request);fs.linkSync(base+'-request.new',base+'-request.json');
  const end=Date.now()+120000;
  while(!fs.existsSync(base+'-ready.json') && Date.now()<end) await delay(200);
  assert.ok(fs.existsSync(base+'-ready.json'),'Independent checkpoint unavailable: '+name);
}
function createCase(ctx,label,packageRoot) {
  const h=host.createFullHost({packet:ctx.packet,work:ctx.work,mode:label==='evaluator'?'evaluator':'direct',caseId:label,run:ctx.run});
  Object.assign(h,{label,packageRoot,cli:path.join(packageRoot,'bin/throughline.mjs'),phaseId:h.phase,
    binary:h.hostBinary,dataDir:h.env.PROMETHEUS_DATA_DIR,verifier:path.join(path.dirname(ctx.packet.evidence),'observer-spki.pem'),
    runRef:ctx.packet.nonce+'-'+label,admissionRef:ctx.admissionSha256});
  Object.assign(h,seed(ctx,h,label));
  return h;
}
function commit(h) {
  h.closureKey=host.closeFullHost(h,{runRef:h.runRef,admissionRef:h.admissionRef}).closureKey;
}
function describe(h) {
  const {label,project,story,home,dataDir,phaseId,closureKey,origin,fullRoot}=h;
  return {label,project,story,home,dataDir,phaseId,closureKey,originDigest:origin.digest,fullRoot};
}
async function normal(ctx,h,other) {
  const competing=entries(other.story,other.origin.digest).map(e=>e.digest);
  await askWitness(ctx,h);
  select(h,observed);
  host.registerFullConsumer(h,{packageRoot:h.packageRoot});
  assert.deepEqual(snapshot(h),[]);
  commit(h);
  if(h.mode==='evaluator') {
    // The installed evaluator consumes the child CLI stderr and prints its own closure summary.
    assert.match(output(ctx,h.label+'-evaluator-close').stdout,/^CLOSED phase=.* verdict=PASS /m);
  } else delivery(ctx,h,'acknowledged');
  assert.equal(records(h).length,1);
  checkOutcome(h,'verified');
  assert.deepEqual(entries(other.story,other.origin.digest).map(e=>e.digest),competing);
}
function interruptAfterAppend(h) {
  // The test-only transport launches the installed intake unchanged. Terminate
  // this transport after its actual success, before the host sees a successful exit.
  const root=path.join(h.base,'lost-ack-transport');
  fs.mkdirSync(root,{mode:0o700});
  const real=path.join(h.packageRoot,'skills/storyteller/scripts/kbd-intake.mjs');
  const capture=path.join(h.base,'lost-ack-before-signal.json');
  const entry=path.join(root,'interrupt.mjs');
  const body=[
    "import {spawnSync} from 'node:child_process';",
    "import fs from 'node:fs';",
    'const args=process.argv.slice(2);',
    'const actual=spawnSync(process.execPath,['+JSON.stringify(real)+',...args],{encoding:"utf8",timeout:20000});',
    'fs.writeFileSync('+JSON.stringify(capture)+',JSON.stringify({actualEntry:'+JSON.stringify(real)+',args,status:actual.status,stdout:actual.stdout,stderr:actual.stderr}),{flag:"wx",mode:0o600});',
    'if(actual.status!==0)process.exit(2);',
    "process.kill(process.pid,'SIGKILL');"
  ].join('\n');
  fs.writeFileSync(entry,body,{flag:'wx',mode:0o600});
  host.registerFullConsumer(h,{packageRoot:root,entryPath:entry});
  return capture;
}
async function replay(ctx,h) {
  await askWitness(ctx,h);
  select(h);
  const interrupted=interruptAfterAppend(h);
  commit(h);
  delivery(ctx,h,'reconcile_required');
  const invocation=json(interrupted);assert.equal(invocation.status,0);
  assert.equal(JSON.parse(invocation.stdout).disposition,'appended');
  assert.equal(records(h).length,1);
  const original=checkOutcome(h,'open');
  await checkpoint(ctx,h,'replay-before-race');
  const results=await Promise.all([concurrent(ctx,h,1),concurrent(ctx,h,2)]);
  assert.ok(results.every(row=>row.disposition==='reused' && row.record===original.digest));
  assert.deepEqual(snapshot(h),[original.digest]);
  await checkpoint(ctx,h,'replay-after-race');
  select(h,observed);
  const fresh=JSON.parse(recover(ctx,h,'fresh-proof'));
  assert.equal(fresh.disposition,'appended');
  const successor=checkOutcome(h,'verified');
  assert.equal(successor.record.data.workflow.previousOutcome,original.digest);
  assert.deepEqual(snapshot(h),[original.digest,successor.digest]);
  await checkpoint(ctx,h,'replay-after-successor');
  const duplicate=JSON.parse(recover(ctx,h,'duplicate-proof'));
  assert.equal(duplicate.disposition,'reused');assert.equal(duplicate.record,successor.digest);
  assert.deepEqual(snapshot(h),[original.digest,successor.digest]);
  await checkpoint(ctx,h,'replay-after-duplicate');
}
async function missed(ctx,h) {
  select(h);
  commit(h); // No host-side registration yet.
  assert.deepEqual(snapshot(h),[]);
  await checkpoint(ctx,h,'missed-before-reconcile');
  host.registerFullConsumer(h,{packageRoot:h.packageRoot});
  assert.equal(JSON.parse(recover(ctx,h,'recover-missed')).disposition,'appended');
  assert.equal(records(h).length,1);
  checkOutcome(h,'open');
  await checkpoint(ctx,h,'missed-after-reconcile');
}
async function negative(ctx,h) {
  await askWitness(ctx,h);
  select(h,{missing:true});
  host.registerFullConsumer(h,{packageRoot:h.packageRoot});
  commit(h);
  delivery(ctx,h,'reconcile_required');
  const deferred=JSON.parse(recover(ctx,h,'prerequisite',3));
  assert.equal(deferred.disposition,'deferred');assert.match(deferred.detail,/Select an existing story workspace/);
  assert.deepEqual(snapshot(h),[]);
  select(h);
  assert.equal(JSON.parse(recover(ctx,h,'absent-proof')).disposition,'appended');
  const original=checkOutcome(h,'open');
  const sig=Buffer.from(read(path.join(h.story,observed.signature)));sig[0]^=1;
  fs.writeFileSync(path.join(h.story,'corrupt.sig'),sig,{flag:'wx',mode:0o600});
  const wrongKey=generateKeyPairSync('ed25519');
  const published=read(path.join(h.story,observed.proof));
  const untrusted=sign(null,published,wrongKey.privateKey);
  assert(verify(null,published,wrongKey.publicKey,untrusted));
  assert.equal(verify(null,published,read(h.verifier),untrusted),false);
  fs.writeFileSync(path.join(h.base,'distinct-observer.pub.pem'),wrongKey.publicKey.export({type:'spki',format:'pem'}),{flag:'wx',mode:0o600});
  fs.writeFileSync(path.join(h.story,'untrusted.sig'),untrusted,{flag:'wx',mode:0o600});
  const wrongBuild=json(path.join(h.story,'wrong-build-proof.json')), validProof=JSON.parse(published);
  assert.notEqual(wrongBuild.build,validProof.build);
  assert.deepEqual({...wrongBuild,build:validProof.build},validProof);
  assert(verify(null,read(path.join(h.story,'wrong-build-proof.json')),read(h.verifier),read(path.join(h.story,'wrong-build-proof.sig'))));
  const untouched=completeLedger(h);
  await checkpoint(ctx,h,'negative-before-invalid');
  for (const [tag,choice,pattern] of [
    ['corrupt-signature',{...observed,signature:'corrupt.sig'},/Independent observation signature rejected/],
    ['untrusted-key',{...observed,signature:'untrusted.sig'},/Independent observation signature rejected/],
    ['wrong-build',{...observed,proof:'wrong-build-proof.json',signature:'wrong-build-proof.sig'},/Proof applies to different source, decision, target or build/]
  ]) {
    select(h,choice);recover(ctx,h,tag,2);
    assert.match(output(ctx,h.label+'-'+tag).stderr,pattern);
    assert.deepEqual(completeLedger(h),untouched,tag+' mutated ledger files or blobs');
    await checkpoint(ctx,h,'negative-after-'+tag);
    assert.deepEqual(snapshot(h),[original.digest]);
  }
  await checkpoint(ctx,h,'negative-after-invalid');
  select(h,{...observed,proof:'incomplete-proof.json',signature:'incomplete-proof.sig'});
  const result=JSON.parse(recover(ctx,h,'incomplete-coverage'));
  assert.equal(result.disposition,'appended');assert.equal(result.status,'open');
  const incomplete=checkOutcome(h,'open').record.data;
  assert.equal(incomplete.provenance.receipt,sha(read(path.join(h.story,'incomplete-proof.json'))));
  assert.ok(incomplete.gaps.includes('Required scene lacks applicable independent passing observations'));
  assert.equal(incomplete.scenes[0].status,'open');
}
function unmet(ctx,h) {
  select(h);
  host.registerFullConsumer(h,{packageRoot:h.packageRoot});
  h.closureKey=host.closeUnmetHost(h).closureKey;
  const record=checkOutcome(h,'open');
  assert.equal(records(h).length,1);
  assert.equal(record.record.data.workflow.host.disposition,'unmet');
  assert.ok(record.record.data.gaps.some(gap=>gap.startsWith('Withdrawn ') && gap.includes('FULL-1')));
  assert.ok(record.record.data.gaps.includes('Host disposition: unmet'));
}

export async function runCases(ctx) {
  const install=path.join(ctx.work,'full-consumer-install');
  fs.mkdirSync(install,{mode:0o700});
  const installer=path.join(ctx.packet.source,'scripts/local-pack.mjs');
  const options={cwd:install,env:ctx.env};
  ctx.run('full-consumer-install',process.execPath,[installer,'install',ctx.standalone.packPath,ctx.packet.packSha256,install,'codex'],options);
  const info=JSON.parse(ctx.run('full-consumer-discover',process.execPath,[installer,'discover',install,'codex',ctx.packet.packSha256],options));
  assert.equal(info.revision,ctx.packet.throughline);
  const pkg=path.join(install,'.agents');assert.equal(info.cli,path.join(pkg,'bin/throughline.mjs'));
  const results={}, rows=[],extraRows=[];
  const scenarios=[
    ['WI-03', async()=>{
      const a=createCase(ctx,'direct',pkg),b=createCase(ctx,'evaluator',pkg);
      await normal(ctx,a,b);rows.push(describe(a));
      await normal(ctx,b,a);rows.push(describe(b));
    }],
    ['WI-04',async()=>{
      const r=createCase(ctx,'replay',pkg);await replay(ctx,r);rows.push(describe(r));
      const m=createCase(ctx,'missed',pkg);await missed(ctx,m);extraRows.push(describe(m));
    }],
    ['WI-05',async()=>{
      const n=createCase(ctx,'negative',pkg);await negative(ctx,n);rows.push(describe(n));
      const u=createCase(ctx,'unmet',pkg);unmet(ctx,u);extraRows.push(describe(u));
    }]
  ];
  for(const [id,exercise] of scenarios) {
    try {
      await exercise();
      results[id]={verdict:'PASS',evidence:'Independent observation pending final signature; see per-project command captures and canonical ledger.'};
    } catch(error) {
      results[id]={verdict:'FAIL',reason:error.message};
    }
  }
  return {results,rows,extraRows};
}
