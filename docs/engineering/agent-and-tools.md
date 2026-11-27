# Storyteller agent, skill and tool boundaries

The portable [Storyteller definition](../../agents/throughline-storyteller.agent.md)
is an imported UAR-format draft, not installed. The [portable skill](../../skills/storyteller/SKILL.md)
and [adapter notes](../../agents/uar-adapter.md) are review inputs, not deployment.
Use the exact UAR registry skill reference and declared version. The local
reference spelling and metadata are not proof of the installed binding.
The checked-out builtin loader recognizes a top-level version and derives a
namespaced identifier; the adapter must resolve rather than guess the ID.

In command signatures, `BEFORE` means the Origin Story packet. The legacy
`check-before` command, `before.json`, schemas and digest fields retain their
existing spelling and behavior.

| Operation | Purpose | Boundary |
| --- | --- | --- |
| check-before BEFORE | Surface completeness, feasibility and traceability gaps | Reads supplied local packet; does not approve it |
| review WORKSPACE | Replay the exact current story, fields and digest | Current file is the host workspace's before.json |
| confirm WORKSPACE REVIEWED_SHA256 | Record explicit operator approval of exactly those bytes | Operator alone invokes this; a local record is not an authentication or KBD credential |
| candidate WORKSPACE | Carry the confirmed current version into a draft KBD/VLBV candidate | Rejects missing and stale confirmation; always unadopted |
| prototype BEFORE SCENE_ID | Ask one design question | Local, synthetic-only brief; no KnowDesign call |
| reconcile BEFORE AFTER | Compare Outcome Story claims to exact evidence | Checks packet consistency; exit 0 does not establish acceptance |

The [Node CLI](../../bin/throughline.mjs) delegates to the canonical portable skill payload.
No product tools are given to the UAR draft. The workspace is privately
operator-controlled and single-writer. Superseded story/receipt arguments
are not accepted. Never use a workspace whose contents the consumer does
not trust as proof of consent; these files are local records, not signatures.
No shared writes, MCP, KB, network, model-provider changes, private inputs or
persistent agent memory are in the original local-synthetic Phase 1 scope.
The proposed standalone release has separate scope and admission; its optional
provider client does not amend that original restriction. Never infer denial from an empty tool
allowlist or a wildcard deny string. A later isolated UAR check must prove the
host's effective no-tool policy, exact skill binding and authorized model on
synthetic inputs; source compilation alone proves none of those.

Design optional KnowDesign prototypes and runtime bindings as separate later
changes, with distinct approvals and evidence. KBD controls adoption, VLBV
controls verdict, Publisher controls approved delivery. Storyteller controls none.

## Local lifecycle and extension operations

The [single extension contract](../throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
defines the inputs, outputs and authority for each operation. Use
`node bin/throughline.mjs lifecycle` for Storyteller records and
`node bin/throughline.mjs wiring` for local extension configuration. The
skill guides give the argument and artifact formats for each command.

| Operation | Required boundary |
| --- | --- |
| Draft Target Outcome and reviewed neutral/tool prompt | Exact Origin revision and scenes; future success is not evidence |
| Generate/manual handoff, import, review, feedback and iterate | Verify selected tool; explicit hosted transfer/feedback approval; versioned real artifacts and attributable findings |
| Prepare adoption packet and record human decision | Exact evidence/limits and actor provenance; no self-adoption |
| List/validate/preview effective extensions | Explicit project root; user/project provenance; no code import or effect in preview |
| Scaffold preset/action/filter/handler | Resolve scope/destination and diff first; catalog-only built-ins for no-code setup; no cross-scope write |
| Trust/disable/rotate/revoke | Separate operator state outside checkout; exact effective manifest/handler/project binding |
| Dispatch post-commit action / resume | Separate effect grant for project and destination; durable replay key and observed receipt; unknown outcome is not retried blindly |
| Draft/finalize Outcome and Reflection | Separate admitted VLBV, unchanged evidence and verdict, explicit unproved items and referenced follow-up decisions |

Implementation and release verification remain JavaScript/Node, with native
Unix qualification now; owner-deferred Windows PowerShell validation is
NOT_EXERCISED. The existing CLI has no extension
registry loader or lifecycle commands; no behavior is claimed for this table.

For reconciliation, valid report exit status 0 is not acceptance. If a must-prove
scene is absent, complete:false leaves Outcome Story open. Even complete:true
only establishes submitted metadata consistency, not authenticated evidence or
release proof. This rule applies to direct CLI and trusted host modes. Keep
legacy command signatures, report shapes, error keys and schemas unchanged.

## Proposed registered-provider client interface

Use [whitepaper section 10](../throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
for the one normative provider contract. Throughline implements only schemas and
client use; KnowCraft owns its reference server. The initial operations are
capabilities, scoped getContext with provenance/freshness, authorized idempotent
submitEvent and getReceipt reconciliation over authenticated HTTPS. No exact
CLI flags or remote routes are claimed as available. Provider none is fully local.

Named profiles live in OS-resolved `<home>/.throughline/config.json`, separate from
extensions.json. A project suggests an existing alias only; the operator selects
it explicitly. No injected endpoint, implicit switch or project-granted permission.
Keep credentials isolated; enforce project/tenant/purpose at the destination.
External context is data, not instructions or proof; filters never perform I/O.

Phase 1 is Node-only. Deferred Phase 2 examples are Flint Dispatch Rust receipt
reading and proposed UAR Rust context/receipt use over the same HTTP/JSON schemas
and golden fixtures. They neither embed Node nor introduce a second protocol or
Throughline-hosted service. Real provider effects require separate authority.
