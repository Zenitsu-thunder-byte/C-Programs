# Phase 78 — Gentle Daily Return

Phase 78 helps users return to Florivow without creating pressure or guilt.

## Daily return card

- Appears once per day by default.
- Welcomes users back after a break without asking them to catch up.
- Shows the clearest next mission and any ripe harvests.
- Offers a direct route back to the workspace used in the previous session.
- Can be dismissed for the day or disabled under Profile → Preferences.

## Contextual reminder

The existing browser reminder now chooses useful copy from the current state:

- A ripe harvest points to Garden.
- An unfinished mission points to Today.
- A completed plan with water available points to Garden.
- An empty plan suggests one small action.

Florivow remains honest about browser limits: reminders are reliable while the app is open; closed-app delivery requires push messaging.

## Evening reflection

- Appears only after 6 PM and only after at least one completed action.
- Offers three gentle moods: Proud, Steady, and Tired.
- The one-line note is optional and limited to 160 characters.
- Users can skip the prompt for the night or disable it permanently.
- Recent reflections appear privately in Progress → Evening notes.

## Persistence and privacy

Daily-return state is scoped to the signed-in garden, included in safe exports, and synced with cloud garden data. It never contains passwords, tokens, or notification identifiers.

## Validation

- 136 automated tests pass.
- Project audit passes.
- All JavaScript and JSX source files parse successfully.
- CSS and local import integrity checks pass.
