import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../standalone-observations-v1.js';
const O=globalThis.SetkaObservationsV1;
const at='2026-12-08T10:00:00Z';
test('only independently selected moods contribute, inherited contexts do not',()=>{
 const d={notes:[{id:'a',observedAt:at,noteMoodV1:4},{id:'b',observedAt:at,noteContextV1:{mood:4}},{id:'c',observedAt:at,noteMoodV1:null,noteContextV1:{mood:2}}],sessions:[{id:'s',startedAt:at,preState:2,postState:5,feedbackSubmittedAt:'2026-12-08T10:30:00Z'},{id:'free',startedAt:at,preState:3,isExploration:true}]};
 assert.deepEqual(O.moodObservations(d).map(x=>x.id).sort(),['note-mood:a','session-mood:s:post','session-mood:s:pre']);
});
test('unrated state is not zero, repeated checkin ID is not counted twice, inherited context is not measurement',()=>{
 const x={id:'c',symptomId:'s',observedAt:at,intensity:0};
 const d={symptoms:[{id:'s',name:'Усталость'}],checkins:[x,x],notes:[{id:'n',observedAt:at,noteUnratedStatesV1:[{id:'s',name:'Усталость'}],noteContextV1:{states:[{id:'s',intensity:9}]}}]};
 assert.equal(O.stateObservations(d).length,2);
 assert.deepEqual(O.stateObservations(d,{includeUnrated:false}).map(x=>x.intensity),[0]);
 d.events=[{type:'day_state_v1',id:'remove',wallAt:at,payload:{day:'2026-12-08',symptomId:'s',selected:false,replacesCheckId:'note-state:n:s'}}];
 assert.deepEqual(O.stateObservations(d).map(x=>x.id),['c']);
});
test('daily state and session checkins use the same projection, session data survives manual correction',()=>{
 const d={checkins:[{id:'pre',symptomId:'s',phase:'pre',observedAt:at,intensity:7}],events:[{type:'day_state_v1',id:'daily',wallAt:'2026-12-08T11:00:00Z',payload:{day:'2026-12-08',symptomId:'s',selected:true,intensity:null,replacesCheckId:'pre'}}]};
 assert.deepEqual(O.stateObservations(d).map(x=>[x.id,x.intensity]),[['pre',7],['daily',null]]);
 assert.equal(O.stateObservations(d,{includeDayEvents:false}).length,1);
});
test('note factory preserves context and a retry cannot duplicate or resurrect a deleted note',()=>{
 const src=fs.readFileSync('standalone-core-v34.js','utf8'),a=src.indexOf('  function createNoteRecord('),b=src.indexOf('  function noteComposer()',a);
 const run=new Function('data','assert',`let seq=0;const id=p=>p+'-'+(++seq),localOffset=()=>180;${src.slice(a,b)}
 const n=createNoteRecord({text:'test',noteOriginV1:'bio',contextRef:{id:'pulse'}});assert.equal(n.contextRef.id,'pulse');assert.equal(storeNoteRecord(n),true);assert.equal(storeNoteRecord(n),true);assert.equal(data.notes.length,1);
 const retry={...n,text:'edited'};assert.equal(storeNoteRecord(retry),true);assert.equal(data.notes[0],retry);data.settings.noteDeletionsV1={[n.id]:'2026-12-08T12:00:00Z'};assert.equal(storeNoteRecord(n),false);`);
 run({notes:[],settings:{}},assert);
});
