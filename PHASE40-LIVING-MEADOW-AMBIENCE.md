# Phase 40 — Living Meadow Ambience

The garden scene now feels alive while keeping motion lightweight and non-blocking.

## Added

- Slowly drifting background clouds and a soft pulsing sun.
- Animated pond ripples and distant bird silhouettes.
- Three small butterflies with different flight paths on desktop.
- Subtle fireflies and decorative grass tufts.
- Gentle whole-bush swaying rather than animating every leaf individually.
- A water splash and soil ripple each time a plant is watered.
- Responsive motion reduction on tablets and phones.
- Full `prefers-reduced-motion` support for ambient animations.

## Performance approach

The effects primarily animate `transform`, individual transform properties, and opacity. Decorative elements ignore pointer events, and lower-priority effects are hidden at smaller breakpoints.
