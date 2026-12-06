# SF328 Interactive: working on the tool

Read this before changing the tool, or paste it into a new conversation, so
decisions already argued out are not argued again.

---

## What this folder is for

Changing SF328 Interactive: features, cross-check rules, fixes, tests. The
documentation is in `../02_DOCS`. A release that changes what a user sees
updates the tool and its documents together.

## Current state

`../BUILD_FACTS.md` is generated, and it is the authority for the current
filename, version, size, SHA-256 and passing assertion count. Do not copy those
numbers into this file or any other hand-written one. `CHANGELOG.md` says what
changed by version; `rebuild_kit/` is the reviewer's split-and-rebuild kit.

## How to work on it

1. Edit `src/sf328_app.html`. Never edit a built `.HTM`: `build_release.py
   --check` fails on any difference from the source.
2. Run `python build_release.py`, then the suites in `RUN_TESTS.md`.
   `node --check` catches a syntax error the browser would hide; CI runs it
   on every script block (`.github/scripts/check_scripts.py`).
3. If the change reaches the form, open `.test_out/sf328_full.pdf` in Adobe
   Acrobat Reader.
4. Ship as the next version. Keep earlier builds unless the owner says
   otherwise.
5. Add a `## vX.Y.Z` entry to `CHANGELOG.md`: what changed, and what was
   deliberately not done.
6. Follow `../SETUP.md` from there: build facts, demo, rule catalog, SBOM,
   checks.

## The export, and why it is built this way

- **Only the `datasets` packet is written.** The XFA template, the page
  placeholder and everything else are DCSA's bytes, and the tests compare them
  with DCSA's download. The element names in `datasets` (`yes1a`, `no1a`,
  `ContractorName`, `SECTION23` and the rest) are the form's own, not labels
  to tidy; a test fails if the packet's structure differs from the blank
  form's.
- **`NeedsRendering` is set** so Acrobat lays the form out from the data.
- **The usage-rights seal (`/Perms`) is removed at export.** It no longer
  matches a filled file, and Adobe Reader disables signing when the seal is
  broken. The embedded base keeps it; only the export drops it.
- **The form is embedded decrypted.** DCSA encrypts it with an empty password,
  and pdf-lib cannot write into an encrypted file.
  `official_form/prepare_official_form.py` decrypts it, pinned to the official
  file and to pypdf 6.0.0, so anyone can reproduce the embedded copy byte for
  byte.

## Things learned the hard way

- **Unit tests passing is not evidence the feature works.** Drive the real
  form: section 6 of the suite types, clicks and reloads.
- **Check the artifact, not the report that it was produced.** A script can
  print "ok" and write nothing; a green Pages build can describe a file that
  is not yet being served. Open the PDF, hash the served file, break the code
  a test guards and watch the test fail.
- **Two sources of truth is the recurring defect.** The rule catalog, the
  SBOM, `BUILD_FACTS.md` and the manifest are generated from the build for
  that reason. Derive; do not duplicate.
- **Question 4's item 4-a applies to any answer.** A record with no governance
  document covering it has an open error, whichever way Question 4 is
  answered. The demo seed's records each carry one.
- **In `.gitattributes`, a later matching line wins.** The `-text`
  exceptions for hashed files come last; put them first and Git converts the
  line endings of the very files whose hashes are checked.
- **`grep -v "^  PASS"` hides the final tally**, which also starts with
  `  PASS`. Read the last lines of the run.

## Conventions that are load-bearing

- **Comments say why, not what.** The file is read by security reviewers.
- **Errors cannot be marked reviewed,** and a record with open errors cannot be
  marked signed. It can still be exported, but only as a file named
  `_DRAFT`.
- **A submitted record is locked.** The next submission starts from a copy of
  its facts, without its signatures.
- **The application makes no network request** and has no `eval`; the CSP
  forbids both and the suite checks the source for them.

## Where the two streams touch

| Changed in the tool | Needs updating in documents |
|---|---|
| Any user-visible behaviour | `02_DOCS/SF328_User_Manual.md` |
| A rule added, removed or reworded | `python 02_DOCS/make_rule_catalog.py`; the README's rule count |
| Version | Fact sheet, ISSM brief and manual (name and date), release assessment, implementation note |
| Size, hash, assertion count, component shares | `python make_build_facts.py` (generated; never hand-edited) |
| pdf-lib or the form | `build_release.py` pins, `02_DOCS/make_sbom.py`, `THIRD_PARTY_NOTICES.md`, `VERIFY.md` |

`.github/scripts/check_documentation.py` fails when the generated documents,
the rule count or the release name are out of step with the build.
