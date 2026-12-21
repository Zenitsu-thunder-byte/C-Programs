# Scroll-video performance fix

- Re-encoded the 1280x720 growth film for browser scrubbing with a fast-start MP4 and keyframes every 0.25 seconds.
- Reduced the film from about 34 MB to about 18 MB without changing resolution or duration.
- Removed React state updates from every scroll frame.
- Added eased requestAnimationFrame scrubbing capped near 30 updates per second.
- Replaced width layout updates with transform-based progress animation.
- Temporarily disables the expensive cursor backdrop filter while actively scrolling.
- Added paint/compositing containment for the full-screen film.
