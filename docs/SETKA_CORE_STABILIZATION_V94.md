# SETKA v94 — stabilization stage 1

- Events and States use transient multi-selection; one confirmation commits existing canonical record types. No new stored collection, draft record, or duplicated view data.
- Today remains immediate, with 500ms same-category/intensity tap protection. New state intensity revisions preserve occurrence identity.
- Direct mood readings use the common observation projection; AI reads that projection. Duplicate explicit legacy aliases are suppressed; existing archive records are not bulk deleted. Saved note context badges come from real observations, not day snapshots.
- New note state marks (including unrated) use existing checkins. Historical encodings remain readable.
- Verification: synthetic projection and draft commit tests in tests/setka-core-stabilization-v94.test.mjs; no physical iPhone, backend deployment, two-device concurrent sync, or full existing regression suite verification yet. Note/editor and AI write paths are not fully unified. Cloud last-write-wins and archive size limits require coordinated client/server migration; do not describe v94 as complete stabilization.
