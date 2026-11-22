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

The imported Node 24 baseline consumes local JSON. The four existing commands
are `check-before`, `prototype`, `candidate`, and `reconcile`. A candidate is
always unadopted. Reconciliation checks supplied metadata and a Before digest;
it cannot authenticate a receipt or prove that a release happened. Keep the
synthetic UAR and PatientGPT fixtures separate from live data.

## Continue the work
Run `/kbd-assess phase-1-confirmed-story` in a configured harness. Define and
adopt the real acceptance boundary before generating changes or running any
product code. Only a separately authorized stage can compile, install or invoke
the UAR product agent. The current tech foundation is not that stage.
