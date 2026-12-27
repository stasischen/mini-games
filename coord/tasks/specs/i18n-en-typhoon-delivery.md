# Typhoon Delivery English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs typhoon-delivery: PASS (390x844 and 844x390: Traditional Chinese matches main, qps keys, English audit of all scenes; old save reads identically in English). English play also run at 390x844, 844x390 and 1280x800: no errors, no Chinese drawn; screenshots reviewed. Real language button zh->en->zh at 390x844 and 1280x800: PASS. Painted street signs in the 3D art stay Chinese.
