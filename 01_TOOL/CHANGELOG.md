# Changelog

Every release has a `## vX.Y.Z` heading here. `make_build_facts.py` refuses
to finish without one for the build it describes, so a version cannot ship
undescribed.

## v1.0.0

First release.

**The form.** Fills the official SF 328, Certificate Pertaining to Foreign
Interests (Rev. 7/2026, DCSA "Updated 20260708"), the dynamic XFA form as
DCSA publishes it. Only the form's data packet is replaced; the template,
layout and every other packet are the Government's bytes, and the tests
compare them packet by packet with the original download. Adobe's
usage-rights seal is removed from the export because a filled copy no longer
matches it. Open the export in Adobe Acrobat or Acrobat Reader.

**What it covers.** Questions 1 to 9 with every supporting item the
instructions ask for, as tables that print into Remarks (owners, foreign
holdings, management, control, arrangements, debt, financial years, revenue
sources); the Statement of Full Disclosure on pages 7 and 8 for each person
named in Question 8, exported one person at a time; the certificate,
witness and signing dates; consolidated submissions and the facilities they
cover.

**Cross-checks.** 77 rules (43 errors, 29 warnings, 5 notes), each with its
reason and the instruction it comes from. Examples: a foreign owner at 5% or
more with Question 1 answered No; same-country holdings that reach 5% only
when added together; board or veto rights with Question 4 answered No;
people listed for a Statement of Full Disclosure with Question 8 answered No;
certificate or statement text longer than the form's fixed-size boxes hold
(only Remarks grows). Warnings can be marked reviewed with a
note kept on the record. A record with open errors exports only as a file
marked `_DRAFT`.

**Lifecycle.** Draft, signed (refused while errors are open), submitted;
start the next submission (material change, annual certification and the
other reasons) from the last one's facts, and submitting it supersedes the
earlier one; the dashboard shows when the annual certification is due.

**Safety.** One HTML file. A Content-Security-Policy blocks every network
channel; there is no `eval`. Records stay in the browser's IndexedDB. Backups
carry a SHA-256 integrity check and are refused if altered. Displayed text is
never interpreted as markup.

**Evidence.** A jsdom regression suite drives the real interface; a second
PDF parser (pypdf) checks the exports against the Government's encrypted
original; a headless-Chrome test checks the CSP, IndexedDB, Web Crypto and a
real download; the build is byte-for-byte reproducible from its sources; the
embedded pdf-lib is checked against the npm release. A demonstration build
seeds four fictitious records.
