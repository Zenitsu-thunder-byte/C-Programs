# Phase 61 — Mobile glass authentication

## What changed

- The authentication card no longer becomes a full-screen opaque sheet on phones.
- A visible outer gutter keeps the garden background in view and provides a reliable tap-outside area that returns to the landing page.
- The card uses a lighter olive tint with stronger `backdrop-filter` blur, so the garden remains visible as soft scenery through the glass.
- Mobile spacing, heading size, inputs, tabs and controls were compressed slightly so sign-in remains balanced while create-account scrolls safely inside the card.
- Safe-area insets are respected on notched phones.

## Interaction

The existing overlay click handler closes authentication when the user taps outside the card. The dialog itself stops propagation, so taps inside the form do not close it.
