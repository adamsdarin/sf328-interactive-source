#!/usr/bin/env python3
"""Prove the embedded pdf-lib block is the unmodified published release.

The largest piece of the shipped file that the author did not write is a
third-party library. A reviewer's first question about it is not "does it
work" but "is this really pdf-lib, or pdf-lib plus something". A hash the
author publishes about their own copy cannot answer that; it only shows the
file was not changed after it was built.

This answers the real question by reducing it to a comparison with a file the
reviewer fetches from npm themselves. The expected value below is upstream's.

    npm pack pdf-lib@1.17.1 && tar xzf pdf-lib-1.17.1.tgz
    sha256sum package/dist/pdf-lib.min.js

Exit status: 0 identical, 1 mismatch, 2 could not check.
"""
import hashlib
import importlib.util
import io
import os
import re
import sys
import tempfile

# Upstream pdf-lib@1.17.1, dist/pdf-lib.min.js, as published to npm. The one
# hash in this project deliberately NOT derived from the build: deriving it
# from what is shipped would make the check circular.
UPSTREAM_SHA256 = "0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f"
UPSTREAM_BYTES = 525099
UPSTREAM_VERSION = "1.17.1"

HERE = os.path.dirname(os.path.abspath(__file__))
TOOL = os.path.dirname(HERE)


def _load_split():
    """split.py owns the rule for finding the library block; a second copy of
    that rule here would be a second answer about the same bytes. Bytecode is
    suppressed so this directory keeps only the files a reviewer reads."""
    saved = sys.dont_write_bytecode
    sys.dont_write_bytecode = True
    try:
        spec = importlib.util.spec_from_file_location("sf328_split", os.path.join(HERE, "split.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    finally:
        sys.dont_write_bytecode = saved


def normalise(block):
    """Reduce the embedded block to what upstream published.

    Exactly two differences are removed, both added by this project and
    neither touching the library: the header comment carrying the MIT notice
    (the tool is one file, so the notice has to travel inside it) and the
    whitespace at the block's edges. Nothing else is stripped; a third
    difference must fail the hash, not be massaged away.
    """
    m = re.match(r"\s*/\*.*?\*/", block, re.S)
    body = block[m.end():] if m else block
    return body.strip() + "\n"


def main(argv):
    split = _load_split()
    build = argv[1] if len(argv) > 1 else None
    if build is None:
        try:
            build = split.newest_build(TOOL)
        except SystemExit as exc:
            print("cannot locate a build: %s" % exc, file=sys.stderr)
            return 2
    if not os.path.exists(build):
        print("build not found: %s" % build, file=sys.stderr)
        return 2

    with tempfile.TemporaryDirectory() as tmp:
        split.split(build, tmp)
        block = io.open(os.path.join(tmp, "01_pdflib.js"), "rb").read().decode("utf-8")

    payload = normalise(block).encode("utf-8")
    got = hashlib.sha256(payload).hexdigest()
    ok = got == UPSTREAM_SHA256
    print("build            : %s" % os.path.basename(build))
    print("embedded block   : %d chars" % len(block))
    print("after normalising: %d bytes (upstream: %d)" % (len(payload), UPSTREAM_BYTES))
    print("sha256 embedded  : %s" % got)
    print("sha256 upstream  : %s" % UPSTREAM_SHA256)
    print("RESULT           : %s" % ("byte-identical to pdf-lib@%s dist/pdf-lib.min.js" % UPSTREAM_VERSION
                                     if ok else "MISMATCH"))
    if not ok:
        print("\nBefore treating this as tampering, check the ordinary cause: the library was", file=sys.stderr)
        print("upgraded and UPSTREAM_SHA256 here was not. 01_TOOL/CHANGELOG.md will say.", file=sys.stderr)
        print("  npm pack pdf-lib@%s && tar xzf pdf-lib-%s.tgz" % (UPSTREAM_VERSION, UPSTREAM_VERSION), file=sys.stderr)
        print("  sha256sum package/dist/pdf-lib.min.js", file=sys.stderr)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
