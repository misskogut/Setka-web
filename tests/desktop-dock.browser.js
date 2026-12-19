// Run on a fresh local v34 cycle/logo page in an isolated browser context.
async function testDesktopDock(){
 const find=s=>document.querySelector(s);
 const click=s=>find(s).click();
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const nav=key=>click('#st34Nav button[data-p="'+key+'"]');
 const order=()=>[...document.querySelectorAll('#st34Nav button')].map(b=>b.dataset.p).join();
 const original=order();
 const turn=async back=>{
  SETKA_CYCLE_LAB.flip(back);
  for(let i=0;i<100&&document.body.classList.contains('cycle-flip-active');i++)await wait(50);
  check(SETKA_CYCLE_LAB.getSide()===(back?'cycle':'setka'),'turn');
 };
 nav('me');
 const keys=[...document.querySelectorAll('.st-dock-scroll [data-key]')].map(e=>e.dataset.key);
 for(const key of keys)click('.st-dock-scroll [data-key="'+key+'"] button');
 check(order()==='today,me','fixed endpoints');
 for(const key of keys)click('.st-dock-add');
 check(order()===original,'restore');
 check(getComputedStyle(find('.st-desk-spin')).animationTimingFunction==='linear','preview');
 for(const [i,key] of ['today','notes','pulse','symptoms','events'].entries()){
  if(i)nav('me');
  click('.st-desk-options button:nth-child('+(i+2)+')');
  nav('me');await turn(true);
  check(find('#setkaCycleBack').dataset.desktop===key,'selected surface');
  check(find('#setkaCycleBack #st34Layer:not(.hidden)')&&document.querySelectorAll('#st34Layer').length===1,'single live panel');
  const panel=find('#st34Layer'),surface=getComputedStyle(panel);
  check(panel.classList.contains('st-desktop-surface'),'desktop presentation');
  check(surface.borderTopWidth==='0px'&&surface.borderRadius==='0px'&&surface.transform==='none','no sheet frame or transform');
  check(getComputedStyle(find('#st34SheetGrip')).display==='none','no resize handle');
  const bounds=panel.getBoundingClientRect(),back=find('#setkaCycleBack').getBoundingClientRect();
  check(Math.abs(bounds.width-back.width)<2&&bounds.height>back.height-150,'fills desktop above dock');
  nav('me');
  check(!panel.classList.contains('st-desktop-surface')&&getComputedStyle(find('#st34SheetGrip')).display!=='none','ordinary tab remains a sheet');
  click('#st34SheetGrip');
  check(panel.classList.contains('st-desktop-surface'),'return restores desktop');
  await turn(false);
  check(find('body > #st34Layer.hidden')&&!panel.classList.contains('st-desktop-surface'),'front restored');
 }
 nav('me');click('.st-desk-current button');nav('me');await turn(true);
 check(getComputedStyle(find('#setkaCycleBack iframe')).display!=='none','cycle');
 await turn(false);
 return true;
}

// Browser driver check for the WebKit path where pointer capture consumes
// the native click. Use an isolated page with touch enabled.
async function testDesktopGrip(page){
 const tap=s=>page.locator(s).first().tap();
 const me='#st34Nav [data-p=me]';
 await tap(me);
 await tap('.st-desk-options button:nth-child(5)');
 await tap(me);
 await page.evaluate(()=>window.SETKA_CYCLE_LAB.flip(true));
 await page.waitForFunction(()=>window.SETKA_CYCLE_LAB.getSide()==='cycle');
 for(const value of [true,false]){
  await page.evaluate(v=>window.SETKA_VERTICAL_LOGO_LAB.flip(v),value);
  await page.waitForFunction(v=>window.SETKA_VERTICAL_LOGO_LAB.getSide()===(v?'logo':'cycle')&&!window.SETKA_VERTICAL_LOGO_LAB.getState().animating,value);
 }
 await tap('#st34Nav [data-p=events]');
 await tap('#st34SheetGrip');
 await page.waitForFunction(()=>document.querySelector('#st34Layer .st-title').textContent==='Состояния');
 await page.waitForFunction(()=>document.querySelector('#st34Layer').classList.contains('st-desktop-surface'));
 await tap('#st34Nav [data-p=symptoms]');
 await page.waitForFunction(()=>window.SETKA_CYCLE_LAB.getSide()==='setka');
}
