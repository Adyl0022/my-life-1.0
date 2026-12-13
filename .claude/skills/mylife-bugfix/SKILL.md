---
name: mylife-bugfix
description: Use when the owner reports a bug, a wrong number, a crash, a red warning or "something looks wrong" in My Life 1.0 (Expo / React Native app in this repo). Finds the root cause first, proves it with a test, fixes only what is broken.
---

# My Life 1.0 bug fix

Reply to the owner in Malay, short and clear (he reads on a phone). Code, UI text and comments stay in English.

Use `systematic-debugging` for the method and `test-driven-development` for the failing test. This skill adds what is specific to this repo.

## 1. Pin the bug down before touching code

- Restate the bug in one line: screen, what was typed or tapped, what showed, what should show.
- If the owner sent a screenshot, read every number on it and work out by hand what the right value is.
- Find the code: screens are in `src/app/` (Expo Router), pieces in `src/components/`, pure logic and maths in `src/lib/`.
- Find every other place that shows the same value (for example a debt-free date appears in Forecast, Stats and Commitments). A bug in one place is often a disagreement between two.

## 2. Prove it with a failing test

- Pure logic lives in `src/lib/*.ts`. Tests are plain Node scripts in `scripts/test-<area>.js` that transpile `src/lib` with the `typescript` package already in devDependencies. Copy the loader from `scripts/test-payslip.js`. Do not add Jest, Vitest or any other dependency.
- Write the check that fails now, run `node scripts/test-<area>.js`, see it fail for the reason you expect.
- If the bug is only in a screen, move the calculation into `src/lib` first so it can be tested.

## 3. Fix the smallest thing

- Change only what the root cause needs. Do not restyle, rename or tidy nearby code.
- If the fix belongs in a place the owner told you not to touch in this task, stop, explain in one line, and ask.
- Keep the app's existing look: colours, glass boxes, sliding capsule tabs, ATM-style amount boxes, 12-hour time with AM/PM, full words ("3 months", not "3 mo").
- Every number box must show a clear message when the input is wrong (red edge, short reason under it), never fall back silently.

## 4. Verify

- `node scripts/test-<area>.js` passes, and the other `scripts/test-*.js` that touch the same file still pass.
- `npx tsc --noEmit` is clean. (`npx expo lint` does not work in this environment; say so instead of claiming lint passed.)
- If the bug was visible, check the screen in the web preview (see `webapp-testing` and `mylife-release-check` for the preview recipe) and send the owner a screenshot. Say plainly when something could not be checked on screen.

## 5. Report

Two to four short lines in Malay: what was wrong, what changed (file names), what was tested, what still needs a real phone. Nothing is committed, pushed or built until the owner says so (`mylife-release-check`).
