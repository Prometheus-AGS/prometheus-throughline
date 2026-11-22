import { createHash, randomUUID } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

function packetFile(path) {
  if (!lstatSync(path).isFile()) throw new Error('Expected ordinary local file: ' + basename(path));
  return path;
}

export function openWorkspace(path) {
  const root = realpathSync(path);
  if (!lstatSync(root).isDirectory()) throw new Error('Expected a local workspace directory');
  return {
    beforePath: packetFile(join(root, 'before.json')),
    receiptPath: join(root, '.throughline-confirmation.json'),
    workspaceKey: sha(root),
  };
}

function identity(workspace, before) {
  return {
    kind: 'throughline_host_confirmation',
    version: 1,
    workspaceKey: workspace.workspaceKey,
    storyId: before.data.storyId,
    revision: before.data.revision,
    beforeSha256: before.sha256,
  };
}

export function confirmationStatus(workspace, before) {
  let receipt;
  try {
    const file = packetFile(workspace.receiptPath);
    if (lstatSync(file).size > 16_384) return { error: 'invalid_confirmation' };
    receipt = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    return { error: error.code === 'ENOENT' ? 'confirmation_missing' : 'invalid_confirmation' };
  }
  const expected = identity(workspace, before);
  for (const key of ['kind', 'version', 'workspaceKey']) {
    if (!receipt || receipt[key] !== expected[key]) return { error: 'invalid_confirmation' };
  }
  for (const key of ['storyId', 'revision', 'beforeSha256']) {
    if (receipt[key] !== expected[key]) return { error: 'stale_confirmation' };
  }
  return { confirmed: true, beforeSha256: expected.beforeSha256 };
}

export function confirmCurrent(workspace, before, reviewedSha) {
  if (!isDigest(reviewedSha) || before.sha256 !== reviewedSha) {
    return { error: 'review_digest_mismatch' };
  }
  const record = identity(workspace, before);
  const temp = workspace.receiptPath + '.' + randomUUID() + '.tmp';
  let created = false;
  try {
    writeFileSync(temp, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    created = true;
    // Refuse a changed source between review and the confirmation write.
    if (sha(readFileSync(packetFile(workspace.beforePath))) !== reviewedSha) {
      return { error: 'review_digest_mismatch' };
    }
    renameSync(temp, workspace.receiptPath);
    return { confirmed: true, revision: record.revision, beforeSha256: reviewedSha };
  } finally {
    if (created) rmSync(temp, { force: true });
  }
}
