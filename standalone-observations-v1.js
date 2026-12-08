// Canonical read projections shared by the participant and research UI.
(function(root) {
  "use strict";
  function noteUnratedCheckins(d){
    const out=[],defs=d.symptoms||[];
    for(const n of d.notes||[])for(const x of Array.isArray(n.noteUnratedStatesV1)?n.noteUnratedStatesV1:[]){
      const name=String(x?.name||"").trim();if(!name)continue;
      const def=defs.find(s=>s.id===x.id)||defs.find(s=>String(s.name||"").toLowerCase()===name.toLowerCase());
      const symptomId=def?.id||"legacy-note-state:"+name.toLowerCase(),observedAt=x.observedAt||n.observedAt;
      if(!Number.isFinite(Date.parse(observedAt)))continue;
      out.push({id:"note-state:"+n.id+":"+symptomId,symptomId,label:def?.name||name,noteId:n.id,phase:"standalone",sessionId:null,intensity:null,observedAt,localOffsetMinutes:x.localOffsetMinutes??n.localOffsetMinutes,source:"note"})
    }
    return out
  }
  function stateObservations(d,{includeUnrated=true,includeDayEvents=true}={}){
    const replaced=new Set(),latest=new Map();
    for(const e of (d.events||[]).filter(e=>e.type==="day_state_v1").sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload;if(!p?.symptomId||!p.day)continue;
      if(p.replacesCheckId)replaced.add(String(p.replacesCheckId));
      latest.set(p.day+"|"+p.symptomId,e)
    }
    const rows=[...(d.checkins||[]),...noteUnratedCheckins(d)].filter(x=>!replaced.has(String(x.id))||["pre","post"].includes(x.phase));
    if(includeDayEvents)for(const e of latest.values()){
      const p=e.payload;if(p.selected!==true)continue;
      rows.push({id:e.id,symptomId:p.symptomId,label:p.label,sessionId:null,phase:"standalone",intensity:Number.isInteger(p.intensity)&&p.intensity>=0&&p.intensity<=10?p.intensity:null,observedAt:e.wallAt,localOffsetMinutes:p.localOffsetMinutes,day:p.day,source:"day",event:e})
    }
    const valid=rows.filter(x=>Number.isFinite(Date.parse(x.observedAt))&&(includeUnrated||Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=10));
    return [...new Map(valid.map(x=>[String(x.id),x])).values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))
  }

  function moodObservations(d){
    const out=[];
    const put=(id,value,observedAt,localOffsetMinutes,source,sourceId,phase)=>{
      if([1,2,3,4,5].includes(value)&&Number.isFinite(Date.parse(observedAt)))out.push({id,value,observedAt,localOffsetMinutes,source,sourceId,phase})
    };
    for(const s of d.sessions||[]){
      if(s.isExploration||s.sessionType==="exploration"||s.requestKey==="explore")continue;
      put("session-mood:"+s.id+":pre",s.preState,s.startedAt,s.localOffsetMinutes,"session",s.id,"pre");
      put("session-mood:"+s.id+":post",s.postState,s.feedbackSubmittedAt||s.endedAt,s.feedbackLocalOffsetMinutes??s.localOffsetMinutes,"session",s.id,"post")
    }
    for(const n of d.notes||[])if(Object.prototype.hasOwnProperty.call(n,"noteMoodV1"))
      put("note-mood:"+n.id,n.noteMoodV1,n.noteMoodAtV1||n.observedAt,n.noteMoodOffsetV1??n.localOffsetMinutes,"note",n.id);
    for(const e of primaryEventObservations(d))put("event-mood:"+e.id,e.mood,e.observedAt,e.localOffsetMinutes,"event",e.id);
    for(const c of stateObservations(d,{includeDayEvents:false}))
      if(Object.prototype.hasOwnProperty.call(c,"linkedMoodV1"))put("state-mood:"+c.id,c.linkedMoodV1,c.observedAt,c.localOffsetMinutes,"state",c.id);
    return [...new Map(out.map(x=>[x.id,x])).values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))
  }
  // A primary event is an occurrence, not a day-wide category toggle. Corrections
  // append to the existing day_context_v1 stream and keep the occurrence identity.
  function primaryEventObservations(d){
    const latest=new Map();
    for(const e of (d.events||[]).filter(x=>x.type==="day_context_v1"&&x.payload?.occurrenceId).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt)))latest.set(e.payload.occurrenceId,e);
    return [...latest.values()].filter(e=>e.payload.selected===true&&e.payload.key&&e.payload.label&&Number.isFinite(Date.parse(e.payload.observedAt||e.wallAt))).map(e=>{const p=e.payload;return {id:p.occurrenceId,key:p.key,label:p.label,source:"event",sourceId:p.occurrenceId,observedAt:p.observedAt||e.wallAt,localOffsetMinutes:p.localOffsetMinutes,mood:p.mood??null,noteId:p.noteId||null,stateCheckinIds:Array.isArray(p.stateCheckinIds)?p.stateCheckinIds:[]}}).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  // Explicit links only. A snapshot of the day's context is not a new occurrence.
  function linkedEventObservations(d){
    const out=new Map(primaryEventObservations(d).map(e=>[e.id,e]));
    function collect(row,source){
      for(const x of Array.isArray(row.linkedEventsV1)?row.linkedEventsV1:[]){
        const key=String(x?.key||"").trim(),label=String(x?.label||"").trim();
        const observedAt=x?.observedAt||row.observedAt;
        if(!key||!label||!row.id||!Number.isFinite(Date.parse(observedAt)))continue;
        const id=source+"-event:"+row.id+":"+key;
        out.set(id,{id,key,label,source,sourceId:row.id,observedAt,localOffsetMinutes:x.localOffsetMinutes??row.localOffsetMinutes});
      }
    }
    for(const n of d.notes||[])collect(n,"note");
    for(const c of stateObservations(d,{includeDayEvents:false}))collect(c,"state");
    return [...out.values()].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  function eventObservations(d){
    const latest=new Map();
    for(const e of (d.events||[]).filter(x=>x.type==="day_context_v1"&&!x.payload?.occurrenceId).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload;if(!p?.day||!p.key)continue;latest.set(p.day+"|"+p.key,e)
    }
    const rows=[...latest.values()].filter(e=>e.payload.selected===true).map(e=>({id:e.id,key:e.payload.key,label:e.payload.label,source:"day",sourceId:e.id,observedAt:e.wallAt,localOffsetMinutes:e.payload.localOffsetMinutes,day:e.payload.day}));
    return [...rows,...linkedEventObservations(d)].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
  }
  root.SetkaObservationsV1=Object.freeze({noteUnratedCheckins,stateObservations,moodObservations,linkedEventObservations,primaryEventObservations,eventObservations});
})(globalThis);
