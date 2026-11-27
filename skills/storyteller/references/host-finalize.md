# Finalize a selected OpenSpec change or Spec Kit feature

The standalone pack reads a single host from a single project. An eligible Origin needs a reviewed revision, recorded Target Outcome and human prototype decision. To use the local workflow without either host, follow the [lifecycle guide](lifecycle.md). The adapter targets OpenSpec 2.1.1 and Spec Kit 1.4.5. Installed behavior awaits whole-phase qualification.

## Prepare the selection

Use a JSON file inside the selected project. Paths for `after`, `proof` and `signature` are relative to the story workspace. `workspace` is relative to the project and may be `.`. Obtain `projectKey` by hashing the UTF-8 canonical absolute project path with SHA-256, without a trailing newline. For example, from the selected project:

```sh
node -e "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').realpathSync('.')).digest('hex'))"
```

This illustrative selection maps the exact Origin scene to a scenario in an archived change. Replace the placeholders with the actual identity, file names, dates and digests. Map each Origin scene. Use the exact capability directory, requirement heading and scenario heading joined with ` / `.

```json
{
  "version": 1,
  "source": "openspec",
  "projectKey": "<canonical project path digest>",
  "subject": "2026-01-15-conversation-routing",
  "workspace": "story",
  "origin": {"storyId": "OS-ROWAN-001", "revision": "draft-1", "digest": "<Origin byte digest>"},
  "decisionRecord": "<current decision record digest>",
  "after": "after.json",
  "scenes": {"SCENE-ROUTE-001": "routing / Conversation selection / Provider unavailable"}
}
```

After the actual OpenSpec archive, use the basename under `openspec/changes/archive/`. Supply the absolute path to the installed `@fission-ai/openspec` package.json associated with the CLI used for that operation. The adapter reads the selected archived delta specs and retains their digests, mapping and task gaps. It leaves the archive in place.

```text
node <installed-pack>/bin/throughline.mjs host-finalize PROJECT openspec SELECTION.json HOST-PACKAGE.json
```

A matching detached proof also needs `proof` and `signature` fields in the selection, together with the operator's independent `--verifier PUBLIC.pem` argument. Archive status, checked task boxes and a successful CLI exit only describe workflow progress. Inspect the returned Outcome status and gaps.

## Spec Kit and its after_implement extension

For a feature, set `source` to `speckit`, `subject` to the directory basename under `specs/` (for example `001-conversation-routing`) and map each scene to a user story such as `US1`. The same US number must appear in both the feature spec's user-story heading and a referenced task. The adapter reads spec.md, plan.md and tasks.md. Include `integration` and `template` identifying the actual generated implementation command in use. For Codex these are `codex` and `.agents/skills/speckit-implement/SKILL.md`. The adapter compares the active integration, installed CLI and template versions, recorded file digest and upstream post-hook instructions. Supply the absolute path to the installed `specify_cli-1.4.5.dist-info/METADATA` for that CLI.

```text
node <installed-pack>/bin/throughline.mjs host-finalize PROJECT speckit SELECTION.json HOST-METADATA
```

For opt-in automatic delivery, install the bundled extension from the selected project root, with permission to change that project's Spec Kit configuration.

```text
specify extension add --dev <installed-pack>/skills/storyteller/integrations/speckit
```

Inspect `.specify/extensions.yml`. Confirm its `hooks.after_implement` entry identifies extension `throughline`, command `speckit.throughline.finalize`, enabled, mandatory (`optional: false`) and unconditional. Set `hookConfigDigest` in the selection to the SHA-256 of the exact reviewed YAML bytes. Give the implementation session the trusted installed Throughline command, selected project and selection filename, installed host metadata, and verifier when used. The generated Spec Kit template interprets its own YAML and actually invokes the extension. The extension passes the active feature ID; the adapter parses the reviewed YAML bytes and requires exactly one unconditional, enabled, mandatory mapping to the Throughline command under after_implement. It also checks the enabled extension registry, configuration digest and feature identity. Duplicate, misrouted, malformed or disabled declarations cannot append. A missing or changed registration defers automatic intake. Use `specify extension disable throughline` to disable the extension.

For recovery, use the explicit finalize command above with the same selection. The manual command and after_implement callback converge on the same record for matching host source and evidence. Fresh proof can advance the initial open Outcome while preserving the prior record.

## Version changes and recovery

An unrecognized installed version or implementation template yields an explicit compatibility diagnostic and exit 3 before appending. An operator may inspect the files and rerun a recognized format with `--manual-evidence`. This mode always requires explicit invocation; it cannot run as the after_implement hook. OpenSpec 2.2.0 is a comparison target. On a rejected scene mapping, invalid signature or unsupported artifact shape, correct the selection or evidence and inspect the existing story before resuming.

[OpenSpec 2.1.1 archive](https://github.com/Fission-AI/OpenSpec/blob/v2.1.1/docs/cli.md) · [Spec Kit 1.4.5 implementation template](https://github.com/github/spec-kit/blob/v1.4.5/templates/commands/implement.md) · [Spec Kit extension setup](https://github.com/github/spec-kit/blob/v1.4.5/docs/extensions/cli.md)
