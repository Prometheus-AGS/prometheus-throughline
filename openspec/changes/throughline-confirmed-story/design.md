## Context
The imported CLI operates on supplied files. It binds Before bytes when it
creates a candidate, but lacks an explicit human confirmation step. The
portable UAR definition is a draft without a verified catalog binding.

## Goals / Non-Goals
Make a reviewed story inspectable and correctable, with a concise reason when
handoff is blocked. No live agent calls, publishing, or automatic KBD action.

## Decisions
1. Separate user observations and confirmable requirements from proposed interpretations.
2. Preserve stable scene IDs; a correction supersedes a material detail rather
   than adding two competing requirements. Any change to the reviewed bytes
   invalidates confirmation.
3. A trusted host presents the exact revision and records an explicit user
   confirmation that is bound to it. The agent cannot mint this authorization.
   In the first slice use local synthetic fixtures only.
4. Continue emitting a non-adopted candidate; evidence eligibility remains a
   separate decision. No external receipt validation is claimed.

## Risks / Trade-offs
Overlong interviews defeat the goal: ask only questions that can change
the outcome, feasibility or evidence. Empty tool lists are not an enforcement
boundary in UAR. Keep product runtime disabled until separately verified.
