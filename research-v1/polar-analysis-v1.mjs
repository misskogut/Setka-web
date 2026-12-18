// Research-only metrics: uniform 4 Hz interpolation and one-sided Welch PSD.
export function rrSpectrum(values){
 if(!Array.isArray(values)||values.length<100||values.some(x=>!Number.isFinite(x)||x<300||x>2000))return null;
 let elapsed=0;const times=values.map(v=>(elapsed+=v/1000));
 if(elapsed<290)return null;
 const y=[];let j=0;for(let t=times[0];t<=elapsed;t+=.25){while(j+1<times.length&&times[j+1]<t)j++;if(j+1>=times.length)break;const f=(t-times[j])/(times[j+1]-times[j]);y.push(values[j]+f*(values[j+1]-values[j]))}
 const N=512,fs=4,df=fs/N,win=Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),norm=fs*win.reduce((a,b)=>a+b*b,0);
 const psd=new Float64Array(N/2+1);let segments=0;
 for(let start=0;start+N<=y.length;start+=N/2){const x=y.slice(start,start+N),mean=x.reduce((a,b)=>a+b,0)/N;for(let i=0;i<N;i++)x[i]=(x[i]-mean)*win[i];for(let k=1;k<=N/2;k++){let re=0,im=0;for(let i=0;i<N;i++){const a=2*Math.PI*k*i/N;re+=x[i]*Math.cos(a);im-=x[i]*Math.sin(a)}psd[k]+=(re*re+im*im)*(k===N/2?1:2)/norm}segments++}
 if(segments<2)return null;
 const bins=Array.from(psd,(p,k)=>({hz:k*df,power:p/segments}));const band=(lo,hi)=>bins.filter(x=>x.hz>=lo&&x.hz<hi).reduce((a,x)=>a+x.power*df,0);
 const lf=band(.04,.15),hf=band(.15,.4),peaks=bins.filter(x=>x.hz>=.15&&x.hz<=.4).sort((a,b)=>b.power-a.power);
 // RR modulation is not a direct respiration measurement. A distinct peak is required.
 const peak=peaks[0],rest=peaks.filter(x=>Math.abs(x.hz-peak.hz)>2*df),noise=rest.reduce((a,x)=>a+x.power,0)/Math.max(1,rest.length);
 const respiratoryModulation=hf>1&&peak.power>Math.max(noise*5,1)?peak.hz*60:null;
 return {lf,hf,respiratoryModulation,segments,bins:bins.filter(x=>x.hz<=.4)};
}
export const PROTOCOL=[{key:'baseline',label:'Покой до воздействия',seconds:300},{key:'visual',label:'Сквиш без звука',seconds:300},{key:'audiovisual',label:'Тот же сквиш со звуком',seconds:300},{key:'recovery',label:'Покой после воздействия',seconds:300}];
export function makeProtocol(now=()=>Date.now(),emit=()=>{}){
 let current=null;
 const valid=stages=>Array.isArray(stages)&&stages.length>=2&&stages.length<=6&&stages.every(x=>PROTOCOL.some(y=>y.key===x.key)&&Number.isInteger(x.seconds)&&x.seconds>=300&&x.seconds<=1200)&&stages[0].key==='baseline'&&new Set(stages.map(x=>x.key)).size===stages.length;
 function mark(type,extra={}){emit(type,{protocolId:current.id,stage:current.stages[current.index]?.key||null,plannedSeconds:current.stages[current.index]?.seconds||null,at:new Date(now()).toISOString(),...extra})}
 return {state:()=>current?{...current,stage:current.stages[current.index],elapsed:Math.max(0,now()-current.started)}:null,start(id,stages=PROTOCOL){if(current||!valid(stages))return false;current={id,index:0,started:now(),stages:stages.map(x=>({...PROTOCOL.find(y=>y.key===x.key),seconds:x.seconds}))};mark('polar_protocol_stage_start');return true},next(){if(!current||now()-current.started<current.stages[current.index].seconds*1000)return false;mark('polar_protocol_stage_end',{durationMs:now()-current.started});if(current.index===current.stages.length-1){mark('polar_protocol_finish');current=null}else{current.index++;current.started=now();mark('polar_protocol_stage_start')}return true},cancel(reason='user'){if(current){mark('polar_protocol_cancel',{reason});current=null}}};
}
export function bioTarget({bpm,baseline,min,max,base,previous,step}){
 if(![bpm,baseline,min,max,base,previous,step].every(Number.isFinite)||bpm<35||bpm>200||baseline<=0||max<=min||step<=0)return null;
 const span=max-min,limit=span*.1,target=Math.max(min,Math.min(max,base+Math.max(-limit,Math.min(limit,(bpm-baseline)/20*limit))));
 const next=previous+Math.max(-span*.02,Math.min(span*.02,target-previous));
 return Math.max(min,Math.min(max,min+Math.round((next-min)/step)*step));
}
