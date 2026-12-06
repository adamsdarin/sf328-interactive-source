#!/usr/bin/env python3
"""Check the exported SF 328 PDFs with a second, independent PDF parser.

sf328_regression.js exports two PDFs through the tool's own Export buttons
and leaves them in .test_out/. That suite reads them back with pdf-lib, the
same library that wrote them, so a pdf-lib bug could hide in both directions.
This script reads them with pypdf instead, and compares them with the
Government's original encrypted download rather than the tool's decrypted
copy, so the decryption step is checked as well.

Run sf328_regression.js first. Exit code 1 on any failure.
"""
import os
import re
import sys
import xml.etree.ElementTree as ET

import pypdf

HERE = os.path.dirname(os.path.abspath(__file__))
OFFICIAL = os.path.join(HERE, "official_form", "sf-328 (Aug 2026).pdf")
FULL = os.path.join(HERE, ".test_out", "sf328_full.pdf")
STATEMENT = os.path.join(HERE, ".test_out", "sf328_statement2.pdf")
XFA_NS = "{http://www.xfa.org/schema/xfa-data/1.0/}"

passed = failed = 0


def check(name, cond, detail=""):
    global passed, failed
    if cond:
        passed += 1
        print("  PASS  " + name)
    else:
        failed += 1
        print("  FAIL  " + name + ("  -> " + str(detail) if detail else ""))


def open_pdf(path):
    reader = pypdf.PdfReader(path)
    if reader.is_encrypted:
        reader.decrypt("")
    return reader


def packets(reader):
    """XFA packets as an ordered list of (name, decoded bytes)."""
    xfa = reader.trailer["/Root"]["/AcroForm"]["/XFA"]
    return [(str(xfa[i]), xfa[i + 1].get_object().get_data()) for i in range(0, len(xfa) - 1, 2)]


def shape(xml_bytes):
    out = []

    def walk(el, depth):
        for child in el:
            out.append("%d:%s[%s]" % (depth, child.tag, child.get(XFA_NS + "dataNode", "")))
            walk(child, depth + 1)

    root = ET.fromstring(xml_bytes)
    out.append("0:" + root.tag)
    walk(root, 1)
    return out


def values(xml_bytes):
    """Leaf text by element name. Every leaf name on the SF 328 is unique."""
    root = ET.fromstring(xml_bytes)
    return {el.tag: (el.text or "") for el in root.iter() if len(el) == 0}


def main():
    for p in (FULL, STATEMENT):
        if not os.path.exists(p):
            sys.exit("missing %s: run sf328_regression.js first" % os.path.relpath(p, HERE))

    official = open_pdf(OFFICIAL)
    off_packets = packets(official)
    off = dict(off_packets)
    blank_shape = shape(off["datasets"])

    print("\n### Official SF 328 export (%s)" % os.path.basename(FULL))
    full = pypdf.PdfReader(FULL)
    check("export opens without a password", not full.is_encrypted)
    root = full.trailer["/Root"]
    check("usage-rights seal removed", "/Perms" not in root)
    check("NeedsRendering is set", bool(root["/AcroForm"].get("/NeedsRendering")))
    check("same page count as the official form", len(full.pages) == len(official.pages),
          (len(full.pages), len(official.pages)))
    got = packets(full)
    check("same XFA packets in the same order", [n for n, _ in got] == [n for n, _ in off_packets],
          [n for n, _ in got])
    changed = [n for n, b in got if n != "datasets" and b != off.get(n)]
    check("every packet but datasets matches the Government's file", not changed, changed)
    ds = dict(got)["datasets"]
    check("datasets has the blank form's exact structure", shape(ds) == blank_shape)
    v = values(ds)
    boxes = {"1a": "yes", "2": "no", "3": "no", "4": "yes", "5": "yes", "6": "no",
             "7a": "no", "7b": "no", "8": "yes", "9": "no"}
    wrong = [k for k, a in boxes.items()
             if v.get("yes" + k) != ("1" if a == "yes" else "0") or v.get("no" + k) != ("1" if a == "no" else "0")]
    check("Yes/No boxes match the fixture's answers", not wrong, wrong)
    check("contractor name", v.get("ContractorName") == "Example Systems LLC", v.get("ContractorName"))
    check("representative name and title", v.get("NameTitleAuthContRep") == "Jordan Smith, President",
          v.get("NameTitleAuthContRep"))
    check("dates are YYYYMMDD and the witness date matches",
          bool(re.fullmatch(r"\d{8}", v.get("DateCertified", ""))) and v.get("signedDate") == v.get("DateCertified"),
          (v.get("DateCertified"), v.get("signedDate")))
    rm = v.get("SECTION23", "")
    check("Remarks start with the preparer's text",
          rm.startswith("Prepared for the initial facility clearance."), rm[:80])
    check("Remarks carry the Question 1 statement", "QUESTION 1 – YES." in rm)
    check("Remarks keep their line breaks", "\nForeign owners:\n(1) Northwind Holdings GmbH" in rm)
    check("statement page 7: first person", v.get("name") == "Alex Doe" and v.get("foreign") == "Northwind Holdings GmbH",
          (v.get("name"), v.get("foreign")))
    check("statement page 8: legal name and CAGE",
          v.get("legal") == "Example Systems LLC" and v.get("cage") == "1EXM5", (v.get("legal"), v.get("cage")))

    print("\n### Separate Statement of Full Disclosure (%s)" % os.path.basename(STATEMENT))
    st = pypdf.PdfReader(STATEMENT)
    sp = dict(packets(st))
    sv = values(sp["datasets"])
    check("statement export keeps the blank structure", shape(sp["datasets"]) == blank_shape)
    check("statement names the second person", sv.get("name") == "Sam Roe", sv.get("name"))
    check("statement leaves the certificate blank",
          sv.get("SECTION23") == "" and sv.get("ContractorName") == "" and sv.get("yes1a") == "0" and sv.get("no1a") == "0")
    check("statement template untouched", sp["template"] == off["template"])

    print("\n  PASS %d   FAIL %d" % (passed, failed))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
