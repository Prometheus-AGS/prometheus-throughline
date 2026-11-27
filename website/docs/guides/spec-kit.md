---
title: Finalize a Spec Kit feature
sidebar_label: Spec Kit
description: Select a feature explicitly or register an after_implement handoff for a matching template.
---

Use the candidate adapter with Spec Kit **1.4.5** and a matching generated implementation template. Check both: updating the CLI can leave an older template in a project. A project can use explicit intake without enabling an extension.

## Select the feature and story

Use the [reading-queue Origin, sample After and human decision](standalone.mdx). Select `specs/001-keep-selection/` with its `spec.md`, `plan.md` and `tasks.md`. The example spec has the heading `### User Story 1 - Resume after refresh`. A corresponding task reads `- [x] T001 [US1] Preserve the active article ID`. That row reports implementation progress. The sample After still contains no independent observation.

Save `feature-selection.json` in the project root. Use the actual generated template location for your selected integration. Replace the digest placeholders using the [project-key command](openspec.md#select-the-archive), confirmed Origin and human decision record.

```json
{
  "version": 1, "source": "speckit", "projectKey": "PROJECT_KEY",
  "subject": "001-keep-selection", "workspace": "story",
  "origin": {"storyId":"READING-QUEUE","revision":"draft-1","digest":"ORIGIN_DIGEST"},
  "decisionRecord": "DECISION_DIGEST", "after": "after.json",
  "scenes": {"RESUME":"US1"},
  "integration": "codex", "template": ".agents/skills/speckit-implement/SKILL.md"
}
```

## Explicit finalize

Substitute the absolute path to the installed `specify_cli-1.4.5.dist-info/METADATA` for `SPECIFY_METADATA`. The adapter checks the generated template against the integration manifest.

```text
node .agents/bin/throughline.mjs host-finalize . speckit feature-selection.json SPECIFY_METADATA
```

A checked task plus the unsigned reading-queue packet leaves the Outcome open. For real observations, supply the matching After, proof and detached signature in the selection, plus `--verifier PUBLIC.pem` from an independent source outside the checkout.

## Optional implementation handoff

To enable hook delivery for this project, review the locally installed extension and give permission for the project configuration change. From the project root, use the actual pack directory in the command.

```text
specify extension add --dev PACK/skills/storyteller/integrations/speckit
```

Review the `hooks.after_implement` entry in `.specify/extensions.yml`. It must select extension `throughline` and command `speckit.throughline.finalize`, be enabled and unconditional, and set `optional: false`. Set the selection’s `hookConfigDigest` to SHA-256 of those exact bytes. Supply the approved selection, metadata path and current feature ID to the implementation session. The hook uses the same finalize operation with `--after-implement 001-keep-selection`. A matching hook and manual delivery converge on the same receipt.

If a template or registry changes, automatic intake defers. Inspect the version and actual generated command, then restore compatible setup or explicitly choose `--manual-evidence` for a recognized format. Disable future hook delivery with `specify extension disable throughline`. If no hook was delivered, use explicit finalize. Keep the original feature, story revision and history on replay.
