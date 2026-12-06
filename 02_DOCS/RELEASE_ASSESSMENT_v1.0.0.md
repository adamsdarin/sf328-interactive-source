# SF328 Interactive v1.0.0: first release

6 December 2026. One HTML file; browser storage only.

## What it is for

An FSO preparing an SF 328 has to answer nine questions whose answers depend
on facts scattered through the organization's records: who owns what share,
who sits on the board, what is owed to whom, where the revenue comes from. The
instructions then ask for supporting information on each, and a form whose
answers and supporting information disagree has to be corrected and sent
again.

The tool keeps the answers and the facts in one record and checks them
against each other before the form is signed.

| Feature | What it saves the preparer | Safeguard |
| --- | --- | --- |
| Tables for the supporting information | Writing the same facts once, in a structure, instead of in prose | The tables print into Remarks exactly as previewed |
| 77 cross-checks | Finding a contradiction before the form goes in | Each says why and cites the instruction; errors cannot be dismissed |
| The official form, filled | Retyping answers into Acrobat | Only the data packet is written; the rest is DCSA's bytes |
| Statements of Full Disclosure | Filling pages 7 and 8 by hand for each person | One person per export, certificate left blank |
| Draft, signed, submitted, next | Starting each annual certification from nothing | Signing is refused with errors open; an earlier record is kept and only marked superseded |

## Why it is built this way

**The official form, not a look-alike.** DCSA accepts its own form. A
re-typeset copy would have to be checked against the original by every
reviewer, every time. Writing only the data packet into DCSA's file means the
only thing to check is the data, and the tests check that the rest is
unchanged.

**Errors block; warnings ask.** An error is a contradiction or a missing
required item, and it blocks signing. A warning is something often wrong but
sometimes right (a witness date that differs from the date certified, say),
and it asks the preparer to say why it is right. The note stays with the
record.

**One file, no server.** A filled SF 328 is CUI. A tool that sent it anywhere
would need an accreditation this project cannot get. A file that cannot make a
network request, and whose browser enforces that, needs none of that.

## Verification

- The regression suite: every rule tripped by a record built for it, the form
  driven through the UI, the export read back field by field, signing,
  submitting, backups. The passing count is in `BUILD_FACTS.md`.
- The exports read by a second PDF library (pypdf) and compared with DCSA's
  encrypted original: every packet but `datasets` byte-identical, `datasets`
  in the blank form's exact structure.
- Headless Chrome: the CSP blocks a `fetch`, the download lands, the PDF in
  the download folder is the one the page made.
- The release rebuilds byte for byte from its sources, pdf-lib matches npm,
  and the embedded form reproduces from DCSA's download.
- The regression suite's full export opened in Adobe Acrobat Reader: the
  answers, Remarks, certification block and the statement on pages 7 and 8
  render as entered.

## Limits

- The cross-checks test the form against itself and the instructions. They do
  not know facts the preparer has not entered, and they do not decide FOCI.
- Box lengths are estimates. Acrobat cuts off text in a fixed box that does
  not fit; the tool warns, and the preparer should look at the export.
- The tool records that a form was signed and submitted. It does not sign or
  submit it.
- No accessibility audit has been done.

No server, account, network request or runtime dependency is introduced.
