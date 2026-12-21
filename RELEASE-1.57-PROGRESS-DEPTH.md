# Florivow 1.57 — Progress Depth

Release 1.57 turns the Growth Journal into a clearer record of both real-life consistency and Garden progression.

## Garden XP journey

- Progress now receives the canonical Garden game state instead of calculating a disconnected estimate.
- Added the current Garden title, level, total XP, next-level requirement, and exact progress percentage.
- Added saved totals for waterings, collected items, discovered plants, and earned Garden badges.
- Added a six-level progression path using the same thresholds as the playable Garden.
- Added direct actions to open the Garden or view the plant collection.

## Personal records

- Added an all-time strongest-day record from saved mission and habit completions.
- Added longest saved habit streak.
- Added longest completed focus session.
- Added longest provider/GPS-verified distance.
- Added the most-repeated habit as supporting context without inventing missing data.

## Charts and calendar

- The calendar automatically opens the most recent day containing saved activity, or today when the range is quiet.
- Added a Quiet-to-Full-day heatmap legend.
- Added screen-reader-only narration for every chart bucket, including completed actions and active days.
- Increased dense Progress text to a 12px floor and enlarged range, navigation, and Garden actions to 44px.
- Improved heatmap touch sizing, mobile stacking, horizontal level-path scrolling, focus states, and reduced-motion behavior.

## Preserved behavior

- Existing range comparison calculations, weekly reflection, recommendations, habit opportunity rates, category balance, milestones, badges, and evening notes remain intact.
- The release 1.56 Today-to-Garden reward handoff remains unchanged.
- The approved Garden and 22-variety Seed Bank remain unchanged.

## Verification

Run `npm run verify` to execute linting, all tests, the project audit, and the production build.
