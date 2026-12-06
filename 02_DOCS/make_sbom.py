#!/usr/bin/env python3
"""Generate the CycloneDX SBOM for the shipped build.

A supply-chain reviewer asks what is inside the file. That is already
recorded: the rebuild manifest hashes every part, and verify_pdflib.py pins the
one third-party library to its upstream release. The SBOM is derived from
those records instead of restating them, because a hand-written SBOM is a
second source of truth that goes stale without anyone noticing.

The timestamp is pinned rather than taken from the clock, so two runs give the
same bytes and check_documentation.py can compare the committed copy.

Usage:  python 02_DOCS/make_sbom.py [--check]
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "02_DOCS" / "SF328_Interactive_SBOM.cdx.json"
MANIFEST = ROOT / "01_TOOL/rebuild_kit/manifest.json"
VERIFIER = ROOT / "01_TOOL/rebuild_kit/verify_pdflib.py"
REPO = "https://github.com/adamsdarin/sf328-interactive-source"
FORM_URL = "https://www.dcsa.mil/Portals/128/Documents/CTP/FOCI/sf-328%20(Aug%202026).pdf"

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", ROOT / "01_TOOL/rebuild_kit/split.py")
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)

# Change when the SBOM's content changes materially, not on every build.
TIMESTAMP = "2026-12-06T00:00:00Z"


def py_const(src, name):
    return re.search(name + r'\s*=\s*"([^"]+)"', src).group(1)


def js_const(src, name):
    return re.search(r"const %s='([^']+)';" % name, src).group(1)


def build_doc():
    build = Path(split.newest_build(ROOT / "01_TOOL"))
    src = build.read_text(encoding="utf-8")
    release = js_const(src, "RELEASE_VERSION")
    edition = js_const(src, "FORM_EDITION")
    man = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if man["source"] != build.name:
        raise SystemExit("manifest.json describes %s, not %s; run 01_TOOL/make_build_facts.py" % (man["source"], build.name))
    ver = VERIFIER.read_text(encoding="utf-8")
    pdflib_version = py_const(ver, "UPSTREAM_VERSION")
    pdflib_sha = py_const(ver, "UPSTREAM_SHA256")
    parts = man["parts"]

    components = [
        {
            "type": "library",
            "bom-ref": "pkg:npm/pdf-lib@" + pdflib_version,
            "name": "pdf-lib",
            "version": pdflib_version,
            "purl": "pkg:npm/pdf-lib@" + pdflib_version,
            "description": ("PDF library, embedded in the single HTML file as dist/pdf-lib.min.js. "
                            "Byte-identical to the npm release; verify_pdflib.py checks it on every build."),
            "licenses": [{"license": {"id": "MIT"}}],
            "hashes": [{"alg": "SHA-256", "content": pdflib_sha}],
            "externalReferences": [
                {"type": "distribution", "url": "https://www.npmjs.com/package/pdf-lib"},
                {"type": "vcs", "url": "https://github.com/Hopding/pdf-lib"},
            ],
        },
        {
            "type": "data",
            "bom-ref": "sf328-xfa",
            "name": edition + " dynamic XFA form",
            "version": edition,
            "description": parts["02_sf328_xfa.b64"]["note"],
            "licenses": [{"license": {"name": "U.S. Government work, not subject to copyright"}}],
            "hashes": [{"alg": "SHA-256", "content": parts["02_sf328_xfa.b64"]["decoded_sha256"]}],
            "externalReferences": [{"type": "distribution", "url": FORM_URL}],
        },
        {
            "type": "application",
            "bom-ref": "sf328-application",
            "name": "SF328 Interactive application code",
            "version": release,
            "description": parts["03_application.html"]["note"],
            "hashes": [{"alg": "SHA-256", "content": parts["03_application.html"]["sha256"]}],
        },
    ]
    doc = {
        "bomFormat": "CycloneDX",
        "specVersion": "1.5",
        "version": 1,
        "metadata": {
            "timestamp": TIMESTAMP,
            "component": {
                "type": "application",
                "bom-ref": "sf328-interactive",
                "name": "SF328 Interactive",
                "version": release,
                "description": ("Single-file offline SF 328 preparation tool. No installer, no network access "
                                "at run time, no server; data stays in the browser profile that opened the file."),
                "hashes": [{"alg": "SHA-256", "content": man["sha256"]}],
                "externalReferences": [{"type": "vcs", "url": REPO}],
            },
            "properties": [
                {"name": "sf328:buildFile", "value": man["source"]},
                {"name": "sf328:formEdition", "value": edition},
                {"name": "sf328:runtimeNetworkAccess", "value": "none"},
                {"name": "sf328:installer", "value": "none"},
                {"name": "sf328:dataLocation", "value": "browser profile (IndexedDB; localStorage only if IndexedDB is unavailable)"},
            ],
        },
        "components": components,
    }
    return json.dumps(doc, indent=2, ensure_ascii=False) + "\n"


def main():
    doc = build_doc()
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != doc:
            print("SBOM: does not match the build; run python 02_DOCS/make_sbom.py")
            return 1
        print("SBOM: PASS (matches the build)")
        return 0
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(doc)
    print("wrote 02_DOCS/" + OUT.name)
    return 0


if __name__ == "__main__":
    sys.exit(main())
