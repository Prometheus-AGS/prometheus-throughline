// Explicit project-local materialization. Never register a harness or edit its settings.
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'skills', 'storyteller');
const targets = ['.agents', '.claude'].map(dir => join(root, dir, 'skills', 'storyteller'));
const marker = '.throughline-generated.json';
const owner = 'prometheus-throughline/skills/storyteller';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const args = process.argv.slice(2);
if (args.length > 1 || (args[0] && args[0] !== '--check')) {
  throw new Error('Usage: node scripts/sync-project-skill.mjs [--check]');
}
const check = args[0] === '--check';

async function stat(p) {
  try { return await lstat(p); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
async function directoryPath(p, mustExist) {
  let current = root;
  for (const part of relative(root, p).split(sep)) {
    current = join(current, part);
    const entry = await stat(current);
    if (!entry && !mustExist) return false;
    if (!entry?.isDirectory() || entry.isSymbolicLink()) {
      throw new Error(`Expected ordinary project directory: ${relative(root, current)}`);
    }
  }
  return true;
}
async function collect(dir, base = dir) {
  const files = new Map();
  for (const name of (await readdir(dir)).sort()) {
    const p = join(dir, name);
    const entry = await lstat(p);
    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      const nested = await collect(p, base);
      if (!nested.size) throw new Error(`Unexpected empty directory: ${relative(root, p)}`);
      for (const pair of nested) files.set(...pair);
    } else if (entry.isFile() && !entry.isSymbolicLink()) {
      files.set(relative(base, p).split(sep).join('/'), await readFile(p));
    } else {
      throw new Error(`Expected regular file or directory: ${relative(root, p)}`);
    }
  }
  return files;
}
const manifest = files => Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)]));
const equal = (a, b) => Object.keys(a).length === Object.keys(b).length &&
  Object.entries(a).every(([name, sum]) => Object.hasOwn(b, name) && b[name] === sum);

await directoryPath(source, true);
const desired = await collect(source);
if (!desired.has('SKILL.md') || desired.has(marker)) throw new Error('Invalid canonical skill tree');
const expected = manifest(desired);
const plans = [];
for (const target of targets) {
  const targetExists = await directoryPath(target, false);
  if (!targetExists) {
    plans.push({ target, targetExists, current: false });
    continue;
  }
  const present = await collect(target);
  let metadata;
  try { metadata = JSON.parse(present.get(marker)?.toString('utf8') ?? 'null'); }
  catch { throw new Error(`Invalid ownership marker: ${relative(root, target)}`); }
  present.delete(marker);
  if (metadata?.owner !== owner || !metadata.files || !equal(manifest(present), metadata.files)) {
    throw new Error(`Refusing an unowned or changed skill copy: ${relative(root, target)}`);
  }
  plans.push({ target, targetExists, current: equal(expected, metadata.files) });
}

for (const { target, targetExists, current } of plans) {
  const label = relative(root, target);
  if (current) {
    console.log(`Current: ${label}`);
    continue;
  }
  if (check) {
    console.error(`Missing or stale: ${label}`);
    process.exitCode = 1;
    continue;
  }
  await mkdir(dirname(target), { recursive: true });
  await directoryPath(dirname(target), true);
  const staging = await mkdtemp(join(dirname(target), '.storyteller-sync-'));
  try {
    for (const [name, bytes] of desired) {
      const path = join(staging, ...name.split('/'));
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes, { flag: 'wx' });
    }
    await writeFile(join(staging, marker), JSON.stringify({ owner, files: expected }, null, 2) + '\n', { flag: 'wx' });
    if (targetExists) await rm(target, { recursive: true });
    await rename(staging, target);
    console.log(`Refreshed: ${label}`);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
