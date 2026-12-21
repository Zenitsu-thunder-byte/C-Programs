# Florivow 1.65.1 — Adaptive Garden Gate

This maintenance release fixes the Create Account composition on shorter laptop displays without changing Florivow's authentication logic or the approved Garden Gate visual language.

## Improvements

- Makes the authentication overlay vertically scroll-safe while preserving the centered cinematic presentation on normal displays.
- Adds a dedicated 701px+ / 920px-height laptop layout so 768–900px-tall screens no longer feel clipped or excessively tall.
- Adds a second compact tier for displays 780px tall or shorter.
- Reduces only spacing, seal size, field height, and decorative halo dominance on short screens; readable text is not intentionally miniaturized.
- Keeps the large botanical halo decorative rather than allowing it to determine the form's usable height.
- Keeps internal form scrolling available for validation messages, service alerts, recovery screens, and other dynamic content.
- Adds `scrollbar-gutter: stable` to prevent layout shifts when an internal scrollbar appears.
- Overrides Chrome/Safari autofill so saved account fields remain dark botanical instead of flashing bright blue/white.
- Preserves mobile's conventional rounded card and tall desktop's full cinematic layout.

## Auth logic preserved

No account, recovery-key, cloud/local sync, Remember Me, Demo Garden, focus-trap, legal, validation, or password-visibility logic was changed in this release.
