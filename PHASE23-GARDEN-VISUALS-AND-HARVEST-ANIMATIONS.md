# Phase 23 — Garden Visuals + Harvest Animations

Applied the next two upgrades to the playable garden.

## 1) Better-looking plant visuals inside actual garden plots
- Upgraded the plot plant presentation from a simple static render to a more game-like display.
- Added scenic layering around each plant:
  - soft growth backdrop glow
  - grounded shadow under the plant
  - decorative leaf accents
  - ready-count badge for harvestable plants
- Switched plot rendering to use the custom plant artwork more prominently.
- Preserved stage labels and growth feedback.

## 2) Better fruit-click collection feedback and animations
- Harvest items now visually float with stronger motion.
- Harvest items use the new custom plant artwork when available.
- Added richer collection bursts with:
  - floating reward chip
  - animated flare/spark accents
  - XP + petals feedback
- Multiple pickup bursts can now appear per plot instead of only one visual burst being shown.

## Files updated
- `src/components/EnhancedPages.jsx`
- `src/components/SeedArtwork.jsx`
- `src/styles/dashboard-garden-game.css`
- `src/styles/dashboard-garden-fitness.css`

## Verification
- `npm test` ✅ (36/36 passing)
- `npm run audit` ✅
