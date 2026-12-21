# Authentication Step 5 — Accessibility

- Automatically focuses the first relevant field when the dialog opens.
- Traps Tab and Shift+Tab focus inside the authentication dialog.
- Closes the dialog with Escape.
- Returns focus to the exact control that opened authentication when possible.
- Uses the persistent menu button as a fallback if the original trigger was inside the closing full-screen menu.
- Marks background landing-page content inert and hidden from assistive technology while the dialog is open.
- Adds labelled dialog semantics, busy state, and high-contrast keyboard focus rings.
- Does not return focus to the landing page after a successful sign-in, sign-up, or demo entry.
