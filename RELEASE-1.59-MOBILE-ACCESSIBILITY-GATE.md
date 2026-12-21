# Florivow 1.59 — Mobile & Accessibility Gate

Release 1.59 is the cross-project release gate for phones, tablets, touch input, keyboards, screen readers, reduced motion, and changing mobile browser viewports.

## Garden help restored

- The final one-screen Garden intentionally hides its retired side panel, but that also hid the old Guide controls.
- Tour, Guide, and ambience controls now live beside the visible My Garden, Seed Bank, and Harvest tiles.
- Guide opens as a readable in-meadow card with three complete steps and a clear close action.
- Escape closes the Guide and `aria-expanded` communicates its state.
- The original one-screen meadow, 4×2 field, plot action dock, planting, watering, collecting, and progression remain unchanged.

## Mobile viewport and safe areas

- The dashboard now follows `window.visualViewport` height and offset when available.
- Drawers and dialogs stay inside the visible area when browser chrome or the software keyboard changes the viewport.
- Workspaces, top bars, the mobile dock, and modal backdrops respect device safe-area insets.
- Narrow pages guard against accidental horizontal overflow and long copy reflows instead of clipping.
- Short landscape screens use scroll-safe dialog positioning.

## Touch and responsive layout

- Garden, Harvest, Collection, drawer, modal, and section controls use a 44px minimum physical target.
- Mobile Today and Garden workspace navigation remains a three-tile grid instead of turning into a heavy horizontal strip.
- Harvest stack actions reorganise from three columns to one column on narrow phones.
- Labels that previously reached 7–10px in dense Garden and Harvest controls now have a 12px floor.
- Text inputs retain a 16px mobile size to prevent unwanted browser zoom.

## Keyboard and screen readers

- Route changes focus the new page heading; the workspace remains the safe fallback.
- Shared responsive drawers now trap Tab and Shift+Tab, close with Escape, restore focus to their trigger, and expose `aria-haspopup`, `aria-expanded`, `aria-controls`, and a labelled dialog.
- Existing route announcements, progressbar names, dialog labels, skip links, and reward descriptions remain intact.

## Motion and contrast

- The final release layer respects both OS reduced-motion and the Profile reduced-motion preference.
- Touch devices no longer receive hover-lift movement.
- More-contrast and forced-color modes strengthen the new Guide and drawer boundaries.

## Verification

Run `npm run verify` to execute linting, all tests, the project audit, and the production build.
