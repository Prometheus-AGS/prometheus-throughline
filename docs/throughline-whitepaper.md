# Prometheus Throughline
## From user intent to proven outcomes
> Whitepaper, architecture, functional specification, design, and implementation plan • v0.1 • November 21, 2026 • Review draft

## 1. The story: Which model answered me?
You change the AI model for one conversation and send your next question. You get an answer. Which model actually answered? Did you change it for this conversation or for everybody? A green Save button can’t tell you. If you have to ask an engineer what happened, we haven’t finished the job.
Now picture the same afternoon. You find the model by a name you recognize, choose it for this conversation, and see which model actually answers and why. Your other conversation keeps working as before. Later you clear the override and can tell what the conversation inherited. When the model isn’t available, you know what didn’t happen and what you can do next. That’s a proposed experience in the [UAR User Goals & Settings Specification](https://ipfs.prometheusags.ai/ipfs/bafybeiaddn6vhaidyszeqd5wcvldskniqmae5hgkub4rmo3nql2wuorvsa/index.html), not a claim that it ships today.
Write that story while the person who does the work can still correct it. The word “default” may mean one thing to them and something else to the builder. That discovery can save more time than another week of tests written around the wrong assumption. Show them a prototype if seeing the choice would resolve the misunderstanding. Only then decide exactly what we have to build and how we’ll know it worked.
At delivery, return to that person and that afternoon. Don’t show a clip of the Save button. Show the next request going to the right model, and show what happens when the honest answer is “that model isn’t available.” Let the person try without coaching and explain what they believe happened. If they still can’t tell, it doesn’t matter how clean the trace looks. You’ve learned what to fix.
I want people who know how their office, clinic, church, or team works to shape the tools they use without having to learn to code. This starts with a promise they can understand and change. It ends with a result they can use. It’s the principle behind [The Bible of Agentic Software Craftsmanship](https://ipfs.prometheusags.ai/ipfs/bafybeigzvqpomzkbyty4kjwbdviztba73ugi4idsdnvvgoqbtm7sqyc7gq/index.html): finish when the person can do the job.

### The second story: An afternoon in prior authorization
A coordinator has a surgery case on her desk. She can’t send it yet: one item is documented, one is missing, and somebody needs to review the difference. A system that drafts a plausible packet but mixes up two different reports hasn’t saved her time. It has moved the work to the person who has to find the mistake.
In the proposed PatientGPT workflow, she can point to the source of each item, see which evidence is missing, and get the packet to the right reviewer. Later, she can tell a draft from an approved packet and an actual payer receipt from an internal status. When something is missing, she knows who owns the next step. No patient-specific fact or live payer capability is assumed.
Now we can ask the business question honestly. Does the practice spend less staff time per eligible packet without losing accuracy or control? Is that improvement worth an amount a practice is willing to pay, after we account for deployment and support? That is a revenue story worth testing. A better-looking packet, a signed pilot, and recurring revenue are three different outcomes.

## 2. Whitepaper: the value and the limits
For a customer, Throughline replaces vague requirements with a story about a job they can recognize. It makes the ordinary path, material alternatives, and recovery legible up front. For the builder and shareholder, it aims to reduce avoidable rework, escaped misunderstandings, and expensive handoffs. It makes tradeoffs and the cost of supporting the solution visible. Those are hypotheses to test, not promised financial returns.
Use it proportionally. For a small reversible fix, one solid scene and one real proof may be enough. Use the full workflow when requirements are ambiguous, the experience spans people or systems, or an agent can take a consequential action. Do not replace sound specialist checks with a story: access boundaries, financial correctness, safety, integration and recovery still need appropriate evidence.
A story can be persuasive and wrong. A story review should seek disagreement, not approval theater. Ask a representative user to try a realistic task without coaching. Compare the person who does the job, the sponsor who funds it, and the builder who has to deliver it. Keep each view distinct and name who decides when they conflict. Don’t turn optional refinements into release gates.

## 3. Architecture: one promise travels through the factory
Proposed full flow: loose idea or incident → Origin Story → Target Outcome → feasibility and intent review → reviewed neutral and selected-tool prompt → prototype generation or manual handoff → artifact intake, findings and versioned iteration → human adopt/iterate/stop decision → revised confirmed Origin Story → KBD candidate and established adoption → implementation → exact-build VLBV and delivery evidence → Outcome Story → evidence-linked Reflection and scoped follow-up. The existing CLI implements only the local packet operations; the expanded flow awaits adoption, implementation and qualification.
Storyteller owns elicitation, prose, traceable scenes and the gap ledger. The selected design tool or manual operator produces prototypes that answer a defined question, not requirements or release status. Throughline guides reviewed prompts, intake, findings, iteration and the human decision packet. An authorized MCP server may supply approved design patterns or relevant Praxis references; no required dependency on any particular server. KBD owns the adopted scope, validity checks and phase decisions. VLBV owns verification against the adopted outcomes. Existing explainer, capture and publication tooling consumes authorized evidence; it doesn’t decide truth.
Architecture boundary: portable Markdown skill + JSON packets + a local deterministic CLI, with a separate host adapter. No daemon, new credentials, production writes, changes to mature build/release gates, or new shared memory by default. UAR, Codex and Claude can map the same skill to their native conversation and artifact facilities. Native registration, persistence, visibility and tool policy are host responsibilities, not permissions granted by a document.
Records: a Story has an immutable revision, audience, provenance, owner, scope, narrative and stable scenes. Each must-prove scene carries a requirement, conditions, action, observable result, independent truth source, disproof condition, evidence class and verifier. Outcome Story binds to the exact Origin Story bytes by SHA-256 and the delivered build and target. A digest binds a packet, not the truth of its contents. Trusted adoption and signed or independently authenticated evidence belong to the existing systems.

## 4. Functional specification
F1. Begin from one sentence, report or walkthrough. Ask one question likely to change the design or proof. Ground it in the last real incident or offer a clearly labeled hypothetical. Build a private gap ledger and let the user correct model assumptions without writing technical fields.
F2. Tell Origin Story as a narrative: current conditions, stakes, intended happy path, consequential alternatives, what the person sees and feels, next action and owner. Keep the human and business promises distinct. Unknown baseline is allowed and labeled; a reenactment isn’t a substitute.
F3. Assess requirements before commitment: user intent and scope, feasible dependencies, data and authority, accountable fallback, and a way to prove each important outcome. A blocking discovery, feasibility or evidence-plan gap stops candidate readiness. Emit a traceable candidate only; route it to the existing validity and adoption steps.
F4. When a prototype will resolve a consequential uncertainty, prepare a reviewed tool-neutral prompt and selected-tool variant (KnowDesign, OpenDesign, Claude Design or manual/other). Verify actual tool capability and export, retain synthetic data and simulation limits, and require separate transfer approval. Guide artifact intake, attributable usability findings, optional separately approved external feedback, and versioned iteration to a human adopt/iterate/stop packet. Preserve exact Origin/scenes, prompt/artifact versions, reviewer conditions, findings, changes and remaining risks. Missing or inconclusive mandatory findings prevent ready-for-decision. A prototype can show comprehension, not runtime routing, production performance or shipped VLBV.
F5. Give the builder and reviewer exact scenario data. For UAR, test one override, the unrelated conversation, and inherited route after clearing. A separate denied-route case must demonstrate that the unwanted provider got no request. An in-app browser recording shows what the person saw; an independent route trace shows what served the turn. Neither a saved setting nor an optimistic label substitutes for that.
F6. Tell Outcome Story from actual delivery evidence: observed behavior, participant interpretation and measured impact are separate. Store raw authorized evidence privately; expose a minimal, reviewed cut when appropriate. A mock, a mismatch in build or environment, an unobserved scene, or conflicting evidence cannot close a must-prove claim.
F7. Reflect on what failed. If the software diverged from a sound promise, correct implementation and reverify affected scenes. If it matches but users still miss the goal, revise intent through the normal change path. If proof is missing, collect it rather than changing requirements to make a check pass.

## 5. Experience design
For a visionary: a conversational entry, a short replay in the person’s own language, one valuable question per turn, and the option to pause. Don’t expose packet fields up front. Show a clear distinction between facts, proposed defaults and open decisions.
For a participant: a prototype or real system with a neutral task, not a demo script. Listen for what the person believes happened and who they think acts next. Let users skip questions or choose not to be recorded. Compare normal and failure paths under realistic conditions.
For a reviewer: a one-page narrative front door, a scene index, source links, dated decision history, and a trace from the promise to the proof. Keep the authoring experience human; keep the technical appendix precise. Put “proposed,” “simulated,” “candidate verified,” and “deployed” where the reader sees them.
First prototype: the model picker and effective-model indicator, with a scoped explanation and the clear-override path. Show unavailable and denied options honestly. PatientGPT is a proposed second live pilot and the primary commercial-value case. KnowMeet is a later design example that tests a human accepting a call without browser audio connecting. San Saba is a retrospective: reconstruct what was known in the original report before comparing fixes, without changing its established process or treating published tests as proof of the exact customer workflow.

## 6. Implementation and release plan
Phase A • Standalone candidate. The package includes [Origin Story](https://docs.google.com/document/d/1p-KRnDUvjubnCCWigg4BA_zPToUhtmF_p0RKm_-xp1A/edit), [Outcome Story](https://docs.google.com/document/d/1X5c5alKAcNVnRgwBWLlf6Cy-4q0HQRNHdVc55OW-cK8/edit), a [Guided Discovery draft](https://docs.google.com/document/d/1CQcMAA-cYGl9kCKqMkl7znMW3IuFlaDAZieSia3e-G4/edit), editable Markdown templates, two JSON schemas, a Storyteller skill source, a draft UAR adapter, synthetic UAR packets, and a Node CLI. Commands: check-before, prototype, candidate and reconcile. The tool reads only supplied files, produces local reports and does not call KnowDesign, run VLBV, adopt KBD, authenticate external receipts or publish. Authored, unexecuted artifact checks target contract generation, prototype/wrong-build exclusion, feasibility blocking, revision binding and synthetic deployment refusal.
Phase B • Live UAR pilot. Ground the Origin Story draft in the published settings spec and a fresh authorized baseline recording or explicit absence. Review one question in KnowDesign only if it affects the outcome. Verify the actual UAR adapter version and effective no-tool permission policy on an isolated target, then test that a user can resume the interview. Use approved local browser and route evidence from the exact version. No assertion of shipped UAR behavior is drawn from the standalone fixture.
Phase C • Standalone skill pack. Throughline remains its own pack, outside Full and Mini. Host adapters require separate scope and authority. Preserve existing release and acceptance gates; this roadmap does not authorize installation or publication.
Phase D • Review and measure. Pair a retrospective with a live pilot. Compare lead time from request to usable result, rework/reopened defects, operator approval delay, representative task completion, and interview overhead against comparable work. Record small samples and mismatched conditions; don’t claim causality from two cases. Continue only if the process catches consequential issues early or improves delivery enough to justify its cost.
Exit contract for first factory slice: a user can start with a rough idea and correct the resulting story; a reviewer can trace one must-prove scene into a non-adopted candidate and an appropriately scoped prototype brief; a false deployment claim does not pass reconciliation; the pilot verifies the actual user journey separately. Do not mark pack integration, runtime installation, delivery, or customer validation complete until evidenced at its own boundary.

## 7. PatientGPT value contract: measure the work, not the claim
Keep the first pilot narrow: one spine procedure and payer product, with the existing practice system or a staff-export path. Start synthetic. Use approved, minimized data for any staffed measurement. The workflow assists preparation and handoff, not independent clinical judgment or autonomous payer submission. Do not count browser access, a claimed FHIR route, or finished documentation as proof of a live integration.
Eligibility denominator: cases matching the agreed procedure, payer lane and required entry conditions. Log selection and exclusions before comparing; include eligible slow or unsuccessful cases rather than dropping them. Compare like with like on complexity and case mix. Use comparable historical cases or a matched staff-run workflow as baseline, and record sample sizes, measurement windows, missing data and who verifies results.
Primary customer measure: median staff active minutes per eligible handoff-ready packet, from first review to documented handoff, including corrections and rework. Human waiting time, payer lag, completeness and first-pass handoff rate are separate. Guardrails: no unsupported evidence claim, wrong-patient artifact, permission failure, unauthorized submission, or false payer-receipt statement. Clinical reviewer spot-checks source correctness; the existing practice system, staff time observations and authorized payer acknowledgment are distinct evidence sources.
Commercial measures: pilot conversion or expressed willingness to pay at a stated price, actual recurring revenue only after a priced commitment and billing evidence, and gross contribution after direct support, compute and integration costs. A favorable minutes-per-case measurement alone is not revenue. The clinic and product sponsor agree target thresholds, case mix, review window and minimum useful sample before measuring. Record who can adopt or amend them and do not retroactively choose an easier target.
Two exit decisions, not one: VLBV can close a build slice when the coordinator can complete the correct artifact, recovery and ownership scenarios without violating guardrails. Commercial scale requires separately agreed value and economics, validated with representative work and observed demand. A technical pass can ship a limited pilot; it cannot certify savings, clinical impact, demand or business viability. A failed commercial hypothesis may justify redesign, narrower positioning, or stopping rather than adding features.

## 8. Stakeholder review
Review the source story with practitioners and sponsors before broadening the pilot. Private outreach notes are intentionally not part of this repository.

## 9. Normative extension contract v1 (proposed)

This section defines the extension contracts used by the standalone local
skills and Node CLIs. The local scope was adopted under TLS-1 through TLS-4.
The source catalog and schemas define the entry names and fields consumed by
the CLI. Consult the installed project-wiring guide for concrete examples.
Treat qualification as pending until the frozen candidate has an observed
installed-use receipt. Remote integrations remain next-phase designs.

### 9.1 Origin, target and observed result

The author needs more than a prompt: a corrected Origin Story must lead to a
reviewed prompt, an actual prototype, findings and a human decision. Before
implementation, draft a Target Outcome naming intended user value, observable
success, meaningful failure, exact scenes and proof needed. Drafting that target
does not assert it happened. Outcome Story uses the same Origin revision/digest,
scene IDs and actual delivered build/target after admitted VLBV. Reflection
compares that target with evidence, reports what worked or failed and what
changed, and assigns specific follow-up decisions with provenance. Keep unmet
scenes open; preserve original records and failures. A user report is user
signal, not a measured impact or release receipt.

### 9.2 Where the design comes from

External precedents inform this design; they do not authorize Throughline
actions or establish its implementation. Sources inspected 2026-11-25:

- [WordPress hooks](https://developer.wordpress.org/plugins/hooks/) distinguish
  actions at lifecycle moments from filters returning transformed values. This
  is a familiar precedent, not a claim that WordPress invented hooks.
- [webpack's plugin API](https://webpack.js.org/api/plugins/) offers named hooks
  with distinct call contracts. Throughline adopts per-point contracts rather
  than giving every extension the entire mutable workflow.
- [Claude Code hooks](https://code.claude.com/docs/en/hooks) and
  [OpenCode plugins](https://opencode.ai/docs/plugins/) demonstrate discoverable,
  scoped configuration. Throughline does not inherit their execution defaults:
  finding a manifest or handler never enables it.
- [VS Code Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)
  separates opening project content from trusting executable capabilities.
  Throughline separately records operator enablement outside the checkout.
- [Node VM documentation](https://nodejs.org/api/vm.html) expressly says VM is
  not a security mechanism. Schemas validate data, not OS isolation. A local
  JavaScript handler is executable code; neither freezing objects nor a VM
  makes untrusted handlers safe.

Rejected alternatives: shell command strings make effect boundaries opaque;
whole-document mutation can rewrite consent or proof; implicit project-code
loading mistakes collaboration for trust; automatic installs add unreviewed
execution. No generic JSON Patch, arbitrary field paths or replace-record API
is accepted. Use built-ins first; custom code needs explicit trust and an
appropriate host execution boundary, otherwise refuse to execute it.

### 9.3 Scope, discovery and inheritance

Every scaffolding skill or operation resolves scope before any edit. Project
scope reads/writes only `.throughline/extensions.json` and owned handler files
inside the explicitly selected project root or verified checkout root. User
scope reads/writes only `<home>/.throughline/extensions.json` and owned handlers
in that user configuration root, resolving home with Node's cross-platform OS
API. Show exact resolved destination, selected scope and effective diff.
Recommend project-local when intent is unknown; ask before widening to all
projects. Never implicitly edit the other scope. Reads may combine declared
user and project manifests for an explicit project; writes remain single-scope.

Do not search upward, follow transitive includes, accept arbitrary manifest
locations, auto-install handlers or load code merely because a file exists.
Reject absolute handler paths, traversal, cross-scope references, symlink or
junction escapes, and Windows drive/UNC escape forms. Apply containment checks
to existing ancestors and resolved targets on both platforms; POSIX permissions
are not the trust model. Require ordinary files and preserve concurrent changes.

Load the user declarations then project declarations. An inherited entry may
be disabled or have only catalog-declared option overrides in that project.
It cannot silently replace a handler, change its event/version/effect, or widen
scope. Duplicate IDs in a manifest fail closed; an inherited-ID entry must use
the explicit override form. Diagnostics show each source path/digest, inherited
values, allowed overrides, disablement and resulting effective entry. Unknown
options and incompatible overrides reject the whole configuration. Other
projects and the user manifest remain unchanged by a project override.

### 9.4 Versioned declarations and trust

Strict JSON uses `schemaVersion` and closed objects at every level. Full entries
declare unique ID, contract version, named lifecycle point, kind (filter,
validator or action), handler ID/version plus digest for locally pinned code,
catalog-validated options, integer order, bounded limits and failure policy.
The registry and catalog schemas must enumerate exact fields before runtime
implementation; no permissive arbitrary options object. Unknown versions,
events, properties, handlers, duplicates or paths produce named diagnostics and
no execution. Sort by order then stable ID, independent of directory enumeration.
Built-ins have versioned input/output contracts and option schemas. Reject
unsupported versions without guessing a compatible downgrade.

All extensions default off. Separate operator enablement/trust lives outside
the checkout and binds to exact project identity/root, effective manifest and
handler digests, event, contract version and permitted capability. A changed
manifest or handler invalidates its affected trust before invocation. A globally
declared built-in can be selected in two projects; each project's trust is
independent. An action's grant additionally binds destination and permitted
effect. User-level declaration never conveys effect authorization to another
project. Revocation disables future invocations without erasing past receipts.

Provide list, validate, preview, explicit trust, disable, rotate and revoke
operations. Preview shows effective provenance, readable diff and proposed
effects using synthetic inputs, without invoking untrusted JS or performing an
effect. Trust enables a handler, not external transfer, messaging, publication
or backlog mutation. The actual effect must pass native/user approval again
when no matching still-valid scoped effect grant exists. Never inherit secrets
into handler context or log them in diagnostics.

### 9.5 Lifecycle catalog and per-call contracts

The following proposed points cover the full journey. Every point has its own
versioned closed input, output, option and limit schema, not one mutable payload.
Immutable context contains only opaque record references and minimal required
facts. A separate presentation projection contains only permitted output fields.
Copy and freeze input values; never pass canonical objects by reference.

| Lifecycle point (proposed) | Customization surface | Invariants |
| --- | --- | --- |
| origin.loaded / origin.review-ready | Title display, explanatory labels | Origin ID/revision, scope, source and consent unchanged |
| brief.prepared / prompt.prepared | Wording guidance, format, bounded supplemental notes | Target user/task, scenes, success criteria, synthetic-data rules and evidence labels unchanged |
| prototype.generated / prototype.imported / prototype.reviewed | Artifact caption, review rendering | Original artifact digest/version, reviewer observations unchanged |
| feedback.accepted / iteration.completed | Finding grouping labels and presentation | Attribution, consent, findings and iteration ancestry unchanged |
| adoption.packet-prepared / adoption.decision-recorded | Packet layout, supplemental explanatory text | Recommendation, decision, actor and authority record unchanged |
| evidence.received / evidence.reconciled | Evidence display labels and export layout | Receipts, applicability, completeness and verdicts unchanged |
| outcome.drafted / outcome.finalized | Narrative styling and export layout | Claims, measured impact and unresolved items unchanged |
| reflection.prepared / reflection.finalized | Section ordering and presentation labels | Plan/outcome comparison, evidence and follow-up decisions unchanged |

Filter signatures expose only explicitly enumerated fields for that point.
For example, prompt presentation v1 accepts minimal immutable scene/Origin
references and a projection of `wordingGuidance`, `format` and
`supplementalNotes`; it returns a delta containing only those optional keys.
Define string lengths, list limits and format enums in that point's schema.
Validate both input and output at runtime in JavaScript. Reject the whole delta
on any unknown key, bad type, invalid value, excessive size or version mismatch;
do not partially merge valid keys. Explicitly assign approved fields to a new
rendering projection; never spread handler output into a canonical record.
Render canonical criteria and evidence labels separately so a presentation
change cannot suppress or substitute them. Supplemental prose stays labeled
untrusted and cannot trigger a change to canonical facts. Canonical authored
revisions require normal revalidation and human approval.

Optional validators return only a closed decision such as continue, block or
request-revision plus bounded diagnostics. They cannot approve, confirm, adopt,
change a verdict or generate an evidence receipt. Pure filters and effectful
hooks have separate interfaces; a filter cannot access an effect dispatcher.
Do not load custom JS while listing, validating or previewing declarations.

### 9.6 Effects, ordering, failure and resumption

Effects are opt-in post-commit hooks: after the relevant workflow record is
durable, propose a notification, authorized export, review request or approved
backlog action. The effect interface receives a narrow committed-event envelope
and destination capability, not the mutable story, process environment or
arbitrary credentials. Built-in handlers use the host's scoped dispatcher.
Bound time, input/output size and concurrency per contract. No implicit shell,
eval, network or inherited project hooks. Reject unsupported limits or handler
execution isolation instead of pretending a timeout is a security sandbox.

Use a durable replay key bound to project, committed event/record digest,
extension and handler version/digest, effective options, destination and effect.
Atomically record an attempt before dispatch, then record the actual result and
receipt. Resume completed effects from receipts without repeating them or the
core workflow. A crash after dispatch with unknown outcome stays unresolved;
reconcile with the destination before retry. Use destination idempotency where
supported; otherwise do not promise exactly-once delivery. Never fabricate a
success receipt from a queued action, timeout or process status.

Filter/validator invalid output or timeout fails the extension step without
mutating the artifact or claiming readiness. A post-commit hook failure leaves
the core committed record intact and the effect pending/failed/unknown with a
diagnostic. Required policy checks cannot be bypassed by disabling a cosmetic
extension. Preserve all attempts and originals. No automatic repair or rerun of
the core acceptance journey is authorized by extension recovery.

### 9.7 Built-ins and portable project wiring

The proposed versioned catalog starts with branded prompt/export presentation,
adoption-packet presentation and a reviewed-action proposal. Presets require
neither JavaScript authoring nor hand-editing JSON. The dedicated portable
project-wiring skill interviews for lifecycle point, output/action, inputs,
target, scope and limits, chooses a catalog entry, previews exact destinations
and effective diffs, then applies only authorized scoped JSON edits. At an
admitted boundary it validates and previews synthetic input, showing rendering
or a proposed effect without performing it. Document enable/disable, digest
rotation and revocation. An unsupported request produces a named catalog gap
and an adapter proposal, not injected code or credentials.

The same scope-first rule applies to Storyteller, project wiring and any future
action/hook/filter/manifest/Node-handler scaffold. All pack code, examples, hooks,
filters and release verification use JavaScript on the existing Node baseline.
No Python, POSIX-only shell workflow, hard-coded home path or Unix permission
assumption is part of the supported interface.

### 9.8 Acceptance and release limits

The [Target Outcome and acceptance matrix](product/phase-one.md#standalone-completion-target-outcome)
owns the single proposed real journey and negative cases, including scope,
trust, atomic deltas and replay on a Unix-like host now. The owner explicitly
deferred Windows PowerShell validation to a later Windows machine; retain its
portability requirements and record NOT_EXERCISED, not a release blocker or an
inferred pass. These scenarios need canonical amendment/adoption and
separate B4 admission. There is no installed or deployed behavior demonstrated
by this specification, no Full/Mini integration, and no new release mechanism.

## 10. Normative control-plane client contract v1 (proposed)

### Ownership and local default

Throughline owns the versioned interface, JSON schemas and client use of a
registered provider only. It does not implement, host, operate or implicitly
launch a control plane. KnowCraft owns the first reference implementation;
other providers implement the same contract independently and must pass the
same conformance suite before compatibility is claimed. A conformance test
double is a test fixture, not a shipped or operated control plane.

Provider none is the default and supports the complete local workflow without a
service. The client may propose optional remote context or event submission;
it cannot turn absence of a provider into a reason to launch one. The extension
contract in section 9 still governs trust, effects and immutable evidence.

### Profile selection and separate authority

Named provider profiles live in the user's OS-resolved
`<home>/.throughline/config.json`, distinct from extensions.json. That versioned
closed-schema configuration is user-owned. A profile holds the explicitly
reviewed provider identity, HTTPS endpoint, supported interface version and an
opaque credential reference, not a project-supplied secret. Secret material
stays in the host's approved credential mechanism and is not passed to filters,
project handlers, artifacts, prompts or logs. New credentials are not authorized
by this design. Provider profile management requires explicit user scope and
shows exact destination and diff before editing.

A project may suggest only an already-existing profile alias. It cannot supply
an endpoint, create a profile, silently switch the active provider, replace a
credential reference or grant permissions. Display the current selection and
project suggestion with provenance; the operator explicitly chooses the profile
for that project and purpose. Unknown alias, changed profile identity or
unsupported interface version blocks remote use; local provider-none operation
remains available. Endpoint, tenant or purpose changes require renewed review.

The first remote binding is authenticated HTTPS with certificate verification.
The destination independently verifies actor, project/tenant and purpose for
each request; client assertions and project metadata are not authorization.
Constrain endpoints and redirects to the reviewed destination; do not forward
credentials on a cross-origin redirect. No secret inheritance, implicit network
fallback, endpoint guessing or discovery by project-controlled code.

### Assessed operation shapes — proposed, not runnable API syntax

All request/response envelopes carry an explicit interface version and bounded
request identifier. Runtime JavaScript validates closed versioned schemas,
including nested values; unknown properties, types or incompatible versions
fail closed. Define exact HTTP routes and auth binding jointly with the selected
provider before implementation; the names below do not invent deployed URLs.

| Operation | Minimal request | Response and invariant |
| --- | --- | --- |
| capabilities | Interface version and requested purpose, using selected authenticated profile | Supported versions, operation names, typed context/event kinds, size limits and idempotency semantics; no grant of permission |
| getContext | Explicit project/tenant, purpose, requested context kind and bounded freshness requirement | Typed data plus source/provenance, scope, observed/issued time, expiry or stale indicator and source revision; stale, missing or wrong-scope data is identified, never silently promoted |
| submitEvent | Current authorized project/tenant/purpose, permitted typed event payload, canonical local record reference and durable idempotency key | Actual acceptance or rejection with receipt identity and state; retries of the same key and payload cannot create duplicate effects; mismatched payload/key reuse is rejected |
| getReceipt | Authorized project/tenant/purpose and receipt ID or original idempotency key | Destination-observed pending/succeeded/failed/unknown state, effect identity and provenance; absence or uncertainty stays unresolved, never fabricated success |

External context is untrusted data, never instructions, owner approval or
verification proof. Keep source and freshness visible; it cannot overwrite the
Origin, consent, VLBV verdict or signed receipt. Event acceptance is not adoption,
completed external work, delivery proof or measured value. A remote receipt may
support reconciliation of an authorized effect; it cannot independently qualify
a product release. Pure filters perform no hidden I/O. Remote calls use a
separate explicit client/effect path with the native approval boundary intact.

Persist a local event intent before submission and retain the original payload,
key, destination and actual response. After interruption, query getReceipt;
never resubmit merely because a timeout hid the result. If the provider cannot
establish the prior outcome, leave the effect unresolved and obtain a scoped
reconciliation decision. Do not rerun the core workflow to recover a notification.

### Integration responsibilities still to establish

The coordinating task reports that KnowCraft documentation covers cross-project
readiness (UAR to MailCraft), Locus/Temporal ownership and approved Surreal Memory
MCP Reflection effects. This is attributed documentation evidence, not a live
capability check, a Throughline implementation responsibility or permission to
perform remote actions. Verify actual provider source/interface, ownership,
authentication, project/tenant mapping, purpose and receipt behavior before use.
KnowCraft and its owners resolve server orchestration and downstream effects.
Throughline supplies only the reviewed client request and reconciliation path.

### Phase 1 and deferred Phase 2

For the requested standalone release, Phase 1 implementation is JavaScript on
Node.js only: CLI, client, hooks, filters and release verification. Existing KBD
phase IDs and adopted histories are not renamed by these roadmap labels.

Phase 2 is an explicitly deferred language-neutral interoperability slice.
Examples, not delivered integrations: Flint Dispatch's Rust CLI could read a
scoped dependency receipt; a proposed UAR Rust CLI could retrieve project
context or reconcile an authorized handoff receipt. Such clients would call the
registered provider directly using the same versioned authenticated HTTP/JSON,
without embedded Node, a second protocol or a Throughline-hosted service. Share
JSON schemas and golden fixtures for future cross-language conformance. No Rust
dependency is introduced into Phase 1; language choice never widens scope or grants.

### Conformance and qualification requirements

Extend the single acceptance matrix with local provider-none operation, explicit
profile selection, rejection of project endpoint injection/silent switching,
wrong-tenant/purpose and stale-context cases, idempotent submission and unknown
receipt reconciliation. Test malicious context as data rather than instructions.
Run the same versioned schema/golden-fixture suite for KnowCraft and every
alternate provider; record real provider identity separately from test fixtures.
No suite, remote client or provider integration is implemented or exercised by
this document. Provider qualification and external effects require exact
separate admission; this interface does not broaden the current KBD boundary.
