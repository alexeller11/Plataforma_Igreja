(function(){
 const cached=new Set();let preparing=false,downloadMessage="";
 function progress(message){downloadMessage=message;const target=document.getElementById("offlineReport");if(target)target.textContent=message;const button=document.getElementById("offlinePrepare");if(button){button.disabled=preparing;button.textContent=preparing?"Baixando…":"Baixar cifras e escalas";}}
 function offlineMessage(){const report=db.offlineStatus(),times=['songs','services','groups'].map(k=>report[k].savedAt).filter(Boolean),date=times.length?new Date(Math.min(...times)).toLocaleString('pt-BR'):'';return 'Modo offline: cifras e escalas salvas neste aparelho.'+(date?' Última atualização: '+date+'.':'')+' Alterações precisam de conexão.';}
 const recovered=dataRecovered;
 dataRecovered=function(collection,fromCache){if(fromCache)cached.add(collection);else cached.delete(collection);recovered(collection,fromCache);};
 const show=showDataMessage;
 showDataMessage=function(message){if(cached.size&&(songsReady||servicesReady))message=offlineMessage();show(message);};
 window.addEventListener('louvor-connection',event=>{const badge=document.getElementById('offlineBadge');if(!event.detail&&songsReady&&servicesReady){badge.textContent='Sem conexão · usando cifras e escalas deste aparelho';}else badge.textContent='Não foi possível conectar ao servidor. Você pode tentar salvar novamente.';});
 function report(){const s=db.offlineStatus(),rows=['songs','services','groups'];if(!rows.every(k=>s[k].savedAt&&s[k].durable))return 'Baixe com internet antes de sair. Inclui todas as músicas, cifras e escalas disponíveis para sua conta.';const time=new Date(Math.min(...rows.map(k=>s[k].savedAt))).toLocaleString('pt-BR');return s.songs.count+' músicas e '+s.services.count+' cultos guardados. Atualizados em '+time+'.';}
 window.offlinePrepare=async function(){if(preparing)return;preparing=true;const b=document.getElementById('offlinePrepare'),p=document.getElementById('offlineReport');progress('Baixando cifras, escalas e os arquivos do app…');try{
  if(!('serviceWorker' in navigator))throw Error('Este navegador não permite preparar o app offline. Use um navegador com suporte a aplicativos instaláveis.');
  await db.prepareOffline();
  let timer;try{await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('A instalação offline ainda não terminou. Aguarde um pouco com internet e tente novamente.')),15000);})]);}finally{clearTimeout(timer);}
  const keys=await caches.keys(),activeKey=keys.filter(k=>k.startsWith('louvor-v402')).at(-1);if(!activeKey)throw Error('A atualização offline ainda está sendo instalada. Feche e reabra o app com internet e tente novamente.');
  const cache=await caches.open(activeKey);for(const path of ['/index.html','/data-client.js','/experience.js','/vendor/firebase-auth-compat.js'])if(!await cache.match(path))throw Error('Faltam arquivos do app. Reabra com internet e tente novamente.');
  await devotionalOffline.prepare({silent:true});progress('Pronto para usar sem internet. 31 devocionais preparados. '+report()+' Mantenha sua conta conectada. Vídeos e IA precisam de internet.');mobileNotice('Download concluído. Cifras e escalas prontas para uso offline.');
 }catch(e){progress('Download não confirmado. '+(e.message||'Tente novamente com internet.'));mobileNotice(downloadMessage);}finally{preparing=false;progress(downloadMessage);}};
 const account=mobileAccount;
 mobileAccount=function(){account();const page=document.getElementById('pg-conta');if(!page||page.querySelector('#offlinePrepare'))return;const section=document.createElement('section');section.className='profile-section';section.innerHTML='<h2>Cifras e escalas offline</h2><p id="offlineReport" role="status"></p><button class="btn p" id="offlinePrepare" onclick="offlinePrepare()">Baixar cifras e escalas</button><p class="hint">Entre e baixe antes de ficar sem internet. Não saia da conta. A leitura funciona offline; salvar alterações, vídeos e IA precisam de conexão.</p>';page.append(section);progress(downloadMessage||report());};
})();
