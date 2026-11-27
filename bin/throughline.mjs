#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const routes = new Map([
  ['lifecycle', '../skills/storyteller/scripts/lifecycle.mjs'],
  ['host-finalize', '../skills/storyteller/scripts/host-finalize.mjs'],
  ['kbd-reconcile', '../skills/storyteller/scripts/kbd-intake.mjs'],
  ['workflow-intake', '../skills/storyteller/scripts/workflow-intake.mjs'],
  ['wiring', '../skills/project-wiring/scripts/wiring.mjs'],
]);

const [command, ...args] = process.argv.slice(2);
if (routes.has(command)) {
  const script = fileURLToPath(new URL(routes.get(command), import.meta.url));
  const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
  if (result.error) process.stderr.write(result.error.message + '\n');
  process.exitCode = result.status ?? 1;
} else if (command === '--help' || command === '-h') {
  process.stdout.write([
    'Throughline local CLI',
    '  check-before BEFORE',
    '  review WORKSPACE',
    '  confirm WORKSPACE REVIEWED_SHA256',
    '  candidate WORKSPACE',
    '  prototype BEFORE SCENE_ID',
    '  reconcile BEFORE AFTER',
    '  lifecycle WORKSPACE COMMAND [arguments]',
    '  workflow-intake PROJECT SOURCE REQUEST.json [VERIFIER-PUBLIC.pem]',
    '  host-finalize PROJECT openspec|speckit SELECTION.json HOST-METADATA [--verifier PUBLIC.pem] [--manual-evidence | --after-implement FEATURE-ID]',
    '  kbd-reconcile --project-root ROOT --phase-id PHASE --closure-key KEY',
    '  wiring COMMAND [arguments]',
    '',
  ].join('\n'));
} else {
  await import('../skills/storyteller/scripts/throughline.mjs');
}
