# Working on My Life 1.0

Short rules so changes fit the app.

## Branches
- Work on your own branch (for example `feature/<name>`). Do not push to `main`.
- Keep to one module per branch (Planner, Habit and Health, Islamic Hub, Finance, Record) so changes do not overlap.
- A push to `main` builds the app, so only the owner merges to `main`.

## Before you open a change
- Run `npx tsc --noEmit` and fix every error.
- Preview new screens on a phone-size width (390 px).

## Look and feel
- Use the existing colours, background and animations. Do not change the wallpaper or existing animations.
- Every label and form title starts with a capital letter. Write full words ("3 months", not "3 mo").
- Use the full name "My Life 1.0" in text shown to people.
- Times use a 12-hour box with an AM/PM choice.
- Every delete, remove or X button asks "are you sure" first.
- Every input shows a clear message when the value is not valid.
- Buttons and switches animate when pressed. Vibrate only for the important actions (save, add, delete, dialogs, errors).
- Pop-ups must fit short phone screens and stay clear of the camera cut-out. Open and close animations are smooth and slow.
- Do not put a personal name in example text. Use neutral examples.

## Data and privacy
- If a form keeps anything only on the phone, say clearly what syncs and what does not.
- New features also update What's new, the privacy text (`src/lib/legal.ts`, then `python3 scripts/make-privacy.py`) and the website.
- Never commit keys or secrets.

## Versions
- Version number goes up in `app.json`. The build number stays 1.
