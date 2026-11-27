// WI-01 B5 fixture. All decision inputs are scripted and carry a synthetic actor.
// The independent verifier authenticates the observed workflow separately.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const now = () => new Date().toISOString();
const actor = 'Synthetic WI-01 fixture actor (scripted; no human review)';
const read = file => fs.readFileSync(file);
const json = file => JSON.parse(read(file));
const save = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', {flag: 'wx'});

function inventory(root) {
  const records = {};
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      const key = path.relative(root, file);
      if (entry.isDirectory()) {
        records[key] = 'directory';
        visit(file);
      } else {
        assert.ok(entry.isFile(), 'Unexpected special file in isolated fixture: ' + key);
        records[key] = hash(read(file));
      }
    }
  }
  visit(root);
  return records;
}

export function runStandalone({source, work, env, run, packSha256, revision}) {
  const projectA = path.join(work, 'project-A');
  const projectB = path.join(work, 'project-B');
  const storyA = path.join(projectA, 'story');
  const storyB = path.join(projectB, 'story');
  const packPath = path.join(work, 'throughline.pack.json');
  const installer = path.join(source, 'scripts', 'local-pack.mjs');
  const fixtures = path.join(source, 'verification', 'workflow-fixtures');
  const invoke = (label, script, args, cwd) => JSON.parse(run(label, process.execPath, [script, ...args], {cwd, env}));
  const pack = (label, args, cwd = work) => invoke(label, installer, args, cwd);
  const homeBefore = inventory(env.HOME);
  const built = pack('pack-build', ['build', source, revision, packPath]);
  assert.equal(built.revision, revision);
  assert.equal(hash(read(packPath)), packSha256);
  assert.equal(pack('pack-inspect', ['inspect', packPath, packSha256]).revision, revision);

  const installs = {};
  for (const [id, project] of [['A', projectA], ['B', projectB]]) {
    fs.mkdirSync(project);
    assert.equal(pack('absent-' + id, ['discover', project, 'codex'], project).projectLayout, 'absent');
    pack('install-' + id, ['install', packPath, packSha256, project, 'codex'], project);
    const installed = pack('discover-' + id, ['discover', project, 'codex', packSha256], project);
    assert.equal(installed.projectLayout, 'installed');
    assert.equal(installed.artifactSha256, packSha256);
    assert.equal(installed.revision, revision);
    assert.equal(installed.cli, path.join(project, '.agents', 'bin', 'throughline.mjs'));
    installs[id] = installed;
    const story = path.join(project, 'story');
    fs.mkdirSync(story);
    for (const [src, dst] of [['origin', 'before'], ['after', 'after']]) {
      fs.copyFileSync(path.join(fixtures, src + '-' + id + '.json'), path.join(story, dst + '.json'), fs.constants.COPYFILE_EXCL);
    }
  }

  const beforeB = inventory(projectB);
  const installedA = inventory(path.join(projectA, '.agents'));
  const originDigest = hash(read(path.join(storyA, 'before.json')));
  const before = json(path.join(storyA, 'before.json'));
  const b = json(path.join(storyB, 'before.json'));
  assert.notEqual(before.storyId, b.storyId);
  assert.notEqual(originDigest, hash(read(path.join(storyB, 'before.json'))));
  assert.ok(b.scenes.some(scene => scene.id === 'RESUME'));
  assert.deepEqual(before.prototype.sceneIds, ['RESUME']);
  const scene = before.scenes.find(scene => scene.id === 'RESUME');
  const criterion = scene.scenarios.find(item => item.id === 'RESTORE-1');
  assert.equal(json(path.join(storyA, 'after.json')).beforeSha256, originDigest);
  const cli = (label, args) => invoke(label, installs.A.cli, args, projectA);
  assert.equal(cli('origin-review', ['review', storyA]).beforeSha256, originDigest);
  assert.ok(cli('synthetic-origin-confirm', ['confirm', storyA, originDigest]).confirmed);
  assert.deepEqual(cli('initial-story-status', ['lifecycle', storyA, 'status']).records, []);
  let parent = null;
  function append(command, fields) {
    const file = command + '.request.json';
    save(path.join(storyA, file), {version: 1, command, originDigest, parent, ...fields});
    const result = cli('story-' + command, ['lifecycle', storyA, command, file]);
    assert.equal(result.record.origin.digest, originDigest);
    assert.equal(result.record.parent, parent);
    assert.equal(result.record.kind, command);
    parent = result.digest;
    return result;
  }
  append('target', {success: criterion.observable, disproof: criterion.disproof, verifier: criterion.verifier, iterationLimit: 1});
  const prompt = append('prompt', {
    sceneId: scene.id, tool: 'manual', capability: 'Write UTF-8 Markdown locally.',
    capabilitySource: 'Local Node.js filesystem API', capabilityCheckedAt: now(),
    accessibility: 'Explicit headings and text labels in reading order.', export: 'UTF-8 Markdown',
    syntheticData: 'Harbor Notes and Beacon Log are fictional titles.',
    toolInstructions: 'Display separate before-refresh and after-refresh states and label the simulation.'
  });
  for (const key of ['neutral', 'variant']) assert.ok(prompt.record.data[key].includes(criterion.observable));
  const reviewed = append('prompt-review', {
    prompt: prompt.digest, presentationDigest: prompt.presentation.find(v => v.point === 'prompt.prepared').digest,
    reviewer: actor, reviewedAt: now()
  });
  const artifact = ['# Reading queue', 'Synthetic static prototype. No refresh code runs.', '',
    '## Before refresh', 'Selected: Harbor Notes', 'Other article: Beacon Log', '',
    '## After simulated refresh', 'Selected: Harbor Notes', 'Other article: Beacon Log', ''].join('\n');
  const artifactFile = path.join(storyA, 'prototype-v1.md');
  fs.writeFileSync(artifactFile, artifact, {flag: 'wx'});
  const imported = append('import', {promptReview: reviewed.digest, file: 'prototype-v1.md',
    artifactSource: 'Synthetic local Markdown fixture', toolVersion: 'UTF-8 Markdown v1',
    revisionNote: 'First prototype representing the two selection states.'});
  assert.equal(imported.record.data.artifactDigest, hash(read(artifactFile)));
  assert.equal(read(artifactFile).toString().split('\n').filter(line => line === 'Selected: Harbor Notes').length, 2);
  append('review', {artifact: imported.digest, reviewer: actor, reviewedAt: now(),
    conditions: 'Scripted inspection of synthetic Markdown bytes.', device: 'Local text file', task: before.prototype.task,
    path: 'internal', consentRef: '', findings: [{scenarioId: criterion.id, result: 'met',
      observation: 'Both static states contain the selected Harbor Notes label.',
      limit: 'No real reader, runtime persistence or impact was measured.'}]});
  const packet = append('packet', {recommendation: 'stop', reason: 'Conclude the synthetic procedure at the local prototype.',
    risks: ['Runtime selection and user value remain unproved.']});
  assert.equal(packet.record.data.status, 'ready-for-human-decision');
  append('decision', {packet: packet.digest, presentationDigest: packet.presentation.find(v => v.point === 'adoption.packet-prepared').digest,
    human: actor, decidedAt: now(), decision: 'stop', reason: 'Scripted stop solely to exercise the fixture. No human adoption.'});
  const outcome = append('outcome', {after: 'after.json', proof: '', signature: ''});
  assert.equal(outcome.record.data.status, 'open');
  assert.equal(outcome.record.data.provenance, null);
  assert.ok(outcome.record.data.gaps.includes('Independent signed boundary observation missing'));
  assert.deepEqual(outcome.record.data.measuredImpact, []);
  const reflection = append('reflection', {outcome: outcome.digest,
    conclusions: [{sceneId: scene.id, evidenceRef: outcome.digest, change: 'A scoped prototype was recorded.',
      whatWorked: 'The installed workflow retained the Origin, prototype and explicit decision.',
      whatFailed: 'Runtime persistence remains unproved.'}],
    followUps: [{sceneId: scene.id, evidenceRef: outcome.digest, decision: 'Keep the story open.',
      owner: 'Study facilitator', nextAction: 'Obtain independently observed selection IDs from an admitted runtime.'}]});
  assert.equal(reflection.record.data.status, 'open');
  const status = cli('final-story-status', ['lifecycle', storyA, 'status']);
  assert.deepEqual(status.records.map(entry => entry.kind),
    ['target', 'prompt', 'prompt-review', 'import', 'review', 'packet', 'decision', 'outcome', 'reflection']);
  assert.equal(status.parent, reflection.digest);
  assert.deepEqual(inventory(projectB), beforeB);
  assert.deepEqual(inventory(path.join(projectA, '.agents')), installedA);
  assert.deepEqual(fs.readdirSync(projectA).sort(), ['.agents', 'story']);
  assert.deepEqual(fs.readdirSync(projectB).sort(), ['.agents', 'story']);
  assert.deepEqual(inventory(env.HOME), homeBefore);
  return {projectA, projectB, storyA, storyB, originDigest, outcomeDigest: outcome.digest,
    reflectionDigest: reflection.digest, packPath};
}
