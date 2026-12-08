import {repertoireSnapshot,repertoireChanges,repertoireStable,repertoireOfflineState} from './repertoire-model.js';

const repertoireReviews=new Map(),repertoireRequests=new Set(),repertoireHydrations=new Map(),repertoireRecoveries=new Set();
let repertoireShell=null,repertoireShellTask=null,repertoirePreparing=false,repertoireNetwork=navigator.onLine!==false,repertoireFrame=0,repertoireMessage='';
const repertoireOwner=()=>currentUser?.uid||'';
const repertoireKey=id=>repertoireOwner()+':'+id;
function repertoireStored(id){
 const key=repertoireKey(id);if(repertoireReviews.has(key))return repertoireReviews.get(key);
 try{const row=JSON.parse(localStorage.getItem('iebi-repertoire:'+key)||'null');if(row?.owner===repertoireOwner()&&row.service===id){row.cached=true;repertoireReviews.set(key,row);return row;}}catch{}
 return null;
}
async function repertoireHydrate(id){const owner=repertoireOwner(),key=repertoireKey(id);if(!owner)return;if(!repertoireHydrations.has(key))repertoireHydrations.set(key,(async()=>{const storage=window.iebiStorage,saved=await storage?.read('repertoire:'+key);if(repertoireOwner()!==owner)return;const current=repertoireStored(id),valid=saved?.owner===owner&&saved.service===id;if(valid&&(!current||saved.at>current.at))repertoireReviews.set(key,{...saved,cached:true});const legacy=storage?.legacy('iebi-repertoire:'+key);if(legacy?.value?.owner===owner&&legacy.value.service===id){const row=repertoireStored(id);if(row&&await storage.write('repertoire:'+key,row))storage.releaseLegacy('iebi-repertoire:'+key,legacy.raw);}repertoireSchedule();})());await repertoireHydrations.get(key);}
async function repertoireRemember(id,data){const owner=repertoireOwner(),key=repertoireKey(id),row={...data,owner,service:id,at:Date.now(),cached:false};repertoireReviews.set(key,row);const storage=window.iebiStorage,legacy=storage?.legacy('iebi-repertoire:'+key);if(await storage?.write('repertoire:'+key,row))if(legacy)storage.releaseLegacy('iebi-repertoire:'+key,legacy.raw);return row;}
async function repertoireCheckShell(force=false){
 if(repertoireShellTask&&!force)return repertoireShellTask;
 repertoireShellTask=window.iebiOfflineShell.verify(force);
 repertoireShell=await repertoireShellTask;repertoireSchedule();return repertoireShell;
}
async function repertoireApi(id,body){
 const user=currentUser;if(!user)throw Error('Entre para conferir seu repertório.');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{const token=await user.getIdToken();const response=await fetch('/api/inbox'+(body?'':'?service='+encodeURIComponent(id)),{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:controller.signal});const data=await response.json();if(repertoireOwner()!==user.uid)throw Error('A conta foi alterada.');if(!response.ok)throw Object.assign(Error(data.error||'Não foi possível conferir o repertório.'),{status:response.status});return data;}finally{clearTimeout(timer);}
}
async function repertoireLoad(id,force=false){
 const owner=repertoireOwner(),key=repertoireKey(id);if(repertoireRecoveries.has(key)&&!force)return;await repertoireHydrate(id);const service=state.services.find(s=>s.id===id);if(repertoireOwner()!==owner||!owner||!service||repertoireRequests.has(key)||navigator.onLine===false)return;
 const signature=repertoireStable(repertoireSnapshot(service,state.songs)),previous=repertoireStored(id);
 if(!force&&previous?.requested===signature&&Date.now()-previous.at<55000)return;
 repertoireRequests.add(key);repertoireSchedule();
 try{const data=await repertoireApi(id);if(repertoireOwner()!==owner)return;const row=await repertoireRemember(id,data);row.requested=signature;row.error='';}
 catch(error){if(repertoireOwner()!==owner)return;if(error.status===401||error.status===403){repertoireReviews.delete(key);await window.iebiStorage?.remove('repertoire:'+key);try{localStorage.removeItem('iebi-repertoire:'+key);}catch{}}else{const row=previous||{owner,service:id};row.requested=signature;row.at=Date.now();row.error=error.message||'Não foi possível atualizar.';row.cached=true;repertoireReviews.set(key,row);}}
 finally{repertoireRequests.delete(key);repertoireSchedule();}
}
function repertoireView(service){
 const snapshot=repertoireSnapshot(service,state.songs),review=repertoireStored(service.id),changes=repertoireChanges(review?.reviewedSnapshot,snapshot),reviewed=!!review?.reviewedSnapshot&&repertoireStable(review.reviewedSnapshot)===repertoireStable(snapshot),saved=Object.fromEntries(['songs','services','groups'].map(name=>[name,db.offlineSnapshot?.(name)])),offline=repertoireOfflineState(service,state.songs,state.groups,saved,repertoireShell===true);
 return {snapshot,review,changes,reviewed,offline,ready:offline.ready&&reviewed,pending:repertoireRequests.has(repertoireKey(service.id)),fresh:!!review&&!review.cached&&!review.error&&repertoireNetwork&&navigator.onLine!==false&&Date.now()-review.at<120000&&repertoireStable(review.snapshot)===repertoireStable(snapshot)};
}
function repertoireRowBadges(page,view){
 for(const row of page.querySelectorAll('.service-repertoire .song-item')){
  row.querySelector('.repertoire-row-change')?.remove();const action=row.querySelector('.song-meta')?.getAttribute('onclick'),song=state.songs.find(s=>action===`openSongModal(${JSON.stringify(String(s.id))})`);if(!song)continue;
  const changes=view.changes.filter(c=>c.songId===song.id);if(!changes.length)continue;
  const badge=document.createElement('span');badge.className='repertoire-row-change';badge.textContent=changes.some(c=>c.kind==='added')?'Adicionada':changes.some(c=>c.kind==='key')?'Tom alterado':changes.some(c=>c.kind==='cifra')?'Cifra atualizada':'Alterada';row.querySelector('.s-sub')?.append(badge);
 }
}
function repertoirePaint(){
 if(route!=='service'||!repertoireOwner())return;const service=state.services.find(s=>s.id===openSvcId),page=document.getElementById('pg-service');if(!service||!page)return;
 let card=page.querySelector('#repertoireReadiness');if(!card){card=document.createElement('section');card.id='repertoireReadiness';card.setAttribute('aria-label','Preparo pessoal para tocar');const anchor=page.querySelector('.service-repertoire');if(!anchor)return;anchor.before(card);}
 const view=repertoireView(service),offline=view.offline,needsReview=!view.reviewed,title=repertoirePreparing?'Preparando seu aparelho…':view.ready?(view.fresh?'Pronto para tocar':'Pronto com a cópia salva'):offline.kind==='empty'?'Repertório em preparação':offline.kind==='incomplete'?'Faltam cifras ou tons':needsReview?'Confira antes de tocar':repertoireShell===null?'Conferindo preparo…':'Prepare para tocar',online=navigator.onLine!==false&&repertoireNetwork;
 card.className='repertoire-readiness '+(view.ready?'is-ready':'needs-attention');
 const changeGroups=new Map();for(const change of view.changes){const key=change.songId||change.kind;if(!changeGroups.has(key))changeGroups.set(key,{title:change.title,details:[]});changeGroups.get(key).details.push(change.detail);}const changes=[...changeGroups.values()].map(group=>`<li><strong>${esc(group.title)}</strong>${group.details.map(detail=>'<span>'+esc(detail)+'</span>').join('')}</li>`).join('');
 card.innerHTML=`<div class="repertoire-readiness-heading"><span class="repertoire-readiness-icon" aria-hidden="true">${view.ready?'✓':'♫'}</span><div><span class="repertoire-eyebrow">SEU PREPARO NESTE APARELHO</span><h2>${title}</h2></div></div><div class="repertoire-checks"><span class="${offline.ready?'is-ok':''}">${offline.ready?'✓':'○'} Cifras e escala offline</span><span class="${view.reviewed?'is-ok':''}">${view.reviewed?'✓':'○'} Minha conferência</span></div><p class="repertoire-status" role="status">${esc(repertoireMessage||offline.message)}${(!online||!view.fresh)&&offline.ready?' Usando a cópia salva; conecte-se para conferir novidades.':''}</p>${needsReview?`<div class="repertoire-changes"><h3>${view.changes.length?'O que mudou desde sua conferência':'Primeira conferência neste culto'}</h3>${changes?'<ul>'+changes+'</ul>':'<p>Confira a ordem, os tons, o capotraste e as cifras abaixo. Sua confirmação fica salva na sua conta.</p>'}</div>`:''}<div class="repertoire-readiness-actions">${!offline.ready&&offline.kind!=='empty'&&offline.kind!=='incomplete'?`<button class="btn ${needsReview?'ghost':'p'}" data-repertoire-action="prepare" ${repertoirePreparing||navigator.onLine===false?'disabled':''}>${repertoirePreparing?'Preparando…':offline.kind==='stale'?'Atualizar cópia offline':'Preparar offline'}</button>`:''}${needsReview&&(service.songIds||[]).length?`<button class="btn p" data-repertoire-action="review" ${!view.fresh||view.pending||repertoirePreparing?'disabled':''}>${view.pending?'Conferindo versão…':'Conferi o repertório'}</button>`:''}<button class="btn ghost" data-repertoire-action="refresh" ${view.pending||navigator.onLine===false?'disabled':''}>${view.pending?'Atualizando…':'Atualizar'}</button></div>${!view.fresh&&needsReview&&!view.pending?'<p class="repertoire-help">'+esc(view.review?.error||'Conecte-se e atualize para confirmar a versão mais recente.')+'</p>':''}${view.reviewed&&view.review?.reviewedAt?'<p class="repertoire-help">Conferência salva em '+esc(new Date(view.review.reviewedAt).toLocaleString('pt-BR'))+'.</p>':''}`;
 card.querySelector('[data-repertoire-action="prepare"]')?.addEventListener('click',()=>repertoirePrepare(service.id));
 card.querySelector('[data-repertoire-action="review"]')?.addEventListener('click',()=>repertoireConfirm(service.id));
 card.querySelector('[data-repertoire-action="refresh"]')?.addEventListener('click',()=>{repertoireMessage='';repertoireLoad(service.id,true);repertoireCheckShell(true);});
 repertoireRowBadges(page,view);
 page.querySelectorAll('[onclick^="mobileDownload("]').forEach(button=>{button.classList.add('repertoire-replaced-download');});
 const old=page.querySelector('.mobile-service-tools .offline-state');if(old)old.textContent=offline.message;
 const dock=document.querySelector('#experienceStageDock small');if(dock)dock.textContent=view.ready?'✓ Cifras e escala guardadas · repertório conferido':'Você pode entrar no palco. Confira o preparo acima.';
}
function repertoireSchedule(){if(repertoireFrame)return;repertoireFrame=requestAnimationFrame(()=>{repertoireFrame=0;repertoirePaint();});}
async function repertoireConfirm(id){
 const owner=repertoireOwner(),key=repertoireKey(id),service=state.services.find(s=>s.id===id);if(!service||repertoireRequests.has(key))return;
 const view=repertoireView(service);if(!view.fresh){repertoireLoad(id,true);return;}
 repertoireRequests.add(key);repertoireMessage='Salvando sua conferência…';repertoireSchedule();
 try{const result=await repertoireApi(id,{action:'repertoire-seen',service:id,revision:view.review.revision});if(repertoireOwner()!==owner)return;await repertoireRemember(id,result);if(repertoireOwner()!==owner)return;repertoireMessage='Conferência salva na sua conta.';workspaceRefresh(true);}
 catch(error){
  if(repertoireOwner()!==owner)return;
  repertoireMessage=error.message||'Conferência não confirmada. Tente novamente com conexão.';
  if(error.status===409){
   repertoireRecoveries.add(key);
   const row=repertoireStored(id);if(row)row.cached=true;
   repertoireMessage='O repertório mudou. Buscando a versão mais recente…';repertoireSchedule();
   try{
    // Refresh the source and the receipt together; never retry an acknowledgement.
    await db.refreshOffline(['songs','services']);if(repertoireOwner()!==owner)return;
    repertoireRequests.delete(key);await repertoireLoad(id,true);if(repertoireOwner()!==owner)return;
    const latest=state.services.find(s=>s.id===id),fresh=latest&&repertoireView(latest).fresh;
    repertoireMessage=fresh?'Repertório atualizado. Confira as mudanças e confirme novamente.':'Sua conferência não foi salva. Não foi possível conferir a versão atual; tente Atualizar com conexão.';
   }catch{if(repertoireOwner()===owner)repertoireMessage='Sua conferência não foi salva. A cópia anterior foi preservada; tente Atualizar com conexão.';}
  }
 }
 finally{repertoireRecoveries.delete(key);repertoireRequests.delete(key);repertoireSchedule();}
}
async function repertoirePrepare(id){
 if(repertoirePreparing)return;if(!currentUser)return modalAccount();const owner=repertoireOwner();repertoirePreparing=true;repertoireMessage='Baixando e conferindo cifras, escala e arquivos do app…';repertoireSchedule();
 try{await db.prepareOffline();if(repertoireOwner()!==owner)return;await window.iebiOfflineShell.prepare();if(repertoireOwner()!==owner)return;await repertoireCheckShell(true);const service=state.services.find(s=>s.id===id),view=service&&repertoireView(service);if(!view?.offline.ready)throw Error(view?.offline.message||'O culto não está mais disponível.');repertoireMessage='Cifras e escala guardadas. '+(view.reviewed?'Sua conferência está em dia.':'Confira o repertório para concluir seu preparo.');mobileNotice('Cifras e escala guardadas neste aparelho.');await repertoireLoad(id,true);}
 catch(error){if(repertoireOwner()===owner)repertoireMessage='Preparo não confirmado. '+(error.message||'Tente novamente.');}
 finally{repertoirePreparing=false;repertoireSchedule();}
}
const repertoireRenderBase=renderService;
renderService=function(...args){const result=repertoireRenderBase(...args);repertoireMessage='';repertoirePaint();repertoireLoad(openSvcId);repertoireCheckShell();return result;};
mobileDownload=repertoirePrepare;
for(const event of ['iebi-offline-data','online'])window.addEventListener(event,()=>{repertoireSchedule();if(route==='service')repertoireLoad(openSvcId);});
window.addEventListener('louvor-connection',event=>{repertoireNetwork=!!event.detail;repertoireSchedule();});
window.addEventListener('offline',()=>{repertoireNetwork=false;repertoireSchedule();});
window.addEventListener('online',()=>{repertoireNetwork=true;});
navigator.serviceWorker?.addEventListener('controllerchange',()=>{repertoireShell=null;repertoireCheckShell(true);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&route==='service'){repertoireLoad(openSvcId);repertoireCheckShell(true);}});
auth.onAuthStateChanged(()=>{repertoireReviews.clear();repertoireHydrations.clear();repertoireMessage='';repertoireSchedule();});
if(route==='service'){repertoirePaint();repertoireLoad(openSvcId);repertoireCheckShell();}
