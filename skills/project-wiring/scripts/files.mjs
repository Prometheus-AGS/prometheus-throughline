import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fail, sha } from './contracts.mjs';

const absent = error => error.code === 'ENOENT';
export function inside(root, file) {
  const rel = path.relative(root,file);
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep));
}
export function roots(project) {
  if (!project || !path.isAbsolute(project)) fail('absolute explicit project root required');
  const actual = fs.realpathSync(project);
  if (!fs.statSync(actual).isDirectory()) fail('project must be a directory');
  const home = fs.realpathSync(os.homedir());
  if (inside(actual,home) || inside(path.join(home,'.throughline'),actual)) fail('project and operator scopes overlap');
  return {project:actual,home};
}
// Every owned path is walked component by component. Neither project declarations
// nor inherited options can choose a store or a grant path.
export function owned(root, ...segments) {
  let result=root;
  for (const part of segments) {
    if (!/^[a-zA-Z0-9._ -]+$/.test(part) || /[. ]$/.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part)) fail('path component rejected');
    result=path.join(result,part);
    try {
      const stat=fs.lstatSync(result);
      if (stat.isSymbolicLink() || fs.realpathSync(result)!==result) fail('symlink or redirected path rejected');
    } catch(error) { if (!absent(error)) throw error; }
  }
  return result;
}
export function read(file,maxBytes=262144) {
  let fd;
  try {
    fd=fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0));
    const st=fs.fstatSync(fd);
    if (!st.isFile() || st.nlink!==1 || st.size>maxBytes) fail('expected bounded single-link ordinary file');
    const buffer=Buffer.alloc(Math.min(st.size+1,maxBytes+1));
    let used=0;
    while (used<buffer.length) {
      const n=fs.readSync(fd,buffer,used,buffer.length-used,null); if (!n) break; used+=n;
    }
    if (used!==st.size) fail('file changed during read');
    return buffer.subarray(0,used);
  } catch(error) { if (absent(error)) return null; throw error; }
  finally { if(fd!==undefined)fs.closeSync(fd); }
}
export function json(file) {
  const bytes=read(file);
  return bytes===null?null:JSON.parse(bytes.toString('utf8'));
}
export function ensureParent(file) {
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  if (fs.realpathSync(path.dirname(file))!==path.dirname(file)) fail('redirected parent directory');
}
function temp(file,bytes) {
  ensureParent(file);
  const staged=path.join(path.dirname(file),'stage-'+randomUUID());
  const fd=fs.openSync(staged,'wx',0o600);
  try { fs.writeFileSync(fd,bytes); fs.fsyncSync(fd); } finally {fs.closeSync(fd);}
  return staged;
}
export function exclusive(file,bytes) {
  const staged=temp(file,bytes);
  try { fs.linkSync(staged,file); }
  finally { fs.unlinkSync(staged); }
}
export function locked(file,fn) {
  ensureParent(file);
  const lock=file+'.lock'; fs.mkdirSync(lock);
  try { return fn(); } finally { fs.rmdirSync(lock); }
}
export function replace(file,bytes) {
  const stage=temp(file,bytes);
  try { fs.renameSync(stage,file); }
  finally { if(fs.existsSync(stage))fs.unlinkSync(stage); }
}
export const encode = object => JSON.stringify(object,null,2)+'\n';
export const fingerprint = bytes => bytes===null?'absent':sha(bytes);
