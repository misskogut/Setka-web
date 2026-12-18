# SETKA semantic exchange v2 (release 71)

Язык обмена SETKA: у каждой записи есть id, kind, date, time (HH:mm или null), time_scope, observed_at (null при неизвестном времени), recorded_at (если известен), text, context и ссылки на исходные сущности. context может содержать настроение, состояния, события и подтверждённый контекст цикла. Записи с одинаковым исходным ID или ссылкой на заметку не считай повторным наблюдением. Сводки сессий, данные цикла и каталоги — контекст для анализа, не предложения для перезаписи. Цикл входит в общий разрешённый контекст SETKA при включённой связи с модулем цикла; различай зафиксированное начало менструации, указанную длительность, отметки и визуальный контекст лотоса. Не выводи диагноз, овуляцию, беременность или фазу из недостаточных данных. Не создавай или исправляй записи цикла, пульса или сессий по предположению. Импорт пока поддерживает только note,event,state,mood и их связи. Отсутствие поля означает неизвестность или отсутствие разрешения, а не отрицательный факт.

| Entity | Export | Import |
|---|---|---|
| note, event, state, mood | Typed, dated rows + native note context and references | User-reviewed canonical observations |
| session / free play | Actual duration summaries | Read-only |
| cycle_period, cycle_mark, note.context.cycle | General outbound context opt-in AND existing cycle sharing permission (no separate AI checkbox); canonical ALMA summary, no raw account profile | Read-only; no cycle mutation by AI |
| pulse / RR / ECG | Reserved for consented measured summaries; not exported by this release | Read-only; no invented biometrics |
| audio, raw signals, account/technical secrets | Excluded | Not supported |

No new storage model. Date-only rows carry null clock time, never a technical timestamp as an observation. Existing note context snapshots and separately projected observations may describe the same fact: use source references, do not count twice. Manual private chat for real data. Public encrypted test transport synthetic only. No automated private exchange. Static inspection only, live browser and full semantic coverage pending.

Release 73: the incoming permission describes conversation-derived context rather than articles. Outgoing consent covers all available integrated context. Existing pairs without prior cycle consent must re-enable the expanded outgoing scope; existing ALMA sharing controls remain respected. No transport change.
