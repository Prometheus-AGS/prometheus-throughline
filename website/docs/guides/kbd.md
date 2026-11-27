---
title: Receive a KBD phase close
sidebar_label: KBD
description: Select a story, enable one operator-controlled close consumer and recover a missed delivery.
---

Use this candidate path with a Prometheus CLI that supports the optional local close consumer and an installed Throughline pack that exposes `kbd-reconcile`. KBD and Throughline can also operate independently. An operator controls each registration; installing either tool alone leaves delivery disabled.

## Bind one project and story

Use the synthetic `READING-QUEUE` workspace and human decision from the [standalone guide](standalone.mdx). For the KBD project that owns the work, obtain the canonical project root, project ID, run ID, adopted contract digest and phase ID from its local status. In the examples below, `SCOPE` is lowercase SHA-256 of the UTF-8 canonical root path with no trailing newline. `PHASE_HASH` is the same hash of the phase ID.

1. Review and install Node and the consumer pack in an operator-controlled directory outside the checkout. Place the host’s `kbd.close-consumer/v1` registration at `<operator-home>/.prometheus/kbd/close-consumers/SCOPE.json`. Bind the canonical project path/ID, Node path/digest, package root/tree digest and entry path/digest. Select the installed `skills/storyteller/scripts/kbd-intake.mjs` entry. Use the installation tree digest defined by the host registration, which covers individual installed file paths and hashes.
2. Place the Throughline binding at `<operator-home>/.throughline/kbd-intake/SCOPE/PHASE_HASH.json`. Use the story binding example below. Fill in the actual project, run, phase, contract, pinned local KBD executable, workspace, confirmed Origin and decision digest. Select a project-relative input such as `intake/story.json`.
3. For the unsigned example, put `{"after":"after.json"}` in that input. The filename resolves inside the story workspace. For verified delivery, add separate proof and signature filenames, pin the independent public verifier in the operator binding, and include the admitted observer’s run and admission references in the **original** KBD close evidence under `throughlineBoundary`. The adapter compares its bytes with the recorded close digest.

## Operator file examples

Replace every capitalized placeholder with an actual local value. The host registration is a closed object. Use canonical absolute paths, lowercase hexadecimal SHA-256 digests of the actual files, and a dedicated immutable package directory outside the checkout.

```json
{
  "schema": "kbd.close-consumer/v1",
  "projectRoot": "CANONICAL_PROJECT_ROOT", "projectId": "KBD_PROJECT_ID",
  "nodePath": "CANONICAL_NODE_PATH", "nodeSha256": "NODE_DIGEST",
  "packageRoot": "CANONICAL_PACK_ROOT", "packageSha256": "PACK_TREE_DIGEST",
  "entryPath": "CANONICAL_KBD_INTAKE_MJS_PATH", "entrySha256": "ENTRY_DIGEST"
}
```

To compute `packageSha256`, enumerate every regular file under the installation, including hidden files and bundled dependencies. Use UTF-8 relative paths with forward slashes, sorted by path bytes. For each file concatenate its path bytes, one NUL byte, the 64 lowercase hexadecimal characters of its file SHA-256 and one LF byte. Compute lowercase hexadecimal SHA-256 of the concatenation for all files. Empty directories contribute no bytes. Reject links and special files. A changed executable or package requires reviewing the new bytes and updating the operator registration. On Unix, protect the operator registration, executable, package and containing directories against replacement by other accounts.

The separate story binding selects the exact story, phase and local request. The following example includes the optional observer. Omit the entire `observer` object when using the unsigned sample. If closing with a separately configured local KBD data directory, set the optional `dataDir` to its canonical external path.

```json
{
  "schema": "throughline.kbd-intake/v1",
  "projectRoot": "CANONICAL_PROJECT_ROOT", "projectId": "KBD_PROJECT_ID",
  "runId": "KBD_RUN_ID", "phaseId": "KBD_PHASE_ID", "contractDigest": "CONTRACT_DIGEST",
  "kbdPath": "CANONICAL_PROMETHEUS_EXECUTABLE", "kbdSha256": "EXECUTABLE_DIGEST",
  "workspace": "story",
  "origin": {"storyId":"READING-QUEUE","revision":"draft-1","digest":"ORIGIN_DIGEST"},
  "decisionRecord": "DECISION_DIGEST", "request": "intake/story.json",
  "observer": {
    "verifierPath": "CANONICAL_PUBLIC_VERIFIER_PATH", "verifierSha256": "VERIFIER_DIGEST",
    "closeEvidence": "evidence/phase-close.json",
    "runRef": "ADMITTED_RUN_REFERENCE", "admissionRef": "BOUNDARY_ADMISSION_REFERENCE"
  }
}
```

For proved delivery, the project request can contain `{"after":"observed-after.json","proof":"proof.json","signature":"proof.sig"}`. Those paths resolve inside the story workspace. The original close evidence also includes `"throughlineBoundary":{"runRef":"ADMITTED_RUN_REFERENCE","admissionRef":"BOUNDARY_ADMISSION_REFERENCE"}` alongside the fields KBD needs. Supply the actual references before the phase closes. A historic close without those bindings can still document a gap.

## Close and inspect

Use the project’s admitted KBD phase-close procedure. A direct close or the evaluator’s close can notify the consumer after the terminal record commits. The consumer re-reads local canonical state and resolves the closure key. Check the Outcome receipt and recorded gaps. For the example without proof, the reading-queue observation remains open. A terminal unmet or withdrawn scope stays visible.

## Recover the original close

If the host reports `reconcile_required` or the consumer was unavailable, locate `phaseClosure.phases[phaseId].terminal.closureKey` in canonical status. Use the actual installed CLI path and canonical project path.

```text
node PACK/bin/throughline.mjs kbd-reconcile --project-root PROJECT --phase-id PHASE --closure-key CLOSURE_KEY
```

Inspect the returned record digest before retrying. A duplicate matching delivery reuses the same receipt. A deferred receipt names the missing dependency, such as a confirmed story or human decision. Correct that dependency and reconcile the same closure. An observer mismatch calls for checking the original signed evidence. Preserve the committed close and its original bytes.
