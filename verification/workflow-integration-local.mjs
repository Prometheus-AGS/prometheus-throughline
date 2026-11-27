// Attended local B4. The independently controlled observer performs human- and host-mediated
// actions. The runner executes the installed recovery and finalize commands and reads raw ledgers.
import fs from 'node:fs';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash,randomBytes,createPublicKey,verify} from 'node:crypto';
const run = promisify(execFile);
const sha = b => createHash('sha256').update(b).digest('hex');
const read = f => fs.readFileSync(f);
const json = f => JSON.parse(read(f));
const demand = (ok,msg) => { if (!ok) throw Error(msg); };
const save = (f,v) => fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n',{flag:'wx'});
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

function records(project) {
  const found={};
  function walk(dir,insideLedger=false) {
    for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
      const file=path.join(dir,e.name);
      if(e.isDirectory() && !['.agents','.git','.specify','.kbd-orchestrator','blobs'].includes(e.name)) walk(file,insideLedger||e.name==='.throughline-story');
      else if(insideLedger && e.isFile() && /^\d{8}\.json$/.test(e.name)) {
        const bytes=read(file), entry=JSON.parse(bytes);
        demand(entry.digest===sha(JSON.stringify(entry.record)),'Corrupt ledger '+file);
        found[path.relative(project,file)]={hash:sha(bytes),digest:entry.digest,record:entry.record};
      }
    }
  }
  walk(project); return found;
}

export async function runLocal({packet,root,hostRoot,evidence,fixtureRoot}) {
  const cfg=packet.local;
  const keyBytes=read(cfg.observerPublicKey);
  demand(sha(keyBytes)===cfg.observerPublicKeySha256,'Unexpected local observer public key');
  const key=createPublicKey(keyBytes);
  demand(key.asymmetricKeyType==='ed25519','Expected independent Ed25519 observer');
  const base=path.join(evidence,'local-work');
  fs.mkdirSync(base,{mode:0o700}); // EEXIST is an uncertain prior run, never an automatic retry.
  const home=path.join(base,'operator'), temp=path.join(base,'tmp');
  const projects=Object.fromEntries(['A','B','C'].map(k=>[k,path.join(base,'project-'+k)]));
  for(const dir of [home,temp,...Object.values(projects)]) fs.mkdirSync(dir,{mode:0o700});
  const env={HOME:home,USERPROFILE:home,TMPDIR:temp,TEMP:temp,TMP:temp,PATH:'/usr/bin:/bin:/usr/sbin:/sbin'};
  const ref=file=>path.relative(evidence,file);
  const relative=rel=>{demand(typeof rel==='string' && rel && !path.isAbsolute(rel) && !rel.split(/[\\/]/).some(x=>!x||x==='.'||x==='..'),'Unsafe capture reference');return rel;};
  async function command(label,script,args,cwd) {
    let result;
    try {result={...await run(process.execPath,[script,...args],{cwd,env,timeout:60000,maxBuffer:4_000_000}),status:0};}
    catch(e){if(typeof e.code!=='number'||e.signal||e.killed)throw e;result={status:e.code,stdout:e.stdout,stderr:e.stderr};}
    const file=path.join(base,label+'.command.json');
    save(file,{script,args,cwd,...result});return {...result,file};
  }
  const revision=packet.candidates.throughline.revision;
  const hostRevision=packet.candidates.host.revision;
  const installer=path.join(root,'scripts/local-pack.mjs'),pack=path.join(base,'throughline.json');
  const identityFiles=[];
  async function installStep(label,args,cwd) {
    const r=await command(label,installer,args,cwd);identityFiles.push(ref(r.file));
    demand(r.status===0,'Installation step failed: '+label);return JSON.parse(r.stdout);
  }
  await installStep('build',['build',root,revision,pack],base);
  demand(sha(read(pack))===cfg.packSha256,'Frozen pack digest mismatch');
  await installStep('inspect',['inspect',pack,cfg.packSha256],base);
  for(const [id,p] of Object.entries(projects)) {
    const prior=await installStep('before-'+id,['discover',p,'codex'],p);
    demand(prior.projectLayout==='absent','Installation not isolated');
    if(id==='C') continue;
    await installStep('install-'+id,['install',pack,cfg.packSha256,p,'codex'],p);
    const installed=await installStep('discover-'+id,['discover',p,'codex',cfg.packSha256],p);
    demand(installed.projectLayout==='installed' && installed.artifactSha256===cfg.packSha256,'Install readback failed');
  }
  for(const project of ['A','B']) {
    const story=path.join(projects[project],'story');
    fs.mkdirSync(story);
    for(const [src,dest] of [['origin','before'],['after','after']])
      fs.copyFileSync(path.join(fixtureRoot,src+'-'+project+'.json'),path.join(story,dest+'.json'),fs.constants.COPYFILE_EXCL);
  }
  // Challenges are issued sequentially. Live observer retains raw captures and signs replies.
  // Preparation may create synthetic prerequisites. It may never perform the case under test.
  async function witness(label,action,detail) {
    const challenge={schema:'throughline.b4.local-challenge/v1',nonce:randomBytes(32).toString('hex'),label,action,
      detail,revision,hostRevision,base,home,projects,fixtureRoot,requestedAt:new Date().toISOString()};
    const file=path.join(base,label+'.challenge.json'), reply=path.join(base,label+'.response.json');
    save(file,challenge);process.stderr.write('Awaiting independent observation: '+file+'\n');
    const expiry=Date.now()+30*60000;
    while(!fs.existsSync(reply+'.sig')) {demand(Date.now()<expiry,'Observer wait expired; retain this run and reconcile.');await wait(500);}
    const raw=read(reply),body=JSON.parse(raw);
    demand(verify(null,raw,key,read(reply+'.sig')) && body.challengeSha256===sha(read(file)),'Invalid observer binding for '+label);
    demand(Array.isArray(body.captures)&&body.captures.length>0,'Missing original observations');
    const refs=[ref(file),ref(reply),ref(reply+'.sig')];
    for(const c of body.captures){
      const f=path.join(evidence,relative(c.path));demand(fs.realpathSync(f)===f && fs.statSync(f).isFile() && sha(read(f))===c.sha256,'Capture changed');
      refs.push(c.path);
    }
    return {body,refs};
  }
  const matrix=json(path.join(fixtureRoot,'local-cases.json'));
  const groups=new Map(), receipts=new Map();
  for(const [id,name,project,expected,description] of matrix){
    save(path.join(base,name+'.started.json'),{id,name});
    const p=projects[project], cli=path.join(p,'.agents/bin/throughline.mjs');
    const prepared=await witness(name+'-prepare','Prepare prerequisites only',description);
    const params=prepared.body.params??{};
    const baseline=Object.fromEntries(Object.entries(projects).map(([k,v])=>[k,records(v)]));
    const outcomeFiles=[], trace=[];
    const attended=['standalone','kbd-alone','direct','evaluator','lost-ack','feature-hook'].includes(name);
    if(!attended) {
      let args;
      if(name==='no-source') args=['workflow-intake',p];
      else if(name==='wrong-project') args=['workflow-intake',p,'openspec','request.json'];
      else if(id==='WI-06'||id==='WI-07'||id==='WI-08'){
        demand(path.isAbsolute(params.metadata),'Expected installed host metadata');
        args=['host-finalize',p,project==='A'?'openspec':'speckit',relative(params.selection),params.metadata];
        if(name==='changed-template'){demand(/^[a-z0-9-]+$/.test(params.feature),'Bad feature');args.push('--after-implement',params.feature);}
        if(name==='explicit-manual')args.push('--manual-evidence');
        if(name.endsWith('-proof'))args.push('--verifier',cfg.observerPublicKey);
      } else {
        demand(typeof params.phase==='string'&&/^[a-f0-9]{64}$/.test(params.key),'Missing actual closure identity');
        args=['kbd-reconcile','--project-root',p,'--phase-id',params.phase,'--closure-key',params.key];
      }
      const commands=await Promise.all(Array.from({length:name==='concurrent-replay'?2:1},(_,i)=>command(name+'-'+i,cli,args,p)));
      for(const r of commands){outcomeFiles.push(ref(r.file));trace.push({status:r.status,data:JSON.parse(r.status===2?r.stderr:r.stdout)});}
    }
    const observed=await witness(name+'-observe',attended?'Perform the authorized case and retain raw command and state observations':'Inspect actual immutable command receipts and state without replaying',description);
    demand(observed.body.observed===true && observed.body.observation?.trim() && observed.body.case===name,'Independent observation absent');
    const current=Object.fromEntries(Object.entries(projects).map(([k,v])=>[k,records(v)]));
    const file=path.join(base,name+'.ledger-diff.json');
    const added=[];
    for(const k of Object.keys(projects)){
      for(const [f,prior] of Object.entries(baseline[k]))demand(current[k][f]?.hash===prior.hash,'Original ledger changed '+k+'/'+f);
      for(const [f,entry] of Object.entries(current[k]))if(!baseline[k][f]){
        demand(k===project,'Unselected project changed');if(entry.record.kind==='outcome')added.push(entry);
      }
    }
    save(file,{baseline,current,trace});outcomeFiles.push(ref(file));
    if(['reject','deferred','reused','absent'].includes(expected))demand(JSON.stringify(baseline)===JSON.stringify(current),'Unexpected append '+name);
    const want=expected==='successor' || expected==='verified'?'verified':'open';
    if(['verified','successor','open','manual'].includes(expected)){
      demand(added.length===1 && added[0].record.data.status===want,'Wrong Outcome state '+name);
      const wf=added[0].record.data.workflow;
      demand(wf?.host?.closureKey && wf.evidenceId && wf.host.sourceDigest,'Missing source binding '+name);
      if(params.key)demand(wf.host.closureKey===params.key,'Wrong canonical closure key');
      if(expected==='successor'){
        const priorName={'fresh-proof':'lost-ack','archive-proof':'archive','feature-proof':'feature-hook'}[name];
        demand(wf.previousOutcome===receipts.get(priorName)?.digest,'Lost open Outcome ancestry');
      }
      if(name==='unmet'||name==='withdrawn')demand(added[0].record.data.gaps.some(g=>g.toLowerCase().includes(name)),'Scope loss');
      receipts.set(name,added[0]);
    }
    if(expected==='absent')demand(!fs.existsSync(path.join(p,'.agents')),'Pack installed in host-only control');
    if(expected==='independent')demand(added.length===1 && !fs.existsSync(path.join(p,'.kbd-orchestrator')),'Standalone journey unexpectedly used host or lacked Outcome');
    for(const t of trace){
      if(expected==='reject')demand(t.status===2 && typeof t.data.error==='string','Expected diagnostic rejection');
      else if(expected==='deferred')demand(t.status===3 && t.data.disposition==='deferred' && t.data.detail,'Missing deferral diagnostic');
      else if(expected==='reused'){
        const priorName={'concurrent-replay':'lost-ack','repeat-proof':'fresh-proof','feature-manual':'feature-hook'}[name];
        demand(t.status===0 && t.data.disposition==='reused' && t.data.record===receipts.get(priorName)?.digest,'Replay did not reuse original');
      }else demand(t.status===0 && t.data.record===added[0]?.digest,'Installed CLI returned wrong receipt');
    }
    if(!groups.has(id))groups.set(id,{id,verdict:'PASS',evidence:[],negativeControls:[]});
    const refs=[...prepared.refs,...observed.refs,...outcomeFiles];
    groups.get(id).evidence.push(...refs);
    if(['reject','deferred','open','reused','absent','independent'].includes(expected)) groups.get(id).negativeControls.push({name,verdict:'PASS',evidence:refs});

  }
  groups.get('WI-01').evidence.push(...identityFiles);
  return [...groups.values()];
}
