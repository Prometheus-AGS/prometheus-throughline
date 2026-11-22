#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
tool() { node bin/throughline.mjs "$@"; }
# V1: a usable model-selection story becomes a visibly non-adopted contract and bounded design brief.
tool check-before examples/uar-before.json > "$work/before"
tool candidate examples/uar-before.json > "$work/candidate"
tool prototype examples/uar-before.json UAR-S01 > "$work/proto"
node --input-type=module - "$work" <<'JS'
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
const p=process.argv[2], j=n=>JSON.parse(read(p+'/'+n));
assert.equal(j('before').disposition,'ready_for_contract_review');
const c=j('candidate'); assert.equal(c.adopted,false); assert.equal(c.scenarios[0].id,'UAR-V01');
assert.match(c.scenarios[0].observable,/actual inference route/);
const b=j('proto'); assert.deepEqual(b.sceneIds,['UAR-S01']); assert.equal(b.evidenceClass,'prototype_only');
assert.equal(b.allowedData,'synthetic_only');
JS
echo 'PASS V1: runnable artifact path from one concrete story to candidate contract and prototype brief'
# V2: a synthetic preview and a declared run for the wrong build cannot prove the target candidate.
tool reconcile examples/uar-before.json examples/uar-after.json > "$work/after"
node --input-type=module - "$work" <<'JS'
import {readFileSync as read} from 'node:fs'; import assert from 'node:assert/strict';
const x=JSON.parse(read(process.argv[2]+'/after')); assert.equal(x.complete,false);
assert.equal(x.scenes.find(s=>s.id==='UAR-S01').status,'not_demonstrated');
assert.match(x.scenes.find(s=>s.id==='UAR-S01').gaps.join(' '),/applicable/i);
JS
echo 'PASS V2: prototype and wrong-build proof cannot close a candidate claim'
# V3: a missing feasibility dependency blocks the contract, not just prose.
node --input-type=module - "$work" <<'JS'
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const x=JSON.parse(read('examples/uar-before.json'));x.gaps.push({sceneId:'UAR-S01',type:'feasibility',blocking:true,owner:'Runtime owner',question:'Can the next turn confirm the actual route?',status:'open'});
write(process.argv[2]+'/blocked.json',JSON.stringify(x));
JS
if tool candidate "$work/blocked.json" > "$work/blocked"; then echo 'blocked candidate unexpectedly emitted'; exit 1; fi
grep -q 'needs_feasibility_proof' "$work/blocked"
echo 'PASS V3: unresolved route feasibility blocks contract readiness'
# V4: exact provenance binds the actual accepted Before revision, not just matching story/scene labels.
cp examples/uar-before.json "$work/revised.json"; printf '\n' >> "$work/revised.json"
if tool reconcile "$work/revised.json" examples/uar-after.json > "$work/rebound"; then echo 'changed Before bytes unexpectedly accepted'; exit 1; fi
grep -q 'before_sha256_mismatch' "$work/rebound"
echo 'PASS V4: mismatched Before bytes cannot reuse After evidence'
# V5: a synthetic packet cannot assert deployment, even when the labels line up.
node --input-type=module - "$work" <<'JS'
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const x=JSON.parse(read('examples/uar-after.json'));x.release.claim='deployment';
write(process.argv[2]+'/fake-release.json',JSON.stringify(x));
JS
if tool reconcile examples/uar-before.json "$work/fake-release.json" > "$work/fake"; then echo 'synthetic deployment unexpectedly accepted'; exit 1; fi
grep -q 'synthetic_story_or_release_cannot_claim_deployment' "$work/fake"
echo 'PASS V5: a synthetic packet cannot pass as deployment proof'
