# Bootstrap and skill sourcing

Read the canonical KBD status, active method context, project routing and
selected team manifest before acting. This project uses Prometheus Context
Bootstrap, managed OpenSpec 2.0.0, Agent Team Creator and KBD. A setup receipt
does not prove execution, harness discovery or role invocation.

## Check out on Windows, macOS or Linux

The project checks out as ordinary files and directories without requiring Git
symlink support. Use a native terminal and supported Node version (the Storyteller skill
declares Node 22.12 or newer); do not use Git Bash or WSL
to set up the project. The
project ships no Bash hooks. Native permission settings still apply; signed
KBD stage admission and the adopted VLBV contract govern execution. After
resuming or compacting a session, recover the same phase and team authority
manually rather than relying on a session hook. Do not bypass a missing gate.

`AGENTS.md` is the instruction source; real `CLAUDE.md` imports it with
`@AGENTS.md`. Claude and Codex native role definitions and managed team routing
are unchanged. Source presence alone does not prove a particular harness loaded
them; take the documented sequential role path where native delegation is absent.

## Restore OpenSpec workflows

Keep OpenSpec 2.0.0 pinned and keep all seven target IDs. When an admitted setup
actually needs provisioning, use the installed KBD OpenSpec manager from the
project root if there is no OpenSpec tree:

```text
init --project . --tools codex,claude,opencode,kimi,qwen,minimax-code,zed
```

For the initialized repository, the corresponding pinned OpenSpec CLI is:

```text
openspec init . --tools codex,claude,opencode,kimi,qwen,minimax-code,zed --no-animation
```

OpenSpec owns the shared generated `.agents/skills/openspec-*` files and its
target marker. The tracked Claude mirrors are exact ordinary `SKILL.md` copies
of the shared files, the fallback form OpenSpec recognizes. Never hand-edit
these mirrors or add MiniMax to the project marker: OpenSpec handles MiniMax in
its user-level skill directory. Provisioning missing harness assets or updating
OpenSpec may create links on a link-capable machine. At an approved generator
update, reconcile the six Claude mirrors to the exact new shared bytes before
committing; don't commit links or silently edit generation ownership. Do not
run a provisioning command merely to begin a production phase.

## Materialize the project Storyteller skill

The project source is `skills/storyteller/`. When project-local copies are
wanted and execution is admitted, run:

```text
node scripts/sync-project-skill.mjs
node scripts/sync-project-skill.mjs --check
```

The command creates regular ignored copies in `.agents/skills/storyteller/`
and `.claude/skills/storyteller/`, including the references. It refuses a link
at these destinations or an unowned/locally modified copy. If upgrading a
previous checkout, retain local changes and reconcile those paths explicitly;
do not replace or remove an unowned folder. Nothing is installed at checkout
or in a harness home. Check mode reports missing, stale or conflicting copies.
Throughline is a standalone skill pack, outside Full and Mini. These project
copies do not integrate it into either pack or establish installation evidence.

Use local PMPO, OpenSpec, installed KBD/VLBV discovery and verification skills,
writing skills and adversarial review. The project coding team and Storyteller
are separate: the former divides delivery ownership; the latter elicits user
stories and contacts no one.

## Standalone completion qualification (proposed)

The new project-wiring skill and lifecycle references must be included in the
standalone bundle before installation is complete. The existing sync script
materializes Storyteller only; do not claim it installs the expanded pack or
registers a harness. No script was run for this documentation increment.
Resolve the vetted release route rather than inventing a replacement publisher.
See the [implementation plan](../implementation-plan.md) and
[normative extension contract](../throughline-whitepaper.md#9-normative-extension-contract-v1-proposed).

All future pack operations and verification are JavaScript/Node. Preserve the
Node 22.12 minimum and Node 24 baseline. Qualify the complete installed journey
on Unix now. The owner deferred Windows PowerShell validation to a Windows
machine; record NOT_EXERCISED without blocking this release on Windows. Preserve
Windows path portability and resolve project/user scope before every
configuration scaffold. User scope uses cross-platform home resolution, not a
literal home path. This does not authorize edits to either harness home.

Provider setup is optional and proposed. Use the separate user-owned config.json
only with explicit user scope; default provider none needs no service. Throughline
must not build or launch a control plane. Follow the [provider-client contract](../throughline-whitepaper.md#10-normative-control-plane-client-contract-v1-proposed)
for approved HTTPS binding and conformance prerequisites. Phase 2 Rust client
examples are deferred and introduce no Phase 1 runtime or installation dependency.

## Avoid source-discovery acceptance

Read-only Git tree inspection of bootstrap commit fa311361 confirms both
.agents/skills/storyteller and .claude/skills/storyteller are mode-120000 links
to ../../skills/storyteller. Such source exposure is not an installation receipt. Use the existing [installed-journey acceptance definition](../product/phase-one.md#installed-journey-evidence-refinement-proposed)
in a fresh harness and a disposable project outside this checkout. Observe
absence first, then install only after admission and record resolved paths,
frozen revision, artifact digest and harness version. Use installed schemas
and structured output; neither source-linked discovery nor prose fallback counts.
An isolated harness must not inherit the skill silently from a global root.
Select supported isolation controls before execution; do not invent flags or
remove the user's real installations. Windows remains unverified and Mini is
outside this standalone acceptance.
