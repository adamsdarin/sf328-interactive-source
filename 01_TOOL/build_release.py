#!/usr/bin/env python3
"""Assemble the single-file release from its three sources.

    src/sf328_app.html                      the application (readable source)
    src/pdf-lib.block.js                    pdf-lib 1.17.1, vendored, unmodified
    official_form/sf328_base_unlocked.pdf   the official SF 328, decrypted only

The application carries two markers, @@PDFLIB@@ and @@SF328_XFA_B64@@. This
script puts the pdf-lib block in place of the first and the base64 of the form
in place of the second, and writes SF328_Interactive_v<version>.HTM.

Both embedded inputs are pinned by SHA-256. A changed pdf-lib or a different
form fails here, before it can reach a release; changing either is meant to be
a deliberate edit to this file, reviewed like any other.

The build is byte-for-byte reproducible: same inputs, same output hash. CI
rebuilds and compares, so the committed HTM cannot drift from its sources.

Usage:
    python build_release.py            write the HTM
    python build_release.py --check    rebuild in memory and fail if the
                                       committed HTM differs
"""
import base64
import hashlib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "src", "sf328_app.html")
PDFLIB = os.path.join(HERE, "src", "pdf-lib.block.js")
FORM = os.path.join(HERE, "official_form", "sf328_base_unlocked.pdf")

# pdf-lib 1.17.1 exactly as embedded in the DD-254 tool (verify_pdflib.py
# traces it back to the npm tarball), and the decrypted SF 328 Rev. 7/2026
# that official_form/prepare_official_form.py produces from the DCSA download.
PDFLIB_SHA256 = "1cd7d1f51f15de482b8e9cb7712539632a0ddefc289aa93fea9f2b145f78c9fb"
FORM_SHA256 = "6d32c58fdcaf0d9ae857a6621d84ec8a2aa107bc8a5ac1d82c1df385779b9c9e"

MARK_PDFLIB = "@@PDFLIB@@"
MARK_FORM = "@@SF328_XFA_B64@@"


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def fail(msg):
    sys.exit("build_release: " + msg)


def read_bytes(path):
    with open(path, "rb") as fh:
        return fh.read()


def version_of(app):
    m = re.search(r"const RELEASE_VERSION='(\d+\.\d+\.\d+)';", app)
    if not m:
        fail("RELEASE_VERSION not found in " + APP)
    ver = m.group(1)
    # The title and the header label are what a user sees; they have to agree
    # with the constant the code reports, or a screenshot names the wrong build.
    if "<title>SF328 Interactive v%s</title>" % ver not in app:
        fail("<title> does not say v%s" % ver)
    if '<small id="relLabel">v%s</small>' % ver not in app:
        fail("header label does not say v%s" % ver)
    return ver


def build():
    app_raw = read_bytes(APP)
    lib_raw = read_bytes(PDFLIB)
    form_raw = read_bytes(FORM)
    if sha256(lib_raw) != PDFLIB_SHA256:
        fail("pdf-lib block hash is %s, expected %s" % (sha256(lib_raw), PDFLIB_SHA256))
    if sha256(form_raw) != FORM_SHA256:
        fail("base form hash is %s, expected %s" % (sha256(form_raw), FORM_SHA256))
    if b"\r" in app_raw:
        # CRLF checkouts would change the output hash; .gitattributes pins LF.
        fail("src/sf328_app.html has CR line endings")

    app = app_raw.decode("utf-8")
    lib = lib_raw.decode("utf-8")
    for mark in (MARK_PDFLIB, MARK_FORM):
        n = app.count(mark)
        if n != 1:
            fail("%s appears %d times in the application; it must appear once" % (mark, n))
    # Anything that closes the script element early would cut pdf-lib in half
    # and run the rest of it as page markup.
    if re.search(r"</script", lib, re.I):
        fail("pdf-lib block contains a closing script tag")
    if MARK_FORM in lib:
        fail("pdf-lib block contains the form marker")

    ver = version_of(app)
    b64 = base64.b64encode(form_raw).decode("ascii")
    out = app.replace(MARK_FORM, b64, 1).replace(MARK_PDFLIB, lib, 1)
    return ver, out.encode("utf-8")


def main(argv):
    ver, data = build()
    dst = os.path.join(HERE, "SF328_Interactive_v%s.HTM" % ver)
    if "--check" in argv:
        if not os.path.exists(dst):
            fail("%s does not exist; run build_release.py" % os.path.basename(dst))
        have = read_bytes(dst)
        if have != data:
            fail("%s (%s) differs from a fresh build (%s); rebuild and commit"
                 % (os.path.basename(dst), sha256(have), sha256(data)))
        print("OK  %s matches its sources  sha256 %s" % (os.path.basename(dst), sha256(data)))
        return
    with open(dst, "wb") as fh:
        fh.write(data)
    print("wrote %s  %d bytes  sha256 %s" % (os.path.basename(dst), len(data), sha256(data)))


if __name__ == "__main__":
    main(sys.argv[1:])
