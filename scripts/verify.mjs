const origin=process.env.IEBI_VERIFY_ORIGIN||'https://ministeriolouvor.pages.dev';
if(!['https://ministeriolouvor.pages.dev','https://iebi.pages.dev'].includes(origin))throw Error('Destino de verificação inválido');
const expected=process.env.GITHUB_SHA;if(!expected)throw Error('Commit esperado ausente.');
async function eventual(label,check){for(let i=0;i<12;i++){try{if(await check()){console.log(label+' confirmado em '+origin);return;}}catch{}if(i<11)await new Promise(resolve=>setTimeout(resolve,5000));}throw Error(label+' não confirmado após aguardar propagação.');}
await eventual('Commit',async()=>{const r=await fetch(origin+'/deployment.json?t='+Date.now(),{cache:'no-store'});return r.ok&&(await r.json()).commit===expected;});
await eventual('Servidor',async()=>{const r=await fetch(origin+'/api/connection-check',{cache:'no-store'});return r.ok&&(await r.json()).ok===true;});
await eventual('Frontend',async()=>{const r=await fetch(origin+'/',{cache:'no-store'}),html=await r.text();return r.ok&&!/CONFIGURE_LOCALLY/.test(html)&&html.includes('firebase.initializeApp');});
await eventual('Cache',async()=>{const r=await fetch(origin+'/sw.js',{cache:'no-store'});return r.ok&&(await r.text()).includes(expected.slice(0,12));});
const privateApi=await fetch(origin+'/api/devocionais',{cache:'no-store'});if(privateApi.status!==401)throw Error('A API privada deixou de exigir login.');
console.log('Frontend, servidor, cache e autenticação conferidos sem consultar cadastros.');
