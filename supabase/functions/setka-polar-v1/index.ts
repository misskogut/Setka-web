import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
const H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
const reply=(body:any,status=200)=>new Response(JSON.stringify(body),{status,headers:H});
const uuid=(s:any)=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const sha=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const VERSION='polar-research-v1';
const limited=(v:any)=>typeof v==='string'?v.slice(0,300):null;
async function user(token:any){
 if(typeof token!=='string'||!token||token.length>200)return null;
 const a=await db.from('prototype_v40_tester_sessions').select('tester_id').eq('token_hash',await sha(token)).is('revoked_at',null).gt('expires_at',new Date().toISOString()).maybeSingle();
 if(a.error)throw a.error;if(!a.data)return null;
 const q=await db.from('prototype_v40_tester_accounts').select('tester_id,active,consent_at,consent_version').eq('tester_id',a.data.tester_id).maybeSingle();
 if(q.error)throw q.error;return q.data?.active&&q.data.consent_at&&q.data.consent_version==='research-v2-2026-09-17'?q.data.tester_id:null;
}
async function admin(key:any){
 if(typeof key!=='string'||!key.trim()||key.length>300)return false;
 const q=await db.from('admin_keys').select('id').eq('key_hash',await sha(key.trim())).eq('active',true).maybeSingle();if(q.error)throw q.error;return !!q.data;
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:H});
 if(req.method!=='POST')return reply({error:'method'},405);
 try{
  const raw=await req.text();if(raw.length>300000)return reply({error:'request_too_large'},413);
  const b=JSON.parse(raw);
  if(b.action==='admin-list'||b.action==='admin-frames'||b.action==='admin-replay-window'||b.action==='admin-connection-window'){
   if(!await admin(b.adminKey))return reply({error:'invalid_admin_key'},403);
   if(b.action==='admin-connection-window'){
    const tester=limited(b.testerId),connection=limited(b.connectionId),from=Date.parse(b.from),to=Date.parse(b.to);
    if(!tester||!connection||!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to-from>15000)return reply({error:'invalid_window'},400);
    const frames=await db.from('setka_polar_frames_v1').select('id,received_at,sensor_time_ns,metric,raw_b64,context,setka_polar_captures_v1!inner(tester_id,revoked_at)').eq('setka_polar_captures_v1.tester_id',tester).is('setka_polar_captures_v1.revoked_at',null).eq('context->>connectionId',connection).eq('metric','ecg').gte('received_at',new Date(from).toISOString()).lt('received_at',new Date(to).toISOString()).order('received_at').limit(301);
    if(frames.error)throw frames.error;return reply({items:frames.data.slice(0,300),truncated:frames.data.length>300});
   }
   if(b.action==='admin-replay-window'){
    const tester=limited(b.testerId),session=limited(b.sessionId),from=Date.parse(b.from),to=Date.parse(b.to);
    if(!tester||!session||!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to-from>15000)return reply({error:'invalid_window'},400);
    const check=await db.from('prototype_v41_account_sessions').select('session_id').eq('tester_id',tester).eq('session_id',session).maybeSingle();if(check.error)throw check.error;if(!check.data)return reply({items:[],unconfirmed:true});
    const frames=await db.from('setka_polar_frames_v1').select('id,received_at,sensor_time_ns,metric,raw_b64,context,setka_polar_captures_v1!inner(tester_id,revoked_at)').eq('setka_polar_captures_v1.tester_id',tester).is('setka_polar_captures_v1.revoked_at',null).eq('context->>sessionId',session).gte('received_at',new Date(from).toISOString()).lt('received_at',new Date(to).toISOString()).order('received_at').limit(301);
    if(frames.error)throw frames.error;return reply({items:frames.data.slice(0,300),truncated:frames.data.length>300});
   }
   if(b.action==='admin-list'){
    const from=Math.max(0,Math.min(10000,Number(b.offset)||0));
    const q=await db.from('setka_polar_captures_v1').select('id,tester_id,created_at,consent_at').is('revoked_at',null).order('created_at',{ascending:false}).range(from,from+49);if(q.error)throw q.error;return reply({items:q.data});
   }
   if(!uuid(b.captureId))return reply({error:'invalid_capture'},400);
   const c=await db.from('setka_polar_captures_v1').select('id').eq('id',b.captureId).is('revoked_at',null).maybeSingle();if(c.error)throw c.error;if(!c.data)return reply({error:'not_found'},404);
   const offset=Math.max(0,Math.min(100000,Number(b.offset)||0));
   const q=await db.from('setka_polar_frames_v1').select('id,received_at,sensor_time_ns,metric,raw_b64,context').eq('capture_id',b.captureId).order('received_at').order('id').range(offset,offset+199);if(q.error)throw q.error;return reply({items:q.data});
  }
  const owner=await user(b.sessionToken);if(!owner)return reply({error:'auth_or_consent_required'},401);
  if(b.action==='my-captures'){
   const x=await db.from('setka_polar_captures_v1').select('id').eq('tester_id',owner).is('revoked_at',null).order('created_at',{ascending:false}).limit(500);if(x.error)throw x.error;return reply({items:x.data});
  }
  if(!uuid(b.captureId))return reply({error:'invalid_capture'},400);
  const q=await db.from('setka_polar_captures_v1').select('id,tester_id,revoked_at').eq('id',b.captureId).maybeSingle();if(q.error)throw q.error;
  if(b.action==='consent'){
   if(b.accept!==true||b.version!==VERSION)return reply({error:'explicit_consent_required'},400);
   if(q.data){if(q.data.tester_id!==owner||q.data.revoked_at)return reply({error:'forbidden'},403);return reply({ok:true,captureId:b.captureId})}
   const a=await db.from('setka_polar_captures_v1').insert({id:b.captureId,tester_id:owner,consent_version:VERSION});if(a.error)throw a.error;return reply({ok:true,captureId:b.captureId});
  }
  if(!q.data||q.data.tester_id!==owner||q.data.revoked_at)return reply({error:'forbidden'},403);
  if(b.action==='revoke'){
   const a=await db.from('setka_polar_captures_v1').update({revoked_at:new Date().toISOString()}).eq('id',b.captureId).eq('tester_id',owner);if(a.error)throw a.error;return reply({ok:true});
  }
  if(b.action!=='upload'||!Array.isArray(b.frames)||!b.frames.length||b.frames.length>50)return reply({error:'invalid_batch'},400);
  const rows=[];
  for(const f of b.frames){
   if(!uuid(f.id)||f.captureId!==b.captureId||!Array.isArray(f.raw)||f.raw.length<1||f.raw.length>2048||!f.raw.every((v:any)=>Number.isInteger(v)&&v>=0&&v<=255)||!['ecg','accelerometer','unsupported_frame'].includes(f.metric)||!Number.isFinite(Date.parse(f.receivedAt)))return reply({error:'invalid_frame'},400);
   rows.push({id:f.id,capture_id:b.captureId,received_at:new Date(f.receivedAt).toISOString(),sensor_time_ns:typeof f.sensorTimeNs==='string'&&/^\d{1,20}$/.test(f.sensorTimeNs)?f.sensorTimeNs:null,metric:f.metric,raw_b64:btoa(String.fromCharCode(...f.raw)),context:{connectionId:limited(f.connectionId),sessionId:limited(f.sessionId),visitId:limited(f.visitId),exposureId:limited(f.exposureId),patternId:limited(f.patternId),configKey:limited(f.configKey),phase:limited(f.phase),protocolId:limited(f.protocolId),protocolStage:limited(f.protocolStage),rate:Number.isFinite(f.rate)?f.rate:null,format:Number.isFinite(f.format)?f.format:null,clockBasis:'notification_received_at'}});
  }
  // UUID collisions with another capture are never acknowledged as successful.
  const ids=rows.map(r=>r.id);const existing=await db.from('setka_polar_frames_v1').select('id,capture_id').in('id',ids);if(existing.error)throw existing.error;if(existing.data.some(r=>r.capture_id!==b.captureId))return reply({error:'frame_conflict'},409);
  const a=await db.from('setka_polar_frames_v1').upsert(rows,{onConflict:'id',ignoreDuplicates:true});if(a.error)throw a.error;
  const check=await db.from('setka_polar_frames_v1').select('id').eq('capture_id',b.captureId).in('id',ids);if(check.error)throw check.error;return reply({ok:true,acceptedIds:check.data.map(r=>r.id)});
 }catch(_){return reply({error:'request_failed'},500)}
});
