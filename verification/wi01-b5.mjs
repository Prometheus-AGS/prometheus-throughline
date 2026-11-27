// One owner-admitted WI-01 measurement. The observer runs under separate custody.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { runStandalone } from './wi01-standalone.mjs';
import { runKbd } from './wi01-kbd.mjs';

const ownerKey = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMrHL6iClCRSL7W91hCBDYipOolZcQHuRbP0JAhs39ED';
const read = p => fs.readFileSync(p);
const sha = data => createHash('sha256').update(data).digest('hex');
const shaFile = p => sha(read(p));
const put = (p, value) => fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n', {flag:'wx', mode:0o600});
const decode = bytes => JSON.parse(bytes.toString());
function capture(exe, args, options = {}) {
  return spawnSync(exe, args, {encoding:'utf8', timeout:120000, maxBuffer:16*1024*1024, ...options});
}
function checked(exe, args, options) {
  const result = capture(exe, args, options);
  assert.equal(result.status, 0, result.error?.message || result.stderr || exe);
  return result.stdout.trim();
}
function verified(file, principal, ns, allow) {
  const bytes = read(file);
  checked('/usr/bin/ssh-keygen', ['-Y','verify','-I',principal,'-n',ns,'-f',allow,'-s',file+'.sig'], {input:bytes});
  return bytes;
}
const [packetArg, ...extra] = process.argv.slice(2);
assert(packetArg && extra.length === 0, 'Supply the signed B5 admission');
const packetPath = fs.realpathSync(packetArg);
const dir = path.dirname(packetPath);
const ownerAllowed = path.join(dir,'owner.allowed');
assert.equal(read(ownerAllowed).toString().trim(), 'Travis '+ownerKey);
const packetBytes = verified(packetPath, 'Travis','throughline-integration-b5-admission-v1',ownerAllowed);
const packet = decode(packetBytes), admissionSha256 = sha(packetBytes);
assert.equal(packet.schema, 'throughline-integration-b5-admission-v1');
assert.deepEqual(packet.cases,['WI-01']);
assert.equal(packet.firstPublicationAuthorized,false);
assert.equal(packet.maxRuns,1);
assert.equal(process.execPath,packet.nodePath);
assert.equal(fs.realpathSync(process.argv[1]),path.join(packet.source,'verification/wi01-b5.mjs'));
for (const {path:file,sha256} of packet.inputs) assert.equal(shaFile(file),sha256,'Input changed: '+file);
for (const [repo,rev] of [[packet.source,packet.throughline],[packet.hostRoot,packet.host]]) {
  assert.equal(checked('/usr/bin/git',['--no-replace-objects','-C',repo,'rev-parse','HEAD']),rev);
  assert.equal(checked('/usr/bin/git',['-C',repo,'status','--porcelain','--untracked-files=all']),'','Candidate checkout changed');
}
const observe = (file) => verified(file,'b4-observer','throughline-wi01-observation-v1',packet.observerAllowed);
const ready = decode(observe(path.join(dir,'observer-ready.json')));
assert.equal(ready.admissionSha256,admissionSha256);
assert.equal(ready.nonce,packet.nonce);
assert.equal(ready.purpose,'wi01-ready');
const {evidence} = packet;
assert.equal(evidence,path.join(dir,'evidence'));
fs.mkdirSync(evidence, {mode:0o700}); // An existing run is never replayed.
const work = path.join(evidence,'work'), commands = path.join(evidence,'commands');
const measurementPath = path.join(evidence,'measurement.json');
const reportPath = path.join(evidence,'observer.json');
const receipt = (verdict, details) => put(path.join(evidence,'terminal.json'), {case:'WI-01',admissionSha256,verdict,...details});
try {
  const home = path.join(work,'operator'), tmp = path.join(work,'tmp');
  for (const p of [commands,home,tmp]) fs.mkdirSync(p,{recursive:true,mode:0o700});
  const env = {HOME:home, USERPROFILE:home, TMPDIR:tmp, PATH:path.dirname(process.execPath)+':/usr/bin:/bin:/usr/sbin:/sbin',
    GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:'/dev/null', LANG:'C', LC_ALL:'C'};
  function run(label, exe, args, options) {
    assert.match(label,/^[a-zA-Z0-9_-]+$/);
    const file = path.join(commands,label+'.json');
    assert(!fs.existsSync(file),'Duplicate command receipt: '+label);
    const startedAt = new Date().toISOString();
    const result = capture(exe,args,{cwd:options.cwd,env:options.env ?? env});
    put(file,{label,exe,args,cwd:options.cwd,startedAt,finishedAt:new Date().toISOString(),
      status:result.status,signal:result.signal,stdout:result.stdout,stderr:result.stderr,error:result.error?.message??null});
    assert.equal(result.status,0,label+' failed: '+(result.error?.message || result.stderr));
    return result.stdout;
  }
  process.env.PATH = env.PATH; // The frozen host fixture derives its child PATH from the current process.
  const context = {...packet,work,env,run,revision:packet.throughline};
  const standalone = await runStandalone(context), kbd = await runKbd(context);
  put(measurementPath+'.staged',{admissionSha256,throughline:packet.throughline,host:packet.host,standalone,kbd});
  fs.linkSync(measurementPath+'.staged',measurementPath);
  const end = Date.now()+120000;
  while (!fs.existsSync(reportPath+'.sig') && Date.now()<end) await delay(500);
  if (!fs.existsSync(reportPath+'.sig')) {
    receipt('BLOCKED',{reason:'Independent signed observation was unavailable',measurementSha256:shaFile(measurementPath)});
    process.exitCode=1;
  } else {
    const report = decode(observe(reportPath));
    assert.equal(report.admissionSha256,admissionSha256);
    assert.equal(report.nonce,packet.nonce);
    assert.equal(report.measurementSha256,shaFile(measurementPath));
    assert.equal(report.verdict,'PASS');
    receipt('PASS',{measurementSha256:report.measurementSha256,observerSha256:shaFile(reportPath),
      scope:'WI-01 isolated installation workflows using synthetic fixture choices. Delivery and impact remain unproved.'});
  }
} catch (err) {
  receipt('FAIL',{reason:err.message});
  process.exitCode=1;
}
