# Bootstrap and skill sourcing

Read the canonical KBD status, active method context, project routing and
selected team manifest before acting. This project uses Prometheus Context
Bootstrap, managed OpenSpec 2.0.0, Agent Team Creator and KBD. A setup receipt
does not prove execution, harness discovery or role invocation.

## Check out on Windows, macOS or Linux

The project checks out as ordinary files and directories without requiring Git
symlink support. Use a native terminal and supported Node version (Mini’s
manifest currently requires Node 22.12 or newer); do not use Git Bash or WSL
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
This project does not publish Mini: separately approved Mini inclusion would
use that pack's canonical source and generated distribution, not these copies.

Use local PMPO, OpenSpec, installed KBD/VLBV discovery and verification skills,
writing skills and adversarial review. The project coding team and Storyteller
are separate: the former divides delivery ownership; the latter elicits user
stories and contacts no one.
