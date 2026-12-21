# Instant Poster Loader Upgrade

## What changed

- Removed the frame-by-frame React loading percentage.
- Reduced the opening sequence from about 2.3 seconds to about 0.68 seconds.
- Replaced the fake numeric loader with a CSS-only brand reveal.
- Made the loader translucent so the cinematic poster is visible immediately.
- Fixed the video element so its poster is no longer hidden while the MP4 loads.
- Added reduced-motion behavior and accessible status labeling.

## Why it is faster

The previous loader called React state updates on almost every animation frame, rerendering the very large landing component. The new loader changes state only twice: once to begin its exit and once to unmount.
