#!/usr/bin/env node
// B5-only adaptation of the frozen B4 verifier. Never imported by production code.
// Original B4 remains terminal FAIL; this entrypoint never changes/relabels its records.
const PRIOR_B4={runId:'TLS-B4-9b8dcc6b',candidate:'9b8dcc6b15ceec7d1b2213e5ca88c35da1b82756',artifactSha256:'703288dcbac8d0440bbeb9364357db6f0e15fb6e01be513b2f9c63a2134f76ad',journalSha256:'be04b3caa44e6da9413b436ff04678f15ddba4dbf82c34bc98b46b8fe7b8da74',targetReceiptSha256:'da720f478bc8d241168c4edd5336d597ff22726a459a6bced29c0430be5e25ee'};
import fs from 'node:fs';
import path from 'node:path';
import {createHash,createPublicKey,verify} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {makeOrigin,prototypeV1,prototypeV2} from './local-fixtures.mjs';

const SCOPE_LINEAGE='96bcd92f788ff36c1818d83db021a4c70878a1725a27d33d16428c14ccce36ed';
const MODE=process.argv[2];
const hash=b=>createHash('sha256').update(b).digest('hex');
const encode=v=>JSON.stringify(v,null,2)+'\n';
const read=p=>fs.readFileSync(p);
const json=p=>JSON.parse(read(p));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class Waiting extends Error {}
function assert(ok,message){if(!ok)throw new Error(message);}
function inside(root,p){const r=path.relative(root,p);return r===''||(!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r));}
function regular(p){assert(fs.lstatSync(p).isFile()&&!fs.lstatSync(p).isSymbolicLink(),'Expected ordinary file: '+p);return p;}
function atomic(p,value){fs.mkdirSync(path.dirname(p),{recursive:true});const t=p+'.tmp';fs.writeFileSync(t,encode(value),{flag:'wx'});fs.renameSync(t,p);}
function files(root){
  if(!fs.existsSync(root))return {};
  const out={};
  function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
    const p=path.join(dir,e.name),n=path.relative(root,p);
    assert(!e.isSymbolicLink(),'Unexpected link: '+p);
    if(e.isDirectory())walk(p);else {assert(e.isFile(),'Unexpected special file: '+p);out[n]=hash(read(p));}
  }}walk(root);return out;
}
function digestFiles(root){return hash(encode(files(root)));}
const configPath=process.env.THROUGHLINE_B5_CONFIG;
let cfg,state,root,journal,activeStarted,waitMilliseconds=0;
function save(){atomic(journal,state);}
function check(id,scenario,truth,detail,negative=false){
  assert(!state.checks.some(x=>x.id===id),'Duplicate assertion '+id);
  state.checks.push({id,scenario,negative,truth:Boolean(truth),detail,at:new Date().toISOString()});save();
  assert(truth,id+': '+detail);
}
function once(id,fn){
  const old=state.steps[id];
  if(old?.status==='done')return old.value;
  if(old?.status==='started')throw new Waiting('Uncertain interrupted step '+id+'; reconcile its original process/effect before continuation. No automatic retry.');
  state.steps[id]={status:'started',at:new Date().toISOString()};save();
  try{const value=fn();state.steps[id]={...state.steps[id],status:'done',value};save();return value;}
  catch(e){if(e instanceof Waiting){delete state.steps[id];save();}throw e;}
}
function budget(){
  const elapsed=state.activeMilliseconds+(Date.now()-activeStarted)-waitMilliseconds;
  assert(state.calls<cfg.internalCommandLimit,'Finite internal command limit exhausted');
  assert(elapsed<cfg.remainingMinutes*60000,'Admitted active-time capacity exhausted');
}
function command(id,script,args,expected=0,cwd=cfg.projectA){return once(id,()=>{
  budget();regular(script);
  const helper=path.join(path.dirname(fileURLToPath(import.meta.url)),'observe-hooks.mjs');
  const allowed=inside(cfg.source,script)&&script===path.join(cfg.source,'scripts','local-pack.mjs')||inside(state.install?.project??cfg.projectA,script)||script===helper;
  assert(allowed,'Unapproved executable path');
  state.calls++;save();
  const argv=[script,...args.map(String)];
  const result=spawnSync(process.execPath,argv,{cwd,encoding:'utf8',shell:false,windowsHide:true,timeout:20000,maxBuffer:8_000_000,
    env:{PATH:process.env.PATH??'',HOME:cfg.isolatedHome,USERPROFILE:cfg.isolatedHome,TMPDIR:cfg.temp,TEMP:cfg.temp,TMP:cfg.temp}});
  const receipt={id,boundary:'B5',runId:cfg.runId,candidate:cfg.candidate,artifactSha256:cfg.artifactSha256,project:cfg.projectA,operatorHome:cfg.isolatedHome,executable:process.execPath,argv,cwd,status:result.status,signal:result.signal,error:result.error?.message??null,stdout:result.stdout??'',stderr:result.stderr??'',observedAt:new Date().toISOString()};
  const receiptPath=path.join(root,'commands',id+'.json');atomic(receiptPath,receipt);state.commandReceipts[id]=hash(read(receiptPath));save();
  assert(!result.error&&!result.signal,'Command did not finish normally: '+id);
  assert(expected==='nonzero'?result.status!==0:result.status===expected,'Unexpected exit for '+id+': '+receipt.stderr);
  let value;try{value=JSON.parse(receipt.stdout);}catch{value=null;}
  return {value,receiptPath,receiptDigest:state.commandReceipts[id],status:result.status};
});}
function writeFixture(id,p,value){return once(id,()=>{
  assert(inside(root,p)||inside(cfg.projectA,p)||inside(cfg.projectB,p)||inside(cfg.isolatedHome,p),'Fixture outside admitted disposable roots');
  fs.mkdirSync(path.dirname(p),{recursive:true});
  fs.writeFileSync(p,typeof value==='string'||Buffer.isBuffer(value)?value:encode(value),{flag:'wx'});
  return {path:p,sha256:hash(read(p))};
});}
function request(id,description,binding,commands=[]){
  const challenge={version:1,boundary:'B5',repairDecisionRef:cfg.repairDecisionRef,priorRunId:PRIOR_B4.runId,runId:cfg.runId,candidate:cfg.candidate,artifactSha256:cfg.artifactSha256,project:cfg.projectA,operatorHome:cfg.isolatedHome,runtimeHome:cfg.runtimeHome,authStateRoot:cfg.authStateRoot,id,description,binding,commands};
  const p=path.join(root,'actions',id+'.request.json');
  if(!fs.existsSync(p))atomic(p,challenge);else assert(equal(json(p),challenge),'Action binding changed: '+id);
  return {challenge,p,digest:hash(read(p))};
}
function witness(id,description,binding,commands=[]){
  const q=request(id,description,binding,commands),p=path.join(root,'actions',id+'.response.json'),sig=p+'.sig';
  if(!fs.existsSync(p)||!fs.existsSync(sig)){
    console.log(encode({status:'WAITING_FOR_ACTUAL_ACTION',request:q.p,response:p,signature:sig,runId:cfg.runId}));
    const started=Date.now(),wait=new Int32Array(new SharedArrayBuffer(4));
    while(!fs.existsSync(p)||!fs.existsSync(sig)){
      if(Date.now()-started>cfg.attendedWaitMinutes*60000){waitMilliseconds+=Date.now()-started;throw new Waiting('Attended wait expired; retain this run, do not restart B5 without continuation authority: '+q.p);}
      Atomics.wait(wait,0,0,500);
    }
    waitMilliseconds+=Date.now()-started;
  }
  const raw=read(regular(p)),v=JSON.parse(raw),pub=createPublicKey(read(regular(cfg.observerPublicKey)));
  assert(pub.asymmetricKeyType==='ed25519'&&verify(null,raw,pub,read(regular(sig))),'Observer attestation invalid: '+id);
  assert(v.version===1&&v.challengeSha256===q.digest&&v.observer===cfg.observer&&v.runId===cfg.runId,'Attestation identity/binding mismatch');
  assert(typeof v.observedAt==='string'&&Date.parse(v.observedAt)>=Date.parse(state.startedAt)&&Date.parse(v.observedAt)<=Date.now(),'Invalid observation time');
  assert(Array.isArray(v.captures)&&v.captures.length>0,'Actual captures required');
  for(const c of v.captures){assert(typeof c.path==='string'&&inside(root,path.resolve(c.path)),'Capture outside evidence root');assert(hash(read(regular(c.path)))===c.sha256,'Capture digest mismatch');}
  assert(v.actual===true&&v.subject===description,'Attestation must describe this actual action, not a fixture');
  state.witnesses[id]={response:p,digest:hash(raw),signatureDigest:hash(read(sig)),challengeSha256:q.digest};save();
  return v.data;
}
function cli(id,args,expected=0){return command(id,state.install.cli,args,expected).value;}
function wire(id,args,expected=0){return cli(id,['wiring',...args],expected);}
function lifecycle(id,kind,fields,key,expected=0){
  const current=cli(id+'-status',['lifecycle',cfg.projectA,'status']);
  const p='request-'+id+'.json';
  writeFixture(id+'-request',path.join(cfg.projectA,p),{version:1,command:kind,originDigest:current.originDigest,parent:current.parent,...fields});
  const args=['lifecycle',cfg.projectA,kind,p];if(key)args.push(key);
  return cli(id,args,expected);
}
function operatorCommand(id,description,args,binding){
  if(args[0]==='wiring'&&['apply','trust','revoke'].includes(args[1])&&cfg.fixtureSetupAuthorization){
    assert(state.witnesses['harness-before'],'Actual reviewed fixture authority must be recorded first');
    const r=cli(id+'-authorized-fixture',args);
    return {argv:[process.execPath,state.install.cli,...args],exitStatus:0,result:r,authority:cfg.fixtureSetupAuthorization};
  }
  const data=witness(id,description,binding,[[process.execPath,state.install.cli,...args]]);
  assert(equal(data.argv,[process.execPath,state.install.cli,...args])&&data.exitStatus===0,'Actual operator command/exit required');
  return data;
}
function preset(id,scope,args){
  const plan=wire(id+'-plan',['plan',cfg.projectA,scope,...args]);
  operatorCommand(id+'-apply','Approve and apply this exact scoped manifest diff',['wiring','apply',cfg.projectA,scope,plan.reviewDigest,...args],{plan,scope});
  const listing=wire(id+'-listed',['list',cfg.projectA]);
  assert(listing.digest===plan.nextDigest,'Applied manifest differs from reviewed plan');return listing;
}
function trust(id,entry,listing,project=cfg.projectA){
  operatorCommand(id,'Trust exactly this built-in identity',['wiring','trust',project,entry,listing.digest],{project,entry,digest:listing.digest});
  const now=wire(id+'-readback',['list',project]);assert(now.entries.find(x=>x.id===entry)?.trusted,'Trust was not observed');return now;
}
function snapshot(id,p){return once(id,()=>files(p));}
function setup(){
  assert(['positive','negative'].includes(MODE)&&process.argv.length===3,'Usage: node verification/local-pack-b5.mjs positive|negative; THROUGHLINE_B5_CONFIG selects frozen input');
  assert(configPath,'THROUGHLINE_B5_CONFIG required');cfg=json(regular(configPath));
  assert(cfg.version===1&&cfg.scopeLineageDigest===SCOPE_LINEAGE&&cfg.contractDigest==='06418b47aa128a5bb788266b343933e10dc517ad847373418d2c1dd6fe3f05ca'&&cfg.boundary==='B5','Wrong effective boundary input or scope lineage');
  for(const k of ['source','root','projectA','projectB','isolatedHome','temp','package','observerPublicKey','runtimeHome','authStateRoot'])assert(path.isAbsolute(cfg[k]),'Absolute '+k+' required');
  root=fs.realpathSync(cfg.root);journal=path.join(root,'journal.json');
  assert(cfg.repairDecisionRef&&cfg.runId!==PRIOR_B4.runId&&cfg.candidate!==PRIOR_B4.candidate,'Fresh B5 repair authority and candidate required');
  assert(cfg.priorB4&&path.isAbsolute(cfg.priorB4.journal)&&path.isAbsolute(cfg.priorB4.targetReceipt)&&path.isAbsolute(cfg.priorB4.correctedOrigin),'Exact original B4 paths required');
  assert(hash(read(regular(cfg.priorB4.journal)))===PRIOR_B4.journalSha256,'Original B4 journal changed');
  assert(hash(read(regular(cfg.priorB4.targetReceipt)))===PRIOR_B4.targetReceiptSha256,'Original B4 failed target receipt changed');
  const prior=json(cfg.priorB4.journal),failed=json(cfg.priorB4.targetReceipt);
  assert(prior.runId===PRIOR_B4.runId&&prior.status==='FAIL'&&failed.status===2,'Original B4 must remain actual terminal failure');
  assert(!inside(root,fs.realpathSync(cfg.priorB4.journal))&&!inside(path.dirname(fs.realpathSync(cfg.priorB4.journal)),root),'B5 evidence cannot overlap B4');
  for(const key of ['runtimeHome','authStateRoot']){
    const actual=fs.realpathSync(cfg[key]);assert(actual===cfg[key]&&fs.statSync(actual).isDirectory(),'Select existing resolved runtime/auth directory');
    for(const disposable of [root,cfg.projectA,cfg.projectB,cfg.isolatedHome,cfg.temp])assert(!inside(actual,disposable)&&!inside(disposable,actual),'Runtime/auth state must be disjoint from every disposable B5 root');
  }
  assert(cfg.noNewModelTurn===true,'B5 scope excludes a new model turn');
  assert(!inside(cfg.source,root)&&!inside(root,cfg.source),'Evidence root must be outside source');
  for(const k of ['projectA','projectB','isolatedHome','temp'])assert(inside(root,cfg[k])&&cfg[k]!==root,'Disposable path outside evidence root');
  assert(new Set([cfg.projectA,cfg.projectB,cfg.isolatedHome,cfg.temp]).size===4,'Disposable roots must differ');
  assert(!inside(cfg.projectA,cfg.observerPublicKey)&&!inside(cfg.projectB,cfg.observerPublicKey),'Observer key must be independently outside projects');
  assert(hash(read(regular(cfg.observerPublicKey)))===cfg.observerPublicKeySha256,'Observer key changed');
  assert(/^[a-f0-9]{40}$/.test(cfg.candidate)&&/^[a-f0-9]{64}$/.test(cfg.artifactSha256),'Freeze actual candidate/package identity');
  assert(inside(root,cfg.package),'Actual package must be built inside admitted evidence root');
  assert(cfg.harness==='codex'||cfg.harness==='claude','Select actual supported harness');
  assert(Number.isInteger(cfg.callsUsedBeforeB5)&&cfg.callsUsedBeforeB5>=0&&cfg.remainingCalls>0&&cfg.callsUsedBeforeB5+cfg.remainingCalls<=500,'Cumulative 500-call ceiling, not a new budget, required');
  assert(Number.isFinite(cfg.activeMinutesUsedBeforeB5)&&cfg.activeMinutesUsedBeforeB5>=0&&cfg.remainingMinutes>0&&cfg.activeMinutesUsedBeforeB5+cfg.remainingMinutes<=240,'Original cumulative 240-active-minute ceiling required');
  assert(Number.isInteger(cfg.internalCommandLimit)&&cfg.internalCommandLimit>0&&cfg.internalCommandLimit<=250,'Finite reviewed internal command limit required');
  assert(Number.isFinite(cfg.attendedWaitMinutes)&&cfg.attendedWaitMinutes>0&&cfg.attendedWaitMinutes<=240,'Bounded attended wait required');
  assert(cfg.admissionRef&&cfg.installationAdmissionRef&&cfg.budgetDecisionDigest===cfg.contractDigest,'Admission and adopted budget inputs required');
  const configDigest=hash(read(configPath)),verifierDigest=digestFiles(path.dirname(fileURLToPath(import.meta.url)));
  if(fs.existsSync(journal)){state=json(regular(journal));assert(state.configDigest===configDigest&&state.verifierDigest===verifierDigest,'Frozen verifier/config changed');}
  else{
    assert(MODE==='positive','No original journey observations');
    state={version:1,boundary:'B5',repairDecisionRef:cfg.repairDecisionRef,priorB4:{...PRIOR_B4,status:'FAIL',reusedVerdicts:false},configDigest,verifierDigest,runId:cfg.runId,startedAt:new Date().toISOString(),calls:0,activeMilliseconds:0,steps:{},checks:[],witnesses:{},commandReceipts:{},status:'RUNNING'};save();
  }
  activeStarted=Date.now();
}
function negativeReport(){
  // Deliberately no command(), filesystem writes, imports of product code or effects.
  for(const [id,digest] of Object.entries(state.commandReceipts))assert(hash(read(regular(path.join(root,'commands',id+'.json'))))===digest,'Changed observation '+id);
  const pub=createPublicKey(read(regular(cfg.observerPublicKey)));
  for(const [id,w]of Object.entries(state.witnesses)){
    const raw=read(regular(w.response)),signature=read(regular(w.response+'.sig'));
    assert(hash(raw)===w.digest&&hash(signature)===w.signatureDigest&&verify(null,raw,pub,signature),'Changed witness '+id);
    assert(JSON.parse(raw).challengeSha256===hash(read(regular(path.join(root,'actions',id+'.request.json')))),'Changed challenge '+id);
  }
  const rows=state.checks.filter(x=>x.negative);
  const report={runId:cfg.runId,boundary:'B5',priorB4:state.priorB4,mode:'read-only negative projection',status:state.status==='PASS'&&rows.length&&rows.every(x=>x.truth)?'PASS':'NOT_EXERCISED',checks:rows,sourceStatus:state.status,windows:'NOT_EXERCISED'};
  console.log(encode(report));process.exitCode=report.status==='PASS'?0:3;
}
function positive(){
  assert(state.status!=='FAIL','Original run failed; no automatic retry or repair');
  if(state.status==='PASS'){console.log(encode(state.summary));return;}
  once('platform',()=>{assert(process.platform!=='win32','Windows qualification is deferred');const [major,minor]=process.versions.node.split('.').map(Number);assert(major>22||(major===22&&minor>=12),'Unsupported Node');return {node:process.version,platform:process.platform,executable:process.execPath};});
  for(const p of [cfg.projectA,cfg.projectB,cfg.isolatedHome,cfg.temp])once('mkdir-'+hash(p).slice(0,12),()=>{assert(!fs.existsSync(p),'Fresh disposable directory required: '+p);fs.mkdirSync(p,{recursive:true});return p;});
  const pack=path.join(cfg.source,'scripts','local-pack.mjs');
  const built=command('package-build',pack,['build',cfg.source,cfg.candidate,cfg.package]).value;
  once('built-identity',()=>{assert(built.sha256===cfg.artifactSha256&&hash(read(regular(cfg.package)))===cfg.artifactSha256,'Actual build differs from independently frozen Git-blob artifact digest');return true;});
  const no=command('project-discovery-before',pack,['discover',cfg.projectA,cfg.harness]).value;
  once('absence',()=>{check('project-absent','TLS-4',no.projectLayout==='absent','Project files absent, not yet harness proof');return true;});
  const before=witness('harness-before','Observe actual absence of both skills in the fresh isolated harness',{project:cfg.projectA,operatorHome:cfg.isolatedHome,runtimeHome:cfg.runtimeHome,authStateRoot:cfg.authStateRoot,harness:cfg.harness,candidate:cfg.candidate,noNewModelTurn:true});
  assert(before.harness===cfg.harness&&before.version&&before.session&&before.isolation&&before.skillsAbsent===true,'Actual harness baseline required');
  once('baseline-accepted',()=>{state.harnessBefore=before;return true;});
  command('package-inspect',pack,['inspect',cfg.package,cfg.artifactSha256]);
  const install=command('install',pack,['install',cfg.package,cfg.artifactSha256,cfg.projectA,cfg.harness]).value;
  state.install=install;save();
  once('installed-identity',()=>{
    assert(install.revision===cfg.candidate&&install.artifactSha256===cfg.artifactSha256,'Installed identity mismatch');
    assert(inside(cfg.projectA,install.cli)&&Array.isArray(install.schemas)&&install.schemas.length>=5,'Incomplete installed layout');
    for(const p of [...install.schemas,install.cli,...install.skills.map(s=>s.path)]){regular(p);assert(inside(cfg.projectA,fs.realpathSync(p)),'Source-linked installation');}
    check('installed-identity','TLS-4',true,'Installed files and schemas resolve inside isolated project');return true;
  });
  const after=witness('harness-after','Observe repaired installed skill discovery without a new model turn',{installed:install,baseline:state.harnessBefore,noNewModelTurn:true,runtimeHome:cfg.runtimeHome,authStateRoot:cfg.authStateRoot});
  assert(after.harness===before.harness&&after.version===before.version&&after.isolation===before.isolation&&after.noNewModelTurn===true&&equal(after.installedSkillPaths,install.skills.map(s=>s.path)),'Actual B5 installed discovery and no-new-model-turn observation required');
  once('harness-observed',()=>{check('b5-harness-discovery','TLS-4',true,'Actual absent-before and repaired installed discovery; CLI use is observed freshly below, not copied from B4');return true;});
  const installedSnapshot=snapshot('installed-files',path.join(cfg.projectA,cfg.harness==='codex'?'.agents':'.claude'));
  const occupied=command('occupied-install',pack,['install',cfg.package,cfg.artifactSha256,cfg.projectA,cfg.harness],'nonzero');
  once('occupied-observed',()=>{check('occupied-target-denied','TLS-4',occupied.status!==0&&equal(installedSnapshot,files(path.join(cfg.projectA,cfg.harness==='codex'?'.agents':'.claude'))),'Observed refusal leaves exact installed bytes unchanged',true);return true;});
  const tampered=writeFixture('tampered-package',path.join(root,'tampered-pack.json'),Buffer.concat([read(cfg.package),Buffer.from(' ')]));
  const badPack=command('tampered-inspect',pack,['inspect',tampered.path,cfg.artifactSha256],'nonzero');
  const missing=JSON.parse(read(cfg.package));missing.files=missing.files.filter(f=>!f.name.endsWith('/before.schema.json'));
  const noSchema=writeFixture('missing-schema-package',path.join(root,'missing-schema-pack.json'),JSON.stringify(missing)+'\n');
  const badSchema=command('missing-schema-inspect',pack,['inspect',noSchema.path,noSchema.sha256],'nonzero');
  once('pack-negatives',()=>{check('tampered-payload','TLS-4',badPack.status!==0,'Wrong frozen artifact bytes rejected',true);check('missing-schema','TLS-4',badSchema.status!==0,'Incomplete package inventory rejected',true);return true;});
  const origin=makeOrigin();
  assert(hash(Buffer.from(encode(origin)))===hash(read(regular(cfg.priorB4.correctedOrigin))),'B5 must use exact original corrected Origin content');
  writeFixture('origin',path.join(cfg.projectA,'before.json'),origin);
  const reviewed=cli('origin-review',['review',cfg.projectA]);
  const originDigest=hash(read(path.join(cfg.projectA,'before.json')));
  operatorCommand('confirm-origin','Review and confirm exact current corrected Origin',['confirm',cfg.projectA,originDigest],{origin,originDigest,reviewed});
  cli('candidate',['candidate',cfg.projectA]);
  once('stale-origin-injection',()=>{const p=path.join(cfg.projectA,'before.json'),original=read(p);writeFixture('original-origin-copy',path.join(root,'original-origin.json'),original);const stale=JSON.parse(original);stale.revision='stale-negative';fs.writeFileSync(p,encode(stale));return true;});
  command('stale-confirmation',state.install.cli,['candidate',cfg.projectA],'nonzero');
  once('restore-origin',()=>{fs.writeFileSync(path.join(cfg.projectA,'before.json'),read(path.join(root,'original-origin.json')));check('stale-confirmation-rejected','TLS-1',json(path.join(root,'commands','stale-confirmation.json')).status!==0,'Changed Origin cannot reuse human confirmation',true);return true;});
  const target=lifecycle('target','target',{success:origin.narrative.target,disproof:'Lost scope, artifact lineage or unproved claims presented as delivery',verifier:cfg.observer,iterationLimit:1});
  state.target=target;save();
  // Invalid delta tests use a production CLI and independently compare canonical bytes.
  const canonicalBefore=snapshot('canonical-before-deltas',path.join(cfg.projectA,'.throughline-story'));
  const delta=wire('permitted-delta',['check-delta','prompt.prepared',JSON.stringify({wordingGuidance:'Northwind local study'})]);
  wire('mixed-delta',['check-delta','prompt.prepared',JSON.stringify({wordingGuidance:'Changed',consent:true})],'nonzero');
  once('delta-assertions',()=>{check('allowed-presentation','TLS-2',delta.presentation.wordingGuidance==='Northwind local study','Allowed field changes');check('atomic-delta','TLS-2',equal(canonicalBefore,files(path.join(cfg.projectA,'.throughline-story'))),'Forbidden mixed delta leaves canonical records byte-identical',true);return true;});
  const homeBefore=snapshot('home-before-project',cfg.isolatedHome),bBefore=snapshot('b-before-project',cfg.projectB);
  let listing=preset('brand','project',['preset','branded','Northwind','prompt.prepared','Northwind local study']);
  const preview=wire('brand-preview',['preview',cfg.projectA,'Northwind']);
  once('project-scope',()=>{check('project-only','TLS-2',equal(homeBefore,files(cfg.isolatedHome))&&equal(bBefore,files(cfg.projectB)),'Project preset leaves home and second project unchanged');check('preview-no-effect','TLS-2',preview.performedEffect===false,'Pure synthetic preview');check('default-off','TLS-2',listing.entries.every(e=>!e.trusted),'No implicit execution');return true;});
  wire('validate-project',['validate',cfg.projectA]);
  listing=trust('trust-brand','Northwind',listing);
  const prompt=lifecycle('prompt','prompt',{sceneId:'SCOPE-1',tool:'manual',capability:'Local UTF-8 Markdown document, no app runtime',capabilitySource:'Frozen verifier manual-document fixture',capabilityCheckedAt:state.startedAt,accessibility:'Readable text headings; no interactive accessibility claim',export:'UTF-8 Markdown',syntheticData:'Fictional Rowan, Atlas and Cedar; no customer data',toolInstructions:'Produce a static document showing selection scope and unavailable choice; retain explicit simulation labels.'});
  const presentation=prompt.presentation.find(p=>p.point==='prompt.prepared');
  once('prompt-assertions',()=>{check('customized-prompt','TLS-2',JSON.stringify(presentation).includes('Northwind local study'),'Installed filter affects separate prompt presentation');check('prompt-identity','TLS-1',prompt.record.origin.digest===originDigest&&prompt.record.origin.sceneIds.includes('SCOPE-1'),'Exact Origin/scenes retained');return true;});
  const humanPrompt=witness('prompt-review','Review the exact neutral and manual-tool prompt',{prompt:prompt.digest,presentationDigest:presentation.digest,canonical:prompt.record.data,presentation});
  const pr=lifecycle('prompt-review','prompt-review',{prompt:prompt.digest,presentationDigest:presentation.digest,reviewer:humanPrompt.human,reviewedAt:humanPrompt.at});
  writeFixture('prototype-v1',path.join(cfg.projectA,'prototype-v1.md'),prototypeV1);
  const v1=lifecycle('import-v1','import',{promptReview:pr.digest,file:'prototype-v1.md',artifactSource:'Actual locally authored synthetic static document',toolVersion:'UTF-8 Markdown v1',revisionNote:'Initial intake; scope omission retained for review'});
  const incomplete=lifecycle('incomplete-packet','packet',{recommendation:'adopt',reason:'Negative control: no review exists',risks:['Unreviewed']});
  once('incomplete-assertion',()=>{check('missing-review-blocks','TLS-1',incomplete.record.data.status==='incomplete','No fabricated ready packet without reviewer',true);return true;});
  const h1=witness('review-v1','Observe prototype v1 under the frozen criteria',{artifact:v1.digest,artifactSha256:v1.record.data.artifactDigest,scenarios:origin.scenes[0].scenarios});
  const review1=lifecycle('review-v1','review',{artifact:v1.digest,reviewer:h1.human,reviewedAt:h1.at,conditions:h1.conditions,device:h1.device,task:h1.task,findings:h1.findings,path:'internal',consentRef:''});
  assert(h1.findings.some(f=>f.scenarioId==='SCOPE-visible'&&f.result==='not_met'),'Expected visible scope omission was not observed; preserve discrepancy');
  writeFixture('prototype-v2',path.join(cfg.projectA,'prototype-v2.md'),prototypeV2);
  const v2=lifecycle('import-v2','import',{promptReview:pr.digest,file:'prototype-v2.md',artifactSource:'Actual local revision responding to '+review1.digest,toolVersion:'UTF-8 Markdown v1',revisionNote:'Add explicit current-conversation scope and unchanged other conversation in response to scope omission'});
  const h2=witness('review-v2','Observe prototype v2 and distinguish document findings from routing proof',{artifact:v2.digest,artifactSha256:v2.record.data.artifactDigest,priorFinding:review1.digest,scenarios:origin.scenes[0].scenarios});
  const review2=lifecycle('review-v2','review',{artifact:v2.digest,reviewer:h2.human,reviewedAt:h2.at,conditions:h2.conditions,device:h2.device,task:h2.task,findings:h2.findings,path:'internal',consentRef:''});
  const packet=lifecycle('packet','packet',{recommendation:'adopt',reason:'Bounded local document and installed workflow review; no routing implementation adopted',risks:['No production routing or measured business impact','Windows not exercised']});
  const hd=witness('human-decision','Make an actual adopt, iterate or stop decision on this exact packet',{packet:packet.digest,data:packet.record.data,presentation:packet.presentation});
  const packetView=packet.presentation.find(p=>p.point==='adoption.packet-prepared');
  const decision=lifecycle('decision','decision',{packet:packet.digest,presentationDigest:packetView.digest,human:hd.human,decidedAt:hd.at,decision:hd.decision,reason:hd.reason});
  once('iteration-assertions',()=>{check('findings-driven-iteration','TLS-1',v2.record.data.priorArtifact===v1.digest&&v2.record.data.findingRecord===review1.digest&&v2.record.data.artifactDigest!==v1.record.data.artifactDigest,'Original and changed bytes retained with actual finding');return true;});
  // Remaining scenarios use the same frozen journey; no independent model reruns.
  extensionNegatives(originDigest,review2);
  localEffects(originDigest,review2);
  outcomeAndReflection(origin,target,decision,review2);
  once('installation-unchanged',()=>{check('installed-source-not-mutated','TLS-4',equal(installedSnapshot,files(path.join(cfg.projectA,cfg.harness==='codex'?'.agents':'.claude'))),'Installed files remain exact frozen bytes');return true;});
  const final=witness('independent-value-review','Independently review actual TLS-1..4 observations and all limitations',{checks:state.checks,commands:state.commandReceipts,originDigest,target:target.digest,decision:decision.digest});
  assert(final.verdict==='PASS'&&equal(final.scenarios,['TLS-1','TLS-2','TLS-3','TLS-4']),'Independent reviewer did not accept whole local value');
  assert(hash(read(regular(cfg.priorB4.journal)))===PRIOR_B4.journalSha256&&hash(read(regular(cfg.priorB4.targetReceipt)))===PRIOR_B4.targetReceiptSha256,'Original B4 evidence changed during B5');
  state.status='PASS';state.summary={runId:cfg.runId,boundary:'B5',priorB4:{...PRIOR_B4,status:'FAIL',reusedVerdicts:false},status:'PASS',scope:'one installed local synthetic journey',scenarios:['TLS-1','TLS-2','TLS-3','TLS-4'],windows:'NOT_EXERCISED',deployment:'NOT_EXERCISED',remote:'NOT_EXERCISED',checks:state.checks};save();console.log(encode(state.summary));
}

function extensionNegatives(originDigest,review){
  const helper=path.join(path.dirname(fileURLToPath(import.meta.url)),'observe-hooks.mjs');
  const filter=(id,project=cfg.projectA)=>command(id,helper,[state.install.cli,cfg.projectA,originDigest,review.digest,'filter',root,project]).value;
  const manifest=path.join(cfg.projectA,'.throughline','extensions.json');
  const saved=once('manifest-original',()=>read(manifest).toString());
  const cases={malformed:'{',duplicate:()=>{const x=JSON.parse(saved);x.entries.push(x.entries[0]);return x;},version:()=>({...JSON.parse(saved),schemaVersion:999}),unknown:()=>({...JSON.parse(saved),authority:true}),escape:()=>{const x=JSON.parse(saved);x.entries[0].source='../outside.mjs';return x;},override:()=>({schemaVersion:1,entries:[{id:'Northwind',override:true,handler:'review-export'}]})};
  for(const [id,make]of Object.entries(cases)){
    once('inject-'+id,()=>{const v=typeof make==='function'?make():make;fs.writeFileSync(manifest,typeof v==='string'?v:encode(v));return hash(read(manifest));});
    wire('reject-'+id,['validate',cfg.projectA],'nonzero');
    once('restore-'+id,()=>{fs.writeFileSync(manifest,saved);check('manifest-'+id,'TLS-2',true,'Malformed/forbidden declaration rejected before execution',true);return true;});
  }
  const badPlan=wire('scope-plan',['plan',cfg.projectA,'project','rotate','branded','Northwind','prompt.prepared','New local wording']);
  wire('cross-scope-apply',['apply',cfg.projectA,'user',badPlan.reviewDigest,'rotate','branded','Northwind','prompt.prepared','New local wording'],'nonzero');
  operatorCommand('rotate-brand','Apply a reviewed rotation that must invalidate old trust',['wiring','apply',cfg.projectA,'project',badPlan.reviewDigest,'rotate','branded','Northwind','prompt.prepared','New local wording'],{plan:badPlan});
  const changed=wire('changed-trust',['list',cfg.projectA]);
  const invalidated=filter('invalidated-filter-dispatch');
  once('trust-invalidated',()=>{check('changed-manifest-denial','TLS-2',changed.entries.every(x=>!x.trusted)&&equal(invalidated.presentation,{})&&invalidated.warnings.some(w=>w.id==='Northwind'),'Actual installed filter refuses changed effective identity',true);check('cross-scope-rejection','TLS-2',json(path.join(root,'commands','cross-scope-apply.json')).status!==0,'Project plan cannot apply to user scope',true);return true;});
  let shared=preset('shared','user',['preset','branded','Shared','prompt.prepared','Shared local wording']);
  const b=wire('user-visible-b',['list',cfg.projectB]);
  once('shared-visible',()=>{check('user-two-projects','TLS-2',shared.entries.some(x=>x.id==='Shared')&&b.entries.some(x=>x.id==='Shared'),'Explicit user declaration visible in both');check('no-inherited-trust','TLS-2',b.entries.every(x=>!x.trusted),'Second project does not inherit grants',true);return true;});
  const disabledB=filter('default-off-filter-dispatch',cfg.projectB);
  once('default-off-behavior',()=>{check('default-off-behavior','TLS-2',equal(disabledB.presentation,{})&&disabledB.warnings.some(w=>w.id==='Shared'),'Actual installed filter leaves projection unchanged before project-B trust',true);return true;});
  trust('trust-shared-a','Shared',shared,cfg.projectA);
  trust('trust-shared-b','Shared',b,cfg.projectB);
  const sharedA=filter('shared-filter-a'),sharedB=filter('shared-filter-b',cfg.projectB);
  once('shared-filter-behavior',()=>{check('trusted-user-filter-two-projects','TLS-2',sharedA.presentation.wordingGuidance==='Shared local wording'&&sharedB.presentation.wordingGuidance==='Shared local wording','Actual inherited built-in runs only after independent trust in A and B');return true;});
  const userBytes=once('user-manifest-before',()=>hash(read(path.join(cfg.isolatedHome,'.throughline','extensions.json'))));
  const overridden=preset('override','project',['override','Shared','wordingGuidance','Only project A']);
  trust('trust-overridden-a','Shared',overridden,cfg.projectA);
  const overrideA=filter('override-filter-a'),overrideB=filter('override-filter-b',cfg.projectB);
  const b2=wire('override-b',['list',cfg.projectB]);
  preset('disable-shared','project',['disable','Shared']);
  const a=wire('disable-a',['list',cfg.projectA]),b3=wire('disable-b',['list',cfg.projectB]);
  const disableA=filter('disabled-filter-a'),disableB=filter('disabled-filter-b',cfg.projectB);
  once('inheritance-assertions',()=>{check('override-local','TLS-2',b2.digest===b.digest&&hash(read(path.join(cfg.isolatedHome,'.throughline','extensions.json')))===userBytes&&overrideA.presentation.wordingGuidance==='Only project A'&&overrideB.presentation.wordingGuidance==='Shared local wording','Actual A override changes rendering while B/user bytes stay unchanged');check('disable-local','TLS-2',a.entries.find(x=>x.id==='Shared')?.disabled&&!b3.entries.find(x=>x.id==='Shared')?.disabled&&equal(disableA.presentation,{})&&disableB.presentation.wordingGuidance==='Shared local wording','Actual A disable stops rendering while trusted inherited B still renders');return true;});
  operatorCommand('revoke-brand','Revoke future use of the project built-in',['wiring','revoke',cfg.projectA,'Northwind'],{id:'Northwind'});
  const revoked=wire('revoke-readback',['list',cfg.projectA]);
  once('revoke-assertion',()=>{check('revoked-trust','TLS-2',!revoked.entries.find(x=>x.id==='Northwind').trusted,'Revoke observed',true);return true;});
}

function localEffects(originDigest,review){
  // Requires an actual committed review, never a made-up event passed to runtime.
  const listing=preset('export','project',['preset','reviewed-action','ReviewExport','prototype.reviewed']);
  trust('trust-export','ReviewExport',listing);
  const destination=path.join(root,'local export');once('export-dir',()=>{fs.mkdirSync(destination);return destination;});
  const helper=path.join(path.dirname(fileURLToPath(import.meta.url)),'observe-hooks.mjs');
  const hook=(id,mode)=>command(id,helper,[state.install.cli,cfg.projectA,originDigest,review.digest,mode,root]).value;
  const noGrant=hook('no-grant-dispatch','dispatch');
  once('no-grant-assertion',()=>{check('no-grant','TLS-3',noGrant.results.some(r=>r.status==='pending-grant')&&Object.keys(files(destination)).length===0,'Trusted action still needs destination authority',true);return true;});
  const wrongProject=wire('wrong-project-grant',['grant',cfg.projectB,'ReviewExport',listing.digest,destination],'nonzero');void wrongProject;
  const wrongDestination=wire('wrong-destination-grant',['grant',cfg.projectA,'ReviewExport',listing.digest,path.join(cfg.projectA,'.throughline')],'nonzero');void wrongDestination;
  once('grant-boundaries',()=>{check('wrong-project','TLS-3',json(path.join(root,'commands','wrong-project-grant.json')).status!==0,'A different project has no matching trusted declaration',true);check('wrong-destination','TLS-3',json(path.join(root,'commands','wrong-destination-grant.json')).status!==0&&Object.keys(files(destination)).length===0,'Control-directory export is denied without a write',true);return true;});
  operatorCommand('grant-export','Grant one destination for the local review export',['wiring','grant',cfg.projectA,'ReviewExport',listing.digest,destination],{destination,project:cfg.projectA,effect:'export-review-reference'});
  const first=hook('committed-review-export','dispatch');
  assert(first.results.some(r=>r.status==='completed'),'Observed committed review did not export');
  const replay=hook('committed-review-replay','dispatch');
  once('replay-assertion',()=>{check('same-event-replay','TLS-3',replay.results.some(r=>r.status==='completed'&&r.replay===true),'Actual identical committed event returns existing receipt');return true;});
  const receipts=wire('local-receipts',['receipts',cfg.projectA]);
  const completed=receipts.filter(r=>r.status==='completed');
  once('export-assertions',()=>{
    assert(completed.length===1,'Exactly one approved local export expected');
    const r=completed[0];assert(inside(destination,r.destination)&&hash(read(regular(r.destination)))===r.sha256,'Destination bytes must corroborate actual receipt');
    check('actual-local-export','TLS-3',true,'One observed destination artifact matches durable receipt');
    return true;
  });
  const before=snapshot('export-before-reconcile',destination);
  const rec=wire('receipt-reconcile',['reconcile',cfg.projectA,completed[0].key]);
  once('reconcile-assertion',()=>{check('receipt-reconcile-no-effect','TLS-3',rec.key===completed[0].key&&equal(before,files(destination)),'Reading durable receipt does not repeat write');return true;});
  const interrupted=hook('interrupted-receipt-control','interrupt');
  once('unknown-assertion',()=>{check('unknown-stays-open','TLS-3',interrupted.unknown.status==='unknown'&&interrupted.reconciled.status==='unknown'&&interrupted.final.status==='completed'&&interrupted.retainedOriginals,'Deliberate interruption of actual attempt/results retains originals; missing destination remains unknown, restoration reconciles without redispatch',true);return true;});
  const conflict=hook('conflicting-destination-control','conflict');
  once('conflict-assertion',()=>{check('payload-conflict','TLS-3',conflict.reconciled.status==='unknown'&&conflict.conflictingBytesUnchanged&&conflict.final.status==='completed','Occupied deterministic export with mismatched bytes cannot reconcile as success; no overwrite or duplicate dispatch',true);return true;});
  operatorCommand('revoke-export','Revoke future local export use',['wiring','revoke',cfg.projectA,'ReviewExport'],{entry:'ReviewExport'});
  const revoked=hook('revoked-export','dispatch');
  once('revoked-export-assertion',()=>{check('revoked-export','TLS-3',revoked.results.every(r=>r.status==='disabled'),'Revoked action cannot dispatch',true);return true;});
  const gate=preset('blocking-gate','project',['preset','gate','BlockReview','prototype.reviewed','block']);
  trust('trust-block-gate','BlockReview',gate);
  const chain=snapshot('before-blocking-validator',path.join(cfg.projectA,'.throughline-story'));
  const blocked=lifecycle('blocked-review','review',{artifact:review.record.data.artifact,reviewer:review.record.data.reviewer,reviewedAt:review.record.data.reviewedAt,conditions:review.record.data.conditions,device:review.record.data.device,task:review.record.data.task,findings:review.record.data.findings,path:'internal',consentRef:''},undefined,'nonzero');
  void blocked;
  once('validator-assertion',()=>{check('validator-blocks-commit','TLS-3',equal(chain,files(path.join(cfg.projectA,'.throughline-story'))),'Rejecting validator cannot approve or append',true);return true;});
  preset('remove-gate','project',['disable','BlockReview']);
  const manifest=path.join(cfg.projectA,'.throughline','extensions.json');
  const limited=once('limit-fixture',()=>{
    const original=read(manifest);writeFixture('limit-original',path.join(root,'limit-original.json'),original);
    const value=JSON.parse(original),base=value.entries.find(x=>x.id==='ReviewExport');
    value.entries.push({...base,id:'LimitExport',limits:{...base.limits,outputBytes:1}});
    const proposed=encode(value);request('limit-fixture-authority','Review bounded local handler failure injection',{before:hash(original),after:hash(proposed),destination});
    assert(cfg.fixtureSetupAuthorization,'Exact B5 fixture setup authority required for this local mutation');
    fs.writeFileSync(manifest,proposed);return hash(proposed);
  });void limited;
  const limitedList=wire('limited-list',['list',cfg.projectA]);trust('trust-limited','LimitExport',limitedList);
  operatorCommand('grant-limited','Grant the reviewed destination to the distinct bounded output-failure control',['wiring','grant',cfg.projectA,'LimitExport',limitedList.digest,destination],{project:cfg.projectA,destination,id:'LimitExport',limit:1,effect:'export-review-reference'});
  const core=snapshot('before-postcommit-failure',path.join(cfg.projectA,'.throughline-story'));
  const failed=hook('postcommit-limit-failure','dispatch');
  once('limit-assertions',()=>{check('limit-breach','TLS-3',failed.results.some(r=>r.status==='failed'&&r.reason.includes('limit')),'Actual bounded handler reports output limit failure',true);check('postcommit-failure','TLS-3',equal(core,files(path.join(cfg.projectA,'.throughline-story')))&&Object.keys(files(destination)).length===1,'Committed core and single prior export remain intact',true);return true;});
  const originalManifest=once('ordering-original',()=>read(manifest).toString());
  once('ordering-fixture',()=>{
    assert(cfg.fixtureSetupAuthorization,'Exact fixture authority required');
    const current=JSON.parse(originalManifest),base=current.entries.find(x=>x.id==='Northwind');
    assert(base,'Expected reviewed rendering preset');
    current.entries.push({...base,id:'OrderZulu',order:9,options:{wordingGuidance:'Second by stable ID'}},{...base,id:'OrderAlpha',order:9,options:{wordingGuidance:'First by stable ID'}});
    fs.writeFileSync(manifest,encode(current));return hash(read(manifest));
  });
  const orderList=wire('ordering-list',['list',cfg.projectA]);
  trust('trust-order-alpha','OrderAlpha',orderList);trust('trust-order-zulu','OrderZulu',orderList);
  const order=hook('deterministic-order','filter');
  once('order-assertion',()=>{check('deterministic-order','TLS-2',order.presentation.wordingGuidance==='Second by stable ID','Equal order sorts by stable ID, not reverse declaration order');fs.writeFileSync(manifest,originalManifest);return true;});
}

function outcomeAndReflection(origin,target,decision,review){
  const observed=witness('boundary-proof','Supply independently observed local-pack After and detached proof, without simulated routing claims',{origin:hash(read(path.join(cfg.projectA,'before.json'))),target:target.digest,decision:decision.digest,build:cfg.candidate,targetPath:cfg.projectA,commands:state.commandReceipts});
  assert(observed.after&&observed.proof&&observed.signature,'Actual proof files required');
  for(const p of [observed.after,observed.proof,observed.signature])assert(inside(root,p),'Proof files outside evidence root');
  const proofBytes=read(regular(observed.proof)),sig=read(regular(observed.signature)),pub=createPublicKey(read(cfg.observerPublicKey));
  assert(verify(null,proofBytes,pub,sig),'Independent proof signature invalid');
  const p=JSON.parse(proofBytes),after=json(regular(observed.after));
  assert(p.observer===cfg.observer&&p.admissionRef===cfg.admissionRef&&p.boundary==='B5'&&p.runRef===cfg.runId,'Proof not bound to actual admission');
  assert(p.build===cfg.candidate&&p.target===cfg.projectA&&p.afterDigest===hash(read(observed.after)),'Proof build/target mismatch');
  for(const row of p.scenes){
    const receipt=Object.values(state.commandReceipts).includes(row.artifactSha256);
    const item=after.scenes.flatMap(s=>s.evidence).find(e=>e.id===row.evidenceId&&e.artifactSha256===row.artifactSha256);
    assert(item&&inside(root,path.resolve(item.sourceRef))&&hash(read(regular(item.sourceRef)))===row.artifactSha256,'Proof must reference retained exact source bytes');
    assert(receipt||Object.values(state.witnesses).some(w=>json(w.response).captures.some(c=>c.sha256===row.artifactSha256)),'Proof reference not in independently captured evidence set');
  }
  writeFixture('after',path.join(cfg.projectA,'after.json'),read(observed.after));
  writeFixture('proof',path.join(cfg.projectA,'proof.json'),proofBytes);
  writeFixture('proof-signature',path.join(cfg.projectA,'proof.sig'),sig);
  const missing={...after,scenes:[]};writeFixture('after-missing',path.join(cfg.projectA,'after-missing.json'),missing);
  const report=cli('reconcile-incomplete',['reconcile',path.join(cfg.projectA,'before.json'),path.join(cfg.projectA,'after-missing.json')]);
  once('incomplete-report-assertion',()=>{check('exit-zero-incomplete','TLS-1',report.complete===false,'Successful metadata command does not close missing scenes',true);return true;});
  const noProof=lifecycle('outcome-no-proof','outcome',{after:'after.json',proof:'',signature:''});
  once('metadata-only-assertion',()=>{check('metadata-not-proof','TLS-1',noProof.record.data.status==='open','Metadata-complete packet requires independent proof',true);return true;});
  const out=lifecycle('outcome','outcome',{after:'after.json',proof:'proof.json',signature:'proof.sig'},cfg.observerPublicKey);
  once('verified-outcome-assertion',()=>{check('verified-local-outcome','TLS-1',out.record.data.status==='verified'&&out.record.origin.digest===p.originDigest,'Independent observations apply only to this installed local candidate');return true;});
  const fields={outcome:out.digest,conclusions:[{sceneId:'SCOPE-1',evidenceRef:'unknown-source',change:'Unsupported negative control',whatWorked:'Not established',whatFailed:'Provenance absent'}],followUps:[{sceneId:'SCOPE-1',evidenceRef:'unknown-source',decision:'Keep open',owner:cfg.observer,nextAction:'Obtain evidence'}]};
  const bad=lifecycle('reflection-negative','reflection',fields);
  once('reflection-provenance-assertion',()=>{check('unsupported-reflection','TLS-1',bad.record.data.status==='open','Untraceable conclusions remain open',true);return true;});
  const real=witness('reflection-input','Write evidence-linked Reflection and specific follow-up decisions',{outcome:out.digest,target:target.digest,review:review.digest,evidence:out.record.data.provenance});
  const reflection=lifecycle('reflection','reflection',{outcome:out.digest,conclusions:real.conclusions,followUps:real.followUps});
  once('reflection-assertion',()=>{check('evidence-linked-reflection','TLS-1',reflection.record.data.status==='evidence-reviewed'&&reflection.record.data.measuredImpact.length===0,'Original value compared with observations; no invented business impact');return true;});
}
try{setup();if(MODE==='negative')negativeReport();else positive();}
catch(error){
  const waiting=error instanceof Waiting;
  if(state&&MODE==='positive'){state.status=waiting?'BLOCKED':'FAIL';state.problem=error.message;save();}
  console.error(encode({status:waiting?'BLOCKED':'FAIL',reason:error.message,runId:cfg?.runId??null}));process.exitCode=waiting?3:2;
}finally{
  if(state&&MODE==='positive'&&activeStarted){state.activeMilliseconds+=Date.now()-activeStarted-waitMilliseconds;save();}
}
