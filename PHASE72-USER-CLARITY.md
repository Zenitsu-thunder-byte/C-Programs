# Phase 72 — User Clarity

Phase 72 reduces uncertainty around two systems users meet every day: rewards and saving.

## Reward wallet

- Added a compact global reward wallet available from every dashboard page.
- Petals, water, wild seeds, and garden XP now explain what they do.
- Each resource includes a direct next action such as opening the Seed Bank or watering a plant.
- Existing resource chips now open the wallet and highlight the selected resource.
- The first time a resource is earned, Florivow presents a short explanation instead of expecting the user to understand the economy immediately.
- Multiple first-time rewards are queued so none of the explanations are lost.

## Calm save status

- Replaced the large technical data-safety banner with a small status chip.
- Uses user-facing states: Saved to cloud, Saving, Offline — changes stored safely, and Action needed.
- Backups, install controls, conflict downloads, and Data & Privacy access remain available in a compact popover.
- Technical implementation details no longer dominate the main dashboard.

## Performance and accessibility

- Resource-number transitions no longer animate blur.
- Route transitions now use opacity and transform only.
- The wallet is keyboard dismissible, focusable, responsive, and supports reduced motion and reduced transparency.
