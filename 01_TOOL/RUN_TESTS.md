# SF328 Interactive: how it is tested

Three suites, each a different kind of evidence. `BUILD_FACTS.md` takes the
assertion count only from a recorded passing run, never by counting tests in
the source.

| Suite | Runs in | Proves |
|---|---|---|
| `sf328_regression.js` | jsdom, real IndexedDB (fake-indexeddb) | the rules, the UI, the export, storage |
| `pdf_content_regression.py` | pypdf | the exports, read by a library other than the one that wrote them |
| `browser_smoke.js` | headless Chrome or Edge | what jsdom cannot: CSP, Web Crypto, a real download |

## Running them

Node 24 or later and Python 3.9 or later. From the repository root:

```
npm ci --ignore-scripts
python -m pip install pypdf==6.0.0 cryptography==50.0.0
```

`cryptography` is how pypdf decrypts DCSA's AES-encrypted original, which
`pdf_content_regression.py` compares the exports with.

Then from `01_TOOL/`:

```
node sf328_regression.js > TEST_RESULT.txt
python pdf_content_regression.py
node browser_smoke.js SF328_Interactive_vX.Y.Z.HTM
node browser_smoke.js SF328_Interactive_vX.Y.Z_DEMO.HTM
```

Each exits 0 when everything passed and 1 otherwise, naming the failures.

- **`sf328_regression.js`** tests the newest `SF328_Interactive_vX.Y.Z.HTM`
  beside it, or the file named on the command line. It prints the tested
  file's SHA-256 first and `PASS n   FAIL n` last; `make_build_facts.py` reads
  both from `TEST_RESULT.txt`. It writes two exports to `.test_out/` for the
  next suite. An asynchronous test that runs past its time limit is recorded
  as a failure by name and the run continues.
- **`pdf_content_regression.py`** reads those two exports. Run the regression
  suite first.
- **`browser_smoke.js`** finds Chrome or Edge in their standard install
  locations; set `SF328_BROWSER_PATH` otherwise. `SF328_BROWSER_CI=1` adds the
  flags a CI container needs. It leaves screenshots and the downloaded PDF in
  `.test_out/`.

## `sf328_regression.js`: what it covers

| Section | Area |
|---|---|
| 1 | The shipped file: script blocks, pinned pdf-lib and form, CSP, no network API or eval, version agrees with the name |
| 2 | The rule table: unique ids; each rule has a severity, reason and authority; none throws on a blank record |
| 3 | Every rule fires on the case it exists for |
| 4 | Boundaries and false-positive traps: 4.99% against 5%, exactly 50% of the vote, owners from different countries, dual nationals |
| 5 | Remarks: what is generated, in what order, and the settings that trim it |
| 6 | The form driven through the UI: typing, radio buttons, tables, linked documents, reload |
| 7 | The official export: every field read back from the PDF, the draft name, statements, same record same bytes |
| 8 | Signing, submitting and the next submission; the annual certification reminder |
| 9 | Backups: integrity and count checks, newer and older records, no prototype pollution |
| 10 | The dashboard, and typed text shown as text |
| 11 | Settings |
| 12 | The SHA-256 fallback when Web Crypto is unavailable |
| 13 | The demo build: the seed, its four records and their findings |

Section 3 is the one to read first. Every rule has a record built to trip it,
every such case names a rule, and the test asserts that the rule fires, so a
rule that can never fire fails the suite.

## `pdf_content_regression.py`: what it checks

It compares the exports with DCSA's **encrypted original**, not the tool's
decrypted copy, so the decryption step is checked too:

- the export opens without a password, the usage-rights seal (`/Perms`) is
  gone and `NeedsRendering` is set;
- it has the official form's page count and the same XFA packets in the same
  order;
- every packet but `datasets` is byte-identical to the Government's;
- `datasets` has the blank form's exact structure, with no element added,
  dropped or renamed;
- the Yes/No boxes, names, titles and dates are the fixture's, dates in the
  form's `YYYYMMDD`;
- Remarks start with the preparer's text, carry the generated statements and
  keep their line breaks;
- the Statement of Full Disclosure names the right person and organization,
  leaves the certificate blank and keeps the template untouched.

## `browser_smoke.js`: what it checks

It opens the build from disk in a fresh, throwaway browser profile and:

- creates a record and enters an owner that should trip a cross-check, then
  sees the finding appear and clear;
- exports, answers the draft dialog, and compares the file that landed in the
  download folder with what the page produced;
- reads the downloaded PDF's form data back;
- confirms that a `fetch` from the page is blocked by the CSP;
- fails on any load error, uncaught exception or console error.

Against the demo build it also waits for the seed and checks the four demo
records and the banner.

## Notes for whoever maintains this

- **Drive the UI, not just the data layer.** A rule that passes in isolation
  can still be unreachable from the form. Section 6 types and clicks.
- **A test that cannot fail proves nothing.** When you add one, break the code
  it guards and watch it fail before you trust it.
- **Check the artifact, not the report that it was produced.** Open
  `.test_out/sf328_full.pdf` in Adobe Acrobat Reader when anything that
  reaches the form changes. The suites prove the data is in the form; only
  Acrobat shows how it lays out.
