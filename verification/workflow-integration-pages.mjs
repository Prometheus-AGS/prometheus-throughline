// B4 entry point. Only the separately signed packet authorizes invoking a segment.
import {createHash, createPublicKey} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const phase = 'throughline-workflow-integration-docs';
const contract = 'd62b1ce8c6df3d82c42da99640cc55e58f359ade801f75fbeacf2ece881be368';
const namespace = 'throughline-integration-b4-admission-v1';
const owner = 'SHA256:TRubhhzq1JNXqLHymdzD8y5gjreUp2wplply9PQ11H4';
const ids = {local:Array.from({length:8},(_,i)=>'WI-0'+(i+1)), hosted:Array.from({length:4},(_,i)=>'KP-0'+(i+1))};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function requireThat(ok, message) { if (!ok) throw new Error(message); }
function verifySignature(bytes, signature, allowed, identity, purpose) {
  execFileSync('/usr/bin/ssh-keygen',['-Y','verify','-f',allowed,'-I',identity,'-n',purpose,'-s',signature],{input:bytes,stdio:['pipe','pipe','pipe']});
}
function checkedFile(base,name) {
  requireThat(typeof name==='string' && name && !isAbsolute(name),'Expected relative receipt path');
  const file=resolve(base,name), rel=relative(base,file);
  requireThat(rel && rel!=='..' && !rel.startsWith('..'+sep) && realpathSync(file)===file && lstatSync(file).isFile(),'Receipt outside evidence root');
  return file;
}
function git(root,...args) {
  return execFileSync('/usr/bin/git',['--no-replace-objects','-c','core.fsmonitor=false','-C',root,...args],{encoding:'utf8'}).trimEnd();
}
function verifyCandidate(c) {
  requireThat(realpathSync(c.root)===c.root && git(c.root,'rev-parse','--show-toplevel')===c.root && git(c.root,'rev-parse','HEAD')===c.revision && git(c.root,'rev-parse','HEAD^{tree}')===c.tree,'Frozen checkout mismatch: '+c.root);
  requireThat(!git(c.root,'status','--porcelain=v1','--untracked-files=all','--ignored'),'Candidate checkout contains extra or changed files: '+c.root);
}
function loadAdmission(file) {
  const bytes=readFileSync(file), dir=dirname(realpathSync(file));
  const pub=join(dir,'owner.pub'), fp=execFileSync('/usr/bin/ssh-keygen',['-E','sha256','-lf',pub],{encoding:'utf8'}).split(/\s+/)[1];
  requireThat(fp===owner,'Unexpected admission owner');
  const tmp=mkdtempSync(join(tmpdir(),'throughline-admission-'));
  try {
    const allowed=join(tmp,'allowed');
    writeFileSync(allowed,'owner '+readFileSync(pub,'utf8').trim()+'\n',{flag:'wx'});
    verifySignature(bytes,file+'.sig',allowed,'owner',namespace);
  } finally { rmSync(tmp,{recursive:true,force:true}); }
  const p=JSON.parse(bytes);
  requireThat(p.schema===namespace && p.phase===phase && p.contractDigest===contract && p.b4Runs===1 && p.firstPublicationAuthorized===false,'Admission scope mismatch');
  requireThat(typeof p.id==='string' && p.id===p.hosted.admissionId && p.hosted.candidate===p.candidates.throughline.revision,'Inconsistent run identity');
  for(const pin of [...p.inputs,...p.tools]) requireThat(hash(readFileSync(pin.path))===pin.sha256,'Input digest mismatch: '+pin.path);
  requireThat(realpathSync(process.execPath)===p.nodePath && process.platform==='darwin','Use the admitted macOS Node');
  requireThat(createPublicKey(readFileSync(p.local.observerPublicKey)).asymmetricKeyType==='ed25519','Invalid observer key');
  return {p,digest:hash(bytes)};
}
function snapshot(evidence,results,expected) {
  requireThat(Array.isArray(results) && results.length===expected.length && expected.every(id=>results.filter(r=>r.id===id).length===1),'Incomplete scenario inventory');
  const hashes={};
  function inspect(row) {
    requireThat(['PASS','FAIL','BLOCKED','NOT_EXERCISED'].includes(row.verdict),'Invalid disposition');
    requireThat(Array.isArray(row.evidence) && (row.verdict!=='PASS'||row.evidence.length>0),'Missing observed evidence');
    for (const name of row.evidence) hashes[name]=hash(readFileSync(checkedFile(evidence,name)));
  }
  for(const r of results) {
    inspect(r);
    requireThat(Array.isArray(r.negativeControls),'Missing control list');
    for(const control of r.negativeControls) {requireThat(typeof control.name==='string' && control.name.trim(),'Unnamed control');inspect(control);}
    if(r.verdict==='PASS') requireThat((!['WI-02','WI-04','WI-05','WI-08','KP-04'].includes(r.id)||r.negativeControls.length>0) && r.negativeControls.every(c=>c.verdict==='PASS'),'Scenario lacks successful negative control');
  }
  return hashes;
}
function save(file,data) {writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});}
async function main() {
  const [mode,flag,file,...extra]=process.argv.slice(2);
  requireThat([...Object.keys(ids),'assess-negative-receipts'].includes(mode) && flag==='--admission' && file && !extra.length,'Usage: MODE --admission admission.json');
  const {p:packet,digest}=loadAdmission(file), {evidence}=packet;
  for(const c of Object.values(packet.candidates)) verifyCandidate(c);
  const root=packet.candidates.throughline.root, hostRoot=packet.candidates.host.root;
  requireThat(fileURLToPath(import.meta.url)===join(root,'verification','workflow-integration-pages.mjs'),'Execute the frozen runner');
  mkdirSync(evidence,{recursive:true,mode:0o700});
  requireThat(realpathSync(evidence)===evidence,'Unsafe evidence path');
  const binding=join(evidence,'boundary.json');
  if(!existsSync(binding)) save(binding,{admission:digest});
  requireThat(JSON.parse(readFileSync(binding)).admission===digest,'Evidence root already belongs to another admission');
  const lock=join(evidence,'active-segment'); closeSync(openSync(lock,'wx',0o600));
  try {
    const out=join(evidence,mode+'.receipt.json');
    requireThat(!existsSync(out),'Segment already recorded; inspect original receipt');
    if(mode==='assess-negative-receipts') {
      const controls=[];
      for(const key of Object.keys(ids)) {
        const src=join(evidence,key+'.receipt.json'), bytes=readFileSync(src);
        verifySignature(bytes,src+'.sig',packet.hosted.allowedSigners,packet.hosted.observer,'throughline-b4-segment-v1');
        const rec=JSON.parse(bytes);
        requireThat(rec.admission===digest && rec.mode===key,'Wrong segment receipt');
        const current=snapshot(evidence,rec.results,ids[key]);
        requireThat(JSON.stringify(current)===JSON.stringify(rec.files),'Evidence changed after segment');
        controls.push(...rec.results.map(r=>({id:r.id,verdict:r.verdict,negativeControls:r.negativeControls})));
      }
      save(out,{admission:digest,mode,controls});
      process.exitCode=controls.every(r=>r.verdict==='PASS')?0:1;
    } else {
      let activeCase;
      const ctx={packet,root,hostRoot,evidence,fixtureRoot:join(root,'verification','workflow-fixtures'),mode,onCase(id){requireThat(ids[mode].includes(id),'Unknown scenario');activeCase=id;}};
      let results;
      try { results=mode==='local'?await (await import('./workflow-integration-local.mjs')).runLocal(ctx):
        await (await import('./workflow-integration-hosted.mjs')).runHosted(ctx); }
      catch (error) {
        const name=mode+'.failure.json';
        const started=[];
        const work=join(evidence,'local-work');
        if(mode==='local' && existsSync(work)) {
          for(const f of readdirSync(work).filter(f=>f.endsWith('.started.json'))) started.push(JSON.parse(readFileSync(join(work,f))));
        }
        const order=mode==='local'?JSON.parse(readFileSync(join(ctx.fixtureRoot,'local-cases.json'))):[];
        const last=order.filter(([,name])=>started.some(r=>r.name===name)).at(-1);
        save(join(evidence,name),{admission:digest,mode,lastStarted:last?.[1]??activeCase,error:String(error.message),message:'Execution stopped; retain original captures and reconcile. No automatic retry.'});
        results=ids[mode].map(id=>({id,verdict:id===(last?.[0]??activeCase)?'FAIL':'BLOCKED',evidence:[name],negativeControls:[]}));
        save(out,{mode,admission:digest,results,files:snapshot(evidence,results,ids[mode])});
        throw error;
      }
      const files=snapshot(evidence,results,ids[mode]);
      const pending=results.every(r=>['BLOCKED','NOT_EXERCISED'].includes(r.verdict));
      if(pending) {console.log(JSON.stringify(results));process.exitCode=3;return;}
      save(out,{mode,admission:digest,results,files});
      process.exitCode=results.every(r=>r.verdict==='PASS')?0:1;
    }
    console.log(out);
  } finally {unlinkSync(lock);}
}
try {await main();} catch(e){console.error(e.message);process.exitCode=2;}
