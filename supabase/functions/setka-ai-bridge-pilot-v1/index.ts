const origins=new Set(["https://setka-ai-bridge-pilot.vercel.app","https://setka-ai-bridge-pilot-834mcdhv4-gb69nnfs7r-7198s-projects.vercel.app"]);
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin");
 const headers:Record<string,string>={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"};
 if(origin&&origins.has(origin)){headers["Access-Control-Allow-Origin"]=origin;headers["Access-Control-Allow-Methods"]="POST, OPTIONS";headers["Access-Control-Allow-Headers"]="authorization, content-type, apikey, x-client-info";}
 const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!origins.has(origin))return reply(403,{error:"Origin not allowed"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,{error:"POST required"});
 const match=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.get("authorization")||"");
 if(!match)return reply(401,{error:"Invalid pilot code"});
 try{
  const length=Number(req.headers.get("content-length")||"0");if(length>16384)return reply(413,{error:"Request too large"});
  const raw=await req.text();if(raw.length>16384)return reply(413,{error:"Request too large"});
  let data;try{data=JSON.parse(raw)}catch{return reply(400,{error:"Invalid JSON"})}
  if(!data||typeof data!=="object"||!["list","submit"].includes(data.op))return reply(400,{error:"Invalid operation"});
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(match[1]));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!base||!key)return reply(503,{error:"Pilot unavailable"});
  const r=await fetch(base+"/rest/v1/rpc/setka_ai_bridge_pilot_v1",{method:"POST",headers:{"Content-Type":"application/json","apikey":key,"Authorization":"Bearer "+key},body:JSON.stringify({p_token_hash:hash,p_op:data.op,p_entries:data.op==="submit"?data.entries:null,p_request_key:data.op==="submit"?data.request_key:null})});
  let result;try{result=await r.json()}catch{return reply(503,{error:"Pilot unavailable"})}
  if(!r.ok)return reply(result?.code==="28000"?401:r.status>=500?503:400,{error:result?.code==="28000"?"Invalid or expired pilot code":"Request rejected by the pilot"});
  return reply(200,result);
 }catch{return reply(503,{error:"Pilot unavailable"})}
});