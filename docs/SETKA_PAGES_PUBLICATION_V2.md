# SETKA preview publication v2 — 2026-12-08

The version manifest remains append-only. Every existing app front and research-admin URL stays at its original slug and exact pinned source commit. No app runtime source, account namespace, data format, or origin is changed.

GitHub Pages requires a complete site artifact: it cannot accept a delta deployment. The optimization is inside staging and upload:
- Build each pinned source revision as before (including its canonical manifest and Pulse validation).
- Retain the standalone front/admin runtime, dynamically selectable pattern packages, module trees and discovered local dependencies. Do not replicate unrelated repository trees, tests, docs or backup archives in every version. The normal root publication remains intact.
- Share only audited classic script / self-contained CSS candidates via SHA-256 immutable same-origin URLs. Keep modules, script-location-sensitive resources and files with remaining local references in their original paths. Required direct front/admin verification files are always preserved.
- Verify cached snapshots and shared assets with per-file SHA-256. Reuse exact validated snapshots; build only missing revisions. Cache compact snapshots outside the artifact.
- Cache only the expensive stable-root logo gate by exact Git tree contents excluding the two preview pin manifests. All other stable gates still run; each new preview also runs its own build validation.
- Do not cancel an active Pages deploy on another push. Pending pushes can coalesce; the append-only manifest contains all earlier releases.
- Verify old front/admin entry assets and all unique shared resources after deployment. No old version is pointed at mutable latest assets.

Historical links guaranteed by this workflow are the app and admin preview entries and their retained runtime dependencies; unrelated development files accidentally present under old preview folders are not part of the application contract. Their original source remains in Git and the normal root site is unaffected. The first compact migration rebuilds the historical snapshots once. Actual artifact size and duration must be measured in Actions, not assumed.
