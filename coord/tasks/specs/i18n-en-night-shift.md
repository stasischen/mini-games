# Store Night Shift English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs night-shift: PASS (390x844 and 844x390: Traditional Chinese pixel-identical to main, qps keys, English audit through title, album, talk, pause, soup, fight, loss and win; saves unchanged). Desktop 1280x800 English play: no errors, no Chinese drawn. English-only: word wrapping, talk text typed twice as fast so exchanges keep their pace, wider reply tags, fitted title and store sign. Not exercised in English screenshots: Hell mode, bosses up close, blackout/truck/audit events.
