const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const version=JSON.parse(fs.readFileSync('app/version.json','utf8')).version;
const code=fs.readFileSync('app/sw.js','utf8'),base='louvor-v'+version.replaceAll('.',''),actual=base+'-testcommit';
const stored=new Set(['louvor-v396-older','louvor-v397-old','louvor-personal-offline',actual]),events={};let activation;
const c={self:{addEventListener:(name,fn)=>events[name]=fn,clients:{claim:async()=>{}}},caches:{keys:async()=>[...stored],delete:async key=>stored.delete(key),open:async key=>{stored.add(key);return{keys:async()=>[],match:async()=>null};}}};
vm.createContext(c);vm.runInContext(code.replace("const CACHE='"+base+"';","const CACHE='"+actual+"';"),c);
(async()=>{
 events.activate({waitUntil:p=>activation=p});await activation;
 assert(stored.has(actual));assert(stored.has(base));assert(stored.has('louvor-v397-old'));assert(stored.has('louvor-personal-offline'));assert(!stored.has('louvor-v396-older')); // Legacy updater's exact name remains available.
 const ministry=fs.readFileSync('app/ministry.js','utf8');assert(ministry.includes("const MINISTRY_VERSION='"+version+"'"));
 let reloads=0;const session=new Map();
 const ui={ministryUpdating:false,ministryUpdateVersion:version,mobileDraftSession:null,mobileCaptureDraft(){},mobileNotice(){},document:{querySelector:()=>null},updateBanner:{},fetch:async()=>({ok:true,json:async()=>({version})}),AbortController,Date,Promise,MessageChannel:require('node:worker_threads').MessageChannel,setTimeout:(fn,ms)=>{const t=setTimeout(fn,ms);t.unref();return t;},clearTimeout,caches:{keys:async()=>[actual]},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},location:{reload:()=>reloads++},navigator:{serviceWorker:{getRegistration:async()=>({update:async()=>{}}),controller:{postMessage:(msg,ports)=>{ports[0].postMessage({version});ports[0].close();}}}}};
 vm.createContext(ui);vm.runInContext(ministry.slice(ministry.indexOf('async function ministryUpdateNow'),ministry.indexOf('atualizarApp=ministryUpdateNow')),ui);await ui.ministryUpdateNow();assert.equal(reloads,1);assert(ui.updateBanner.textContent.includes('Atualização concluída'));
 console.log('PASS: commit-specific service worker cache survives activation, legacy cache marker supports old update buttons, versions match and current updater reloads after verified installation without clearing login/offline data.');
})().catch(e=>{console.error(e);process.exitCode=1;});
