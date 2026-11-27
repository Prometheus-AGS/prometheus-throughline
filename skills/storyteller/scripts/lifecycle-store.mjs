import {lstatSync, mkdirSync, readFileSync, realpathSync, readdirSync, linkSync, unlinkSync, writeFileSync} from 'node:fs';
import {resolve, relative, sep, isAbsolute, join, win32} from 'node:path';
import {randomUUID} from 'node:crypto';
import {sha} from './confirmation.mjs';

export function invariant(ok, message) { if (!ok) throw new Error(message); }

export function readBytes(file, limit = 2_000_000) {
  const st = lstatSync(file);
  invariant(st.isFile() && st.size > 0 && st.size <= limit, 'Expected nonempty ordinary file within size limit');
  const bytes = readFileSync(file);
  invariant(bytes.length <= limit, 'File grew beyond size limit');
  return bytes;
}

export function ownedPath(root, name) {
  invariant(typeof name === 'string' && !isAbsolute(name) && !win32.isAbsolute(name) &&
    !name.includes('\\') && !name.includes(':') && !name.split('/').some(p => p === '..' || !p || p === '.'), 'Use a relative workspace file');
  const path = resolve(root, name);
  invariant(realpathSync(path) === path && relative(root, path).split(sep)[0] !== '..', 'Workspace path escaped or followed a link');
  return path;
}

export function parse(bytes) {
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}

export function schemaFile(name) {
  return parse(readBytes(new URL('../schemas/' + name + '.schema.json', import.meta.url)));
}

export function validate(s, value, field = 'input') {
  const fail = () => { throw new Error('Invalid ' + field); };
  if (s.anyOf) {
    for (const option of s.anyOf) {
      try { validate(option,value,field); return; } catch {}
    }
    fail();
  }
  if ('const' in s && value !== s.const) fail();
  if (s.enum && !s.enum.includes(value)) fail();
  if (s.type === 'null' && value !== null) fail();
  if (s.type === 'integer' && (!Number.isInteger(value) || value < s.minimum || value > s.maximum)) fail();
  if (s.type === 'string' && (typeof value !== 'string' || value.trim().length < (s.minLength ?? 0) ||
      value.length > (s.maxLength ?? Infinity) || (s.pattern && !new RegExp(s.pattern).test(value)))) fail();
  if (s.type === 'boolean' && typeof value !== 'boolean') fail();
  if (s.type === 'array') {
    if (!Array.isArray(value) || value.length < (s.minItems ?? 0) || value.length > (s.maxItems ?? Infinity)) fail();
    for (const item of value) validate(s.items,item,field+'[]');
  }
  if (s.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail();
    for (const key of s.required ?? []) if (!Object.hasOwn(value,key)) fail();
    for (const [key,item] of Object.entries(value)) {
      if (!Object.hasOwn(s.properties ?? {},key)) { if (s.additionalProperties === true) continue; fail(); }
      validate(s.properties[key],item,field+'.'+key);
    }
  }
}

function ensureDir(path) {
  try { mkdirSync(path,{mode:0o700}); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  invariant(lstatSync(path).isDirectory() && realpathSync(path) === path,'Unsafe lifecycle directory');
}

// Publish a fully written same-directory file once. A concurrent ledger append loses
// the exclusive link race and must reload the current parent before writing again.
function publish(path, bytes, identicalOK) {
  const tmp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp,bytes,{flag:'wx',mode:0o600});
  try {
    try { linkSync(tmp,path); } catch (e) {
      if (e.code !== 'EEXIST' || !identicalOK || !readBytes(path,16_000_000).equals(bytes)) throw e;
    }
  } finally { unlinkSync(tmp); }
}

export function ledger(root, origin, {existing = false} = {}) {
  const directory = existing ? path => {
    invariant(lstatSync(path).isDirectory() && realpathSync(path) === path,'Unsafe lifecycle directory');
  } : ensureDir;
  const base = join(root,'.throughline-story');
  directory(base);
  const dir = join(base,origin);
  directory(dir);
  const blobs = join(dir,'blobs');
  directory(blobs);
  const files = readdirSync(dir).filter(n => /^\d{8}\.json$/.test(n)).sort();
  const records = [];
  let parent = null;
  for (const [index,name] of files.entries()) {
    invariant(name === slot(index),'Broken lifecycle record sequence');
    const {digest,record,views} = parse(readBytes(join(dir,name),16_000_000));
    invariant(sha(JSON.stringify(record)) === digest && record.origin.digest === origin && record.parent === parent,'Broken lifecycle record chain');
    records.push({digest,record,views});
    parent = digest;
  }
  function slot(n) { return String(n).padStart(8,'0')+'.json'; }
  const pending = new Map();
  return {
    records, parent,
    keep(bytes) {
      const id = sha(bytes);
      pending.set(id,bytes);
      return id;
    },
    append(entry) {
      const bytes = Buffer.from(JSON.stringify(entry)+'\n');
      invariant(bytes.length <= 16_000_000,'Record exceeds maximum ledger size');
      for(const [id,body] of pending) publish(join(blobs,id),body,true);
      const destination = join(dir,slot(files.length));
      try { publish(destination,bytes,false); } catch (error) {
        if (error.code === 'EEXIST' && error.syscall === 'link' && error.dest === destination) {
          error.ledgerConflict = true;
        }
        throw error;
      }
    }
  };
}
