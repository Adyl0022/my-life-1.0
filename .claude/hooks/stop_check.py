#!/usr/bin/env python3
"""Stop hook for My Life 1.0: Claude may not finish a turn while the temporary web-preview login bypass is left in
src/app/_layout.tsx, or while node_modules is staged in git."""
import json
import os
import subprocess
import sys

try:
    data = json.load(sys.stdin)
except Exception:
    data = {}
if data.get("stop_hook_active"):
    sys.exit(0)  # already reminded once in this stop; do not loop
root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
problems = []
lay = os.path.join(root, "src", "app", "_layout.tsx")
try:
    if "__PV" in open(lay, encoding="utf-8").read():
        problems.append("The temporary web-preview login bypass (__PV) is still in src/app/_layout.tsx. Restore the file before finishing.")
except OSError:
    pass
try:
    staged = subprocess.run(["git", "-C", root, "diff", "--cached", "--name-only"], capture_output=True, text=True, timeout=10).stdout
    if any(l.startswith("node_modules/") for l in staged.splitlines()):
        problems.append("node_modules is staged in git. Unstage it (git restore --staged node_modules).")
except Exception:
    pass
if problems:
    print(json.dumps({"decision": "block", "reason": "My Life 1.0 guard: " + " ".join(problems)}))
sys.exit(0)
