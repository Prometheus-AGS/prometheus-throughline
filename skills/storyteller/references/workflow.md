# Throughline working material

- [Origin Story template](../templates/before.md) and [Outcome Story template](../templates/after.md)
- [Origin Story](../schemas/before.schema.json) and [Outcome Story](../schemas/after.schema.json) schemas
- Optional, self-contained [Node CLI](../scripts/throughline.mjs) (Node.js 22.12 or later)

For the local workflow, put the current synthetic story in `before.json` in a
workspace you control. One operator owns edits to this workspace. Run
`node path/to/throughline.mjs review WORKSPACE` to see the full story and exact
digest. The authorized human reviews that replay and invokes
`node path/to/throughline.mjs confirm WORKSPACE REVIEWED_SHA256` themselves. The
agent cannot infer a yes, choose the digest for the human, or write confirmation.
A change to the current Origin Story makes the prior confirmation stale.
`node path/to/throughline.mjs candidate WORKSPACE` accepts only the current
workspace and returns an explicitly unadopted candidate or a named blocker.
The portable kit contains no installers, dependencies or provider credentials.

The confirmation file is a local host record, not a signature, an adversarial
multi-user boundary or a defense against someone who controls the workspace and
rewrites its files. Never supply an untrusted workspace as proof of consent.
The UAR adapter has no runtime tools in this slice. It cannot invoke these
commands, contact a connector, publish artifacts, or adopt a KBD contract.

## Bundled workflow

Use the [lifecycle commands](lifecycle.md) to retain immutable records of prompts, versions, reviews, decisions, independent evidence and Reflection.

Start with the Origin template; preserve exact revision and scene references.
Draft [Target Outcome](../templates/target-outcome.md), then use the
[prototype decision packet](../templates/prototype-decision.md) to prepare a
reviewed prompt, intake an artifact and record findings and a human decision.
Use the Outcome template with the actual supplied evidence, then
[Reflection](../templates/reflection.md) to compare promise and result.
These Markdown records are supplemental; existing JSON schemas are unchanged.
A useful partial result names the missing evidence and the next owner action.

## Lifecycle design references

Use [guided discovery](../../../docs/storyteller/guided-discovery.md) for neutral
and tool-specific prompt review, artifact intake, internal/external-feedback
paths, versioned iteration and the human decision packet. Use the
[Target Outcome and acceptance matrix](../../../docs/product/phase-one.md#standalone-completion-target-outcome)
to plan implementation and distinguish it from observed Outcome and Reflection.
The [whitepaper extension contract](../../../docs/throughline-whitepaper.md#9-normative-extension-contract-v1-proposed)
is the only normative extension source. These repository links are authoring
references; standalone packaging must include the referenced material or remap
links within the installed bundle before installation can be claimed complete.

Every scaffold resolves project/user scope and exact destination first; no
implicit widening or cross-scope edits. Built-ins need separate operator trust;
effects need project/destination approval. Optional validators cannot approve.
Unsupported host interfaces remain gaps. A successful reconcile process or
metadata-complete report is not the separate VLBV proof of delivered behavior.

The [provider-client contract](../../../docs/throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
is also a repository authoring reference to bundle/remap before release. It
keeps provider none local, separates user config.json from extension registries,
and assigns only interface/schemas/client use to Throughline. KnowCraft owns
its server. No filter I/O or implicit remote grants; Phase 2 Rust examples are deferred.
