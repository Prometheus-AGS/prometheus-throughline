# KnowMe Pages publication · 2026-11-27

The Full-first phase closed with first publication deferred. The owner subsequently signed a grant for run 4. Readers can now open the KnowMe documentation from the repository’s configured homepage URL and follow a deep link while signed out. The source repository is private. [Live site](https://prometheus-ags.github.io/prometheus-throughline/) · [Publication run 4](https://github.com/Prometheus-AGS/prometheus-throughline/actions/runs/46077460964)

Run 3 passed artifact verification, then failed at Pages deployment. The packaging repair aligned archive paths and directory entries with the Pages packager and changed upload compression. Run 4 verified both artifact transports and published the exact signed payload from artifact 15235042200. GitHub’s earlier error did not isolate which packaging difference mattered. For future publications, retain the exact-byte comparison and check the public reader URLs after deployment. [Packaging repair](https://github.com/Prometheus-AGS/prometheus-throughline/pull/5) · [Signed grant](publication.json) · [Detached signature](publication.json.sig)

A fresh signed-out browser received HTTP 200 for the homepage, release marker and nested KBD guide. All three response bodies matched the signed archive inventory. The marker identified commit adad8615827e82fae5f4a8c35ee70e304a1b0c2c and the guide rendered “Receive a KBD phase close”. These observations establish availability and content identity. Reader adoption and comprehension remain unmeasured. [Signed-out observations](signed-out-run-4.json) · [Inventory](inventory.json) · [Repository visibility and homepage](repository.json) · [Run receipt](run-4.json)

This completes the separately authorized first publication. The original Full-first disposition remains CLOSED. Mini pairing remains follow-on work, OpenSpec and Spec Kit are parked, Windows is unverified and services are deferred. [Canonical phase closure](../full-first-closeout/canonical-closure.json)

[Failed run 3](https://github.com/Prometheus-AGS/prometheus-throughline/actions/runs/46076764905) · [Run 4 verification and deployment steps](run-4-steps.json)
