# Phase 1: from a rough wish to a reviewable story

**Value.** A person frustrated by model settings can show us what needs to
change without knowing the UAR internals. A reviewer sees exactly the behavior
they meant and can reject evidence that does not prove it.

**Setting.** Synthetic UAR model selection, on this workstation only. A person
sets a default for new conversations and uses an override for one existing
conversation; they can see where the effective choice came from. This work
specifies their journey; it does not repair or deploy UAR settings.

**Candidate exit scenarios (not adopted, not run on this checkout):**

| Scene | Given / when | Observable result |
| --- | --- | --- |
| TL-1 Correct before handoff | A person starts with a rough story, pauses, then says the override must change only the current conversation; they confirm the corrected revision | The agent reflects the correction, and the candidate links only the confirmed version and corrected scope. Older guesses are never adopted as requirements. |
| TL-2 Hold a material gap | Effective selection scope or a feasibility decision is unresolved, or confirmation refers to the prior story bytes | Readiness is blocked, the missing decision is named, and no candidate is labeled review-ready. |
| TL-3 Reject false proof | A reviewer supplies a prototype-only, mismatched build, or synthetic “deployment” receipt | The affected claim cannot close. A correctly scoped synthetic trace can prove artifact logic only. |

One representative walkthrough with these consequential alternatives is enough
for this slice. The author can correct the Origin Story; a reviewer can trace a
non-adopted candidate back to the confirmed revision. UAR compilation, effective
policy and turn execution are separate checks if adopted. Only the actual
UAR task on the exact build can establish live settings behavior.

Later: a Human-reviewed PatientGPT prior-auth pilot. Technical acceptance is
separate from active minutes, handoff rate, willingness to pay, and billed revenue.

## Standalone completion Target Outcome

This Target Outcome was drafted before implementation. The local portion was
adopted through the four TLS scenarios. The earlier Phase 1 and private
production scenarios remain in the historical record.

### Origin Story for Throughline itself

Travis can describe a needed improvement but needs a complete route from intent
to a usable, evidenced result. A prompt alone leaves prototype generation,
feedback, adoption, implementation and reflection disconnected. The current
source provides a local synthetic CLI and a drafting skill; its mere presence
does not show that anyone can install and use the complete standalone pack.
The author needs to customize output and permitted follow-up actions without
learning JavaScript or accidentally enabling a project-controlled script.

Project-local setup must affect only the chosen checkout. User scope is an
explicit separate choice for shared presets, never an implicit widening. Even
globally declared actions need project-and-destination-specific trust and effect
approval. The observed risk is that a polished prototype or successful reconcile
process could be mistaken for adoption or delivered value.

### Intended result and useful failure

A user installs the standalone pack, uses its actual selected skill entrypoint,
corrects an Origin Story, drafts the Target Outcome, configures a built-in
without writing JSON, prepares reviewed prompts, imports a real prototype,
records attributable findings, and presents a human adoption decision packet.
The builder receives only confirmed scope. After implementation and separately
admitted exact-build VLBV, Outcome Story reports demonstrated results and open
items; Reflection compares the target with those outcomes and names follow-up
decisions with evidence. Missing or conflicting proof keeps the claim open.

This is value to establish, not a current outcome. No commercial benefit is
claimed from a small synthetic journey. Fictional subject matter is allowed;
the installed skill operation, prototype artifact and observations must be real.

### Proposed business rules and acceptance matrix

The [whitepaper extension contract](../throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
is normative for extensions; this matrix supplies representative observations.
The rows below describe design expectations. TLS-1 through TLS-4 bind the local
acceptance obligations. Services and Windows execution are deferred. Record
observations against the actual frozen package at its admitted boundary.
The whole journey has one frozen identity and includes these negative controls;
these rows are not permission for per-task test runs.

| ID | Condition and action | Required observable result and evidence |
| --- | --- | --- |
| ST-1 | Install the exact standalone package in an admitted host and invoke Storyteller plus project wiring on a fictional current-conversation task | Installation identity and actual skill invocation observed; correct the initial global request, replay exact Origin bytes, draft Target Outcome before implementation, confirm only current revision, keep candidate unadopted |
| ST-2 | Select project scope and branded prompt preset; prepare neutral and selected-tool prompts, approve any transfer, generate or manually import a real artifact | Exact source/scene/prompt/artifact versions, synthetic-data and simulation labels retained; real reviewer records task, device, conditions, findings and limits; versioned iteration ends in human adopt/iterate/stop packet, never self-adoption |
| ST-3 | Use the fast internal path, then separately demonstrate an incomplete/inconclusive intake | Internal findings are not external validation; missing artifact, reviewer provenance or required criterion blocks ready-for-decision and names next step; optional external feedback is not contacted without separate approval |
| ST-4 | Reconcile a valid packet missing a must-prove scene, then examine a metadata-complete packet | Exit 0 with complete:false keeps Outcome open. Even complete:true proves submitted consistency only; delivered claims require independent exact-build/target VLBV, with original receipts preserved |
| ST-5 | Draft Outcome and Reflection after admitted evidence; supply an unsupported reflection claim or wrong revision reference | Reflection binds original user value, Target Outcome, current Origin, observed outcomes, evidence, changes and follow-up owner/decision references; untraceable conclusions are blocked or marked unproved, never invented; partial outcomes stay open |
| ST-6 | Apply allowed prompt/export deltas, then mixed valid and authority-changing/unknown deltas | Permitted presentation changes succeed; any forbidden key rejects the entire delta atomically; original criteria, consent, digests, verdict and evidence are byte-identical |
| ST-7 | Opt in to a scoped post-review action, resume after success and after an uncertain attempt | Actual effect requires current project/destination grant; successful replay uses receipt with no duplicate effect or core rerun; uncertain effect remains pending reconciliation, not success or blind retry |
| ST-8 | Read malformed, duplicate, unsupported-version or escaping manifests/handler paths; change trusted manifest or handler bytes | Fail closed with named diagnostics, no import/execution, no partial edit; changed effective digest denies old trust; cross-scope writes fail |
| ST-9 | Complete no-code first-run project setup, inspect a second checkout and home | Only selected project changes; home is unchanged and project preset is unavailable in second checkout; rendered preview/diff precedes edit and no effect occurs in preview |
| ST-10 | Explicitly configure user built-in, use in two projects, override/disable in one | Separate project trust observed; provenance visible; only permitted options overridden and only selected project affected; globally declared action has no inherited effect grant in new project |
| ST-11 | Run the admitted packet on a Unix-like platform using the admitted Node version; defer Windows validation per owner direction | Unix receipt includes platform/Node version, paths with spaces, home resolution, path-escape rejection, atomic deltas and unchanged legacy CLI behavior. Windows PowerShell validation remains NOT_EXERCISED until run on a Windows machine; preserve Windows portability and make no cross-platform qualification claim |
| ST-12 | Qualify and release the exact pack using its vetted release route and applicable target admission | Installed bytes match release identity, actual use and any applicable deployment observed, final Outcome and Reflection for Throughline link original proof; publication is not acceptance |

Stop conditions: unresolved material scope/consent, absent capability or export,
inconclusive mandatory finding, untrusted handler, changed digest, unknown side
effect, exhausted approved time/iteration budget or failed B4. Record the gap
and next owner action. No implicit retry, external feedback or paid tool use.

### Adoption and qualification prerequisites

The signed local scope and budget decisions supply the four TLS acceptance
scenarios. Freeze the complete source and verifier, admit the exact installed
journey, and retain the original observations. The standalone local pack is the
qualification target. Public distribution and remote provider integration
belong to a later phase.

### Provider client acceptance proposal and deferred interoperability

The [single control-plane client contract](../throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
adds these cases to the same proposed journey, not an independently admitted run.

| ID | Condition and action | Required observable result and evidence |
| --- | --- | --- |
| ST-13 | Start with no provider; a project suggests an unknown alias or injects an endpoint | Complete local workflow needs no service; remote use fails closed; no profile creation, endpoint use or silent provider switch; home config untouched |
| ST-14 | Explicitly select a user-owned HTTPS profile; request wrong project/tenant/purpose, stale context or context containing instructions | Destination rejects unauthorized scope; freshness/provenance retained; external text is data and never approval or proof; pure filters make no network request |
| ST-15 | Submit an authorized typed event, replay the same key, change payload under that key and interrupt receipt delivery | No duplicate effect; conflicting key reuse rejected; getReceipt reconciles original intent; unknown remains open, no fabricated success or core rerun |
| ST-16 | Qualify KnowCraft or an alternate provider with the versioned schemas and golden fixtures | Same conformance obligations and actual provider identity observed; fixture-only results do not prove real provider integration or grant remote permission |

Phase 1 implementation and verification remain JavaScript/Node only. Phase 2
Rust examples for Flint Dispatch and proposed UAR clients are deferred direct
HTTP/JSON interoperability, not Phase 1 dependencies or delivered integrations.
Throughline owns no control-plane server. Final Outcome must separately report
client-source, provider conformance and authorized real-use evidence.

### Owner decision — Windows validation deferred

On 2026-11-25 Travis instructed: “Skip windows validation, as we will deal with
that later on a windows machine.” This supersedes the earlier requirement to
obtain both platform receipts before this release. Unix qualification remains
required under its exact admitted boundary; Windows portability remains design
scope, but Windows execution is NOT_EXERCISED and deferred. This decision does
not itself amend the signed production contract or authorize a B4 run.

### Installed-journey evidence refinement (proposed)

ST-1 and ST-12 use a fresh harness session and a disposable project outside the
Throughline source checkout. Before installation, demonstrate that Storyteller
is absent from that same isolated environment. Record the actual discovery
result and isolation configuration; do not assume a new directory excludes
global skills or repository-local discovery. If the baseline already finds the
skill, stop and resolve isolation without removing the user's installed skills.

After separately admitted installation, record resolved installed skill and
schema paths, frozen candidate revision, artifact digest and harness version.
Use the real installed entrypoint and installed schemas for structured Origin →
verified Outcome → Reflection, with exact references and the existing negative
controls. Prose fallback, source-tree discovery and a successful copy command
cannot satisfy installed acceptance. Keep fixture observations distinct from
production evidence and retain the prior no-skill baseline.

This refines the same Mac-first standalone journey; it creates no new phase or
execution permission. Windows remains NOT_EXERCISED. Mini stays separate and
cannot provide the installed acceptance evidence for this pack.
