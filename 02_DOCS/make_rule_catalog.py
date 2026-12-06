#!/usr/bin/env python3
"""Generate the reviewable rule catalog from the shipped build.

Every cross-check the tool runs is a claim about the SF 328 and its
instructions. The residual risk is not a missing rule but an enforced rule
that is wrong, and only a person reading the claims against the form and its
instructions finds those. That is an FSO's judgement, not an engineer's; this
catalog exists so it can be made without reading JavaScript.

It is derived from the build on every run (dump_rules.js loads the file and
reads RULES and QUESTIONS), never kept by hand, so it cannot say something the
build does not do. check_documentation.py regenerates it and fails if the
committed copy differs.

Usage:  python 02_DOCS/make_rule_catalog.py [--check]
"""
import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "02_DOCS" / "SF328_Rule_Catalog.md"
DUMP = ROOT / "02_DOCS" / "dump_rules.js"

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", ROOT / "01_TOOL/rebuild_kit/split.py")
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)

SEV = {"error": "Error", "warn": "Warning", "info": "Note"}
SEV_ORDER = {"error": 0, "warn": 1, "info": 2}


def cell(s):
    """Markdown table cells cannot hold a pipe or a line break."""
    return str(s).replace("|", "\\|").replace("\n", " ").strip()


def dump(build):
    r = subprocess.run(["node", str(DUMP), str(build)], capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit("dump_rules.js failed (is jsdom installed? npm ci --ignore-scripts):\n" + r.stderr[-1500:])
    return json.loads(r.stdout)


def build_doc():
    build = Path(split.newest_build(ROOT / "01_TOOL"))
    d = dump(build)
    rules = d["rules"]
    ids = [r["id"] for r in rules]
    if len(set(ids)) != len(ids):
        raise SystemExit("duplicate rule ids in the build: %s" % sorted(i for i in ids if ids.count(i) > 1))
    count = {k: sum(1 for r in rules if r["sev"] == k) for k in SEV}
    if sum(count.values()) != len(rules):
        raise SystemExit("a rule has a severity this catalog does not know: %s"
                         % sorted({r["sev"] for r in rules} - set(SEV)))

    L = []
    L.append("# SF328 Interactive v%s: rule catalog" % d["release"])
    L.append("")
    L.append("Generated from `%s` by `02_DOCS/make_rule_catalog.py`. Do not edit by hand;"
             " CI fails if this file and the build disagree." % build.name)
    L.append("")
    L.append("Form: %s. %d rules: %d errors, %d warnings, %d notes."
             % (d["edition"], len(rules), count["error"], count["warn"], count["info"]))
    L.append("")
    L.append("- **Error**: the record cannot be marked signed, and an export is named `_DRAFT`.")
    L.append("- **Warning**: shown until fixed or marked reviewed with a note, which is kept on the record.")
    L.append("- **Note**: information only.")
    L.append("")
    L.append("Each rule's reason and reference are the text the tool shows beside the finding."
             " Read them against the SF 328 and its instructions; a rule that says more than its"
             " reference supports is a defect, even though nothing fails.")
    L.append("")

    areas = []
    for r in rules:
        if r["area"] not in areas:
            areas.append(r["area"])
    L.append("## Rules")
    for area in areas:
        L.append("")
        L.append("### " + area)
        L.append("")
        L.append("| ID | Severity | Rule | Why | Reference |")
        L.append("|---|---|---|---|---|")
        for r in sorted((x for x in rules if x["area"] == area), key=lambda x: (SEV_ORDER[x["sev"]], x["id"])):
            L.append("| %s | %s | %s | %s | %s |" % (r["id"], SEV[r["sev"]], cell(r["title"]), cell(r["why"]), cell(r["ref"])))

    L.append("")
    L.append("## Supporting items each question asks for")
    L.append("")
    L.append("ANS-04 (warning) and ANS-05 (error) check these. An item is addressed by a linked"
             " document, by a complete table in the tool, or by ticking Addressed. Items marked"
             " *any answer* are asked for whatever the answer is.")
    for q in d["questions"]:
        L.append("")
        L.append("### Question %s: %s" % (q["n"], q["title"]))
        L.append("")
        L.append("| Item | Short name | Asked for | When |")
        L.append("|---|---|---|---|")
        for it in q["items"]:
            when = "*any answer*" if it["when"] == "any" else "a Yes"
            if it["cond"]:
                when += ", " + it["cond"]
            L.append("| %s | %s | %s | %s |" % (it["id"], cell(it["short"]), cell(it["text"]), cell(when)))
    return "\n".join(L) + "\n"


def main():
    doc = build_doc()
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != doc:
            print("RULE CATALOG: does not match the build; run python 02_DOCS/make_rule_catalog.py")
            return 1
        print("RULE CATALOG: PASS (matches the build)")
        return 0
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(doc)
    print("wrote " + os.path.relpath(OUT, ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
