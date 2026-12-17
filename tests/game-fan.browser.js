// Run in an isolated v34 browser after the generated modules are ready.
async function testGameplayFan(){
 const R=window.SetkaPatternRegistryV1,F=window.SetkaFanV1
 const root=document.querySelector('#setkaFan').shadowRoot
 function click(s){const button=root.querySelector(s);if(!button||button.inert)throw Error(s);button.click()}
 function choose(group,i){
  click('#hub');click('#'+group)
  const leaf='.leaf.visible[data-index="'+i+'"]'
  click(leaf)
  if(!root.querySelector(leaf)||root.querySelector('#hub').getAttribute('aria-expanded')!=='true')throw Error('fan collapsed')
  click('#hub')
 }
 click('#hub');click('#depth')
 await new Promise(resolve=>setTimeout(resolve,350))
 if(!root.querySelector('#depth.visible'))throw Error('cube collapsed')
 click('#depth');click('#glyph')
 const first='.leaf.visible[data-index="2"]',second='.leaf.visible[data-index="5"]'
 const hidden=()=>[...root.querySelectorAll('.selection')].every(e=>e.hidden)
 const icons=['#glyph','#motion',first,second].map(s=>root.querySelector(s).innerHTML)
 click(first);click(second)
 if(!hidden()||F.getState().glyph!==5||root.querySelector(second).getAttribute('aria-pressed')!=='true')throw Error('open fan')
 if(['#glyph','#motion',first,second].some((s,i)=>root.querySelector(s).innerHTML!==icons[i]))throw Error('swapped icon')
 click('#glyph')
 if(root.querySelector('#glyphSelection').hidden)throw Error('missing preview')
 click('#motion')
 if(!hidden()||root.querySelectorAll('.leaf.visible').length!==8)throw Error('motion layout')
 click('.leaf.visible[data-index="6"]');click('#hub')
 if(!hidden())throw Error('closed menu')
 click('#hub')
 if(root.querySelectorAll('.selection:not([hidden])').length!==2)throw Error('missing selections')
 click('#glyphPreview')
 if(!hidden()||root.querySelector(second).getAttribute('aria-pressed')!=='true')throw Error('reopen')
 click('#glyph');click('#glyphClear')
 if(F.getState().glyph!==-1||F.getState().motion!==6)throw Error('reset leaked')
 click('#motionClear');click('#hub')
 const canvas=document.createElement('canvas');canvas.width=300;canvas.height=460;canvas.id='patternCanvas'
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const patterns=R.list()
 function sample(){
  return patterns.map(({id})=>{
   const c=R.defaults(id),before=JSON.stringify(c)
   ctx.reset()
   R.render(F.context(ctx,300,460,137),300,460,c,137,false,id)
   if(JSON.stringify(c)!==before)throw Error('Changed config '+id)
   const d=ctx.getImageData(0,0,300,460).data
   let sum=0,light=0
   for(let i=0;i<d.length;i+=4){const v=d[i]+d[i+1]+d[i+2];sum=Math.imul(sum,31)+v|0;light+=v}
   return {id,sum,light}
  })
 }
 const base=sample(),issues=[]
 function check(tag){
  sample().forEach(({id,sum,light},i)=>{
   if(!light||sum===base[i].sum)issues.push([tag,id,light,base[i].light])
  })
 }
 choose('glyph',2);check('glyph');choose('glyph',2)
 choose('motion',6);check('motion');choose('motion',6)
 click('#hub');click('#depth');click('#hub');check('space')
 choose('glyph',9);choose('motion',4);check('combined')
 choose('glyph',9);choose('motion',4);click('#hub');click('#depth');click('#hub')
 if(F.getState().space||F.getState().motion!==-1||F.getState().glyph!==-1)throw Error('reset failed')
 return {count:patterns.length,issues}
}
