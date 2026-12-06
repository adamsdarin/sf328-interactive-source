#!/usr/bin/env python3
"""Exercise release selection and demo parity without touching shipped files.

newest_build() decides which file every other check, the facts and the
release describe. A text sort would pick v1.9.0 over v1.10.0, and a demo or a
stray file could be picked instead of the release; each is tried here on
throwaway fixtures. Then the committed demo must be exactly the release plus
demo_seed.html.
"""
import importlib.util
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", ROOT / "01_TOOL/rebuild_kit/split.py")
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)

with tempfile.TemporaryDirectory() as tmp:
    for name in ("SF328_Interactive_v1.9.0.HTM", "SF328_Interactive_v1.10.0.HTM", "SF328_Interactive_v1.2.0.HTM",
                 "SF328_Interactive_v9.9.9_DEMO.HTM", "SF328_Interactive_v99.HTM", "SF328_Interactive_v2.0.0.html.bak"):
        (Path(tmp) / name).write_text("fixture")
    got = Path(split.newest_build(tmp)).name
    assert got == "SF328_Interactive_v1.10.0.HTM", "newest_build picked %s" % got

subprocess.run([sys.executable, str(ROOT / "make_demo.py"), "--check"], cwd=ROOT, check=True)
print("RELEASE TOOLS: PASS (numeric ordering, demos and malformed names ignored, demo parity)")
