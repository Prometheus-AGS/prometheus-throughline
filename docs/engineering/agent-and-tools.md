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
| check-before BEFORE | Surface completeness, feasibility and traceability gaps | Reads supplied local packet; does not approve it |
| review WORKSPACE | Replay the exact current story, fields and digest | Current file is the host workspace's before.json |
| confirm WORKSPACE REVIEWED_SHA256 | Record explicit operator approval of exactly those bytes | Operator alone invokes this; a local record is not an authentication or KBD credential |
| candidate WORKSPACE | Carry the confirmed current version into a draft KBD/VLBV candidate | Rejects missing and stale confirmation; always unadopted |
| prototype BEFORE SCENE_ID | Ask one design question | Local, synthetic-only brief; no KnowDesign call |
| reconcile BEFORE AFTER | Compare After claims to exact evidence | Checks packet consistency; exit 0 does not establish acceptance |

The [Node CLI](../../bin/throughline.mjs) delegates to the canonical portable skill payload.
No product tools are given to the UAR draft. The workspace is privately
operator-controlled and single-writer. Superseded story/receipt arguments
are not accepted. Never use a workspace whose contents the consumer does
not trust as proof of consent; these files are local records, not signatures.
No shared writes, MCP, KB, network, model-provider changes, private inputs or
persistent agent memory are in Phase 1. Never infer denial from an empty tool
allowlist or a wildcard deny string. A later isolated UAR check must prove the
host's effective no-tool policy, exact skill binding and authorized model on
synthetic inputs; source compilation alone proves none of those.

Design optional KnowDesign prototypes and runtime bindings as separate later
changes, with distinct approvals and evidence. KBD controls adoption, VLBV
controls verdict, Publisher controls approved delivery. Storyteller controls none.
