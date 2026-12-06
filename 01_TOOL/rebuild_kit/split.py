#!/usr/bin/env python3
"""Split the single-file tool into independently sourceable parts.

    01_pdflib.js           pdf-lib 1.17.1, the third-party library
    02_sf328_xfa.b64       the official SF 328, decrypted, base64
    03_application.html    everything else: the code to review

The release is built by putting the first two into placeholders in the third
(01_TOOL/build_release.py). This undoes that, from the shipped file alone, so
a reviewer who was handed only the .HTM can still separate what the author
wrote from what was borrowed. rebuild.py puts the parts back together and
checks the result is byte-identical.

This directory is handed to reviewers on its own, so nothing here imports
anything from 01_TOOL. The dependency runs the other way: make_build_facts.py,
verify_pdflib.py and the CI checks load this module rather than keep their own
copy of either rule below.

Usage:
    python split.py                     split the newest build into parts/
    python split.py OUT                 ... into OUT/
    python split.py BUILD.HTM [OUT]     split a named build
"""
import base64
import glob
import hashlib
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOOL = os.path.dirname(HERE)


def newest_build(where):
    """The shipped build, discovered rather than named.

    Naming it would be a manual step, and a manual step is how a manifest
    falls behind the file it describes. Sorted on the version NUMBER, not the
    filename: a text sort puts v1.9.0 above v1.10.0.
    """
    found = [f for f in glob.glob(os.path.join(where, "SF328_Interactive_v*.HTM"))
             if "DEMO" not in os.path.basename(f).upper()]

    def vnum(p):
        m = re.search(r"_v(\d+)\.(\d+)\.(\d+)\.HTM$", os.path.basename(p), re.I)
        return tuple(int(x) for x in m.groups()) if m else (-1,)

    found = [f for f in found if vnum(f) != (-1,)]
    if not found:
        sys.exit("no SF328_Interactive_vX.Y.Z.HTM found in %s" % where)
    return max(found, key=vnum)


def _sha(b):
    return hashlib.sha256(b if isinstance(b, bytes) else b.encode("utf-8")).hexdigest()


def split(src, out):
    """Write the parts to OUT and return the manifest."""
    os.makedirs(out, exist_ok=True)
    raw = io.open(src, "rb").read()
    s = raw.decode("utf-8")
    man = {"source": os.path.basename(src), "sha256": _sha(raw), "parts": {}}

    def emit(name, text, note, binary=None):
        # Written as UTF-8 bytes, not in text mode: Windows would otherwise
        # turn \n into \r\n and the round-trip would fail on a genuine file.
        io.open(os.path.join(out, name), "wb").write(text.encode("utf-8"))
        man["parts"][name] = {"chars": len(text), "sha256": _sha(text), "note": note}
        if binary is not None:
            man["parts"][name]["decoded_sha256"] = _sha(binary)
            man["parts"][name]["decoded_bytes"] = len(binary)

    # 1. pdf-lib. Its own source-map comment identifies the block. Taken
    #    verbatim, edges and all: rebuild.py substitutes this file's exact
    #    contents back, so trimming it would break the byte-identical claim.
    blocks = list(re.finditer(r"<script\b[^>]*>((?:(?!</script>).)*?pdf-lib\.min\.js\.map(?:(?!</script>).)*)</script>", s, re.S))
    if len(blocks) != 1:
        sys.exit("expected one pdf-lib block, found %d" % len(blocks))
    m = blocks[0]
    emit("01_pdflib.js", m.group(1),
         "Third-party MIT library, pdf-lib 1.17.1. verify_pdflib.py compares it with the npm release.")
    s = s[:m.start(1)] + "@@PDFLIB@@" + s[m.end(1):]

    # 2. The form. One constant, assigned once; a second match would mean the
    #    build is not what this kit understands, and guessing is worse than
    #    stopping.
    forms = list(re.finditer(r'SF328_XFA_B64="([A-Za-z0-9+/=]+)"', s))
    if len(forms) != 1:
        sys.exit("expected one SF328_XFA_B64 payload, found %d" % len(forms))
    m = forms[0]
    b64 = m.group(1)
    emit("02_sf328_xfa.b64", b64,
         "SF 328 (Rev. 7/2026) from dcsa.mil, decrypted only (empty user password), base64. "
         "official_form/prepare_official_form.py reproduces it from your own download.",
         base64.b64decode(b64))
    s = s[:m.start(1)] + "@@SF328_XFA_B64@@" + s[m.end(1):]

    # 3. Everything else.
    emit("03_application.html", s, "Application code, markup and CSS. THIS is the part to review.")
    with io.open(os.path.join(out, "manifest.json"), "w", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(man, indent=2) + "\n")
    return man


def report(man, out):
    print("split into %s/" % out)
    for k, v in man["parts"].items():
        print("  %-22s %9d chars  sha256 %s" % (k, v["chars"], v["sha256"][:16] + "..."))
    print("  original sha256:", man["sha256"])


if __name__ == "__main__":
    args = sys.argv[1:]
    src = args.pop(0) if args and args[0].upper().endswith(".HTM") else None
    out = args[0] if args else "parts"
    report(split(src or newest_build(TOOL), out), out)
