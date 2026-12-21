# Scroll Video — High Quality Restoration

- Restored the original 1280×720, 24fps, ~34 MB all-intra H.264 master.
- Kept the optimized scroll-scrubbing code, requestAnimationFrame scheduling, capped seek updates, GPU progress transform, and temporary cursor-filter suspension while scrolling.
- The original master contains a keyframe on every frame, making it suitable for scroll-controlled seeking without the quality loss of the previous 18 MB re-encode.
