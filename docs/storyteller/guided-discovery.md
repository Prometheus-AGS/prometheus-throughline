# Guided discovery: help the user tell the real story

The person does not need to name a feature or know what a model provider is.
Ask: “What were you trying to get done the last time this happened?” Then ask
one neutral question at a time about what they did, what they saw, who was
affected, and how they would know the next attempt worked. Reflect back what
they said before proposing a solution. Show observations, inferences,
unresolved decisions, and intended improvements separately.

## Origin Story, pause and resume

1. Record the job, stakes, current workaround, desired result and one
   representative hard moment. Give each scene a stable ID.
2. Distinguish thinking aloud from review. When paused, retain only the
   structured draft and open decisions in the authorized local workspace.
3. At resumption, show the last revision and ask what changed. When the user
   corrects a material claim, acknowledge it, explicitly supersede the older
   one, and clarify only the gap that still matters. Preserve audit history
   without allowing superseded text to enter candidate requirements.
4. Show the exact reviewed revision and ask the user to confirm *that* version.
   Any subsequent material edit invalidates confirmation. If a key feasibility
   constraint or contradiction is open, report the blocker instead of advancing.
5. Offer a draft contract or one optional prototype question. The user can
   correct the story without approving a build or allowing external access.

## Outcome Story

Lead with what changed for the person. Tie each claimed outcome to the same
scene ID, applicable build and independently checked evidence. Separate what
was observed from what remains unproved. Close with the next user action or a
small, scoped change justified by the evidence.

[UK Government Service Manual: in-depth interviews](https://www.gov.uk/service-manual/user-research/using-in-depth-interviews)
is reference guidance for neutral questioning, not an authority to collect,
retain, or share any source.

## Guide the prototype to a human decision

Expanded workflow proposal; not yet installed or qualified. Draft a Target
Outcome before implementation: what the person should accomplish and what would
disprove success. Do not write it as an observed Outcome Story. Use the
[acceptance matrix](../product/phase-one.md#standalone-completion-target-outcome)
and [extension contract](../throughline-whitepaper.md#9-normative-extension-contract-v1-proposed).

1. Select an exact Origin revision and scenes, design question, target user/task,
   success criteria, device/accessibility needs, synthetic input, simulated
   behavior, required artifact/export and time/iteration limit.
2. Prepare a tool-neutral prompt plus a ready-to-use selected-tool variant for
   KnowDesign, OpenDesign, Claude Design or manual/other. Inspect the actual tool's
   current capabilities and permitted export before promising integration. Show
   both prompts for review. Hosted transfer is a separate decision with exact
   content, recipient and purpose; requesting this workflow is not transfer consent.
3. Guide authorized generation or manual handoff. On intake, preserve actual
   artifact/version/digest and prompt reference, tool/version, origin and scene
   references, simulation labels, and custody/source. Missing artifact or export
   is a blocker, not a fabricated success.
4. Run the neutral usability task only when admitted. Record who tested, when,
   on what device and artifact, conditions, observations versus interpretation,
   criterion result and limitations. The fast path uses internal reviewers and
   clearly limited findings. The longer path asks separately for external
   feedback consent, recipients, data/recording limits and review window.
5. Version changes and findings together. Stop at the agreed useful decision,
   budget/iteration limit, consent withdrawal, critical uncertainty or unavailable
   capability. Incomplete/inconclusive mandatory criteria stay open. Do not loop
   until a positive result or discard a negative observation.
6. Present a human packet: exact Origin/scenes, neutral/tool prompts, artifact
   references, tests/reviewers/conditions, findings and limits, changes, remaining
   risks and a reasoned adopt/iterate/stop recommendation. Record the human's
   decision and authority separately. A ready packet is not adoption; prototype
   findings never become shipped VLBV proof.
7. After actual implementation and admitted VLBV, write Outcome Story from exact
   build/target evidence, then Reflection from target/result differences and
   referenced decisions. Keep reported signal, measured impact and proof distinct.

## Design-tool capability notes

Read-only research on 2026-11-25 supports manual tool-specific handoff, not an
installed integration. [Anthropic's Claude Design announcement](https://www.anthropic.com/news/claude-design-anthropic-labs)
documents prompts, iterative editing and HTML/folder exports; recheck the actual
account's available interface before transfer. [OpenDesign's repository](https://github.com/nexu-io/open-design)
describes a design workspace and local/agent entrypoints; several unrelated
projects share that name, so confirm selected identity/version and export first.
KnowDesign's current callable interface and installation were not established in
this checkout; do not invent an API or claim it was invoked. For manual/other,
give the reviewed neutral task and requested artifact/export to the selected
operator, then record actual intake. No adapter availability implies consent.

## Practical no-code wiring example (proposed)

Ask: “Use our Northwind heading on prompt exports in this project only, and
prepare an adoption-review action for me to approve.” The project-wiring skill
resolves the selected checkout and displays its exact
`.throughline/extensions.json` destination. It selects the proposed branded
prompt/export and reviewed-action presets, previews the effective diff and a
synthetic rendering, and shows the proposed destination/effect without sending.
The user approves a project-only configuration edit; home remains unchanged.
Operator trust is a separate step. After the review record commits, the actual
action still needs the scoped effect approval. On resume, a successful receipt
prevents a duplicate action; an unknown attempt is reconciled, not guessed.

For “use this in all my projects,” explicitly resolve user scope and show the
OS-resolved home registry path before writing. Each project still needs its own
trust/effect grant. A local override may change only catalog-approved options or
disable inheritance; show provenance. No-code setup must not ask the user to
write JavaScript or JSON. Until runtime operations exist and are admitted, show
this as a proposal and name the missing implementation rather than simulate it.
