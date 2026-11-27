const origin=process.env.IEBI_VERIFY_ORIGIN||'https://ministeriolouvor.pages.dev';
if(!['https://ministeriolouvor.pages.dev','https://iebi.pages.dev'].includes(origin))throw Error('Destino de verificação inválido');
const expected=process.env.GITHUB_SHA;let ok=false;for(let i=0;i<12;i++){const r=await fetch(origin+'/deployment.json?t='+Date.now(),{cache:'no-store'});if(r.ok){try{if((await r.json()).commit===expected){ok=true;break;}}catch{}}await new Promise(resolve=>setTimeout(resolve,5000));}if(!ok)throw Error('Commit publicado ainda não confirmado');console.log('Commit confirmado em produção.');
const health=await fetch(origin+'/api/connection-check',{cache:'no-store'});
if(!health.ok || (await health.json()).ok!==true)throw Error('Worker não respondeu ao teste de conexão');
const home=await fetch(origin+'/',{cache:'no-store'});
const html=await home.text();
if(!home.ok||/CONFIGURE_LOCALLY/.test(html)||!html.includes('firebase.initializeApp'))throw Error('Configuração do frontend inválida');
let cacheConfirmed=false;for(let i=0;i<12;i++){const sw=await fetch(origin+'/sw.js',{cache:'no-store'});const text=await sw.text();if(sw.ok&&text.includes(expected.slice(0,12))){cacheConfirmed=true;break;}await new Promise(resolve=>setTimeout(resolve,5000));}
if(!cacheConfirmed)throw Error('Cache do service worker não corresponde ao commit');
console.log('Frontend, Worker e cache conferidos sem consultar cadastros.');
