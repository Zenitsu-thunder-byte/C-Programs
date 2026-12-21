# Video Center Fix

- Removed the CSS/SVG tree story section from the landing page.
- Removed the unused Phase 2 SVG tree overlay component and styles.
- Centered the real portrait growth video using a flex-centered foreground layer.
- Added a blurred synchronized background copy only to fill wide desktop screens.
- Added `onLoadedMetadata`, `onLoadedData`, and `onCanPlay` fallbacks so the foreground video becomes visible reliably.
- Preserved scroll-driven video scrubbing and reverse scrolling.
