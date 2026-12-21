# Landing UI & Interaction Upgrade

## Typography
- Replaced the landing-page display face with Instrument Serif.
- Replaced the landing body/UI face with Manrope.
- Kept IBM Plex Mono for real figures, step numbers, and status markers.
- Reduced oversized headings and improved line breaks, spacing, and mobile scale.

## Redesigned sections
- **Beliefs:** added an editorial two-column layout, principle panel, spotlight response, and clearer product philosophy.
- **Daily loop:** cards are now selectable, focusable, cursor-reactive, and include live signal/reward/outcome feedback.
- **Imperfect weeks:** each day is clickable and updates the explanatory status panel without losing the calm visual style.
- **Florivow system:** cards now have richer image grading, responsive depth, selected states, clearer metrics, and changing detail copy.
- **Product safeguards:** replaced plain rows with an interactive 2×2 proof grid that expands the selected principle.

## Interaction and accessibility
- Mouse-following light is handled through CSS variables instead of React state.
- Hover, click, keyboard focus, and selected states all match.
- Reduced-motion preferences disable movement-heavy transforms.
- Responsive layouts are provided for desktop, tablet, and mobile.
