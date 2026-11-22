# Throughline implementation plan

## Goal and scope
A visionary can provide one rough description; a Storyteller drafts a narrative, identifies decision gaps and hands a feasible, traceable candidate to KBD and VLBV. A delivery reviewer can compare the same scenes with applicable proof. The first slice is UAR model selection, not a change to UAR inference or its production settings UI.

## Deliverables and order
1. Write the public-facing narrative, Before and After writing templates, and architecture/functional spec, anchored to the existing craftsmanship article and UAR work.
2. Define a portable agent and Agent Skills format. Keep one source for harness instructions; adapt to actual UAR model and authorization rather than pretending to install.
3. Implement a local Node CLI: check Before completeness and review readiness, emit a bounded KnowDesign brief, emit an explicitly non-adopted KBD/VLBV candidate, check traceability and applicability of After evidence, and emit an honest reconciliation report. JSON Schema is for interoperable structure; tool semantics are a separate layer.
4. Verify via a user-relevant synthetic walkthrough: the UAR model settings story should yield the right contract and handoff; a prototype-only or mismatched build cannot validate a deployed experience; an unresolved feasibility gap must block readiness; prototype-only review must not masquerade as adoption.
5. Document what, if anything, integrates with the present skill packs and UAR. Leave canonical gates, installation, live sessions, and publication untouched until the applicable adoption/release process is satisfied.

Local CLI performs no network, promotion, real test execution, or verification of external source authenticity. A synthetically matched evidence packet proves only artifact logic, never that the UAR behavior works.
