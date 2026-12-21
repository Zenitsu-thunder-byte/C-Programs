# Phase 16 — Scroll-scrubbed video smoothness fix

## Root cause

The JS scrub loop in `GrowthHero.jsx` was already well-built (throttled seeks, one
in-flight seek at a time, eased target-following, cancelled on tab hidden). The
actual jank came from how the source films were encoded:

- 0.5s GOP (12 frames @ 24fps) with B-frames enabled (`has_b_frames=2`).
- Every `video.currentTime = x` seek that landed off a keyframe forced the
  decoder to walk forward through B/P frames — and B-frames need both a past
  *and* a future reference frame, which is expensive to do repeatedly during
  fast scrolling. That's the stutter.

## Fix — re-encoded both films

`florivow-growth-story-desktop.mp4` and `-mobile.mp4` were re-encoded with:

```
-c:v libx264 -crf 24 -preset medium -profile:v high -bf 0 -g 6 -sc_threshold 0
```

- `-bf 0` — no B-frames, so every seek only ever decodes forward.
- `-g 6` — keyframe every 6 frames (0.25s), so a seek is at most 5 cheap
  P-frame decodes from a keyframe instead of up to 11 mixed I/B/P frames.
- Same resolution, frame rate, and duration as before — only the GOP structure
  changed. Desktop grew ~45.4MB → ~47.6MB (+5%), mobile ~21.1MB → ~25.4MB (+20%).

## Small JS tuning to match

`frameDuration` and `minimumSeekInterval` in the scrub effect assumed 30fps;
the source film is actually 24fps (41.6ms/frame). Both constants now match the
real frame rate so the dedupe check and seek cadence line up with actual frame
boundaries instead of being slightly out of phase with them.

## If further smoothness is needed later

The next lever, if the current fix isn't enough on lower-end hardware, is
dropping desktop resolution from 2560×1440 to 1920×1080 — pixel count (and
therefore per-frame decode cost) drops by ~44% for a usually-unnoticeable
quality loss on a background hero film.
