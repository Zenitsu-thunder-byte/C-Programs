# Phase 45.2 — Landing scroll blur performance

This pass keeps the landing page's soft-focus reveal while reducing expensive
full-element filter work during scrolling.

## Changes

- Reduced text reveal blur to a small 3–4px treatment.
- Replaced full-card blur with perspective, opacity and transform motion.
- Removed `filter` from persistent `will-change` declarations.
- Added a transform-only reveal path for mobile, touch and slow-refresh devices.
- Temporarily disables fixed-header backdrop filtering while scrolling.
- Restores the glass treatment 140ms after scrolling settles.
- Updated the service-worker cache version.
