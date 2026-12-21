# Interaction Vanish Fix

## Root cause
The landing-page reveal animation added an `is-visible` CSS class directly with an IntersectionObserver. Interactive cards also update React state on hover/click. When React re-rendered those cards, it rewrote their `className` and removed the manually injected `is-visible` class, returning them to `opacity: 0`.

## Fix
- Reveal completion now uses the persistent `data-revealed="true"` attribute instead of a React-managed class name.
- Stateful interactive cards no longer own individual reveal states. Their parent grids reveal as one group, so hover/click updates can never hide a card.
- Pointer-position variables reset safely when the cursor leaves a card.
- Process cards, system/poster cards, proof cards, and FAQ items remain visible after every interaction.
