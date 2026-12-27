# Half Sugar No Ice English localization

Translate the existing game text, expose the existing language toggle on the title screen, and fit English on phone and desktop. Preserve Traditional Chinese rendering, rules, scoring, board IDs and saved data. Stop at a local commit; the lead session handles the PR and review.

## Verification (local)

i18n-check PASS (24 English scenes; zh pixel-identical to origin/main at 390x844 and 844x390; old save read in English identical). Real-time browser test PASS at 1280x800 and 375x667: switch, start, pause, reload keeps English, switch back, no console errors. Screenshots viewed. Minor: on the 390 stamp card the shift names are tight in their cells.
