# KBD close intake and recovery

A KBD operator can connect an installed standalone Throughline pack to one project and phase. The KBD host registration selects the installed Node executable and package. A separate Throughline binding selects the story, exact adopted contract and independent observer. Creating a story or installing a pack grants neither registration. This interface is authored for WI-03 and WI-04. Qualification requires the admitted boundary.

## Select the story before closing the phase

Resolve the project root and operator home to their actual absolute paths. The project must have its own `.prometheus/project.json` and `.kbd-orchestrator/`. The operator controls the following binding file in their own protected configuration. For each path segment marked as a hash, compute lowercase SHA-256 over the UTF-8 string, with no trailing newline.

    <home>/.throughline/kbd-intake/<sha256(canonical project root)>/<sha256(phase ID)>.json

Replace the illustrative paths and placeholders with observed identifiers, file digests and actual admission references. Use a local native Prometheus executable and the independently selected public verifier, both outside the project. Pin each file by its absolute canonical path and SHA-256 of the original bytes. On Unix these files and their ancestors must be protected against replacement by other accounts. On Windows the operator must protect them with local ACLs. Windows qualification remains outstanding.

```json
{
  "schema": "throughline.kbd-intake/v1",
  "projectRoot": "<canonical project root>",
  "projectId": "<KBD project ID>",
  "runId": "<KBD run ID>",
  "phaseId": "<phase ID>",
  "contractDigest": "<adopted KBD contract digest>",
  "kbdPath": "<canonical absolute Prometheus executable>",
  "kbdSha256": "<executable digest>",
  "workspace": "story",
  "origin": {
    "storyId": "<story ID>",
    "revision": "<reviewed revision>",
    "digest": "<SHA-256 of the exact Origin bytes>"
  },
  "decisionRecord": "<digest of the human decision>",
  "request": "intake/story.json",
  "observer": {
    "verifierPath": "<canonical absolute Ed25519 public PEM>",
    "verifierSha256": "<digest of the PEM file bytes>",
    "closeEvidence": "evidence/phase-close.json",
    "runRef": "<independent VLBV run reference>",
    "admissionRef": "<owner boundary admission reference>"
  }
}
```

The optional `observer` object selects a proof source. Omit it for a story awaiting proof. If the closing KBD host uses an isolated `PROMETHEUS_DATA_DIR`, supply that exact canonical absolute directory in the optional operator field `dataDir`. Otherwise the pinned KBD reader uses its platform default. `workspace` and `request` are project-relative; use `.` for a story at the root. The request has a closed shape. Its file paths are relative to the selected story workspace.

```json
{"after":"after.json","proof":"proof/observation.json","signature":"proof/observation.sig"}
```

For unsigned intake use just `{"after":"after.json"}`. When submitting proof, the operator's selected close evidence file must be the exact file supplied to the original KBD close. Before that close, include the following extra object in that evidence document, preserving all fields KBD requires.

```json
{"throughlineBoundary":{"runRef":"<independent VLBV run reference>","admissionRef":"<owner boundary admission reference>"}}
```

KBD hashes the whole evidence file. Throughline compares its raw bytes against the durable terminal `evidenceDigest`, compares both references with the operator selection, then verifies the observer's detached signature and exact scene, build, target, decision and reference bindings. The metadata does not confer admission. Never revise an old close file to add these references. If the original lacked them, that closure cannot substantiate this automatic verified path. Operator exits may bind the signed exit manifest itself and remain open with their actual limits and withdrawals.

## Delivery and explicit recovery

For automatic delivery, the host requires an operator-controlled, digest-pinned pack installation outside the selected project. Its per-project registration lives under the operator's home. A pack discovered inside the project is insufficient for this registration. When separately enabled, the host invokes the installed `skills/storyteller/scripts/kbd-intake.mjs` after committing a terminal close. To recover after a missed notification or a deferred append, use the same selection with the installed CLI.

```text
node <installed-pack-root>/bin/throughline.mjs kbd-reconcile --project-root <canonical root> --phase-id <phase> --closure-key <canonical closure key>
```

Obtain the key at `phaseClosure.phases[phaseId].terminal.closureKey` in canonical KBD status. The adapter runs the pinned executable with the fixed argument vector `kbd --path <root> status --json` and a local-only environment. It accepts only a matching terminal record. A refusal, open phase, legacy waypoint or notification payload cannot supply a closure. Reconciliation never reissues phase close.

An appended or reused receipt identifies the logical Outcome, its evidence and open or verified status. Replay uses the same durable selection. Fresh independently bound proof may advance an open Outcome. The dedicated host entry returns status 3 and a diagnostic when prerequisites are deferred, or status 2 for rejected input. Preserve the KBD closure, correct the missing binding or evidence selection, and reconcile the original key. A local story append can invoke already configured lifecycle behavior under its existing grants. Close delivery grants no external action.
