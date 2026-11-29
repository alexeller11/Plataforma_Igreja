/* Download independently of use; reload only a quiet home screen. Never clear user storage. */
const APP_BUILD='__IEB_BUILD_COMMIT__';
const appAutoState={pending:null,checking:false,applying:false,lastCheck:0,lastActivity:Date.now()};
function appAutoVisible(el){return !!el&&!el.hidden&&el.getClientRects().length>0;}
function appAutoSafe(){
 if(document.visibilityState!=='visible'||!navigator.onLine||Date.now()-appAutoState.lastActivity<15000)return false;
 if(typeof appReady!=='undefined'&&!appReady)return false;
 const home=typeof churchArea!=='undefined'&&(churchArea==='church'||churchArea==='worship'&&typeof route!=='undefined'&&route==='inicio');
 if(!home)return false;
 if(document.querySelector('#perf.open,#apres.open,#overlay.open,dialog[open]'))return false;
 if(document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return false;
 if(typeof mobileDraftSession!=='undefined'&&mobileDraftSession?.changed)return false;
 if(typeof aiBusy!=='undefined'&&aiBusy)return false;
 if(typeof cellsOcrActive!=='undefined'&&cellsOcrActive&&!cellsOcrActive.done)return false;
 if(typeof cellsCloudTasks!=='undefined'&&cellsCloudTasks.size)return false;
 if(typeof radioUpdateBusy==='function'&&radioUpdateBusy())return false;
 if(appAutoWrites>0)return false;
 for(const media of document.querySelectorAll('audio,video'))if(!media.paused&&!media.ended)return false;
 for(const field of appAutoDirty){if(!field.isConnected)appAutoDirty.delete(field);else if(appAutoVisible(field))return false;}
 return true;
}
let appAutoWrites=0;
const appAutoDirty=new Set();
function appAutoActivity(event){
 appAutoState.lastActivity=Date.now();
 if((event.type==='input'||event.type==='change')&&event.target?.matches?.('input,textarea,select,[contenteditable="true"]'))appAutoDirty.add(event.target);
}
for(const type of ['pointerdown','keydown','input','change','scroll'])document.addEventListener(type,appAutoActivity,{capture:true,passive:true});
// A write may finish after a modal closes; do not reload while its response is pending.
const appAutoFetch=window.fetch;
window.fetch=function(input,options){
 const method=String(options?.method||(typeof input==='object'&&input?.method)||'GET').toUpperCase();
 const write=!['GET','HEAD','OPTIONS'].includes(method);if(write)appAutoWrites++;
 try{return Promise.resolve(appAutoFetch.call(this,input,options)).finally(()=>{if(write)appAutoWrites--;});}catch(e){if(write)appAutoWrites--;throw e;}
};
async function appAutoWorker(){
 const worker=navigator.serviceWorker?.controller;if(!worker)return null;
 return new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(null);},1000);
  channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};worker.postMessage({type:'GET_VERSION'},[channel.port2]);
 });
}
async function appAutoApply(){
 const pending=appAutoState.pending;if(!pending||appAutoState.applying||!appAutoSafe())return;
 appAutoState.applying=true;
 try{
  const info=await appAutoWorker();if(!info||info.build!==pending.commit||!info.cache)return;
  const keys=await caches.keys();if(!keys.includes(info.cache))return;
  const cache=await caches.open(info.cache);if(!await cache.match('/index.html')||!await cache.match('/auto-update.js'))return;
  // The user may have started typing or playing audio while cache validation awaited I/O.
  if(appAutoState.pending?.commit!==pending.commit||!appAutoSafe())return;
  if(sessionStorage.getItem('iebi-auto-update-reloaded')===pending.commit)return;
  sessionStorage.setItem('iebi-auto-update-reloaded',pending.commit);
  location.reload();
 }catch{/* Keep the working app and its offline data on any update/storage error. */}
 finally{appAutoState.applying=false;}
}
async function appAutoCheck(manual=false){
 if(appAutoState.checking||!navigator.onLine||document.visibilityState!=='visible')return;
 if(!manual&&Date.now()-appAutoState.lastCheck<60000){await appAutoApply();return;}
 appAutoState.checking=true;appAutoState.lastCheck=Date.now();
 try{
  const response=await fetch('/deployment.json?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok)return;const data=await response.json();
  if(typeof data.commit!=='string'||! /^[a-f0-9]{40}$/.test(data.commit))return;
  if(data.commit===APP_BUILD){appAutoState.pending=null;return;}
  appAutoState.pending={commit:data.commit};
  // Installing a complete shell is independent of playback, forms and route.
  const registration=await navigator.serviceWorker.getRegistration()||await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
  await Promise.race([registration.update(),new Promise(resolve=>setTimeout(resolve,15000))]);
  await appAutoApply();
  if(manual&&!appAutoSafe()&&typeof mobileNotice==='function')mobileNotice('Atualização preparada. Ela será aplicada no início, quando você terminar de usar.');
 }catch{/* Retry on connection/visibility/next periodic check, without a reload loop. */}
 finally{appAutoState.checking=false;}
}
navigator.serviceWorker?.addEventListener('controllerchange',()=>appAutoApply());
window.addEventListener('online',()=>appAutoCheck());
document.addEventListener('visibilitychange',()=>{appAutoState.lastActivity=Date.now();if(document.visibilityState==='visible')appAutoCheck();});
setInterval(appAutoApply,2000);
setTimeout(appAutoCheck,4000);
