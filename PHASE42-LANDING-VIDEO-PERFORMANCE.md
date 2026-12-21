# Phase 42 — Landing Video Performance

This phase reduces the landing-film download and makes source loading adaptive without changing the scroll-story timing.

## Media optimization

- Desktop film: 2560×1440 / ~46 MB → 1920×1080 / ~17.9 MB.
- Mobile film: 1600×900 / ~25 MB → 1280×720 / ~9.8 MB.
- Combined video payload: 73,005,657 bytes → 27,721,143 bytes.
- Total video reduction: 62.0% (about 45.3 MB saved).
- Poster: 2560×1440 / ~365 KB → 1920×1080 / ~248 KB.
- Preserved 24 FPS playback and keyframes every 0.25 seconds for responsive paused-video scrubbing.
- MP4 files remain H.264 High Profile, yuv420p and fast-start enabled for broad browser compatibility.

## Adaptive delivery

`growthVideoPolicy.js` now selects the experience using viewport width, Network Information API signals, and device memory where available.

- Data Saver, slow-2G/2G, and devices reporting 2 GB RAM or less receive a poster-only hero by default.
- 3G, compact displays, and devices reporting up to 4 GB RAM receive the 720p film.
- Capable larger displays receive the optimized 1080p film.
- Poster-only users can explicitly choose **Load motion**, which loads the lighter mobile film.

## Loading behavior

- The poster paints immediately.
- The selected source is attached during an idle callback.
- Video preload starts at `metadata`, not `auto`.
- Full buffering is promoted after real user intent such as wheel, touch, pointer, or keyboard input.
- Poster-only mode collapses the scrub track to a normal one-screen hero, so slow connections are not forced through empty scroll space.
- The service-worker shell cache version was bumped so existing installations receive the optimized poster.

## Verification

- 51/51 tests pass.
- Project audit passes.
- Both optimized MP4 files decode without errors.
- Production dependency installation remains blocked in this sandbox because its internal npm mirror returns 404 for `yocto-queue@0.1.0`.
