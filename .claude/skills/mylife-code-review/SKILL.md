---
name: mylife-code-review
description: Use before handing over any change in My Life 1.0, or when the owner asks for a review, audit or "check if anything is wrong / duplicated". Reviews the uncommitted diff for correctness, regressions, design-rule breaks and safe refactoring.
---

# My Life 1.0 code review

Reply to the owner in Malay. Report findings ranked, most serious first. Do not change code during the review unless the owner asks; propose fixes and wait.

## 1. Collect the change

- `git status --short` and `git diff --stat` (exclude `node_modules`).
- Read every changed hunk, not only the summary. For a large change, read the touched functions in full.
- If the owner limited the task ("only touch Forecast"), list any changed file outside that scope as a finding.

## 2. Check correctness

- Re-derive every calculation by hand with one realistic example and one edge case (zero, empty, very large, last day of month, leap year, paid-this-month).
- Find every other place that computes or shows the same value and confirm they agree.
- Inputs: wrong input shows a message, never a silent fallback; limits are enforced.
- Saved data: old saved shapes still load (missing fields have defaults), keys are not renamed.
- React: hooks are not called conditionally; effects have the right dependencies; no state update loops.
- Text: no lone numbers without units, full words, labels capitalised, "My Life 1.0" full name.

## 3. Check the design rules

Use the list in `mylife-feature` section 2. Any break is a finding.

## 4. Check duplication and refactoring

- Does the new code repeat logic that already exists in `src/lib`? Prefer reusing it.
- Refactor only when it removes real duplication or a real bug risk, keeps behaviour identical, and is covered by a test. Never refactor code outside the task without asking.

## 5. Run the checks

- `npx tsc --noEmit`
- Every `scripts/test-*.js` whose file name matches the area, plus any test that imports a changed `src/lib` file (`grep -l "<file>" scripts/test-*.js`).
- For high-stakes changes (money maths, sync, security, release), a second look by a separate reviewer that has not seen the work is worth offering (`requesting-code-review`). Ask the owner before starting one.

## 6. Report

For each finding: file:line, what is wrong, a concrete example that shows it, suggested fix. Then one line: checks run and their result. If nothing is wrong, say so plainly.
