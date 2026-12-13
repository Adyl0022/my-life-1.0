# Skills in .claude/skills

Audited 14 Dec 2026. Third-party skills are copied as files (no install scripts run, no packages added). Each keeps its licence file.

| Skill | Source (commit) | Licence | Why | Changes |
|---|---|---|---|---|
| systematic-debugging | github.com/obra/superpowers (522986d) | MIT | Root cause before fixes | Removed `find-polluter.sh` and `condition-based-waiting-example.ts` (the .ts would be type-checked by `tsc`); `superpowers:` prefixes changed to local names |
| test-driven-development | obra/superpowers (522986d) | MIT | Failing test first | Prefix rename |
| verification-before-completion | obra/superpowers (522986d) | MIT | Evidence before saying "done" | Prefix rename |
| requesting-code-review | obra/superpowers (522986d) | MIT | Independent review template | Prefix rename |
| supabase-postgres-best-practices | github.com/supabase/agent-skills (c9be0e9) | MIT | RLS, privileges, Postgres checklist | None |
| webapp-testing | github.com/anthropics/skills (c82f95b) | Apache-2.0 | Playwright checks of the Expo web preview | None (`with_server.py` starts local servers only) |

Already enabled and not copied: the official `expo` plugin (`expo@claude-plugins-official`) for Expo Router, Expo UI, upgrades and other Expo topics.

Looked at and not installed:
- `supabase` (supabase/agent-skills): pushes MCP / CLI setup against linked projects; too close to Production.
- `frontend-design` (anthropics/skills): aims for new bold looks; My Life 1.0 must keep its own design (rules are in `mylife-feature`).
- Trail of Bits skills (CC BY-SA 4.0): mostly smart-contract, C/Rust and fuzzing; share-alike licence does not suit this proprietary repo. `mylife-security-audit` covers this app's needs.
- Other superpowers skills (worktrees, plans, subagent workflows): not needed for this repo's flow.

Custom skills: mylife-bugfix, mylife-feature, mylife-code-review, mylife-security-audit, mylife-release-check.

Hard rules are enforced by `.claude/settings.json` (permissions) and `.claude/hooks/` (guard_bash.py, guard_files.py, stop_check.py), not by skill text alone.
