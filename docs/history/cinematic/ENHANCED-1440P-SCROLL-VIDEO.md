# Enhanced 1440p scroll video

- Replaced the previous 1280×720 hero film with the six enhanced 2560×1440 clips.
- Correct stage order: Seed → Sprout → Tree → Bloom → Fruit → Garden.
- Standardized every stage to 24 FPS.
- Output: H.264 High Profile, 2560×1440, 24 FPS, approximately 35.92 seconds.
- Keyframe interval: one second for responsive scroll seeking.
- Fast-start metadata is placed at the beginning of the MP4.
- The existing requestAnimationFrame scroll-scrubbing and cursor-performance protections remain enabled.
- Audio was removed because the hero is a muted scroll-controlled experience.
