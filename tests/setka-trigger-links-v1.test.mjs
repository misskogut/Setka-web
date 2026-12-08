import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const sandbox={};vm.runInNewContext(fs.readFileSync(new URL('../standalone-observations-v1.js',import.meta.url),'utf8'),sandbox);
const O=sandbox.SetkaObservationsV1;
const at='2026-12-08T09:00:00Z', event={key:'walk',label:'Прогулка'};
test('same event in two notes and a state stays three occurrences; snapshot is not an occurrence',()=>{
 const d={notes:[{id:'n1',observedAt:at,linkedEventsV1:[event,event]},{id:'n2',observedAt:at,linkedEventsV1:[event]},{id:'old',observedAt:at,noteContextV1:{events:[event]}}],checkins:[{id:'c1',symptomId:'s',observedAt:at,linkedEventsV1:[event],linkedMoodV1:4}],events:[]};
 assert.equal(O.linkedEventObservations(d).length,3);
 assert.equal(O.moodObservations(d).length,1);
 assert.equal(O.moodObservations(d)[0].source,'state');
 d.notes.shift();assert.equal(O.linkedEventObservations(d).length,2);
 d.events.push({id:'remove',type:'day_state_v1',wallAt:at,payload:{day:'2026-12-08',symptomId:'s',selected:false,replacesCheckId:'c1'}});
 assert.equal(O.linkedEventObservations(d).length,1);assert.equal(O.moodObservations(d).length,0);
});
