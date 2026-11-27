## Why
A user can describe a problem long before they know what software to ask for.
An early guess must not turn into a requirement just because it is plausible.
The person who does the work needs to see, correct, and confirm the story.

## What Changes
- Define pause, resume, material corrections and explicit revision confirmation.
- Bind the corrected revision to a non-adopted KBD/VLBV candidate.
- Reconcile each candidate claim with applicable evidence. Keep release claims
  separate from synthetic exercises and prototypes.

## Capabilities
### New Capabilities
- `confirmed-story-handoff`: preserve user intent and authority between story and evidence.

### Modified Capabilities
None; this is a new repository.

## Impact
A local synthetic Storyteller workflow and its artifacts. Runtime activation,
production integration, pack release, and external data are out of scope.

## Standalone completion scope revision — proposed 2026-11-25

The original local-synthetic proposal above is retained as history; the current
user request expands the intended standalone release. This section proposes
scope, not adoption of the earlier spec delta or permission to execute.

The [Origin Story, Target Outcome and acceptance matrix](../../../docs/product/phase-one.md#standalone-completion-target-outcome)
define the full user job: prepare neutral and selected-tool prompts, guide a real
prototype through findings and iteration to a human decision, then connect
verified exact-build Outcome Story and evidence-linked Reflection. The
[whitepaper extension contract](../../../docs/throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
is the single normative contract for lifecycle hooks, per-call closed deltas,
project/user scopes, separate trust, scoped effects, replay and no-code wiring.
Architecture and skills reference it instead of defining competing contracts.

Use JavaScript/Node on the existing baseline; require Unix qualification now. The owner deferred
Windows PowerShell validation; retain portability requirements and mark Windows NOT_EXERCISED. Keep before/after machine IDs, check-before, schemas,
confirmation/digest/evidence bindings and default CLI behavior compatible.
The complete pack remains outside Full and Mini. No implied hosted transfer,
external feedback, runtime approval, publication or installation. Prepare the
expanded adopted contract through the established KBD amendment path before
implementation/qualification that depends on the new scope; preserve original
spec snapshots, calibration, signed decisions and evidence.

## Registered-provider interface scope — proposed

Adopt [whitepaper section 10](../../../docs/throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
as the single control-plane client contract. Throughline owns interface/schemas
and client use, not a control-plane implementation or service. KnowCraft is the
first independently owned provider; alternatives need the same conformance suite.
User profiles are separate home config.json with provider none by default;
projects suggest existing aliases only. Scoped context, authorized idempotent
events and receipt reconciliation use authenticated HTTPS with explicit project/
tenant/purpose enforcement, isolated credentials and no filter I/O.

ST-13–ST-16 extend the proposed acceptance matrix. Phase 1 is JavaScript/Node;
Phase 2 is deferred direct HTTP/JSON interoperability for example Rust clients
in Flint Dispatch and UAR, reusing schemas/golden fixtures. No embedded Node,
second protocol, service launch or Phase 1 Rust dependency is in scope. Existing
adopted contracts remain unchanged pending the established amendment process.
