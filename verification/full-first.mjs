// One owner-admitted standalone and Full measurement. The observer runs under separate custody.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { runStandalone } from './wi01-standalone.mjs';
import { runCases } from './full-cases.mjs';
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
const [mode, flag, packetArg, ...extra] = process.argv.slice(2);
assert(['qualify','readback'].includes(mode) && flag==='--admission' && packetArg && extra.length === 0, 'Use qualify or readback with --admission and the signed Full-first packet');
const packetPath = fs.realpathSync(packetArg);
const dir = path.dirname(packetPath);
const ownerAllowed = path.join(dir,'owner.allowed');
assert.equal(read(ownerAllowed).toString().trim(), 'Travis '+ownerKey);
const packetBytes = verified(packetPath, 'Travis','throughline-full-first-admission-v1',ownerAllowed);
const packet = decode(packetBytes), admissionSha256 = sha(packetBytes);
assert.equal(packet.schema, 'throughline-full-first-admission-v1');
assert.deepEqual(packet.cases,['WI-01','WI-03','WI-04','WI-05']);
assert.equal(packet.firstPublicationAuthorized,false);
assert.equal(packet.maxRuns,1);
assert.equal(process.execPath,packet.nodePath);
assert.equal(fs.realpathSync(process.argv[1]),path.join(packet.source,'verification/full-first.mjs'));
for (const {path:file,sha256} of packet.inputs) assert.equal(shaFile(file),sha256,'Input changed: '+file);
for (const [repo,rev] of [[packet.source,packet.throughline],[packet.hostRoot,packet.host]]) {
  assert.equal(checked('/usr/bin/git',['--no-replace-objects','-C',repo,'rev-parse','HEAD']),rev);
  assert.equal(checked('/usr/bin/git',['-C',repo,'status','--porcelain','--untracked-files=all']),'','Candidate checkout changed');
}
const observe = (file) => verified(file,'b4-observer','throughline-full-first-observation-v1',packet.observerAllowed);
function readAttestation() {
  const message=observe(path.join(packet.evidence,'observer.json'));
  const observation=decode(message);
  assert.equal(observation.nonce,packet.nonce);
  assert.equal(observation.admissionSha256,admissionSha256);
  assert.equal(shaFile(path.join(packet.evidence,'measurement.json')),observation.measurementSha256);
  for(const id of packet.cases)assert(['PASS','FAIL','BLOCKED','NOT_EXERCISED'].includes(observation.results[id].verdict));
  return {observation,observerSha256:sha(message)};
}
function combined(results) {
  const values=packet.cases.map(id=>results[id].verdict);
  return values.every(v=>v==='PASS')?'PASS':values.includes('FAIL')?'FAIL':'BLOCKED';
}
if (mode==='readback') {
  const terminal=decode(read(path.join(packet.evidence,'terminal.json')));
  assert.equal(terminal.admissionSha256,admissionSha256);
  if (terminal.observerSha256) {
    const {observation,observerSha256}=readAttestation();
    assert.equal(observerSha256,terminal.observerSha256);
    for(const id of packet.cases)if(terminal.results[id].verdict==='PASS')assert.equal(observation.results[id].verdict,'PASS');
  } else assert(!packet.cases.some(id=>terminal.results[id].verdict==='PASS'));
  assert.equal(terminal.verdict,combined(terminal.results));
  console.log(JSON.stringify(terminal,null,2));
  process.exit(terminal.verdict==='PASS'?0:1);
}
assert(Date.now() < Date.parse(packet.limits.latestStartUtc), "Signed startup window has ended");
const ready = decode(observe(path.join(dir,'observer-ready.json')));
assert.equal(ready.admissionSha256,admissionSha256);
assert.equal(ready.nonce,packet.nonce);
assert.equal(ready.purpose,'full-ready');
const {evidence} = packet;
assert.equal(evidence,path.join(dir,'evidence'));
fs.mkdirSync(evidence, {mode:0o700}); // An existing run is never replayed.
const work = path.join(evidence,'work'), commands = path.join(evidence,'commands');
const measurementPath = path.join(evidence,'measurement.json');
const reportPath = path.join(evidence,'observer.json');
const results=Object.fromEntries(packet.cases.map(id=>[id,{verdict:'BLOCKED',reason:'No independent terminal observation yet'}]));
const receipt = (verdict, details) => put(path.join(evidence,'terminal.json'), {admissionSha256,verdict,results,...details});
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
    assert.equal(result.status,options.expectedStatus??0,label+' failed: '+(result.error?.message || result.stderr));
    return result.stdout;
  }
  process.env.PATH = env.PATH; // The frozen host fixture derives its child PATH from the current process.
  const context = {...packet,work,env,run,revision:packet.throughline};
  let standalone,kbd,full;
  try { standalone=await runStandalone(context); kbd=await runKbd(context); }
  catch(err){results['WI-01']={verdict:'FAIL',reason:err.message};}
  if(standalone) {
    try { full=await runCases({...context,packet,standalone,kbd,admissionSha256}); }
    catch(err){full={error:err.message};}
  }
  put(measurementPath+'.staged',{admissionSha256,throughline:packet.throughline,host:packet.host,standalone,kbd,full});
  for(const id of packet.cases.slice(1)) {
    const row=full?.results?.[id];
    if(row && ['FAIL','BLOCKED'].includes(row.verdict))results[id]=row;
  }
  fs.linkSync(measurementPath+'.staged',measurementPath);
  const end = Date.now()+180000;
  while (!fs.existsSync(reportPath+'.sig') && Date.now()<end) await delay(500);
  let observerSha256,reason;
  if (fs.existsSync(reportPath+'.sig')) {
    const attestation=readAttestation();
    observerSha256=attestation.observerSha256;
    for(const id of packet.cases){
      const rawPassed=id==='WI-01'?Boolean(standalone&&kbd):full?.results?.[id]?.verdict==='PASS';
      const observed=attestation.observation.results[id];
      if(rawPassed || observed.verdict==='FAIL')results[id]=observed;
    }
  } else reason='Independent signed observation was unavailable';
  const verdict=combined(results);
  receipt(verdict,{measurementSha256:shaFile(measurementPath),observerSha256,reason});
  if(verdict!=='PASS')process.exitCode=1;
} catch (err) {
  receipt(combined(results),{reason:err.message});
  process.exitCode=1;
}
