#!/usr/bin/env python3
"""Write BUILD_FACTS.md and rebuild_kit/manifest.json from the shipped build.

Run after every release build, once TEST_RESULT.txt holds a passing run of
that exact build:

    node sf328_regression.js > TEST_RESULT.txt
    python make_build_facts.py

Nobody retypes a hash, a size or an assertion count, so nobody gets one wrong.
Every number below is read from the build, from a test run of it, or from the
one script that owns it; none is written here.
"""
import datetime
import hashlib
import importlib.util
import io
import os
import re
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# split.py owns which file is "the build" and how it is cut into parts. It is
# loaded, not copied, so the facts and the manifest cannot describe different
# files or publish different hashes for the same part. Bytecode is suppressed
# because rebuild_kit/ is handed to reviewers and should hold only its sources.
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location("sf328_split", os.path.join(HERE, "rebuild_kit", "split.py"))
split = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(split)


def sha(b):
    return hashlib.sha256(b if isinstance(b, bytes) else b.encode("utf-8")).hexdigest()


def const(text, name):
    m = re.search(r"const %s='([^']+)';" % name, text)
    if not m:
        sys.exit("%s not found in the build" % name)
    return m.group(1)


BUILD = split.newest_build(HERE)
raw = io.open(BUILD, "rb").read()
text = raw.decode("utf-8")
release = const(text, "RELEASE_VERSION")
edition = const(text, "FORM_EDITION")

# The assertion count comes from an actual run of this exact build, never from
# counting test declarations: a count in a security document has to be one a
# reviewer can reproduce.
res = os.path.join(HERE, "TEST_RESULT.txt")
if not os.path.exists(res):
    sys.exit("TEST_RESULT.txt is required: node sf328_regression.js > TEST_RESULT.txt")
recorded = io.open(res, encoding="utf-8").read()
tally = re.search(r"PASS\s+(\d+)\s+FAIL\s+(\d+)\s*$", recorded)
tested = re.search(r"(?m)^BUILD_SHA256 ([a-f0-9]{64})$", recorded)
if not tally or tally.group(2) != "0" or not tested or tested.group(1) != sha(raw):
    sys.exit("TEST_RESULT.txt must hold a passing run of %s (BUILD_SHA256 %s). Re-run the suite."
             % (os.path.basename(BUILD), sha(raw)))
assertions = tally.group(1)

# The Government download's hash lives in prepare_official_form.py, which
# refuses any other input; it is read from there rather than repeated here.
prep = io.open(os.path.join(HERE, "official_form", "prepare_official_form.py"), encoding="utf-8").read()
official_sha = re.search(r'OFFICIAL_SHA256 = "([0-9a-f]{64})"', prep).group(1)
official_bytes = int(re.search(r"OFFICIAL_BYTES = (\d+)", prep).group(1))

tmp = tempfile.mkdtemp(prefix="sf328_split_")
try:
    man = split.split(BUILD, tmp)
    part = lambda n: io.open(os.path.join(tmp, n), "rb").read().decode("utf-8")
    lib, b64, app = part("01_pdflib.js"), part("02_sf328_xfa.b64"), part("03_application.html")
    shutil.copyfile(os.path.join(tmp, "manifest.json"), os.path.join(HERE, "rebuild_kit", "manifest.json"))
finally:
    shutil.rmtree(tmp, ignore_errors=True)

# Application code is what sits in the script elements once the library and
# the form are taken out; markup and CSS are the rest of the application part.
u8 = lambda s: len(s.encode("utf-8"))
code = sum(u8(b) for b in re.findall(r"<script\b[^>]*>(.*?)</script>", app, re.S | re.I)
           if b != "@@PDFLIB@@") - len("@@SF328_XFA_B64@@")
markup = u8(app) - len("@@PDFLIB@@") - len("@@SF328_XFA_B64@@") - code
total = len(raw)
assert u8(lib) + len(b64) + code + markup == total, "component sizes do not add up to the file"
pct = lambda n: "%.1f%%" % (100.0 * n / total)
form = man["parts"]["02_sf328_xfa.b64"]

out = """# Build facts (generated, do not hand-edit)

Produced by `01_TOOL/make_build_facts.py` on {date}. Every value is read from
the build, from a test run of it, or from the script that owns it.

| | |
|---|---|
| **File** | `{name}` |
| **Release** | `{release}` |
| **Form** | {edition} |
| **Size** | {total:,} bytes |
| **SHA-256** | `{build_sha}` |
| **Regression assertions** | {assertions} |

## Component split

Shares are of the shipped file. The form is stored base64-encoded, which is
larger than the PDF it decodes to; both sizes are given.

| Component | In the file | Decoded | Share of file |
|---|---|---|---|
| pdf-lib 1.17.1 (MIT) | {lib:,} UTF-8 bytes | | {lib_pct} |
| SF 328, dynamic XFA, decrypted | {b64:,} chars | {form_bytes:,} bytes | {b64_pct} |
| **Application code** | **{code:,} UTF-8 bytes** | | **{code_pct}** |
| Markup and CSS | {markup:,} UTF-8 bytes | | {markup_pct} |

Not the author's code: **{borrowed}** of the file.

## Component hashes

```
pdf-lib block (as embedded)       {lib_sha}
SF328_XFA_B64 (decoded)           {form_sha}
Official download (dcsa.mil)      {official_sha}  ({official_bytes:,} bytes, encrypted)
```

The decoded form is the official download with its empty-password encryption
removed and nothing else changed; `official_form/prepare_official_form.py`
reproduces it from your own download. `rebuild_kit/verify_pdflib.py` compares
the library with the npm release.

## Regenerate

```
cd 01_TOOL
node sf328_regression.js > TEST_RESULT.txt
python make_build_facts.py
```
""".format(date=datetime.date.today().isoformat(), name=os.path.basename(BUILD), release=release, edition=edition,
           total=total, build_sha=sha(raw), assertions=assertions,
           lib=u8(lib), lib_pct=pct(u8(lib)), b64=len(b64), form_bytes=form["decoded_bytes"], b64_pct=pct(len(b64)),
           code=code, code_pct=pct(code), markup=markup, markup_pct=pct(markup), borrowed=pct(u8(lib) + len(b64)),
           lib_sha=sha(lib), form_sha=form["decoded_sha256"], official_sha=official_sha, official_bytes=official_bytes)
dst = os.path.join(ROOT, "BUILD_FACTS.md")
with io.open(dst, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(out)
print("wrote", dst)
print("wrote", os.path.join(HERE, "rebuild_kit", "manifest.json"))
print("build :", os.path.basename(BUILD), sha(raw))
if man["sha256"] != sha(raw):
    sys.exit("manifest and facts disagree on the build hash")

# Every shipped version needs a change note. Checked here because this script
# runs on every ship and already knows the version. The facts and manifest are
# left written (they are correct either way); only the exit code fails. The
# version must END at the heading's token, so "## v1.0.0-draft" does not count.
log = os.path.join(HERE, "CHANGELOG.md")
notes = io.open(log, encoding="utf-8").read() if os.path.exists(log) else ""
if not re.search(r"(?m)^##\s+v%s(?=\s|$)" % re.escape(release), notes):
    sys.exit('CHANGELOG.md has no "## v%s" entry; add it and re-run.' % release)
print("changelog: v%s entry present" % release)
