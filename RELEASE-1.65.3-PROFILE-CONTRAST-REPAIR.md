# Florivow 1.65.3 — Profile Contrast Repair

This patch repairs low-contrast Profile text without redesigning the page.

- Removes `.profile-goal` from the generic light-surface brand rule that conflicted with the dark Profile identity hero.
- Restores the Primary Goal panel to a translucent botanical surface with readable light text.
- Raises contrast for Garden title / XP metadata inside the dark hero.
- Keeps locked achievements visually muted using icon treatment and neutral surfaces instead of fading the entire card.
- Adds regression coverage so Profile hero text cannot become light-on-light again.
