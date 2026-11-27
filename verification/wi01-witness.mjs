// Run in the independent custodian's context with its authorized SSH agent.
// The producer never launches this entry point or receives the agent socket.
import fs from 'node:fs';
import path from 'node:path';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const ownerFingerprint = 'TRubhhzq1JNXqLHymdzD8y5gjreUp2wplply9PQ11H4';
const observerFingerprint = 'tnAeRRvqUoWzihK+blVm5gaVXdIipEhNUS+euJWutQ4';
const namespace = 'throughline-wi01-observation-v1';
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
verifySignature(packetBytes, bytes(packetFile + '.sig'), 'throughline-integration-b5-admission-v1', ownerFingerprint);
const packet = JSON.parse(packetBytes);
const admissionSha256 = sha(packetBytes);
const {source, throughline, host, evidence, observerPublic, nonce} = packet;
assert.equal(process.execPath, packet.nodePath);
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
assert.deepEqual(bytes(fileURLToPath(import.meta.url)), git(source,'show',throughline + ':verification/wi01-witness.mjs'));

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

attest(path.join(path.dirname(packetFile), 'observer-ready.json'), {admissionSha256, nonce, purpose:'wi01-ready'});
const measurementFile = path.join(evidence,'measurement.json');
const deadline = Date.now() + 15*60000;
while (!fs.existsSync(measurementFile)) {
  assert(Date.now() < deadline, 'measurement deadline elapsed');
  await sleep(500);
}
const measurementBytes = bytes(measurementFile);
const measurement = JSON.parse(measurementBytes);
assert.equal(measurement.admissionSha256,admissionSha256);
assert.equal(measurement.throughline,throughline);
assert.equal(measurement.host,host);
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
attest(path.join(evidence,'observer.json'), {purpose:'wi01-observed',nonce,admissionSha256,measurementSha256:sha(measurementBytes),verdict:'PASS',throughline,host,originDigest,outcomeDigest,reflectionDigest,hostDisposition:disposition,hostObservation,closureKey,hostDispositionCaptureSha256:sha(hostCapture),limits:'Synthetic decisions and open Outcome. No delivery or publication claim.'});
