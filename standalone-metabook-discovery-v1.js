/* SETKA Metabook: optional discovery of real, already available capabilities.
   No unlock gates, scores, deadlines, raw gestures or extra world records. */
(function(root){
"use strict";
const KEYS=Object.freeze([
 {id:"honey-tap",title:"Первое прикосновение",hint:"Коснись золотого сквиша на обложке."},
 {id:"honey-shape",title:"Живая форма",hint:"Проведи пальцем по золотому сквишу."},
 {id:"air-grip",title:"Рука в воздухе",hint:"Включи «Жесты» на обложке и сожми пальцы перед камерой."},
 {id:"book-leaf",title:"Листание",hint:"Свайпни вверх по краю обложки или выбери страницу."},
 {id:"air-space",title:"Переход в объём",hint:"Включи «Жесты» и плавно перемести открытую ладонь. Коснись экрана для возврата."},
 {id:"air-scale",title:"Масштаб двумя руками",hint:"В объёме сближай и разводи открытые ладони перед камерой."},
 {id:"book-space",title:"Объём блокнота",hint:"Сведи два пальца на блокноте, чтобы увидеть его в объёме."},
 {id:"book-orbit",title:"Вращение в пространстве",hint:"Поверни уменьшенный блокнот пальцем или открытой ладонью."},
 {id:"pattern-open",title:"Своя игра",hint:"Открой любой сквиш в библиотеке."},
 {id:"pattern-motion",title:"Дирижирование касанием",hint:"Измени сквиш движением пальца."},
 {id:"pattern-two",title:"Два пальца",hint:"Попробуй управление двумя пальцами внутри сквиша."},
 {id:"tracker",title:"Внутренние страницы",hint:"Открой любую страницу метаблокнота после библиотеки."},
 {id:"world",title:"Мой мир",hint:"Открой «Сегодня» и переверни карточку в «Мой мир»."},
 {id:"note",title:"Первая запись",hint:"Сохрани свою первую заметку."}
].map(Object.freeze));
const ids=new Set(KEYS.map(k=>k.id)),storageKey="setka:metabook:discoveries:v1";
function create(storage,onChange=()=>{}){
 const found=new Set(),unseen=new Set();
 try{const s=JSON.parse(storage.getItem(storageKey)||"{}");for(const k of Array.isArray(s.found)?s.found:[])if(ids.has(k))found.add(k);for(const k of Array.isArray(s.unseen)?s.unseen:[])if(found.has(k))unseen.add(k)}catch(_){}
 const save=()=>{try{storage.setItem(storageKey,JSON.stringify({found:[...found],unseen:[...unseen]}))}catch(_){}};
 function discover(id){if(!ids.has(id)||found.has(id))return false;found.add(id);unseen.add(id);save();onChange();return true}
 function seen(){if(unseen.size){unseen.clear();save();onChange()}}
 return {discover,seen,has:id=>found.has(id),get count(){return found.size},get unread(){return unseen.size},list:()=>KEYS.map(k=>({...k,found:found.has(k.id),new:unseen.has(k.id)}))};
}
function fromEvent(type,detail={}){
 if(type==="pattern-open"&&detail.patternId)return ["pattern-open"];
 if(type==="gesture-move"&&detail.origin!=="wheel"&&detail.origin!=="tap"&&(Number.isFinite(detail.dx)||detail.origin==="touch"||detail.origin==="mouse"))return detail.fingers===2?["pattern-motion","pattern-two"]:["pattern-motion"];
 if(type==="standalone-event"&&detail.type==="note_create")return ["note"];
 return [];
}
const api={create,fromEvent,KEYS,storageKey};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
if(root)root.SetkaMetabookDiscovery=api;
})(typeof window==="undefined"?null:window);
