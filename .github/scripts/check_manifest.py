#!/usr/bin/env python3
"""Fail when the published facts no longer describe the build.

A reviewer following VERIFY.md compares hashes. If a committed document is
stale, the genuine file fails that comparison and the reviewer cannot tell a
stale document from a tampered file, which is the worst outcome a document
meant to establish trust can have. Checked here:

  1. rebuild_kit/manifest.json equals what split.py derives from the build now.
  2. The parts reassemble into the build byte for byte.
  3. BUILD_FACTS.md carries this build's name, size, hash, release and the
     assertion count from TEST_RESULT.txt, which was recorded on this build.
  4. The filename, RELEASE_VERSION, <title>, header label and every literal
     release string in the file name the same version.

BUILD_FACTS.md is compared field by field rather than regenerated and diffed,
because it stamps its own generation date.
"""
import hashlib
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOOL = os.path.join(ROOT, "01_TOOL")
KIT = os.path.join(TOOL, "rebuild_kit")

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", os.path.join(KIT, "split.py"))
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)

problems = []
build = split.newest_build(TOOL)
name = os.path.basename(build)
raw = io.open(build, "rb").read()
text = raw.decode("utf-8")
build_sha = hashlib.sha256(raw).hexdigest()
print("build: %s  (%d bytes, sha256 %s)" % (name, len(raw), build_sha))

# 1 and 2. manifest and round-trip
with tempfile.TemporaryDirectory() as tmp:
    fresh = split.split(build, tmp)
    path = os.path.join(KIT, "manifest.json")
    if not os.path.exists(path):
        problems.append("rebuild_kit/manifest.json is missing")
    else:
        committed = json.load(io.open(path, encoding="utf-8"))
        if committed != fresh:
            problems.append("manifest.json describes %r; the build is %r -- run 01_TOOL/make_build_facts.py"
                            % (committed.get("source"), fresh.get("source")))
            for k in sorted(set(committed.get("parts", {})) | set(fresh.get("parts", {}))):
                a = committed.get("parts", {}).get(k, {}).get("sha256")
                b = fresh.get("parts", {}).get(k, {}).get("sha256")
                if a != b:
                    problems.append("  part %s: manifest %s / actual %s" % (k, (a or "absent")[:16], (b or "absent")[:16]))
        else:
            print("manifest.json   : matches the build")
    out = os.path.join(tmp, "REBUILT.HTM")
    r = subprocess.run([sys.executable, os.path.join(KIT, "rebuild.py"), tmp, out], capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(out):
        problems.append("rebuild.py failed:\n" + (r.stderr or r.stdout)[:1500])
    elif hashlib.sha256(io.open(out, "rb").read()).hexdigest() != build_sha:
        problems.append("the rebuilt file is not byte-identical to the build")
    else:
        print("round-trip      : byte-identical")

# 3. BUILD_FACTS.md
release = re.search(r"const RELEASE_VERSION='([^']+)';", text)
facts_path = os.path.join(ROOT, "BUILD_FACTS.md")
if not os.path.exists(facts_path):
    problems.append("BUILD_FACTS.md is missing -- run 01_TOOL/make_build_facts.py")
else:
    facts = io.open(facts_path, encoding="utf-8").read()
    for label, want in (("file", "| **File** | `%s` |" % name),
                        ("SHA-256", "| **SHA-256** | `%s` |" % build_sha),
                        ("size", "| **Size** | {:,} bytes |".format(len(raw))),
                        ("release", "| **Release** | `%s` |" % (release.group(1) if release else "?"))):
        if want not in facts:
            problems.append("BUILD_FACTS.md has the wrong %s -- run 01_TOOL/make_build_facts.py" % label)
    row = re.search(r"\|\s*\*\*Regression assertions\*\*\s*\|([^|\n]*)\|", facts)
    recorded = io.open(os.path.join(TOOL, "TEST_RESULT.txt"), encoding="utf-8").read() \
        if os.path.exists(os.path.join(TOOL, "TEST_RESULT.txt")) else ""
    tested = re.search(r"(?m)^BUILD_SHA256 ([a-f0-9]{64})$", recorded)
    tally = re.search(r"PASS\s+(\d+)\s+FAIL\s+(\d+)\s*$", recorded)
    if not tested or tested.group(1) != build_sha:
        problems.append("TEST_RESULT.txt was not recorded against this build")
    if not tally or tally.group(2) != "0":
        problems.append("TEST_RESULT.txt has no passing run")
    elif not row or row.group(1).strip() != tally.group(1):
        problems.append("BUILD_FACTS.md assertion count disagrees with TEST_RESULT.txt")
    if not [p for p in problems if "BUILD_FACTS" in p or "TEST_RESULT" in p]:
        print("BUILD_FACTS.md  : matches the build and its test run")

# 4. release identity
file_ver = re.search(r"_v(\d+\.\d+\.\d+)\.HTM$", name, re.I)
title = re.search(r"<title>SF328 Interactive v(\d+\.\d+\.\d+)</title>", text)
label = re.search(r'<small id="relLabel">v(\d+\.\d+\.\d+)</small>', text)
literals = sorted(set(re.findall(r"SF328 Interactive v(\d+\.\d+\.\d+)", text)))
want = release.group(1) if release else None
identity = []
if not want:
    identity.append("the build has no RELEASE_VERSION constant")
else:
    if not file_ver or file_ver.group(1) != want:
        identity.append("RELEASE_VERSION %s disagrees with the filename %s" % (want, name))
    if not title or title.group(1) != want:
        identity.append("<title> does not name v%s" % want)
    if not label or label.group(1) != want:
        identity.append("the header label does not name v%s" % want)
    if literals != [want]:
        identity.append("release strings in the file name %s; only %s is allowed" % (", ".join(literals) or "nothing", want))
if identity:
    problems.extend(identity)
else:
    print("release identity: filename, RELEASE_VERSION, title and header agree (v%s)" % want)

print("")
if problems:
    print("RESULT: published facts do not describe the build\n")
    for p in problems:
        print("  - " + p)
    print("\nRegenerate before shipping:\n    cd 01_TOOL && node sf328_regression.js > TEST_RESULT.txt && python make_build_facts.py")
    sys.exit(1)
print("RESULT: manifest, BUILD_FACTS.md and the build all agree")
