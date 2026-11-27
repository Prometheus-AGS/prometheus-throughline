// Full-first boundary driver. Call only from the owner-admitted local qualification
// process. Every write targets a newly-created disposable project or operator home.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const payload = 'dist/plugins/codex/prometheus-skill-pack';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file));
function write(file, value) {
  fs.mkdirSync(path.dirname(file), {recursive:true,mode:0o700});
  fs.writeFileSync(file, JSON.stringify(value,null,2)+'\n', {flag:'wx',mode:0o600});
}
function installedFull(hostRoot, revision, home) {
  const src = path.join(hostRoot,payload);
  const dst = path.join(home,'.codex/plugins/cache/full-first/prometheus-skill-pack/1.19.0');
  const listing = execFileSync('/usr/bin/git',['--no-replace-objects','-C',hostRoot,'ls-tree','-rz',revision,'--',payload],{maxBuffer:32*1024*1024}).toString();
  const rows = listing.split('\0').filter(Boolean);
  assert(rows.length,'Missing frozen Codex Full distribution');
  for(const row of rows) {
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t(.+)$/.exec(row);
    assert(match && match[3].startsWith(payload+'/'),'Unexpected Full payload entry');
    const rel = match[3].slice(payload.length+1), original = path.join(src,rel), file = path.join(dst,rel);
    assert.equal(fs.realpathSync(original),original);
    const bytes = fs.readFileSync(original);
    const id = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(id,match[2], 'Changed Full source '+rel);
    fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
    fs.writeFileSync(file,bytes,{flag:'wx',mode:match[1]==='100755'?0o700:0o600});
    assert.equal(sha(fs.readFileSync(file)),sha(bytes));
  }
  const manifest = json(path.join(dst,'.codex-plugin/plugin.json'));
  assert.equal(manifest.name,'prometheus-skill-pack');
  assert.equal(manifest.version,'1.19.0');
  return {root:dst,files:rows.length,manifest,revision,inventorySha256:sha(listing)};
}

export function createFullHost({packet,work,mode,caseId=mode,run}) {
  assert(['direct','evaluator'].includes(mode));
  assert.match(caseId,/^[a-z][a-z0-9-]*$/);
  assert(!fs.existsSync(path.join(work,caseId)), 'Fresh project required');
  const {fixture,eventCounts} = require(path.join(packet.hostRoot,'scripts/tests/lib/kbd-phase-closure-adapter.mjs'));
  const setup=[], startedAt=Date.now();
  const ctx=fixture(work,caseId,packet.hostBinary,{observe:receipt=>setup.push(receipt)});
  write(path.join(ctx.base,'setup.json'),setup);
  const home=ctx.env.HOME;
  const full=installedFull(packet.hostRoot,packet.host,home);
  write(path.join(ctx.base,'installed-full.json'),full);
  const env={...ctx.env,PATH:[path.dirname(packet.hostBinary),path.dirname(process.execPath),'/usr/bin','/bin','/usr/sbin','/sbin'].join(path.delimiter)};
  const opts={cwd:ctx.project,env};
  const prefix=['kbd','--path',ctx.project];
  const command=(label,exe,args)=>run(caseId+'-'+label,exe,args,opts);
  const view=label=>JSON.parse(command(label,packet.hostBinary,[...prefix,'phase','disposition','--id',ctx.phase,'--json']));
  const phaseContract=path.join(ctx.phaseDir,'adopted-contract.json');
  const contract=json(phaseContract);
  contract.scenarioMatrix=[{...contract.scenarioMatrix[0],id:'FULL-1',productionEntry:'Canonical Full project and evaluator',
    oracle:'Read installed Full plugin identity and rehash every installed payload against frozen Git objects.',
    evidence:'installed-full.json',negativeControl:'Missing or altered payload prevents qualification.'}];
  contract.functionalScope=['FULL-1'];
  fs.writeFileSync(phaseContract,JSON.stringify(contract,null,2)+'\n');
  command('adopt','/bin/bash',[path.join(full.root,'shared/scripts/kbd-contract-adopt.sh'),path.relative(ctx.project,phaseContract)]);
  const bindingView=view('before-disposition');
  assert(bindingView.contractBound && !bindingView.closure);
  return {...ctx,home,phaseContract,fullRoot:full.root,full,mode,caseId,env,hostBinary:packet.hostBinary,
    evidenceFile:path.join(ctx.phaseDir,'boundary-results.json'),projectId:bindingView.projectId,runId:bindingView.runId,
    binding:bindingView.binding,contractDigest:bindingView.binding.contractDigest,command,view,prefix,
    eventCounts:()=>eventCounts(ctx),setupCount:setup.length,startedAt};
}

function treeHash(root) {
  const pairs=[];
  function visit(dir) {
    for(const ent of fs.readdirSync(dir,{withFileTypes:true})) {
      const file=path.join(dir,ent.name);
      if(ent.isDirectory())visit(file);
      else {assert(ent.isFile(),'Unsafe consumer package member');pairs.push([path.relative(root,file).split(path.sep).join('/'),sha(fs.readFileSync(file))]);}
    }
  }
  visit(root);
  pairs.sort(([a],[b])=>Buffer.compare(Buffer.from(a),Buffer.from(b)));
  return sha(pairs.map(([name,digest])=>name+'\0'+digest+'\n').join(''));
}
export function registerFullConsumer(host,{packageRoot,entryPath=path.join(packageRoot,'skills/storyteller/scripts/kbd-intake.mjs')}) {
  assert.equal(fs.realpathSync(packageRoot),packageRoot);
  assert(!packageRoot.startsWith(host.project+path.sep) && packageRoot!==host.project);
  assert(entryPath.startsWith(packageRoot+path.sep) && fs.realpathSync(entryPath)===entryPath);
  const nodePath=process.execPath;
  const registration={schema:'kbd.close-consumer/v1',projectRoot:host.project,projectId:host.projectId,nodePath,
    nodeSha256:sha(fs.readFileSync(nodePath)),packageRoot,packageSha256:treeHash(packageRoot),entryPath,entrySha256:sha(fs.readFileSync(entryPath))};
  const file=path.join(host.home,'.prometheus/kbd/close-consumers',sha(host.project)+'.json');
  write(file,registration);
  return file;
}
export function closeFullHost(host,{runRef,admissionRef}={}) {
  const values={timeMinutes:Math.ceil((Date.now()-host.startedAt)/60000),toolCalls:host.setupCount+2,repairAttempts:0,noProgress:0};
  const receipt={phase:host.phase,projectId:host.projectId,runId:host.runId,contractDigest:host.contractDigest,
    sourceDigests:{'src.txt':sha(fs.readFileSync(path.join(host.project,'src.txt')))},
    budgetConsumption:{source:'Elapsed disposable host setup and commands through adoption',values:Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value,class:'measured'}]))},
    scenarios:[{id:'FULL-1',status:'PASS',attempted:'Installed frozen Full distribution',observed:host.full.files+' files matched frozen Git blobs; plugin identity '+host.full.manifest.name+' '+host.full.manifest.version,evidence:host.full.inventorySha256}]};
  if(runRef || admissionRef){assert(runRef && admissionRef);receipt.throughlineBoundary={runRef,admissionRef};}
  write(host.evidenceFile,receipt);
  if(host.mode==='direct'){
    host.command('direct-close',host.hostBinary,[...host.prefix,'phase','close','--id',host.phase,'--disposition','pass','--evidence-file',host.evidenceFile]);
  }else{
    host.command('evaluator-close','/bin/bash',[path.join(host.fullRoot,'shared/scripts/kbd-phase-close-eval.sh'),'--phase',host.phase,'--evidence-file',host.evidenceFile]);
  }
  const result=host.view('terminal-disposition');
  assert.equal(result.disposition,'CLOSED');assert.equal(host.eventCounts().phase_disposition_recorded,1);
  assert.match(result.closure.closureKey,/^[0-9a-f]{64}$/);
  return {closureKey:result.closure.closureKey,disposition:result,project:host.project,phase:host.phase,evidenceFile:host.evidenceFile};
}

export function closeUnmetHost(host) {
  // Only the new synthetic project operator signs its own fixture decision.
  // No owner or independent observer key is involved in this exit.
  const decision={reference:'synthetic-withdraw-full-1',text:'Withdraw the unexercised FULL-1 scope to future-fixture; no delivered success claimed.'};
  host.command('fixture-decision',host.hostBinary,[...host.prefix,'decision','record','--id',decision.reference,
    '--command-id',decision.reference,'--summary',decision.text]);
  const details=path.join(host.base,'fixture-exit-details.json');
  write(details,{operatorDecision:decision,exercised:[],withdrawn:['scenario','scope'].map(kind=>({kind,id:'FULL-1',destination:'future-fixture'})),
    budgetAccounting:{class:'unmetered'},limits:['The original Full scenario was not exercised in this exit fixture.']});
  const body=host.command('fixture-exit-template','/bin/bash',[path.join(host.fullRoot,'shared/scripts/kbd-scope-authority-template.sh'),
    'supersede-exit','--phase',host.phase,'--details',details,'--approver','operator@kbd.test','--reason','Synthetic closure retains explicit unmet and withdrawn scope.']);
  const manifest=host.evidenceFile;
  fs.writeFileSync(manifest,body,{flag:'wx',mode:0o600});
  host.command('fixture-exit-sign','/usr/bin/ssh-keygen',['-q','-Y','sign','-f',host.keys.operator,'-n','prometheus-kbd-scope-amendment',manifest]);
  host.command('fixture-exit-close',host.hostBinary,[...host.prefix,'phase','close','--id',host.phase,'--disposition','superseded',
    '--manifest',manifest,'--signature',manifest+'.sig']);
  const view=host.view('fixture-exit-disposition');
  assert.equal(view.disposition,'CLOSED_UNMET');
  assert.equal(view.closure.operatorExit.withdrawn.length,2);
  return {closureKey:view.closure.closureKey,disposition:view,project:host.project,phase:host.phase,evidenceFile:manifest};
}
