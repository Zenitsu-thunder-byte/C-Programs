# Phase 65 — Visible Clear-Glass Authentication

## Repair

The authentication shell used `height: auto`, while a legacy rule still made
`.lumora-auth-form-pane` absolutely positioned. Absolute children do not add to
the parent height, so the glass shell collapsed into a thin horizontal line.

Phase 65 restores the form pane to normal document flow and keeps scrolling on
`.lumora-auth-form-scroll`. The clear glass appearance, responsive dimensions,
background visibility, and authentication logic are unchanged.
