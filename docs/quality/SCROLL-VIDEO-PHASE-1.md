# Phase 1 — Smooth Scroll Video

## What changed

- Re-encoded the 70 MB 1440p source into two responsive, seek-friendly files:
  - `florivow-growth-story-desktop.mp4` — 2560×1440, about 45 MB
  - `florivow-growth-story-mobile.mp4` — 1600×900, about 21 MB
- Added a keyframe every 0.5 seconds so paused scroll seeking needs less decoding work.
- Moved the MP4 metadata (`moov` atom) to the start of each file for quicker playback startup.
- The poster now paints immediately while the browser waits for an idle moment before attaching the video source.
- Desktop and mobile automatically receive the appropriate file. Data-saver and lower-memory devices receive the lighter version.
- Replaced rapid unrestricted `currentTime` updates with a latest-target seek queue.
- Prevented stale seeks from stacking while the user scrolls quickly.
- Increased scrub response dynamically so the film follows fast scrolling more closely.
- The final frame settles exactly at the user's scroll position after scrolling stops.

## Main files changed

- `src/components/LandingPage.jsx`
- `src/index.css`
- `public/florivow-growth-story-desktop.mp4`
- `public/florivow-growth-story-mobile.mp4`

The old 70 MB `public/florivow-growth-story.mp4` was removed.
