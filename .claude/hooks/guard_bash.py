#!/usr/bin/env python3
"""PreToolUse guard for Bash in My Life 1.0.

deny: things that must never happen from an AI session (force push, push to main, Production database or
      Supabase project changes, secrets, signing, AI attribution in commits, paid AI packages).
ask:  steps that need the owner's explicit OK each time (commit, push, PR, merge, build dispatch, release,
      new dependencies). The owner approves them only after he writes "build apk" / "build aab".
"""
import json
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
cmd = str((data.get("tool_input") or {}).get("command") or "")
c = " ".join(cmd.split())  # one line, single spaces
low = c.lower()
# A command word at the start of a command (not inside a grep pattern or a file name).
CMD = r"(?:^|[;&|(]\s*|\bnpx\s+(?:-y\s+)?|\bsudo\s+|\bexec\s+)"
# Read-only searches may mention secret words (an audit greps for them); secret patterns skip those.
SEARCH = bool(re.match(r"^\s*(grep|rg|git\s+(grep|log|ls-files|show|diff)|find|ls)\b", low))

DENY = [
    # git history and branches
    (r"\bgit\b[^|;&]*\bpush\b[^|;&]*(\s-f\b|\s--force\b|\s--force-with-lease\b|\s\+\S)", "force push is not allowed."),
    (r"\bgit\b[^|;&]*\bpush\b[^|;&]*(\s|:)(refs/heads/)?main(\s|$)", "never push straight to main. Use the PR flow in mylife-release-check."),
    (r"\bgit\b[^|;&]*\b(commit|tag)\b.*(co-authored-by|claude-session|claude\.ai/code|generated with claude)", "commits must not carry AI attribution lines."),
    (r"\bgit\b[^|;&]*\badd\b[^|;&]*(\s-f\b|\s--force\b)[^|;&]*node_modules", "node_modules must never be committed."),
    (r"\bgit\b[^|;&]*\bfilter-(branch|repo)\b|\bgit\b[^|;&]*\breset\s+--hard\s+origin", "rewriting history is not allowed."),
    # Supabase project and Production database
    (CMD + r"supabase\s+(db\s+(push|reset|dump)|migration\s+(up|repair|squash)|functions\s+(deploy|delete)|secrets\s+(set|unset)|link|projects|storage\s+(rm|mv|cp))", "changes to the Supabase project need the owner to do them himself."),
    (CMD + r"(psql|pg_dump|pg_restore|pgcli)\b", "no direct database connections from this session."),
    (r"postgres(ql)?://", "no database connection strings in commands."),
    (r"service_role|sb_secret_", "the Supabase service key must never be used here."),
    (r"\b(supabase\.co|supabase\.com)/(rest|auth|storage|functions)/v1\b.*-x\s*(post|patch|put|delete)", "no write calls to the live Supabase API."),
    # GitHub secrets, workflows and releases
    (CMD + r"gh\s+(secret\b|api\b.*/actions/secrets)", "GitHub secrets are managed only by the owner."),
    (r"\bgh\s+(release\s+(delete|edit)|repo\s+(delete|edit|rename)|api\s+-x\s*delete)", "deleting or changing releases or the repo is not allowed."),
    (r"/actions/workflows/[^/\s]+/(enable|disable)", "turning workflows on or off is not allowed."),
    # signing and secrets on disk
    (r"(keystore|\.jks\b|\.keystore\b|apksigner\s+sign|jarsigner)", "signing keys are handled only by the release workflow."),
    (r"(^|[\s;&|])(cat|less|more|head|tail|cp|scp|curl|base64)\b[^|;&]*\.env(\.[a-z]+)?(\s|$)(?!.*example)", ".env files may hold secrets; do not read or copy them."),
    # EAS / store submission is not part of this project's release process
    (CMD + r"eas(-cli(@\S+)?)?\s+(submit|update|build|credentials|secret|env:)", "EAS build/submit/update is not this project's release process."),
    # paid AI APIs
    (r"(npm|yarn|pnpm|bun|npx\s+expo)\s+(install|add|i)\b[^|;&]*\b(openai|@anthropic-ai|@google/generative-ai|groq-sdk|cohere)", "no paid AI API packages in the app."),
    (r"api\.openai\.com", "no OpenAI API."),
    # wide deletes
    (r"\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(/|~|\$home|\.|\.git|src|\.github|sql|supabase)(/?\s|/?$)", "this delete is too wide."),
]
SECRETISH = ("postgres", "service_role", "keystore", ".env files", "openai")
for pat, why in DENY:
    if SEARCH and any(w in (pat + why) for w in SECRETISH):
        continue
    if re.search(pat, low):
        out("deny", why)

ASK = [
    (r"\bgit\b[^|;&]*\bcommit\b", "commit needs the owner's OK (only after \"build apk\" / \"build aab\")."),
    (r"\bgit\b[^|;&]*\bpush\b", "push needs the owner's OK (only after \"build apk\" / \"build aab\")."),
    (r"\bgh\s+(pr|workflow\s+run|release\s+create)\b", "PR, workflow run or release needs the owner's OK."),
    (r"\bgh\s+api\b.*(/pulls\b.*-f\s+title|/merge\b|/dispatches\b|/releases\b.*-x\s*(post|patch))", "opening a PR, merging, dispatching a build or making a release needs the owner's OK."),
    (r"\b(npm|yarn|pnpm|bun)\s+(install|add|i)\s+\S|\bnpx\s+expo\s+install\s+\S|\bnpm\s+(uninstall|remove|audit\s+fix|update)\b", "dependency changes need the owner's OK (rule: no new dependencies)."),
    (CMD + r"supabase\s", "Supabase CLI command: the owner must confirm it does not touch Production."),
]
for pat, why in ASK:
    if re.search(pat, low):
        out("ask", why)

sys.exit(0)
