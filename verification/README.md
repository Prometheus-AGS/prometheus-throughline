# Attended local installed verification

This opening section describes the original attended packet. The completed Full-first run is documented below. Each execution requires exact boundary admission.
The positive command owns one live process and pauses on original human/harness
inputs. The negative command reads the same retained observations without product
execution or writes. No service, remote model call, installer outside the admitted
root, Windows qualification or actual routing claim is included.

## Freeze and admission

1. Finish/review the full source, these verifier files and pack inventory together.
   Commit the reviewed candidate. Record effective contract digest and preserve
   scope lineage 96bcd92f; the active contract may change at completion disposition.
2. Independently derive the expected canonical package SHA-256 from the curated
   Git blob inventory. Do not run pack build for that preparation. Actual build,
   inspect and install run inside positive at B4 and must match that frozen hash.
3. Pin the admitted observer identity and disposable Ed25519 public PEM outside
   project A/B before observing anything. Keep its private key outside projects.
   The verifier never generates keys, signs proof or impersonates an operator.
4. Review exact disposable paths, fixture edits/fault injections and remaining
   capacity in the separately adopted tranche. Include fixture setup authority
   for scoped apply/trust/revoke if wanted; these then execute with original CLI
   captures instead of prompting for every synthetic setup operation. Human
   confirmation, prompt review, prototype findings, adoption and destination grants
   still require actual records. Observer signatures attest captures, not new
   release authority and not operator SSH approval.
5. Supply frozen JSON via THROUGHLINE_B4_CONFIG. Invoke the exact signed packet:
   `node verification/local-pack.mjs positive`, then its read-only negative mode.
   Do not restart positive at every attended pause. It prints an action-sheet path
   and waits in the same process. Waiting time is separated from active runtime.

## Frozen configuration fields

All paths are absolute. root is a pre-created ordinary evidence directory outside
source, with spaces in its path. projectA, projectB, isolatedHome and temp are
distinct, nonexistent children reserved for this journey. package is a nonexistent
artifact path under root, created by the admitted build. The supported harness
must actually isolate source/global discovery, not merely change working folder.

| Field | Required value |
| --- | --- |
| version | 1 |
| boundary | B4 |
| scopeLineageDigest | 96bcd92f788ff36c1818d83db021a4c70878a1725a27d33d16428c14ccce36ed |
| contractDigest | Effective contract bound by current admission, 64 hex |
| budgetDecisionDigest | 93c792a8873780897e0edf53457de536ef1fe994a52d1971197f1e5fd76283e4 |
| runId, admissionRef, installationAdmissionRef | Actual canonical references |
| source, candidate | Selected checkout and frozen 40-character Git commit |
| artifactSha256 | Independently frozen expected package SHA-256 |
| root, projectA, projectB, isolatedHome, temp, package | Exact reviewed disposable paths |
| harness | codex or claude; actual harness version captured separately |
| observer, observerPublicKey, observerPublicKeySha256 | Independently pinned observer and PEM |
| remainingCalls, remainingMinutes | Actual remaining capacity, at most 300 / 240 |
| internalCommandLimit | Independently reviewed finite subprocess cap, at most 250; not agent-tool-call accounting |
| attendedWaitMinutes | Explicit bounded wait per attended action, at most 240 |
| fixtureSetupAuthorization | Optional actual authority for predefined disposable apply/trust/revoke and limit fixtures; never human adoption |

Environment isolation for child Node processes passes only PATH, isolated HOME/
USERPROFILE and disposable temporary paths; no inherited credentials. This does
not itself establish harness isolation. The real harness's supported controls
and absent-before/installed-after captures remain mandatory.

The controller accounts actual external agent tool calls across workers against
remainingCalls. Child Node/Git processes are recorded command receipts, not extra
agent tool calls. The separate internalCommandLimit bounds this packet without
charging the external budget twice. Active milliseconds exclude attended waits.

## Attended records

Each action creates actions/ID.request.json containing exact candidate, package,
run, project and dynamic artifact bindings. Read it, perform only the admitted
action, retain original capture files under root and supply ID.response.json plus
a detached raw Ed25519 signature ID.response.json.sig from the pinned observer.
Do not create a response merely because the desired outcome appears plausible.

Response fields: version:1, runId, observer, observedAt (actual UTC time),
challengeSha256 (hash exact request bytes), actual:true, subject (exact request
description), captures:[{path,sha256}], data (actual observation).

Data depends on the action sheet:

- Harness before: harness, version, session, isolation description, skillsAbsent.
  Harness after: same harness/version/isolation, new session, invokedStoryteller
  and invokedProjectWiring. Captures must expose actual picker/discovery and use;
  project-only `discover` output is insufficient.
- Operator command: actual argv and exitStatus, with original terminal capture.
- Prompt review: human and at. Prototype review: human, at, device, conditions,
  task, and findings [{scenarioId,result,observation,limit}]. Never use a fictional
  actor as an approving person.
- Decision: human, at, decision (adopt/iterate/stop), reason. An iterate/stop
  decision is retained honestly; it cannot satisfy verified final adoption.
- Boundary proof: paths after/proof/signature under root, with original independent
  observations. Match installed proof schema and actual local candidate/build,
  target, Origin, Target, decision, run and admission. sourceRef points to actual
  retained evidence bytes. This is not proof of fictional routing.
- Reflection: conclusions and followUps matching the installed request schema.
- Final value review: actual verdict and scenario list after inspecting all
  retained evidence. Signing a fixture does not establish actual use.

The runner cannot independently authenticate a human identity from arbitrary
text; trust rests on the operator-selected independent observer plus retained
original captures and actual host approval. It separately checks product outputs,
file hashes, recorded commands and scope. Missing records block, not pass.

## Replay, fault controls and stopping

observe-hooks.mjs imports only installed code at B4, verifies the original ledger
chain and selects an actual committed review. It never invents a committed event.
It exercises post-commit dispatch/replay and deliberate loss/conflict of the
actual local receipt/destination while preserving originals. These are explicitly
injected controls, not fabricated real-world crashes. Conflict observation is at
the exposed content-derived filename boundary, not an invented arbitrary-key API.

All expected negative operations occur inside the same positive journey. A failed
mandatory assertion records FAIL and prohibits automatic retry. An uncertain
interrupted command requires explicit reconciliation/continuation authority;
already completed steps are never repeated. A live attended pause remains the
same run. Original captures and journal must be preserved outside project state.
Windows, publication, service integration and deployment remain NOT_EXERCISED.


## Standalone and Prometheus Full qualification

The Full-first packet passed WI-01, WI-03, WI-04 and WI-05 on macOS with Throughline `ab9fe746ea39` and host `000ffebe1470`. See the [phase Outcome, Reflection and retained receipts](../.kbd-orchestrator/phases/throughline-workflow-integration-docs/full-first-closeout/outcome-and-reflection.md). Windows remains unverified. Throughline is installed separately. The runner installs the pinned Full 1.19.0 Codex payload into disposable fixture homes and invokes the selected host binary and the installed evaluator. This qualification covers CLI close behavior and delivery through the project consumer. Harness UI discovery and global installation are outside its claim.

| Criterion | What the observer can check |
| --- | --- |
| WI-01 | Independent installations, the standalone story through open Outcome and Reflection, and a bare host close. |
| WI-03 | Direct and evaluator closes automatically write the one matching verified Outcome. Its Origin revision, decision, build, target, closure key and observation identify the same journey. |
| WI-04 | Loss of acknowledgment after append, concurrent replay, missed notification and late proof preserve one logical Outcome and its evidence history. |
| WI-05 | Missing prerequisites, incomplete evidence, wrong build or signature, and withdrawn scope receive the appropriate open, rejected or deferred disposition. |

The owner signs the exact admission in namespace `throughline-full-first-admission-v1`. The Northwind custodian runs `verification/full-witness.mjs` with the absolute packet path from a separate authorized SSH-agent session. The witness observes the synthetic local reading queue and signs readiness and its final report for that packet. The runner has no access to the observer agent.

The Full-first admission has been consumed. Use the frozen runner’s `readback --admission <absolute-packet-path>` command to inspect the retained evidence. Another qualification run requires fresh admission. First publication requires separate approval.
