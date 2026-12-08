import test from 'node:test';
import assert from 'node:assert/strict';
import '../standalone-observations-v1.js';
const O=globalThis.SetkaObservationsV1;
test('day clock preserves local time, coalesces hour and keeps chronological colors',()=>{const p={"1":"#ff435f","2":"#ff9655","3":"#f4d45d","4":"#4fd39a","5":"#c45cff"},row={"notes":[{"observedAt":"2026-12-08T05:10:00Z","localOffsetMinutes":180},{"observedAt":"2026-12-08T05:20:00Z","localOffsetMinutes":180}]},t=O.dayTimeline(row,[{wallAt:'2026-12-08T05:00:00Z',payload:{value:1,localOffsetMinutes:180}},{wallAt:'2026-12-08T08:00:00Z',payload:{value:5,localOffsetMinutes:180}}],[]);assert.deepEqual(t.hours.map(x=>x.hour),[8,11]);assert.equal(O.moodColorAt(t.moods,479,p),'#eeeeee');assert.equal(O.moodColorAt(t.moods,480,p),p[1]);assert.equal(O.moodColorAt(t.moods,1439,p),p[5]);});
