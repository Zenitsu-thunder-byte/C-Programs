# Phase 15 — Landing motion performance and FAQ interaction cleanup

## Interaction model

- FAQ answers expand only from the trigger button (mouse click, Enter, or Space).
- Pointer hover changes spotlight, background, icon, and text treatment only. It never changes accordion height.
- The first answer is open by default; the accordion remains single-open and the active answer can be closed.
- Closed regions use both `aria-hidden` and `inert`, so future links or controls cannot remain keyboard-focusable while hidden.

## Motion ownership

`data-faq-scroll-item` and `data-finale-stat` are scroll-owned nodes. They must not also receive `data-reveal` or `data-card-reveal`.

- Generic reveal attributes: one-time entrance animation.
- FAQ/finale attributes: motion controlled by `src/motion/landingScrollChapters.js`.
- Heading masks may still use `data-reveal` because their vertical mask animation is applied to an inner span, while chapter motion moves the outer line.

## Runtime performance

- The old permanent animation loop was removed.
- Frames are requested only while smooth scrolling is moving, after resize/visibility changes, or when an observed chapter needs an update.
- The loop is cancelled while `document.visibilityState === "hidden"`.
- IntersectionObserver gates the words band, FAQ, stats, and footer chapters.
- Generic whole-section parallax was removed; motion is applied to smaller child elements.
- FAQ rows use opacity and translate/scale only. Blur is not used.
- `will-change` is applied only during row/stat entrance or while an active chapter is being updated.
- FAQ and finale rows settle permanently after entrance, and an open FAQ row is immediately frozen at its final transform.

## Accordion stability

- Answer height uses `grid-template-rows: 0fr → 1fr`.
- Bottom spacing lives on the answer paragraph, so padding is not animated alongside height.
- The answer inner wrapper keeps `min-height: 0`, `overflow: hidden`, and a stable compositing transform for Safari.

## Product claims

Landing numbers now come from `src/productConfig.js` and are described as current product behavior rather than marketing guarantees:

- 35-day progress heatmap
- 8 current garden plots
- 1 standard water reward per saved completion
- GPS required only for protected run rewards

## Motion tuning

Append `?motionDebug=1` to the landing-page URL to show a small overlay with active chapter progress values. The overlay is never created during normal use.
