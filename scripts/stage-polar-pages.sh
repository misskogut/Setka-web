#!/usr/bin/env bash
set -euo pipefail
revision="$(tr -d '\r\n' < scripts/polar-pages-revision.txt)"
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
# Pin the experiment: a future unreviewed polar push cannot affect the normal site.
git fetch --no-tags --depth=1 origin "$revision"
[[ "$(git rev-parse FETCH_HEAD)" = "$revision" ]]
test ! -e polar
mkdir polar
git archive "$revision" | tar -x -C polar
(
  cd polar
  GITHUB_SHA="$revision" sh scripts/build-polar-preview.sh
)
# Version both levels of the Pulse module graph for every release.
sed -i -E "s@standalone-pulse-v1\.mjs(\?[^\"]*)?\"@standalone-pulse-v1.mjs?rev=$revision\"@g" polar/standalone-v34.html polar/standalone-v34-cycle-logo3d.html
sed -i -E "s@biosquish-v1\.mjs(\?[^']*)?'@biosquish-v1.mjs?rev=$revision'@g" polar/standalone-pulse-v1.mjs
grep -Fq "standalone-pulse-v1.mjs?rev=$revision" polar/standalone-v34-cycle-logo3d.html
grep -Fq "biosquish-v1.mjs?rev=$revision" polar/standalone-pulse-v1.mjs
# Keep the research admin entry and its BioSquish dependency on the same release.
sed -i -E "s@research-v1/app\.mjs(\?[^\"]*)?\"@research-v1/app.mjs?rev=$revision\"@g" polar/standalone-research-admin-v1.html
sed -i -E "s@biosquish-v1\.mjs(\?[^']*)?'@biosquish-v1.mjs?rev=$revision'@g; s@polar-admin-v1\.mjs(\?[^']*)?'@polar-admin-v1.mjs?rev=$revision'@g" polar/research-v1/app.mjs
grep -Fq "research-v1/app.mjs?rev=$revision" polar/standalone-research-admin-v1.html
grep -Fq "biosquish-v1.mjs?rev=$revision" polar/research-v1/app.mjs
node --check polar/research-v1/app.mjs
node --check polar/research-v1/biosquish-v1.mjs
test -s polar/standalone-v34.html
test -s polar/standalone-v34-cycle-logo3d.html
test -s polar/standalone-research-admin-v1.html
test -s polar/research-v1/polar-experiment-v1.mjs
printf 'Polar release %s staged under /polar\n' "$revision"
