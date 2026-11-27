# Publishing the KnowMe Throughline documentation

The Docusaurus package lives under `website/`. The delivery target is the public GitHub Pages project site at `https://prometheus-ags.github.io/prometheus-throughline/` with private repository source. The workflows described here are authored source. Qualification, Pages eligibility, first deployment and signed-out use require observed evidence. Windows remains unverified.

## Build and inspect the candidate

[B4 admission](../../openspec/changes/integrate-workflow-outcomes-and-pages/verification.md) must cover the frozen revisions, toolchain, candidate and hosted effects. Obtain the separate repository permissions for the necessary push, PR and merge. PRs against main build and inspect the site with read-only contents permission. Each protected-main push stores `knowme-pages-candidate` for seven days. Neither workflow event deploys. Keep the default branch and publication workflow protected. Review both workflow files and release scripts as part of main branch protection.

At the admitted boundary, review the PR build and select the successful **push** run for the protected main SHA. Run the following from the frozen Throughline checkout using an authenticated GitHub CLI and a fresh inspection directory. The artifact endpoint identifies the immutable source ID. Downloads here stay local.

```bash
repo='Prometheus-AGS/prometheus-throughline'
gh run list -R "$repo" --workflow knowme-pages-build.yml --branch main --event push \
  --json databaseId,headSha,status,conclusion,url
read -r -p 'Reviewed successful main build run ID: ' build_run
source_id=$(gh api "repos/$repo/actions/runs/$build_run/artifacts" \
  --jq 'if ([.artifacts[] | select(.name=="knowme-pages-candidate" and (.expired|not))] | length)==1 then .artifacts[] | select(.name=="knowme-pages-candidate" and (.expired|not)) | .id else error("missing or ambiguous artifact") end')
inspection=$(mktemp -d)
gh api "repos/$repo/actions/artifacts/$source_id/zip" > "$inspection/candidate.zip"
unzip -p "$inspection/candidate.zip" artifact.tar > "$inspection/artifact.tar"
node scripts/pages/payload.mjs inspect "$inspection/artifact.tar" > "$inspection/inventory.json"
cat "$inspection/inventory.json"
```

Check the marker's commit, run and attempt against the selected build. Review the inventory and actual content of **this tar** for intended examples, approved mark and typeface rights, private material and accidental links. Preserve its SHA-256, source artifact ID, main SHA, run URL and distributability decision with the admission. The static content filter rejects forbidden archive paths and known sensitive markers. Human review covers other confidential content and asset permissions. The synthetic KP-04 negative case uses a harmless file containing the literal `THROUGHLINE_RESTRICTED_CANARY` in a disposable copy of the packed archive. The build step checks the rejection reason and retains the original candidate bytes. Capture both the clean inspection and the named canary rejection at B4.

## Authorize this publication

Present the inspected SHA, run, source artifact ID, file inventory, exact tar digest, public audience, target URL and any needed Pages setting changes to the publication owner. Keep the source repository private. Settings changes require the owner's explicit authorization for the reviewed destination. Once authorized, select **GitHub Actions** in repository Pages settings, confirm public visibility, and restrict the `github-pages` deployment environment to protected main. Do not use an implicit enablement action. If the account cannot enable Pages for this private source, retain the candidate and record the eligibility blocker.

The promotion workflow uses a repository Actions **variable** named `KNOWME_PAGES_OWNER_PUBLIC_KEY` containing the owner's single-line OpenSSH Ed25519 **public** key. The verifier also checks its SHA-256 fingerprint against the trust anchor in `scripts/pages/approval.mjs`. Installing this variable or changing branch/environment rules requires separate repository-settings permission. Key rotation requires reviewed trust-anchor changes. Signing stays on the owner's machine. The SSH namespace is specific to publication.

Use the next promotion workflow run number to restrict this approval to one dispatch. On a new workflow the number is 1. If someone else consumes that number, or if the attempted deployment has an ambiguous result, inspect the original workflow and Pages deployment first. A subsequent attempt requires a new decision and signature. Re-running an existing Actions run fails the attempt check.

```bash
next=$(gh api "repos/$repo/actions/workflows/knowme-pages-publish.yml/runs?per_page=1" \
  --jq '(.workflow_runs[0].run_number // 0) + 1')
expires=$(node -p 'new Date(Date.now()+3600000).toISOString()')
node scripts/pages/approval.mjs prepare "$inspection/artifact.tar" "$source_id" "$next" "$expires" \
  > "$inspection/publication.json"
cat "$inspection/publication.json"
```

Only after reviewing those bytes and authorizing the first public effect, the owner signs locally. The key path below is the operator's signing preference. The workflow receives the grant and detached signature.

```bash
ssh-keygen -Y sign -f "$HOME/.ssh/id_ed25519" -n throughline-pages-publication-v1 \
  "$inspection/publication.json"
```

A maintainer authorized to dispatch the signed approval runs the following on protected main. It triggers a publication workflow. The signature covers the JSON bytes, so use lossless base64 transport.

```bash
approval=$(openssl base64 -A -in "$inspection/publication.json")
signature=$(openssl base64 -A -in "$inspection/publication.json.sig")
gh workflow run knowme-pages-publish.yml -R "$repo" --ref main \
  -f approval="$approval" -f signature="$signature"
```

## Publication controls for the B4 packet

Exercise the following controls with the frozen workflow and separately authorized fixtures. Capture the deploy-job guard or preflight result and independently confirm the absence of a Pages deployment. A live repository visibility change would expose private source. Use a controlled API fixture for that negative case.

- A retry of only the publish job after a prior successful verify job has an attempt number above one. The publish job itself must decline that attempt. A new dispatch requires its own grant.
- Change the protected-main SHA in the pre-deploy observation after a successful verify job. The final branch check must refuse the stale approval. Include private-source, default-branch and protection drift cases. Inspect the target and expiry again before releasing the public effect.
- Remove one required credit, logo, notice or synthetic example from a disposable candidate archive. Retain the diagnostic naming the missing member and preserve the original candidate.

## Trace the deployment

The read-only preflight checks the owner signature, expiry, dispatch number and attempt, successful source workflow, immutable artifact, public destination and protected source SHA. It downloads the artifact by ID, scans the actual tar and compares its digest and marker with the grant. It re-uploads the original tar for the same-run Pages action, downloads that copy by its new ID, and compares its bytes before releasing the deploy job. Only the deploy job has Pages write and OIDC permissions. No job rebuilds during promotion.

Record the deployment run URL, returned Pages URL, both transport IDs, tar digest and protected main SHA. In a fresh signed-out browser, open the returned URL, inspect `release.json`, directly reload a nested guide and follow the standalone, KBD, OpenSpec and Spec Kit paths. Capture keyboard, mobile, dark/light and brand observations in the B4 packet. A failed or withheld deployment leaves the live reader criteria open.

[Build workflow](../../.github/workflows/knowme-pages-build.yml) · [Publication workflow](../../.github/workflows/knowme-pages-publish.yml) · [GitHub's Pages custom workflow requirements](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [Pinned Pages deployment action](https://github.com/actions/deploy-pages/tree/d6db90164ac5ed86f2b6aed7e0febac5b3c0c03e)
