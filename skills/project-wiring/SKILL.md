---
name: throughline-project-wiring
description: Configure local Throughline prompt and export styling, project or user presets, review gates, and an opt-in local action without asking the user to write code or JSON.
compatibility: "Standalone Throughline. Local tools require Node.js 22.12 or newer."
metadata:
  version: "0.1.0"
---

# Throughline project wiring

Ask what should change, at which lifecycle point, for which project or user, and under which limits. For example, a researcher might want a concise prompt, or a reviewer might want one local reference file after prototype review. Use the bundled [catalog](schemas/catalog-v1.json) to identify a compatible preset. If the request exceeds the catalog, name the missing capability and propose an adapter for review. Executing custom JavaScript needs a reviewed isolation adapter.

1. Resolve project or user scope **before** scaffolding an action, hook, filter, registry entry or handler. Recommend project scope when intent is unclear. Ask explicitly before extending a declaration to all projects. Resolve the actual project root and give it to the CLI as an absolute path.
2. Run the bundled [local CLI](scripts/wiring.mjs) using Node and argument arrays. Use the [preset walkthroughs](references/presets.md) to translate the user’s words into arguments. The user reviews the proposed behavior and does not need to write JavaScript or JSON.
3. Present the plan’s exact destination, edited fields, inherited declarations, resulting effective entries, labeled presentation changes and proposed effects. After approval of that concrete plan, submit its review digest to the same scoped operation. If the configuration changed, review a fresh plan.
4. Validate the result and preview a named built-in on synthetic input. Preview produces an example rendering or local effect proposal. State separately what changed on disk and what the preview showed.
5. Explicit trust is an operator decision per project and effective digest. Show the specific handler, event and resulting capability before requesting that decision. The local export also needs approval for its exact project and destination directory. Approval of a scoped configuration edit alone cannot supply either decision.
6. Report actual paths, changed fields, remaining approvals and receipts. Local exports contain a reference to the reviewed workflow record and its hash. Any request to contact an external reviewer or update a remote backlog belongs to a separately authorized service integration.

Pure filters receive a bounded display projection. Validators can request revision or block. Core review, confirmation, evidence and adoption remain with their original authorities. If a post-commit effect fails, record the result against the committed event and reconcile uncertain dispatch from the observed destination. Preserve all receipts. The host and its operator control the local account, installed package, configuration directory and grant store. Apply separate OS isolation when those resources are shared with untrusted writers.
