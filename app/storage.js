/* Bulk offline data stays in IndexedDB. Legacy keys are removed only after a verified copy. */
(function(){
 let opening=null;
 function database(){
  if(opening)return opening;
  opening=new Promise(resolve=>{
   let settled=false,request;const finish=value=>{if(settled){value?.close?.();return;}settled=true;clearTimeout(timer);if(!value)opening=null;resolve(value);};
   const timer=setTimeout(()=>finish(null),4000);
   try{request=indexedDB.open('iebi-offline',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('collections'))request.result.createObjectStore('collections');};request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};finish(db);};request.onerror=request.onblocked=()=>finish(null);}catch{finish(null);}
  });const result=opening;result.then(db=>{if(!db&&opening===result)opening=null;});return result;
 }
 async function read(key){const db=await database();if(!db)return null;return new Promise(resolve=>{try{const request=db.transaction('collections').objectStore('collections').get(key);request.onsuccess=()=>resolve(request.result??null);request.onerror=()=>resolve(null);}catch{resolve(null);}});}
 async function write(key,value){const db=await database();if(!db)return false;const committed=await new Promise(resolve=>{try{const tx=db.transaction('collections','readwrite'),store=tx.objectStore('collections'),request=store.get(key);request.onsuccess=()=>{const prior=request.result,collection=Array.isArray(value?.documents)&&/:(songs|services|groups)$/.test(key);if(!collection||!prior||(prior.revision||0)<=(value.revision||0))store.put(value,key);};tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false);}catch{resolve(false);}});if(!committed)return false;try{return JSON.stringify(await read(key))===JSON.stringify(value);}catch{return false;}}
 async function remove(key){const db=await database();if(!db)return false;return new Promise(resolve=>{try{const tx=db.transaction('collections','readwrite');tx.objectStore('collections').delete(key);tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false);}catch{resolve(false);}});}
 function legacy(key){try{const raw=localStorage.getItem(key);return raw===null?null:{raw,value:JSON.parse(raw)};}catch{return null;}}
 function releaseLegacy(key,raw){try{if(localStorage.getItem(key)===raw)localStorage.removeItem(key);}catch{}}
 window.iebiStorage={read,write,remove,legacy,releaseLegacy};
})();
