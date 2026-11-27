// Admitted verifier adapter only: replay an ACTUAL stored review, never fabricate a commit.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const sha=v=>createHash('sha256').update(v).digest('hex');
const [cli,project,origin,digest,mode,evidenceRoot,filterProject]=process.argv.slice(2);
const ok=(v,m)=>{if(!v)throw Error(m);};
const read=p=>fs.readFileSync(p);
try{
  ok(process.argv.length===8||(process.argv.length===9&&mode==='filter'),'Expected installed CLI, project, Origin, actual review digest, mode, evidence root and optional filter-only project');
  ok(/^[a-f0-9]{64}$/.test(origin)&&/^[a-f0-9]{64}$/.test(digest),'Invalid actual identity');
  const installed=path.dirname(path.dirname(fs.realpathSync(cli)));
  ok(installed.startsWith(fs.realpathSync(project)+path.sep),'Installed code must be in isolated project');
  const records=path.join(project,'.throughline-story',origin);
  let previous=null,selected;
  for(const file of fs.readdirSync(records).filter(n=>/^\d{8}\.json$/.test(n)).sort()){
    const x=JSON.parse(read(path.join(records,file)));
    ok(x.digest===sha(JSON.stringify(x.record))&&x.record.parent===previous&&x.record.origin.digest===origin,'Invalid original chain');
    previous=x.digest;if(x.digest===digest)selected=x;
  }
  ok(selected?.record.kind==='review','Only an actual committed review may be dispatched');
  const runtime=await import(pathToFileURL(path.join(installed,'skills','project-wiring','scripts','runtime.mjs')));
  const context={originDigest:origin,sceneId:selected.record.data.sceneId};
  if(mode==='dispatch')console.log(JSON.stringify({record:digest,results:runtime.afterCommit(project,'prototype.reviewed',context,digest)}));
  else if(mode==='filter'){
    const target=fs.realpathSync(filterProject??project),root=fs.realpathSync(evidenceRoot);
    ok(target.startsWith(root+path.sep)&&fs.statSync(target).isDirectory(),'Filter target must be an explicitly selected disposable project');
    // Pure projected context from an actual reviewed artifact, not a commit in B.
    console.log(JSON.stringify(runtime.beforeCommit(target,'prompt.prepared',context,{})));
  }
  else if(mode==='interrupt'||mode==='conflict'){
    const r=runtime.receipts(project).find(x=>x.status==='completed');ok(r,'An actual successful attempt is required');
    const operator=path.join(os.homedir(),'.throughline','operator-v1',sha(fs.realpathSync(project)),'effects');
    const result=path.join(operator,r.key+'.result.json'),artifact=r.destination;
    const resultArchive=path.join(evidenceRoot,mode+'-original-result.json'),artifactArchive=path.join(evidenceRoot,mode+'-original-artifact.json');
    ok(artifact.startsWith(fs.realpathSync(evidenceRoot)+path.sep),'Only disposable export may be fault-injected');
    fs.copyFileSync(result,resultArchive,fs.constants.COPYFILE_EXCL);fs.copyFileSync(artifact,artifactArchive,fs.constants.COPYFILE_EXCL);
    fs.unlinkSync(result);fs.unlinkSync(artifact);
    const conflict=Buffer.from('Deliberately mismatched destination control; not an export receipt.\n');
    if(mode==='conflict')fs.writeFileSync(artifact,conflict,{flag:'wx'});
    const unknown=runtime.receipts(project).find(x=>x.key===r.key),reconciled=runtime.reconcileEffect(project,r.key);
    const conflictingBytesUnchanged=mode==='conflict'&&read(artifact).equals(conflict);
    if(mode==='conflict'){
      fs.copyFileSync(artifact,path.join(evidenceRoot,'conflicting-destination-original.txt'),fs.constants.COPYFILE_EXCL);
      fs.unlinkSync(artifact);
    }
    fs.copyFileSync(artifactArchive,artifact,fs.constants.COPYFILE_EXCL);
    const final=runtime.reconcileEffect(project,r.key);
    console.log(JSON.stringify({control:'deliberate '+mode+' of actual receipt and destination; not a real crash',unknown,reconciled,final,conflictingBytesUnchanged,retainedOriginals:sha(read(artifactArchive))===r.sha256,originalResultSha256:sha(read(resultArchive))}));
  }else throw Error('Unknown admitted adapter mode');
}catch(error){console.error(JSON.stringify({error:error.message}));process.exitCode=2;}
