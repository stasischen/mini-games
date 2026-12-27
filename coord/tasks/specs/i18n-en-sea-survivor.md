# It Flies! English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs sea-survivor: PASS (390x844 and 844x390: Traditional Chinese pixel-identical to main, qps keys, English audit of title, selection, shop, tutorial, pause, loss, play, level, boss, win; old save reads identically in English). Desktop 1280x800 English play: no errors, no Chinese drawn. Real language button zh->en->zh at 390x844 and 1280x800: PASS.
