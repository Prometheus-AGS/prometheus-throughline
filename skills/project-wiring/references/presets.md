# Local wiring recipes

Run these operations with Node and the installed project-wiring skill’s `scripts/wiring.mjs`. In the examples, PROJECT is the explicit absolute project path; DIRECTORY is an existing approved local export directory. Pass paths with spaces as a single argument. Nothing searches parent directories. Use synthetic data for previews.

| User request | Arguments following the script filename |
| --- | --- |
| Show supported points, fields, bounds and built-ins | `catalog` |
| Show both registry sources, effective digest and per-entry provenance | `list PROJECT` |
| Brand a project’s prompts | `plan PROJECT project preset branded brand prompt.prepared "Use short research notes"` |
| Apply that exact plan after review | `apply PROJECT project REVIEW_DIGEST preset branded brand prompt.prepared "Use short research notes"` |
| Offer detailed adoption packets across projects, after explicit user-scope selection | `plan PROJECT user preset packet decision adoption.packet-prepared detailed` |
| Add the local reviewed-action proposal | `plan PROJECT project preset reviewed-action review-file prototype.reviewed` |
| Request revision before a prompt is committed | `plan PROJECT project preset gate needs-review prompt.prepared request-revision` |
| Render synthetic output or describe a proposed action | `preview PROJECT ID` |
| Check the entire effective registry | `validate PROJECT` |
| Enable a reviewed handler for the current project | `trust PROJECT ID EFFECTIVE_DIGEST` |
| Permit its specific local destination | `grant PROJECT review-file EFFECTIVE_DIGEST DIRECTORY` |
| Restrict an inherited packet preset to a table in one project | `plan PROJECT project override decision layout table` |
| Disable in the selected scope | `plan PROJECT project disable decision` |
| Resume inheriting a user declaration after disabling or overriding | `plan PROJECT project inherit decision` |
| Rotate a declared built-in and review its new identity | `plan PROJECT project rotate branded brand prompt.prepared "Use numbered findings"` |
| Revoke trust and the effect grant for this project | `revoke PROJECT ID` |
| View actual effect attempts and receipts | `receipts PROJECT` |
| Reconcile a recorded attempt with the destination bytes | `reconcile PROJECT REPLAY_KEY` |

Use the digest of the plan with `apply` and repeat exactly its operation and arguments. Trust and grant instead use the effective digest returned by `list` after application. A change to either registry invalidates prior trust. Revoking, rotating and disabling retain original effect records. Disabling an owned declaration removes that declaration; disabling an inherited declaration writes a project override. A second project sees the user declaration and requires its own trust and grants.

**Example interaction.** A researcher asks for short research notes in prompt previews. Choose the branded project preset, resolve the selected checkout’s `.throughline/extensions.json`, and show the plan. After its scoped edit is approved, apply it, validate and preview. The preview adds the wording guidance. The original success criteria, evidence labels and consent stay in the linked workflow record. For a branded local report, use a branded preset at `outcome.finalized` with the allowed style such as `concise`.

Registry v1 is strict JSON. Consult the [declaration schema](../schemas/registry-v1.schema.json) and [event contracts](../schemas/catalog-v1.json). A local pinned handler must use the exact source form `handlers/NAME.mjs` under its chosen configuration directory and declare its SHA-256. It can be inspected without importing it. This pack deliberately refuses to enable or preview executable adapters without a supported isolation host. The built-ins require no dependencies, network services or custom handler code.

Project declarations live in `.throughline/extensions.json` under PROJECT. User declarations live in the OS user home under `.throughline/extensions.json`. User-owned trust and local effect records live under the separate `.throughline/operator-v1` tree keyed by the resolved project identity. An operator grant only permits writing a deterministic reference file inside the chosen directory. Effects never overwrite occupied destinations. Retain the attempt on an uncertain write and use reconciliation once the destination is observable again. A crash can also leave a configuration edit lock. Inspect its owner and current state before an operator clears it and requests a fresh preview.
