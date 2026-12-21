# Florivow 1.49 — Expert UX Repair

This release corrects two high-impact inconsistencies.

## Activity photography

- Starter habits now use the matching meditation, movement, reading, and sleep photographs.
- Legacy local saves that still reference lotus, sunflower, basil, or lavender artwork are repaired at render time.
- User-uploaded habit images remain untouched.
- Expanded habit details describe the current activity first; the garden growth stage remains secondary metadata.
- Today missions continue to use activity photography, while Garden and Collection retain botanical artwork.

## Garden ecosystem navigation

- My Garden, Seed Bank, and Harvest now use the same full-width three-part navigation bar.
- Garden status and ambience controls no longer squeeze or clip the navigation.
- The status controls float over the garden scene and collapse safely on small screens.

## Verification

- 194 automated tests pass.
- The project audit passes local imports, JSX button types, backend syntax, and public asset limits.
