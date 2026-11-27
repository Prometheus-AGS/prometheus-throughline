import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, ...extra] = process.argv.slice(2);
assert.ok(!extra.length && ['--mode=positive', '--mode=negative'].includes(mode),
  'Expected the adopted --mode=positive or --mode=negative command');
const repo = fileURLToPath(new URL('../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'Throughline Phase One '));
const workspace = join(scratch, 'Reviewer Workspace');
const current = join(workspace, 'before.json');
const old = join(workspace, 'old-before.json');
const afterPath = join(workspace, 'after.json');
const packageRoot = join(scratch, 'Standalone Mini Skill');
const skill = join(packageRoot, 'storyteller');
const cli = join(skill, 'scripts', 'throughline.mjs');
const digest = data => createHash('sha256').update(data).digest('hex');
const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const writeJSON = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
const records = [];

function run(expectedCode, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: scratch, shell: false, windowsHide: true, encoding: 'utf8',
    timeout: 10_000, maxBuffer: 1_048_576,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, expectedCode, result.stdout + result.stderr);
  const output = JSON.parse(result.stdout);
  records.push({
    command: args[0], code: result.status, disposition: output.disposition ?? null,
    reason: output.error ?? null, revision: output.revision ?? null,
    sha256: output.beforeSha256 ?? null, complete: output.complete ?? null,
  });
  return output;
}
const correctedScope = 'Only the current conversation changes; other conversations keep their existing selection.';
const supersededScope = 'Change every conversation automatically.';
const before = readJSON(join(repo, 'examples', 'uar-before.json'));
const scopeExample = (revision, scope) => {
  const story = structuredClone(before);
  story.revision = revision;
  story.scope.end = scope;
  story.narrative.target = scope;
  return story;
};
const revisionOne = scopeExample('fictional-revision-1', supersededScope);
const revisionTwo = scopeExample('fictional-revision-2', correctedScope);
const fixtureBuild = 'throughline-local-fixture-build';
const fixtureTarget = 'isolated-synthetic-workspace';

function confirmedCurrentCandidate() {
  const replay = run(0, 'review', workspace);
  assert.equal(replay.story.scope.end, correctedScope);
  const independentDigest = digest(readFileSync(current));
  assert.equal(replay.beforeSha256, independentDigest);
  const confirmation = run(0, 'confirm', workspace, independentDigest);
  assert.equal(confirmation.confirmed, true);
  const candidate = run(0, 'candidate', workspace);
  assert.equal(candidate.adopted, false);
  assert.equal(candidate.revision, 'fictional-revision-2');
  assert.equal(candidate.beforeSha256, independentDigest);
  assert.equal(candidate.scope.end, correctedScope);
  assert.ok(!JSON.stringify(candidate).includes(supersededScope));
  return candidate;
}

function evidenceForCurrent({ kind, build }) {
  return {
    schemaVersion: '1.0', kind: 'after', storyId: revisionTwo.storyId,
    revision: 'fictional-after-1', beforeRevision: revisionTwo.revision,
    beforeSha256: digest(readFileSync(current)),
    release: { build: fixtureBuild, target: fixtureTarget, claim: 'candidate', fixtureClass: 'synthetic' },
    reviewer: 'Synthetic phase reviewer',
    narrative: {
      delivered: 'Locally observed artifact only', delta: 'Fixture result',
      userSignal: 'Synthetic only', businessImpact: 'Not measured',
    },
    scenes: revisionTwo.scenes.map(scene => ({
      id: scene.id, status: 'met', nextAction: 'Do not claim UAR runtime behavior',
      evidence: scene.scenarios.map(item => ({
        id: 'local-fixture-' + item.id, scenarioId: item.id,
        kind, build, target: fixtureTarget, fixtureClass: 'synthetic',
        outcome: 'passed', observed: 'Matching synthetic packet; no external system was contacted',
        sourceRef: 'urn:throughline:synthetic-fixture', verifier: 'Synthetic phase reviewer',
        artifactSha256: digest(readFileSync(current)),
      })),
    })),
  };
}

try {
  mkdirSync(workspace);
  mkdirSync(packageRoot);
  cpSync(join(repo, 'skills', 'storyteller'), skill, { recursive: true });
  writeJSON(old, revisionOne);
  if (mode === '--mode=positive') {
    writeJSON(current, revisionOne);
    const prior = run(0, 'review', workspace);
    assert.equal(prior.story.scope.end, supersededScope);
    // The fictional interview paused; the operator corrects the actual current file.
    writeJSON(current, revisionTwo);
    const candidate = confirmedCurrentCandidate();
    writeJSON(afterPath, evidenceForCurrent({ kind: 'finished_workflow_run', build: fixtureBuild }));
    const report = run(0, 'reconcile', current, afterPath);
    assert.equal(report.beforeSha256, candidate.beforeSha256);
    assert.equal(report.complete, true);
    assert.equal(report.release.claim, 'candidate');
    assert.equal(report.release.fixtureClass, 'synthetic');
    assert.match(report.meaning, /not an adoption/);
  } else {
    writeJSON(current, revisionOne);
    assert.equal(run(1, 'candidate', workspace).error, 'confirmation_missing');
    run(0, 'confirm', workspace, digest(readFileSync(current)));
    const priorReceipt = readFileSync(join(workspace, '.throughline-confirmation.json'));
    writeJSON(current, revisionTwo);
    assert.equal(run(1, 'candidate', workspace).error, 'stale_confirmation');
    // A caller cannot select its matching old pair in place of workspace-owned authority.
    assert.equal(run(2, 'candidate', old, join(workspace, '.throughline-confirmation.json')).adopted, undefined);
    assert.equal(run(1, 'confirm', workspace, digest(readFileSync(old))).error, 'review_digest_mismatch');
    confirmedCurrentCandidate();
    writeFileSync(join(workspace, '.throughline-confirmation.json'), priorReceipt);
    assert.equal(run(1, 'candidate', workspace).error, 'stale_confirmation');
    confirmedCurrentCandidate();
    writeFileSync(current, Buffer.concat([readFileSync(current), Buffer.from('\n')]));
    assert.equal(run(1, 'candidate', workspace).error, 'stale_confirmation');
    const blocked = structuredClone(revisionTwo);
    blocked.gaps.push({
      sceneId: blocked.scenes[0].id, type: 'feasibility', blocking: true,
      owner: 'Runtime owner', question: 'Can the next turn prove the actual route?', status: 'open',
    });
    writeJSON(current, blocked);
    assert.equal(run(1, 'candidate', workspace).disposition, 'needs_feasibility_proof');
    writeJSON(current, revisionTwo);
    for (const params of [
      { kind: 'prototype', build: fixtureBuild },
      { kind: 'finished_workflow_run', build: 'wrong-fixture-build' },
    ]) {
      writeJSON(afterPath, evidenceForCurrent(params));
      const report = run(0, 'reconcile', current, afterPath);
      assert.equal(report.complete, false);
      assert.ok(report.scenes.some(scene => scene.gaps.length > 0));
    }
    const deployment = evidenceForCurrent({ kind: 'finished_workflow_run', build: fixtureBuild });
    deployment.release.claim = 'deployment';
    assert.equal(deployment.release.fixtureClass, 'synthetic');
    writeJSON(afterPath, deployment);
    assert.equal(run(2, 'reconcile', current, afterPath).error,
      'synthetic_story_or_release_cannot_claim_deployment');

    const patientBefore = join(repo, 'examples', 'patientgpt-before.json');
    const misleading = readJSON(join(repo, 'examples', 'patientgpt-after.json'));
    misleading.release.fixtureClass = 'real';
    misleading.valueObservations[0].status = 'measured';
    misleading.valueObservations[0].evidenceRef = 'urn:synthetic:missed-denominator';
    writeJSON(afterPath, misleading);
    assert.equal(run(2, 'reconcile', patientBefore, afterPath).error,
      'synthetic_fixture_cannot_claim_measured_business_or_customer_value');
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

process.stdout.write(JSON.stringify({
  mode, platform: process.platform, node: process.version,
  scenarioIds: ['TL-1', 'TL-2', 'TL-3'], records,
  isolatedSkillDigests: {
    skill: digest(readFileSync(join(repo, 'skills', 'storyteller', 'SKILL.md'))),
    tool: digest(readFileSync(join(repo, 'skills', 'storyteller', 'scripts', 'throughline.mjs'))),
    confirmation: digest(readFileSync(join(repo, 'skills', 'storyteller', 'scripts', 'confirmation.mjs'))),
  }, deploys: false, scratchRemoved: true,
}, null, 2) + '\n');
