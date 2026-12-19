import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit} from 'playwright';
import {installPublicationCatalog} from './publication-fixture.mjs';
const port=49329, base=`http://127.0.0.1:${port}`;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<40;i++){try{if((await fetch(base+'/standalone-v34.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
  const engine=process.env.SETKA_BROWSER==='webkit'?webkit:chromium;
  browser=await engine.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.route('**/functions/v1/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,items:[],notes:[],sessions:[],metrics:{},profile:{}})}));
  await installPublicationCatalog(page);
  await page.goto(base+'/standalone-v34.html',{waitUntil:'domcontentloaded'});
  await page.locator('#allPatternsPanel .pattern-tile').first().waitFor();
  async function geometry(){return page.evaluate(()=>{
    const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
    return {app:rect('#app'),canvas:rect('#patternCanvas'),tile:rect('#allPatternsPanel .pattern-tile'),cols:getComputedStyle(document.querySelector('#allPatternsPanel')).gridTemplateColumns.split(' ').length,width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth};
  })}
  for(const [width,height] of [[1366,768],[1920,1080],[1024,600],[768,600],[390,844]]){
    await page.setViewportSize({width,height});
    const g=await geometry();
    assert.ok(Math.abs(g.app.width-width)<1);assert.ok(Math.abs(g.app.height-height)<1);
    assert.equal(g.overflow,false);assert.ok(Math.abs(g.tile.width-g.tile.height)<1);
    assert.ok(width>=1024?g.cols>4:g.cols===4,JSON.stringify(g));
    console.log('LAYOUT PASS',width,height,g.cols);
  }
  await page.setViewportSize({width:1366,height:768});
  // Future modules inherit square layout without adding an ID to shared code.
  await page.evaluate(()=>{const tile=document.createElement('button');tile.className='pattern-tile';tile.dataset.patternId='future-layout-test';document.querySelector('#allPatternsPanel').append(tile)});
  const future=await page.locator('[data-pattern-id="future-layout-test"]').boundingBox();
  assert.ok(Math.abs(future.width-future.height)<1);
  await page.evaluate(()=>document.querySelector('[data-pattern-id="future-layout-test"]').remove());
  await page.locator('#st34Nav [data-p="today"]').click();
  await page.locator('#st34Layer').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('#st34Layer').getBoundingClientRect().bottom<=document.querySelector('#st34Nav').getBoundingClientRect().top);
  const sheet=await page.locator('#st34Layer').boundingBox();assert.ok(sheet.width>520&&sheet.width<1366);
  await page.getByRole('button',{name:'Свернуть карточку',exact:true}).click();
  await page.locator('#st34Layer').waitFor({state:'hidden'});
  await page.locator('#allPatternsPanel .pattern-tile[data-pattern-id="tentacle-orbit"]').click({position:{x:20,y:20}});
  await page.getByRole('button',{name:'Просто посмотреть',exact:true}).click();
  await page.locator('#gameScreen.active').waitFor();
  for(const [width,height] of [[1366,768],[1024,600],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>{const a=document.querySelector('#app').getBoundingClientRect(),c=document.querySelector('#patternCanvas');return Math.abs(parseFloat(c.style.width)-a.width)<1&&Math.abs(parseFloat(c.style.height)-a.height)<1});
    const g=await geometry();assert.ok(Math.abs(g.canvas.width-width)<1);assert.ok(Math.abs(g.canvas.height-height)<1);
  }
  await page.locator('#libraryButton').click();
  await page.locator('#libraryScreen.active').waitFor();
  await page.reload();await page.locator('#allPatternsPanel .pattern-tile').first().waitFor();
  assert.equal((await geometry()).cols,4);
  console.log('DESKTOP / MOBILE / RESIZE / SHEET / FUTURE TILE / RELOAD PASS');
  // APP-142: exercise the actual three-face entry, including every desktop
  // choice and the WebKit touch return to the ordinary navigation.
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await phone.route('**/functions/v1/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,items:[],notes:[],sessions:[],metrics:{},profile:{}})}));
  await installPublicationCatalog(phone);
  await phone.goto(base+'/standalone-v34-cycle-logo3d.html',{waitUntil:'domcontentloaded'});
  await phone.waitForFunction(()=>window.SETKA_CYCLE_LAB&&window.SETKA_VERTICAL_LOGO_LAB&&window.__SETKA_SHEET_LAYOUT_V1__&&!document.documentElement.hasAttribute('data-setka-boot'));
  await phone.addScriptTag({path:'tests/desktop-dock.browser.js'});
  assert.equal(await phone.evaluate(()=>testDesktopDock()),true);
  await phone.close();
  console.log('REVERSE DESKTOP / ORDINARY TAB / SINGLE LIVE PANEL PASS');
} finally {await browser?.close();server.kill()}
