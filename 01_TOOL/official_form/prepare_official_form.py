#!/usr/bin/env python3
"""Turn the official SF 328 download into the base the tool fills.

DCSA publishes the SF 328 (Rev. 7/2026, "Updated 20260708") as a dynamic XFA
form that is encrypted with an EMPTY user password. Anyone can open it; the
encryption only carries permission flags. pdf-lib cannot write into an
encrypted file -- the XFA streams it would replace are themselves encrypted --
so the tool embeds a decrypted copy instead.

Nothing else is changed here. The XFA template, the page placeholder, the
structure tree and the Adobe usage-rights seal (/Perms) are kept exactly as the
Government shipped them. The seal is removed only at export time, by the same
code that writes the data, because a filled copy no longer matches it and
Adobe would otherwise disable signing.

A reviewer does not have to trust the embedded copy:

    1. download the form yourself from dcsa.mil (link in README.md)
    2. compare its SHA-256 with OFFICIAL_SHA256 below
    3. run this script and compare the output with the decoded hash in
       BUILD_FACTS.md

Step 3 needs the same pypdf version (PYPDF_VERSION below). pypdf decides how
the cross-reference table and object order are written, so a different version
can produce different bytes from the same input. The script refuses to run
with another version rather than produce a hash that cannot match.

Usage:
    python prepare_official_form.py [INPUT.pdf] [OUTPUT.pdf]
"""
import hashlib
import os
import sys

# The Government file this project was built from. Changing it is a deliberate
# act (a new form revision) and should fail here until someone looks.
OFFICIAL_SHA256 = "6ba83c447c0f926caa1eb9be09058f180f6adf27ed72f6f148d64908bb68a3ab"
OFFICIAL_BYTES = 57143
PYPDF_VERSION = "6.0.0"

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_IN = os.path.join(HERE, "sf-328 (Aug 2026).pdf")
DEFAULT_OUT = os.path.join(HERE, "sf328_base_unlocked.pdf")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def prepare(src, dst):
    import pypdf

    if pypdf.__version__ != PYPDF_VERSION:
        sys.exit("pypdf %s is required for a reproducible output (found %s)"
                 % (PYPDF_VERSION, pypdf.__version__))
    raw = open(src, "rb").read()
    if sha256(raw) != OFFICIAL_SHA256 or len(raw) != OFFICIAL_BYTES:
        sys.exit("input is not the official SF 328 (Aug 2026) this build was made from:\n"
                 "  got      %s (%d bytes)\n  expected %s (%d bytes)"
                 % (sha256(raw), len(raw), OFFICIAL_SHA256, OFFICIAL_BYTES))

    reader = pypdf.PdfReader(src)
    if reader.is_encrypted and not reader.decrypt(""):
        sys.exit("could not open the form with an empty password")
    acro = reader.trailer["/Root"]["/AcroForm"]
    if "/XFA" not in acro:
        sys.exit("the form has no XFA packets; this is not the dynamic SF 328")

    writer = pypdf.PdfWriter(clone_from=reader)
    # The header pypdf would write (1.3) understates what the file needs:
    # the XFA config asks for PDF 1.7 with Adobe extension level 8.
    writer.pdf_header = b"%PDF-1.7"
    # A fixed /ID keeps the output reproducible. pypdf otherwise derives one
    # from the clock, and two honest runs would never produce the same hash.
    fixed = pypdf.generic.ByteStringObject(bytes.fromhex(OFFICIAL_SHA256[:32]))
    writer._ID = pypdf.generic.ArrayObject([fixed, fixed])
    with open(dst, "wb") as fh:
        writer.write(fh)

    out = open(dst, "rb").read()
    check = pypdf.PdfReader(dst)
    if check.is_encrypted:
        sys.exit("output is still encrypted")
    if "/XFA" not in check.trailer["/Root"]["/AcroForm"]:
        sys.exit("output lost its XFA packets")
    return out


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_IN
    dst = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_OUT
    out = prepare(src, dst)
    print("official : %s" % OFFICIAL_SHA256)
    print("unlocked : %s (%d bytes)" % (sha256(out), len(out)))
    print("written  : %s" % dst)
