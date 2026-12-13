const CACHE='louvor-v417';
const VERSION_CACHE='louvor-v417';
const CORE=["/storage.js","/offline-shell.js","/repertoire-model.js","/repertoire.js","/repertoire.css","/stage-reader.css","/stage-reader.js","/design-refresh.css","/design-refresh.js","/diagnostico.html","/devotional-recipients.js","/auto-update.js","/cells-cloud.js","/cells-ocr.js","/assistant-ecosystem.js","/app-name-notice.js","/app-name-notice.css","/devotional-transfer.js","/devotional-youth.js","/devotional-youth.css","/ui-consistency.js","/ui-consistency.css","/cifra-tone.js","/devotional-offline.js","/workspace.js","/workspace.css","/devotional-reference.js","/devotional-reference.css","/vendor/BebasNeue-Regular.ttf","/devotional-reader.js","/devotional.css","/devotional-month.js","/devotional-layout.js","/devotional-stories.js","/devotionals.js","/","/index.html","/manifest.json","/manifest-v397.json","/iebi-symbol-192-v397.png","/iebi-symbol-512-v397.png","/icon-louvor-192-v285.png","/favicon-v285.png","/mobile.js","/data-client.js","/mobile.css","/ministry.js","/schedule-2026.js","/team-flow.js","/cifra-import.js","/review.js","/assistant.js","/wardrobe.js","/organization.js","/manager.js","/wednesdays.js","/push.js","/ebd.js","/ebd-mapa-damasco-jerusalem.png","/vendor/lame.min.js","/radio.js","/radio-compressor.js","/radio-compress-worker.js","/offline.js","/network-diagnostic.js","/experience.js","/experience.css","/ieb-interlagos.png"];
const OPTIONAL=["/icon-louvor-192-v293-1.png","/icon-louvor-512-v293-1.png","/icon-louvor-180-v293-1.png","/icon-192.png","/icon-512.png","/icon-louvor-512-v285.png","/icon-louvor-180-v285.png"];
// Cloudflare redirects /index.html to /. Rebuild same-origin responses before
// caching/serving them: navigation rejects redirected cached Responses.
function cleanResponse(response){return new Response(response.body,{status:response.status,statusText:response.statusText,headers:response.headers});}
const SDK=['firebase-app-compat','firebase-auth-compat'].map(name=>`/vendor/${name}.js`);
CORE.push(...SDK);
async function cacheShellAsset(cache,url){
 let last;
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{const response=await fetch(url+(url.includes('?')?'&':'?')+'build=417',{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status+' '+url);if(url==='/ministry.js'&&!(await response.clone().text()).includes("const MINISTRY_VERSION='4.17'"))throw Error('Pacote de atualização inconsistente');await cache.put(url,cleanResponse(response));return;}
  catch(error){last=error;}finally{clearTimeout(timer);}
  if(attempt<2)await new Promise(resolve=>setTimeout(resolve,250*(attempt+1)));
 }
 throw last;
}
async function installShell(){const cache=await caches.open(CACHE);let cursor=0;const errors=[];await Promise.all(Array.from({length:Math.min(6,CORE.length)},async()=>{while(cursor<CORE.length){const url=CORE[cursor++];try{await cacheShellAsset(cache,url);}catch(error){errors.push(error);}}}));if(errors.length)throw errors[0];await self.skipWaiting();}
self.addEventListener('install',event=>event.waitUntil(installShell()));
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const names=await caches.keys(),old=names.filter(key=>/^louvor-v\d+(?:-[a-z0-9]+)?$/.test(key)&&key!==CACHE&&key!==VERSION_CACHE);
const current=await caches.open(CACHE);
for(const name of old){const prior=await caches.open(name);for(const request of await prior.keys()){const path=new URL(request.url).pathname;if((path.startsWith('/vendor/')||OPTIONAL.includes(path))&&!CORE.includes(path)&&!await current.match(path)){const response=await prior.match(request);if(response)await current.put(path,cleanResponse(response));}}}
const previous=old.filter(name=>name.includes('-',8)).at(-1);for(const name of old)if(name!==previous)await caches.delete(name);await caches.open(VERSION_CACHE);await self.clients.claim();})());});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();if(event.data?.type==='GET_OFFLINE_STATUS')event.ports?.[0]?.postMessage({cache:CACHE,assets:CORE,version:'4.17'});if(event.data?.type==='GET_VERSION')event.ports?.[0]?.postMessage({version:'4.17',cache:CACHE,build:'__IEB_BUILD_COMMIT__'});});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.pathname.startsWith('/api/')||url.pathname.startsWith('/migration'))return;
  if(url.origin!==self.location.origin)return;
  const vendor=url.pathname.startsWith('/vendor/');
  if(!vendor&&!CORE.includes(url.pathname)&&!OPTIONAL.includes(url.pathname)&&request.mode!=='navigate')return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),key=request.mode==='navigate'?(['/diagnostico','/diagnostico.html'].includes(url.pathname)?'/diagnostico.html':'/index.html'):url.pathname;
    const prepared=await cache.match(key);if(prepared)return cleanResponse(prepared);
    try{const response=await fetch(request);if(!response.ok)throw Error('HTTP '+response.status);const clean=cleanResponse(response);await cache.put(key,clean.clone());return clean;}
    catch{const cached=await cache.match(key);return cached?cleanResponse(cached):new Response('Sem conexão. Abra o aplicativo com internet para preparar este aparelho.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
  })());
});






async function pushDiagnosticSave(status,error=''){try{const cache=await caches.open('ieb-push-diagnostic-v1');await cache.put('/__push_diagnostic',new Response(JSON.stringify({at:Date.now(),status,error})));}catch{}}
self.addEventListener('push',event=>{event.waitUntil((async()=>{await pushDiagnosticSave('received');let data;try{data=event.data.json();}catch{await pushDiagnosticSave('invalid-payload');return;}if(!data||typeof data.title!=='string'){await pushDiagnosticSave('invalid-payload');return;}let url='/';try{const target=new URL(data.url,self.location.origin);if(target.origin===self.location.origin&&target.pathname==='/')url=target.pathname+target.search;}catch{}try{await self.registration.showNotification(data.title.slice(0,100),{body:String(data.body||'').slice(0,250),tag:String(data.tag||'louvor').slice(0,200),icon:'/icon-louvor-192-v285.png',badge:'/favicon-v285.png',data:{url}});await pushDiagnosticSave('shown');}catch(error){await pushDiagnosticSave('display-error',String(error?.name||'Error'));return;}if(data.tag==='louvor-test')for(const client of await clients.matchAll({type:'window',includeUncontrolled:true}))client.postMessage({type:'louvor-push-test-received'});})());});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const url=new URL(event.notification.data?.url||'/',self.location.origin);if(url.origin!==self.location.origin)return;const windows=await clients.matchAll({type:'window',includeUncontrolled:true});for(const window of windows)if(new URL(window.url).origin===url.origin){await window.navigate(url.href);return window.focus();}return clients.openWindow(url.href);})());});
