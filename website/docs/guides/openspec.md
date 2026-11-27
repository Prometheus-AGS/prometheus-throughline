---
title: Import an OpenSpec archive
sidebar_label: OpenSpec
description: Map an archived requirement and scenario to a confirmed scene in one selected project.
---

This candidate adapter targets OpenSpec **2.1.1**. It reads a selected local archive and uses the installed OpenSpec package metadata to identify the version. KBD is optional. An unarchived change is still an active proposal.

## Select the archive

Use the [reading-queue story and human decision](standalone.mdx) in the project that contains the archive. For this example, select the dated change `2026-01-15-keep-selection` under `openspec/changes/archive/`. Its `specs/reader/spec.md` has these headings, with a requirement and scenario body between them.

```markdown
### Requirement: Retain selection
The reader shall retain the selected item after refresh.

#### Scenario: Refresh a selected article
- WHEN the reader refreshes with Harbor Notes selected
- THEN Harbor Notes remains active.
```

Create `openspec-selection.json` at the project root. The example uses the previously downloaded `story/after.json` and has no observer proof. Fill the three digest placeholders from your own project. To compute the project key from the root, run:

```text
node -e "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').realpathSync('.')).digest('hex'))"
```

```json
{
  "version": 1, "source": "openspec", "projectKey": "PROJECT_KEY",
  "subject": "2026-01-15-keep-selection", "workspace": "story",
  "origin": {"storyId":"READING-QUEUE","revision":"draft-1","digest":"ORIGIN_DIGEST"},
  "decisionRecord": "DECISION_DIGEST", "after": "after.json",
  "scenes": {"RESUME":"reader / Retain selection / Refresh a selected article"}
}
```

## Finalize and recover

From the project root, substitute the canonical absolute path to your installed `@fission-ai/openspec/package.json` for `OPENSPEC_METADATA`. Keep the selection project-relative.

```text
node .agents/bin/throughline.mjs host-finalize . openspec openspec-selection.json OPENSPEC_METADATA
```

The archive locates the work and carries its scenario references into the receipt. An unchecked host task or absent proof leaves a gap. To submit actual verification, add project-workspace-relative `proof` and `signature` paths alongside `after` and pass `--verifier PUBLIC.pem` with an independently selected public key outside the project. Preserve the build and target in the signed packet.

If the scene heading changed, compare the selected archive and Origin before changing the mapping. If the host version differs, inspect the compatibility diagnostic. OpenSpec 2.2.0 is a comparison version. An operator who recognizes the archive format can explicitly select `--manual-evidence` to request manual import. Keep the project and source selected on replay. The returned record tells you whether intake appended, reused or deferred.
