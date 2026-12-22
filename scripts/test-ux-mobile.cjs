// UX mobile-first 22/12/2026: contraste, fonte, toque, rótulos, presença, modo simples.
const fs=require('fs'),path=require('path');
const app=path.join(__dirname,'..','app');
const idx=fs.readFileSync(path.join(app,'index.html'),'utf8');
const css=fs.readFileSync(path.join(app,'design-refresh.css'),'utf8');
const home=fs.readFileSync(path.join(app,'design-refresh.js'),'utf8');
const ministry=fs.readFileSync(path.join(app,'ministry.js'),'utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)fail++;};
function lum(h){const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function cr(a,b){const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);}
const light=idx.match(/--bg:(#[0-9a-f]{6});--card:(#[0-9a-f]{6});--ink:#[0-9a-f]{6};--sub:(#[0-9a-f]{6});--muted:(#[0-9a-f]{6})/i);
const dark=idx.match(/\[data-dark\]\{\s*--bg:(#[0-9a-f]{6});--card:(#[0-9a-f]{6});--ink:#[0-9a-f]{6};--sub:(#[0-9a-f]{6});--muted:(#[0-9a-f]{6})/i);
ok(!!light&&!!dark,'variáveis dos dois temas encontradas');
for(const[name,v]of[['claro',light],['escuro',dark]]){
  for(const[what,fg]of[['sub',v[3]],['muted',v[4]]]){
    const worst=Math.min(cr(fg,v[1]),cr(fg,v[2]));
    ok(worst>=4.5,`contraste ${name} ${what} ${fg} = ${worst.toFixed(2)}:1 >= 4.5`);
  }
}
ok(idx.includes('var PRESENCE_ON=true;'),'PRESENCE_ON religado');
ok(ministry.includes("'declined')")&&ministry.includes('Não posso'),'Confirmar/Não posso no calendário');
ok(idx.includes('aria-label="Abrir avisos e notificações"')&&idx.includes('>Avisos</span>'),'topo Avisos com rótulo');
ok(idx.includes('aria-label="Abrir minha conta"')&&idx.includes('>Conta</span>'),'topo Conta com rótulo');
ok(idx.includes('ux-skeleton'),'esqueleto de abertura');
ok(idx.includes('Tentar novamente')&&idx.includes('ux-retry'),'erro central com tentar de novo');
ok(css.includes('input,select,textarea{font-size:16px!important}'),'campo 16px sem zoom iPhone');
ok(css.includes('min-height:44px'),'toque mínimo 44px');
ok(css.includes('[style*="font-size:11px"]'),'piso de fonte pega inline pequeno');
ok(home.includes('Ver ministérios e tudo mais'),'modo simples: grade atrás de um toque');
ok(home.includes("page.dataset.uxRole"),'home por papel');
ok(home.includes('fold.open = true'),'menu Ministérios abre a grade recolhida');
if(fail){console.error(fail+' falha(s)');process.exit(1);}
console.log('UX mobile: tudo ok');
