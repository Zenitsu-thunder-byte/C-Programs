# Auth Step 3 — Inline validation

- Added field-level validation for name, email, and password.
- Added accessible error messages with `aria-invalid` and `aria-describedby`.
- Added live sign-up password requirements and a three-stage strength meter.
- Sign-in remains compatible with existing six-character local passwords.
- Sign-up now requires eight characters, one uppercase letter, and one number.
- The first invalid field receives focus after submission.
