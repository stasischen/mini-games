#!/bin/bash
# Publish the committed build inputs only, even if the source checkout has local edits.
set -euo pipefail
src=${1:?usage: tools/sync-formosa-rush.sh <formosa-rush>}
rev=$(git -C "$src" rev-parse --verify HEAD)
root=$(cd "$(dirname "$0")/.." && pwd)
dest="$root/games/formosa-rush"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
work="$tmp/games/formosa-rush"
mkdir -p "$work"
git -C "$src" archive "$rev" index.html css js vendor i18n.js lang tools/i18n-scenes.mjs tools/i18n-modules.mjs | tar -xf - -C "$work"
if ! cmp -s "$work/i18n.js" "$root/i18n.js"; then
  echo '賽車已提交的 i18n.js 與 mini-games 不一致，請更新來源副本並提交後再同步。' >&2
  exit 1
fi
mv "$work/i18n.js" "$tmp/i18n.js"
# The ES module resolves relative to js/, one level below index.html.
grep -Fq "import('../i18n.js')" "$work/js/locale.js"
sed "s|import('../i18n.js')|import('../../../i18n.js')|" "$work/js/locale.js" > "$tmp/locale.js"
mv "$tmp/locale.js" "$work/js/locale.js"
grep -qx '<script src="i18n.js"></script>' "$work/index.html"
# Exclude the development track.
rm "$work/js/stage-test.js"
test -s "$work/vendor/THREE-LICENSE.txt"
# Register the portal worker even on a first visit via the game URL.
grep -qx '</body>' "$work/index.html"
sed -e 's|src="i18n.js"|src="../../i18n.js"|' -e 's|^</body>$|<script src="../../register-sw.js" defer></script>\
</body>|' "$work/index.html" > "$work/page"
mv "$work/page" "$work/index.html"
# The two upstream lines ending in "; " fail git diff --check.
perl -pi -e 's/; $/;/' "$work/js/props.js" "$work/js/stage-taipei.js"
printf '%s\n' "$rev" > "$work/SOURCE"
# Check the generated fallback against the rewritten portal paths before publishing.
(cd "$tmp" && node "$root/tools/i18n-check.mjs" formosa-rush --static)
mkdir -p "$dest"
rsync -r --delete "$work/" "$dest/"
