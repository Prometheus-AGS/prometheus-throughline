# Standalone Throughline local pack

Use the reviewed `scripts/local-pack.mjs` and adjacent `scripts/pack-files.mjs` with Node 22.12 or later. The pack contains Storyteller, project wiring, installed schemas, CLI entrypoints and their local documentation. All operations use local files. Only building from the source checkout requires Git. The authoring baseline is Node 24. Windows PowerShell qualification is deferred.

## Freeze and inspect

Select a full, reviewed Git commit containing the complete local increment. The build reads ordinary Git blobs at that revision. It stops if a required payload file or linked local reference is missing. Uncommitted edits are omitted. The explicit inventory is versioned with the tools. Use an output filename that does not already exist.

```text
node scripts/local-pack.mjs build CHECKOUT FULL_COMMIT PACK.json
node scripts/local-pack.mjs inspect PACK.json EXPECTED_SHA256
```

Substitute the actual paths, revision and digest for the capitalized arguments. Quote each path that contains spaces. The build prints the frozen commit and SHA-256 of the exact artifact. Preserve those values in the independent freeze record. Inspection requires that digest, verifies every entry and returns its path and hash. Transfer the reviewed tool pair with the artifact when unpacking outside the source tree.

## Project installation and receipts

Choose a disposable project outside the checkout and resolve its actual directory path. The project directory must exist. Choose `codex` for its `.agents` layout or `claude` for `.claude`. The full chosen layout is the installation target and must be absent. An occupied target is refused, including an existing empty target or an installation from an earlier run. Use an unused disposable project for qualification. Existing installations are never upgraded in place by this tool.

```text
node scripts/local-pack.mjs discover PROJECT codex
node scripts/local-pack.mjs install PACK.json EXPECTED_SHA256 PROJECT codex
node scripts/local-pack.mjs discover PROJECT codex EXPECTED_SHA256
```

Installation verifies the entire artifact before preparing its contents and reserves the target directory exclusively. Both skills become visible together after the CLI, documents and installation receipt have been placed. A failed installation removes its own staged material on ordinary errors. An abrupt process termination can leave an occupied disposable target; inspect it and preserve evidence of the interruption before any separately authorized cleanup.

Discovery reports the resolved project-local skill paths, installed schema paths, CLI path, candidate revision and artifact digest. For a recognized installation it rejects unexpected files and reconstructs the frozen artifact from the installed bytes. Pass the independently frozen digest to compare the observed result to the accepted candidate. For example, the Codex layout places the main CLI under `PROJECT/.agents/bin/throughline.mjs` and Storyteller's schemas under `PROJECT/.agents/skills/storyteller/schemas/`.

## Installed qualification

Under the applicable installation and B4 admission, capture the fresh harness version, isolation settings and actual discovery result before installation. A `projectLayout` value of `absent` describes only this project's directory. The harness can discover global skills or content in an ancestor. If either skill is already available, stop and use an isolated harness environment that preserves existing user files.

Invoke both installed skills in the admitted project, record the resolved skill entrypoints, and exercise the structured workflow with the installed schemas and helpers. Retain the receipts from the correct build and the original negative outcomes. A successful file copy and a matching artifact digest establish the identity of the files. Only the observed harness journey establishes actual installed use.
