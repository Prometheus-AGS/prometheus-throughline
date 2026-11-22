## ADDED Requirements
### Requirement: Confirmed story handoff
Throughline SHALL admit only the explicitly user-reviewed revision into a
review-ready, non-adopted KBD candidate.

#### Scenario: The user corrects the scope after a pause
- **WHEN** a synthetic user corrects a conversation override scope and confirms the reviewed revision
- **THEN** the candidate references that exact revision and excludes the superseded assumption

#### Scenario: Material intent still conflicts or confirmation is stale
- **WHEN** a blocking gap remains or confirmation refers to different bytes
- **THEN** Throughline reports the issue and does not emit a review-ready candidate

### Requirement: Claims require applicable evidence
Throughline SHALL keep prototype, synthetic and delivered outcomes distinct.

#### Scenario: Proposed delivery has the wrong evidence
- **WHEN** a reviewer supplies a prototype-only, wrong-build or synthetic delivery receipt
- **THEN** the delivery claim remains unproved and the mismatch is identified
