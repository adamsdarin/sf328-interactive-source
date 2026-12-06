# SF328 Interactive: user manual

SF328 Interactive v1.0.0, 6 December 2026. For the Facility Security Officer
or other preparer of an SF 328, *Certificate Pertaining to Foreign Interests*
(Rev. 7/2026).

> **Drafting aid only.** Not affiliated with, endorsed by or approved by DCSA
> or any U.S. Government agency. The SF 328 and its instructions control, and
> DCSA decides whether an organization is under foreign ownership, control or
> influence (FOCI). A filled SF 328 is CUI (PROPIN, FEDCON). The tool is not
> accredited for classified processing.

---

## 1. Opening it

Save `SF328_Interactive_vX.Y.Z.HTM` somewhere you will find it again and open
it in **Chrome or Edge**. Nothing is installed. Keep opening the same file from
the same place: your records live in that browser's storage for that file.

The demonstration build (`_DEMO.HTM`, or the project's web page) opens with
four fictitious records to try things on. Do not prepare a real SF 328 in it.

## 2. The dashboard

Each SF 328 you prepare is a **record**. The dashboard lists them, newest
first, with:

- the status: **Draft**, **Signed**, **Submitted** or **Superseded**;
- the CAGE code and why the form is being submitted;
- the count of open errors and warnings;
- **Annual certification due** from 45 days before a submitted SF 328 is a
  year old, and **overdue** after that, until you start the next submission
  from it.

| Button | What it does |
|---|---|
| **+ New SF 328** | Starts a blank record |
| **Open** | Opens a record |
| **Start next submission** | Starts a new record from this one's facts (see section 7) |
| **Back up** | Saves this one record to a JSON file |
| **Delete** | Removes the record from this browser, after asking |
| **Full backup** | Saves every record to one JSON file |
| **Import backup…** | Reads a backup file back in (see section 8) |

The search box matches name, CAGE code, status and submission reason.

## 3. Filling in the form

The form has seven steps, listed on the left with a count of the open errors
in each. **Back** and **Next** move between them; **Settings → Form layout →
One page** shows them all at once.

1. **Organization**: legal name, CAGE code, type, fiscal year end, address,
   nature of the business, why this SF 328 is being submitted, and whether it
   is a consolidated form covering subsidiaries or divisions. For a material
   change, say what changed; for an annual certification, confirm the earlier
   answers are unchanged.
2. **Ownership and control**: Questions 1 to 4.
3. **Arrangements, debt, revenue**: Questions 5 to 7.
4. **Positions and other factors**: Questions 8 and 9.
5. **Remarks**: your own remarks, and a preview of the full Remarks as they
   will print.
6. **Certification**: the authorized representative, the witness, and the
   dates.
7. **Review and export**.

### Answering a question

Each question takes **Yes**, **No** or **Not sure**. Not sure is for while you
find out: it leaves both boxes empty on the form, and the record cannot be
signed until every answer is Yes or No.

Below each question is what the instructions ask you to support it with, as
**supporting items**. Cover each item that applies in one of three ways:

- **A table.** Questions 1 to 7 have tables (foreign owners, foreign interests
  the organization owns, foreign persons in management, control rights,
  arrangements, debt, revenue sources) and Question 8 lists the people it
  names. A table's rows print in Remarks.
- **A supporting document.** **+ Add supporting document** records a document
  you will attach (title, date, and which items it covers).
- **Addressed.** Tick **Addressed in Remarks or an attachment** when you have
  covered the item some other way.

Some items apply to any answer. Question 4's item (a), the governing documents,
is one: the form needs it whether Question 4 is Yes or No.

### Remarks

Remarks is the only box on the form that grows. It prints your own remarks
first, then, unless you turn them off on the Remarks step, a statement for
each question and its table rows, in form order. What the preview shows is
exactly what goes into the PDF.

The other boxes are a fixed size. If something you typed looks too long for
its box, the cross-checks warn you; the limits are estimates, so check the
export in Acrobat.

## 4. Cross-checks

The panel on the right compares your answers with what you entered and with
the form's instructions. There are three kinds of finding:

- **Errors**: the form contradicts itself or is missing something it needs.
  Examples: a foreign owner of 5% or more with Question 1 answered No; a
  supporting item that applies and is not covered; no authorized
  representative.
- **Warnings**: something that is often a mistake but can be right. Read it,
  and if it is right for your organization, choose **Mark reviewed…** and say
  why. The note stays with the record and prints on the worksheet; **Reopen**
  puts the warning back.
- **Notes**: information only.

Each finding gives the reason and the instruction it comes from. **Go to it**
takes you to the field. Errors cannot be marked reviewed: fix them.

The full list of rules is in the rule catalog,
[SF328_Rule_Catalog.md](SF328_Rule_Catalog.md).

## 5. Review and export

The **Review and export** step shows every answer, the status, the audit trail
and these buttons:

- **Export official SF 328 (PDF)** writes the official DCSA form with your
  answers filled in. The file is named
  `SF328_<organization>_<CAGE>_<date>.pdf`, with the day you export. With
  errors still open, the tool asks first: **Export as draft** adds `_DRAFT`
  to the name (the official form has no draft watermark to switch on), and
  **Go back** exports nothing.
- **Statement: *name*** (when Question 8 is Yes) exports the Statement of
  Full Disclosure, pages 7 and 8, for one person, with the certificate left
  blank. The full export above already carries the first person listed; use
  these buttons for each of the others.
- **Print preparer's worksheet** prints the answers, every supporting item and
  what covers it, the documents, the open and reviewed findings, and Remarks as
  they will print, with a CUI banner top and bottom.
- **Back up this record**.

### Opening the export

The export is the official dynamic (XFA) SF 328. **Open it in Adobe Acrobat or
Acrobat Reader.** Browsers and most other PDF viewers show only a "Please
wait" page for this kind of form; that is the form, not a fault in the file.
Acrobat Reader will say typed changes cannot be saved. That is expected: every
answer is already filled in. Print it, or sign it in Acrobat.

The export is CUI. Mark, store and send it under your CUI procedures.

## 6. Signing and submitting

On the Review step:

- **Mark signed…** is refused while any error is open: a signed SF 328 is
  certified under 18 U.S.C. § 1001. If the Certification step has no date
  certified, it asks for the date the representative signed.
- **Reopen as draft** returns a signed record to draft.
- **Mark submitted…** asks for the date it went in. The date cannot be in the
  future or before the signing date. A submitted record is locked.

The tool records these events; it does not sign or submit anything for you.

## 7. The next submission

**Start next submission** (on the dashboard or the Review step) asks why:
material change, new excluded parent, mitigation agreement renewal, annual
certification, or another request from the CSA. It then starts a new draft
with the earlier record's facts: answers, tables, documents and people. It
does not copy what happened to the earlier form: the signing and witness
details, the submission date and the audit trail stay with it.

When the new one is marked submitted, the earlier one becomes **Superseded**.

## 8. Backups

Records are kept only in this browser, for this file, on this computer.
Clearing the browser's site data deletes them. **Take a Full backup** before
you clear your browser, change computers, or move to a new version of the
tool.

A backup is a JSON file. It is **CUI and unencrypted**: store it as you would
the SF 328 itself.

**Import backup…** checks the file first. It refuses a file that is not a
backup, whose record count is wrong, or whose contents were changed after it
was made, before anything is imported. It then tells you what it will do and
asks:

- records you do not have are added;
- a record newer in the backup than yours replaces yours;
- a record the same age or older than yours is left alone.

The integrity check catches damage and hand edits. It is not a signature:
import only backups you made or received through a channel you trust.

## 9. Settings

- **Theme**: Light or Dark.
- **Form layout**: Step by step, or One page.
- **About this build**: the release, the form edition, the SHA-256 of the
  embedded form, the number of rules, and where records are stored.

## 10. Where the data goes

Nowhere. A Content-Security-Policy in the file blocks every network request,
so the browser itself enforces that nothing is sent. Records are kept in the
browser's IndexedDB storage for this file, or in its local storage if
IndexedDB is unavailable; your theme and layout choices are kept in local
storage. Files leave the browser only when you press an export, print or backup
button.
