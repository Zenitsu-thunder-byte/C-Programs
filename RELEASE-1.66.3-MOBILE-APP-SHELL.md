# Florivow 1.66.3 — Mobile App Shell

## Goal
Make installed/standalone Florivow feel like a product rather than a responsive marketing website while preserving the existing public website and desktop dashboard.

## Changes
- App/standalone surfaces now use a compact mobile app bar with page identity, reward access, and profile access.
- Persistent mobile navigation is reduced to the four product destinations: Today, Garden, Progress, You.
- Reward Wallet moved out of the bottom navigation into the app bar.
- App surface page headers are compact and no longer repeat desktop resource chips.
- Decorative dashboard pointer/ambient effects are disabled in the installed mobile shell.
- Demo banner is compact in app mode.
- Dialogs and drawers become bottom-sheet style surfaces on the installed mobile shell.
- Garden keeps its immersive one-screen HUD and suppresses the extra app bar.
- Public browser marketing and desktop/PWA sidebar layouts remain intact.

## Session behavior
Florivow already defaults Remember Me to on. Persistent sessions can restore for up to 30 days, so returning users normally open directly into the authenticated app rather than seeing Garden Gate repeatedly.
