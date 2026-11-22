# Prometheus Throughline

Turn a rough idea into a story its author can correct, a candidate its builder
can act on, and evidence its reviewer can evaluate. Storyteller never grants
approval or declares a release.

- [Project documents](docs/README.md): whitepaper, architecture and implementation.
- [Active phase](.kbd-orchestrator/phases/phase-1-confirmed-story/goals.md):
  synthetic UAR settings story, correction and reviewed-revision handoff.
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
always unadopted. Reconciliation checks supplied metadata and a Before digest;
it cannot authenticate a receipt or prove that a release happened. Keep the
synthetic UAR and PatientGPT fixtures separate from live data.

## Continue the work
Read canonical `prometheus kbd status --json` and the active phase method
context before changing code or running product commands. Source readiness
and B4 verification are separate. Only a separately authorized runtime phase
can compile, install or invoke the UAR product agent.
