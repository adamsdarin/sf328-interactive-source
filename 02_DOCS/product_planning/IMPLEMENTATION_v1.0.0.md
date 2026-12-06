# Implementation map: v1.0.0

The constraint: one downloadable HTML file, browser storage, user-managed
backups, no network. The source is `01_TOOL/src/sf328_app.html`;
`build_release.py` puts pdf-lib and the form into it.

## Script blocks

1. **pdf-lib 1.17.1**, vendored unmodified (`src/pdf-lib.block.js`).
2. **XFA export core** (`SF328XFA`), shared with the Node test suite:
   - `buildXfaDatasets(model)` writes the `datasets` XML in the blank form's
     own element names and order. `clean` drops control characters and
     `escXml` escapes markup.
   - `injectXfaDatasets(PDFLib, base, xml)` replaces the `datasets` stream,
     sets `NeedsRendering`, removes the catalog's `/Perms`, and saves without
     object streams, so the packet stays uncompressed and readable.
   - `readXfaDatasets` reads the packet back for the tests.
3. **The application.**

## The application

| Concern | Where |
| --- | --- |
| Record shape | `blankRecord`, `normalizeRecord` (`SCHEMA_VERSION` 1) |
| Questions and supporting items | `QUESTIONS`: each item's id, text, when it applies, whether any answer needs it |
| Tables | `LISTS` (owners, holdings, management, controls, arrangements, debts, revenue sources) and `INDIV_FIELDS` for Question 8 |
| Item coverage | `itemApplies`, `itemCoverage`: a table, a linked document, or `addressed[id]` |
| Cross-checks | `rule(...)` entries in `RULES`; `validate(r)` runs them, `tally` counts them |
| Remarks | `composeRemarks(r)`: preparer text, then a statement per question in form order |
| Export | `buildXfaModel` → `buildOfficialPdf` → `exportOfficial`, named by `exportName` |
| Storage | `dbOpen`, `storePut`, `storeGet`, `storeAll`: IndexedDB, localStorage fallback |
| Backups | `makeBackup`, `readBackup`, `importBackupText` |
| Lifecycle | `markSigned`, `markSubmitted`, `startNext`, `annualDue` |
| Hashing | `sha256Hex`: Web Crypto, or `sha256Js` where it is unavailable |
| Worksheet | `worksheetHtml`, `printWorksheet` |

## Decisions

- **One source of truth for each fact.** The rules, the form's item list, the
  Remarks and the worksheet all read `QUESTIONS`; the rule catalog is generated
  from `RULES`. Nothing is listed twice.
- **Question 4's item (a) applies to any answer**, because the form asks for
  the governing documents whether the answer is Yes or No.
- **Errors cannot be marked reviewed.** Only warnings take a review note.
- **Statements are separate exports.** The full export carries the first
  person named for Question 8. Every other person's statement exports alone,
  with the certificate blank, because it is one person's statement, not a
  second certificate.
- **The next submission copies facts, not events.** Signing, witness and
  submission details and the audit trail stay with the earlier record.

See the [release assessment](../RELEASE_ASSESSMENT_v1.0.0.md).

## Acceptance

- Every rule fires on a record built for it, and the clean fixture has no
  errors.
- An export's packets other than `datasets` are byte-identical to DCSA's
  download, and `datasets` has the blank form's exact structure, checked by
  pdf-lib and by pypdf.
- Signing is refused with errors open; an export with errors is named
  `_DRAFT`.
- A backup changed after it was made is refused before anything is imported.
- The release rebuilds byte for byte from source; the demo is the release plus
  the seed; both pass the browser smoke test.
