# Florivow 1.56 — Today-to-Garden Loop

Release 1.56 makes the connection between completing a real-life mission and growing the Florivow Garden immediate and understandable.

## Mission completion

- Completing a timer or counter mission still grants the same configured petals and water.
- A new accessible reward bridge confirms the exact rewards and explains that they are ready in the Garden.
- The bridge chooses the most useful Garden action from the current state: collect ripe crops, water growing plants, plant an available seed, or open the Garden.
- The normal completion toast remains as compact confirmation, while the bridge provides the actionable next step.

## Today focus

- The primary focus card now previews petals and water before the mission begins.
- An active timer is labelled accurately as Open running timer or Resume focus session instead of repeatedly saying Start.
- The Garden preview now exposes ready harvests, plants needing water, and the same context-aware next action.

## Mission creation

- Added five editable quick-start templates: Morning meditation, Read and learn, Strength training, Drink water, and Evening wind-down.
- Added a live preview showing the activity image, description, duration or check-ins, calculated petals, and water reward.
- Custom images, one-time/daily schedules, timers, counters, editing, and deletion continue to work.

## Preserved behavior

- Garden remains the approved 4×2 desktop and 2×4 mobile tile field.
- Plant seed, Water, Collect, and Details remain attached to the selected plot.
- Seed Bank remains the complete 22-variety collectible gallery from release 1.55.
- Existing GPS verification, timer persistence, automatic interruption pause, completion history, and scoped storage are unchanged.

## Performance

- Replaced the 1.05 MB transparent empty-soil PNG with a visually matched 220 KB WebP, reducing that Garden asset by roughly 79% without changing its dimensions or layout.

## Verification

Run `npm run verify` to execute linting, all tests, the project audit, and the production build.
