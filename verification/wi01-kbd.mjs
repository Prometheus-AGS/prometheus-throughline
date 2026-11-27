import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const write = (name, data) => fs.writeFileSync(name, JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});

function checkAbsent(ctx, stage) {
  const roots = [ctx.project, ctx.env.HOME];
  const paths = roots.flatMap(root => ['.codex', '.agents', '.claude'].flatMap(layout =>
    ['storyteller', 'project-wiring', 'throughline-project-wiring'].map(skill => path.join(root, layout, 'skills', skill))));
  paths.push(path.join(ctx.env.HOME, '.prometheus/kbd/close-consumers'));
  const inventory = paths.map(name => ({name, present: Boolean(fs.lstatSync(name, {throwIfNoEntry: false}))}));
  write(path.join(ctx.base, stage + '-inventory.json'), inventory);
  assert.ok(inventory.every(item => !item.present), 'Unexpected installed skill or closure registration in C');
}

export function runKbd({hostRoot, hostBinary, work, env, run}) {
  const started = Date.now();
  const {fixture, eventCounts} = require(path.join(hostRoot, 'scripts/tests/lib/kbd-phase-closure-adapter.mjs'));
  const base = path.resolve(work, 'kbd-only-C');
  assert.ok(!fs.existsSync(base), 'C requires a fresh fixture');
  const setup = [];
  const ctx = fixture(path.resolve(work), 'kbd-only-C', hostBinary, {observe: command => setup.push(command)});
  write(path.join(base, 'setup.json'), setup);
  assert.equal(path.basename(hostBinary), 'prometheus', 'The adoption helper invokes prometheus by name');
  const isolatedEnv = {...ctx.env, PATH: path.dirname(hostBinary) + path.delimiter + env.PATH};
  const opts = {cwd: ctx.project, env: isolatedEnv};
  checkAbsent(ctx, 'before');
  const contractPath = path.join(ctx.phaseDir, 'adopted-contract.json');
  const contract = JSON.parse(fs.readFileSync(contractPath));
  contract.scenarioMatrix = [{...contract.scenarioMatrix[0], id: 'C-ABSENT-1',
    productionEntry: 'fresh KBD fixture project and operator home',
    oracle: 'No Throughline skills or close-consumer registration exist in this project and home.',
    evidence: 'before-inventory.json', negativeControl: 'A registered consumer or installed skill invalidates this fixture.'}];
  contract.functionalScope = ['C-ABSENT-1'];
  fs.writeFileSync(contractPath, JSON.stringify(contract, null, 2) + '\n');
  run('c-adoption', '/bin/bash', [path.join(hostRoot, 'shared/scripts/kbd-contract-adopt.sh'), path.relative(ctx.project, contractPath)], opts);
  const prefix = ['kbd', '--path', ctx.project];
  const disposition = ['phase', 'disposition', '--id', ctx.phase, '--json'];
  const bound = JSON.parse(run('c-before-disposition', hostBinary, [...prefix, ...disposition], opts));
  assert.equal(bound.contractBound, true);
  assert.equal(bound.closure, null);
  const values = Object.fromEntries(Object.entries({timeMinutes: Math.ceil((Date.now()-started)/60000),
    toolCalls: setup.length + 2, repairAttempts: 0, noProgress: 0}).map(([key,value]) => [key,{value,class:'measured'}]));
  const evidencePath = path.join(ctx.phaseDir, 'boundary-results.json');
  write(evidencePath, {phase: ctx.phase, projectId: bound.projectId, runId: bound.runId,
    contractDigest: bound.binding.contractDigest, sourceDigests: {'src.txt': sha(fs.readFileSync(path.join(ctx.project, 'src.txt')))},
    budgetConsumption: {source:'disposable C elapsed time and recorded fixture operations',values},
    scenarios:[{id:'C-ABSENT-1',status:'PASS',attempted:'Inspected fresh project and operator home.',
      observed:'All inventoried skill and registration paths are absent.',evidence:sha(fs.readFileSync(path.join(base, 'before-inventory.json')))}]});
  const closed = JSON.parse(run('c-close', hostBinary, [...prefix,'phase','close','--id',ctx.phase,'--evidence-file',evidencePath,'--disposition','pass'],opts));
  const view = JSON.parse(run('c-after-disposition',hostBinary,[...prefix,...disposition],opts));
  assert.equal(closed.duplicate,false);
  assert.match(closed.closureKey,/^[0-9a-f]{64}$/);
  assert.equal(view.closure.closureKey,closed.closureKey);
  assert.equal(view.disposition,'CLOSED');
  assert.equal(view.phaseStatus,'complete');
  assert.equal(eventCounts(ctx).phase_disposition_recorded,1);
  checkAbsent(ctx, 'after');
  return {projectC:ctx.project,phaseId:ctx.phase,closureKey:closed.closureKey,disposition:view.disposition};
}
