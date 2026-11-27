## Context
The imported CLI operates on supplied files. It binds Before bytes when it
creates a candidate, but lacks an explicit human confirmation step. The
portable UAR definition is a draft without a verified catalog binding.

## Goals / Non-Goals
Make a reviewed story inspectable and correctable, with a concise reason when
handoff is blocked. No live agent calls, publishing, or automatic KBD action.

## Decisions
1. Separate user observations and confirmable requirements from proposed interpretations.
2. Preserve stable scene IDs; a correction supersedes a material detail rather
   than adding two competing requirements. Any change to the reviewed bytes
   invalidates confirmation.
3. A trusted host presents the exact revision and records an explicit user
   confirmation that is bound to it. The agent cannot mint this authorization.
   In the first slice use local synthetic fixtures only.
4. Continue emitting a non-adopted candidate; evidence eligibility remains a
   separate decision. No external receipt validation is claimed.

## Risks / Trade-offs
Overlong interviews defeat the goal: ask only questions that can change
the outcome, feasibility or evidence. Empty tool lists are not an enforcement
boundary in UAR. Keep product runtime disabled until separately verified.

## Current architecture reconciliation — proposed

The Context above describes the imported baseline; source now includes explicit
local review and confirmation. That source is not authenticated host consent.
For the expanded standalone release, use the [whitepaper](../../../docs/throughline-whitepaper.md)
and its [single normative extension contract](../../../docs/throughline-whitepaper.md#9-normative-extension-contract-v1-proposed).
The [Target Outcome and acceptance matrix](../../../docs/product/phase-one.md#standalone-completion-target-outcome)
separate intended results from exact-build VLBV and final Reflection. The original
spec delta remains unchanged pending a canonical amendment; this proposal does
not retroactively expand its adoption or prove delivery.

### Control-plane ownership

The architecture also references [whitepaper section 10](../../../docs/throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed),
not a duplicate contract. Throughline is a client and schema owner; KnowCraft
owns the first server. Local provider none is viable. User profile selection is
separate from extension declarations and effect grants. Phase 1 remains Node-only;
proposed Rust consumers of the same HTTP/JSON contract are deferred Phase 2.
