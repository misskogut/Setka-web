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
test -s polar/standalone-v34.html
test -s polar/standalone-v34-cycle-logo3d.html
test -s polar/standalone-research-admin-v1.html
test -s polar/research-v1/polar-experiment-v1.mjs
printf 'Polar release %s staged under /polar\n' "$revision"
