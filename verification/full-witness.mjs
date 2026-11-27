// Run in the independent custodian's context with its authorized SSH agent.
// The producer never launches this entry point or receives the agent socket.
import net from 'node:net';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const ownerFingerprint = 'TRubhhzq1JNXqLHymdzD8y5gjreUp2wplply9PQ11H4';
const observerFingerprint = 'tnAeRRvqUoWzihK+blVm5gaVXdIipEhNUS+euJWutQ4';
const namespace = 'throughline-full-first-observation-v1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const plain = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');

function bytes(file) {
  assert.equal(fs.realpathSync(file), file, 'unexpected file alias');
  const stat = fs.lstatSync(file);
  assert(stat.isFile() && stat.size <= 64 * 1024 * 1024, 'expected a bounded regular file');
  return fs.readFileSync(file);
}

function under(root, location) {
  const rel = path.relative(root, location);
  assert(path.isAbsolute(location) && rel && !rel.startsWith('..') && !path.isAbsolute(rel), 'outside evidence root');
  assert.equal(fs.realpathSync(location), location);
  return location;
}

// Decode SSHSIG v1 with Ed25519. Verify the exact pinned key before using any
// path, effect, or signature request from the packet.
function reader(buffer) {
  let offset = 0;
  function field() {
    const size = buffer.readUInt32BE(offset);
    offset += 4;
    assert(size <= buffer.length - offset);
    const result = buffer.subarray(offset, offset + size);
    offset += size;
    return result;
  }
  return {field, end() { assert.equal(offset, buffer.length); }};
}

function sshField(value) {
  const input = Buffer.from(value);
  const prefix = Buffer.alloc(4);
  prefix.writeUInt32BE(input.length);
  return Buffer.concat([prefix, input]);
}

function verifySignature(message, armor, expectedNamespace, fingerprint) {
  const match = /^-----BEGIN SSH SIGNATURE-----\r?\n([A-Za-z0-9+/=\r\n]+?)\r?\n-----END SSH SIGNATURE-----\s*$/.exec(armor.toString());
  assert(match, 'invalid SSH signature armor');
  const binary = Buffer.from(match[1], 'base64');
  assert.equal(binary.subarray(0, 6).toString(), 'SSHSIG');
  assert.equal(binary.readUInt32BE(6), 1);
  const wire = reader(binary.subarray(10));
  const publicBlob = wire.field(), ns = wire.field(), reserved = wire.field(), algorithm = wire.field(), sig = reader(wire.field());
  wire.end();
  const pub = reader(publicBlob);
  assert.equal(createHash('sha256').update(publicBlob).digest('base64').replace(/=+$/, ''), fingerprint);
  assert.equal(pub.field().toString(), 'ssh-ed25519');
  const key = pub.field();
  pub.end();
  assert.equal(key.length, 32);
  assert.equal(ns.toString(), expectedNamespace);
  assert.equal(reserved.length, 0);
  assert(['sha256', 'sha512'].includes(algorithm.toString()));
  assert.equal(sig.field().toString(), 'ssh-ed25519');
  const signature = sig.field();
  sig.end();
  const digest = createHash(algorithm.toString()).update(message).digest();
  const signed = Buffer.concat([Buffer.from('SSHSIG'), ...[ns, reserved, algorithm, digest].map(sshField)]);
  const publicKey = createPublicKey({key:{kty:'OKP', crv:'Ed25519', x:key.toString('base64url')}, format:'jwk'});
  assert(verify(null, signed, publicKey, signature), 'signature mismatch');
}

const [packetFile, ...extra] = process.argv.slice(2);
assert(packetFile && !extra.length && path.isAbsolute(packetFile), 'supply one absolute admission path');
const packetBytes = bytes(packetFile);
verifySignature(packetBytes, bytes(packetFile + '.sig'), 'throughline-full-first-admission-v1', ownerFingerprint);
const packet = JSON.parse(packetBytes);
const admissionSha256 = sha(packetBytes);
const {source, throughline, host, evidence, observerPublic, nonce} = packet;
assert.equal(packet.schema,'throughline-full-first-admission-v1');
assert.equal(packet.boundary,'B5');assert.equal(packet.maxRuns,1);assert.equal(packet.firstPublicationAuthorized,false);
assert.deepEqual(packet.cases,['WI-01','WI-03','WI-04','WI-05']);
assert.equal(process.execPath, packet.nodePath);
for(const executable of [packet.nodePath,packet.hostBinary]){
  const pin=packet.inputs.find(i=>i.path===executable);
  assert(pin && sha(fs.readFileSync(executable))===pin.sha256);
}
assert.equal(path.dirname(evidence), path.dirname(packetFile));
assert.match(throughline, /^[0-9a-f]{40}$/);
assert.match(host, /^[0-9a-f]{40}$/);
assert(typeof nonce === 'string' && nonce.length >= 16);
const key = /^ssh-ed25519 ([A-Za-z0-9+/=]+)(?:[^\n]*)\n?$/.exec(bytes(observerPublic).toString());
assert(key && observerPublic.endsWith('.pub') && createHash('sha256').update(Buffer.from(key[1],'base64')).digest('base64').replace(/=+$/,'') === observerFingerprint);
assert(process.env.SSH_AUTH_SOCK, 'custodian agent unavailable');
const agentEnv = {PATH:'/usr/bin:/bin', SSH_AUTH_SOCK:process.env.SSH_AUTH_SOCK, SSH_ASKPASS_REQUIRE:'never'};
const git = (root, ...args) => {
  const proc = spawnSync('/usr/bin/git', ['--no-replace-objects','-C',root,...args], {env:{PATH:'/usr/bin:/bin', GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:'/dev/null'}, maxBuffer:64*1024*1024, timeout:30000});
  assert.equal(proc.status, 0, String(proc.stderr)); return proc.stdout;
};
assert.equal(git(source, 'rev-parse','HEAD').toString().trim(), throughline);
assert.equal(git(packet.hostRoot,'rev-parse','HEAD').toString().trim(), host);
assert.deepEqual(bytes(fileURLToPath(import.meta.url)), git(source,'show',throughline + ':verification/full-witness.mjs'));

function attest(file, value) {
  const payload = plain(value);
  const result = spawnSync('/usr/bin/ssh-keygen', ['-Y','sign','-f',observerPublic,'-n',namespace], {input:payload,env:agentEnv,timeout:15000});
  assert.equal(result.status, 0, 'custodian agent declined observation signature');
  verifySignature(payload, result.stdout, namespace, observerFingerprint);
  fs.writeFileSync(file, payload, {flag:'wx',mode:0o600});
  // Publish the signature atomically so the collector never sees partial bytes.
  const temporary = file + '.sig.staged';
  fs.writeFileSync(temporary,result.stdout,{flag:'wx',mode:0o600});
  fs.linkSync(temporary,file+'.sig');
  fs.unlinkSync(temporary);
}

assert(Date.now() < Date.parse(packet.limits.latestStartUtc), 'Signed startup window has ended');
attest(path.join(path.dirname(packetFile), 'observer-ready.json'), {admissionSha256, nonce, purpose:'full-ready'});
const measurementFile = path.join(evidence,'measurement.json');
// Request only signatures on independently constructed local fixture observations.
// OpenSSH agent SIGN_RESPONSE contains the raw Ed25519 signature required by lifecycle.
const observerBlob = Buffer.from(key[1],'base64');
const observerReader = reader(observerBlob);
assert.equal(observerReader.field().toString(),'ssh-ed25519');
const verifier = createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:observerReader.field().toString('base64url')}});
observerReader.end();
assert.deepEqual(bytes(path.join(path.dirname(packetFile),'observer-spki.pem')),Buffer.from(verifier.export({type:'spki',format:'pem'})));
async function signProof(document) {
  const payload = plain(document);
  const request = sshField(Buffer.concat([Buffer.from([13]),sshField(observerBlob),sshField(payload),Buffer.alloc(4)]));
  const response = await new Promise((resolve,reject)=>{
    const socket=net.connect(process.env.SSH_AUTH_SOCK);
    let data=Buffer.alloc(0);
    socket.setTimeout(10000,()=>socket.destroy(new Error('Custodian agent timeout')));
    socket.once('error',reject);
    socket.once('end',()=>reject(new Error('Short custodian agent response')));
    socket.once('connect',()=>socket.write(request));
    socket.on('data',part=>{
      data=Buffer.concat([data,part]);
      if(data.length>4096){socket.destroy(new Error('Oversized agent response'));return;}
      if(data.length>=4 && data.length===4+data.readUInt32BE()){socket.destroy();resolve(data.subarray(4));}
    });
  });
  assert.equal(response[0],14,'Agent rejected independent proof signature');
  const envelope=reader(response.subarray(1)),signature=reader(envelope.field());envelope.end();
  assert.equal(signature.field().toString(),'ssh-ed25519');const raw=signature.field();signature.end();
  assert(verify(null,payload,verifier,raw));return raw;
}
function publish(file,data) {
  fs.writeFileSync(file+'.staged',data,{flag:'wx',mode:0o600});
  fs.linkSync(file+'.staged',file);
  fs.unlinkSync(file+'.staged');
}
function readChain(story,digest) {
  const dir=under(story,path.join(story,'.throughline-story',digest));
  let parent=null;
  return fs.readdirSync(dir).filter(n=>/^\d{8}\.json$/.test(n)).sort().map((name,i)=>{
    assert.equal(name,String(i).padStart(8,'0')+'.json');
    const e=JSON.parse(bytes(path.join(dir,name)));
    assert.equal(e.record.parent,parent);assert.equal(e.record.origin.digest,digest);
    assert.equal(e.digest,sha(JSON.stringify(e.record)));parent=e.digest;
    return e;
  });
}
const labels=['direct','evaluator','replay','negative'], observed=new Map();
async function prepare(label,requestFile) {
  const req=JSON.parse(bytes(requestFile));
  assert.equal(req.admissionRef,admissionSha256);assert.equal(req.runRef,nonce+'-'+label);
  under(evidence,req.project);under(req.project,req.story);
  const beforeBytes=bytes(path.join(req.story,'before.json')),origin=JSON.parse(beforeBytes);
  assert.equal(sha(beforeBytes),req.originDigest);assert.equal(origin.fixtureClass,'synthetic');
  const expectedOrigin=JSON.parse(git(source,'show',throughline+':verification/workflow-fixtures/origin-A.json'));
  assert.deepEqual(origin.scenes[0].scenarios[0],expectedOrigin.scenes[0].scenarios[0]);
  assert.equal(origin.scenes[0].id,'RESUME');
  const records=readChain(req.story,req.originDigest);
  const decision=records.filter(e=>e.record.kind==='decision').at(-1),target=records.find(e=>e.record.kind==='target');
  assert.equal(decision.record.data.decision,'adopt');assert.equal(decision.digest,req.decisionRecord);assert.equal(target.digest,req.targetRecord);
  const fixture=git(source,'show',throughline+':verification/workflow-fixtures/reading-queue.mjs');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'full-observe-'));
  const absolute=fs.realpathSync(dir),exec=path.join(absolute,'reading-queue.mjs');
  fs.writeFileSync(exec,fixture,{mode:0o600,flag:'wx'});
  function cycle(runDir){
    const invoke=action=>{
      const result=spawnSync(packet.nodePath,[exec,action],{cwd:runDir,env:{PATH:'/usr/bin:/bin',HOME:runDir},encoding:'utf8',timeout:10000});
      assert.equal(result.status,0,result.stderr);const out=JSON.parse(result.stdout);assert.equal(out.action,action);assert.equal(out.article,'harbor-notes');
      return {action,stdout:result.stdout,stderr:result.stderr,status:result.status};
    };
    const first=invoke('select'),before=bytes(path.join(runDir,'selection.json')),second=invoke('refresh'),after=bytes(path.join(runDir,'selection.json'));
    assert.deepEqual(before,after);assert.equal(JSON.parse(after).article,'harbor-notes');
    return {first,before:before.toString(),second,after:after.toString(),fixture:sha(fixture),machine:'disposable local synthetic reading queue'};
  }
  const obs=cycle(absolute),capture=plain(obs),captureName=label+'-queue-observation.json';
  publish(path.join(evidence,captureName),capture);
  const row={id:'READ-1',scenarioId:'RESTORE-1',kind:'finished_workflow_run',build:throughline,target:absolute,fixtureClass:'synthetic',outcome:'passed',
    observed:'Independent select and refresh processes and both selection files identified harbor-notes.',sourceRef:captureName,verifier:'Northwind',artifactSha256:sha(capture)};
  const after={schemaVersion:'1.0',kind:'after',storyId:origin.storyId,revision:'full-local-1',beforeRevision:origin.revision,beforeSha256:req.originDigest,
    release:{build:throughline,target:absolute,claim:'candidate',fixtureClass:'synthetic'},reviewer:'Northwind',
    narrative:{delivered:row.observed,delta:'One local synthetic workflow observed.',userSignal:'No user signal collected.',businessImpact:'No business impact measured.'},
    scenes:[{id:'RESUME',status:'met',evidence:[row],nextAction:'Preserve observations and identity.'}]};
  publish(path.join(req.story,'observed-after.json'),plain(after));
  const proof={version:1,kind:'throughline.vlbv.observation',boundary:packet.boundary,admissionRef:req.admissionRef,runRef:req.runRef,observer:'Northwind',observedAt:new Date().toISOString(),
    originDigest:req.originDigest,targetRecord:req.targetRecord,decisionRecord:req.decisionRecord,afterDigest:sha(plain(after)),build:throughline,target:absolute,
    scenes:[{sceneId:'RESUME',scenarioId:row.scenarioId,evidenceId:row.id,artifactSha256:row.artifactSha256,observation:row.observed,result:'passed'}],impact:[]};
  async function emit(name,body){const sig=await signProof(body);publish(path.join(req.story,name+'.json'),plain(body));publish(path.join(req.story,name+'.sig'),sig);}
  await emit('observed-proof',proof);
  if(label==='negative'){
    assert(origin.scenes[0].scenarios.some(s=>s.id==='RESTORE-2'));
    await emit('incomplete-proof',proof);
    // Exercise the alternate content-addressed executable on the same selection state.
    const altBuild=sha(fixture),altExec=path.join(absolute,altBuild+'.mjs');
    fs.writeFileSync(altExec,fixture,{flag:'wx',mode:0o600});
    assert.equal(sha(bytes(altExec)),altBuild);
    const beforeAlternate=bytes(path.join(absolute,'selection.json'));
    const alternate=spawnSync(packet.nodePath,[altExec,'refresh'],{cwd:absolute,env:{PATH:'/usr/bin:/bin',HOME:absolute},encoding:'utf8',timeout:10000});
    assert.equal(alternate.status,0,alternate.stderr);assert.deepEqual(JSON.parse(alternate.stdout),{action:'refresh',article:'harbor-notes'});
    assert.deepEqual(bytes(path.join(absolute,'selection.json')),beforeAlternate);
    const negative={...proof,build:altBuild};assert.notEqual(negative.build,proof.build);
    publish(path.join(evidence,label+'-alternate-observation.json'),plain({purpose:'Synthetic mismatched-build rejection only',exec:altExec,build:altBuild,target:absolute,
      originalAfterDigest:proof.afterDigest,originalBuild:proof.build,stdout:alternate.stdout,stderr:alternate.stderr,status:alternate.status,
      explanation:'The alternate executable was observed on the original target. This negative control deliberately pairs its build ID with the original After and observation references; it cannot support a delivery claim.'}));
    await emit('wrong-build-proof',negative);
  }
  observed.set(label,{project:req.project,story:req.story,originDigest:req.originDigest,proofDigest:sha(plain(proof))});
  publish(path.join(evidence,label+'.proof-ready.json'),plain({label,admissionSha256,originDigest:req.originDigest}));
}
const checkpoints = ['replay-before-race','replay-after-race','replay-after-successor','replay-after-duplicate',
  'negative-before-invalid','negative-after-corrupt-signature','negative-after-untrusted-key','negative-after-wrong-build','negative-after-invalid','missed-before-reconcile','missed-after-reconcile'];
const snapshots=new Map(), preparationErrors=new Map();
function inventoryLedger(root) {
  const result={};
  function visit(dir){
    for(const name of fs.readdirSync(dir).sort()){
      const file=path.join(dir,name),stat=fs.lstatSync(file);
      assert(!stat.isSymbolicLink(),'Unexpected link in ledger');
      const rel=path.relative(root,file);
      if(stat.isDirectory()){result[rel]='/';visit(file);}
      else {assert(stat.isFile());result[rel]=sha(bytes(file));}
    }
  }
  visit(root);return result;
}
function captureSnapshot(point,file) {
  const request=JSON.parse(bytes(file));
  const label=point.split('-')[0];
  assert.equal(request.label,label);
  under(evidence,request.project);under(request.project,request.story);
  assert.equal(sha(bytes(path.join(request.story,'before.json'))),request.originDigest);
  const rows=readChain(request.story,request.originDigest).filter(e=>e.record.kind==='outcome' && e.record.data.workflow);
  const summary={project:request.project,story:request.story,originDigest:request.originDigest,nonce,admissionSha256,
    point,rows:rows.map(e=>({digest:e.digest,status:e.record.data.status,evidenceId:e.record.data.workflow.evidenceId}))};
  if(label==='negative'){
    summary.ledger=inventoryLedger(path.join(request.story,'.throughline-story'));
    const bindingDir=under(evidence,path.join(path.dirname(request.project),'home','.throughline','kbd-intake',sha(request.project)));
    const bindings=fs.readdirSync(bindingDir);assert.equal(bindings.length,1);
    const binding=JSON.parse(bytes(path.join(bindingDir,bindings[0])));
    assert.equal(binding.observer.verifierPath,path.join(path.dirname(packetFile),'observer-spki.pem'));
    assert.equal(binding.observer.verifierSha256,sha(bytes(binding.observer.verifierPath)));
    const selection=JSON.parse(bytes(path.join(request.project,'selection.json')));
    if(point==='negative-after-untrusted-key'){
      const proof=bytes(path.join(request.story,selection.proof)), sig=bytes(path.join(request.story,selection.signature));
      const distinct=createPublicKey(bytes(path.join(path.dirname(request.project),'distinct-observer.pub.pem')));
      assert.deepEqual(proof,bytes(path.join(request.story,'observed-proof.json')));
      assert(verify(null,proof,distinct,sig));assert(!verify(null,proof,verifier,sig));
    }
    if(point==='negative-after-wrong-build'){
      const body=bytes(path.join(request.story,selection.proof)), supplied=JSON.parse(body);
      assert(verify(null,body,verifier,bytes(path.join(request.story,selection.signature))));
      const original=JSON.parse(bytes(path.join(request.story,'observed-proof.json')));
      assert.notEqual(supplied.build,original.build);assert.deepEqual({...supplied,build:original.build},original);
    }
    if(point==='negative-after-corrupt-signature'){
      const body=bytes(path.join(request.story,selection.proof)), supplied=bytes(path.join(request.story,selection.signature));
      const good=bytes(path.join(request.story,'observed-proof.sig'));assert.equal(supplied.length,good.length);
      assert(verify(null,body,verifier,good));assert(!verify(null,body,verifier,supplied));
    }
  }
  snapshots.set(point,summary);
  publish(path.join(evidence,point+'.snapshot-ready.json'),plain(summary));
}
const deadline=Date.now()+15*60000;
while(!fs.existsSync(measurementFile)){
  for(const label of labels){
    const file=path.join(evidence,label+'.proof-request.json');
    if(!observed.has(label)&&!preparationErrors.has(label)&&fs.existsSync(file)) {
      try {await prepare(label,file);}
      catch(err){preparationErrors.set(label,err.message);publish(path.join(evidence,label+'.proof-error.json'),plain({label,error:err.message}));}
    }
  }
  for(const point of checkpoints){
    const file=path.join(evidence,point+'.snapshot-request.json');
    if(!snapshots.has(point)&&fs.existsSync(file))captureSnapshot(point,file);
  }
  assert(Date.now()<deadline,'Independent observation window expired');
  await sleep(250);
}
const measurementBytes = bytes(measurementFile);
const measurement = JSON.parse(measurementBytes);
assert.equal(measurement.admissionSha256,admissionSha256);
assert.equal(measurement.throughline,throughline);
assert.equal(measurement.host,host);
function verifyStandalone(){
const {projectA, projectB, storyA, storyB, originDigest, outcomeDigest, reflectionDigest, packPath} = measurement.standalone;
const {projectC, phaseId, closureKey, disposition} = measurement.kbd;
for (const location of [projectA,projectB,projectC,packPath]) under(evidence,location);
for (const [a,b] of [[projectA,projectB],[projectA,projectC],[projectB,projectC]]) {
  assert(a!==b && !a.startsWith(b+path.sep) && !b.startsWith(a+path.sep));
}
under(projectA,storyA); under(projectB,storyB);
const packBytes = bytes(packPath);
assert.equal(sha(packBytes),packet.packSha256);
const pack = JSON.parse(packBytes);
assert.equal(pack.revision,throughline);
for (const project of [projectA,projectB]) {
  const install = path.join(project,'.agents');
  const receipt = JSON.parse(bytes(path.join(install,'throughline-installation.json')));
  assert.equal(receipt.sha256,packet.packSha256);
  assert.equal(receipt.revision,throughline);
  for (const payload of pack.files) assert.equal(sha(bytes(under(install,path.join(install,payload.name)))),payload.sha256);
  assert(!fs.existsSync(path.join(project,'.kbd-orchestrator')));
}
assert(!fs.existsSync(path.join(projectC,'.agents')));
for (const [suffix,story] of [['A',storyA],['B',storyB]]) {
  for (const [part,file] of [['origin','before'],['after','after']]) {
    assert.deepEqual(bytes(path.join(story,file+'.json')),git(source,'show',throughline+':verification/workflow-fixtures/'+part+'-'+suffix+'.json'));
  }
  assert(JSON.parse(bytes(path.join(story,'before.json'))).scenes.some(scene=>scene.id==='RESUME'));
}
assert.equal(sha(bytes(path.join(storyA,'before.json'))),originDigest);
assert.notEqual(sha(bytes(path.join(storyB,'before.json'))),originDigest);
assert(!fs.existsSync(path.join(storyB,'.throughline-story')));
const ledger = under(storyA,path.join(storyA,'.throughline-story',originDigest));
const records = [];
const files = fs.readdirSync(ledger).filter(name => /^\d{8}\.json$/.test(name)).sort();
let parent = null;
for (const [index,name] of files.entries()) {
  assert.equal(name, String(index).padStart(8,'0')+'.json');
  const entry = JSON.parse(bytes(path.join(ledger,name)));
  assert.equal(entry.digest,sha(JSON.stringify(entry.record)));
  assert.equal(entry.record.parent,parent);
  assert.equal(entry.record.origin.digest,originDigest);
  for (const view of entry.views) {
    assert.match(view.digest,/^[a-f0-9]{64}$/);
    assert.equal(sha(bytes(path.join(ledger,'blobs',view.digest))),view.digest);
  }
  parent = entry.digest;
  records.push(entry);
}
assert.deepEqual(records.map(e=>e.record.kind), ['target','prompt','prompt-review','import','review','packet','decision','outcome','reflection']);
const [outcome,reflection] = records.slice(-2);
assert.equal(outcome.digest,outcomeDigest);
assert.equal(reflection.digest,reflectionDigest);
assert.equal(outcome.record.data.status,'open');
assert.equal(reflection.record.data.status,'open');
assert.equal(reflection.record.data.outcomeRecord,outcome.digest);
assert.equal(outcome.record.data.measuredImpact.length,0);
assert.equal(outcome.record.data.provenance,null);
assert.equal(records[6].record.data.decision,'stop');
const cBase = path.join(evidence,'work','kbd-only-C');
assert.equal(projectA,path.join(evidence,'work','project-A'));
assert.equal(projectB,path.join(evidence,'work','project-B'));
assert.equal(projectC,path.join(cBase,'project'));
const inventory = stage => JSON.parse(bytes(path.join(cBase,stage+'-inventory.json')));
const beforeInventory = inventory('before');
assert.deepEqual(inventory('after'),beforeInventory);
const expected = [projectC,path.join(cBase,'home')].flatMap(root=>['.codex','.agents','.claude'].flatMap(layout=>
  ['storyteller','project-wiring','throughline-project-wiring'].map(skill=>path.join(root,layout,'skills',skill))));
expected.push(path.join(cBase,'home','.prometheus/kbd/close-consumers'));
assert.deepEqual(beforeInventory,expected.map(name=>({name,present:false})));
for(const name of expected) assert(!fs.lstatSync(name,{throwIfNoEntry:false}));
const hostCapture = bytes(path.join(evidence,'commands','c-after-disposition.json'));
const hostCommand = JSON.parse(hostCapture);
const terminal = JSON.parse(hostCommand.stdout);
assert.equal(terminal.closure.closureKey,closureKey);
assert.equal(phaseId,'closure-phase');
assert.equal(terminal.phaseStatus,'complete');
assert.equal(terminal.disposition,disposition);
assert.equal(disposition,'CLOSED');
// Read the disposable canonical project directly with the frozen host binary.
// This child gets neither the independent signer's socket nor the operator's home.
const binaryPin = packet.inputs.find(input=>input.path===packet.hostBinary);
assert(binaryPin && sha(fs.readFileSync(packet.hostBinary))===binaryPin.sha256);
const cHome=path.join(cBase,'home');
const hostRead=spawnSync(packet.hostBinary,['kbd','--path',projectC,'phase','disposition','--id',phaseId,'--json'],{
  cwd:projectC,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024,
  env:{PATH:'/usr/bin:/bin',HOME:cHome,USERPROFILE:cHome,XDG_CONFIG_HOME:path.join(cHome,'.config'),
    XDG_DATA_HOME:path.join(cHome,'.local/share'),PROMETHEUS_DATA_DIR:path.join(cBase,'data'),
    PROMETHEUS_DEVICE_KEY_FILE:path.join(cBase,'device-key.json'),PROMETHEUS_KBD_CONTROL_PLANE:'0',
    PROMETHEUS_LEARNING_CORTEX:'0',PROMETHEUS_LEARNING_PK:'0',PROMETHEUS_PLUGIN_ROOT:path.join(cBase,'plugins')}});
assert.equal(hostRead.status,0,hostRead.stderr);
const authoritative=JSON.parse(hostRead.stdout);
assert.deepEqual(authoritative,terminal);
assert.match(authoritative.projectId,/\S/);
assert.match(authoritative.runId,/\S/);
assert.match(authoritative.binding.contractDigest,/^[0-9a-f]{64}$/);
const hostObservation={project:projectC,phaseId,projectId:authoritative.projectId,runId:authoritative.runId,
  contractDigest:authoritative.binding.contractDigest,closureKey,rawStdout:hostRead.stdout};
return {originDigest,outcomeDigest,reflectionDigest,hostObservation};
}
function verifyFullPayload(row) {
  const payload='dist/plugins/codex/prometheus-skill-pack';
  const install=under(row.home,path.join(row.home,'.codex/plugins/cache/full-first/prometheus-skill-pack/1.19.0'));
  const listing=git(packet.hostRoot,'ls-tree','-rz',host,'--',payload);
  const tree=listing.toString().split('\0').filter(Boolean);
  assert(tree.length);
  for(const line of tree) {
    const entry=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line);
    assert(entry && entry[3].startsWith(payload+'/'));
    const data=bytes(under(install,path.join(install,entry[3].slice(payload.length+1))));
    assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),entry[2]);
  }
  return {path:install,inventorySha256:sha(listing),files:tree.length};
}
function readFull(row) {
  for(const p of [row.home,row.project,row.dataDir])under(evidence,p);
  under(row.project,row.story);
  const source=bytes(path.join(row.story,'before.json'));
  const digest=sha(source),history=readChain(row.story,digest);
  const proof=observed.get(row.label);
  if(labels.includes(row.label)){
    assert(proof,preparationErrors.get(row.label)||'Independent proof missing for '+row.label);
    assert.equal(proof.project,row.project);assert.equal(proof.story,row.story);assert.equal(proof.originDigest,digest);
  }
  const full=verifyFullPayload(row);
  const query=spawnSync(packet.hostBinary,['kbd','--path',row.project,'phase','disposition','--id',row.phaseId,'--json'],{
    cwd:row.project,encoding:'utf8',timeout:30000,env:{PATH:'/usr/bin:/bin',HOME:row.home,USERPROFILE:row.home,
    PROMETHEUS_DATA_DIR:row.dataDir,PROMETHEUS_KBD_CONTROL_PLANE:'0',PROMETHEUS_LEARNING_CORTEX:'0',PROMETHEUS_LEARNING_PK:'0'}});
  assert.equal(query.status,0,query.stderr);
  const view=JSON.parse(query.stdout);assert.equal(view.closure.closureKey,row.closureKey);assert.match(view.binding.contractDigest,/^[0-9a-f]{64}$/);
  assert.equal(view.phaseStatus,'complete');
  const ledgerDir=path.join(row.story,'.throughline-story',digest);
  const outcomes=history.filter(e=>e.record.kind==='outcome'&&e.record.data.workflow);
  assert.equal(new Set(outcomes.map(e=>e.record.data.workflow.evidenceId)).size,outcomes.length);
  for(const e of outcomes){
    const data=e.record.data,w=data.workflow;
    assert.equal(w.source,'kbd');assert.equal(w.sourceBasis,'adapter-observation');
    assert.equal(w.projectKey,sha(row.project));assert.equal(w.host.closureKey,row.closureKey);
    assert.equal(w.host.projectId,view.projectId);assert.equal(w.host.phaseId,row.phaseId);assert.equal(w.host.runId,view.runId);
    if(data.status==='verified'){
      assert(proof);const stored=bytes(path.join(ledgerDir,'blobs',data.provenance.receipt));
      assert.equal(sha(stored),proof.proofDigest);
      const signed=bytes(path.join(ledgerDir,'blobs',data.provenance.signature));
      assert(verify(null,stored,verifier,signed));
      const bound=JSON.parse(stored);
      assert.equal(bound.originDigest,digest);assert.equal(bound.admissionRef,admissionSha256);
      assert.equal(bound.runRef,nonce+'-'+row.label);assert.equal(bound.build,throughline);
      assert.equal(data.target,bound.target);assert.equal(data.decisionRecord,bound.decisionRecord);assert.equal(data.build,bound.build);
      assert.equal(data.afterDigest,bound.afterDigest);assert.equal(data.targetRecord,bound.targetRecord);
    }
  }
  return {full,view,outcomes,project:row.project,story:row.story};
}
const allRows=[...(measurement.full?.rows??[]),...(measurement.full?.extraRows??[])];
function finding(label){
  const matches=allRows.filter(r=>r.label===label);assert.equal(matches.length,1,'Missing or duplicate row: '+label);
  return readFull(matches[0]);
}
function rawCommand(name,expectedStatus){
  const file=path.join(evidence,'commands',name+'.json');
  const raw=bytes(file), record=JSON.parse(raw);
  assert.equal(record.status,expectedStatus,name+' status');
  return {record,digest:sha(raw)};
}
function notification(row,name,status){
  const {record,digest}=rawCommand(name,0);
  const receipts=record.stderr.split('\n').filter(l=>l.startsWith('{')).flatMap(l=>{
    try{const obj=JSON.parse(l);return obj.schema==='kbd.close-delivery/v1'?[obj]:[];}catch{return [];}
  });
  assert.equal(receipts.length,1);assert.equal(receipts[0].closureKey,row.view.closure.closureKey);
  assert.equal(receipts[0].delivery.status,status);return digest;
}
function snapshotRows(point,row){
  const snap=snapshots.get(point);assert(snap,'Missing independent snapshot: '+point);
  assert.equal(snap.project,row.project);assert.equal(snap.story,row.story);return snap.rows;
}
const results={};
function assess(id,f) {
  const producer=measurement.full?.results?.[id];
  if(id!=='WI-01' && producer?.verdict!=='PASS'){
    results[id]={verdict:producer?.verdict==='FAIL'?'FAIL':'BLOCKED',reason:producer?.reason??'Required producer measurement unavailable'};
    return;
  }
  try{results[id]={verdict:'PASS',evidence:f()};}
  catch(err){results[id]={verdict:'FAIL',reason:err.message};}
}
assess('WI-01',verifyStandalone);
assess('WI-03',()=>{
  const direct=finding('direct'),evaluator=finding('evaluator');
  assert.notEqual(direct.project,evaluator.project);assert.notEqual(direct.view.projectId,evaluator.view.projectId);
  for(const row of [direct,evaluator])assert.deepEqual(row.outcomes.map(e=>e.record.data.status),['verified']);
  notification(direct,'direct-direct-close','acknowledged');
  const evalCmd=rawCommand('evaluator-evaluator-close',0).record;
  assert.match(evalCmd.stdout,/^CLOSED phase=.* verdict=PASS /m);
  const evalArgs=evalCmd.args;
  assert(evalArgs.includes(path.join(evaluator.full.path,'shared/scripts/kbd-phase-close-eval.sh')));
  return [direct,evaluator].map(r=>({full:r.full,canonical:r.view,outcome:r.outcomes[0].digest}));
});
assess('WI-04',()=>{
  const r=finding('replay'),missed=finding('missed');
  const before=snapshotRows('replay-before-race',r),after=snapshotRows('replay-after-race',r);
  assert.deepEqual(before.map(e=>e.status),['open']);assert.deepEqual(after,before);
  const successor=snapshotRows('replay-after-successor',r),duplicate=snapshotRows('replay-after-duplicate',r);
  assert.deepEqual(successor.map(e=>e.status),['open','verified']);assert.deepEqual(successor[0],before[0]);
  assert.deepEqual(duplicate,successor);assert.deepEqual(r.outcomes.map(e=>e.digest),successor.map(e=>e.digest));
  assert.equal(r.outcomes[1].record.data.workflow.previousOutcome,r.outcomes[0].digest);
  assert.deepEqual(missed.outcomes.map(e=>e.record.data.status),['open']);
  assert.deepEqual(snapshotRows('missed-before-reconcile',missed),[]);
  assert.deepEqual(snapshotRows('missed-after-reconcile',missed).map(e=>e.digest),[missed.outcomes[0].digest]);
  notification(r,'replay-direct-close','reconcile_required');
  for(const race of ['race-1','race-2']){
    const command=rawCommand(race,0).record;assert.equal(command.cwd,r.project);
    const response=JSON.parse(command.stdout);assert.equal(response.disposition,'reused');assert.equal(response.record,before[0].digest);
  }
  const lost=JSON.parse(bytes(path.join(path.dirname(r.project),'lost-ack-before-signal.json')));
  assert.equal(lost.status,0);assert.equal(JSON.parse(lost.stdout).record,before[0].digest);
  assert.equal(JSON.parse(rawCommand('missed-recover-missed',0).record.stdout).record,missed.outcomes[0].digest);
  return {canonical:r.view,missed:missed.view,missedOutcome:missed.outcomes[0].digest,snapshots:[before,after,successor,duplicate]};
});
assess('WI-05',()=>{
  const n=finding('negative'),exit=finding('unmet');
  const before=snapshotRows('negative-before-invalid',n),after=snapshotRows('negative-after-invalid',n);
  assert.deepEqual(after,before);assert(n.outcomes.length);assert(n.outcomes.every(e=>e.record.data.status==='open'));
  assert(n.outcomes.some(e=>e.record.data.scenes.some(s=>s.mustProve&&s.status==='open')));
  assert(exit.outcomes.length);assert(exit.outcomes.every(e=>e.record.data.status==='open'));
  const last=exit.outcomes.at(-1).record.data;
  assert.equal(last.workflow.host.disposition,'unmet');assert(last.gaps.some(g=>g.includes('unmet')));
  assert(last.gaps.some(g=>g.includes('Withdrawn')));
  const def=JSON.parse(rawCommand('negative-prerequisite',3).record.stdout);
  assert.equal(def.disposition,'deferred');assert.match(def.detail,/Select an existing story workspace/);
  for(const [tag,diagnostic] of [['corrupt-signature','Independent observation signature rejected'],['untrusted-key','Independent observation signature rejected'],['wrong-build','Proof applies to different source, decision, target or build']]){
    const point='negative-after-'+tag;
    assert.deepEqual(snapshotRows(point,n),before);
    assert.deepEqual(snapshots.get(point).ledger,snapshots.get('negative-before-invalid').ledger);
    const command=rawCommand('negative-'+tag,2).record;
    assert.equal(command.cwd,n.project);assert(command.stderr.includes(diagnostic));
  }
  const incomplete=JSON.parse(rawCommand('negative-incomplete-coverage',0).record.stdout);
  assert.equal(incomplete.status,'open');assert.equal(incomplete.record,n.outcomes.at(-1).digest);
  assert.equal(n.outcomes.at(-1).record.data.provenance.receipt,observed.get('negative').proofDigest);
  assert.equal(exit.view.closure.disposition,'unmet');
  assert(exit.view.closure.operatorExit.withdrawn.some(item=>item.id==='FULL-1'));
  return {canonical:n.view,invalidSnapshots:[before,after],negativeOutcomes:n.outcomes.map(e=>e.digest),exit:exit.view,exitGaps:last.gaps};
});
const dispositions=Object.values(results).map(r=>r.verdict);
const verdict=dispositions.every(v=>v==='PASS')?'PASS':dispositions.includes('FAIL')?'FAIL':'BLOCKED';
attest(path.join(evidence,'observer.json'),{purpose:'full-observed',nonce,admissionSha256,measurementSha256:sha(measurementBytes),verdict,results,throughline,host,limits:'Local synthetic fixture evidence only.'});
