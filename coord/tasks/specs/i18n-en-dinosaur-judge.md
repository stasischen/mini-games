# Dino Judge English localization

Translate the existing game text, expose the existing language toggle on the title screen, and fit English on phone and desktop. Preserve Traditional Chinese rendering, rules, scoring, board IDs and saved data. Stop at a local commit; the lead session handles the PR and review.

## Verification (local)

- `node tools/i18n-check.mjs dinosaur-judge`: PASS (390x844, 844x390; Traditional Chinese identical to origin/main 054ea64, 11 English scenes each).
- Real-time browser run at 1280x800 and 375x667: switch to English, open the first case, reload keeps language, switch back; no console errors.
- Saved results keep the existing Chinese identity labels, so old records are unchanged.
- Minor: at 375 px the 44 px language button sits very close to the top of the title.
