---
name: mylife-feature
description: Use when building a new feature, card, screen or calculation in My Life 1.0. Covers planning, the app's design rules, testable logic, What's new, privacy policy and website updates, and the checks before handing over.
---

# My Life 1.0 new feature

Reply to the owner in Malay, short. UI text in English, international-friendly (no Malaysia-only wording, no built-in country rates unless asked). Always write the full app name "My Life 1.0" in UI text, notes, What's new, privacy and the website.

## 1. Before building

- Check the matching Expo docs for any Expo / React Native API you touch: read the `expo` major version in `package.json`, then use `https://docs.expo.dev/versions/v<major>.0.0/` or `https://docs.expo.dev/llms.txt`. The enabled `expo` plugin skills (expo-router, expo-ui, expo-animation and others) help here.
- No new npm dependencies. No OpenAI API or any paid AI API for app features.
- If the owner asked for a mockup first, show the mockup and wait.
- If the request is large and unclear, ask one short question first.
- Find which module the feature belongs to and whether it must hide when that module is turned off (`useHidden().on(...)`).
- Check whether it is a paid (Pro) feature. Subscription locks exist only on the `play-aab` branch (`usePro`, `Locked`, `openPaywall`); the GitHub/APK edition has everything open.

## 2. Design rules (keep the existing look)

- Use existing app colours and backgrounds for new screens; never change existing wallpapers or animations.
- Money boxes use `AmountField` (ATM style: digits enter from the right).
- Tabs and segmented controls use the sliding capsule (`EqPills`) with a haptic tap.
- Calculations are shown step by step: "Step 1 / Step 2 / Step 3" with a small total on each step, then a coloured Result.
- Forms follow the Daily Planner "Add task" popup style: same card, title with icon, round X button, glowing input boxes.
- Every delete / remove / X has a "really delete?" confirm.
- Time inputs: 12-hour with AM/PM, 24-hour shown beside.
- Labels start with a capital letter. Full words, no abbreviations like "mo" or "wk".
- Popups must fit short phones and not sit under the camera cutout. Open and close animations are smooth and slow.
- Vibrate only for important actions (Save/Add, delete, dialogs, switches, tabs, errors).
- Every number box shows a clear message when the value is wrong.
- Lone numbers always carry a unit ("6 fasts", "56 days").
- Data that does not sync online gets a short "stays on this phone" note; synced data needs no note.

## 3. Build

- Put calculations in `src/lib/*.ts` as pure functions and write `scripts/test-<area>.js` checks for them first (`test-driven-development`).
- Screens in `src/app/`, components in `src/components/`. Reuse existing parts (`Glass`, `Inp`, `AmountField`, `EqPills`, forecast `FCard`/`Step`/`Result`).
- Use `useStored(key, default)` for saved values; reopening a screen must show what was typed before.

## 4. When the feature is added, also update

- What's new in `src/lib/legal.ts` (short, only the key points, under the current version).
- Privacy policy text in `src/lib/legal.ts` if the feature stores or sends any data, bump `LEGAL_META`, then run `python3 scripts/make-privacy.py` to regenerate `public/privacy.html`.
- The website `public/welcome.html` (short text; do not feature Islamic Hub in general text or screenshots, but keep its card in Features).

## 5. Verify and hand over

- All related `scripts/test-*.js` pass, `npx tsc --noEmit` is clean.
- Screenshot the new screen in the web preview with realistic sample data (never the owner's real money or name) and send it.
- Run `mylife-code-review` on the change.
- Report in Malay: what was built, where it shows, what was tested, what needs a real phone. No commit, push or build until the owner says "build apk" / "build aab".
