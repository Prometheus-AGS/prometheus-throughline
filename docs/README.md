# Prometheus Throughline documents

Start here if you know the job that needs to get better but not how to specify it.
Throughline gives the user a story they can correct, the builder a result to
prove, and the reviewer evidence of what shipped. It does not grant approval.

For the current standalone and Full-first milestone, use the [KBD close intake and recovery guide](../skills/storyteller/references/kbd-intake.md). It describes project registration, evidence binding and duplicate delivery. Standalone use and Full 1.19.0 pairing passed all four local macOS qualification scenarios on candidate `ab9fe746ea39`. Mini and Pages are follow-on work. OpenSpec and Spec Kit are parked.

| Document | Purpose |
| --- | --- |
| [Origin Story terminology](product/origin-story-terminology.md) | Preferred naming, standalone packaging and compatibility boundaries |
| [Whitepaper](throughline-whitepaper.md) | Why Throughline exists, architecture and the UAR and PatientGPT pilots |
| [Published Throughline paper](https://ipfs.prometheusags.ai/ipfs/bafybeiasggkg4aadclhl4fmi64sygrgjvxicaw3cynjnxf6lehhmabfdky/index.html) | Illustrated public edition and example interfaces |
| [Implementation plan](implementation-plan.md) | Order of delivery and boundaries |
| [Phase 1 outcome and evidence contract candidate](product/phase-one.md) | What an operator should be able to do and how to tell |
| [Guided discovery](storyteller/guided-discovery.md) | Interview, correction, review, and resumption |
| [Agent, skills and tools](engineering/agent-and-tools.md) | Local and UAR contracts, adoption and execution boundaries |
| [Bootstrap and skill sourcing](engineering/bootstrap.md) | Reproducible harness setup and needed versus deferred skills |
| [Origin Story / Outcome Story templates](../skills/storyteller/templates/) and [schemas](../skills/storyteller/schemas/) | Canonical working artifacts; do not maintain duplicate copies |

Use the UAR settings journey to establish the first outcome. PatientGPT is the
next synthetic workflow and the primary candidate for a separately approved
value pilot. Do not treat either example as a report about a live customer.

## Workflow integration guides

The [KnowMe Docusaurus source](../website/) contains the theory, architecture and walkthroughs for standalone, KBD, OpenSpec and Spec Kit projects. The [Pages operator guide](engineering/github-pages.md) covers building a review artifact and approving its exact bytes for public deployment. The integration phase tracks source authoring separately from installed and live-site verification.

## Current scope and authority

Current owner direction: complete all specified standalone skills and local Node
CLIs; no services. Local extension/wiring support is included. Remote provider
clients, hosting and deployment return next phase. Windows execution is deferred.
The [implementation plan](implementation-plan.md) records this clarification.

Read the [standalone Target Outcome](product/phase-one.md#standalone-completion-target-outcome)
and [implementation plan](implementation-plan.md) for the expanded proposed
journey. [Whitepaper section 9](throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
is the single normative proposed extension contract; other documents reference
it. The [project-wiring skill](../skills/project-wiring/SKILL.md) covers no-code,
scope-first setup. Existing source, proposed capability, installed use, admitted
qualification and release are separate states. Signed KBD authority is unchanged.

[Whitepaper section 10](throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
is the single proposed provider-client contract. It separates Throughline's
schema/client ownership from KnowCraft's server and keeps provider none local.
Phase 2 language-neutral clients are deferred; Phase 1 remains JavaScript/Node.
