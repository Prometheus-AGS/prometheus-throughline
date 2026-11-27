---
title: From a promise to an observation
sidebar_label: Theory
description: How Origin, Target, Outcome and Reflection shape a delivery decision.
---

An Origin Story starts with someone trying to finish a job. In the reading-queue example the important moment is a refresh: will the reader have to search for the title again? “Persist the selected item” gives a builder a mechanism. The reader’s story gives a reviewer something to look for.

## Origin and Target

Record the actor, trigger, current experience, recovery and promised observable change. Give each scene a stable ID. The owner reviews the exact Origin revision. While the work is still being planned, write the Target Outcome. For scene `RESUME` the expected result is that *Harbor Notes* stays active after refresh. Losing its selection would disprove the promise. Choose a verifier who can observe which item is active on both sides of the refresh.

Knowing both ends helps decide what belongs in the middle. A prototype of a static selected row can answer a question about visual clarity. The implementation also needs to preserve identity across refresh. The target calls for an observer who can distinguish those two results.

## Prototype and adoption

Prepare a tool-neutral prompt and a variant for the selected design tool. Obtain review of the actual prompt, keep fixtures synthetic and get transfer approval before sending anything outside the project. Record each artifact version and its review conditions. A human can adopt the direction, ask for another iteration, or stop. The decision packet retains unresolved findings.

## Outcome and Reflection

An Outcome Story uses the original scene IDs and records the observed build and target. A finished phase, archived specification or checked-off task can locate the work. A verified delivery claim also needs matching independent evidence. Missing proof leaves a named gap that a later observation can address.

Reflection asks whether the original value materialized, what changed and what to do next. “The reader recognized the selected title in the mock-up” is a user signal. “The selected ID survived one refresh” is a bounded behavior observation. A claim about time saved needs its own measurement. Carry unmeasured impact forward with an owner and a concrete follow-up.

[Try the synthetic reading queue](guides/standalone.mdx).
