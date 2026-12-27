# Pigeon Takeover English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs pigeon-street: PASS (390x844 and 844x390: Traditional Chinese pixel-identical to main, qps keys, English audit of title, day select, tutorial, pause, loss, flight, win, free flight). Desktop 1280x800 English play: no errors, no Chinese drawn by code. The save holds only days, scores, best counts keyed by id and mute; this code was not changed (read in code, no separate old-save replay). Left in Chinese: the baked 4096x2048 sign atlas (title banner, shop signs, plates, notices), following the i18n inventory; English shows the game name in the title panel.
