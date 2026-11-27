// Inspect the exact uncompressed USTAR payload that deploy-pages will receive.
import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, readdirSync, writeFileSync, statSync} from 'node:fs';
import {basename, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

export const repository = 'Prometheus-AGS/prometheus-throughline';
export const destination = 'https://prometheus-ags.github.io/prometheus-throughline/';
const required = ['index.html', 'theory/index.html', 'architecture/index.html', 'guides/standalone/index.html',
  'guides/kbd/index.html', 'guides/openspec/index.html', 'guides/spec-kit/index.html', 'credits/index.html',
  'img/knowme.svg', 'notices/knowme.txt', 'notices/space-grotesk.txt', 'notices/inter.txt',
  'examples/before.json', 'examples/after.json', 'release.json'];
const maxBytes = 96 * 1024 * 1024;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export function demand(ok, message) { if (!ok) throw new Error(message); }

function checkPublicPath(name, directory = false) {
  const parts = name.split('/');
  demand(!parts.some(p => !/^[A-Za-z0-9_@+.~-]+$/.test(p) || p.startsWith('.') && !(!directory && parts.length === 1 && p === '.nojekyll')), 'Unexpected or private payload path: '+name);
  demand(!/(^|\/)(?:node_modules|src|\.git|\.kbd-orchestrator|outputs|private)(?:\/|$)/i.test(name), 'Restricted output path: '+name);
}

function checkPublic(name, bytes) {
  checkPublicPath(name);
  const type = extname(name).toLowerCase();
  const binary = ['.woff2','.woff','.ttf','.png','.ico','.jpg','.jpeg','.webp','.gif'].includes(type);
  demand(binary || ['.html','.css','.js','.json','.txt','.svg','.xml'].includes(type) || name === '.nojekyll', 'Unreviewed output type: '+name);
  if (binary) return;
  const content = bytes.toString('utf8');
  // Fails on real local paths, private artifacts, inline source maps, secrets, and the harmless B4 fixture.
  const restricted = /THROUGHLINE_RESTRICTED_CANARY|\/Users\/[\w.-]+\/|\/home\/runner\/work\/|[A-Za-z]:\\Users\\|-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sourceMappingURL=data:|github\.com\/Prometheus-AGS\/(?:prometheus-throughline|know-me-system)\/(?:blob|raw|issues|pull|actions|files)\//i;
  demand(!restricted.test(content), 'Restricted material in '+name);
}

function markerInfo(marker) {
  demand(marker?.schema === 'knowme.pages-release/v1' && marker.repository === repository &&
    /^[a-f0-9]{40}$/.test(marker.commit) && /^[1-9]\d*$/.test(marker.runId) &&
    /^[1-9]\d*$/.test(marker.runAttempt), 'Invalid public release marker');
  return marker;
}

function readPayload(file) {
  demand(statSync(file).size <= maxBytes, 'Site archive exceeds inspection limit');
  const archive = readFileSync(file);
  demand(archive.length % 512 === 0, 'Truncated site archive');
  const files = new Map();
  const members = new Set();
  let marker, offset = 0;
  const text = field => field.toString('utf8').replace(/\0.*$/s,'');
  const octal = field => {
    const value = text(field).trim();
    demand(/^[0-7]+$/.test(value), 'Invalid USTAR number'); return parseInt(value,8);
  };
  for (; offset+512 <= archive.length;) {
    const head = archive.subarray(offset,offset+512);
    if (head.every(b=>b===0)) break;
    demand(text(head.subarray(257,263))==='ustar' && [0,48,53].includes(head[156]), 'Only ordinary USTAR files and directories may be published');
    const checksum = head.reduce((sum,b,i)=>sum+(i>=148 && i<156 ? 32:b),0);
    demand(checksum===octal(head.subarray(148,156)), 'Invalid archive header checksum');
    const raw = [text(head.subarray(345,500)),text(head.subarray(0,100))].filter(Boolean).join('/');
    const directory = head[156] === 53;
    const relative = raw.replace(/^\.\//, '');
    const name = directory ? relative.replace(/\/$/, '') : relative;
    demand(!members.has(name), 'Duplicate archive path: '+name);
    members.add(name);
    const size = octal(head.subarray(124,136));
    offset += 512;
    demand(offset+size<=archive.length,'Truncated member: '+name);
    if (directory) {
      demand(size === 0, 'Unexpected data in directory: '+raw);
      if (raw !== './') checkPublicPath(name, true);
      continue;
    }
    const bytes = archive.subarray(offset,offset+size);
    checkPublic(name,bytes);
    files.set(name,sha(bytes));
    if(name==='release.json') marker=markerInfo(JSON.parse(bytes));
    offset+=Math.ceil(size/512)*512;
  }
  demand(archive.length-offset>=1024 && archive.subarray(offset).every(b=>b===0), 'Unexpected trailing archive data');
  for (const name of required) demand(files.has(name),'Missing public route or marker: '+name);
  return {marker,payloadSha256:sha(archive),files:Object.fromEntries(files)};
}
export {readPayload};

function packageSite(root, output) {
  const env=process.env;
  const marker=markerInfo({schema:'knowme.pages-release/v1',repository:env.GITHUB_REPOSITORY,
    commit:env.GITHUB_SHA,runId:env.GITHUB_RUN_ID,runAttempt:env.GITHUB_RUN_ATTEMPT});
  writeFileSync(join(root,'release.json'),JSON.stringify(marker)+'\n',{flag:'wx'});
  const members=['./'];
  function visit(sub='') {
    for (const entry of readdirSync(join(root,sub),{withFileTypes:true})) {
      const path=sub?sub+'/'+entry.name:entry.name;
      if (entry.isDirectory()) {
        members.push('./'+path+'/');
        visit(path);
        continue;
      }
      demand(entry.isFile() && lstatSync(join(root,path)).nlink===1,'Unexpected output entry: '+path);
      members.push('./'+path);
    }
  }
  visit(); members.sort();
  execFileSync('tar',['--format=ustar','--owner=0','--group=0','--numeric-owner','--no-recursion',
    '-cf',resolve(output),'-C',resolve(root),'--null','--verbatim-files-from','-T','-'],
    {input:Buffer.from(members.join('\0')+'\0')});
  return readPayload(output);
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [mode,src,out,...extra]=process.argv.slice(2);
  demand(!extra.length && src && (mode==='inspect' && !out || mode==='pack' && out && basename(out)==='artifact.tar'),
    'Use payload.mjs pack BUILD_DIR OUTPUT/artifact.tar or inspect INPUT/artifact.tar');
  console.log(JSON.stringify(mode==='pack'?packageSite(src,out):readPayload(src),null,2));
}
