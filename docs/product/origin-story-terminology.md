# Origin Story terminology and compatibility

Throughline is a standalone skill pack, outside Full and Mini. Its opening
artifact is called **Origin Story**; **Before** remains a recognized legacy
name. **Outcome Story** replaces the legacy name **After** and refers to the
same reviewed story and its applicable evidence.

The Origin Story establishes the job, stakes and intended result. Defining
what the Outcome Story would need to demonstrate helps plan the work in the
middle. Intended outcomes guide the plan; observed outcomes require evidence.

## Presentation requirements

Use Origin Story and Outcome Story in human-facing narrative, templates, docs
and Storyteller instructions. Explain the legacy name when it helps someone
find an existing packet. Ordinary “before” and “after” remain ordinary language.

## Compatibility requirements

Keep `check-before`, `BEFORE` command arguments, `before.json`, `before.md`,
`before.schema.json`, `after` identifiers and paths, schema identifiers, JSON keys including `beforeSha256`
and `beforeRevision`, error identifiers and output shapes unchanged. Existing
packets and confirmations are not migrated or regenerated for a display name.
An edited packet still requires review and fresh confirmation of its exact bytes.

Preserve signed history, adopted contracts, scenario bindings and their digests.
Older references to Before or Full describe historical artifacts; they do not
authorize current Full or Mini integration. This document changes terminology
and packaging intent only; it is not a KBD amendment or runtime admission.

## Review and limits

Text review should establish that preferred prose naming is consistent and
machine-facing spellings are retained. Behavioral acceptance remains
NOT_EXERCISED until the canonical phase admits its exact B4 packet; B5 needs
owner-authorized repair. Renaming prose cannot prove host discovery, deployed
behavior, user confirmation, delivery or measured value.

## Current planned increment

The next skill work is now part of the [standalone completion proposal](phase-one.md#standalone-completion-target-outcome): Target Outcome before implementation, full prototype/human-adoption workflow, exact-evidence Outcome and provenance-linked Reflection, with governed extension scopes and no-code project wiring. It is proposed, not admitted or verified. The whitepaper's extension contract is normative; this document only defines terminology and compatibility.
