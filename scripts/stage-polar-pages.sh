#!/usr/bin/env bash
set -euo pipefail
pool="$PWD/_setka-assets"
cache="${SETKA_PREVIEW_CACHE_DIR:-}"
mkdir -p "$pool"
if [[ -n "$cache" ]]; then
  mkdir -p "$cache/releases" "$cache/assets"
  cp -a "$cache/assets/." "$pool/"
fi
node scripts/compact-polar-release.mjs --self-test
stage_release() {
  local target="$1" revision="$2"
  [[ "$target" =~ ^polar(-[0-9]{4}-[0-9]{2}-[0-9]{2}(-[a-z0-9-]+)?)?$ ]]
  [[ "$revision" =~ ^[0-9a-f]{40}$ ]]
# Restore only a verified snapshot of the exact immutable revision.
  test ! -e "$target"
  if [[ -n "$cache" && -d "$cache/releases/$target" ]] && node scripts/compact-polar-release.mjs --verify "$cache/releases/$target" "$revision" "$pool"; then
    cp -a "$cache/releases/$target" "$target"
    printf 'Reused verified Polar release %s under /%s\n' "$revision" "$target"
    return
  fi
# Pin the experiment: a future unreviewed polar push cannot affect the normal site.
git fetch --no-tags --depth=1 origin "$revision"
[[ "$(git rev-parse FETCH_HEAD)" = "$revision" ]]
test ! -e "$target"
mkdir "$target"
git archive "$revision" | tar -x -C "$target"
(
  cd "$target"
  GITHUB_SHA="$revision" sh scripts/build-polar-preview.sh
)
# Version both levels of the Pulse module graph for every release.
sed -i -E "s@standalone-pulse-v1\.mjs(\?[^\"]*)?\"@standalone-pulse-v1.mjs?rev=$revision\"@g" "$target/standalone-v34.html" "$target/standalone-v34-cycle-logo3d.html"
sed -i -E "s@biosquish-v1\.mjs(\?[^']*)?'@biosquish-v1.mjs?rev=$revision'@g" "$target/standalone-pulse-v1.mjs"
grep -Fq "standalone-pulse-v1.mjs?rev=$revision" "$target/standalone-v34-cycle-logo3d.html"
grep -Fq "biosquish-v1.mjs?rev=$revision" "$target/standalone-pulse-v1.mjs"
# Keep the research admin entry and its BioSquish dependency on the same release.
sed -i -E "s@research-v1/app\.mjs(\?[^\"]*)?\"@research-v1/app.mjs?rev=$revision\"@g" "$target/standalone-research-admin-v1.html"
sed -i -E "s@biosquish-v1\.mjs(\?[^']*)?'@biosquish-v1.mjs?rev=$revision'@g; s@polar-admin-v1\.mjs(\?[^']*)?'@polar-admin-v1.mjs?rev=$revision'@g" "$target/research-v1/app.mjs"
grep -Fq "research-v1/app.mjs?rev=$revision" "$target/standalone-research-admin-v1.html"
grep -Fq "biosquish-v1.mjs?rev=$revision" "$target/research-v1/app.mjs"
node --check "$target/research-v1/app.mjs"
node --check "$target/research-v1/biosquish-v1.mjs"
test -s "$target/standalone-v34.html"
test -s "$target/standalone-v34-cycle-logo3d.html"
test -s "$target/standalone-research-admin-v1.html"
test -s "$target/research-v1/polar-experiment-v1.mjs"
  node scripts/compact-polar-release.mjs "$target" "$revision" "$pool"
  if [[ -n "$cache" ]]; then
    rm -rf "$cache/releases/$target"
    cp -a "$target" "$cache/releases/$target"
    cp -a "$pool/." "$cache/assets/"
  fi
  printf 'Polar release %s staged under /%s\n' "$revision" "$target"
}
stage_release polar "$(tr -d '\r\n' < scripts/polar-pages-revision.txt)"
while read -r target revision extra; do
  [[ -z "$target" || "$target" == \#* ]] && continue
  [[ -z "$extra" ]]
  stage_release "$target" "$revision"
done < scripts/polar-pages-releases.txt
