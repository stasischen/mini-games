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
mkdir -p "$tmp/lang/score"
cp "$root/lang/score/"{zh-Hant,en}.js "$tmp/lang/score/"
# Check the generated fallback against the rewritten portal paths before publishing.
(cd "$tmp" && node "$root/tools/i18n-check.mjs" formosa-rush --static)
# Add portal-only scripts after checking the original fallback.
test -s "$root/score-client.js" || { echo 'Missing score-client.js' >&2; exit 1; }
test "$(grep -Fxc '<script src="lang/zh-Hant.js"></script>' "$work/index.html")" = 1
if grep -Fq 'score-client.js' "$work/index.html"; then
  echo 'Unexpected score client in standalone page' >&2
  exit 1
fi
sed 's|^<script src="lang/zh-Hant.js"></script>$|<script src="../../lang/score/zh-Hant.js"></script>\
<script src="../../score-client.js" defer></script>\
&|' "$work/index.html" > "$work/page"
# Version portal assets and changed modules. Keep plain paths for CacheStorage lookups.
v=${rev:0:12}
grep -Fxq "<script>MGI18N.load(['en'])</script>" "$work/page"
sed -E -e "s|^<script>MGI18N[.]load.*</script>$|&<script>MGI18N.load(['en'], '../../lang/score/')</script>|" \
  -e "s#^(<script src|<link rel=\"stylesheet\" href)=\"([^\"]+\.(js|css))\"#\1=\"\2?v=$v\"#g; s#import\('\./js/main.js'\)#import('./js/main.js?v=$v')#" "$work/page" > "$work/index.html"
rm "$work/page"
grep -Fq "import('./js/main.js?v=$v')" "$work/index.html"
perl -pi -e "s|\Qimport('./app.js')\E|import('./app.js?v=$v')|" "$work/js/main.js"
perl -pi -e "s|\Qfrom './ui.js'\E|from './ui.js?v=$v'|" "$work/js/app.js"
# Keep the portal language switch tappable even in the compact landscape layout.
printf '%s\n' '#titleLang{min-height:44px}' >> "$work/css/style.css"
# The compatibility suite checks Chinese labels regardless of the host locale.
perl -pi -e "s/browser.newPage\(\{/browser.newPage({locale:'zh-TW',/" "$work/tools/i18n-modules.mjs"
# Match the injected fault by pathname even when the portal adds a version.
perl -pi -e 's/m\.location\(\)\.url\.endsWith/m.location().url.split("?")[0].endsWith/' "$work/tools/i18n-modules.mjs"
grep -Fq "import('./app.js?v=$v')" "$work/js/main.js"
grep -Fq "from './ui.js?v=$v'" "$work/js/app.js"
(cd "$tmp" && node "$root/tools/i18n-check.mjs" formosa-rush --write-fallback &&
  node "$root/tools/i18n-check.mjs" formosa-rush --static)
mkdir -p "$dest"
rsync -r --delete "$work/" "$dest/"
