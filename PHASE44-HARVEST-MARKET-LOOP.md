# Phase 44 — Harvest Market Loop

Phase 44 gives harvested produce a real purpose while preserving Florivow's local-first design.

## New gameplay loop

1. Complete habits and verified activities to earn water.
2. Grow plants and collect produce.
3. Keep produce as a collection record or sell spare stock.
4. Receive petals that can be spent in the Seed Bank.
5. Use new seeds to expand the garden collection.

## Meadow Market

The Harvest page now supports:

- Selling one item immediately.
- Selling a complete crop stack after confirmation.
- Selling the entire basket after confirmation.
- Rarity-based unit values.
- A live basket-value estimate.
- A recent market-receipt ledger.
- A market-earnings summary.

## Economy values

| Rarity | Petals per item |
| --- | ---: |
| Common | 2 |
| Uncommon | 3 |
| Rare | 5 |
| Epic | 7 |
| Mythic | 10 |
| Legendary | 14 |

The values live in `src/harvestCommerce.js`, which contains pure calculation helpers covered by automated tests.

## Permanent collection progress

Current inventory and collection discovery are now separate concepts. Selling produce removes only the current stock. Once a plant variety has been harvested, its discovery remains stored under the account-scoped `harvest-discoveries-v1` key.

## Safety and persistence

- Stack and basket sales require confirmation.
- Sale quantities are sanitized and cannot exceed current stock.
- Petal balances and inventory are updated from refs to prevent rapid-click stale-state errors.
- The latest 60 market receipts are stored per local account while permanent discovery progress is stored separately.
- Onboarding resets market sales and discovery state with the rest of the garden.
