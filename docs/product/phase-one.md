# Phase 1: from a rough wish to a reviewable story

**Value.** A person frustrated by model settings can show us what needs to
change without knowing the UAR internals. A reviewer sees exactly the behavior
they meant and can reject evidence that does not prove it.

**Setting.** Synthetic UAR model selection, on this workstation only. A person
sets a default for new conversations and uses an override for one existing
conversation; they can see where the effective choice came from. This work
specifies their journey; it does not repair or deploy UAR settings.

**Candidate exit scenarios (not adopted, not run on this checkout):**

| Scene | Given / when | Observable result |
| --- | --- | --- |
| TL-1 Correct before handoff | A person starts with a rough story, pauses, then says the override must change only the current conversation; they confirm the corrected revision | The agent reflects the correction, and the candidate links only the confirmed version and corrected scope. Older guesses are never adopted as requirements. |
| TL-2 Hold a material gap | Effective selection scope or a feasibility decision is unresolved, or confirmation refers to the prior story bytes | Readiness is blocked, the missing decision is named, and no candidate is labeled review-ready. |
| TL-3 Reject false proof | A reviewer supplies a prototype-only, mismatched build, or synthetic “deployment” receipt | The affected claim cannot close. A correctly scoped synthetic trace can prove artifact logic only. |

One representative walkthrough with these consequential alternatives is enough
for this slice. The author can correct the Before; a reviewer can trace a
non-adopted candidate back to the confirmed revision. UAR compilation, effective
policy and turn execution are separate checks if adopted. Only the actual
UAR task on the exact build can establish live settings behavior.

Later: a Human-reviewed PatientGPT prior-auth pilot. Technical acceptance is
separate from active minutes, handoff rate, willingness to pay, and billed revenue.
