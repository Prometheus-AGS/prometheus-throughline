#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
node bin/throughline.mjs candidate examples/patientgpt-before.json > "$d/c"
node bin/throughline.mjs reconcile examples/patientgpt-before.json examples/patientgpt-after.json > "$d/a"
node --input-type=module - "$d" <<'JS'
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const d=process.argv[2];const c=JSON.parse(read(d+'/c')), a=JSON.parse(read(d+'/a'));
assert.equal(c.adopted,false);
assert.deepEqual(c.valueMeasures.map(m=>m.kind),['customer','guardrail','commercial']);
assert.deepEqual(a.valueReview.map(m=>m.observation.status),['not_measured','not_measured','not_measured']);
assert.equal(a.complete,false);
const dishonest=JSON.parse(read('examples/patientgpt-after.json'));
dishonest.valueObservations[0].status='measured';dishonest.valueObservations[0].evidenceRef='urn:mock:clinic';
write(d+'/dishonest.json',JSON.stringify(dishonest));
JS
if node bin/throughline.mjs reconcile examples/patientgpt-before.json "$d/dishonest.json" > "$d/r"; then
  echo 'mock observation accepted as measured value';exit 1
fi
grep -q 'synthetic_fixture_cannot_claim_measured_business_or_customer_value' "$d/r"
echo 'PASS PA-VALUE: structured patient-workflow metrics, no promotion of synthetic metrics to measured value'
