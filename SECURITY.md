# Security

## Reporting

Use **GitHub → Security → Report a vulnerability** (private disclosure), or
open a public issue if the finding is not sensitive.

This is a personal project maintained by one person. There is no SLA and no
bounty. Expect a first response within a couple of weeks. If something is
genuinely urgent, say so in the title.

## Scope

**In scope**: the application code in `01_TOOL/`:

- anything that causes the tool to make a network request;
- injection of attacker-controlled content into the page or into an exported
  PDF, including through an imported backup file;
- data written anywhere but the browser's own storage for this file, or the
  files you choose to download;
- cross-check logic that lets a record be marked signed, or exported without
  `_DRAFT`, while an answer contradicts what was entered or a required
  supporting item is missing;
- an export that changes any part of DCSA's form other than its data;
- anything in the documented provenance that is **wrong**; see
  [VERIFY.md](VERIFY.md). Documentation that overstates what can be verified
  is a security finding here, not a typo.

**Out of scope:**

- The behaviour of `pdf-lib`. Report those upstream at
  <https://github.com/Hopding/pdf-lib>. That the library is embedded rather
  than linked is a deliberate, documented decision; see
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- The SF 328 itself, its instructions, and DCSA's decisions about foreign
  ownership, control or influence.
- How Adobe Acrobat or any other viewer renders the exported form.
- "The HTML file is very large," "it contains base64," or "it contains
  minified JavaScript." All three are true, and all three are explained and
  independently verifiable in [VERIFY.md](VERIFY.md). Work through that first;
  if it does not resolve your concern, the gap in *it* is the finding.
- Anything that requires an attacker to already have write access to the
  user's filesystem or browser profile.

## Threat model, stated plainly

The tool is a static HTML file run locally in the user's own browser. It has
no server, no accounts, no authentication and no network calls. There is no
multi-user boundary to breach and no session to hijack.

So the realistic risks are narrow, and worth naming:

1. **Supply chain.** The file you run should be the file that was built from
   the source you can read. Release assets carry signed build provenance; see
   [VERIFY.md § 1](VERIFY.md#1-the-file-you-downloaded-is-the-file-described-here).
   This is the risk that actually matters.
2. **Untrusted input.** A backup file may come from someone else. It is parsed
   as JSON, checked, and shown as a summary you must confirm before anything
   is imported. In scope, above.
3. **Correctness.** An SF 328 that understates foreign ownership or control
   does more harm than most memory-safety bugs would. A cross-check that stays
   silent when it should not is treated here as a security issue, not merely a
   defect.

## What is deliberately not defended against

- **The contents of your browser's storage.** Records are saved to IndexedDB
  on your own machine, in the clear. Anyone with access to that browser
  profile can read them. That is a property of the design, not a bug. A filled
  SF 328 is CUI (PROPIN, FEDCON): use the tool only on a machine and profile
  approved for that.
- **A forged backup.** The SHA-256 in a backup detects a file that was damaged
  or edited by hand after it was made. It is a checksum, not a signature:
  anyone who changes the records can recompute it. Import only backups you
  made yourself or received through a channel you trust.
- **Exports once they leave the tool.** The exported PDF is an ordinary file.
  Mark, store and transmit it under your CUI procedures.
- **This tool is not accredited for classified processing.** Nothing about
  its construction makes it suitable for that, and no report will change it.
