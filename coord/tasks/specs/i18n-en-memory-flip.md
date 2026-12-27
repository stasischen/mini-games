# Where's the Prize? English localization

Translate the existing game text, expose the existing language toggle on the title screen, and fit English on phone and desktop. Preserve Traditional Chinese rendering, rules, scoring, board IDs and saved data. Stop at a local commit; the lead session handles the PR and review.

## Verification (local)

i18n-check PASS with the existing autoplay scenes (30 English scenes; zh pixel-identical to origin/main at 390x844 and 844x390; old save read in English identical). A one-off local run with 23 extra screens per size also passed (not committed). Real-time browser test PASS at 1280x800 and 375x667. Screenshots viewed. Minor: powder/balloon prize book labels are small.
