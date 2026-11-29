/* Read-only connection diagnostics. No tokens, personal data or writes in results. */
(function(){
 let busy=false;
 async function bounded(task){let timer;try{return await Promise.race([task(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(Error(),{name:'TimeoutError'})),12000);})]);}finally{clearTimeout(timer);}}
 async function probe(path,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{const response=await fetch(path,{...options,cache:'no-store',signal:controller.signal});let body;try{body=await response.json();}catch{throw Error('RESPOSTA-INVALIDA');}if(!response.ok)throw Error('HTTP-'+response.status);return body;}finally{clearTimeout(timer);}}
 function failure(e){if(['AbortError','TimeoutError'].includes(e?.name))return 'TEMPO-ESGOTADO';if(/^HTTP-\d+$/.test(e?.message)||e?.message==='RESPOSTA-INVALIDA')return e.message;if(e?.code==='auth/network-request-failed')return 'LOGIN-REDE';return 'SEM-RESPOSTA';}
 window.connectionCheckOpen=function(){
  if(busy)return;
  const sheet=document.getElementById('sheet');sheet.innerHTML='<div class="sh-bar"></div><button class="sh-x" onclick="closeModal()" aria-label="Fechar">✕</button><h2>Teste de conexão</h2><p>Execute no Wi-Fi que apresenta o problema. Este teste não altera seus dados.</p><button class="btn p" id="connectionRun" onclick="connectionCheckRun()">Testar esta rede</button><pre id="connectionResults" role="status" style="white-space:pre-wrap;font:inherit;line-height:1.65"></pre><p class="hint">Se falhar na igreja, tire uma captura deste resultado. O teste não distingue sozinho bloqueio de DNS, firewall ou instabilidade.</p>';
  document.getElementById('overlay').classList.add('open');
 };
 window.connectionCheckRun=async function(){
  if(busy)return;busy=true;
  const out=document.getElementById('connectionResults'),button=document.getElementById('connectionRun'),lines=['IEB Interlagos 3.99 · '+new Date().toLocaleString('pt-BR')],user=auth.currentUser;
  if(!out){busy=false;return;}if(button)button.disabled=true;
  const write=line=>{lines.push(line);out.textContent=lines.join('\n');};
  let server=false,login=false,api=false,token;
  try{
   write('Verificando servidor…');
   try{const r=await probe('/api/connection-check?ts='+Date.now());if(r.service!=='iebi'||r.ok!==true)throw Error('RESPOSTA-INVALIDA');server=true;write('Servidor: OK');}catch(e){write('Servidor: SERVIDOR-'+failure(e));}
   if(!user){write('Login: entre na conta para concluir o teste.');return;}
   write('Verificando renovação do login…');
   try{token=await bounded(()=>user.getIdToken(true));login=true;write('Renovação do login Google: OK');}catch(e){write('Renovação do login: GOOGLE-'+failure(e));try{token=await bounded(()=>user.getIdToken());}catch{}}
   if(auth.currentUser?.uid!==user.uid){write('Conta alterada. Repita o teste.');return;}
   if(token){write('Verificando acesso aos dados…');try{const r=await probe('/api/data/status',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{}'});if(r.active!==true)throw Error('RESPOSTA-INVALIDA');api=true;write('Acesso autenticado ao banco: OK');}catch(e){write('Acesso aos dados: DADOS-'+failure(e));}}else write('Acesso aos dados: não testado, login indisponível.');
   if(server&&login&&api)write('\nConexão funcionando neste momento. Se o erro ocorre só na igreja, repita lá.');
   else if(server&&!login)write('\nO servidor respondeu, mas a renovação do login falhou. Peça ao responsável da rede para conferir o acesso a securetoken.googleapis.com e identitytoolkit.googleapis.com.');
   else if(server&&login&&!api)write('\nLogin e servidor responderam. O código DADOS acima ajuda a verificar a API e suas permissões.');
   else write('\nA rede não confirmou acesso ao servidor do app. Confira portal de acesso, filtro e DNS com o responsável pelo Wi-Fi.');
  }finally{busy=false;if(button?.isConnected)button.disabled=false;}
 };
 const base=mobileAccount;
 mobileAccount=function(){base();const page=document.getElementById('pg-conta');if(!page||page.querySelector('[data-connection-check]'))return;const section=document.createElement('section');section.className='profile-section';section.dataset.connectionCheck='true';section.innerHTML='<h2>Conexão</h2><p>Confira o acesso ao app nesta rede.</p><button class="btn ghost" onclick="connectionCheckOpen()">Testar conexão</button>';page.append(section);};
 const observer=new MutationObserver(()=>{for(const id of ['offlineBadge','dataMessage']){const el=document.getElementById(id);if(!el||el.querySelector('[data-connection-help]')||!el.textContent.trim())continue;const b=document.createElement('button');b.type='button';b.dataset.connectionHelp='true';b.textContent='Testar conexão';b.style.cssText='margin-left:8px;color:inherit;text-decoration:underline;background:transparent;border:0;cursor:pointer';b.onclick=connectionCheckOpen;el.append(b);}});
 observer.observe(document.getElementById('app'),{childList:true,subtree:true});
})();
