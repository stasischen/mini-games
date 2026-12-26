#!/bin/bash
# Publish the committed build inputs only, even if the source checkout has local edits.
set -euo pipefail
src=${1:?usage: tools/sync-formosa-rush.sh <formosa-rush>}
rev=$(git -C "$src" rev-parse --verify HEAD)
dest=$(cd "$(dirname "$0")/.." && pwd)/games/formosa-rush
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -C "$src" archive "$rev" index.html css js vendor | tar -xf - -C "$work"
# Mirror tools/build-site.sh (macOS realpath lacks its -m flag).
rm "$work/js/stage-test.js"
test -s "$work/vendor/THREE-LICENSE.txt"
# Register the portal worker even on a first visit via the game URL.
grep -qx '</body>' "$work/index.html"
sed 's|^</body>$|<script src="../../register-sw.js" defer></script>\
</body>|' "$work/index.html" > "$work/page"
mv "$work/page" "$work/index.html"
# The two upstream lines ending in "; " fail git diff --check.
perl -pi -e 's/; $/;/' "$work/js/props.js" "$work/js/stage-taipei.js"
printf '%s\n' "$rev" > "$work/SOURCE"
mkdir -p "$dest"
rsync -r --delete "$work/" "$dest/"
