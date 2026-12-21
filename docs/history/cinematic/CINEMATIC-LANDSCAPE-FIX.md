# Cinematic landscape hero fix

- Cropped the uploaded 1440×2560 source to its real picture area and exported a 1280×720 landscape video.
- Removed the portrait/letterboxed presentation and the duplicated blurred-video layer.
- Removed the CSS/SVG tree overlay from the cinematic hero.
- The real video is now full-bleed, centered, and uses `object-cover object-center`.
- Scroll controls the 30-second video timeline; scrolling upward reverses it.
- Added a poster frame and loading fade so the hero does not appear blank while media initializes.
- Reworked overlays and text placement so the tree stays visible in the center.
