# Florivow Phase 1

## Completed

1. Account-scoped storage for habits, missions, garden plots, inventory, currencies, fitness data, preferences, profile, timers, and reward locks.
2. One-time migration for users upgrading from the previous global `vg-*` storage format.
3. Separate demo garden namespace.
4. Clean three-step onboarding for newly registered accounts.
5. Starter-habit selection with a minimum of two and maximum of four habits.
6. Clean opening balances: 0 petals, 0 water, 1 wild seed, and zero streak history.
7. Account-only JSON export and safer account/demo deletion behavior.
8. Profile display name now updates the sidebar without mixing account data.
9. ESLint 9 configuration and a corrected lint script.

## Important behavior

- Existing users keep their old saved progress automatically.
- Brand-new accounts always start clean, even when stale legacy data exists in the browser.
- Demo changes never alter the real account.
