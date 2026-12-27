# You Look Hungry English localization

Translate the existing game text, expose the existing language toggle on the title screen, and fit English on phone and desktop. Preserve Traditional Chinese rendering, rules, scoring, board IDs and saved data. Stop at a local commit; the lead session handles the PR and review.

## Verification (local)

- `node tools/i18n-check.mjs clown-catch`: PASS (390x844, 844x390; Traditional Chinese identical to origin/main 054ea64, 12 English scenes each, old save read identical).
- Real-time browser run at 1280x800 and 375x667: switch to English, start, pause, reload keeps language, switch back; no console errors.
