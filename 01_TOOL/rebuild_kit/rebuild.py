#!/usr/bin/env python3
"""Reassemble the tool from its parts and compare it with the manifest.

    python rebuild.py [PARTS_DIR] [OUT.HTM]

Each part is reported as unchanged or REPLACED. Replacing one on purpose is
the point of the kit: swap 01_pdflib.js for your own copy of
pdf-lib.min.js, or 02_sf328_xfa.b64 for your own decrypted download, and the
result still runs; it just stops being byte-identical, and says so.
"""
import hashlib
import io
import json
import os
import sys

IN = sys.argv[1] if len(sys.argv) > 1 else "parts"
OUT = sys.argv[2] if len(sys.argv) > 2 else "REBUILT.HTM"
man = json.load(io.open(os.path.join(IN, "manifest.json"), encoding="utf-8"))


def rd(name):
    # Bytes, decoded once: text mode would rewrite line endings on Windows.
    return io.open(os.path.join(IN, name), "rb").read().decode("utf-8")


def sha(b):
    return hashlib.sha256(b if isinstance(b, bytes) else b.encode("utf-8")).hexdigest()


for name, meta in man["parts"].items():
    got = sha(rd(name))
    print("  %-22s %s" % (name, "unchanged" if got == meta["sha256"] else "REPLACED (" + got[:16] + "...)"))

app = rd("03_application.html")
for mark in ("@@PDFLIB@@", "@@SF328_XFA_B64@@"):
    if app.count(mark) != 1:
        sys.exit("03_application.html must contain %s exactly once (found %d)" % (mark, app.count(mark)))
# Same order as build_release.py: the form first, then the library, so a
# library that happened to contain the form's marker could not capture it.
out = app.replace("@@SF328_XFA_B64@@", rd("02_sf328_xfa.b64"), 1).replace("@@PDFLIB@@", rd("01_pdflib.js"), 1)
with io.open(OUT, "wb") as fh:
    fh.write(out.encode("utf-8"))
final = sha(io.open(OUT, "rb").read())
print("\nrebuilt : %s (%d bytes)" % (OUT, os.path.getsize(OUT)))
print("sha256  :", final)
print("original:", man["sha256"])
print("RESULT  :", "byte-identical" if final == man["sha256"] else "differs (expected if you swapped a part)")
