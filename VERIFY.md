# Verifying this tool

This is for a security reviewer, an ISSM, or an FSO who wants to check the
file before using it. Every step uses something you obtain yourself (DCSA's
form, npm's copy of pdf-lib, GitHub's attestation) and a short script you can
read first. None of it asks you to trust a number this repository publishes
about itself.

Commands are run from the repository root. Python 3.9 or later; `gh` for
step 1; `npm` for step 4; `pypdf==6.0.0` and `cryptography` for step 3.

## 0. What you should end up believing

1. The `.HTM` you downloaded was built by this repository's release workflow
   from a specific commit, and was not changed afterwards.
2. It is three things put together: pdf-lib 1.17.1 unmodified, DCSA's SF 328
   with only its empty-password encryption removed, and the application code.
3. The application code is the committed source, and the release is rebuilt
   from the sources byte for byte.
4. An export changes only the form's data. The Government's template and
   every other part of the form are DCSA's bytes.
5. The file makes no network requests, and the browser enforces that.

## 1. The file you downloaded is the file described here

```bash
gh attestation verify SF328_Interactive_vX.Y.Z.HTM --repo adamsdarin/sf328-interactive-source
```

This checks a Sigstore statement, signed by GitHub's infrastructure, that
binds the file's hash to this repository, the tagged commit and the workflow
run that built it. The author cannot forge it. `SHA256SUMS.txt` in the release
and [BUILD_FACTS.md](BUILD_FACTS.md) carry the same hash.

## 2. Split the file into its parts

```bash
python 01_TOOL/rebuild_kit/split.py SF328_Interactive_vX.Y.Z.HTM parts
python 01_TOOL/rebuild_kit/rebuild.py parts parts/REBUILT.HTM
```

`split.py` writes `01_pdflib.js`, `02_sf328_xfa.b64` and
`03_application.html` with a `manifest.json` of their hashes. `rebuild.py`
puts them back and reports `RESULT: byte-identical`; if it does not, the
split lost something and nothing below means anything. Both scripts are short;
read them first.

## 3. The embedded form

Download the form yourself from DCSA:
<https://www.dcsa.mil/Portals/128/Documents/CTP/FOCI/sf-328%20(Aug%202026).pdf>
(linked from <https://www.dcsa.mil/Industrial-Security/Foreign-Ownership-Control-or-Influence/>).

```bash
sha256sum "sf-328 (Aug 2026).pdf"
# 6ba83c447c0f926caa1eb9be09058f180f6adf27ed72f6f148d64908bb68a3ab  (57,143 bytes)
python -m pip install pypdf==6.0.0 cryptography
python 01_TOOL/official_form/prepare_official_form.py "sf-328 (Aug 2026).pdf" my_base.pdf
python -c "import base64,hashlib;print(hashlib.sha256(base64.b64decode(open('parts/02_sf328_xfa.b64').read())).hexdigest())"
sha256sum my_base.pdf
```

The last two hashes must match. DCSA publishes the form encrypted with an empty
user password: anyone can open it, but a PDF library cannot write into it. The
script removes that encryption and changes nothing else; it refuses any input
but the official file, and it pins the pypdf version because a different one
writes the same content in a different byte order.

If DCSA has replaced the form since this release, the first hash will differ.
That is a new form revision, not tampering; the tool's `FORM_EDITION` and
`01_TOOL/CHANGELOG.md` say which revision it was built for.

## 4. The pdf-lib block

```bash
npm pack pdf-lib@1.17.1 && tar xzf pdf-lib-1.17.1.tgz
sha256sum package/dist/pdf-lib.min.js
python 01_TOOL/rebuild_kit/verify_pdflib.py SF328_Interactive_vX.Y.Z.HTM
```

The script reports `byte-identical to pdf-lib@1.17.1 dist/pdf-lib.min.js`
when the embedded block, minus the licence header this project adds, hashes
to the same value as the npm file. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md#proving-the-pdf-lib-block).

## 5. The release is built from the committed source

```bash
cmp parts/03_application.html 01_TOOL/src/sf328_app.html
python 01_TOOL/build_release.py --check
```

The first shows the application part of the file you were given is the
committed source. The second rebuilds the release from `01_TOOL/src/` and the
form, and fails unless the result equals the committed `.HTM` byte for byte.
`build_release.py` pins the hashes of pdf-lib and the form, so a different
library or form cannot be built in without a reviewed change to that file.

## 6. Read the application code

`03_application.html` (or `01_TOOL/src/sf328_app.html`) is the part to
review: about 145 KB of commented JavaScript, plus markup and CSS. Starting
points:

- The **Content-Security-Policy** at the top: `default-src 'none'`,
  `connect-src 'none'`, `form-action 'none'`, no `unsafe-eval`. The browser
  refuses network requests from this page, whatever the code says.
- `buildXfaDatasets` and `injectXfaDatasets` in the second script: the only
  code that writes into the form.
- `RULES`: every cross-check. [The rule catalog](02_DOCS/SF328_Rule_Catalog.md)
  lists them in plain language and is generated from the build.
- `readBackup`: a backup is refused if its SHA-256 does not match its records.
- `esc`: how typed values are escaped before they are put into the page. The
  regression suite checks it with markup in a record name and in a dialog.

## 7. What an export changes

Export a record and compare it with DCSA's form:

```bash
cd 01_TOOL && node sf328_regression.js && python pdf_content_regression.py
```

`pdf_content_regression.py` reads the exports with pypdf, a different library
from the one that wrote them, and compares them with DCSA's encrypted
original: every XFA packet except `datasets` must be byte-identical, and
`datasets` must have the blank form's exact structure. The usage-rights seal
(`/Perms`) is removed, because Adobe rejects a seal that no longer matches the
filled file.

## 8. What the repository checks on its own

[`.github/workflows/verify.yml`](.github/workflows/verify.yml) runs on every
push, in public:

| Check | Script |
|---|---|
| Every script block parses | `.github/scripts/check_scripts.py` |
| The release rebuilds byte for byte from source | `01_TOOL/build_release.py --check` |
| The embedded form reproduces from DCSA's download | `01_TOOL/official_form/prepare_official_form.py`, then `cmp` |
| Release selection; demo = release + seed | `.github/scripts/check_release_tools.py` |
| Rule catalog, SBOM, notices and briefs match the build | `.github/scripts/check_documentation.py` |
| Regression suite (jsdom, real IndexedDB, real clicks) | `01_TOOL/sf328_regression.js` |
| Exports checked by a second PDF parser | `01_TOOL/pdf_content_regression.py` |
| Headless Chrome: CSP, IndexedDB, Web Crypto, download | `01_TOOL/browser_smoke.js` |
| pdf-lib equals the npm release | `01_TOOL/rebuild_kit/verify_pdflib.py` |
| Manifest, BUILD_FACTS and release identity match | `.github/scripts/check_manifest.py` |

[`release.yml`](.github/workflows/release.yml) runs all of them again before it
publishes anything, then attests the files it publishes.

## Found something?

See [SECURITY.md](SECURITY.md).
