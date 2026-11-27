# Prometheus Throughline

Current delivery scope: **all specified standalone skills and local Node CLIs**—
Storyteller, project wiring, lifecycle artifacts, local extensions and packaging.
Services, remote provider integration and deployment return in the next phase.
See [the current increment](docs/implementation-plan.md#current-increment-skills-only).

Turn a rough idea into a story its author can correct, a candidate its builder
can act on, and evidence its reviewer can evaluate. Storyteller never grants
approval or declares a release.

Throughline is a standalone skill pack, outside Full and Mini. Its story
flow is **Origin Story → Outcome Story** (legacy names: **Before / After**). See the
[terminology and compatibility spec](docs/product/origin-story-terminology.md).

- [Project documents](docs/README.md): whitepaper, architecture and implementation.
- [Earlier Phase 1 scope](.kbd-orchestrator/phases/phase-1-confirmed-story/goals.md):
  synthetic UAR settings story, correction and reviewed-revision handoff.
  Resolve the active phase from canonical KBD status; this link is historical.
- [OpenSpec change](openspec/changes/throughline-confirmed-story/proposal.md):
  a draft, not an adopted contract.
- [Portable Storyteller skill](skills/storyteller/SKILL.md) and
  [UAR definition](agents/throughline-storyteller.agent.md): staged sources,
  no runtime registration or activation.
- [Tool contracts](docs/engineering/agent-and-tools.md) and
  [developer setup](docs/engineering/bootstrap.md).

The imported Node 24 baseline consumes local JSON. The portable skill contains the implementation and its templates/schemas.
Place the current synthetic story in a locally trusted workspace as `before.json`.
Inspect it with `node bin/throughline.mjs review WORKSPACE`; only the human
operator runs `node bin/throughline.mjs confirm WORKSPACE REVIEWED_SHA256`
after reviewing that revision. Then `node bin/throughline.mjs candidate WORKSPACE`
produces the local handoff. The other commands are `check-before`, `prototype`,
and `reconcile`. A candidate is
always unadopted. Reconciliation checks supplied metadata and an Origin Story digest;
it cannot authenticate a receipt or prove that a release happened. Keep the
synthetic UAR and PatientGPT fixtures separate from live data.

## Standalone and optional Prometheus Full pairing

Use Storyteller locally to develop an Origin Story and record an Outcome. Throughline ships as its own skills package. Install and enable the project-specific consumer separately when pairing it with Prometheus Full.

The current qualification milestone covers standalone use and Full 1.19.0 on macOS. The intended paired workflow creates one logical Outcome per eligible KBD closure, binds it to the Origin, scene, build, target and independent evidence, and reuses that Outcome on duplicate delivery. Missing proof keeps the Outcome open. Full pairing awaits an admitted behavioral run. See the [operator binding and recovery guide](skills/storyteller/references/kbd-intake.md).

Mini pairing and KnowMe Pages are follow-on milestones. OpenSpec and Spec Kit adapters are parked. First publication requires a separate approval.

## Continue the work
Read canonical `prometheus kbd status --json` and the active phase method
context before changing code or running product commands. Source readiness
and B4 verification are separate. Only a separately authorized runtime phase
can compile, install or invoke the UAR product agent.

## Current delivery status and next scope

KBD adopted the standalone skills and local Node CLI scope. Its four acceptance
scenarios cover the installed story through Reflection, scoped project wiring,
local effects and replay, and portable installation with legacy CLI compatibility.
Qualification requires an observed journey on the frozen candidate.

Run `node bin/throughline.mjs --help` to see the local commands. The
[Storyteller skill](skills/storyteller/SKILL.md) guides the lifecycle and the
[project-wiring skill](skills/project-wiring/SKILL.md) guides configuration.
Follow the [local packaging guide](docs/engineering/local-pack.md) to build and
inspect the two-skill pack from a specific Git revision.

The requested standalone release carries Origin Story → Target Outcome →
prototype and human adoption → implementation and VLBV → Outcome Story →
Reflection. Defining the starting story and desired outcome guides the work
between them. A Target Outcome is an intention; a final Outcome needs proof.
See the [current Target Outcome and acceptance proposal](docs/product/phase-one.md#standalone-completion-target-outcome)
and [implementation plan](docs/implementation-plan.md).

The [extension contract](docs/throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
is the single proposed source for hooks, filters, scope and trust. The
[project-wiring skill](skills/project-wiring/SKILL.md) guides no-code setup;
it includes the local preset catalog and extension commands. Choose project or
user scope before scaffolding, show the exact destination and diff, and ask
before widening a project choice to all projects. Configuration is not permission.

All pack implementation, handlers, CLI and release verification use JavaScript
on Node.js. Retain the skill's Node 22.12 minimum and existing Node 24 authoring
baseline; qualification must exercise the admitted Node version on at least one
Unix-like platform. The owner deferred Windows validation to a Windows machine;
record Windows NOT_EXERCISED. Unix results do not qualify Windows.

The optional [provider client contract](docs/throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
is proposed, not delivered. Throughline defines interface/schemas and client use;
KnowCraft owns the first implementation. Provider none needs no service. User
profiles use the separate OS-resolved home config.json; a project may suggest an
existing alias but cannot inject endpoints, switch providers or grant access.
Phase 1 remains Node-only. Direct Rust HTTP/JSON client examples are deferred
Phase 2, with no Throughline control-plane service or Phase 1 Rust dependency.
