// Operator preparation and read-only promotion preflight. No publication API calls.
import {execFileSync} from 'node:child_process';
import {appendFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readPayload,repository,destination,demand} from './payload.mjs';

const env=process.env;
const workflow='knowme-pages-build.yml';
const namespace='throughline-pages-publication-v1';
const ownerFingerprint='SHA256:TRubhhzq1JNXqLHymdzD8y5gjreUp2wplply9PQ11H4';
const integer=id=>typeof id==='string' && /^[1-9][0-9]{0,16}$/.test(id);
function get(path) {
  return JSON.parse(execFileSync('gh',['api','repos/'+repository+'/'+path],{encoding:'utf8',timeout:30000}));
}
function shape(grant) {
  const keys=['schema','repository','audience','destination','environment','commit','sourceRunId',
    'sourceRunAttempt','sourceArtifactId','payloadSha256','promotionRunNumber','expiresAt'];
  demand(grant && Object.keys(grant).length===keys.length && keys.every(k=>Object.hasOwn(grant,k)), 'Unexpected grant fields');
  demand(grant.schema===namespace && grant.repository===repository && grant.audience==='public' &&
    grant.destination===destination && grant.environment==='github-pages', 'Wrong grant purpose, repository, audience or destination');
  demand(/^[a-f0-9]{40}$/.test(grant.commit) && /^[a-f0-9]{64}$/.test(grant.payloadSha256) &&
    [grant.sourceArtifactId,grant.sourceRunId,grant.sourceRunAttempt,grant.promotionRunNumber].every(integer), 'Invalid grant identity');
  const expires=Date.parse(grant.expiresAt);
  demand(typeof grant.expiresAt==='string' && Number.isFinite(expires) && new Date(expires).toISOString()===grant.expiresAt &&
    expires>Date.now() && expires-Date.now()<=24*3600000,'Approval must expire within the next 24 hours');
}
function unpack(input) {
  demand(typeof input==='string' && input.length<32768 && /^[A-Za-z0-9+/]+=*$/.test(input),'Invalid base64 input');
  const bytes=Buffer.from(input,'base64'); demand(bytes.toString('base64')===input,'Noncanonical base64'); return bytes;
}
function verifiedGrant() {
  const bytes=unpack(env.APPROVAL_B64), signature=unpack(env.SIGNATURE_B64);
  const dir=mkdtempSync(join(tmpdir(),'throughline-pages-'));
  try {
    const pub=(env.OWNER_PUBLIC_KEY??'').trim().split(/\s+/);
    demand(pub[0]==='ssh-ed25519' && /^[A-Za-z0-9+/]+=*$/.test(pub[1]),'Missing owner Ed25519 public key');
    const key=pub.slice(0,2).join(' ');
    writeFileSync(join(dir,'key.pub'),key+'\n');
    const fingerprint=execFileSync('ssh-keygen',['-E','sha256','-lf',join(dir,'key.pub')],{encoding:'utf8'}).split(/\s+/)[1];
    demand(fingerprint===ownerFingerprint,'Wrong publication owner');
    writeFileSync(join(dir,'allowed'),'pages-owner '+key+'\n');writeFileSync(join(dir,'sig'),signature);
    execFileSync('ssh-keygen',['-Y','verify','-f',join(dir,'allowed'),'-I','pages-owner','-n',namespace,'-s',join(dir,'sig')],{input:bytes});
  } finally {rmSync(dir,{recursive:true,force:true});}
  const grant=JSON.parse(bytes);shape(grant);return grant;
}
function checkRemote(g) {
  demand(env.GITHUB_EVENT_NAME==='workflow_dispatch' && env.GITHUB_REPOSITORY===repository &&
    env.GITHUB_REF==='refs/heads/main' && env.GITHUB_REF_PROTECTED==='true' && env.GITHUB_SHA===g.commit &&
    env.GITHUB_RUN_ATTEMPT==='1' && env.GITHUB_RUN_NUMBER===g.promotionRunNumber,'Wrong promotion ref, run, SHA or attempt');
  const repo=JSON.parse(execFileSync('gh',['api','repos/'+repository],{encoding:'utf8',timeout:30000}));
  const branch=get('branches/main'), pages=get('pages');
  demand(repo.private===true && repo.default_branch==='main' && branch.protected && branch.commit.sha===g.commit,'Expected protected current main in private source');
  demand(pages.public===true && pages.build_type==='workflow' && new URL(pages.html_url).href.replace(/\/?$/,'/').toLowerCase()===destination,'Pages site ineligible or points to another destination');
  const run=get('actions/runs/'+g.sourceRunId), artifact=get('actions/artifacts/'+g.sourceArtifactId);
  demand(run.conclusion==='success' && run.status==='completed' && run.event==='push' && run.head_branch==='main' &&
    run.head_sha===g.commit && run.repository.full_name===repository && run.head_repository.full_name===repository &&
    run.path==='.github/workflows/'+workflow && String(run.run_attempt)===g.sourceRunAttempt,'Expected successful source build on main');
  demand(!artifact.expired && artifact.name==='knowme-pages-candidate' && String(artifact.workflow_run?.id)===g.sourceRunId &&
    artifact.workflow_run.head_sha===g.commit && String(artifact.workflow_run.repository_id)===String(repo.id),'Wrong source artifact');
}
const [cmd,...args]=process.argv.slice(2);
if (cmd==='prepare') {
  const [file,sourceArtifactId,promotionRunNumber,expiresAt]=args;
  demand(args.length===4,'prepare ARTIFACT.tar SOURCE_ARTIFACT_ID PROMOTION_RUN_NUMBER ISO_EXPIRY');
  const {marker,payloadSha256}=readPayload(file);
  const grant={schema:namespace,repository,audience:'public',destination,environment:'github-pages',commit:marker.commit,
    sourceRunId:marker.runId,sourceRunAttempt:marker.runAttempt,sourceArtifactId,payloadSha256,promotionRunNumber,expiresAt};
  shape(grant);console.log(JSON.stringify(grant,null,2));
} else {
  const g=verifiedGrant();
  if (cmd==='authorize' && !args.length) {
    checkRemote(g);
    for(const [k,v] of Object.entries({run:g.sourceRunId,artifact:g.sourceArtifactId,digest:g.payloadSha256,expires:g.expiresAt})) appendFileSync(env.GITHUB_OUTPUT,k+'='+v+'\n');
  } else if (cmd==='inspect' && args.length===1) {
    const {marker,payloadSha256}=readPayload(args[0]);
    demand(marker.commit===g.commit && marker.runId===g.sourceRunId && marker.runAttempt===g.sourceRunAttempt &&
      payloadSha256===g.payloadSha256,'Artifact bytes or marker differ from signed approval');
    console.log(JSON.stringify({commit:g.commit,run:g.sourceRunId,artifact:g.sourceArtifactId,payloadSha256,destination}));
  } else throw Error('Use prepare, authorize or inspect');
}
