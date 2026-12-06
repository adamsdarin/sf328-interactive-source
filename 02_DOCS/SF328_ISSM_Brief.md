# SF328 Interactive: brief for the ISSM

SF328 Interactive v1.0.0, 6 December 2026. Two pages, for the officer deciding
whether this file may be opened on a managed workstation.

The longer [security fact sheet](SF328_Tool_Security_Fact_Sheet.md) is for a
reader who has already decided to look. This answers the four questions asked
before that.

---

## 1. What is it?

One HTML file, about 0.8 MB, opened from the local disk in Chrome or Edge. It
helps a Facility Security Officer prepare the SF 328, *Certificate Pertaining
to Foreign Interests*, check the answers against the form's instructions, and
export DCSA's official form filled in.

It is not an installer, a service, an extension or a packaged application.
There is nothing to deploy and nothing to uninstall: the file is a document
the browser renders.

## 2. Does it reach the network?

**No.** The file embeds everything it uses: its code, its styles, the PDF
library that writes the export, and the SF 328 itself. Its
Content-Security-Policy sets `default-src 'none'` and `connect-src 'none'`, so
the browser refuses any request the page might make. The page contains no
hyperlinks and no `mailto:` links.

Opening the file from a web server or a file share is a choice of delivery,
not a behaviour of the file. An egress rule that blocks the browser will not
stop it working.

## 3. Where does the data live?

In the browser profile that opened the file, on that machine:

- **IndexedDB** holds the records, each with its own audit trail. If
  IndexedDB is unavailable, they go to **localStorage** instead.
- **localStorage** holds two settings: theme and layout.

Nothing is written outside the browser profile except files the operator
downloads: an exported PDF or a backup JSON. Printing the preparer's worksheet
goes to the workstation's normal print dialog.

**There is no server, account, synchronization or telemetry.** Nothing leaves
the workstation unless a person attaches or sends it.

Two consequences to tell the FSO who will use it:

- Clearing site data, resetting the browser profile or reimaging the machine
  destroys the records. **Full backup** exists for this reason.
- A filled SF 328 is **CUI** (PROPIN, FEDCON), and so are the records, the
  exports and the backups. None of them is encrypted by the tool. Use it only
  where your CUI procedures allow that.

## 4. How is it removed?

Delete the HTML file, then clear site data for it in the browser. That is the
whole procedure. No registry keys, services or files elsewhere, and no
uninstaller.

---

## What can be verified independently

Every release carries the evidence to check it without trusting this
document:

| Item | What it proves |
| --- | --- |
| `SHA256SUMS.txt` | The bytes received are the bytes published |
| Build-provenance attestation | The HTML was built by the project's release workflow from the tagged commit; check with `gh attestation verify` |
| `rebuild_kit.tar.gz` | Splits the file into its parts and rebuilds it **byte-identically**, so the application code can be read on its own |
| `verify_pdflib.py` (in the kit) | The embedded PDF library is byte-identical to the published `pdf-lib@1.17.1` |
| `prepare_official_form.py` (in the repository) | The embedded form is DCSA's download with only its empty-password encryption removed |
| `SF328_Interactive_SBOM.cdx.json` | CycloneDX component inventory with licences and hashes |
| `SF328_Rule_Catalog.md` | Every cross-check the tool makes, in plain language |

The application code is one part of the rebuild kit (`03_application.html`),
about a fifth of the file, and it is the only part that needs code review. The
rest is the PDF library and the Government's form.

## Limits this brief does not cover

- **Section 508.** No accessibility audit has been done and no conformance
  report exists.
- **Classified processing.** The tool is not accredited for it. A filled SF 328
  is CUI, not classified, and must stay that way in this tool.
- **Correctness of the guidance.** A regression suite and a real-browser test
  run on every release, and the rule catalog lists what is checked. Neither
  makes the tool an authority on FOCI; the SF 328 instructions and DCSA are.
