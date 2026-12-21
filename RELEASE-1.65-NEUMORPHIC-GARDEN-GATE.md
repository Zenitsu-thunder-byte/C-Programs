# Florivow 1.65.0 — Neumorphic Garden Gate

This release adapts the strongest idea from the supplied neumorphic login prototype without replacing Florivow’s production authentication logic.

## User-facing improvements

- Adds a botanical circular halo around the desktop Garden Gate to capture the memorable neumorphic composition without forcing form controls into a cramped circle.
- Adds a raised Garden Gate seal that changes between secure sign-in and new-growth account creation.
- Refines the glass card with restrained embossed/debossed shadows, sage and warm-gold highlights, and clearer depth hierarchy.
- Makes input wells feel tactile while preserving high-contrast labels, placeholders, validation, and keyboard focus.
- Keeps the mobile experience as a rounded vertical card; the desktop halo is intentionally disabled at mobile widths.
- Raises small authentication/security copy so the redesign does not inherit the supplied template’s 9px mobile typography problem.
- Enlarges the password visibility control to a 40×40px target.
- Repairs the lazy-auth loading fallback for the darker Garden Gate surface.

## Motion and accessibility

- Auth mode changes now use a subtle compress/reveal transition instead of a card flip.
- `useReducedMotion()` disables the added Framer Motion entrance/mode effects for users who request less motion.
- Existing focus trapping, Escape handling, semantic tabs, real Remember Me switch, labels, password manager autocomplete, validation, recovery flow, and legal screens remain intact.

## Architecture

- The redesign stays inside `src/styles/auth.css`, Florivow’s existing authentication owner, rather than creating another phase stylesheet.
- No authentication backend, credential, cloud-sync, recovery, or session logic was replaced by code from the reference demo.
