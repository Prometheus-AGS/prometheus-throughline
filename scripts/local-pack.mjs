// Local pack v1. Git is used only by the source-side build command.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstat, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, rmdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { packFiles } from './pack-files.mjs';

const format = 'throughline.local-pack/v1';
const receiptName = 'throughline-installation.json';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const encode = value => Buffer.from(JSON.stringify(value) + '\n');
const MAX_FILE = 4 * 1024 * 1024;
const MAX_PACK = 32 * 1024 * 1024;
const revisionPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const shaPattern = /^[a-f0-9]{64}$/;

function requireValue(condition, message) {
  if (!condition) throw Error(message);
}

async function entry(file) {
  try { return await lstat(file); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function directory(argument) {
  const location = path.resolve(argument);
  const actual = await realpath(location);
  requireValue(location === actual && (await lstat(actual)).isDirectory(),
    'Use the resolved path of an existing ordinary directory: ' + location);
  return actual;
}

async function ordinaryBytes(file, maximum) {
  const absolute = path.resolve(file);
  requireValue(await realpath(absolute) === absolute, 'Refusing linked path: ' + absolute);
  const stat = await lstat(absolute);
  requireValue(stat.isFile() && stat.size <= maximum, 'Unsupported file: ' + absolute);
  const bytes = await readFile(absolute);
  requireValue(bytes.length <= maximum, 'File exceeds size limit: ' + absolute);
  return bytes;
}

function regularRecord(name, bytes) {
  requireValue(bytes.length <= MAX_FILE, 'Payload file exceeds size limit: ' + name);
  return {name, sha256: sha256(bytes), data: bytes.toString('base64')};
}

function checkReferences(files) {
  const names = new Set(files.map(file => file.name));
  for (const file of files.filter(item => item.name.endsWith('.md'))) {
    const source = Buffer.from(file.data, 'base64').toString('utf8');
    for (const match of source.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^https?:\/\//.test(target)) continue;
      const linked = path.posix.join(path.posix.dirname(file.name), target);
      requireValue(names.has(linked), 'Missing bundled reference: ' + file.name + ' -> ' + target);
    }
  }
}

function assemble(revision, files) {
  requireValue(revisionPattern.test(revision), 'Expected a full lowercase Git commit ID');
  checkReferences(files);
  const result = encode({format, revision, files});
  requireValue(result.length <= MAX_PACK, 'Pack exceeds size limit');
  return result;
}

async function build(checkout, revision, output) {
  requireValue(revisionPattern.test(revision), 'Supply the full frozen commit ID');
  const root = await directory(checkout);
  const git = (...args) => execFileSync('git', ['--no-replace-objects', '-C', root, ...args], {
    maxBuffer: MAX_FILE + 1024, windowsHide: true,
  });
  requireValue(await realpath(git('rev-parse', '--show-toplevel').toString().trim()) === root,
    'Use the selected checkout root');
  requireValue(git('cat-file', '-t', revision).toString().trim() === 'commit', 'Expected a commit');
  const listing = git('ls-tree', '-rz', revision, '--', ...packFiles).toString('utf8').split('\0').filter(Boolean);
  const blobs = new Map();
  for (const row of listing) {
    const match = /^(100644|100755) blob ([a-f0-9]+)\t(.+)$/.exec(row);
    requireValue(match && packFiles.includes(match[3]), 'Expected an ordinary tracked payload file');
    blobs.set(match[3], match[2]);
  }
  const files = packFiles.map(name => {
    requireValue(blobs.has(name), 'Frozen commit lacks required file: ' + name);
    return regularRecord(name, git('cat-file', 'blob', blobs.get(name)));
  });
  const bytes = assemble(revision, files);
  const destination = path.resolve(output);
  await directory(path.dirname(destination));
  const handle = await open(destination, 'wx');
  try { await handle.writeFile(bytes); }
  catch (error) { await handle.close(); await unlink(destination); throw error; }
  await handle.close();
  return {artifact: destination, sha256: sha256(bytes), revision, files: files.length};
}

async function loadPack(artifact, expected) {
  requireValue(shaPattern.test(expected), 'Supply the frozen artifact SHA-256');
  const bytes = await ordinaryBytes(artifact, MAX_PACK);
  requireValue(sha256(bytes) === expected, 'Pack digest mismatch');
  const data = JSON.parse(bytes);
  requireValue(data?.format === format && Array.isArray(data.files) &&
    data.files.length === packFiles.length, 'Unsupported pack format or inventory');
  const files = data.files.map((record, i) => {
    requireValue(record?.name === packFiles[i] && typeof record.data === 'string',
      'Unexpected, duplicate or missing payload entry');
    const result = regularRecord(record.name, Buffer.from(record.data, 'base64'));
    requireValue(result.sha256 === record.sha256 && result.data === record.data,
      'Invalid content or hash: ' + record.name);
    return result;
  });
  requireValue(assemble(data.revision, files).equals(bytes), 'Pack encoding is not canonical');
  return {revision: data.revision, files};
}

function harnessDirectory(harness) {
  if (harness === 'codex') return '.agents';
  if (harness === 'claude') return '.claude';
  throw Error('Supported project layouts: codex, claude');
}

async function install(artifact, expected, project, harness) {
  const verified = await loadPack(artifact, expected);
  const root = await directory(project);
  const target = path.join(root, harnessDirectory(harness));
  const stage = await mkdtemp(path.join(root, '.throughline-stage-'));
  const published = [];
  let reserved = false;
  try {
    for (const file of verified.files) {
      const dest = path.join(stage, ...file.name.split('/'));
      await mkdir(path.dirname(dest), {recursive: true});
      await writeFile(dest, Buffer.from(file.data, 'base64'), {flag: 'wx'});
    }
    await writeFile(path.join(stage, receiptName),
      encode({format, revision: verified.revision, sha256: expected, harness}), {flag: 'wx'});

    // Reserve the target exclusively before publishing. Move discoverable skills
    // last so a failed preparation cannot expose one half of the paired pack.
    await mkdir(target);
    reserved = true;
    const roots = [...new Set(verified.files.map(f => f.name.split('/')[0]))];
    for (const name of [...roots.filter(name => name !== 'skills'), receiptName, 'skills']) {
      const destination = path.join(target, name);
      await rename(path.join(stage, name), destination);
      published.push(destination);
    }
    return await discover(project, harness, expected);
  } catch (error) {
    if (reserved) {
      for (const item of published.reverse()) await rm(item, {recursive: true, force: true});
      await rmdir(target);
    }
    throw error;
  } finally { await rm(stage, {recursive: true, force: true}); }
}

async function verifyInventory(root, prefix = '') {
  for (const item of await readdir(path.join(root, prefix), {withFileTypes: true})) {
    const name = prefix ? prefix + '/' + item.name : item.name;
    if (name === receiptName && item.isFile()) continue;
    if (item.isDirectory() && packFiles.some(file => file.startsWith(name + '/'))) {
      await verifyInventory(root, name);
    } else {
      requireValue(item.isFile() && packFiles.includes(name), 'Unexpected installed entry: ' + name);
    }
  }
}

async function discover(project, harness, expected) {
  const root = await directory(project);
  const target = path.join(root, harnessDirectory(harness));
  const skillNames = ['storyteller', 'project-wiring'];
  const targetEntry = await entry(target);
  if (!targetEntry) {
    requireValue(expected === undefined, 'Expected installed pack is missing');
    return {project: root, harness, projectLayout: 'absent', skills: []};
  }
  await directory(target);
  const skills = [];
  for (const name of skillNames) {
    const skill = path.join(target, 'skills', name, 'SKILL.md');
    if (await entry(skill)) skills.push({name, path: await realpath(skill)});
  }
  const receiptPath = path.join(target, receiptName);
  if (!(await entry(receiptPath))) {
    requireValue(expected === undefined, 'Expected installed pack receipt is missing');
    return {project: root, harness, projectLayout: 'occupied', skills};
  }
  const receipt = JSON.parse(await ordinaryBytes(receiptPath, 4096));
  requireValue(receipt.format === format && receipt.harness === harness && shaPattern.test(receipt.sha256),
    'Invalid installation receipt');
  if (expected !== undefined) requireValue(receipt.sha256 === expected, 'Installed pack differs from expected digest');
  await verifyInventory(target);
  const files = [];
  for (const name of packFiles) {
    files.push(regularRecord(name, await ordinaryBytes(path.join(target, name), MAX_FILE)));
  }
  const actual = sha256(assemble(receipt.revision, files));
  requireValue(actual === receipt.sha256, 'Installed payload digest mismatch');
  return {project: root, harness, projectLayout: 'installed', skills, artifactSha256: actual,
    revision: receipt.revision, cli: path.join(target, 'bin', 'throughline.mjs'),
    schemas: packFiles.filter(name => name.includes('/schemas/')).map(name => path.join(target, name))};
}

const usage = ['build CHECKOUT REVISION PACK.json', 'inspect PACK.json EXPECTED_SHA256',
  'install PACK.json EXPECTED_SHA256 PROJECT codex|claude', 'discover PROJECT codex|claude [EXPECTED_SHA256]'];
try {
  const [major, minor] = process.versions.node.split('.').map(Number);
  requireValue(major > 22 || (major === 22 && minor >= 12), 'Node 22.12 or newer required');
  const [cmd, ...args] = process.argv.slice(2);
  let result;
  if (cmd === 'build' && args.length === 3) result = await build(...args);
  else if (cmd === 'inspect' && args.length === 2) {
    const pack = await loadPack(...args);
    result = {revision: pack.revision, sha256: args[1], files: pack.files.map(({name, sha256}) => ({name, sha256}))};
  } else if (cmd === 'install' && args.length === 4) result = await install(...args);
  else if (cmd === 'discover' && [2, 3].includes(args.length)) result = await discover(...args);
  else throw Error('Usage: node local-pack.mjs ' + usage.join(' | '));
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} catch (error) {
  process.stderr.write(JSON.stringify({error: error.message}) + '\n');
  process.exitCode = 1;
}
