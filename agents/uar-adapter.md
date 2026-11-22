# UAR adapter status

`throughline-storyteller.agent.md` is a portable UAR-AGENT-MD source draft. It references the prompt-only `storyteller` skill. This bundle does not register or enable either artifact, start UAR, select a provider, install anything, or grant tool access.

## Later authorized validation only

Outside this local phase and only under an adopted runtime validation boundary, on a known compatible UAR build, run `universal-agent-runtime compile /absolute/path/to/throughline-storyteller.agent.md` in an isolated configuration and working directory without production credentials. Omit `--out` for stdout. The compile subcommand checks the format and emits a descriptor with an ephemeral signature; it does not install the skill or activate an agent.

## Before an operator loads anything

1. Verify the exact enabled skill from the deployment's existing registry. If using UAR's collaboration catalog, obtain its real skill ID, version, digest, and private binding from the protected deployment catalog. The candidate intentionally supplies no invented digest or installed location. Portable Skill metadata is not a catalog registration: verify the loader’s actual namespaced ID and version. Do not add UAR-private frontmatter fields to the Mini-compatible skill. Keep the binding private. Refuse activation if the required skill is missing, stale, or disabled.
2. Apply and read back an effective run policy with **Tools, MCP servers and knowledge bases set to None, only the Storyteller skill selected, and memory disabled**. The source requests no tools and sets a wildcard deny for applicable delegated paths, but UAR's artifact conversion treats an empty allow list as the legacy default and the ordinary resource resolver does not interpret a literal wildcard deny universally. Neither the source text nor a successful compile proves that runtime tools are absent. Do not load if effective scope cannot be established.
3. Approve an appropriate model route for the input and avoid supplying real sensitive material to an unapproved provider. Confirm with fictional text that the intended skill is selected, no tools/connectors are exposed, and result is draft prose only. Registration, effective scope and an observed run are three separate claims.
