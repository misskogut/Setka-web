const endpoint="https://gfchgaphzhxufwdhrcis.supabase.co/rest/v1/rpc/setka_ai_bridge_pilot_v2";
const key="sb_publishable_1jL-x9_kp6rpfGghpSp_OA_OiXDnvsv";
module.exports=async function(req,res){
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="POST")return res.status(405).json({error:"Требуется POST."});
 if(req.headers.origin&&req.headers.origin!=="https://"+req.headers.host)return res.status(403).json({error:"Недопустимый источник."});
 const m=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization||"");
 if(!m)return res.status(401).json({error:"Неверный код."});
 try{
 const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
 if(!b||!["list","submit","review"].includes(b.op)||JSON.stringify(b).length>16384)return res.status(400).json({error:"Некорректный запрос."});
 const upstream=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:key,"x-setka-pilot":m[1]},body:JSON.stringify({p_op:b.op,p_entries:b.op==="submit"?b.entries:null,p_request_key:b.op==="submit"?b.request_key:null,p_proposal_id:b.op==="review"?b.proposal_id:null,p_entry_index:b.op==="review"?b.entry_index:null,p_decision:b.op==="review"?b.decision:null}),signal:AbortSignal.timeout(12000)});
 let data;try{data=await upstream.json()}catch{data=null}
 if(!upstream.ok){const status=data?.code==="28000"?401:upstream.status===402?402:upstream.status>=500?503:400;return res.status(status).json({error:status===401?"Код неверен или истёк.":status===402?"Supabase ограничил доступ к API (402).":status===503?"База временно недоступна.":"Запрос отклонён базой.",upstream_status:upstream.status})}
 return res.status(200).json(data);
 }catch{return res.status(503).json({error:"Не удалось связаться с базой. Попробуй обновить страницу."})}
};