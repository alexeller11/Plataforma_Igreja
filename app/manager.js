/* User records are fetched only on demand. Firestore enforces manager access. */
const MANAGER_EMAIL='manager@example.invalid';
let managerRows=[],managerQuery='',managerLinked='all',managerRequest=0;
function isRegistrationManager(){return !!currentUser&&currentUser.emailVerified===true&&String(currentUser.email||'').toLowerCase()===MANAGER_EMAIL;}
function managerDate(value){if(!value)return 'Não registrado';const date=value.toDate?value.toDate():new Date(value);return Number.isNaN(date.getTime())?'Não registrado':date.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
function managerClear(){managerRequest++;managerRows=[];managerQuery='';managerLinked='all';}
function managerRoster(row){const groups=state.groups.filter(g=>!g.archived&&(g.members||[]).some(m=>memberKey(m)===row.memberKey||ministryLegacyKey(m)===row.memberKey));const people=groups.flatMap(g=>(g.members||[]).filter(m=>memberKey(m)===row.memberKey||ministryLegacyKey(m)===row.memberKey)),roles=[...new Set(people.map(m=>ROLE_LABEL[m.role]||m.role))];return{linked:groups.length>0,group:groups.map(g=>g.name).join(' + '),role:roles.join(' / ')};}
function managerCards(){const query=managerQuery.trim().toLocaleLowerCase('pt-BR'),rows=managerRows.map(r=>({...r,current:managerRoster(r)})).filter(r=>(managerLinked==='all'||(managerLinked==='linked'?r.current.linked:!r.current.linked))&&[r.memberName,r.displayName,r.email,r.current.group,r.current.role].join(' ').toLocaleLowerCase('pt-BR').includes(query));return `<p class="hint" role="status">${rows.length} de ${managerRows.length} cadastro(s)</p>${rows.map(r=>`<article class="card manager-person"><h3>${esc(r.memberName||r.displayName||'Nome ainda não escolhido')}</h3><p class="manager-email">${esc(r.email||'E-mail não registrado')}</p><span class="badge">${r.current.linked?'Vinculado à equipe atual':r.memberKey?'Vínculo antigo · confira seu nome e função':'Precisa escolher nome e função'}</span><dl><dt>Ministério e liderança</dt><dd>${esc(managerMinistryLine(r))}</dd><dt>Grupo e função</dt><dd>${esc([r.current.group,r.current.role].filter(Boolean).join(' · ')||'Ainda não vinculados')}</dd><dt>Cadastro da conta</dt><dd>${esc(managerDate(r.authCreatedAt))}</dd><dt>Último acesso registrado</dt><dd>${esc(managerDate(r.lastSeenAt))}</dd></dl></article>`).join('')||'<p class="empty">Nenhum cadastro neste filtro.</p>'}`;}
function managerMinistryLine(r){const names={juniores:'Juniores',jovens:'Jovens',adolescentes:'Adolescentes',pastoral:'Pastoral',comunicacao:'Comunicação',louvor:'Louvor',som:'Som',celulas:'Células',ebd:'EBD',outro:'Outro'};const list=String(r.ministries||r.ministry||'').split(',').filter(Boolean),leads=String(r.ministryLeads||'').split(',').filter(Boolean);
 const perms=typeof appPermissions==='object'&&appPermissions?appPermissions:{},email=String(r.email||'').toLowerCase(),leadOk=(perms.ministryLeaders||[]).includes(email),cellOk=(perms.cells||[]).includes(email)||email===MANAGER_EMAIL;
 return [list.length?list.map(k=>(names[k]||k)+(r.ministryLeader==='sim'&&leads.includes(k)?(leadOk?' (líder)':' (líder, aguardando aprovação)'):'')).join(', '):'Ministérios não informados',r.cellLeader==='sim'||cellOk?(cellOk?'líder de célula':'líder de célula, aguardando aprovação'):''].filter(Boolean).join(' · ');}
function managerFilter(){const output=document.getElementById('managerResults');if(output&&isRegistrationManager())output.innerHTML=managerCards();}
async function managerOpen(){
 if(!isRegistrationManager())return mobileNotice('Esta área é exclusiva do gestor.');
 managerClear();const request=managerRequest,owner=currentUser.uid;
 flowSheet('Gestão de cadastros','<p role="status">Consultando os cadastros…</p>');
 try{const snapshot=await db.collection('users').get();if(request!==managerRequest||currentUser?.uid!==owner||!isRegistrationManager()||!document.getElementById('sheet')?.textContent.includes('Gestão de cadastros'))return;
 managerRows=snapshot.docs.map(doc=>({id:doc.id,...doc.data()})).sort((a,b)=>String(a.memberName||a.displayName||a.email||'').localeCompare(String(b.memberName||b.displayName||b.email||''),'pt-BR'));
 flowSheet('Gestão de cadastros',`<p class="hint">Acesso exclusivo de ${esc(MANAGER_EMAIL)}. Esta lista mostra as contas com perfil registrado no app. Contas antigas sem perfil aparecerão ao próximo acesso. Senhas não são exibidas.</p><div class="field"><label for="managerSearch">Buscar nome, e-mail ou grupo</label><input id="managerSearch" type="search" oninput="managerQuery=this.value;managerFilter()"></div><div class="field"><label for="managerLinked">Vínculo com a equipe</label><select id="managerLinked" onchange="managerLinked=this.value;managerFilter()"><option value="all">Todos</option><option value="unlinked">Sem nome e função</option><option value="linked">Vinculados</option></select></div><button class="btn ghost full" onclick="managerOpen()">Atualizar lista</button><div id="managerResults">${managerCards()}</div>`);
 }catch{if(request===managerRequest&&currentUser?.uid===owner)flowSheet('Gestão de cadastros','<p role="alert">Não foi possível consultar a lista. Confira sua conexão e se entrou com a conta Google do gestor.</p><button class="btn ghost full" onclick="managerOpen()">Tentar novamente</button>');}
}
const managerAccountBase=mobileAccount;
mobileAccount=function(){managerAccountBase();if(isRegistrationManager())document.querySelector('#pg-conta .mobile-menu')?.insertAdjacentHTML('afterbegin','<button onclick="managerOpen()">Gestão de cadastros <span>›</span></button><button onclick="managerPushOpen()">Enviar comunicados <span>›</span></button><button onclick="managerPushDiagnostic()">Diagnóstico do push <span>›</span></button>');};
const managerCloseBase=closeModal;
closeModal=function(){managerClear();return managerCloseBase();};
window.managerClear=managerClear;
if(appReady)rerender();

let managerPushBusy=false;
async function managerPushOpen(){
  if(!isRegistrationManager())return;
  flowSheet('Enviar comunicados','<p role="status">Consultando destinatários…</p>');
  const sheet=document.getElementById('sheet');
  const pending=sheet.querySelector('[role=status]');
  try{
    const snapshot=await db.collection('users').get();
    if(!pending.isConnected||!isRegistrationManager())return;
    const users=snapshot.docs.map(doc=>({id:doc.id,...doc.data()}));
    users.sort((a,b)=>String(a.memberName||a.displayName||a.email||'').localeCompare(String(b.memberName||b.displayName||b.email||''),'pt-BR'));
    flowSheet('Enviar comunicados',`<label class="manager-message">Mensagem<textarea id="managerPushText" maxlength="300" rows="4"></textarea></label>
      <fieldset id="managerAudience"><legend>Quem recebe o comunicado?</legend>
      <label class="manager-recipient manager-recipient-all"><input type="checkbox" id="managerPushAll"> Todos os destinatários elegíveis</label>
      <div class="manager-recipient-list">${users.map(u=>'<label class="manager-recipient"><input type="checkbox" value="'+esc(u.id)+'"> '+esc(u.memberName||u.displayName||u.email||'Nome não informado')+'</label>').join('')}</div></fieldset>
      <button class="btn p full" id="managerPushSend" onclick="managerPushSend()">Enviar push</button>
      <button class="btn ghost full" id="managerEmailSend" onclick="managerEmailSend()">Enviar e-mail</button>
      <p id="managerPushResult" role="status"></p>`);
  }catch{
    if(pending.isConnected)pending.textContent='Não foi possível carregar os destinatários.';
  }
}
async function managerPushSend(){if(!isRegistrationManager()||managerPushBusy)return;const message=document.getElementById('managerPushText')?.value.trim(),output=document.getElementById('managerPushResult'),button=document.getElementById('managerPushSend');if(!message){output.textContent='Escreva uma mensagem.';return;}const all=document.getElementById("managerPushAll").checked;const recipients=Array.from(document.querySelectorAll("#managerAudience input:checked:not(#managerPushAll)"),input=>input.value);if(!all&&!recipients.length){output.textContent="Selecione os destinatários.";return;}managerPushBusy=true;button.disabled=true;let job={id:crypto.randomUUID(),message,...(all?{}:{recipients})};try{output.textContent='Preparando envio…';const plan=await webPushApi('broadcast/prepare',job);if(!plan.total){output.textContent='Nenhum aparelho elegível para este envio.';return;}if(!confirm('Enviar este aviso para '+plan.total+' aparelho(s)?\n\n'+message)){output.textContent='Envio cancelado.';return;}let offset=0,result;do{output.textContent='Enviando…';result=await webPushApi('broadcast/send',{id:job.id,offset});offset=result.next;}while(offset!==null);const c=result.counts||{};output.textContent='Envio concluído: '+(c.accepted||0)+' aceito(s) pelo serviço, '+(c.expired||0)+' assinatura(s) expirada(s), '+(c.skipped||0)+' ignorado(s), '+((c.failed||0)+(c.unknown||0)+(c.pending||0))+' sem confirmação. Total: '+result.total+' aparelho(s).';}catch(e){output.textContent='Não foi possível concluir: '+e.message+' Não repita o envio sem conferir os aparelhos.';}finally{managerPushBusy=false;if(button.isConnected)button.disabled=false;}}

async function managerPushDiagnostic(){if(!isRegistrationManager())return;flowSheet('Diagnóstico do push','<p id="pushDiagnosticResult" role="status">Consultando sem enviar notificação…</p>');try{const r=await webPushApi('diagnostic',{});document.getElementById('pushDiagnosticResult').textContent=r.diagnostic;}catch(e){const output=document.getElementById('pushDiagnosticResult');if(output)output.textContent=e.message;}}

async function managerEmailSend(){
  if(!isRegistrationManager() || managerPushBusy)return;
  const output=document.getElementById('managerPushResult');
  const message=document.getElementById('managerPushText').value.trim();
  const all=document.getElementById('managerPushAll').checked;
  const recipients=Array.from(document.querySelectorAll('#managerAudience input:checked:not(#managerPushAll)'), input=>input.value);
  if(!message || (!all && !recipients.length)){output.textContent='Escreva a mensagem e selecione os destinatários.';return;}
  if(!confirm('Enviar este comunicado por e-mail para '+(all?'todos os perfis elegíveis':recipients.length+' perfil(is) selecionado(s)')+'?\n\n'+message))return;
  managerPushBusy=true;
  try{
    output.textContent='Enviando e-mails…';
    const token=await currentUser.getIdToken();
    const response=await fetch('/api/manager/email',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message,all,recipients})});
    const result=await response.json();
    if(!response.ok)throw Error(result.error);
    output.textContent=result.count+' e-mail(s) aceito(s) pelo remetente.';
  }catch(error){output.textContent=error.message;}finally{managerPushBusy=false;}
}
