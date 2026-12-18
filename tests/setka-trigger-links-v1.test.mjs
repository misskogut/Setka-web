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

test('primary event links note and state by ID without duplicate projection; correction preserves originals',()=>{
 const d={notes:[{id:'n1',observedAt:at}],checkins:[{id:'c1',symptomId:'s',observedAt:at,intensity:null}],events:[{id:'e1',wallAt:at,type:'day_context_v1',payload:{...event,day:'2026-12-08',occurrenceId:'o1',selected:true,mood:3,noteId:'n1',stateCheckinIds:['c1']}},{id:'e2',wallAt:at,type:'day_context_v1',payload:{...event,day:'2026-12-08',occurrenceId:'o2',selected:true}}]};
 assert.equal(O.eventObservations(d).length,2);assert.equal(O.moodObservations(d).length,1);
 d.events.push({id:'e3',wallAt:'2026-12-08T10:00:00Z',type:'day_context_v1',payload:{occurrenceId:'o1',selected:false}});
 assert.equal(O.eventObservations(d).length,1);assert.equal(O.moodObservations(d).length,0);
 assert.equal(d.notes.length,1);assert.equal(d.checkins.length,1);
});
