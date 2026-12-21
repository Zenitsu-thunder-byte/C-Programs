# Phase 70 — Guided Garden Tour

Phase 70 replaces the first-time Garden learning burden with a focused coach that operates inside the real playable meadow.

## User flow

1. A glowing empty patch invites the gardener to select it.
2. The Plant action and the first available seed are highlighted.
3. The equipped seed follows the pointer until it is placed.
4. If no water is available, the coach links directly to Today and resumes when the gardener returns.
5. The new plant and Water action are highlighted.
6. After the first watering, the core tour finishes without blocking normal play.
7. When produce first becomes ripe, a lightweight harvest lesson highlights the fruit and Collect action.

## Behaviour

- Tutorial progress is stored inside the account-scoped garden-game state and syncs with the rest of the garden.
- The tour can be skipped or replayed from the Garden status card.
- Existing gardens adapt to an available empty patch or a growing plant instead of assuming a blank state.
- Users with no available seed are directed to the Seed Bank.
- Short screens receive a compact coach layout.
- Reduced-motion users receive static highlights rather than pulsing animations.

## Reliability

- Tutorial state normalization rejects unknown steps and invalid plot IDs.
- The existing garden actions remain the only actions used by the coach; no duplicate planting, watering, or harvest logic was introduced.
- Phase 70 adds regression coverage for persistence, the full guided sequence, the delayed harvest coach, responsive styling, and reduced-motion support.
