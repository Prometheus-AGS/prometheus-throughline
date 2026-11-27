// Read-only, resumable hosted segment. The separately authorized operator owns all GitHub effects.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {isAbsolute, join} from 'node:path';
import {readPayload, repository, destination} from '../scripts/pages/payload.mjs';

const cases = ['KP-01','KP-02','KP-03','KP-04'];
const routes = ['', 'theory/', 'architecture/', 'guides/standalone/', 'guides/kbd/', 'guides/openspec/', 'guides/spec-kit/'];
const controls = ['restricted-canary', 'changed-payload', 'wrong-destination', 'publish-rerun', 'stale-main', 'source-visibility', 'missing-asset'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function requireFact(truth, message) { if (!truth) throw Error(message); }
function integer(value) {
  requireFact(typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value), 'Expected a positive GitHub ID as a string');
  return value;
}
function run(program,args,input) {
  return execFileSync(program,args,{input,stdio:['pipe','pipe','pipe'],maxBuffer:110*1024*1024,timeout:90000});
}
function persist(dir, file, bytes) {
  const target=join(dir,file);
  if (!existsSync(target)) writeFileSync(target,bytes,{flag:'wx',mode:0o600});
  else requireFact(sha(readFileSync(target))===sha(bytes),'Evidence changed: '+file);
  return file;
}
function checkedTool(path,digest) {
  requireFact(isAbsolute(path) && sha(readFileSync(path))===digest,'Tool or trust anchor changed');
  return path;
}
function observed(dir, filename, spec) {
  const bytes=readFileSync(join(dir,filename));
  run('/usr/bin/ssh-keygen',['-Y','verify','-f',spec.allowedSigners,'-I',spec.observer,
    '-n','throughline-b4-hosted-observation-v1','-s',join(dir,filename+'.sig')],bytes);
  const data=JSON.parse(bytes);
  requireFact(data.admissionId===spec.admissionId && data.candidate===spec.candidate && data.record===filename,
    'Observer signature belongs to another record or admission');
  return data;
}
function capture(dir,ref) {
  requireFact(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,120}$/.test(ref?.name) &&
    /^[a-f0-9]{64}$/.test(ref.sha256),'Invalid evidence reference');
  const path=join(dir,ref.name);
  requireFact(realpathSync(path)===join(realpathSync(dir),ref.name),'Linked evidence');
  const bytes=readFileSync(path);
  requireFact(bytes.length>0 && sha(bytes)===ref.sha256,'Missing or changed evidence: '+ref.name);
  return ref.name;
}
function results(verdict,evidence,reason) {
  return cases.map(id=>({id,verdict,evidence:[...evidence],negativeControls:[],reason}));
}
export async function runHosted({packet,root,evidence,onCase}) {
  const spec=packet.hosted;
  requireFact(spec?.admissionId && spec.observer && /^[a-f0-9]{40}$/.test(spec.candidate),'Invalid hosted admission');
  checkedTool(spec.allowedSigners,spec.allowedSignersSha256);
  const gh=checkedTool(spec.ghPath,spec.ghSha256);
  const api=(suffix)=>run(gh,['api','--hostname','github.com','--method','GET','repos/'+repository+suffix]);
  const json=(suffix)=>JSON.parse(api(suffix));
  const read=[];
  if (!existsSync(join(evidence,'hosted-build.json.sig'))) return results('BLOCKED',read,'Await independently observed PR and main build');
  onCase('KP-04');
  const build=observed(evidence,'hosted-build.json',spec);
  read.push('hosted-build.json','hosted-build.json.sig');
  const repo=json('');
  requireFact(repo.private===true && repo.default_branch==='main','Source repository visibility or default branch changed');
  const operation=(id,event,workflow)=>{
    const record=json('/actions/runs/'+integer(id));
    requireFact(record.repository?.full_name===repository && record.head_repository?.full_name===repository &&
      record.conclusion==='success' && record.status==='completed' && record.event===event &&
      record.path==='.github/workflows/'+workflow+'.yml','Wrong workflow run '+id);
    return record;
  };
  const pr=operation(build.prRun,'pull_request','knowme-pages-build');
  const main=operation(build.mainRun,'push','knowme-pages-build');
  const pull=json('/pulls/'+integer(build.pull));
  requireFact(pull.head.sha===spec.candidate && pull.base.ref==='main' && pull.merged &&
    pr.pull_requests?.some(link=>String(link.number)===build.pull && link.base?.ref==='main' && link.head?.sha===spec.candidate) &&
    pull.merge_commit_sha===main.head_sha && pr.head_sha===pull.head.sha &&
    main.head_branch==='main','Candidate, PR and main build do not form one lineage');
  const tree=run('/usr/bin/git',['-C',root,'rev-parse',spec.candidate+'^{tree}']).toString().trim();
  requireFact(json('/git/commits/'+main.head_sha).tree.sha===tree,'Main tree differs from the frozen candidate');
  const recordArchive=(runId,name,artifactId)=>{
    const data=json('/actions/artifacts/'+integer(artifactId));
    requireFact(data.name===name && String(data.workflow_run?.id)===runId && data.workflow_run.head_sha===main.head_sha &&
      data.workflow_run.repository_id===repo.id && !data.expired,'Wrong or expired artifact');
    const zip=api('/actions/artifacts/'+artifactId+'/zip');
    requireFact(data.digest==='sha256:'+sha(zip),'Transport SHA differs from GitHub');
    const file=persist(evidence,'transport-'+artifactId+'.zip',zip);
    const path=join(evidence,file);
    requireFact(run('/usr/bin/unzip',['-Z1',path]).toString().trim()==='artifact.tar','Unexpected artifact members');
    const tar=run('/usr/bin/unzip',['-p',path,'artifact.tar']);
    const tarfile=persist(evidence,'payload-'+sha(tar)+'.tar',tar);
    read.push(file,tarfile);
    return {tar, inventory:readPayload(join(evidence,tarfile))};
  };
  const source=recordArchive(build.mainRun,'knowme-pages-candidate',build.sourceArtifactId);
  const marker=source.inventory.marker;
  requireFact(marker.commit===main.head_sha && marker.runId===build.mainRun && marker.runAttempt===String(main.run_attempt),'Wrong build marker');
  const canaryJob=json('/actions/runs/'+build.mainRun+'/attempts/'+main.run_attempt+'/jobs').jobs
    .find(j=>j.steps?.some(s=>s.name==='Demonstrate rejection of the isolated restricted-content control' && s.conclusion==='success'));
  requireFact(canaryJob,'Missing successful isolated canary');
  requireFact(build.prPermissions?.contents==='read' && build.prPermissions?.pages==='none' &&
    build.prPermissions?.oidc==='none','Unapproved PR permissions');
  read.push(capture(evidence,build.prPermissions.capture));
  const manifest=persist(evidence,'hosted-main-inventory.json',JSON.stringify(source.inventory,null,2)+'\n'); read.push(manifest);
  if (!existsSync(join(evidence,'hosted-observation.json.sig'))) return results('BLOCKED',read,'Hold for separate publication approval and signed account-free browser observation');
  const obs=observed(evidence,'hosted-observation.json',spec);
  read.push('hosted-observation.json','hosted-observation.json.sig');
  requireFact(obs.buildSha256===sha(readFileSync(join(evidence,'hosted-build.json'))),'Build observation changed');
  const publish=operation(obs.promotionRun,'workflow_dispatch','knowme-pages-publish');
  requireFact(publish.head_sha===main.head_sha && publish.head_branch==='main' && publish.run_attempt===1,'Wrong publication lineage');
  const grantFile=capture(evidence,obs.grant), sigFile=capture(evidence,obs.grantSignature);
  const bytes=readFileSync(join(evidence,grantFile));
  const keyFile=capture(evidence,obs.ownerKey);
  const key=readFileSync(join(evidence,keyFile),'utf8').trim().split(/\s+/).slice(0,2).join(' ');
  requireFact(run('/usr/bin/ssh-keygen',['-E','sha256','-lf',join(evidence,keyFile)]).toString().split(/\s+/)[1]==='SHA256:TRubhhzq1JNXqLHymdzD8y5gjreUp2wplply9PQ11H4','Wrong publication owner');
  const allowed=persist(evidence,'hosted-pages-owner.allowed','pages-owner '+key+'\n');
  run('/usr/bin/ssh-keygen',['-Y','verify','-f',join(evidence,allowed),'-I','pages-owner','-n','throughline-pages-publication-v1','-s',join(evidence,sigFile)],bytes);
  const grant=JSON.parse(bytes);
  requireFact(grant.schema==='throughline-pages-publication-v1' && grant.repository===repository && grant.audience==='public' &&
    grant.destination===destination && grant.environment==='github-pages' && grant.commit===marker.commit &&
    grant.sourceRunId===marker.runId && grant.sourceRunAttempt===marker.runAttempt && grant.sourceArtifactId===build.sourceArtifactId &&
    grant.payloadSha256===source.inventory.payloadSha256 && grant.promotionRunNumber===String(publish.run_number),'Publication grant mismatch');
  const promoted=recordArchive(obs.promotionRun,'github-pages',obs.pagesArtifactId);
  requireFact(source.tar.equals(promoted.tar),'Promoted bytes differ from approved main artifact');
  const pages=json('/pages');
  requireFact(pages.public && pages.build_type==='workflow' && pages.html_url.toLowerCase().replace(/\/?$/,'/')===destination,'Wrong Pages destination');
  const deploy=json('/deployments/'+integer(obs.deploymentId));
  const states=json('/deployments/'+integer(obs.deploymentId)+'/statuses');
  const success=states.find(s=>s.state==='success' && s.environment_url?.toLowerCase().replace(/\/?$/,'/')===destination &&
    s.log_url?.startsWith(publish.html_url+'/'));
  requireFact(deploy.sha===main.head_sha && deploy.environment==='github-pages' && success &&
    Date.parse(success.created_at)<=Date.parse(grant.expiresAt),'No matching, timely successful deployment');
  read.push(grantFile,sigFile,keyFile);
  onCase('KP-01');
  for (const member of [...routes.map(r=>r+'index.html'),'release.json','examples/before.json','examples/after.json','img/knowme.svg']) {
    const route=member.endsWith('index.html')?member.slice(0,-10):member;
    const res=await fetch(new URL(route,destination),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(20000)});
    requireFact(res.status===200 && sha(Buffer.from(await res.arrayBuffer()))===source.inventory.files[member],'Served bytes differ: '+member);
  }
  const reader=obs.reader;
  requireFact(reader?.freshProfile===true && reader.signedOut===true && reader.authenticatedRequests===0 &&
    reader.nestedReload==='guides/openspec/' && reader.nestedReloadStatus===200 && routes.every(r=>reader.visited?.includes(r)),
    'Incomplete signed-out navigation');
  const kb=capture(evidence,reader.navigationTrace);
  onCase('KP-02');
  requireFact(reader.guidesCompleted?.length===4 && routes.slice(3).every(r=>reader.guidesCompleted.includes(r)) &&
    reader.examplesOpened?.includes('examples/before.json') && reader.examplesOpened.includes('examples/after.json'),'Incomplete guide walkthrough');
  onCase('KP-03');
  requireFact(reader.mobileWidth>0 && reader.mobileWidth<=480 && reader.horizontalOverflow===false && reader.keyboardReachedAllGuides===true,
    'Missing mobile or keyboard observation');
  requireFact(['light','dark'].every(theme=>reader.contrast?.some(c=>c.theme===theme && Number.isFinite(c.minTextRatio) && c.minTextRatio>=4.5 &&
    c.focusVisible===true && c.wordmarkMatches===true)), 'Missing or insufficient theme measurement');
  const views=['mobileCapture','darkCapture','lightCapture'].map(k=>capture(evidence,reader[k]));
  onCase('KP-04');
  const negatives=controls.map(name=>{
    const sample=obs.controls?.filter(c=>c.name===name);
    requireFact(sample?.length===1 && sample[0].accepted===false && sample[0].deploymentsCreated===0,'Missing rejection: '+name);
    return {name,verdict:'PASS',evidence:[capture(evidence,sample[0].capture)]};
  });
  return cases.map(id=>({id,verdict:'PASS',evidence:[...new Set([...read,kb,...views])],
    negativeControls:id==='KP-04'?negatives:[]}));
}
