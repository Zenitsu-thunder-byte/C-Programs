# Florivow 1.63.0 — Readability & Performance Gate

## Why this release

1.62 stabilized the sidebar, but the second audit found a cross-page readability problem: several active styles still used 8–11px persistent labels, while a legacy mobile Garden bridge could force 7px and 5.5px text with `!important`. The project also shipped three unused hero source clips from `public/`, adding more than 17 MB to deployable static media.

## Improvements

- Raised persistent Today, Habits, Progress, Profile, and Garden labels to a 12px readability floor.
- Removed the legacy Garden mobile micro-type declarations that could defeat the later accessibility layer.
- Increased common Today, Habits, and Profile touch targets toward the 44px accessibility baseline.
- Kept Progress heatmap cell numerals compact because they are visualization marks rather than explanatory UI copy.
- Moved the three unused hero source MP4 clips from `public/hero-clips` to `media-sources/hero-clips`, preserving editing sources while keeping them out of production static deployment.
- Retired the unused `growth-scroll-poster.jpg` from the service-worker shell cache and moved the file to `media-sources/retired-public-assets`.
- Added a final readable-type accessibility guard so historical compatibility CSS cannot reintroduce micro-type.

## Architecture direction

The next major structural pass should split the three largest React page components and continue migrating compatibility rules out of `authenticated-refinements.css` and `workspace-final.css` into their canonical page owners. That work is intentionally not mixed into this visual/accessibility release.
