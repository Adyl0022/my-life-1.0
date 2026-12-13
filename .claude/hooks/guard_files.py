#!/usr/bin/env python3
"""PreToolUse guard for Read / Edit / Write / MultiEdit / NotebookEdit in My Life 1.0.

deny: secrets on disk, signing files, and paid AI API code going into the app.
ask:  release workflows, signing plugins, SQL, edge functions, app.json and these guard files themselves.
"""
import json
import os
import re
import sys


def out(decision, reason):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": decision,
                                             "permissionDecisionReason": "My Life 1.0 guard: " + reason}}))
    sys.exit(0)


try:
    data = json.load(sys.stdin)
except Exception:
    sys.exit(0)
tool = data.get("tool_name") or ""
ti = data.get("tool_input") or {}
path = str(ti.get("file_path") or ti.get("notebook_path") or ti.get("path") or "")
root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
rel = os.path.relpath(os.path.abspath(path), os.path.abspath(root)) if path else ""
rel = rel.replace(os.sep, "/")
name = os.path.basename(rel).lower()
inside = bool(rel) and not rel.startswith("..")
writing = tool in ("Edit", "Write", "MultiEdit", "NotebookEdit")

# Secrets and signing files: never read or written by the agent.
if re.fullmatch(r"\.env(\.[a-z0-9_.-]+)?", name) and not name.endswith(".example"):
    out("deny", name + " may hold secrets.")
if re.search(r"\.(jks|keystore|p12|pem|key)$", name) or name in ("credentials.json", "google-services.json", "service-account.json"):
    out("deny", name + " is a signing or credentials file.")

if not writing:
    sys.exit(0)

# New text must not bring paid AI APIs or secrets into the app.
text = "\n".join(str(ti.get(k) or "") for k in ("content", "new_string"))
for e in ti.get("edits") or []:
    text += "\n" + str((e or {}).get("new_string") or "")
low = text.lower()
if inside and not rel.startswith(".claude/") and re.search(r"api\.openai\.com|from ['\"]openai['\"]|require\(['\"]openai['\"]\)|openai_api_key", low):
    out("deny", "no OpenAI or other paid AI API in the app.")
if re.search(r"service_role\s*[:=]|sb_secret_[a-z0-9]{10,}|-----begin (rsa |ec )?private key-----", low):
    out("deny", "this looks like a secret key; secrets never go into files here.")

if inside:
    ASK = [
        (r"^\.github/workflows/", "release and build workflows change only with the owner's approval."),
        (r"^plugins/with(ReleaseSigning|PlayMinify)\.js$", "signing / minify plugins change only with the owner's approval."),
        (r"^sql/", "SQL files change only with the owner's permission (never run against Production here)."),
        (r"^supabase/", "edge functions change only with the owner's permission."),
        (r"^(app\.json|eas\.json|package\.json|package-lock\.json)$", "app config or dependencies: the owner must approve."),
        (r"^scripts/check-(supabase-target|staging-build)\.js$", "the release safety checks change only with the owner's approval."),
        (r"^\.claude/(settings(\.local)?\.json|hooks/)", "the guard rules change only with the owner's approval."),
    ]
    for pat, why in ASK:
        if re.search(pat, rel):
            out("ask", rel + ": " + why)

sys.exit(0)
