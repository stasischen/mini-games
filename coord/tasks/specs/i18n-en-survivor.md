# Claim It at Term's End English localization

Translate the existing game dictionary, show the existing language toggle on the title screen and fit English layout. Keep Traditional Chinese rendering, rules, scoring, board IDs and saved data. Verify full browser play at phone and desktop sizes. Stop at a local commit; the lead session handles the version bump (games/survivor/version.json), PR and review.

## Result

node tools/i18n-check.mjs survivor: PASS (390x844 and 844x390: Traditional Chinese pixel-identical to main, qps keys, English audit of all scenes). Real language button zh->en->zh at 390x844 and 1280x800: PASS. i18n-mix-test, survivor i18n-files (f547ce3) and test.cjs --layout: PASS. Desktop 1280x800 English play: no errors and no Chinese drawn up to the pause/confirm screens; the scripted idle-death step stops there in Traditional Chinese too, so trial screens were checked at phone sizes only. Known gaps: the Maker editor (and the practice page opened from it) and painted art stay Chinese. Shared checker changes need lead review: tools/i18n-check.mjs resolves a dictionary value that names a top-level object; tools/i18n-english.mjs scrolls survivor's scrollable cards before judging off-screen text.
