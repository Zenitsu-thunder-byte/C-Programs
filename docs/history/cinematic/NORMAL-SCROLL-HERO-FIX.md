# Normal scrolling video hero fix

- Removed the 430vh pinned scroll section.
- Removed `position: sticky` from the video hero.
- The entire hero now moves upward with the rest of the page.
- The 30-second video plays normally while visible and stops on its final frame.
- The stage heading and progress bar now follow the video's playback time.
- Removed the "scroll up to reverse" instruction because the video is no longer pinned.
- No SVG/CSS tree overlay is used.
