---
name: mylife-release-check
description: Use when the owner writes "build apk" or "build aab", asks whether the app is ready to release, or before any commit, push, merge or build of My Life 1.0. Runs the pre-release checks, then the exact owner-approved release flow, and nothing else.
---

# My Life 1.0 release check

Reply to the owner in Malay. Nothing in this skill may run until the owner has written "build apk" (APK / main) or "build aab" (Play AAB) in this conversation. Asking whether it is ready is not permission.

Never change `.github/workflows/`, `plugins/withReleaseSigning.js`, `plugins/withPlayMinify.js`, signing secrets or the release process without the owner's explicit approval. Never `git push --force`, never push straight to `main`.

## 1. Pre-release checks (run all, report each)

1. `git status --short` — list every changed file; confirm none are outside what the owner approved; `node_modules` is never staged.
2. `npx tsc --noEmit` is clean.
3. Every `scripts/test-*.js` passes: `for f in scripts/test-*.js; do node "$f" >/dev/null 2>&1 || echo "FAILED: $f"; done`.
4. `node scripts/check-supabase-target.js .github/workflows/android.yml` passes (no staging target).
5. No temporary preview bypass left: `grep -c __PV src/app/_layout.tsx` must be 0.
6. What's new, privacy policy (`python3 scripts/make-privacy.py` already run if legal text changed) and `public/welcome.html` updated for new features.
7. Version: `app.json` version as agreed; Build number in About stays 1.
8. Secrets scan of the diff: no keys, passwords or personal data added.

If any check fails, stop and report. Do not "fix and continue" without telling the owner.

## 2. Commit (only after "build apk" / "build aab")

```
git add -A -- . ':!node_modules'
git -c user.name="Adli Syahmi" -c user.email="adlisyahmi324@gmail.com" commit -m "<short message>"
```
No Co-Authored-By line, no session link, no mention of AI in the message.

## 3. APK flow ("build apk")

1. `git push -q origin record-art:wip-record-art` (use the current working branch name).
2. `N=$(gh api repos/Adyl0022/my-life-1.0/pulls -f title="<title>" -f head=wip-record-art -f base=main --jq .number)` (`gh pr create` does not work here).
3. Wait until `gh api repos/Adyl0022/my-life-1.0/pulls/$N --jq .mergeable_state` is `clean`.
4. `gh api -X PUT repos/Adyl0022/my-life-1.0/pulls/$N/merge -f merge_method=merge --jq .merged`
5. Poll the "Build Android APK" run until it finishes.
6. On success reply ONLY with:
   https://github.com/Adyl0022/my-life-1.0/releases/tag/apk-latest
   https://adyl0022.github.io/my-life-1.0/

## 4. AAB flow ("build aab")

1. Before dispatch, remind the owner if the Play Console Data safety form needs an update.
2. `gh api -X POST repos/Adyl0022/my-life-1.0/actions/workflows/play-aab.yml/dispatches -f ref=play-aab -F 'inputs[testing]=false'`
3. Poll the run; find the untagged draft release.
4. Reply with the direct download link: `https://github.com/Adyl0022/my-life-1.0/releases/download/<draft-tag>/MyLife-play.aab`

## 5. If something fails

Read the failed step's log, explain in two lines in Malay, propose a fix, wait. Never retry a build in a loop and never change the workflow to make it pass.
