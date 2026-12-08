/* Both offline entry points verify the shell reported by the active worker. */
(function(){
 let task=null,checkedAt=0;
 function message(worker,type){return new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('A instalação offline não respondeu.'));},5000);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};worker.postMessage({type},[channel.port2]);});}
 async function verify(force=false){
  if(task&&!force&&Date.now()-checkedAt<60000)return task;checkedAt=Date.now();
  task=(async()=>{try{if(!navigator.serviceWorker||!window.caches)return false;const registration=await navigator.serviceWorker.getRegistration(),worker=navigator.serviceWorker.controller||registration?.active;if(!worker)return false;const status=await message(worker,'GET_OFFLINE_STATUS');if(!Array.isArray(status?.assets)||!status.assets.includes('/index.html')||!status.assets.includes('/storage.js')||!status.assets.includes('/offline-shell.js'))return false;if(!(await caches.keys()).includes(status.cache))return false;const cache=await caches.open(status.cache);for(let start=0;start<status.assets.length;start+=6){const checks=await Promise.all(status.assets.slice(start,start+6).map(async path=>{const response=await cache.match(path);return !!response?.ok&&!response.redirected;}));if(checks.some(ok=>!ok))return false;}return true;}catch{return false;}})();return task;
 }
 async function prepare(){if(!navigator.serviceWorker)throw Error('Este navegador não oferece instalação offline.');let timer;try{await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('A instalação ainda não terminou. Aguarde com internet e tente novamente.')),20000);})]);}finally{clearTimeout(timer);}if(!await verify(true))throw Error('Faltam arquivos para usar sem internet. Aguarde a atualização do app e tente novamente.');return true;}
 navigator.serviceWorker?.addEventListener('controllerchange',()=>{task=null;checkedAt=0;});
 window.iebiOfflineShell={verify,prepare};
})();
