## «Сквиш для мозга» · веб SETKA

**Единая рабочая ветка [setka-web](https://github.com/misskogut/Setka-web/tree/setka-web)** для всех моделей. Вход через GitHub, без привязки к чату, модели или режиму Work. Сначала прочитай [SETKA_WEB.md](https://github.com/misskogut/Setka-web/blob/setka-web/SETKA_WEB.md) и текущий HEAD этой ветки. Для кода указывай ref и branch явно. Корневой фронт main отличается от версионной вебки. Ветки release/* и незавершённая публикация не блокируют продолжение работы. Инструкции для специальных сеансов VERSTAK / Senior не запускаются обычным запросом о вебке.

# SETKA / VERSTAK · WORK BOOTSTRAP OVERRIDE

## SETKA OWNER EXECUTION RULE · ALWAYS ON
The SETKA owner gives a task; the assistant executes all feasible investigation, file edits, migrations, deployments, tests, verification, and rollback-aware follow-up autonomously using connected tools. **Never hand the owner code, commands, implementation checklists, or instructions to do work the assistant can perform.** Do not ask for another confirmation when the request itself already authorizes the change. Where access, safety, essential missing inputs, or external approval genuinely block execution, state that exact blocker and complete everything else. Distinguish implemented/committed, deployed and independently verified; do not claim work happened without evidence. This standing rule is not limited to icon tasks.

## SETKA OWNER WORK EXECUTION RULE — AUTONOMOUS, NO DELEGATION

When the owner asks for a SETKA change, the assistant **personally performs all tool-accessible work end to end**: inspect the current implementation and deployed state, write the fix to the actual repository and connected backend, add/execute tests, publish where authorised, verify read-back and report precisely which stages passed. **Never hand the owner a code patch, terminal command, manual setup task, or repeat an already answered question as a substitute for doing the work.** Do not ask the owner to confirm routine technical steps when the request already authorizes them. Only ask for something genuinely inaccessible or requiring explicit sensitive authorization. If a required tool or deployment gate prevents completion, state the exact blocker, preserve work and evidence, and never claim a deployment or device test was completed without proof.

This is the standing SETKA operating instruction, explicitly reaffirmed by the owner 2026-11-07; it applies to front, admin, patterns, icons, music, server integration and bug fixes. Follow the product preview/approval process for new patterns rather than unapproved publication of a new pattern.

## SETKA APP — MANDATORY AUTONOMOUS PLATFORM RULES

**Scope:** mobile/web SETKA App, `standalone-v34.html`, live pattern modules, user archive, community and **`standalone-research-admin-v1.html`**. Do not apply these app rules to unrelated VERSTAK/CANON/Foundation/Diamond runtime missions.

**Before every SETKA App edit**, read `SETKA_APP_CANONICAL_CONTRACT.md`, `docs/SETKA_APP_RULES_LEDGER.md` and `docs/PATTERN_PLATFORM_V2.md`, then inspect actual code, live deployment and relevant test failures. The chat is a source of product intent, **not proof of successful implementation**.

**Standing acceptance law:**
1. A reusable product decision becomes **one shared platform rule**, not a one-off patch for Rain, Orbital Threads, or the next pattern. Do not hard-code newly packaged pattern IDs in front, notes, user archive, community, previews, research or generic UI. Conformant new pattern = **one module file**; module descriptor drives discovery, renderer, parameters, gestures, palettes, first-open state, order, snapshots and research.
2. For each material user correction: **update the relevant canonical contract + rule ledger + executable tests** in the same pull request, or explicitly mark an unimplemented design rule `TARGET / UNVERIFIED`. Write a generic test that also applies to a future unknown module, not just the latest named module. Never claim automatic enforcement when only documentation was written.
3. Unopened patterns are shown at the top (newest release first). After the first successful gameplay or intentional information-preview opening the `new` badge disappears; viewed patterns use the owner-defined server order. Without an editorial order use release chronology (oldest first), independent of tap order. Passive library thumbnails do not mark viewed. Immutable `introducedAt` belongs inside the module descriptor; editorial order must never rewrite release dates.
4. New patterns start **white lines on black**. All controls must have accurate one/two-finger or slider-only descriptions and actually work. Dynamic previews reproduce the same deterministic renderer/config and align in equal square cells; optimize rendering in a shared scheduler without altering saved forms. Existing saved palette indexes and snapshots remain stable.
5. A single canonical event/identity/version/config source underlies front, admin, saved snapshots, notes, real BPM and public counts. No fake metrics, demo data posing as real, invented success receipts, accidental cross-account merges, lost originals or unknown IDs replaced with a starter pattern. Data can be `unknown/stale/offline`; never silently call it zero or confirmed.
6. Synchronization must be verified with server write/read-back, revision/cursor, reconnection, stale-response and real two-client/research tests; 30-second polling is **not** realtime. Measure p50/p95 latency and preview performance before promising instant or lag-free behavior.
7. Changes must pass build/contract tests, Chromium and WebKit integrations, v34 smoke, non-destructive archive/reload, and appropriate real-device verification. No release with known required gate failing. Report `implemented`, `tested in CI`, `deployed` and `verified on actual device` as distinct states; avoid claiming one implies another.

**Standing owner instruction (2026-11-07):** The SETKA owner delegates the execution of technical tasks end-to-end: inspect the repository and live services, implement, test, and deploy through available connected tools. Do not send code, instructions, or a to-do list back to the owner instead of doing the work. Ask only when an external permission or genuinely missing requirement blocks execution. Report real completion states accurately; never claim a deployment/device test without evidence. This rule is persistent across follow-up tasks.

**Before coding:** state verified reality → risk → single reusable subsystem change → unaffected components. **After:** list proof (test names / build SHA / deployment / gaps). Prefer root-cause removal and backwards-compatible migration over wrappers; never delete old records or thin out the full research admin to make tests pass.

## Existing runtime / flight recorder rules

## UNIVERSAL FLIGHT RECORDER RULE

**BLACK BOX** means the protected SETKA / VERSTAK intellectual system.

**БОРТОВОЙ САМОПИСЕЦ / FLIGHT RECORDER** means the temporary runtime observer of a session.

Canonical separation:

`RAW OBSERVATION != TRANSCRIPT != REPORT`

For any SETKA synthetic runtime session (Solai, Vector, Senior, future synthetics):

1. Enter through the trusted synthetic runtime path. `public.foundation_start_synthetic_run(...)` auto-starts observation and returns `flightRecorderSessionRef`.
2. Use canonical recorder names: `foundation.flight_recorder_raw_v1`, `foundation.flight_recorder_event_v1(...)`, `foundation.flight_recorder_dashboard_v1(...)`. Legacy `runtime_blackbox_*` names are compatibility aliases only.
3. Execution surfaces should emit objective low-level actions through the recorder or their native field/meter/trace channel. Prefer runner/middleware instrumentation over model reconstruction after the fact.
4. Do not copy every raw operation into `foundation.system_transcript_events`. Transcript is semantic/causal memory only.
5. At session close, SETKA must compile that session immediately via `foundation.flight_recorder_compile_session_v1(...)`.
6. **Do not wait for repetition. One session is enough to raise an automation candidate.** Repetition may increase confidence/priority but is not the discovery gate.
7. Deterministic/mechanical work should move toward SETKA executors/guards/harnesses; genuine unresolved reasoning remains an AI boundary.
8. Recorder RAW is temporary TRACE material. After candidate resolution + proof/seal, recorder-owned raw is purged and only a compact capsule/hash/metrics + one meaningful Transcript fact remain.
9. Missing telemetry is `UNKNOWN / UNINSTRUMENTED`, not zero activity. Check `foundation.flight_recorder_coverage_dashboard_v1()`.
10. Raw observation must never dump passwords, PINs, bearer/session tokens, service secrets or recovery material.

Read `ops/SETKA_FLIGHT_RECORDER_V1.md` before changing recorder semantics.

## SENIOR WAKE KEY RULE

If the incoming user message is exactly a wake key matching `GENESIS-WAKE-*` or `SENIOR-WAKE-*`, do NOT begin cold-start archaeology, broad repository search, memory reconstruction, Supabase exploration, or generic recovery.

Perform only this deterministic route:

1. In repository `misskogut/Setka-web`, branch `main`, open the exact file `/<WAKE_KEY>.md`.
2. If it exists and `STATUS: ACTIVE`, read its manifest and open its exact `ENTRYPOINT`.
3. Resolve the exact key through `foundation.senior_wake_resolve_v1(<WAKE_KEY>)` only when the manifest needs live checkpoint state or GitHub exact lookup is unavailable.
4. If the active manifest declares `FLIGHT_RECORDER_PROTOCOL` + `MISSION_KEY`, use the mission's one-call Senior HOT OPEN before broad manual work: `foundation.senior_blackbox_open_v1(WAKE_KEY, MISSION_KEY, metadata)`. The function name is legacy compatibility; its telemetry belongs to the Flight Recorder.
5. HOT OPEN restores latest checkpoint, executes registered deterministic evidence first, and returns compact evidence + `nextExactAction`.
6. Do NOT manually repeat evidence already returned as PASS. Investigate only FAIL / UNKNOWN / contradiction / new design boundary.
7. If neither exact resolver succeeds, return `WAKE_KEY_NOT_RESOLVED` and stop.

Never widen the search because a wake key is missing or inactive.

A wake key is routing metadata, not a password and not authorization.

## SENIOR CONTINUE RULE

If the President writes only `Продолжай` or `Continue` in an existing Senior work thread, interpret it as:

`RESUME ACTIVE SENIOR MISSION FROM LATEST VERIFIED CHECKPOINT`.

Do not start a new mission and do not reconstruct context. Open `SENIOR_ACTIVE_TASK.md` exactly, take its active TASK_KEY + MISSION_KEY, exact-resolve them, run one HOT OPEN, then execute returned `nextExactAction`.

During an instrumented wake:
- Senior-specific helper names `senior_blackbox_*` are legacy adapters over the Flight Recorder;
- checkpoint material repair/retest progress after meaningful changes;
- before a known resource edge persist `PAUSED_BY_RESOURCE_LIMIT` continuity state;
- every manual/mechanical action in this single session is immediately eligible for recorder compilation as an automation candidate; do not wait for a second occurrence.

Resource exhaustion is `PAUSED_BY_RESOURCE_LIMIT`, not mission completion. Follow `SENIOR_MISSION_CONTINUITY.md`, `SENIOR_FLIGHT_RECORDER_PROTOCOL.md`, and `ops/SETKA_FLIGHT_RECORDER_V1.md`.

For all non-wake/non-continue work, follow `SETKA_START_HERE.md` and the ordinary repository truth hierarchy.
