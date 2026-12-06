#!/usr/bin/env python3
"""Build the demo: the current release with the fictitious seed appended.

The demo is the release byte-for-byte plus 01_TOOL/demo_seed.html, nothing
else, so what a visitor tries is what an organization would run. --check
rebuilds in memory and fails if the committed demo differs; CI runs it.
"""
import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", ROOT / "01_TOOL/rebuild_kit/split.py")
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)


def build_demo(check=False):
    official = Path(split.newest_build(ROOT / "01_TOOL"))
    output = official.with_name(official.stem + "_DEMO.HTM")
    payload = official.read_bytes() + (ROOT / "01_TOOL/demo_seed.html").read_bytes()
    if check:
        if not output.exists() or output.read_bytes() != payload:
            raise SystemExit("%s does not match %s + demo_seed.html; run make_demo.py" % (output.name, official.name))
        print("Demo parity verified:", output.name)
    else:
        output.write_bytes(payload)
        print("Built", output.name, len(payload), "bytes")
    return output


if __name__ == "__main__":
    build_demo("--check" in sys.argv)
