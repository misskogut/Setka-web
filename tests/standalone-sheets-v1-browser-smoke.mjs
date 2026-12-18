import {installPublicationCatalog} from './publication-fixture.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {chromium,webkit} from 'playwright';
const port=49317,base=`http://127.0.0.1:${port}`;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let browser;
try{
  for(let i=0;i<30;i++){try{if((await fetch(base+'/standalone-v34.html')).ok)break}catch{}await sleep(100)}
  browser=await (process.env.SETKA_BROWSER==='webkit'?webkit:chromium).launch({headless:true,args:process.env.SETKA_BROWSER==='webkit'?[]:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errors=[],api=[];page.on('pageerror',e=>errors.push(e.message));
  // All APIs are intercepted. Synthetic local actions never reach Supabase.
  await page.route('**/functions/v1/**',async route=>{
    api.push(route.request().url());
    await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({ok:true,items:[],metrics:{},notes:[],sessions:[],profile:{}})});
  });
  await installPublicationCatalog(page);
  await page.goto(base+'/standalone-v34.html',{waitUntil:'domcontentloaded'});
  await page.locator('body.setka-sheet-layout').waitFor();
  const dock=page.locator('#st34Nav'),card=page.locator('#st34Layer');
  const tab=key=>dock.locator(`[data-p="${key}"]`);
  assert.deepEqual(await dock.locator('.st-dock-label').allTextContents(),['Сегодня','Заметки','Пульс','Состояния','События','Я']);
  assert.equal(await dock.locator('[data-p="patterns"]').count(),0);
  assert.equal(await dock.locator('button[data-p]').count(),6);
  assert.equal(await dock.locator('[data-p="events"]').count(),1);
  assert.equal(await page.locator('#st34SensorQuick').isVisible(),false);
  assert.equal(await page.locator('#allPatternsPanel .pattern-tile').count(),await page.evaluate(()=>window.SetkaPatternRegistryV1.ids().length));
  await tab('today').click();
  await page.waitForFunction(()=>document.querySelector('#st34Layer').getBoundingClientRect().bottom<=document.querySelector('#st34Nav').getBoundingClientRect().top);
  const cardRect=await card.boundingBox(),dockRect=await dock.boundingBox();
  assert.ok(cardRect.y<=20&&cardRect.height>844*.85,'card must rise to the top of the available screen');
  assert.ok(cardRect.y+cardRect.height<=dockRect.y,'card overlaps the dock');
  assert.equal(await page.locator('#libraryScreen.active').count(),1);
  assert.equal(await tab('today').getAttribute('aria-expanded'),'true');
  await tab('today').click();await card.waitFor({state:'hidden'});
  assert.equal(await tab('today').getAttribute('aria-expanded'),'false');
  await tab('today').click();await card.waitFor({state:'visible'});
  const fixedHeader=page.locator('#stTodayFixedHeader');await fixedHeader.waitFor();const topBefore=(await fixedHeader.boundingBox()).y;
  const grip=page.locator('#st34SheetGrip'),layerBefore=(await card.boundingBox()).height;
  await grip.press('ArrowDown');assert.ok(Math.abs((await fixedHeader.boundingBox()).y-topBefore)<1);
  assert.ok((await card.boundingBox()).height<layerBefore);
  await grip.press('End');
  await page.waitForFunction(()=>document.querySelector('#st34Layer>.st-wrap').getBoundingClientRect().top>=document.querySelector('#stTodayFixedHeader').getBoundingClientRect().bottom);
  await card.locator('.st-wrap').evaluate(el=>el.scrollTop=250);
  assert.ok(Math.abs((await fixedHeader.boundingBox()).y-topBefore)<1);
  assert.ok(await card.locator('.st-wrap').evaluate(el=>el.getBoundingClientRect().top>=document.querySelector('#stTodayFixedHeader').getBoundingClientRect().bottom));
  const gripRect=await grip.boundingBox();await page.mouse.move(gripRect.x+gripRect.width/2,gripRect.y+gripRect.height/2);await page.mouse.down();await page.mouse.move(gripRect.x+gripRect.width/2,gripRect.y+gripRect.height/2+110,{steps:8});await page.mouse.up();
  assert.ok(Math.abs((await fixedHeader.boundingBox()).y-topBefore)<1);
  await grip.press('End');await card.locator('.st-wrap').evaluate(el=>el.scrollTop=0);
  // Test the ring while dates overlap it in both directions, not just when snapped.
  const ring=card.locator('.st-day-carousel-center'),calendarViewport=card.locator('.st-day-carousel-viewport');
  const readRing=()=>ring.evaluate(el=>{const c=getComputedStyle(el),r=el.getBoundingClientRect(),lane=el.previousElementSibling;return {x:r.x,y:r.y,w:r.width,h:r.height,color:c.borderTopColor,opacity:c.opacity,z:Number(c.zIndex),laneZ:Number(getComputedStyle(lane).zIndex),laneIsolation:getComputedStyle(lane).isolation,filter:c.filter,pointer:c.pointerEvents}});
  const baseline=await readRing();assert.equal(baseline.opacity,'1');assert.equal(baseline.laneIsolation,'isolate');assert.equal(baseline.filter,'none');assert.equal(baseline.pointer,'none');assert.ok(baseline.z>baseline.laneZ);
  for(const direction of [-1,1]){
    const v=await calendarViewport.boundingBox(),x=v.x+v.width/2,y=baseline.y+baseline.h/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+direction*v.width/7*.40,y,{steps:6});
    assert.deepEqual(await readRing(),baseline);
    assert.ok(await ring.evaluate(el=>{const r=el.getBoundingClientRect();el.style.pointerEvents='auto';try{for(const sign of [-1,1]){const x=r.x+r.width/2+sign*(r.width/2-1),y=r.y+r.height/2;const stack=document.elementsFromPoint(x,y);const date=stack.find(e=>e.closest('.st-day-carousel-lane'));if(date&&stack.indexOf(el)>stack.indexOf(date))return false}return true}finally{el.style.removeProperty('pointer-events')}}));
    await sleep(150);await page.mouse.up();await sleep(400);assert.deepEqual(await readRing(),baseline);
  }
  await page.getByRole('button',{name:'Информация о вкладке Сегодня'}).click();
  const guide=page.getByRole('dialog',{name:'Информация о вкладке Сегодня'});await guide.waitFor();
  assert.deepEqual(await guide.locator('.st-guide-block h3').allTextContents(),['Календарь','Сквиш дня','Начать сессию','Эмодзи-сквиш','Мои состояния','Что было сегодня?','Заметки','Итоги дня','Пульс','Журнал дня','Что ты узнаёшь о себе']);
  assert.equal(await guide.locator('.st-guide-block').first().locator('h4').textContent(),'Развёрнутый календарь');
  assert.equal(await guide.locator('.st-guide-mood-key>div').count(),5);
  assert.equal(await guide.locator('.st-guide-growth>.st-day-guide-example').count(),7);
  assert.equal(await guide.locator('.st-guide-play-only').count(),1);
  assert.ok((await guide.innerText()).includes('У каждого настроения свой цвет, который отражается на сквише дня.'));
  await guide.getByRole('button',{name:'Закрыть'}).click();
  await page.getByRole('button',{name:'Настройки сквиша дня'}).click();
  const daySettings=page.getByRole('dialog',{name:'Настройки сквиша дня'});await daySettings.waitFor();
  assert.equal(await daySettings.locator('.st-day-guide-colors,.st-day-guide-flags').count(),0);
  const preview=daySettings.locator('.st-day-guide-demo');const originalOrbits=await preview.locator('.st-footprint-layer').evaluateAll(els=>els.map(e=>e.outerHTML));const originalDots=await preview.locator('.st-day-mark-lit').evaluateAll(els=>els.map(e=>e.outerHTML));
  await preview.locator('[data-demo-body-host] svg').evaluate(el=>{el.dataset.testIdentity='fixed'});const beforeColors=await preview.locator('[data-demo-body-host] .st-footprint-layer ellipse').evaluateAll(els=>els.map(el=>getComputedStyle(el).stroke));assert.ok(new Set(beforeColors).size>1);
  for(const minute of ['0','180','1080','1440']){await daySettings.getByRole('slider',{name:'Время дня в примере'}).fill(minute);assert.equal(await preview.locator('[data-demo-body-host] svg').getAttribute('data-test-identity'),'fixed');assert.deepEqual(await preview.locator('[data-demo-body-host] .st-footprint-layer ellipse').evaluateAll(els=>els.map(el=>getComputedStyle(el).stroke)),beforeColors);}
  await daySettings.getByRole('slider',{name:'Время дня в примере'}).fill('180');
  assert.deepEqual(await preview.locator('.st-footprint-layer').evaluateAll(els=>els.map(e=>e.outerHTML)),originalOrbits);
  assert.deepEqual(await preview.locator('.st-day-mark-lit').evaluateAll(els=>els.map(e=>e.outerHTML)),originalDots);
  assert.equal(await daySettings.locator('.st-day-frame-preview-cell').count(),7);
  await daySettings.getByRole('button',{name:'Ледяной голубой'}).click();
  await daySettings.getByRole('slider',{name:'Насыщенность кольца выбранного дня'}).fill('100');
  for(const name of ['Серебро','Стальной']){const c=await daySettings.getByRole('button',{name,exact:true}).locator('i').evaluate(el=>getComputedStyle(el).borderTopColor);const [r,g,b]=c.match(/\d+/g).map(Number);assert.equal(r,g);assert.equal(g,b)}
  await daySettings.getByRole('slider',{name:'Насыщенность кольца выбранного дня'}).fill('83');
  assert.deepEqual(await preview.locator('.st-footprint-layer').evaluateAll(els=>els.map(e=>e.outerHTML)),originalOrbits);
  await daySettings.getByRole('slider',{name:'Насыщенность цветов сквиша дня'}).fill('37');
  // Force only preference localStorage writes to fail; IndexedDB must still persist them.
  await page.evaluate(()=>{const original=Storage.prototype.setItem;window.__restoreDayStorage=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(k,v){if(String(k).includes('setka:day-squish-settings:v2'))throw new DOMException('Quota','QuotaExceededError');return original.call(this,k,v)}});
  await daySettings.getByRole('button',{name:'Сохранить настройки',exact:true}).click();
  await daySettings.getByRole('button',{name:'✓ Настройки сохранены'}).waitFor();
  await page.evaluate(()=>window.__restoreDayStorage());
  await daySettings.getByRole('button',{name:'Закрыть'}).click();
  await page.getByRole('button',{name:'Настройки сквиша дня'}).click();
  await daySettings.waitFor();assert.equal(await daySettings.getByRole('slider',{name:'Насыщенность цветов сквиша дня'}).inputValue(),'37');
  assert.equal(await daySettings.getByRole('button',{name:'Ледяной голубой'}).getAttribute('aria-pressed'),'true');
  assert.equal(await daySettings.getByRole('slider',{name:'Насыщенность кольца выбранного дня'}).inputValue(),'83');
  await daySettings.getByRole('button',{name:'Закрыть'}).click();
  await card.locator('.st-day-toggle').click();
  const selected=card.locator('.st-day-month-panel:not([aria-hidden]) button[data-day]').first();const selectedKey=await selected.getAttribute('data-day');await selected.click();
  assert.equal(await card.locator('.st-day-toggle').getAttribute('aria-expanded'),'true');
  assert.equal(await card.locator('.st-day-month-panel:not([aria-hidden]) button[data-day="'+selectedKey+'"]').getAttribute('aria-pressed'),'true');
  await card.locator('.st-day-toggle').click();
  await card.getByRole('button',{name:'Вернуться к сегодня'}).click().catch(()=>{});
  await tab('notes').click();assert.match(await card.innerText(),/Заметки/);
  const plain=card.locator('#stPlainNoteText');await plain.waitFor();assert.equal(await plain.evaluate(el=>document.activeElement===el),false);
  assert.equal(await card.getByRole('button',{name:'Написать заметку',exact:true}).count(),0);
  await plain.fill('Черновик оборота');await card.getByRole('button',{name:'Перевернуть карточку: аналитика'}).click();await card.locator('.st-section-reverse').waitFor();await card.getByRole('button',{name:'Вернуть лицевую сторону'}).click();await plain.waitFor();assert.equal(await plain.inputValue(),'Черновик оборота');await plain.fill('');
  await plain.focus();
  await page.evaluate(()=>{
    Object.defineProperties(visualViewport,{height:{configurable:true,value:340},offsetTop:{configurable:true,value:64}});
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(()=>{
    const layer=document.querySelector('#st34Layer');
    const form=layer.querySelector('.st-note-editor-inline').getBoundingClientRect();
    const view=layer.querySelector('.st-wrap').getBoundingClientRect();
    return layer.classList.contains('st-note-keyboard')&&form.top>=view.top&&form.bottom<=Math.min(view.bottom,404);
  });
  assert.equal(await dock.isVisible(),false);
  await page.evaluate(()=>{
    delete visualViewport.height;delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await dock.waitFor({state:'visible'});
  const fixtures=[{id:'feed-new',text:'Новая запись',observedAt:'2026-01-03T12:00:00Z',noteType:'text'},{id:'feed-old',text:'Старая запись',observedAt:'2026-01-01T12:00:00Z',noteType:'text'},{id:'feed-middle',text:'Средняя запись',observedAt:'2026-01-02T12:00:00Z',noteType:'text'}];
  await page.evaluate(rows=>{const C=window.SetkaStandaloneV34;C.getData().notes.push(...rows);C.refreshNotesFeed()},fixtures);
  const feed=card.locator('#stNotesFeed');
  assert.deepEqual(await feed.locator('[data-note-id]').evaluateAll(els=>els.map(el=>el.dataset.noteId)),['feed-new','feed-middle','feed-old']);
  assert.ok(await plain.evaluate(el=>!!(el.compareDocumentPosition(document.getElementById('stNotesFeed'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  const oldNote=feed.locator('[data-note-id="feed-old"]');
  await oldNote.getByRole('button',{name:'Редактировать заметку'}).click();
  const edit=oldNote.locator('.st34-note-edit textarea');
  assert.equal(await edit.inputValue(),'Старая запись');
  await page.evaluate(()=>{
    Object.defineProperties(visualViewport,{height:{configurable:true,value:340},offsetTop:{configurable:true,value:64}});
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await page.waitForFunction(()=>{
    const layer=document.querySelector('#st34Layer'),form=layer.querySelector('[data-note-id="feed-old"] .st34-note-edit')?.getBoundingClientRect(),view=layer.querySelector('.st-wrap').getBoundingClientRect();
    return layer.classList.contains('st-note-keyboard')&&form&&form.top>=view.top&&form.bottom<=Math.min(view.bottom,404)&&document.activeElement?.closest('[data-note-id]')?.dataset.noteId==='feed-old';
  });
  await page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'));});
  await oldNote.getByRole('button',{name:'Отмена',exact:true}).click();
  assert.equal(await plain.inputValue(),'');
  const trash=oldNote.getByRole('button',{name:'Удалить заметку'});
  await trash.scrollIntoViewIfNeeded();
  const scrollBefore=await card.locator('.st-wrap').evaluate(el=>el.scrollTop);
  await trash.click();
  const popup=page.locator('#st34NoteDeleteConfirm');
  await popup.waitFor();
  assert.equal(await popup.getByRole('alertdialog').count(),1);
  assert.equal(await oldNote.locator('.st-inline-confirm').count(),0);
  assert.equal(await card.locator('.st-wrap').evaluate(el=>el.scrollTop),scrollBefore);
  await popup.getByRole('button',{name:'Отмена',exact:true}).click();
  await popup.waitFor({state:'detached'});
  assert.equal(await oldNote.count(),1);
  await page.evaluate(()=>{const C=window.SetkaStandaloneV34;C.getData().notes.push({id:'delete-fixture',text:'Удаляемая тестовая заметка',observedAt:'2026-01-04T12:00:00Z',noteType:'text'});C.refreshNotesFeed()});
  const disposable=feed.locator('[data-note-id="delete-fixture"]');
  await disposable.getByRole('button',{name:'Удалить заметку'}).click();
  await popup.getByRole('button',{name:'Удалить',exact:true}).click();
  await disposable.waitFor({state:'detached'});
  assert.equal(await oldNote.count(),1);
  await plain.fill('Черновик простой заметки');
  await page.evaluate(()=>window.dispatchEvent(new Event('setka:v40-private-corpus-restored')));
  assert.equal(await plain.inputValue(),'Черновик простой заметки');
  await tab('today').click();await tab('notes').click();assert.equal(await plain.inputValue(),'Черновик простой заметки');
  await card.getByRole('button',{name:'Сохранить заметку',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('stPlainNoteText').value===''&&document.querySelector('#stNotesFeed .st34-note-text')?.textContent==='Черновик простой заметки');
  assert.equal(await feed.locator('[data-note-id]').count(),4);
  await tab('pulse').click();assert.match(await card.innerText(),/Пульс/);
  const bluetooth=await page.evaluate(()=>typeof navigator.bluetooth?.requestDevice==='function'&&window.isSecureContext);
  const connect=card.locator('[data-connect]');await connect.waitFor();assert.match(await connect.innerText(),/Подключить устройство/);
  if(!bluetooth){await connect.click();await card.getByRole('link',{name:'Открыть Bluefy'}).waitFor();}
  await tab('symptoms').click();
  await card.locator('.st34-add-state').click();await page.getByRole('button',{name:'Усталость',exact:true}).click();
  await card.locator('.st34-mark-btn').first().click();
  await card.locator('.st34-mark-editor.open input[type=range]').fill('6');
  await card.locator('.st34-mark-save').first().click();
  assert.ok((await page.evaluate(()=>window.SetkaStandaloneV34.getData().checkins.length))>0);
  await tab('events').click();assert.match(await card.innerText(),/История событий/);await card.getByRole('button',{name:'Перевернуть карточку: аналитика'}).click();await card.locator('.st-section-reverse').waitFor();await card.getByRole('button',{name:'Вернуть лицевую сторону'}).click();
  await tab('me').click();await page.getByRole('button',{name:/Аккаунт SETKA/}).waitFor();assert.equal(await page.locator('#st40DataSettingsButton').count(),0);
  assert.equal(await card.locator('#stReplaySettings').count(),0);
  mkdirSync('tests/visual-smoke',{recursive:true});
  await page.screenshot({path:'tests/visual-smoke/bottom-card-me.png'});
  await page.getByRole('button',{name:'Свернуть карточку',exact:true}).click();await card.waitFor({state:'hidden'});
  console.log('SIX WORKING DOCK SECTIONS AND COLLAPSIBLE CARD PASS');

  // Real UI start, pattern, draft note, final feedback. Every record stays local.
  await tab('today').click();
  const moodCard=card.locator('.st-day-card').filter({has:page.locator('.st-day-mood-chronology')});
  await moodCard.getByRole('button',{name:'Хорошо',exact:true}).click();await moodCard.locator('.st-day-mood-cell').first().waitFor();await moodCard.getByRole('button',{name:'Добавить настроение'}).click();await moodCard.getByRole('button',{name:'Хорошо',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.st-day-mood-cell').length>=2);
  await page.getByRole('button',{name:/^Начать сессию/}).click();
  await page.getByRole('button',{name:'Расслабиться',exact:true}).click();
  await card.locator('.st-face').nth(2).click();
  await page.getByRole('button',{name:'5 мин',exact:true}).click();
  await page.getByRole('button',{name:'Начать',exact:true}).click();await card.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Открыть паттерн RGB Glitch Rings. Удерживай, чтобы сохранить',exact:true}).click();
  await page.locator('#gameScreen.active').waitFor();
  assert.equal(await dock.isVisible(),false,'immersive pattern viewing must hide the bottom navigation');
  await page.getByRole('button',{name:'Отметить настроение во время игры'}).click();await page.locator('#st34QuickMarks .st-game-mood-choices button').first().click();assert.ok(await page.evaluate(()=>{const C=window.SetkaStandaloneV34,id=C.getActiveSession()?.id;return C.getData().events.some(e=>e.type==='day_mood_v1'&&e.sessionId===id)}));
  const controls=await page.locator('#gameScreen .bottom-controls').boundingBox();
  assert.ok(controls.y+controls.height<844,'game controls must fit at the bottom of the screen');
  // Saving a favorite must remain functional but be SILENT in immersive mode.
  // No text toast or bordered tooltip may interrupt the live geometry.
  const savedBefore=(await page.evaluate(()=>window.SetkaApp.getFavorites().length));
  await page.locator('#favoriteButton').click();
  assert.equal(await page.evaluate(()=>window.SetkaApp.getFavorites().length),savedBefore+1,
    'favorite button must still persist the selected pattern');
  const toastDisplay=await page.locator('#gameScreen #toast').evaluate(el=>getComputedStyle(el).display);
  assert.equal(toastDisplay,'none','no gameplay toast/announcement over the pattern');
  await page.getByRole('button',{name:'Добавить заметку',exact:true}).click();
  await card.waitFor({state:'visible'});
  assert.equal(await dock.isVisible(),true,'dock should return when an actual notes sheet is open');
  const draft='Изолированная проверка карточки';await card.locator('textarea').fill(draft);
  await tab('today').click();await tab('notes').click();
  assert.equal(await card.locator('textarea').inputValue(),draft,'tab switch discarded the note draft');
  await tab('notes').click();await card.waitFor({state:'hidden'});
  assert.equal(await dock.isVisible(),false,'closing the note card restores immersive gameplay');
  await page.getByRole('button',{name:'Добавить заметку',exact:true}).click();
  await card.waitFor({state:'visible'});
  assert.equal(await card.locator('textarea').inputValue(),draft,'collapse discarded the note draft');
  // While the sheet is open, measured viewing time must stay paused.
  const before=await page.evaluate(()=>window.SetkaStandaloneV34.getActiveSession().measuredActiveMs);
  await sleep(650);
  const after=await page.evaluate(()=>window.SetkaStandaloneV34.getActiveSession().measuredActiveMs);
  assert.equal(after,before);
  await page.getByRole('button',{name:'Сохранить',exact:true}).click();await card.waitFor({state:'hidden'});
  assert.equal(await dock.isVisible(),false,'saved note must return to unobstructed gameplay');
  const note=await page.evaluate(()=>{
    const n=window.SetkaStandaloneV34.getData().notes.at(-1);
    return{patternId:n.patternId,snapshotPattern:n.replaySnapshot?.patternId,frame:n.replaySnapshot?.frame,sessionId:n.sessionId};
  });
  assert.equal(note.patternId,'rgb-glitch-rings');assert.equal(note.snapshotPattern,'rgb-glitch-rings');assert.ok(Number.isFinite(note.frame));assert.ok(note.sessionId);
  // With the gameplay dock hidden, open the existing Notes list via the
  // real section renderer (as if entered from the dock in the library).
  await page.evaluate(()=>window.SetkaStandaloneV34.showNotes());
  await card.waitFor({state:'visible'});
  assert.equal(await dock.isVisible(),true);
  assert.equal(await card.locator('#stPlainNoteText').inputValue(),'','saved gameplay draft reopened as a new note');
  assert.match(await card.innerText(),new RegExp(draft));
  await tab('notes').click();await card.waitFor({state:'hidden'});
  assert.equal(await dock.isVisible(),false);
  await page.getByRole('button',{name:'Завершить сессию',exact:true}).click();
  await card.locator('.st-faces').waitFor();await card.locator('.st-face').nth(3).click();
  await page.getByRole('button',{name:'Немного',exact:true}).click();
  await page.getByRole('button',{name:'Сохранить оценку',exact:true}).click();
  await page.getByRole('button',{name:'Закончить',exact:true}).click();
  const ended=await page.evaluate(()=>window.SetkaStandaloneV34.getData().sessions.at(-1));
  assert.equal(ended.completed,true);assert.equal(ended.preState,3);assert.equal(ended.postState,4);
  assert.equal(await dock.isVisible(),true);
  await page.setViewportSize({width:1280,height:900});
  await page.waitForFunction(()=>{const r=document.querySelector('#st34Layer').getBoundingClientRect();return r.width>520&&r.width<=920&&r.left>=0&&r.right<=innerWidth});
  await page.screenshot({path:'tests/visual-smoke/bottom-card-desktop.png'});
  const beforeReset=await page.evaluate(()=>window.SetkaStandaloneV34.getData().createdAt);
  await tab('me').click();await page.getByRole('button',{name:/^Очистить мою историю/}).click();await card.locator('.st-inline-confirm').waitFor();
  await card.getByRole('button',{name:'Отмена',exact:true}).click();assert.ok(await page.evaluate(()=>window.SetkaStandaloneV34.getData().notes.length)>0);
  await page.getByRole('button',{name:/^Очистить мою историю/}).click();await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),card.getByRole('button',{name:'Очистить историю',exact:true}).click()]);
  await page.waitForFunction(()=>!!window.SetkaStandaloneV34);await page.evaluate(()=>window.SetkaStandaloneV34.ready);
  const reset=await page.evaluate(()=>({root:window.SetkaStandaloneV34.getData().createdAt,notes:window.SetkaStandaloneV34.getData().notes.length,states:window.SetkaStandaloneV34.getData().symptoms.length}));
  assert.notEqual(reset.root,beforeReset);assert.equal(reset.notes,0);assert.equal(reset.states,0);
  console.log('INLINE LOCAL RESET DOES NOT REWRITE OLD HISTORY ON PAGEHIDE PASS');
  assert.deepEqual(errors,[]);
  console.log('REAL UI SESSION, FROZEN NOTE, DRAFT RESTORE AND PAUSED WATCH TIME PASS',JSON.stringify({pattern:note.patternId,completed:ended.completed,apiCallsIntercepted:api.length}));
}finally{await browser?.close();server.kill('SIGTERM')}
