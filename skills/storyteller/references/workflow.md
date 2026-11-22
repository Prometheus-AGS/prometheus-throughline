# Throughline working material

- [Before template](../templates/before.md) and [After template](../templates/after.md)
- [Before](../schemas/before.schema.json) and [After](../schemas/after.schema.json) schemas
- Optional, self-contained [Node CLI](../scripts/throughline.mjs) (Node.js 22.12 or later)

For the local workflow, put the current synthetic story in `before.json` in a
workspace you control. One operator owns edits to this workspace. Run
`node path/to/throughline.mjs review WORKSPACE` to see the full story and exact
digest. The authorized human reviews that replay and invokes
`node path/to/throughline.mjs confirm WORKSPACE REVIEWED_SHA256` themselves. The
agent cannot infer a yes, choose the digest for the human, or write confirmation.
A change to the current Before makes the prior confirmation stale.
`node path/to/throughline.mjs candidate WORKSPACE` accepts only the current
workspace and returns an explicitly unadopted candidate or a named blocker.
The portable kit contains no installers, dependencies or provider credentials.

The confirmation file is a local host record, not a signature, an adversarial
multi-user boundary or a defense against someone who controls the workspace and
rewrites its files. Never supply an untrusted workspace as proof of consent.
The UAR adapter has no runtime tools in this slice. It cannot invoke these
commands, contact a connector, publish artifacts, or adopt a KBD contract.
