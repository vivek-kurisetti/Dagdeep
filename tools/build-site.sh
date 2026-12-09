#!/usr/bin/env bash
# Assemble the deployable site. Used by CI and for local previews.
#   bash tools/build-site.sh _site https://vivek-kurisetti.github.io/Dagdeep/
set -euo pipefail
OUT="${1:-_site}"
SITE="${2:-http://localhost:8080/}"
case "$SITE" in */) ;; *) SITE="$SITE/" ;; esac
cd "$(dirname "$0")/.."
rm -rf "$OUT"; mkdir -p "$OUT"
cp index.html *.js *.css manifest.webmanifest "$OUT"/
cp -r zones deep vendor img "$OUT"/
# Optional files, only if present: custom domain, Search Console verification file, Android app links.
[ -f CNAME ] && cp CNAME "$OUT"/
ls google*.html >/dev/null 2>&1 && cp google*.html "$OUT"/
if [ -f twa/assetlinks.json ] && ! grep -q "REPLACE_WITH" twa/assetlinks.json; then
  mkdir -p "$OUT/.well-known" && cp twa/assetlinks.json "$OUT/.well-known/assetlinks.json"
fi
# Absolute URLs for canonical/social tags, plus the optional Search Console meta tag.
sed -i "s#__SITE_URL__#${SITE}#g" "$OUT/index.html"
if [ -n "${GOOGLE_SITE_VERIFICATION:-}" ]; then
  sed -i "s#<meta name=\"author\"#<meta name=\"google-site-verification\" content=\"${GOOGLE_SITE_VERIFICATION}\">\n<meta name=\"author\"#" "$OUT/index.html"
fi
# Crawlable pages for search engines, sitemap.xml and robots.txt.
SITE="$SITE" node tools/prerender.mjs "$OUT"
