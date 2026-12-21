# Phase 57 — Garden Gate Login

The authentication surface now follows the supplied garden-gate reference while preserving the existing account, validation, cloud/local, demo, keyboard, and transition logic.

## Visual changes

- One centered olive-tinted glass card integrated into the cinematic gate scene.
- Balanced Sign in / Create account segmented control.
- Serif welcome heading with a small botanical flourish.
- Larger gold-edged fields with clearer icon and password-eye spacing.
- Lime-to-yellow primary garden button and refined remember toggle.
- Proper divider and outlined demo-garden action.
- Responsive full-screen mobile treatment and a scrollable create-account state.

## Files changed

- `src/components/landing/AuthModal.jsx`
- `src/styles/auth.css`

## Phase 58 follow-up

Low-contrast nested labels were repaired in `src/styles/auth.css`. In particular, the base dark color on `.lumora-auth-session-copy b` is now explicitly overridden inside the garden-gate authentication surface.
