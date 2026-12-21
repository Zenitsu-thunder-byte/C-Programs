# Image asset optimization

## Changes

- Converted all six garden catalogue images to WebP.
- Resized source artwork to realistic retina-display dimensions instead of shipping 2K assets into 30–180 px UI slots.
- Replaced the runtime 2560×1440 JPEG poster with a full-resolution WebP.
- Added a dedicated 1200×630 JPEG for Open Graph and Twitter previews.
- Added native lazy loading and asynchronous decoding to garden and below-the-fold imagery.
- Left the already-small system card images as JPEG because WebP versions were larger.

## Result

- Garden catalogue artwork: about 4.49 MB → about 333 KB.
- Tomato artwork: about 3.12 MB → about 50 KB.
- Runtime hero poster: about 673 KB → about 365 KB.
- Total local still-image payload: about 5.62 MB → about 1.30 MB.

The visible dimensions and transparent cutout quality are preserved for the sizes used in the interface.
