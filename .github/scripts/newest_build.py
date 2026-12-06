#!/usr/bin/env python3
"""Print the path of the shipped build, or of its demo with --demo.

Workflows ask this rather than naming a version, because a version typed into
a workflow is a manual step, and manual steps are how published facts fall
behind the file they describe. split.py is the one place the rule lives.
"""
import importlib.util
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TOOL = os.path.join(ROOT, "01_TOOL")

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("sf328_split", os.path.join(TOOL, "rebuild_kit", "split.py"))
split = importlib.util.module_from_spec(spec)
spec.loader.exec_module(split)

build = split.newest_build(TOOL)
if "--demo" in sys.argv:
    # The demo of THE build, not the newest demo on disk: a stale demo for an
    # older release must fail here, not be tested in its place.
    demo = build[:-len(".HTM")] + "_DEMO.HTM"
    if not os.path.exists(demo):
        sys.exit("no demo for %s; run make_demo.py" % os.path.basename(build))
    print(demo)
else:
    print(build)
