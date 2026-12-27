# Noisy Alley English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs piano: PASS (390x844 and 844x390: Traditional Chinese pixel-identical to main, qps keys, English audit of title, selection, albums, tutorial, pause, play, free-play recording, loss and win; saves and old title keys unchanged). Desktop 1280x800 English play: no errors, no Chinese drawn. Not exercised in English screenshots: later tracks and their events, resident detail text, calibration prompt.
