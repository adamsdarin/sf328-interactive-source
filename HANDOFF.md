# HANDOFF — sf328-interactive-source

Last updated: 2026-12-12 by Claude

Local folder `C:\Users\darin\src\SF-328-FOCI` (name chosen by the owner); GitHub
`adamsdarin/sf328-interactive-source`, public, MIT. Read next: `SETUP.md` (build,
release, verification gates), then `01_TOOL/START_HERE.md` and `VERIFY.md`.

## Current State
SF328 Interactive prepares the SF 328, Certificate Pertaining to Foreign
Interests: one offline HTML file under a locked Content Security Policy that
cross-checks the answers and exports the official DCSA form.

- Release v1.0.0, published 2026-12-06 from the signed tag `v1.0.0` on 019e17d.
  `SF328_Interactive_v1.0.0.HTM` is 768,139 bytes (sha256 15e92f4f...); the demo
  build `SF328_Interactive_v1.0.0_DEMO.HTM` is 779,414 bytes (sha256 119d253f...).
  The release carries `SHA256SUMS.txt` and build provenance attestations.
- 77 cross-check rules (43 errors, 29 warnings, 5 notes). Tests: regression 186,
  PDF content 20, browser smoke 16 on the release build and 19 on the demo.
- `verify.yml` runs every check on every push. Pushing a `v*` tag runs
  `release.yml`: it repeats the checks, attaches the release files, attests their
  provenance and deploys the demo build to GitHub Pages (environment
  `github-pages`, tag policy `v*`). A release is not done until that run passes.
- Live demo, fictitious sample data:
  https://adamsdarin.github.io/sf328-interactive-source/. fsotools.ai links the
  demo, the download and the source from `/facility/sf328/` and `/projects/`
  (fsotools-website PR #162, live 2026-12-07).
- main is 019e17d, verify green. Changes go through a branch and a PR; the owner
  approves every merge and release.
- Registered in the workspace 2026-12-12 like DD-254: routing in the root
  `CLAUDE.md` and `AGENTS.md`, README, `WORKFLOWS.md` section 9, the registry, and
  this file under `workspace_health.py check`'s 100-line cap.

## Next
1. Nothing in flight. New work starts on a branch from main and follows SETUP.md.

## Open Questions
- Another session is scoping a separate FOCI preparation tool as a new repository
  (proposed `foci-prep-tool`). One option it offered was to build in this folder;
  this folder is now SF-328's registered clone, so that option would first need
  the owner to decide where SF-328 lives instead.

## Log
2026-12-12 Claude — Owner: "Yes, register it". Workspace registration as above.
This folder was rebuilt as a git clone from GitHub after the app moved the session
here without `.git`: main 019e17d tracking origin/main, tag v1.0.0, every file
identical to that commit, nothing on no remote.
2026-12-07 Claude — fsotools.ai links the demo, the download and the source
(fsotools-website PR #162, merged as ed88f23, production run passed).
2026-12-06 Claude — Owner: "make the SF-328 repo public and release v1.0.0".
Repository made public; v1.0.0 released from the signed tag; release run passed;
the Pages demo serves the demo build byte for byte.
2026-12-06 Claude — browser_smoke waits up to 60 s for Chrome's DevTools port and
fails fast, with Chrome's own output, if Chrome exits first (019e17d). CI installs
cryptography with pypdf (8eed8d9).
2026-12-06 Claude — SF328 Interactive v1.0.0 built (357ddca) on the DD-254 tool's
pipeline: offline HTML, export of the official form, cross-check rules, verify and
release workflows.
