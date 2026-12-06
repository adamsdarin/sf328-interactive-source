# SF328 Interactive v1.0.0

A single HTML file that helps a cleared contractor prepare the **SF 328,
Certificate Pertaining to Foreign Interests**, check the answers against the
form's instructions, and export the **official DCSA form** filled in.

It runs in Chrome or Edge from a file on your computer. There is no installer,
no account and no server, and nothing you type leaves the browser.

> **Drafting aid only.** Not affiliated with, endorsed by or approved by DCSA
> or any U.S. Government agency. The SF 328 and its instructions control, and
> DCSA decides whether an organization is under foreign ownership, control or
> influence. A filled SF 328 is CUI (PROPIN, FEDCON); handle exports under
> your CUI procedures. The tool is not accredited for classified processing.

## Get it

- **Download** `SF328_Interactive_vX.Y.Z.HTM` from the
  [latest release](../../releases/latest) and open it in Chrome or Edge.
- **Try it first** with the demonstration build, which opens with four
  fictitious records: <https://adamsdarin.github.io/sf328-interactive-source/>
- **Verify it** before you rely on it; see [VERIFY.md](VERIFY.md). Every release
  carries a signed build-provenance attestation:

  ```
  gh attestation verify SF328_Interactive_vX.Y.Z.HTM --repo adamsdarin/sf328-interactive-source
  ```

### Opening the export

The export is the official dynamic (XFA) SF 328. Open it in **Adobe Acrobat or
Acrobat Reader**. Browsers and most other PDF viewers show only a "Please
wait" page for this kind of form; that is the form, not a fault in the file.
Acrobat Reader will say typed changes cannot be saved, which is expected:
every answer is already filled in. Print it, or sign it in Acrobat.

### Where your data goes

Records are kept in the browser's own storage (IndexedDB) for the profile that
opened the file, on that computer only. A Content-Security-Policy in the file
blocks every network request, so the browser itself enforces that nothing is
sent. **Full backup** saves your records to a JSON file you keep; clearing the
browser's site data for the file removes them.

## What it does

- **Every question, every supporting item.** Questions 1 to 9 with the
  supporting information the instructions ask for, entered as tables
  (owners, foreign holdings, management, positions of control, arrangements,
  debt, financial years, revenue sources) that print into Remarks, or as
  linked documents.
- **Cross-checks before you sign.** 77 rules compare the answers with what
  you entered: a foreign owner at 5% or more with Question 1 answered No;
  same-country holdings that reach 5% only together; board or veto rights
  with Question 4 answered No; an annual certification that does not confirm
  the earlier answers are unchanged; text longer than the form's fixed boxes
  hold. Each finding says why and cites the instruction. The full list is in
  [02_DOCS/SF328_Rule_Catalog.md](02_DOCS/SF328_Rule_Catalog.md).
- **The official form, filled.** Only the form's data is written; the
  Government's template and layout are untouched, and the tests compare them
  with DCSA's download. A record with open errors exports only as a file
  named `_DRAFT`.
- **Statement of Full Disclosure** (pages 7 and 8) for each person named in
  Question 8, exported one person at a time.
- **A record over time.** Draft, signed, submitted; start the next
  submission (material change, annual certification and the rest) from the
  last one; the dashboard shows when the annual certification is due.
- **Preparer's worksheet** to print: answers, every supporting item and what
  covers it, open findings, and Remarks as they will print.

## What is in the file

Most of the file is not the author's code: it is
[pdf-lib](https://github.com/Hopding/pdf-lib) (MIT), which writes the PDF,
and the official form itself. Sizes, hashes and shares are in
[BUILD_FACTS.md](BUILD_FACTS.md), generated from the build. The library is
checked against its npm release on every push, and the embedded form can be
reproduced from your own DCSA download; [VERIFY.md](VERIFY.md) shows both.

## For reviewers

| Question | Where |
|---|---|
| Is this file what it says it is? | [VERIFY.md](VERIFY.md) |
| What does it defend against, and what not? | [SECURITY.md](SECURITY.md) |
| What does it enforce about the SF 328? | [02_DOCS/SF328_Rule_Catalog.md](02_DOCS/SF328_Rule_Catalog.md) |
| One page for the ISSM | [02_DOCS/SF328_ISSM_Brief.md](02_DOCS/SF328_ISSM_Brief.md) |
| Security facts | [02_DOCS/SF328_Tool_Security_Fact_Sheet.md](02_DOCS/SF328_Tool_Security_Fact_Sheet.md) |
| Components (SBOM) | [02_DOCS/SF328_Interactive_SBOM.cdx.json](02_DOCS/SF328_Interactive_SBOM.cdx.json) |
| How to use it | [02_DOCS/SF328_User_Manual.md](02_DOCS/SF328_User_Manual.md) |
| How it is tested | [01_TOOL/RUN_TESTS.md](01_TOOL/RUN_TESTS.md) |
| Rebuilding from your own parts | [01_TOOL/rebuild_kit/REBUILD_GUIDE.md](01_TOOL/rebuild_kit/REBUILD_GUIDE.md) |
| What changed | [01_TOOL/CHANGELOG.md](01_TOOL/CHANGELOG.md) |

## Repository layout

```
01_TOOL/
  SF328_Interactive_vX.Y.Z.HTM        the release (built, committed)
  SF328_Interactive_vX.Y.Z_DEMO.HTM   the release plus demo_seed.html
  src/sf328_app.html                  the application source
  src/pdf-lib.block.js                pdf-lib 1.17.1, vendored, unmodified
  official_form/                      DCSA's download and the decrypted base
  build_release.py                    sources -> release, reproducibly
  sf328_regression.js                 jsdom regression suite
  pdf_content_regression.py           checks exports with a second PDF parser
  browser_smoke.js                    headless Chrome test
  rebuild_kit/                        split, rebuild, verify pdf-lib
02_DOCS/                              manual, rule catalog, SBOM, briefs
.github/                              verify and release workflows
```

## Licence

MIT for the code written for this project; see [LICENSE](LICENSE). pdf-lib and
its bundled components keep their own licences
([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)). The SF 328 is a work of the
U.S. Government.
