#!/bin/sh
set -eu
for f in standalone-pulse-v1.mjs research-v1/polar-h10.mjs research-v1/polar-analysis-v1.mjs research-v1/polar-lab-v1.mjs research-v1/polar-experiment-v1.mjs research-v1/polar-admin-v1.mjs research-v1/pulse-ui.mjs research-v1/replay.mjs research-v1/app.mjs; do node --check "$f"; done
node --test tests/setka-polar-h10.test.mjs tests/setka-polar-analysis-v1.test.mjs tests/setka-polar-lab-v1.test.mjs
node scripts/build-pattern-manifest.mjs
GITHUB_SHA="${VERCEL_GIT_COMMIT_SHA:-${GITHUB_SHA:-}}" node scripts/build-standalone-release.mjs
