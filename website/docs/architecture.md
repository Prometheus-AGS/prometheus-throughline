---
title: Who owns each record
sidebar_label: Architecture
description: Component boundaries, local records, evidence and replay.
---

A Throughline project can work entirely on disk. Select one project, one story workspace and one source for an intake. If the checkout contains both a specification change and a feature plan, select which one describes the work.

| Component | Record it owns |
| --- | --- |
| Storyteller | Reviewed Origin, Target, prompt, prototype versions, human decision, Outcome and Reflection |
| Project Wiring | Scoped presentation settings and opt-in actions, with separate operator trust and effect grants |
| KBD | Adopted phase scope, canonical terminal disposition, closure identity and recorded limits |
| OpenSpec or Spec Kit | Selected archive scenarios or feature stories and task references |
| Independent observer | Signed observations for a particular run, decision, build, target and scene |

## How evidence moves

The host adapter reads the selected source and matches its references to the confirmed Origin and latest human decision. The local story ledger retains the immutable inputs under their digests. On an eligible intake, the returned receipt identifies the Outcome record and its status. The same host operation and evidence can reuse that record. If evidence arrives later, a linked successor retains the earlier gap.

A missing Target or decision defers intake. An incomplete observation can leave an Outcome open. A changed signature, mismatched build or unexpected verifier requires investigation at its source. Keep the original records so a reviewer can compare both attempts. A caller with local disk access can change local files, so retain the independent observation outside the story workspace.

## Choose what to install

The [standalone path](guides/standalone.mdx) needs the pack and Node. The [KBD](guides/kbd.md), [OpenSpec](guides/openspec.md) and [Spec Kit](guides/spec-kit.md) paths each add their own optional integration. Docusaurus serves this handbook as static pages. Reading the site establishes no service connection to the project.
