# Rebuilding SF328 Interactive from parts you obtain yourself

**Audience:** the security reviewer or engineer deciding whether this file may
come inside. **Author involvement required: none.** Everything here runs on your
equipment, uses your own copies of the components, and produces a file you
built.

---

## Why this exists

You have been handed a 0.8 MB HTML file with inline JavaScript and a large
base64 string. That is the shape of an HTML smuggling payload, and treating it
with suspicion is correct.

"Review 0.8 MB from an outside individual" is not a proportionate ask. This
procedure makes it one: it splits the file into three parts and lets you
replace two of them with copies you obtain yourself. What is left to read is
the application, about a fifth of the file.

The current filename, version, size, SHA-256, passing assertion count and
component shares are in [`../../BUILD_FACTS.md`](../../BUILD_FACTS.md),
generated from the same build as `manifest.json`. This guide does not keep a
second copy of those numbers.

---

## What you need

- Python 3.9 or later. `split.py`, `rebuild.py` and `verify_pdflib.py` use the
  standard library only.
- `pypdf==6.0.0` and `cryptography` (pypdf needs it to decrypt the form's
  AES encryption), for step 5 only.
- `npm`, for step 4 only (it fetches pdf-lib from the npm registry).
- Optional: Node.js 24 and the repository's locked test dependencies, to run
  the test suite in step 8.

Read `split.py` (about 120 lines) and `rebuild.py` (about 50) before you run
them. They read local files, cut or join on fixed markers, and write the
result. Neither touches the network.

---

## Step 1: Verify what you were given

```
certutil -hashfile SF328_Interactive_vX.Y.Z.HTM SHA256
gh attestation verify SF328_Interactive_vX.Y.Z.HTM --repo adamsdarin/sf328-interactive-source
```

Compare the hash and byte count with `BUILD_FACTS.md`. The attestation ties the
file to the commit and workflow run that built it. A mismatch means the file is
not the one this guide describes. Stop.

## Step 2: Split it

```
python split.py SF328_Interactive_vX.Y.Z.HTM parts
```

This writes three files and a `manifest.json` of their sizes and SHA-256s to
`parts/`:

| Part | What it is |
|---|---|
| `01_pdflib.js` | pdf-lib 1.17.1, with a licence header added |
| `02_sf328_xfa.b64` | the SF 328 with its empty-password encryption removed, as base64 |
| `03_application.html` | everything else, with the markers `@@PDFLIB@@` and `@@SF328_XFA_B64@@` where the other two were |

`split.py` refuses to split a file that does not contain each part exactly
once.

## Step 3: Confirm the split is lossless before you change anything

```
python rebuild.py parts CHECK.HTM
```

Every part should report `unchanged`, and the result should be
`byte-identical`. That shows the three parts make up the whole file, with
nothing hidden in the seams. If it does not round-trip, the rest of this
procedure means nothing.

## Step 4: Replace pdf-lib with your own copy

```
npm pack pdf-lib@1.17.1
tar xzf pdf-lib-1.17.1.tgz
certutil -hashfile package\dist\pdf-lib.min.js SHA256
python verify_pdflib.py SF328_Interactive_vX.Y.Z.HTM
copy package\dist\pdf-lib.min.js parts\01_pdflib.js
```

`verify_pdflib.py` strips the licence header from the embedded block and
compares what is left with npm's file, by the hash `UPSTREAM_SHA256` near its
top. Check that hash against the one you just computed from your own
download. If they agree and the script reports `byte-identical`, the delivered
file did not carry a modified library. Then use yours anyway: that is the
point of this step.

## Step 5: Replace the form with your own download

Download the SF 328 from DCSA yourself:
<https://www.dcsa.mil/Portals/128/Documents/CTP/FOCI/sf-328%20(Aug%202026).pdf>,
linked from
<https://www.dcsa.mil/Industrial-Security/Foreign-Ownership-Control-or-Influence/>.

DCSA publishes the form encrypted with an empty user password. Anyone can open
it, but a PDF library cannot write into it, so the tool embeds a decrypted
copy. Make your own:

```
python -m pip install pypdf==6.0.0 cryptography
python ..\official_form\prepare_official_form.py "sf-328 (Aug 2026).pdf" my_base.pdf
python -c "import base64;open('parts/02_sf328_xfa.b64','w').write(base64.b64encode(open('my_base.pdf','rb').read()).decode())"
```

The script removes the encryption and changes nothing else. It checks that its
input is the exact file this release was built from, and it insists on pypdf
6.0.0 because another version writes the same content in a different byte
order. With both, your `my_base.pdf` hashes the same as the decoded part you
replaced (`decoded_sha256` in `parts/manifest.json`).

If DCSA has reissued the form since this release, the script refuses your
download. That is a new form revision, not tampering, and it needs a new release
of the tool, built and tested against it. Decrypting the new form some other
way (with `qpdf --decrypt`, for example) gives a file the tool has never been
tested with; if you do that, step 8 is not optional.

## Step 6: Review the application code

`parts/03_application.html` is the only part the author is responsible for.
It is about 145 KB of JavaScript in two script blocks, plus markup and CSS.

- **The Content-Security-Policy** in the `<meta>` tag at the top:
  `default-src 'none'`, `connect-src 'none'`, `form-action 'none'`, no
  `unsafe-eval`. The browser enforces it whatever the code below says.
- **The first block** (`SF 328 XFA EXPORT CORE`) builds the form's `datasets`
  packet and writes it into the PDF. It is the only code that touches the form.
- **The second block** is the application. Starting points:
  - Storage: `dbOpen` and `storePut`. Records go to IndexedDB
    (`sf328_interactive`), or to `localStorage` only if IndexedDB is
    unavailable. Theme and layout settings go to `localStorage`.
  - Files out: `downloadBytes`, the only place a file leaves the page, and
    only when you press a button.
  - Files in: `readBackup` and `importBackupText`, the only parser of outside
    input.
  - `esc` and `escXml`: how typed text is escaped for the page and for the
    form.
  - `RULES`: every cross-check, listed in plain language in
    `02_DOCS/SF328_Rule_Catalog.md`.

The regression suite fails if `fetch`, `XMLHttpRequest`, `WebSocket`,
`sendBeacon`, `EventSource`, `importScripts` or a service worker appears in
the application code. A search of your own is worth more than that sentence.

## Step 7: Rebuild from your parts

```
python rebuild.py parts SF328_INTERNAL.HTM
```

The script prints `unchanged` or `REPLACED` for each part, so its output
records which parts came from where. Keep that output.

If your pdf-lib and your form matched in steps 4 and 5, only the pdf-lib part
differs: your copy lacks the licence header this project adds. **The rebuilt
file's SHA-256 will not match the original, and that is correct.** It is not
the same file. Record the hash of what you built as your own baseline.

## Step 8: Confirm it still works

From the repository root:

```
npm ci --ignore-scripts
cd 01_TOOL
node sf328_regression.js path\to\SF328_Interactive_vX.Y.Z.HTM
```

The suite checks the file's name against its version, so put your rebuild in a
folder of its own, name it `SF328_Interactive_vX.Y.Z.HTM`, and pass that path.
Expect the passing count in `BUILD_FACTS.md` and `FAIL 0`. It covers every
cross-check, the form driven through the UI, the official export, signing,
backups and the dashboard, with no network access. Then open the export it
leaves in `.test_out/sf328_full.pdf` in Adobe Acrobat Reader.

## Step 9: Watch it on the wire

The claim is that the page contacts nothing. Test it rather than accept it. On
an isolated machine with no other tabs open, start a capture (Wireshark,
`netsh trace`, or DevTools Network with "Preserve log"). Open your rebuilt
file, fill in a record, export the form and a statement, back up, and use the
dashboard.

You should see no traffic attributable to the page. The CSP should make that
certain; this step is how you find out without trusting it. Anything
attributable to the page means the claim is false and you should reject the
tool.

---

## What this procedure does not give you

Stated plainly, because a procedure that lists only its strengths is not
useful.

- **It is not a build from independently written source.** You are
  reassembling a delivered file from its parts. The application part is the
  committed source (`01_TOOL/src/sf328_app.html`) byte for byte, and
  `build_release.py --check` proves the release is built from it, but you
  still have to read it.
- **It does not replace code review.** It reduces what must be reviewed from
  the whole file to the application part. Someone still has to read that.
- **It gives no chain of custody for the application code.** The code was
  directed by one person on a personal machine, with no formal SDLC, and most
  of it was generated by a large language model under that person's direction,
  then reviewed and tested. Signed build provenance on each release proves
  which workflow built a file from which commit, not who wrote the code or how
  it was reviewed. Steps 6, 8 and 9 are how you compensate. If your policy
  requires provenance you cannot get, that is a legitimate reason to decline.
- **There is no support commitment or patch schedule.** Security reports are
  welcome; see `SECURITY.md`.

If your organization reads the source and writes its own implementation, that
is a good result, and the author would count it as a success rather than a
rejection.
