# Phase 35 — Rewarding Growth Stages

Implemented garden redesign step 2: plants now visibly transform as they grow.

## Changes
- Added five clear visual stages: **seed planted → tiny sprout → growing bush → flowering → ripe harvest**.
- A spring animation plays whenever watering moves a plant into a new stage.
- Added a compact next-stage indicator showing how many waterings remain.
- Added a five-segment stage tracker to every planted plot.
- Soil becomes visibly dry and cracked while a growing plant can be watered.
- Flowering plants gain visible blossoms around the bush.
- Harvest-ready plants gently bounce and emit animated sparkles.
- Ripe produce continues to appear directly on the plant and remains individually collectible.
- Added responsive versions of every new visual for shorter screens, tablets, and phones.
- Added reduced-motion fallbacks for accessibility.

## Behaviour preserved
Planting, watering costs, XP rewards, harvesting, regrowth, inventory, seed selection, plot unlocking, and saved garden data continue to use the existing game logic.
