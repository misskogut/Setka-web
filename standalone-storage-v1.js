(() => {
  'use strict';
  // Personal history is durable data, separate from the disposable visual cache.
  const name='setka-personal-history-v1';let opening=null,queue=Promise.resolve();
  function open(){
    if(opening)return opening;
    opening=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('storage_unavailable'));return}
      const request=indexedDB.open(name,1);
      request.onupgradeneeded=()=>request.result.createObjectStore('archives');
      request.onerror=()=>reject(request.error||new Error('storage_unavailable'));
      request.onblocked=()=>reject(new Error('storage_blocked'));
      request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null};resolve(db)};
    });
    opening.catch(()=>{opening=null});return opening;
  }
  const scope=window.SetkaDataScopeV1,archiveKey=scope?'owner:'+scope.id:'current';
  async function read(){const db=await open();return new Promise((resolve,reject)=>{
    const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives'),r=store.get(archiveKey);let result=null;
    r.onsuccess=()=>{result=r.result||null;if(result||!scope?.takeLegacy)return;
      const imported=store.get('legacy-imported');imported.onsuccess=()=>{if(imported.result)return;
        const old=store.get('current');old.onsuccess=()=>{result=old.result||null;if(result)store.put(result,archiveKey);store.put(scope.id,'legacy-imported')};
      };
    };
    tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  })}
  function write(row,merge){
    const next=queue.catch(()=>{}).then(async()=>{
      const db=await open();return new Promise((resolve,reject)=>{
        const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives'),get=store.get(archiveKey);let saved;
        get.onsuccess=()=>{try{saved=merge(get.result,row);store.put(saved,archiveKey)}catch(e){tx.abort();reject(e)}};
        tx.oncomplete=()=>resolve(saved);tx.onabort=()=>reject(tx.error||new Error('storage_write_failed'));tx.onerror=()=>reject(tx.error);
      });
    });queue=next;return next;
  }
  function clear(){const next=queue.catch(()=>{}).then(async()=>{const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('archives','readwrite');tx.objectStore('archives').delete(archiveKey);tx.oncomplete=()=>resolve(true);tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)})});queue=next;return next}
  // Separate durable records, in the same scope-bound archive DB.
  const aiNames=['setka:ai-pair:v1','setka:ai-bridge:v1'];
  const aiKey=base=>'ai:'+archiveKey+':'+base;
  const cache=new Map();let aiQueue=Promise.resolve(),hydrated=false;
  function legacy(base){try{return localStorage.getItem(scope.key(base))}catch(e){throw new Error('Не удалось прочитать прежнее подключение ИИ.')}}
  async function hydrateAI(){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives'),values=new Map();let failure=null;
      for(const base of aiNames){
        const get=store.get(aiKey(base));
        get.onsuccess=()=>{try{const raw=get.result===undefined?legacy(base):get.result.raw;if(raw!==null&&typeof raw!=='string')throw Error('Некорректное хранилище ИИ.');values.set(base,raw);if(get.result===undefined)store.put({raw},aiKey(base))}catch(e){failure=e;tx.abort()}};
      }
      tx.oncomplete=()=>{for(const [base,raw] of values)cache.set(base,raw);hydrated=true;resolve(true)};
      tx.onabort=tx.onerror=()=>reject(failure||tx.error||Error('Не удалось открыть хранилище ИИ.'));
    });
  }
  let aiReady=null;
  function readyAI(){if(!aiReady){aiReady=hydrateAI();aiReady.catch(()=>{aiReady=null})}return aiReady}
  function aiRead(base){if(!hydrated||!aiNames.includes(base))throw Error('Хранилище ИИ ещё не готово.');return cache.get(base)??null}
  function aiWrite(base,raw){
    if(!aiNames.includes(base)||!hydrated)return Promise.reject(Error('Хранилище ИИ ещё не готово.'));
    if(raw!==null&&typeof raw!=='string')return Promise.reject(Error('Некорректные данные ИИ.'));
    const expected=cache.get(base)??null;
    const next=aiQueue.catch(()=>{}).then(async()=>{
      const db=await open();
      return new Promise((resolve,reject)=>{
        const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives'),get=store.get(aiKey(base));let failure=null,conflict=false,actual=null;
        get.onsuccess=()=>{try{actual=get.result?.raw??null;if(actual!==expected){conflict=true;return}store.put({raw},aiKey(base))}catch(e){failure=e;tx.abort()}};
        tx.oncomplete=()=>{if(conflict){cache.set(base,actual);reject(Error('Данные изменились в другом окне. Повтори действие.'));return}cache.set(base,raw);resolve(true)};
        tx.onabort=tx.onerror=()=>reject(failure||tx.error||Error('Не удалось сохранить данные ИИ.'));
      });
    });aiQueue=next;return next;
  }
  function clearAI(){const next=aiQueue.catch(()=>{}).then(async()=>{
    if(aiReady)await aiReady.catch(()=>{});
    const db=await open();return new Promise((resolve,reject)=>{
      const tx=db.transaction('archives','readwrite'),store=tx.objectStore('archives');
      for(const base of aiNames)store.put({raw:null},aiKey(base));
      tx.oncomplete=()=>{for(const base of aiNames){cache.set(base,null);try{localStorage.removeItem(scope.key(base))}catch{}}hydrated=true;resolve(true)};
      tx.onabort=tx.onerror=()=>reject(tx.error||Error('Не удалось очистить данные ИИ.'));
    })
  });aiQueue=next;return next}
  window.SetkaAIStorageV1={ready:readyAI,read:aiRead,write:aiWrite,clear:clearAI};
  window.SetkaPersonalStorageV1={read,write,clear};
})();
