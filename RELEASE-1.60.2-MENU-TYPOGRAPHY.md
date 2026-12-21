# Florivow 1.60.2 — Menu Typography Repair

A whole-project typography audit found that the desktop sidebar still contained two Phase 93 wide-screen overrides that shrank the Florivow brand to 0.86rem and the account name to 0.66rem. This release fixes the regression in the owning stylesheet instead of adding another CSS import.

## Authenticated sidebar
- Florivow brand restored to a clear 1.2rem editorial treatment.
- Account name raised to 0.82rem and returned to a single-line ellipsis instead of tiny wrapped text.
- Navigation labels raised to 0.94rem with a stronger active state and tighter tracking.
- Section labels, brand subtitle, vitality copy, and account metadata now use a consistent readable hierarchy.
- Collapsed-rail behavior, icon geometry, navigation logic, and accessibility remain unchanged.

## Public landing menu
- Chapter titles now use Florivow's editorial display face to match the reference landing page.
- Preview title uses the same display hierarchy.
- Preview body and menu metadata were raised slightly for legibility.

No garden, habit, authentication, storage, fitness, or reward logic was changed.
