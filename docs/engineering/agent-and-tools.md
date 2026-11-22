# Storyteller agent, skill and tool boundaries

The portable [Storyteller definition](../../agents/throughline-storyteller.agent.md)
is an imported UAR-format draft, not installed. The [portable skill](../../skills/storyteller/SKILL.md)
and [adapter notes](../../agents/uar-adapter.md) are review inputs, not deployment.
Use the exact UAR registry skill reference and declared version. The local
reference spelling and metadata are not proof of the installed binding.
The checked-out builtin loader recognizes a top-level version and derives a
namespaced identifier; the adapter must resolve rather than guess the ID.

| Operation | Purpose | Boundary |
| --- | --- | --- |
| check-before | Surface completeness, feasibility and traceability gaps | Reads supplied local packet; no approval |
| prototype | Ask one design question | Writes a local brief; does not call KnowDesign |
| candidate | Carry user value into a draft KBD/VLBV contract | Binds source bytes; does not adopt |
| reconcile | Compare After claims to exact evidence | Checks packet consistency; cannot certify external evidence |
| confirm-before (proposed) | Bind explicitly reviewed revision after correction | Host-supplied explicit intent; no inferred consent or stage transition |

Current tooling is the imported host-side [Node CLI](../../bin/throughline.mjs).
Its operations are **not** exposed to the agent. Confirmation and paused state
are design work for this phase, not something the imported tool implements.
No shared writes, MCP, KB, network, model-provider changes, private inputs or
persistent agent memory are in Phase 1. Never infer denial from an empty tool
allowlist or a wildcard deny string. A later isolated UAR check must prove the
host's effective no-tool policy, exact skill binding and authorized model on
synthetic inputs; source compilation alone proves none of those.

Design optional KnowDesign prototypes and runtime bindings as separate later
changes, with distinct approvals and evidence. KBD controls adoption, VLBV
controls verdict, Publisher controls approved delivery. Storyteller controls none.
