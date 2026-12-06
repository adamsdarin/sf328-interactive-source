# SF328 Interactive: security fact sheet

SF328 Interactive v1.0.0, 6 December 2026.

An offline, single-user drafting aid for the SF 328, *Certificate Pertaining
to Foreign Interests*. One HTML file embeds its JavaScript, the PDF library
that writes the export, and DCSA's form. It uses the browser's own storage and
downloads files when the operator asks. It has no server, account, telemetry,
remote data store or network request, and the page's Content-Security-Policy
makes the browser refuse one if the code ever tried.

## What to verify

The current filename, size, SHA-256, passing regression count and component
shares are generated in [BUILD_FACTS.md](../BUILD_FACTS.md); the
[manifest](../01_TOOL/rebuild_kit/manifest.json) comes from the same file.
[VERIFY.md](../VERIFY.md) gives each check:

- the release's signed build-provenance attestation;
- a split into three parts and a byte-identical rebuild;
- pdf-lib 1.17.1 compared with the npm release;
- the embedded form reproduced from DCSA's own download;
- the release rebuilt from the committed source.

The embedded form is DCSA's SF 328 (Rev. 7/2026) with only its empty-password
encryption removed. An export writes the form's data packet and nothing else;
the tests compare every other part with DCSA's file.

## Content-Security-Policy

```
default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';
img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none';
base-uri 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'
```

`'unsafe-inline'` is how a single file carries its own script; there is no
other origin to load it from. No `'unsafe-eval'`. The regression suite fails
if the application code contains `eval`, the `Function` constructor, or a
network API, and the browser smoke test confirms a `fetch` from the page is
blocked.

## Storage and recovery

Records are stored in IndexedDB (`sf328_interactive`) in the browser profile
that opened the file. If IndexedDB is unavailable, records fall back to
`localStorage`, and **Settings → About this build** says so. Theme and layout
settings are in `localStorage`. Storage is not encrypted by the tool.

**Full backup** writes the records to a JSON file with a SHA-256 of their
contents and a record count. Import refuses a file whose hash or count does
not match, before anything is shown or imported. The hash detects damage and
hand edits; it does not authenticate who made the file.

## Inputs and outputs

- **In:** what the operator types, and backup files the operator chooses.
  Nothing else is read.
- **Out:** the official SF 328 PDF, Statements of Full Disclosure, backups,
  and the printed preparer's worksheet, each only when the operator presses
  its button. An export with open errors is named `_DRAFT`.

## Boundaries

- Not accredited for classified processing. Do not enter classified
  information.
- A filled SF 328 is CUI (PROPIN, FEDCON). Using the tool for it depends on the
  organization's authorized environment. The tool does not encrypt browser
  storage, backups or exports.
- The cross-checks do not certify an SF 328 or decide FOCI. DCSA does.
- An offline copy does not update itself. Take a Full backup before moving to
  a new version, then import it and check the records.
- A passing regression run establishes tested behaviour. It is not a security
  assessment of every browser, input file or set of facts.

Report vulnerabilities as described in [SECURITY.md](../SECURITY.md).
