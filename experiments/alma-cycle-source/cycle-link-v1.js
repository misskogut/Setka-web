(function child(){
 "use strict";
 const linked=new URLSearchParams(location.search).get("setka_link")==="1";
 const api=()=>{try{return linked&&parent!==window?parent.SETKA_ALMA_CYCLE_LINK_V1:null}catch(_){return null}};
 window.SETKA_ALMA_STORAGE={getItem(k){return linked?api()?.getItem(k)??null:localStorage.getItem(k)},setItem(k,v){if(!linked)return localStorage.setItem(k,v);const a=api();if(!a)throw Error("cycle_link_unavailable");return a.setItem(k,v)}};
 if(!linked)return;let panel,noteButton,noteDialog;
 function mount(){
  const scene=document.querySelector("#alma-cycle-root .phone-scene");if(!scene)return;
  if(!panel||!panel.isConnected){
   panel=document.createElement("section");panel.setAttribute("aria-label","Синхронизация цикла с SETKA");
   panel.className="alma-cycle-sync-panel";
   const heading=document.createElement("strong");heading.textContent="Мой цикл · SETKA";panel.append(heading);
   const status=document.createElement("p");status.dataset.cycleStatus="1";status.setAttribute("role","status");panel.append(status);
   function button(key,label,fn){const b=document.createElement("button");b.type="button";b.dataset.cycleControl=key;b.textContent=label;b.onclick=()=>{try{fn();update()}catch(e){status.textContent="Не удалось сохранить изменения на устройстве."}};panel.append(b)}
   button("legacy","Перенести прежнюю историю",()=>{if(confirm("Перенести прежние локальные записи ALMA в текущий профиль SETKA? Подтверди, что это твои данные. Перенос заполнит отсутствующие разделы."))api()?.importLegacy()});
   button("guest","Перенести историю с гостевого профиля",()=>{if(confirm("Подтверди, что гостевая история принадлежит тебе. Перенос заполнит отсутствующие разделы."))api()?.importGuest()});
   button("share","Подключить синхронизацию",()=>{const a=api(),s=a?.status();if(!s)return;
    if(s.sharing){if(confirm("Остановить дальнейшую передачу данных цикла? Ранее переданные записи могут оставаться в резервных копиях."))a.setSharing(false)}
    else if(confirm("Синхронизировать данные цикла с SETKA? Даты менструаций, настройки, история и все отметки, включая интимные, будут передаваться в общий архив и доступны авторизованной исследовательской админке под твоим ID или ID устройства. Продолжить?"))a.setSharing(true)
   });
   scene.append(panel);
  }update();mountNoteButton();
 }
 function mountNoteButton(){
  const hero=document.querySelector(".cycle-hero"),copy=hero?.querySelector(".cycle-copy");if(!copy)return;
  if(!noteButton||!noteButton.isConnected){noteButton=document.createElement("button");noteButton.type="button";noteButton.className="return-today";noteButton.style.cssText="display:inline-block;margin:6px 4px 0;font-size:10px;position:relative;z-index:2";noteButton.textContent="+ Заметка";noteButton.setAttribute("aria-label","Добавить заметку с лотосом");noteButton.onclick=openNote;copy.append(noteButton)}
  noteButton.disabled=hero.dataset.selectedIndex!==hero.dataset.previewIndex;
 }
 function openNote(){
  if(noteDialog?.isConnected)return;const hero=document.querySelector(".cycle-hero"),raw=hero?.dataset.noteContext;if(!raw||hero.dataset.selectedIndex!==hero.dataset.previewIndex)return;
  let ctx;try{ctx=JSON.parse(raw)}catch{return}
  const a=api();if(!a)return;
  noteDialog=document.createElement("div");noteDialog.setAttribute("role","dialog");noteDialog.setAttribute("aria-modal","true");noteDialog.setAttribute("aria-label","Добавить заметку");noteDialog.style.cssText="position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#000b;padding:16px";
  const card=document.createElement("form");card.style.cssText="width:min(100%,400px);background:#080808;border:1px solid #444;border-radius:18px;padding:14px;display:grid;gap:10px;color:#fff";
  const date=document.createElement("small");date.textContent=ctx.day;const field=document.createElement("textarea");field.required=true;field.maxLength=5000;field.placeholder="Что хочется записать?";field.style.cssText="font:16px system-ui;color:#fff;background:#080808;border:1px solid #444;border-radius:12px;padding:10px;min-height:110px;width:100%";
  const faces=document.createElement("div");faces.style.cssText="display:flex;justify-content:space-between;gap:4px";let mood=null;const colors=["#ff435f","#ff9655","#f4d45d","#4fd39a","#c45cff"];
  for(const [index,emoji] of ["😣","😔","😐","🙂","😄"].entries()){const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",emoji);b.setAttribute("aria-pressed","false");b.style.cssText="border:1px solid #444;border-radius:50%;width:42px;height:42px;background:#080808;font-size:25px;color:#fff;padding:0";try{const canvas=parent.SETKA_MOOD_SQUISH?.staticFace?.(index+1);if(canvas){canvas.style.cssText="width:100%;height:100%";b.append(canvas)}else b.textContent=emoji}catch{b.textContent=emoji}b.onclick=()=>{mood=mood===index+1?null:index+1;for(const [i,x] of [...faces.children].entries()){x.style.borderColor=mood===i+1?colors[i]:"#444";x.setAttribute("aria-pressed",String(mood===i+1))}card.style.borderColor=mood?colors[mood-1]:"#444"};faces.append(b)}
  const status=document.createElement("small");status.style.color="#aaa";status.setAttribute("role","status");const save=document.createElement("button");save.type="submit";save.textContent="Сохранить заметку";const close=document.createElement("button");close.type="button";close.textContent="Отмена";for(const b of [save,close])b.style.cssText="border:1px solid #444;border-radius:12px;background:#181818;color:#fff;padding:10px";
  const remove=()=>noteDialog?.remove();close.onclick=remove;card.append(date,field,faces,status,save,close);noteDialog.append(card);document.body.append(noteDialog);
  if(!a.status()?.sharing){status.textContent="Чтобы добавить заметку с данными цикла в общий архив, сначала разреши синхронизацию цикла.";save.disabled=true}
  card.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;save.disabled=close.disabled=true;try{if(await a.saveNote({...ctx,text:field.value,mood}))remove();else status.textContent="Не удалось сохранить. Проверь настройки и синхронизацию цикла."}catch{status.textContent="Не удалось сохранить заметку."}finally{save.disabled=close.disabled=false}};
 }
 function update(){
  if(!panel)return;const s=api()?.status(),status=panel.querySelector("[data-cycle-status]");
  status.textContent=!s?"Связь с SETKA недоступна.":(s.owner.startsWith("tester:")?"Привязано к аккаунту SETKA. ":"Привязано к гостевому устройству. ")+(s.sharing?"Синхронизация разрешена.":"Данные пока хранятся на устройстве.")+(s.configured?" Индикаторы дня цикла доступны в записях.":" День цикла пока не задан: открой лотос, укажи начало менструации и подтверди.")+(s.pending?" Новые данные получены; вернись на лицевую сторону карточки для обновления.":"")+(s.error?" Ошибка локального сохранения.":"");
  for(const key of ["legacy","guest"])panel.querySelector("[data-cycle-control='"+key+"']").hidden=!s?.[key+"Available"];
  const share=panel.querySelector("[data-cycle-control='share']");share.disabled=!s;share.textContent=s?.sharing?"Остановить синхронизацию":"Подключить синхронизацию и исследовательский учёт";
 }
 document.addEventListener("DOMContentLoaded",mount);setInterval(mount,1600);
})();
