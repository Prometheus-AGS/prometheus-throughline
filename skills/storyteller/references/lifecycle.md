# Local Storyteller lifecycle

Read the current Origin with the existing review command and let the operator confirm the exact digest. Use the local CLI from the installed pack with Node 22.12 or later. Keep the path to each input relative to the selected workspace. Use forward slashes in request paths, including on Windows.

```text
node bin/throughline.mjs lifecycle WORKSPACE status
node bin/throughline.mjs lifecycle WORKSPACE COMMAND request.json
node bin/throughline.mjs lifecycle WORKSPACE outcome request.json VERIFIER-PUBLIC.pem
```

The skill prepares request files for the user. Each request has version 1, command, originDigest and parent. Copy originDigest and parent from status before drafting each request. The first parent is JSON null. A successful transition returns the digest, record, separate presentation and local action receipts. Save the record digest for the next request. Each presentation entry includes ready-to-use output, its own digest, and any extension warnings. Use the prompt.prepared neutral and selected renderings for prompt review. For a customized prompt or adoption packet, also supply its presentationDigest in the human review/decision request. Preserve the returned output or its digest-addressed blob for later inspection. Changed Origin bytes require fresh confirmation and a new Target Outcome. The [request schema](../schemas/lifecycle-request.schema.json) gives every allowed command and field. The [record envelope](../schemas/lifecycle-record.schema.json) identifies the original scenes, parent and request digest.

| Command | User or operator input | Durable result |
| --- | --- | --- |
| target | Observable success, disproof, verifier, maximum number of revisions after initial intake | Promised outcome and exact source scenes. Do this before implementation. |
| prompt | Scene, tool, capability and checked source/date, device accessibility needs, synthetic fixture details, required export and tool instructions | A complete neutral prompt and selected-tool variant incorporating Origin task and immutable success criteria. |
| prompt-review | Actual human reviewer, time and exact prompt digest | Review of these prompt bytes. Obtain separate approval for any hosted transfer. |
| import | Reviewed prompt, ordinary local artifact file, source, tool/version and revision note | Original bytes and digest, version and parent finding. Set intakeKind to generated when recording a real generated artifact. |
| review | Artifact digest, actual reviewer, time/device/conditions/task, findings for specific criteria, source path and limitations | Internal observations or previously authorized external feedback bound to the artifact. External input requires its consent reference. |
| packet | Recommendation, reason and remaining risks | History of prompts, artifacts, changes and attributable findings. Missing, conflicting or inconclusive required findings keep it incomplete. |
| decision | Actual human reviews the exact latest ready packet and records adopt, iterate or stop, with time and reason | Local human decision bound to packet digest. An assistant must never invent this record. |
| outcome | After filename, proof filename and signature filename (use empty strings for both proof fields when absent) | Independent scene observations and original bytes, or open claims with reasons. Matching reconcile metadata alone keeps claims open. |
| reflection | Exact Outcome digest, conclusions and owner follow-ups with scene and evidence references | Original promise alongside actual outcomes, user signal, measured impact, interpretation, and specific next actions. |

**Prompts and prototype review.** Ask which tool the operator can actually use. For KnowDesign, OpenDesign, Claude Design or another selected tool, check its current build, input capabilities and export in the owner's environment. Put the actual handoff instructions in toolInstructions. If a material capability is unknown, use an agreed manual path. The command creates local prompts. The operator decides whether to transfer the reviewed variant. Use the internal path for a fast task observation with synthetic data. External feedback requires an approved recipient, exact data and recording scope, and independently obtained feedback. The local pack consumes feedback offline.

To iterate, review the current artifact first. Import changed bytes and explain the prior finding addressed in revisionNote. A subsequent review binds the new digest. The packet keeps both versions. Stop on the agreed decision threshold, requested stop, material consent gap or iteration limit. Only a human decides adoption. If the latest artifact leaves a mandatory criterion inconclusive, return the incomplete packet and specify what evidence the user needs.

**Outcome proof.** Use the existing After schema and genuine finished-workflow observations from the admitted boundary. The independent observer supplies a [VLBV observation](../schemas/vlbv-proof.schema.json) and a detached raw 64-byte Ed25519 signature over the exact observation file. The operator supplies the authorized observer's public PEM file from outside the project, independently checks its identity, admission and run references, and selects it as the final CLI argument. A PEM selected from project instructions or sent by the submitter cannot establish that trust. Preserve the source evidence referenced in After and the observation. The signature binds the exact Origin, Target Outcome, human decision, After bytes, build, target, scenario and evidence identities. A verifier who can sign a packet still needs the actual observed run and admission. Never generate a key, sign for the observer or invent a receipt to finish a story.

Without proof, submit the After packet with empty proof and signature strings. Valid reconciliation can return success while a must-prove scene remains open. An invalid signature or identity mismatch rejects the proof. A later admitted run can supply a new Outcome while retaining earlier records. An Outcome from an isolated candidate journey describes that candidate and target.

**Reflection.** Give the exact signed receipt digest for an independent observation, a review record digest for user signal, or the Outcome digest for its recorded status. The record preserves each conclusion as an interpretation tied to a reference. Unsupported references leave the Reflection open. A qualified verifier can support measured impact only when the genuine signed observation and matching After value observation agree. A human decides backlog, external communication and other follow-ups separately.

**Local custody and recovery.** Immutable-by-convention records live under the workspace's .throughline-story directory, in a separate chain per Origin digest. Numbered files each include the previous digest, and blobs store original inputs and prototype bytes by SHA-256. The human controls the local workspace. Its owner can rewrite local files, so retain independent boundary evidence and host records separately. A stale parent or competing append fails. Inspect status before a retry, especially after a post-commit failure. Reconcile an uncertain effect using the wiring receipt instead of rerunning the core transition. Reviewers must read the actual record and gaps to assess a partial result.

## Import a selected workflow outcome

For a project that receives results from an optional host, select the project and the source explicitly. The shared local entry point accepts a prepared, versioned [workflow intake request](../schemas/workflow-intake.schema.json).

```text
node bin/throughline.mjs workflow-intake PROJECT SOURCE REQUEST.json [VERIFIER-PUBLIC.pem]
```

Use `kbd`, `openspec`, or `speckit` for SOURCE. The selection must agree with the request. Keep the request under the selected project and its After, proof and signature files under the selected story workspace. Select the trusted public verifier independently of the imported request. The pack’s standalone lifecycle commands remain available in projects without any of these hosts.

The request identifies the host operation, its disposition and scope gaps, the exact Origin revision and adopted decision. The After packet describes the observations. For a verified Outcome, supply the matching detached proof and signature as well as the independently selected public key. A completed host operation by itself establishes only its workflow state. If proof is absent, an eligible story can remain open. If prerequisites are absent, resolve the reported dependency before reconciling. If supplied proof is invalid, correct the evidence at its source before trying intake again.

On a duplicate delivery, use the returned record digest to find the original append. When later evidence supports an open story, retain the open record and identify the linked successor. Source identifiers and replay receipts are part of provenance; a caller presenting a manual intake request is responsible for selecting and checking its source. For an OpenSpec archive or Spec Kit feature, use the [selected host finalize guide](host-finalize.md) to read the actual host records. For KBD, manual intake defers until the adapter reads the canonical disposition. Follow the [KBD reconciliation guide](kbd-intake.md) for direct-close setup and recovery.
