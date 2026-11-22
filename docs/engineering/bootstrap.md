# Bootstrap and skill sourcing

This project uses the installed Prometheus Context Bootstrap, managed OpenSpec
2.0.0, Agent Team Creator and KBD. Read the phase waypoint and requirements before
any product code runs.

Reproduce OpenSpec initialization from a fresh checkout by invoking the installed
KBD OpenSpec manager with `init --project "$PWD" --tools codex,claude,opencode,kimi,qwen,minimax-code,zed`
if there is no OpenSpec tree. If checking out the initialized repo, run the
pinned OpenSpec 2.0.0 `init . --tools codex,claude,opencode,kimi,qwen,minimax-code,zed --no-animation`
to provision missing harness assets. The installed CLI puts shared skills under
`.agents/skills`, Claude links under `.claude/skills`, and MiniMax in its home
skill directory. A setup receipt is not evidence of execution or skill invocation
inside a running session.

Project coding team and product Storyteller are separate: the former divides
implementation/review ownership; the latter elicits user stories and notifies
no one. Use local PMPO, OpenSpec, the installed KBD/VLBV scenario discovery and
verification skills, writing skills, and adversarial review. None is replaced
with a downloaded duplicate. External review: GDS guidance complements our
existing discovery skill; Microsoft's Playwright CLI skill is a conditional
future candidate only if the pilot lacks a supported evidence-capture route.
Phase 1 has no such gap, so no third-party executable skill is needed or included.
