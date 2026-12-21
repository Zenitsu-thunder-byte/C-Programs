# Florivow 1.62 — Sidebar visual authority

This pass improves the authenticated shell without changing product behavior.

## What changed

- Moved sidebar typography, navigation states, local-time styling, vitality, account controls, and botanical card styling into `dashboard-shell.css` as the canonical owner.
- Removed duplicated sidebar styling from older dashboard, brand, Phase 83/85, and Phase 93/95 compatibility layers.
- Increased inactive menu contrast and weight while keeping the active state calm and botanical.
- Rebalanced the Florivow wordmark, tagline, icon sizing, and menu rhythm for 1366px-class laptops.
- Made Local Time easier to scan with a compact icon / label / data hierarchy and a short date chip.
- Reduced decorative competition from the flower and vitality cards on short screens.
- Simplified desktop shell geometry so the sidebar participates in the normal flex layout instead of requiring fixed-position width/margin synchronization.
- Preserved the compact 1024–1279px rail, manual collapsed state, rewards, logout, keyboard focus, and reduced-motion behavior.

## Product behavior intentionally unchanged

Garden state, timers, rewards, cloud sync, authentication, route behavior, and mobile navigation are unchanged.
