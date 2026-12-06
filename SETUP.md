# Maintainer release procedure

The repository is `adamsdarin/sf328-interactive-source`. It holds the source,
the committed builds and the documentation. The live demonstration is served
from this same repository by GitHub Pages: the release workflow deploys the
demo build as `index.html`.

## One-time setup

- **Settings → Pages → Build and deployment → Source: GitHub Actions.**
  Without it the Pages job in `release.yml` fails.
- **Settings → Environments → github-pages → Deployment branches and tags:
  add a tag rule `v*`.** The environment allows only the default branch to
  deploy unless told otherwise, and the release workflow runs on a tag. The
  environment appears once Pages is set to GitHub Actions.
- **Enable private vulnerability reporting** in the repository's security
  settings. [SECURITY.md](SECURITY.md) tells reporters to use it.
- The repository must be public for build-provenance attestations and Pages
  on a personal plan.

## Prepare and verify

1. **Version.** Set `RELEASE_VERSION` in `01_TOOL/src/sf328_app.html` and add
   a `## vX.Y.Z` entry to `01_TOOL/CHANGELOG.md`; `make_build_facts.py`
   refuses a build without one. Keep the previous `SF328_Interactive_v*.HTM`
   and its `_DEMO.HTM` in `01_TOOL/`: they are the earlier releases.
2. **Release documents.** Write `02_DOCS/RELEASE_ASSESSMENT_vX.Y.Z.md` and
   `02_DOCS/product_planning/IMPLEMENTATION_vX.Y.Z.md`; the release workflow
   attaches the pair named for the tag and fails if either is missing. The
   security fact sheet, the ISSM brief and the user manual each name the
   release (`SF328 Interactive vX.Y.Z`) and carry a date. Move both;
   `check_documentation.py` checks the name, not the date.
3. **Tools.** Node 24 and `npm ci --ignore-scripts` (jsdom and
   fake-indexeddb, for the tests only). Python 3.9 or later with
   `pypdf==6.0.0` and `cryptography==50.0.0` (pypdf decrypts the form's AES
   only through it). The shipped file has no dependencies.
4. **Build.** From `01_TOOL/`, run `python build_release.py`. It writes
   `SF328_Interactive_v<RELEASE_VERSION>.HTM` and fails if pdf-lib or the form
   do not match the hashes pinned in it. Changing either is a reviewed edit to
   that file, never a side effect.
5. **Test.** From `01_TOOL/`:

   ```text
   node sf328_regression.js > TEST_RESULT.txt
   python pdf_content_regression.py
   python make_build_facts.py
   ```

   Require exit zero from each. `TEST_RESULT.txt` records the tested file's
   SHA-256; `make_build_facts.py` refuses to write `BUILD_FACTS.md` unless that
   hash is this build's and the run ended `FAIL 0`. An asynchronous test that
   runs past its time limit is recorded as a failure and the run continues, so
   a loaded machine shows up as named `THROW … exceeded` lines. Rerun on a
   quiet machine before looking for a bug.
6. **Derived files.** From the repository root:

   ```text
   python make_demo.py
   python 02_DOCS/make_rule_catalog.py
   python 02_DOCS/make_sbom.py
   ```

   The demo is the release byte for byte plus `01_TOOL/demo_seed.html`. Never
   copy an earlier application into it. The rule catalog and the SBOM are
   generated from the build; never edit them by hand.
7. **Check.** From the repository root, require exit zero from each:

   ```text
   python .github/scripts/check_scripts.py
   python 01_TOOL/build_release.py --check
   python 01_TOOL/official_form/prepare_official_form.py "01_TOOL/official_form/sf-328 (Aug 2026).pdf" base.pdf
   cmp base.pdf 01_TOOL/official_form/sf328_base_unlocked.pdf
   python .github/scripts/check_release_tools.py
   python .github/scripts/check_documentation.py
   python .github/scripts/check_manifest.py
   python 01_TOOL/rebuild_kit/verify_pdflib.py
   node 01_TOOL/browser_smoke.js 01_TOOL/SF328_Interactive_vX.Y.Z.HTM
   node 01_TOOL/browser_smoke.js 01_TOOL/SF328_Interactive_vX.Y.Z_DEMO.HTM
   ```

   `browser_smoke.js` looks for Chrome or Edge in their standard install
   locations; set `SF328_BROWSER_PATH` if yours is elsewhere. Open
   `01_TOOL/.test_out/sf328_full.pdf` in Adobe Acrobat Reader if anything that
   reaches the form changed: the tests prove the data is in the form, not how
   Acrobat lays it out.

## Publish

Commit and push. Require the public `verify` workflow to pass on that exact
commit. Then tag it and push the tag:

```text
git tag vX.Y.Z
git push origin vX.Y.Z
```

The `release` workflow repeats every check and stops if the tag does not match
`RELEASE_VERSION`. It then attaches the build, the demo, `BUILD_FACTS.md`,
`VERIFY.md`, the security fact sheet, the ISSM brief, the user manual, that version's release
assessment and implementation note, the rule catalog, the SBOM,
`rebuild_kit.tar.gz` and `SHA256SUMS.txt`. It signs one build-provenance
attestation whose subjects are the two HTML files, and deploys the demo to
Pages.

Check the published release rather than the workflow's green tick. Download
the assets and run `sha256sum -c SHA256SUMS.txt`. Confirm the attached
documents are this version's and that the kit holds no `__pycache__`. Then
run:

```text
gh attestation verify SF328_Interactive_vX.Y.Z.HTM --repo adamsdarin/sf328-interactive-source --format json
```

The JSON shows each subject digest and the signing tag. The plain output can be
empty even when verification succeeds. Hash the page Pages serves and compare
it with `SF328_Interactive_vX.Y.Z_DEMO.HTM`; the Pages build status can lag
what is actually served.

## Correcting a published release

Never replace an HTML asset on a published release: its attestation binds
those exact bytes, so a changed build is a new version. Documentation assets,
the rebuild kit and `SHA256SUMS.txt` are not attested and may be corrected:

1. Attach the right files with `gh release upload <tag> <file> --clobber`.
2. Remove the wrong ones with `gh release delete-asset`.
3. Regenerate `SHA256SUMS.txt` from the full corrected set.
4. Verify the release again from a fresh download.

## Rollback

Keep the earlier versioned release files. If a rollback is needed, publish
the earlier known-good build as a new patch version and redeploy its demo;
point users to the earlier release meanwhile. Do not rewrite public history.
Tell users to take a **Full backup** before they change versions, and to check
their records after they import it into the new one.
