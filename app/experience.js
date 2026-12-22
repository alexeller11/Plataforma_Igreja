/* Approved musician experience, using the existing data and stage controls. */
function experienceStatus(service){const member=selectedProfileMember();return member?memberStatus(service,member):'pending';}
function experienceWardrobe(service){const colors=wardrobeColors(service);return `<section class="experience-clothes"><div class="experience-label">${mobileIcon('team')}Roupa para este culto</div>${colors.length?wardrobeChips(colors):'<p class="hint">A equipe ainda não definiu a roupa.</p>'}${service.wardrobe?.note?`<p class="hint">${esc(service.wardrobe.note)}</p>`:''}</section>`;}
function experiencePresence(service){if(!PRESENCE_ON)return '';const status=experienceStatus(service),key=profileMemberKey();return `<section class="experience-presence"><div class="experience-presence-head"><strong>${status==='pending'?'Você vai participar?':status==='confirmed'?'Presença confirmada':'Ausência informada'}</strong><span class="badge">${status==='pending'?'A confirmar':status==='confirmed'?'Confirmado':'Não vou'}</span></div><div class="experience-presence-actions"><button class="btn ${status==='confirmed'?'p':'ghost'}" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(key)},'confirmed')">✓ ${status==='confirmed'?'Confirmado':'Confirmar'}</button><button class="btn ghost" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(key)},'declined')">${status==='declined'?'Ausência informada':'Não vou'}</button></div></section>`;}
function experienceAssistantEntry(){return `<section class="home-ai" aria-label="Conversar com a IA"><div class="home-ai-heading"><span aria-hidden="true">✦</span><h2>Converse com a IA</h2></div><p>Encontre músicas do nosso repertório por tema.</p><form onsubmit="event.preventDefault();experienceAskAssistant()"><label class="sr-only" for="homeAssistantQuestion">Pergunte à IA</label><div class="home-ai-input"><input id="homeAssistantQuestion" maxlength="350" placeholder="Uma música sobre gratidão…" autocomplete="off"><button class="btn p" type="submit" aria-label="Conversar com a IA">Enviar</button></div></form></section>`;}
function experienceAskAssistant(){const query=document.getElementById('homeAssistantQuestion')?.value.trim()||'';assistantOpen(query);}
const experienceHomeBase=mobileHome;
mobileHome=function(){experienceHomeBase();const page=document.getElementById('pg-inicio'),service=myNextService(),member=selectedProfileMember();document.getElementById('app').classList.add('experience');
 const nextAny=state.services.filter(s=>serviceUpcoming(s)).sort(experienceServiceOrder)[0];
 if(!member){
  page.innerHTML=`<div class="home-welcome"><p>Ministério de Louvor</p><h1>Vamos configurar seu acesso?</h1></div><section class="card ux-step-card"><div class="ux-step-badge">Passo inicial</div><h2>Escolha seu nome na escala</h2><p class="hint">Vincule sua conta ao seu nome e instrumento para ver suas datas, confirmar presença e editar cifras.</p><button class="btn p full" onclick="modalAccount()">Escolher meu nome e função</button></section>${nextAny?`<section class="card home-next-general"><div class="home-section-label">Próximo culto da igreja</div><strong>${esc(nextAny.title||nextAny.type)}</strong><p class="hint">${esc(fmtDate(nextAny.date).full)}${nextAny.time?' · '+esc(nextAny.time.replace(':','h')):''} · ${serviceSongs(nextAny).length} música(s)</p><button class="btn ghost full" onclick="go('service',${jsArg(nextAny.id)})">Ver repertório deste culto</button></section>`:''}${experienceAssistantEntry()}<button class="experience-agenda-link" onclick="experienceAgendaScope='all';go('cultos')">Ver agenda de todos os cultos <span aria-hidden="true">›</span></button>`;
  return;
 }
 if(!service){
  page.innerHTML=`<div class="home-welcome"><p>Olá, ${esc(member.name)}</p><h1>Você está livre nas próximas escalas</h1></div><section class="card ux-step-card"><h2>Sem escala futura para você</h2><p class="hint">${esc(ROLE_LABEL[member.role]||member.role)} · Quando você for escalado em um próximo culto, ele aparecerá em destaque aqui.</p><div class="ux-inline-actions"><button class="btn p" onclick="experienceAgendaScope='all';go('cultos')">Todos os cultos</button><button class="btn ghost" onclick="flowAvailability()">Minha indisponibilidade</button></div></section>${nextAny?`<section class="card home-next-general"><div class="home-section-label">Próximo culto da igreja</div><strong>${esc(nextAny.title||nextAny.type)}</strong><p class="hint">${esc(fmtDate(nextAny.date).full)}${nextAny.time?' · '+esc(nextAny.time.replace(':','h')):''} · ${serviceSongs(nextAny).length} música(s)</p><button class="btn ghost full" onclick="go('service',${jsArg(nextAny.id)})">Abrir repertório</button></section>`:''}${experienceAssistantEntry()}`;
  return;
 }
 const songs=serviceSongs(service),date=fmtDate(service.date),presence=experienceStatus(service),key=profileMemberKey(),groups=state.groups.filter(g=>(service.groupIds||[service.groupId]).includes(g.id)).map(g=>g.name).join(' + ')||'Equipe do culto';
 const night=service.type==='Domingo Noite'?service:state.services.filter(s=>s.type==='Domingo Noite'&&serviceUpcoming(s)&&serviceMembers(s).some(m=>memberKey(m)===key)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 page.innerHTML=`<div class="home-welcome"><p>Olá, ${esc(member.name)}</p><h1>Vamos preparar seu louvor?</h1></div><article class="experience-event home-next"><div class="home-section-label">Sua próxima escala</div><div class="experience-event-top"><div class="experience-date"><strong>${esc(date.d)}</strong><span>${esc(date.mon)}</span></div><div><h2>${esc(service.title||service.type)}</h2><p>${esc(groups)}${service.time?' · '+esc(service.time.replace(':','h')):''}</p></div></div><p class="experience-role">${mobileIcon('music')}${esc(ROLE_LABEL[member.role]||member.role)}</p>${PRESENCE_ON?`<details class="home-presence${presence==='confirmed'||presence==='declined'?'':' pending'}"${presence==='confirmed'||presence==='declined'?'':' open'}><summary>${presence==='confirmed'?'✓ Presença confirmada':presence==='declined'?'Ausência informada':'Presença a confirmar'}<span>Alterar</span></summary><div class="experience-presence-actions"><button class="btn p" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(key)},'confirmed')">Confirmar presença</button><button class="btn ghost" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(key)},'declined')">Não vou</button></div></details>`:''}<div class="experience-repertoire"><p>${songs.length?`${songs.length} música${songs.length===1?'':'s'} no repertório`:'Repertório ainda não definido'}</p><button class="btn p full" onclick="go('service',${jsArg(service.id)})">${songs.length?'Abrir repertório':'Ver culto'} <span aria-hidden="true">›</span></button></div></article>${night?`<section class="home-outfit"><div class="home-section-label">Roupa · ${esc(fmtDate(night.date).full)} à noite</div>${experienceWardrobe(night)}<button class="btn ghost full" onclick="go('service',${jsArg(night.id)})">Ver culto da noite</button></section>`:''}${experienceAssistantEntry()}<button class="experience-agenda-link" onclick="go('cultos')">Ver agenda de cultos <span aria-hidden="true">›</span></button>`;
};
const experienceServiceBase=renderService;
renderService=function(){experienceServiceBase();const page=document.getElementById('pg-service'),service=state.services.find(s=>s.id===openSvcId);if(!service)return;const songs=serviceSongs(service),readiness=flowReadiness(service),roster=page.querySelector('.organized-team');
 const stage=page.querySelector('[onclick^="openApresMode("]');if(stage&&!stage.closest('.song-item'))stage.remove();
 page.querySelector('.organized-repertoire-title')?.insertAdjacentHTML('beforebegin',`<section class="experience-summary"><div><strong>${esc(state.groups.filter(g=>(service.groupIds||[service.groupId]).includes(g.id)).map(g=>g.name).join(' + ')||'Equipe do culto')}</strong><span>${readiness==='ready'?'✓ Repertório pronto':readiness==='changed'?'Repertório alterado':'Em preparação'}</span></div><p>${songs.length} músicas · ${esc(mobileDuration(service))}${service.time?' · '+esc(service.time.replace(':','h')):''}</p></section>`);
 const clothes=page.querySelector('.wardrobe-card'),songRows=[...page.querySelectorAll('.song-item')],add=page.querySelector('[onclick^="modalAddToSvc("]');if(clothes){const last=songRows.at(-1)||page.querySelector('.empty');if(last)last.after(clothes);}
 const tools=page.querySelector('.mobile-service-tools'),download=tools?.querySelector('[onclick^="mobileDownload("]');if(download){download.classList.add('experience-download');const last=add?.parentElement||clothes||songRows.at(-1);if(last&&last!==page)last.after(download);}
 if(add){add.classList.remove('p');add.classList.add('ghost');}
 if(roster)roster.classList.add('experience-team');
 let dock=document.getElementById('experienceStageDock');if(!dock){dock=document.createElement('div');dock.id='experienceStageDock';document.getElementById('app').append(dock);}dock.innerHTML=`<button class="btn p full" ${songs.length?'':'disabled'} onclick="openApresMode(${jsArg(service.id)})">▶ Entrar no Palco</button><small>${songs.length?'Siga a ordem das músicas, sem distrações.':'A equipe ainda está preparando o repertório.'}</small>`;experienceRoute();
};
function experienceRoute(){const app=document.getElementById('app');app.classList.add('experience');app.classList.toggle('experience-service',route==='service');app.classList.toggle('experience-home',route==='inicio');const title=document.getElementById('topTitle'),sub=document.getElementById('topSub');const sections={inicio:'IEB Interlagos',cultos:'Agenda',biblioteca:'Músicas',conta:'Perfil',equipe:'Equipe',afinador:'Afinador',sobre:'Sobre'};if(route!=='service'&&sections[route]){title.textContent='Louvor';sub.textContent=sections[route];}const agenda=document.getElementById('nav-cultos'),account=document.getElementById('nav-conta');if(agenda)agenda.childNodes.forEach(node=>{if(node.nodeType===3)node.textContent='Agenda';});if(account)account.childNodes.forEach(node=>{if(node.nodeType===3)node.textContent='Perfil';});}
const experienceGoBase=go;
go=function(...args){const result=experienceGoBase(...args);experienceRoute();return result;};
const experienceRerenderBase=rerender;
rerender=function(){const result=experienceRerenderBase();experienceRoute();return result;};
/* Stage layout and gesture logic remain the proven implementation. */
const experienceStageBase=apresRender;
apresRender=function(...args){experienceStageBase(...args);const song=apresSongs[apresSongIdx];if(song){document.getElementById('apresTitle').textContent=song.title;document.getElementById('apresCounter').textContent=`Música ${apresSongIdx+1} de ${apresSongs.length}`;}};
experienceRoute();if(appReady)rerender();

/* Agenda and service hierarchy; existing edit and stage actions are preserved. */
let experienceAgendaScope='mine';
function experienceAgendaSelect(scope){experienceAgendaScope=scope==='all'?'all':'mine';renderCultos();}
function experienceServiceOrder(a,b){const slot=s=>s.time||(s.type==='Domingo Manhã'?'09:00':s.type==='Domingo Noite'?'18:00':'19:30');return a.date.localeCompare(b.date)||slot(a).localeCompare(slot(b))||String(a.type).localeCompare(String(b.type));}
function experienceAgendaGroups(list){
 const monthName=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'});
 const shortDay=new Intl.DateTimeFormat('pt-BR',{weekday:'short'});
 let last='';
 return list.map(service=>{
 const date=new Date(service.date+'T12:00:00');
 const valid=Number.isFinite(date.getTime());
 const month=valid?monthName.format(date):String(service.date||'Data a definir');
 const group=month!==last;last=month;
 const badge=valid?'<time class="agenda-calendar" datetime="'+esc(service.date)+'"><span>'+shortDay.format(date).replace('.','')+'</span><b>'+String(date.getDate()).padStart(2,'0')+'</b></time>':'';
 const songs=serviceSongs(service),mine=serviceMembers(service).some(m=>memberKey(m)===profileMemberKey()),status=experienceStatus(service),quickKey=PRESENCE_ON&&mine&&status==='pending'?profileMemberKey():'',name=state.groups.filter(g=>(service.groupIds||[service.groupId]).includes(g.id)).map(g=>g.name).join(' + ');return `${group?`<h3 class="agenda-date">${esc(month)}</h3>`:''}${quickKey?'<div class="agenda-item has-quick">':''}<button class="agenda-event" onclick="go('service',${jsArg(service.id)})">${badge}<span class="agenda-event-main"><span class="agenda-kind">${esc(service.type)}${service.time?' · '+esc(service.time.replace(':','h')):''}</span>${service.title&&service.title!==service.type?`<strong>${esc(service.title)}</strong>`:''}<span class="agenda-team">${esc(name||'Equipe a definir')}</span><span class="agenda-repertoire">${songs.length?`${songs.length} música${songs.length===1?'':'s'}`:'Repertório em preparação'}</span>${PRESENCE_ON&&mine?`<span class="agenda-presence">${status==='confirmed'?'✓ Presença confirmada':status==='declined'?'Ausência informada':'Sua presença: a confirmar'}</span>`:''}</span><span class="agenda-arrow" aria-hidden="true">›</span></button>${quickKey?`<div class="agenda-quick"><button class="btn p sm" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(quickKey)},'confirmed')">✓ Confirmar</button><button class="btn ghost sm" onclick="setMemberStatus(${jsArg(service.id)},${jsArg(quickKey)},'declined')">Não vou</button></div></div>`:''}`;}).join('');}
renderCultos=function(){const page=document.getElementById('pg-cultos'),member=selectedProfileMember(),key=profileMemberKey(),all=state.services.filter(s=>experienceAgendaScope==='all'||serviceMembers(s).some(m=>memberKey(m)===key)),now=Date.now(),future=all.filter(s=>serviceUpcoming(s,now)).sort(experienceServiceOrder),past=all.filter(s=>!serviceUpcoming(s,now)).sort((a,b)=>experienceServiceOrder(b,a)),swaps=state.services.filter(s=>serviceUpcoming(s,now)),pending=swaps.reduce((n,s)=>n+(s.swapRequests||[]).filter(r=>r.status==='open').length,0);
page.innerHTML=`<header class="agenda-heading"><h1>Agenda</h1><p>${experienceAgendaScope==='mine'?'Seus próximos compromissos no louvor.':'Todos os cultos e equipes do ministério.'}</p></header><div class="agenda-tabs" role="group" aria-label="Filtrar agenda"><button aria-pressed="${experienceAgendaScope==='mine'}" onclick="experienceAgendaSelect('mine')">Minhas escalas</button><button aria-pressed="${experienceAgendaScope==='all'}" onclick="experienceAgendaSelect('all')">Todos os cultos</button></div><section aria-label="Próximos cultos">${experienceAgendaScope==='mine'&&!member?'<div class="card"><p>Escolha seu nome para ver suas escalas.</p><button class="btn p full" onclick="modalAccount()">Vincular meu nome</button></div>':future.length?experienceAgendaGroups(future):`<div class="agenda-empty"><h2>${experienceAgendaScope==='mine'?'Você não tem escalas futuras.':'Nenhum culto agendado.'}</h2><p>${experienceAgendaScope==='mine'?'Consulte os demais cultos na aba Todos os cultos.':'Os cultos cadastrados aparecerão aqui.'}</p></div>`}</section>${pending?`<details class="card organized-swaps"><summary>Pedidos de troca · ${pending}</summary>${flowSwapList(swaps)}</details>`:''}<details class="agenda-history"><summary>Histórico <span>${past.length} culto${past.length===1?'':'s'}</span></summary>${past.length?experienceAgendaGroups(past):'<p class="hint">Nenhum culto anterior nesta seleção.</p>'}</details>`;
};
const experienceOrderedServiceBase=renderService;
renderService=function(){experienceOrderedServiceBase();const page=document.getElementById('pg-service'),service=state.services.find(s=>s.id===openSvcId);if(!service)return;
 const back=[...page.querySelectorAll('button')].find(button=>button.getAttribute('onclick')==="go('cultos')");if(back){back.textContent='‹ Agenda';back.classList.add('service-back');}
 const header=document.createElement('header');header.className='service-heading';header.innerHTML=`<p>${esc(fmtDate(service.date).full)}${service.time?' · '+esc(service.time.replace(':','h')):''}</p><h1>${esc(service.title||service.type)}</h1>${service.title&&service.title!==service.type?`<span>${esc(service.type)}</span>`:''}`;if(back)back.after(header);else page.prepend(header);
 const summary=page.querySelector('.experience-summary');if(summary)header.after(summary);
 const repertoire=document.createElement('section');repertoire.className='service-repertoire';repertoire.setAttribute('aria-label','Repertório do culto');
 const heading=page.querySelector('.organized-repertoire-title');if(heading){heading.textContent='Repertório';repertoire.append(heading);}
 const rows=[...page.querySelectorAll('.song-item')];rows.forEach(row=>{repertoire.append(row);const title=row.querySelector('.s-title')?.textContent||'música';row.querySelectorAll('.song-acts button').forEach(button=>{const action=button.getAttribute('onclick')||'';if(action.startsWith('openApresMode('))button.setAttribute('aria-label','Tocar '+title);});});
 if(!rows.length){const empty=page.querySelector('.empty');if(empty){empty.innerHTML='<strong>Repertório em preparação</strong><p>As músicas aparecerão aqui quando forem adicionadas.</p>';repertoire.append(empty);}}
 const add=page.querySelector('[onclick^="modalAddToSvc("]');if(add)repertoire.append(add);
 const download=page.querySelector('.experience-download');if(download)repertoire.append(download);
 (summary||header).after(repertoire);
 const clothes=page.querySelector('.wardrobe-card');if(clothes)repertoire.after(clothes);
 const team=page.querySelector('.organized-team'),prep=page.querySelector('.organized-prep'),more=page.querySelector('.organized-more');if(team)page.append(team);if(prep){prep.querySelector('summary').textContent='Preparação e uso sem internet';page.append(prep);}if(more){more.querySelector('summary').textContent='Editar e compartilhar culto';page.append(more);}
};
if(appReady)rerender();

/* Music library and chord sheet: simpler hierarchy, existing musical logic. */
function experienceClearMusicFilters(){mobileLibraryMode='all';mobileBpm='';renderBiblioteca('','','');}
const experienceLibraryBase=renderBiblioteca;
renderBiblioteca=function(...args){experienceLibraryBase(...args);const page=document.getElementById('pg-biblioteca'),search=page.querySelector('.search-w'),tools=page.querySelector('.mobile-library-tools'),filters=page.querySelector('.organized-filters'),assistant=page.querySelector('.assistant-library');
 const title=page.querySelector('h2');if(title)title.innerHTML='Músicas <span class="badge">'+state.songs.length+'</span>';
 if(search){search.classList.add('music-search');search.querySelector('input')?.setAttribute('placeholder','Buscar música, artista ou tema');}
 if(tools&&search){const modes=tools.querySelector('.segmented');if(modes){modes.classList.add('music-modes');search.after(modes);}const bpm=tools.querySelector('.mobile-bpm');if(bpm&&filters)filters.append(bpm);tools.remove();}
 if(filters){filters.querySelector('summary').textContent='Filtrar por tema, tom e andamento';const stats=filters.querySelector('.library-overview');if(stats)page.append(stats);if(_bibKey||_bibTag||mobileBpm)filters.open=true;}
 if(assistant){assistant.textContent='✦ Encontrar músicas com a IA';assistant.classList.add('music-assistant');}
 const rows=[...page.querySelectorAll('.song-item')];rows.forEach(row=>{row.classList.add('music-row');const song=byId(row.dataset.songId);if(!song)return;const meta=row.querySelector('.song-meta');if(meta){meta.setAttribute('role','button');meta.setAttribute('tabindex','0');meta.setAttribute('aria-label','Abrir cifra de '+song.title);meta.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openSongModal(song.id);}};}row.querySelector('.s-title')?.querySelectorAll('span').forEach(el=>el.remove());row.querySelector('.s-sub .keytag')?.setAttribute('aria-label','Tom '+(song.key||'não informado'));const play=row.querySelector('.lib-play');if(play){play.textContent='›';play.setAttribute('aria-label','Abrir cifra de '+song.title);}const edit=row.querySelector('.lib-edit');if(edit){const more=document.createElement('details');more.className='music-row-more';more.innerHTML='<summary aria-label="Mais opções da música">···</summary>';more.append(edit);edit.textContent='Editar';edit.setAttribute('aria-label','Editar '+song.title);row.append(more);}row.querySelector('.s-sub')?.querySelectorAll('.stat[title],.tag').forEach(el=>el.remove());});
 const shown=rows.filter(row=>!row.hidden).length,existingEmpty=page.querySelector('.empty,.mobile-empty');if(!shown){if(existingEmpty)existingEmpty.remove();const empty=document.createElement('div');empty.className='music-empty';empty.innerHTML='<h3>Nenhuma música nesta seleção</h3><p>Tente outro termo ou limpe os filtros.</p><button class="btn ghost full" onclick="experienceClearMusicFilters()">Limpar busca e filtros</button>';page.append(empty);}
};
const experienceSongBase=openSongModal;
openSongModal=function(id){experienceSongBase(id);const sheet=document.getElementById('sheet'),song=byId(id);if(!song)return;sheet.classList.add('music-sheet');const toolbar=sheet.querySelector('.cif-tb'),capo=sheet.querySelector('.capo-row'),cifra=sheet.querySelector('#cifBox');
 if(toolbar&&cifra){const controls=document.createElement('section');controls.className='music-reading-controls';controls.setAttribute('aria-label','Controles da cifra');toolbar.before(controls);controls.append(toolbar);if(capo)controls.append(capo);const keys=toolbar.querySelector('.key-grp');if(keys)keys.insertAdjacentHTML('afterbegin','<span class="music-tone-label">Tom que soa</span>');const minus=keys?.querySelector('.minus'),plus=keys?.querySelector('.plus');minus?.setAttribute('aria-label','Baixar tom');plus?.setAttribute('aria-label','Subir tom');toolbar.querySelector('[onclick="resetKey()"]')?.setAttribute('aria-label','Restaurar tom original');toolbar.querySelector('[onclick="cifFont(-1)"]')?.setAttribute('aria-label','Diminuir fonte da cifra');toolbar.querySelector('[onclick="cifFont(1)"]')?.setAttribute('aria-label','Aumentar fonte da cifra');const stage=toolbar.querySelector('[onclick^="openPerfMode("]');if(stage){stage.textContent='Ler em tela cheia';stage.classList.add('music-stage-entry');}const label=capo?.querySelector('label');if(label){label.textContent='Capotraste';label.setAttribute('for','capoSel');}capo?.querySelector('select')?.setAttribute('aria-label','Casa do capotraste');const hint=document.createElement('p');hint.className='music-reading-hint';hint.textContent='Em tela cheia, escolha 1 ou 2 colunas e ajuste a fonte.';controls.append(hint);
  const extras=document.createElement('details');extras.className='music-song-extras';extras.innerHTML='<summary>Vídeo, links e histórico</summary>';const title=sheet.querySelector('.sh-sub');let node=title?.nextElementSibling;while(node&&node!==controls){const next=node.nextElementSibling;extras.append(node);node=next;}sheet.append(extras);
 }
};
if(appReady)rerender();

/* Profile separates personal preferences, music tools and management. */
const experienceAccountBase=mobileAccount;
mobileAccount=function(){experienceAccountBase();const page=document.getElementById('pg-conta'),account=page.querySelector('.card'),buttons=[...page.querySelectorAll('button')],menu=page.querySelector('.mobile-menu');
 const heading=page.querySelector('h2');if(heading)heading.textContent='Meu perfil';
 if(account){account.classList.add('profile-account');const description=account.querySelector('.hint');if(description)description.textContent='Sua conta e seu vínculo com a equipe.';const button=account.querySelector('button');if(button)button.textContent='Minha conta e função';}
 function section(title,description,actions,managerOnly=false){const selected=buttons.filter(button=>actions.some(action=>(button.getAttribute('onclick')||'').startsWith(action)));if(!selected.length)return;const el=document.createElement('section');el.className='profile-section'+(managerOnly?' profile-management':'');el.setAttribute('aria-label',title);el.innerHTML=`<h2>${esc(title)}</h2><p>${esc(description)}</p><div class="mobile-menu"></div>`;selected.forEach(button=>el.querySelector('.mobile-menu').append(button));page.append(el);}
 section('Preferências pessoais','Ajustes deste aparelho e sua disponibilidade.',['webPushOpen(','toggleDark(','mobileToggleWake(','flowAvailability(']);
 section('Ferramentas para tocar','Apoio para preparar e acompanhar as músicas.',["go('afinador')",'globalMetroToggle(']);
 section('Equipe do ministério','Consulte e organize os integrantes e suas funções.',["go('equipe')"]);
 if(isRegistrationManager())section('Gestão','Ferramentas exclusivas da sua conta de gestor.',['managerOpen(','managerPushOpen(','managerPushDiagnostic(','wednesdayOpen('],true);
 else buttons.filter(button=>['managerOpen(','managerPushOpen(','managerPushDiagnostic(','wednesdayOpen('].some(action=>(button.getAttribute('onclick')||'').startsWith(action))).forEach(button=>button.remove());
 section('Sobre o app','Versão instalada e atualização.',["go('sobre')"]);
 if(menu&&!menu.children.length)menu.remove();
};
if(appReady)rerender();

/* Mobile reading area and unobstructed list actions. */
function experienceListAction(pageId,label,action){const page=document.getElementById(pageId);if(!page||!canEdit()||page.querySelector('.list-create-action'))return;const button=document.createElement('button');button.className='btn ghost list-create-action';button.textContent=label;button.setAttribute('onclick',action);const heading=page.querySelector(pageId==='pg-cultos'?'.agenda-heading':'h2');if(!heading)return;if(pageId==='pg-cultos'){const copy=document.createElement('div');copy.className='agenda-heading-copy';while(heading.firstChild)copy.append(heading.firstChild);heading.append(copy,button);}else heading.after(button);}
const experienceListAgendaBase=renderCultos;
renderCultos=function(...args){experienceListAgendaBase(...args);experienceListAction('pg-cultos','＋ Novo culto','modalNovoCulto()');};
const experienceListMusicBase=renderBiblioteca;
renderBiblioteca=function(...args){experienceListMusicBase(...args);experienceListAction('pg-biblioteca','＋ Nova música','modalNovaMusica()');};
/* Ajuste 13: topo de Músicas mais enxuto ("＋ Nova" ao lado do título; Filtros e IA na mesma linha) */
const experienceLibraryCompactBase=renderBiblioteca;
renderBiblioteca=function(...args){experienceLibraryCompactBase(...args);const page=document.getElementById('pg-biblioteca');if(!page)return;
 const title=page.querySelector(':scope>h2'),add=page.querySelector(':scope>.list-create-action');
 if(title&&add){const head=document.createElement('div');head.className='music-head';title.before(head);head.append(title,add);add.textContent='＋ Nova';add.setAttribute('aria-label','Nova música');}
 const filters=page.querySelector(':scope>.organized-filters'),ia=page.querySelector(':scope>.music-assistant');
 if(filters&&ia){const row=document.createElement('div');row.className='music-tools';filters.before(row);row.append(filters,ia);filters.querySelector('summary').textContent='Filtros';ia.textContent='✦ Buscar com IA';}
};
/* Ajuste 19: cor da barra do celular acompanha o tema (claro ou escuro) */
function syncThemeColor(){const meta=document.querySelector('meta[name="theme-color"]'),bar=document.querySelector('.topbar');if(!meta||!bar)return;const color=getComputedStyle(bar).backgroundColor;if(color&&color!=='rgba(0, 0, 0, 0)')meta.setAttribute('content',color);}
const themeColorDarkBase=setDarkMode;
setDarkMode=function(...args){const result=themeColorDarkBase(...args);requestAnimationFrame(syncThemeColor);return result;};
requestAnimationFrame(syncThemeColor);
/* Ajuste 19: filtros de tom e tag viram botões (teclado, leitor de tela e área de toque maior) */
const experienceLibraryChipsBase=renderBiblioteca;
renderBiblioteca=function(...args){experienceLibraryChipsBase(...args);const page=document.getElementById('pg-biblioteca');if(!page)return;
 page.querySelectorAll('span.key-chip[onclick]').forEach(span=>{const button=document.createElement('button');button.type='button';button.className=span.className;button.setAttribute('onclick',span.getAttribute('onclick'));button.setAttribute('aria-pressed',span.classList.contains('act')?'true':'false');button.textContent=span.textContent.trim();span.replaceWith(button);});
};
function experienceReadingSummary(){const summary=document.querySelector('#sheet .reading-adjustments>summary');if(summary&&_curSong)summary.innerHTML=`<span>Tom que soa <strong>${esc(capoSoundKey(_curSong,curSteps))}</strong> · ${curCapo?'Capo '+esc(curCapo):'Sem capo'}</span><span>Ajustar</span>`;}
const experienceCapoDisplayBase=updateCapoDisplay;
updateCapoDisplay=function(...args){experienceCapoDisplayBase(...args);experienceReadingSummary();};
const experienceResetKeyBase=resetKey;
resetKey=function(...args){experienceResetKeyBase(...args);experienceReadingSummary();};
const experienceReadingSpaceBase=openSongModal;
openSongModal=function(id){experienceReadingSpaceBase(id);const sheet=document.getElementById('sheet'),controls=sheet.querySelector('.music-reading-controls'),toolbar=controls?.querySelector('.cif-tb');if(!controls||!toolbar)return;
 const font=toolbar.querySelector('.font-grp'),stage=toolbar.querySelector('.music-stage-entry'),capo=controls.querySelector('.capo-row');
 const quick=document.createElement('div');quick.className='reading-quick-actions';if(font)quick.append(font);if(stage)quick.append(stage);
 const settings=document.createElement('details');settings.className='reading-adjustments';settings.innerHTML='<summary></summary>';settings.append(toolbar);if(capo)settings.append(capo);
 controls.querySelector('.music-reading-hint')?.remove();controls.append(quick,settings);experienceReadingSummary();
 const close=sheet.querySelector('.sh-x');if(close)close.setAttribute('aria-label','Fechar cifra');
};
if(appReady)rerender();

/* Church entry point; ministry data and permissions remain unchanged. */
let churchArea='church',churchChosen=false;
function churchRender(){const page=document.getElementById('pg-inicio');if(churchArea==='ebd'){ebdRender(page);churchNavigation();return;}if(churchArea==='communication'){communicationRender(page);}else if(churchArea==='pastoral'){pastoralRender(page);}else{page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>Nossa igreja.<br>Juntos para servir.</h1><p>Toque no ministério que deseja abrir.</p></header><div class="church-ministries"><button class="church-ministry" data-min="louvor" onclick="churchOpen('worship')"><span class="church-ministry-icon">${mobileIcon('music')}</span><span><strong>Ministério de Louvor</strong><small>Escalas, repertórios, cifras e modo palco</small></span><span aria-hidden="true">›</span></button><button class="church-ministry" data-min="comunicacao" onclick="churchOpen('communication')"><span class="church-ministry-icon">${mobileIcon('team')}</span><span><strong>Ministério de Comunicação</strong><small>Músicas para projeção, temas e escala da mídia</small></span><span aria-hidden="true">›</span></button><button class="church-ministry" data-min="pastoral" onclick="churchOpen('pastoral')"><span class="church-ministry-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5"/><path d="M12 7v6M9 10h6"/></svg></span><span><strong>Ministério Pastoral</strong><small>Tema, texto bíblico e orientações de cada culto</small></span><span aria-hidden="true">›</span></button>
<button class="church-ministry" data-min="ebd" onclick="ebdOpen()"><span class="church-ministry-icon">${mobileIcon('file')}</span><span><strong>Escola Bíblica (EBD)</strong><small>Lições e preparo de aula · Adultos, Jovens e Adolescentes</small></span><span aria-hidden="true">›</span></button></div>`;}churchNavigation();}
function churchNavigation(){const root=document.getElementById('app'),outside=churchArea!=='worship';root.classList.toggle('church-portal',outside);document.getElementById('bnav').style.display=outside?'none':'flex';const areaSub={church:'Ministérios',sound:'Som',communication:'Comunicação',pastoral:'Pastoral',cells:'Células',ebd:'EBD',admin:'Painel de gestão'};if(outside){document.getElementById('topTitle').textContent='IEB Interlagos';document.getElementById('topSub').textContent=areaSub[churchArea]||'Ministérios';}let back=document.getElementById('churchMinistriesBack');if(!back){back=document.createElement('button');back.id='churchMinistriesBack';back.className='btn ghost church-back';back.innerHTML='<span aria-hidden="true">‹</span><span>Ministérios</span>';back.setAttribute('aria-label','Voltar à lista de ministérios');back.title='Trocar de ministério';back.onclick=()=>churchOpen('church');document.querySelector('.topbar').prepend(back);}const inService=churchArea==='worship'&&route==='service'&&!sharedSetlistId;back.onclick=inService?()=>go('cultos'):()=>churchOpen('church');back.setAttribute('aria-label',inService?'Voltar à agenda':'Voltar à lista de ministérios');back.title=inService?'Agenda':'Trocar de ministério';document.querySelector('.topbar')?.classList.toggle('in-service',inService);back.hidden=(outside&&churchArea==='church') || ebdOnlyAccount || (churchArea==='worship'&&route==='service'&&!inService);const bell=document.querySelector('.topbar .bell-wrap');if(bell)bell.hidden=outside;}
const churchHomeBase=mobileHome;
mobileHome=function(){if(churchArea==='worship')churchHomeBase();else churchRender();};
function churchOpen(area){if(ebdOnlyAccount)area="ebd";churchChosen=true;if(document.getElementById('apres')?.classList.contains('open'))closeApresMode();if(document.getElementById('perf')?.classList.contains('open'))closePerfMode();churchArea=['worship','communication','pastoral','cells','ebd','sound'].includes(area)||(area==='admin'&&isRegistrationManager())?area:'church';go('inicio');}
const churchGoBase=go;
go=function(r,...args){if(ebdOnlyAccount){r="inicio";churchArea="ebd";}if(!churchChosen&&r!=='service'&&!sharedSetlistId)r='inicio';if(r!=='inicio'){churchChosen=true;churchArea='worship';}const result=churchGoBase(r,...args);churchNavigation();return result;};
const churchRerenderBase=rerender;
rerender=function(...args){const result=churchRerenderBase(...args);churchNavigation();return result;};
if(appReady){if(route==='inicio')mobileHome();churchNavigation();}

/* Keep the browser's Back action within the app while there is a parent screen. */
const navigationSession = String(Date.now());
let restoringNavigation = false;
let lessonToRestore = "";
const navigationOverlays = ["overlay", "perf", "apres"];
const visibleNavigationOverlay = () => [...navigationOverlays].reverse().find(id => document.getElementById(id)?.classList.contains("open")) || "";
function appLocation() {
  const group = churchArea === 'ebd' ? ebdGroup : '';
  const reader = group && document.querySelector('#pg-inicio > .ebd-reader');
  return {area:churchArea, route, service:route === 'service' ? openSvcId : null,
    group, lesson:reader ? reader.dataset.date : '', overlay:visibleNavigationOverlay()};
}
function appLocationUrl(screen) {
  const paths = {sound:['som'], church:['ministerios'], communication:['comunicacao'], pastoral:['pastoral'], admin:['gestao'], cells:['celulas'], ebd:['ebd'], worship:['louvor']};
  const parts = [...paths[screen.area]];
  if (screen.area === 'ebd') {
    if (screen.group) parts.push(screen.group);
    if (screen.lesson) parts.push('licao', screen.lesson);
  } else if (screen.area === 'worship') {
    if (screen.route !== 'inicio') parts.push(screen.route === 'service' ? 'culto' : screen.route);
    if (screen.service) parts.push(screen.service);
  }
  const panels = {overlay:'painel', perf:'cifra', apres:'palco'};
  if (screen.overlay) parts.push(panels[screen.overlay]);
  return '#/'+parts.map(encodeURIComponent).join('/');
}
function recordAppLocation() {
  if (restoringNavigation) return;
  const screen = appLocation();
  const previous = history.state?.louvor;
  if (previous?.session === navigationSession && JSON.stringify(previous.screen) === JSON.stringify(screen)) return;
  const next = {...history.state, louvor:{session:navigationSession, screen}};
  if (previous?.session === navigationSession) history.pushState(next, '', appLocationUrl(screen));
  else history.replaceState(next, '', appLocationUrl(screen));
}
const goWithHistoryBase = go;
go = function(...args) {
  const result = goWithHistoryBase(...args);
  recordAppLocation();
  return result;
};
window.addEventListener('popstate', event => {
  const entry = event.state?.louvor;
  if (entry?.session !== navigationSession) return;
  const screen = entry.screen;
  restoringNavigation = true;
  try {
    const current = appLocation();
    if (current.overlay && current.overlay !== screen.overlay) {
      ({overlay:closeModal, perf:closePerfMode, apres:closeApresMode})[current.overlay]();
      if (JSON.stringify(appLocation()) === JSON.stringify(screen)) return;
    }
    if (document.getElementById('apres')?.classList.contains('open')) closeApresMode();
    if (document.getElementById('perf')?.classList.contains('open')) closePerfMode();
    if (document.getElementById('overlay')?.classList.contains('open')) closeModal();
    const reader = document.querySelector('#pg-inicio > .ebd-reader');
    if (reader && screen.area === 'ebd' && screen.group === ebdGroup && !screen.lesson) {
      reader.querySelector('.ebd-reader-back').click();
      return;
    }
    churchChosen = true;
    churchArea = screen.area;
    ebdGroup = screen.group;
    lessonToRestore = screen.lesson || "";
    reader?.remove();
    go(screen.route, screen.service);
  } finally {
    restoringNavigation = false;
  }
});
if (appReady || route === 'inicio') recordAppLocation();

const overlayNavigationObserver = new MutationObserver(() => {
  const previous = history.state?.louvor;
  if (previous?.session !== navigationSession) return;
  const current = appLocation();
  if (current.overlay && current.overlay !== previous.screen.overlay) recordAppLocation();
  else if (!current.overlay && previous.screen.overlay) {
    history.replaceState({...history.state,louvor:{session:navigationSession,screen:current}}, '', appLocationUrl(current));
  }
});
for (const id of navigationOverlays) {
  const element = document.getElementById(id);
  if (element) overlayNavigationObserver.observe(element,{attributes:true,attributeFilter:['class']});
}


/* ═══ Ministérios de Comunicação e Pastoral ═══
   O tema do culto fica no próprio culto (campo "pastoral"). Só os e-mails abaixo podem alterá-lo;
   o servidor (_worker.js, pastorEmails) aplica a mesma lista. Mantenha as duas iguais. */
const PASTORAL_EMAILS=['manager@example.invalid'];
function isPastoral(){const email=String(currentUser?.email||'').toLowerCase();return !!currentUser&&membershipConfirmed(currentUser)&&(PASTORAL_EMAILS.includes(email)||(appPermissions.pastoral||[]).includes(email));}
function churchUpcoming(limit=12){const today=todayISO();return [...state.services].filter(s=>s.date>=today).sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||'').localeCompare(String(b.time||''))).slice(0,limit);}
function churchServiceWhen(s){return fmtDate(s.date).full+(s.time?' · '+s.time.replace(':','h'):'');}
function churchSignedOut(page,title){page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>${esc(title)}</h1></header><section class="card church-empty"><h2>Entre na sua conta</h2><p>Os cultos aparecem aqui depois do login.</p><button class="btn p full" onclick="modalAccount()">Entrar</button></section>`;}
function pastoralInfoHtml(p,withNote=true){if(!p||!(p.theme||p.verse||(withNote&&p.note)))return '';return `<div class="pastoral-info">${p.theme?`<strong>${esc(p.theme)}</strong>`:''}${p.verse?`<span>${esc(p.verse)}</span>`:''}${withNote&&p.note?`<p>${esc(p.note)}</p>`:''}</div>`;}
function communicationText(s){const p=s.pastoral||{},songs=serviceSongs(s);let text=`${s.title||s.type} · ${churchServiceWhen(s)}\n`;if(p.theme)text+=`Tema: ${p.theme}\n`;if(p.verse)text+=`Texto: ${p.verse}\n`;text+='\nMúsicas:\n'+(songs.length?songs.map((x,i)=>`${i+1}. ${x.title}${x.artist?' · '+x.artist:''}`).join('\n'):'Repertório ainda não definido.');return text;}
/* Ajuste 27: a Comunicação confirma que recebeu e viu as músicas (campo communicationSeen do culto).
   "songs" guarda o repertório confirmado: se o louvor mudar as músicas, a confirmação volta a ficar pendente. */
function communicationSongsKey(s){return (s.songIds||[]).join(',');}
function communicationSeenOk(s){const seen=s.communicationSeen;return !!seen&&!!(s.songIds||[]).length&&seen.songs===communicationSongsKey(s);}
function communicationSeenWhen(at){const d=new Date(at);return Number.isNaN(d.getTime())?'':d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(',',' às');}
function communicationSeenHtml(s,i){const seen=s.communicationSeen;
 if(communicationSeenOk(s))return `<p class="comm-seen ok" role="status">✓ Músicas recebidas por ${esc(seen.name||seen.by||'Comunicação')}${communicationSeenWhen(seen.at)?' · '+esc(communicationSeenWhen(seen.at)):''}</p>`;
 if(!isCommunicationMember())return `<p class="hint" role="status">${seen?'O repertório mudou depois da última confirmação · aguardando a Comunicação.':'Aguardando confirmação da Comunicação.'}</p>`;
 return `${seen?'<p class="comm-seen changed" role="status"><strong>Repertório alterado</strong> · Confira a nova lista e confirme o recebimento.</p>':''}<button class="btn p full" type="button" onclick="communicationConfirm(${jsArg(s.id)},this)">${seen?'Confirmar de novo':'Recebi as músicas'}</button>`;}
async function communicationConfirm(id,button){const s=state.services.find(x=>x.id===id);if(!s||!currentUser)return;
 if(button){button.disabled=true;button.textContent='Confirmando…';}
 const name=String(userProfile?.memberName||currentUser.displayName||'').trim().slice(0,120);
 try{await db.collection('services').doc(id).update({communicationSeen:{songs:communicationSongsKey(s),by:String(currentUser.email||'').toLowerCase().slice(0,200),name,at:{__louvorServerTimestamp:true}}});if(typeof mobileNotice==='function')mobileNotice('Confirmado. O louvor já pode ver.');}
 catch(err){console.warn('communication seen',err);alert(err?.message||'Não foi possível confirmar agora.');if(button?.isConnected){button.disabled=false;button.textContent='Recebi as músicas';}}}
function communicationCopy(id){const s=state.services.find(x=>x.id===id);if(s)copyText(communicationText(s),'Texto copiado! Cole no WhatsApp ou na projeção.');}
function communicationShare(id){const s=state.services.find(x=>x.id===id);if(!s)return;const text=communicationText(s);if(navigator.share)navigator.share({title:s.title||s.type,text}).catch(err=>{if(err?.name!=='AbortError')communicationCopy(id);});else communicationCopy(id);}
function communicationRender(page){
 if(!currentUser)return churchSignedOut(page,'Ministério de Comunicação');
 const list=churchUpcoming(),canShare=!!navigator.share;
 page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>Ministério de Comunicação</h1><p>Acompanhe temas, músicas para projeção e a escala da mídia de cada culto.</p></header><details class="ux-howto"><summary>Como usar esta área?</summary><ol><li>Confira abaixo o <strong>tema da Pastoral</strong> e a <strong>ordem das músicas</strong> definidas pelo Louvor.</li><li>Use <strong>${canShare?'Compartilhar ou Copiar texto':'Copiar texto para projeção'}</strong> para mandar tudo formatado ao telão ou WhatsApp.</li><li>Toque em <strong>Recebi as músicas</strong> para avisar o Louvor que a mídia já recebeu o repertório.</li></ol></details>${list.length?list.map((s,i)=>{const songs=serviceSongs(s);return `<section class="card church-service"><div class="church-service-top"><h2>${esc(s.title||s.type)}</h2><p class="church-service-when">${esc(churchServiceWhen(s))}</p></div>${pastoralInfoHtml(s.pastoral,false)}<div class="comm-repertoire-block"><div class="home-section-label">Músicas do culto ${songs.length?'· '+songs.length:''}</div>${songs.length?`<ol class="church-songs">${songs.map(x=>`<li><strong>${esc(x.title)}</strong>${x.artist?`<span>${esc(x.artist)}</span>`:''}</li>`).join('')}</ol>`:'<p class="hint">O Louvor ainda está montando o repertório deste culto.</p>'}${songs.length?communicationSeenHtml(s,i):''}${canShare?`<div class="ux-inline-actions comm-actions"><button class="btn ghost" type="button" onclick="communicationShare(${jsArg(s.id)})">Compartilhar</button><button class="btn ghost" type="button" onclick="communicationCopy(${jsArg(s.id)})">Copiar texto</button></div>`:`<button class="btn ghost full" type="button" onclick="communicationCopy(${jsArg(s.id)})">Copiar texto para projeção</button>`}</div>${communicationScaleHtml(s,i)}</section>`;}).join(''):'<section class="card church-empty"><h2>Nenhum culto agendado</h2></section>'}`;
}
function pastoralRender(page){
 if(!currentUser)return churchSignedOut(page,'Ministério Pastoral');
 const can=isPastoral(),list=churchUpcoming();
 page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>Ministério Pastoral</h1><p>${can?'Defina o tema e o texto bíblico de cada culto. Assim que salvar, o Louvor e a Comunicação já visualizam.':'Confira os temas e textos bíblicos dos próximos cultos.'}</p></header>${can?'<details class="ux-howto"><summary>Onde essas informações aparecem?</summary><ol><li><strong>Tema e texto bíblico</strong> aparecem no culto do Louvor e na tela da Comunicação.</li><li><strong>Observação para o louvor</strong> orienta a escolha das músicas e momentos especiais (ceia, batismo, apelo).</li></ol></details>':''}${list.length?list.map((s,i)=>{const p=s.pastoral||{};return `<section class="card church-service"><h2>${esc(s.title||s.type)}</h2><p class="church-service-when">${esc(churchServiceWhen(s))}</p>${can?`<div class="field"><label for="ptTheme${i}">Tema da mensagem</label><input id="ptTheme${i}" maxlength="150" value="${esc(p.theme||'')}" placeholder="Ex.: Gratidão em tempos difíceis"></div><div class="field"><label for="ptVerse${i}">Texto bíblico</label><input id="ptVerse${i}" maxlength="120" value="${esc(p.verse||'')}" placeholder="Ex.: Salmos 100"></div><div class="field"><label for="ptNote${i}">Observação para o louvor (opcional)</label><textarea id="ptNote${i}" maxlength="500" rows="2" placeholder="Ex.: culto de ceia, momento de apelo no final">${esc(p.note||'')}</textarea></div><button class="btn p full" onclick="pastoralSave(${jsArg(s.id)},${i})">Salvar tema</button><p class="hint" id="ptStatus${i}" role="status"></p>`:(pastoralInfoHtml(p)||'<p class="hint">Tema ainda não definido para este culto.</p>')}</section>`;}).join(''):'<section class="card church-empty"><h2>Nenhum culto agendado</h2></section>'}`;
}
async function pastoralSave(id,i){
 if(!isPastoral())return;
 const value=k=>(document.getElementById(k+i)?.value||'').trim(),status=document.getElementById('ptStatus'+i);
 const pastoral={theme:value('ptTheme'),verse:value('ptVerse'),note:value('ptNote'),by:String(currentUser.email||'').slice(0,200),at:{__louvorServerTimestamp:true}};
 if(status)status.textContent='Salvando…';
 try{await db.collection('services').doc(id).update({pastoral});if(status)status.textContent='Tema salvo. O louvor e a comunicação já podem ver.';}
 catch(err){console.warn('pastoral save',err);if(status)status.textContent=err?.message||'Não foi possível salvar agora.';}
}
/* Ajuste 15: escala da Comunicação (campo "communication" do culto). Só os e-mails abaixo editam;
   o servidor (_worker.js, communicationEmails) aplica a mesma lista. Mantenha as duas iguais. */
const COMMUNICATION_EMAILS=['manager@example.invalid'];
const COMMUNICATION_ROLES=[['projecao','Projeção'],['fotos','Fotos'],['video','Vídeo e transmissão'],['redes','Redes sociais']];
function isCommunicationEditor(){const email=String(currentUser?.email||'').toLowerCase();return !!currentUser&&membershipConfirmed(currentUser)&&(COMMUNICATION_EMAILS.includes(email)||(appPermissions.communication||[]).includes(email));}
function isCommunicationMember(){return isRegistrationManager()||isCommunicationEditor()||accountList(userProfile?.ministries).includes('comunicacao')||userProfile?.ministry==='comunicacao';}
function communicationScaleHtml(s,i){const c=s.communication||{},filled=COMMUNICATION_ROLES.filter(([k])=>c[k]);
 const list=filled.length?`<dl class="comm-scale-list">${filled.map(([k,l])=>`<div><dt>${l}</dt><dd>${esc(c[k])}</dd></div>`).join('')}</dl>`:'<p class="hint">Escala ainda não definida.</p>';
 const form=isCommunicationEditor()?`<details class="comm-scale-edit"><summary>Editar escala</summary>${COMMUNICATION_ROLES.map(([k,l])=>`<div class="field"><label for="cm_${k}_${i}">${l}</label><input id="cm_${k}_${i}" maxlength="80" value="${esc(c[k]||'')}" placeholder="Nome de quem serve"></div>`).join('')}<button class="btn p full" onclick="communicationSaveScale(${jsArg(s.id)},${i})">Salvar escala</button><p class="hint" id="cmStatus${i}" role="status"></p></details>`:'';
 return `<div class="comm-scale"><div class="home-section-label">Escala da comunicação</div>${list}${form}</div>`;}
async function communicationSaveScale(id,i){
 if(!isCommunicationEditor())return;
 const status=document.getElementById('cmStatus'+i),communication={};
 COMMUNICATION_ROLES.forEach(([k])=>{communication[k]=(document.getElementById(`cm_${k}_${i}`)?.value||'').trim();});
 communication.by=String(currentUser.email||'').slice(0,200);communication.at={__louvorServerTimestamp:true};
 if(status)status.textContent='Salvando…';
 try{await db.collection('services').doc(id).update({communication});if(status)status.textContent='Escala salva.';}
 catch(err){console.warn('communication save',err);if(status)status.textContent=err?.message||'Não foi possível salvar agora.';}
}
/* Ajuste 16: aviso para instalar o app (iPhone e Android) e para ativar as notificações */
let installPromptEvent=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPromptEvent=event;if(churchArea==='church'&&route==='inicio')churchRender();});
window.addEventListener('appinstalled',()=>{installPromptEvent=null;installHintHide('install');});
function installIsStandalone(){return window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;}
function installPlatform(){const ua=navigator.userAgent||'';const ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);if(ios){const other=/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|Instagram|FBAN|FBAV|WhatsApp|Line\//.test(ua);return other?'ios-other':'ios-safari';}if(/Android/.test(ua))return 'android';return 'desktop';}
function installHintHidden(kind){try{const at=Number(localStorage.getItem('louvor_hint_'+kind)||0);return at&&Date.now()-at<30*864e5;}catch{return false;}}
function installHintHide(kind){try{localStorage.setItem('louvor_hint_'+kind,String(Date.now()));}catch{}document.querySelector('.install-card[data-kind="'+kind+'"]')?.remove();}
async function installRun(){if(!installPromptEvent)return;installPromptEvent.prompt();const choice=await installPromptEvent.userChoice.catch(()=>null);installPromptEvent=null;if(choice?.outcome==='accepted')installHintHide('install');else churchRender();}
function installCopyLink(){copyText('https://iebi.pages.dev/','Link copiado! Abra o Safari e cole na barra de endereço.');}
const INSTALL_ICON_SHARE='<svg class="install-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const INSTALL_ICON_ADD='<svg class="install-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
const INSTALL_ICON_MENU='<svg class="install-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';
function installCard(kind,title,sub,body){return `<section class="card install-card" data-kind="${kind}"><button class="install-x" type="button" aria-label="Dispensar aviso" onclick="installHintHide('${kind}')">✕</button><div class="install-head"><img src="/icon-louvor-180-v293-1.png" alt="" width="44" height="44"><div><strong>${title}</strong><small>${sub}</small></div></div>${body}</section>`;}
function installHintHtml(){
 const platform=installPlatform();if(platform==='desktop')return '';
 const iphone=platform.startsWith('ios');
 if(installIsStandalone()){
  if(installHintHidden('push')||!currentUser||typeof webPushSupported!=='function'||!webPushSupported())return '';
  const active=typeof webPushPrefs==='function'&&webPushPrefs().active&&Notification.permission==='granted';if(active)return '';
  if(Notification.permission==='denied')return installCard('push','Notificações bloqueadas','Libere para receber os avisos de escala e repertório.',`<ol class="install-steps">${iphone?'<li>Abra os <b>Ajustes</b> do iPhone.</li><li>Toque em <b>Notificações</b> e depois em <b>IEB Interlagos</b>.</li><li>Ligue <b>Permitir Notificações</b> e volte ao app.</li>':'<li>Segure o ícone do app na tela inicial e toque em <b>Informações do app</b> (ⓘ).</li><li>Toque em <b>Notificações</b> e ligue <b>Permitir</b>.</li><li>Volte ao app.</li>'}</ol>`);
  return installCard('push','Ative as notificações','Receba no celular os avisos de escala, repertório e roupa, mesmo com o app fechado.',`<ol class="install-steps"><li>Toque em <b>Ativar notificações</b> aqui embaixo.</li><li>Confira suas preferências e toque em <b>Ativar</b>.</li><li>Quando o ${iphone?'iPhone':'celular'} perguntar, toque em <b>Permitir</b>.</li></ol><button class="btn p full" type="button" onclick="webPushOpen()">Ativar notificações</button>`);
 }
 if(installHintHidden('install'))return '';
 const pushStep='<li>Abra o app pelo novo ícone <b>IEB Interlagos</b> na tela inicial, entre na sua conta e ative as notificações quando o aviso aparecer.</li>';
 if(platform==='ios-other')return installCard('install','Instale o app no seu iPhone','No iPhone, o app só pode ser instalado pelo Safari.','<ol class="install-steps"><li>Toque em <b>Copiar link</b> aqui embaixo.</li><li>Abra o <b>Safari</b>, cole o link na barra de endereço e abra.</li><li>Lá vai aparecer este mesmo aviso com os passos para instalar.</li></ol><button class="btn ghost full" type="button" onclick="installCopyLink()">Copiar link</button>');
 if(platform==='ios-safari')return installCard('install','Instale o app no seu iPhone','Ele fica na tela inicial, abre em tela cheia e recebe notificações.',`<ol class="install-steps"><li>Toque em <b>Compartilhar</b> ${INSTALL_ICON_SHARE} na barra do Safari (se não aparecer, toque em <b>⋯</b> antes).</li><li>Role e toque em <b>Adicionar à Tela de Início</b> ${INSTALL_ICON_ADD}.</li><li>Toque em <b>Adicionar</b>, no canto de cima.</li>${pushStep}</ol>`);
 if(installPromptEvent)return installCard('install','Instale o app no seu celular','Ele fica na tela inicial, abre em tela cheia e recebe notificações.',`<button class="btn p full" type="button" onclick="installRun()">Instalar app</button><ol class="install-steps install-after">${pushStep}</ol>`);
 return installCard('install','Instale o app no seu celular','Ele fica na tela inicial, abre em tela cheia e recebe notificações.',`<ol class="install-steps"><li>Toque no menu ${INSTALL_ICON_MENU} do navegador, no canto de cima.</li><li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li><li>Confirme em <b>Instalar</b>.</li>${pushStep}</ol>`);
}
const installChurchRenderBase=churchRender;
churchRender=function(){installChurchRenderBase();if(churchArea!=='church')return;const html=installHintHtml();if(!html)return;const page=document.getElementById('pg-inicio');const list=page?.querySelector('.church-ministries');if(list)list.insertAdjacentHTML('beforebegin',html);};
/* Ajuste 17: painel de gestão (só o gestor). Permissões extras ficam em settings/permissions;
   o servidor só deixa o gestor alterar e junta essas listas às fixas (PASTORAL_EMAILS, COMMUNICATION_EMAILS). */
var appPermissions={},appPermissionsOwner='';
function isMinistryLeader(){const email=String(currentUser?.email||'').toLowerCase();return isRegistrationManager()||(!!currentUser&&membershipConfirmed(currentUser)&&(appPermissions.ministryLeaders||[]).includes(email));}
async function permissionsEnsure(){const uid=currentUser?.uid||'';if(!uid){appPermissions={};appPermissionsOwner='';return;}if(appPermissionsOwner===uid)return;appPermissionsOwner=uid;try{const doc=await db.collection('settings').doc('permissions').get();if(currentUser?.uid!==uid)return;appPermissions=doc.exists?(doc.data()||{}):{};}catch(err){console.warn('permissions load',err);appPermissionsOwner='';return;}if(['church','pastoral','communication','cells','admin','mpanel'].includes(churchArea))churchRender();else if(appReady)rerender();}
function adminChip(ok,label){return `<span class="admin-chip ${ok?'ok':'miss'}">${ok?'✓':'!'} ${label}</span>`;}
function adminServiceRow(s){const songs=serviceSongs(s).length,p=s.pastoral||{},c=s.communication||{},total=COMMUNICATION_ROLES.length,filled=COMMUNICATION_ROLES.filter(([k])=>c[k]).length,colors=typeof wardrobeColors==='function'?wardrobeColors(s).length:0;
 return `<button class="admin-service" type="button" onclick="adminOpenService(${jsArg(s.id)})"><span class="admin-service-head"><strong>${esc(s.title||s.type)}</strong><small>${esc(adminShortWhen(s))}</small></span><span class="admin-chips">${adminChip(songs>0,songs?songs+' música'+(songs===1?'':'s'):'Repertório')}${adminChip(!!p.theme,'Tema')}${songs?adminChip(communicationSeenOk(s),communicationSeenOk(s)?'Comunicação viu':'Comunicação não viu'):''}${adminChip(filled===total,'Escala comunicação'+(filled&&filled<total?' '+filled+'/'+total:''))}${typeof wardrobeNeeded!=='function'||wardrobeNeeded(s)?adminChip(colors>0,'Roupa'):''}</span></button>`;}
function adminShortWhen(s){const d=fmtDate(s.date);return d.d+' '+d.mon+(s.time?' · '+s.time.replace(':','h'):'');}
function adminOpenService(id){churchOpen('worship');go('service',id);}
function adminPermList(kind,label,fixed){const extra=(appPermissions[kind]||[]).filter(e=>!fixed.includes(e));return `<div class="admin-perm"><h3>${label}</h3><ul>${fixed.map(e=>`<li><span>${esc(e)}</span><small>sempre</small></li>`).join('')}${extra.map(e=>`<li><span>${esc(e)}</span><button type="button" class="admin-remove" aria-label="Remover ${esc(e)}" onclick="adminPermRemove('${kind}',${jsArg(e)})">✕</button></li>`).join('')}</ul><div class="admin-perm-add"><input id="adminAdd_${kind}" type="email" autocomplete="off" placeholder="email da pessoa" aria-label="E-mail para ${label}"><button class="btn ghost sm" type="button" onclick="adminPermAdd('${kind}')">Adicionar</button></div></div>`;}
async function adminPermSave(next){const status=document.getElementById('adminPermStatus');if(status)status.textContent='Salvando…';try{await db.collection('settings').doc('permissions').set({pastoral:next.pastoral||[],communication:next.communication||[],cells:next.cells||[],ministryLeaders:next.ministryLeaders||[],ministryAdmins:next.ministryAdmins||[],by:String(currentUser.email||'').slice(0,200),updatedAt:{__louvorServerTimestamp:true}});appPermissions=next;churchRender();const done=document.getElementById('adminPermStatus');if(done)done.textContent='Permissões salvas.';if(typeof mobileNotice==='function')mobileNotice('Permissões salvas.');}catch(err){console.warn('permissions save',err);const msg=err?.message||'Não foi possível salvar agora.';if(status)status.textContent=msg;alert('Não foi possível salvar: '+msg);}}
function adminPermAdd(kind){const input=document.getElementById('adminAdd_'+kind),email=String(input?.value||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){alert('Digite um e-mail válido.');return;}const list=[...(appPermissions[kind]||[])];if(list.includes(email)){input.value='';return;}list.push(email);adminPermSave({...appPermissions,[kind]:list});}
function adminPermRemove(kind,email){if(!confirm('Remover '+email+'?'))return;adminPermSave({...appPermissions,[kind]:(appPermissions[kind]||[]).filter(e=>e!==email)});}
/* Ajuste 29: pedidos de liderança (quem marcou no cadastro e ainda não foi aprovado). Aprovar grava o e-mail em
   permissions.cells (líder de célula: libera as lições) ou permissions.ministryLeaders (líder de ministério). */
let adminUsers=null,adminUsersLoading=false;
async function adminUsersEnsure(force){if(!isRegistrationManager()||adminUsersLoading||(adminUsers&&!force))return;adminUsersLoading=true;
 try{const snap=await db.collection('users').get();adminUsers=snap.docs.map(d=>({id:d.id,...d.data()}));}catch(err){console.warn('admin users',err);adminUsers=adminUsers||[];}finally{adminUsersLoading=false;}
 if(churchArea==='admin')churchRender();}
function adminMinistryName(k){return (ACCOUNT_MINISTRIES.find(([x])=>x===k)?.[1]||k).replace(/^Ministério (de )?/,'').replace(/ · .*$/,'');}
function adminRequestsHtml(){if(!adminUsers)return '<p class="hint" role="status">Carregando pedidos…</p>';
 const cells=appPermissions.cells||[],leaders=appPermissions.ministryLeaders||[];
 const rows=adminUsers.map(u=>{const email=String(u.email||'').toLowerCase();if(!email)return '';
  const leads=String(u.ministryLeads||'').split(',').filter(Boolean),wantsLead=u.ministryLeader==='sim'&&leads.length>0&&!leaders.includes(email),wantsCell=u.cellLeader==='sim'&&!cells.includes(email)&&email!==MANAGER_EMAIL;
  if(!wantsLead&&!wantsCell)return '';
  return `<div class="admin-request"><div class="admin-request-who"><strong>${esc(u.memberName||u.displayName||email)}</strong><small>${esc(email)}</small></div>${wantsLead?`<div class="admin-request-row"><span>Líder de ${esc(leads.map(adminMinistryName).join(', '))}</span><button class="btn p sm" type="button" onclick="adminApprove('ministryLeaders',${jsArg(email)})">Aprovar</button></div>`:''}${wantsCell?`<div class="admin-request-row"><span>Líder de célula</span><button class="btn p sm" type="button" onclick="adminApprove('cells',${jsArg(email)})">Aprovar</button></div>`:''}</div>`;}).join('');
 return rows||'<p class="hint">Nenhum pedido aguardando.</p>';}
function adminApprove(kind,email){const list=[...(appPermissions[kind]||[])];if(!list.includes(email))list.push(email);adminPermSave({...appPermissions,[kind]:list});}
function adminRender(page){
 adminUsersEnsure();
 const list=churchUpcoming(8);
 page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>Painel de gestão</h1><p>Só você vê esta tela.</p></header>`+
 `<section class="card admin-section"><h2>Próximos cultos</h2><p class="hint">O que já está pronto e o que falta em cada culto. Toque para abrir.</p>${list.length?list.map(adminServiceRow).join(''):'<p class="hint">Nenhum culto agendado.</p>'}</section>`+
 `<section class="card admin-section admin-requests"><h2>Pedidos de liderança</h2><p class="hint">Quem marcou no cadastro que é líder. Aprove depois de conferir; o líder de célula passa a ver as lições.</p>${adminRequestsHtml()}<button class="btn ghost full" type="button" onclick="adminUsersEnsure(true)">Atualizar pedidos</button></section>`+
 `<section class="card admin-section"><h2>Pessoas e acessos</h2><p class="hint">Quem tem conta, último acesso e quem ainda não está vinculado a um nome na escala.</p><button class="btn ghost full" type="button" onclick="managerOpen()">Abrir cadastros</button></section>`+
 `<section class="card admin-section"><h2>Permissões</h2><p class="hint">Quem pode editar o tema dos cultos (Pastoral), a escala da Comunicação e ver as lições das Células. A pessoa precisa entrar no app com esse e-mail.</p>${adminPermList('pastoral','Pastoral',PASTORAL_EMAILS)}${adminPermList('communication','Comunicação',COMMUNICATION_EMAILS)}${adminPermList('cells','Líderes de células',[MANAGER_EMAIL])}${adminPermList('ministryLeaders','Líderes de ministério',[])}<p class="hint" id="adminPermStatus" role="status"></p></section>`+
 `<section class="card admin-section"><h2>Comunicados</h2><p class="hint">Notificações e e-mails para a equipe.</p><button class="btn p full" type="button" onclick="managerPushOpen()">Enviar comunicado</button><button class="btn ghost full" type="button" onclick="managerPushDiagnostic()">Diagnóstico das notificações</button></section>`;}
/* Ajuste 18: em "Minha conta", escolher o ministério; o vínculo com nome e função na escala só aparece para o Louvor */
/* Ajuste 26 + Ajuste 31: vários ministérios (users.ministries, separados por vírgula), incluindo Células e Outro, e de quais é líder.
   Mantenha a lista igual à de validateProfile em _worker.js. */
const ACCOUNT_MINISTRIES=[['juniores','Ministério de Juniores · EBD Juniores'],['jovens','Ministério de Jovens · EBD Jovens'],['adolescentes','Ministério de Adolescentes · EBD Adolescentes'],['pastoral','Ministério Pastoral'],['comunicacao','Ministério de Comunicação'],['louvor','Ministério de Louvor'],['som','Ministério de Som'],['celulas','Células'],['outro','Outro ministério']];
const accountList=v=>String(v||'').split(',').filter(Boolean);
/* Ajuste 22: link do YouTube também no editor de cifra ("Editar cifra"), no bloco "Dados da música" */
const youtubeImportModalBase=modalImportCifra;
modalImportCifra=function(id){youtubeImportModalBase(id);const artist=document.getElementById('impArtist')?.closest('.field');if(!artist||document.getElementById('impYoutube'))return;const song=byId(id);
 artist.insertAdjacentHTML('afterend',`<div class="field"><label for="impYoutube">Link do YouTube</label><input id="impYoutube" type="url" inputmode="url" autocomplete="off" spellcheck="false" value="${esc(song?.youtube||'')}" placeholder="https://youtube.com/watch?v=…"><div class="input-note">Opcional. Aparece como vídeo na tela da música.</div></div>`);};
const youtubeImportSaveBase=saveSong;
saveSong=function(song){const input=document.getElementById('impYoutube');if(document.getElementById('impText')&&input&&song){const url=input.value.trim();if(url&&!ytId(url)){alert('Informe um link válido do YouTube.');return Promise.resolve(false);}song={...song,youtube:url};}return youtubeImportSaveBase(song);};
/* Ajuste 20: "Esqueci minha senha" na tela de entrar (e-mail do Firebase com link para criar senha nova) */
const passwordResetBase=modalAccount;
modalAccount=function(){passwordResetBase();if(currentUser)return;const pass=document.getElementById('accPass')?.closest('.field');if(!pass||document.getElementById('accForgot'))return;
 pass.insertAdjacentHTML('afterend','<button id="accForgot" class="account-forgot" type="button" onclick="accountPasswordReset()">Esqueci minha senha</button>');};
async function accountPasswordReset(){
 const email=(document.getElementById('accEmail')?.value||'').trim();
 if(!email){alert('Digite seu e-mail no campo acima e toque de novo em “Esqueci minha senha”.');document.getElementById('accEmail')?.focus();return;}
 const button=document.getElementById('accForgot');if(button){button.disabled=true;button.textContent='Enviando…';}
 try{auth.languageCode='pt-BR';await auth.sendPasswordResetEmail(email);alert('Se existir uma conta com esse e-mail, enviamos um link para criar uma senha nova. Confira a caixa de entrada e o spam.');}
 catch(err){console.warn('password reset',err);const code=err?.code||'';alert(code.includes('invalid-email')?'E-mail inválido. Confira e tente de novo.':code.includes('user-not-found')?'Se existir uma conta com esse e-mail, enviamos um link para criar uma senha nova. Confira a caixa de entrada e o spam.':code.includes('too-many-requests')?'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.':await authErrorExplain(err));}
 finally{if(button){button.disabled=false;button.textContent='Esqueci minha senha';}}
}
const accountMinistryBase=modalAccount;
modalAccount=function(){accountMinistryBase();if(!currentUser)return;const field=document.getElementById('accMember')?.closest('.field');if(!field||document.getElementById('accMinistry'))return;
 const keys=ACCOUNT_MINISTRIES.map(([k])=>k);let current=accountList(userProfile?.ministries).filter(k=>keys.includes(k));
 if(!current.length&&keys.includes(userProfile?.ministry))current=[userProfile.ministry];
 if(!current.length&&(userProfile?.memberKey||profileMemberKey()))current=['louvor'];
 const leads=accountList(userProfile?.ministryLeads);
 field.insertAdjacentHTML('beforebegin',`<fieldset class="field account-roles" id="accMinistry"><legend>Seus ministérios</legend><div class="input-note">Marque todos de que você participa.</div>${ACCOUNT_MINISTRIES.map(([k,l])=>`<label class="account-check"><input type="checkbox" name="accMin" value="${k}"${current.includes(k)?' checked':''} onchange="accountMinistryToggle()"> ${esc(l)}</label>`).join('')}</fieldset><fieldset class="field account-roles"><legend>Liderança</legend><label class="account-check"><input type="checkbox" id="accMinLeader"${userProfile?.ministryLeader==='sim'?' checked':''} onchange="accountMinistryToggle()"> Sou líder de ministério</label><div id="accLeads" class="account-leads" data-leads="${esc(leads.join(','))}"></div><label class="account-check"><input type="checkbox" id="accCellLeader"${userProfile?.cellLeader==='sim'?' checked':''} onchange="accountMinistryToggle()"> Sou líder de célula</label><div class="input-note">A liderança confere e aprova. Depois da aprovação, o líder de célula recebe as lições na área Células.</div></fieldset>`);
 const save=[...document.querySelectorAll('#sheet button')].find(b=>/Salvar vínculo/.test(b.textContent));if(save){save.dataset.accountSave='1';save.setAttribute('onclick','accountMinistrySave()');}
 accountMinistryToggle();};
function accountSelectedMinistries(){return [...document.querySelectorAll('#sheet input[name=accMin]:checked')].map(i=>i.value);}
function accountMinistryToggle(){const chosen=accountSelectedMinistries(),cellChecked=!!document.getElementById('accCellLeader')?.checked;const field=document.getElementById('accMember')?.closest('.field');if(field)field.hidden=!chosen.includes('louvor');
 const box=document.getElementById('accLeads'),leader=document.getElementById('accMinLeader')?.checked,leadOptions=ACCOUNT_MINISTRIES.filter(([k])=>chosen.includes(k)&&k!=='celulas');
 if(box){const marked=new Set([...box.querySelectorAll('input:checked')].map(i=>i.value));if(!box.dataset.ready){accountList(box.dataset.leads).forEach(k=>marked.add(k));box.dataset.ready='1';}
  box.hidden=!leader;box.innerHTML=leader?(leadOptions.length?`<p class="input-note">De quais você é líder?</p>${leadOptions.map(([k,l])=>`<label class="account-check"><input type="checkbox" name="accLead" value="${k}"${marked.has(k)?' checked':''}> ${esc(l)}</label>`).join('')}`:chosen.includes('celulas')?'<p class="input-note">Para liderança de célula, marque “Sou líder de célula” abaixo.</p>':'<p class="input-note">Marque primeiro os seus ministérios, acima.</p>'):'';}
 const save=document.querySelector('#sheet [data-account-save]');if(save){save.hidden=!chosen.length&&!cellChecked;save.textContent=chosen.includes('louvor')?'💾 Salvar cadastro e vínculo':'💾 Salvar cadastro';}}
async function accountMinistrySave(){let chosen=accountSelectedMinistries();
 const ministryLeader=document.getElementById('accMinLeader')?.checked?'sim':'nao',cellLeader=document.getElementById('accCellLeader')?.checked?'sim':'nao';
 if(!chosen.length&&cellLeader==='sim')chosen=['celulas'];
 if(!chosen.length)return alert('Marque pelo menos um ministério (ou Sou líder de célula).');
 const leadList=ministryLeader==='sim'?[...document.querySelectorAll('#sheet input[name=accLead]:checked')].map(i=>i.value).filter(k=>chosen.includes(k)&&k!=='celulas'):[];
 if(ministryLeader==='sim'&&!leadList.length)return alert('Marque de quais ministérios você é líder.');
 const save=document.querySelector('#sheet [data-account-save]');if(save){save.disabled=true;save.textContent='Salvando…';}
 try{
  if(chosen.includes('louvor')){const key=document.getElementById('accMember')?.value||'';if(!key){if(save)save.disabled=false;accountMinistryToggle();return alert('Escolha seu nome e função na escala do Louvor.');}if(key!==userProfile?.memberKey)await linkCurrentUserToMember(key);}
  const data={email:currentUser.email||'',ministry:chosen[0],ministries:chosen.join(','),ministryLeads:leadList.join(','),ministryLeader,cellLeader,updatedAt:{__louvorServerTimestamp:true}};
  await db.collection('users').doc(currentUser.uid).set(data,{merge:true});
  delete data.updatedAt;userProfile={...(userProfile||{}),...data};
  closeModal();if(typeof churchRender==='function'&&churchArea!=='worship')churchRender();
  if(typeof mobileNotice==='function')mobileNotice('Cadastro salvo.');
 }catch(err){console.error('account ministry save',err);if(save){save.disabled=false;accountMinistryToggle();}alert(err?.message||'Não foi possível salvar agora.');}
}
const ADMIN_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>';
const adminChurchRenderBase=churchRender;
churchRender=function(){
 if(churchArea==='admin'&&!isRegistrationManager())churchArea='church';
 adminChurchRenderBase();permissionsEnsure();
 const page=document.getElementById('pg-inicio');if(!page)return;
 if(churchArea==='admin'){adminRender(page);return;}
 if(churchArea==='church'&&isRegistrationManager()){const list=page.querySelector('.church-ministries');if(list&&!list.querySelector('.church-admin'))list.insertAdjacentHTML('afterbegin',`<button class="church-ministry church-admin" onclick="churchOpen('admin')"><span class="church-ministry-icon">${ADMIN_ICON}</span><span><strong>Painel de gestão</strong><small>Cultos, pessoas, permissões e comunicados</small></span><span aria-hidden="true">›</span></button>`);}
};
const pastoralServiceBase=renderService;
renderService=function(){
 pastoralServiceBase();
 const s=state.services.find(x=>x.id===openSvcId),page=document.getElementById('pg-service');
 if(!s||!page)return;
 page.querySelector('.pastoral-card')?.remove();
 const info=pastoralInfoHtml(s.pastoral);if(!info)return;
 const html=`<section class="card pastoral-card"><div class="home-section-label">Tema do culto · Pastoral</div>${info}</section>`;
 const anchor=page.querySelector('.service-heading');
 if(anchor)anchor.insertAdjacentHTML('afterend',html);else page.insertAdjacentHTML('afterbegin',html);
};
/* Ajuste 25: quem já tem conta e ainda não respondeu ministério e liderança vê "Minha conta" aberta ao entrar.
   Uma vez por sessão do navegador, até salvar (users.ministry, ministryLeader e cellLeader preenchidos). */
const profileCompleteBase=loadUserProfile;
loadUserProfile=async function(...args){const result=await profileCompleteBase(...args);setTimeout(profileCompletePrompt,800);return result;};
function profileNeedsCompletion(){if(profileConnectionFailed)return false;const p=userProfile;return !!currentUser&&!!p&&!!p.createdAt&&!ebdOnlyAccount&&(!p.ministries||!p.ministryLeader||!p.cellLeader);}
function profileCompletePrompt(){
 if(!profileNeedsCompletion()||sharedSetlistId||document.querySelector('#overlay.open,#perf.open,#apres.open'))return;
 const key='louvor_profile_prompt_'+currentUser.uid;try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');}catch{}
 modalAccount();
 const anchor=document.getElementById('accMinistry')?.closest('.field');
 if(anchor&&!document.getElementById('profileComplete'))anchor.insertAdjacentHTML('beforebegin','<div id="profileComplete" class="profile-complete" role="status"><strong>Complete seu cadastro</strong><span>Marque seus ministérios, diga se é líder e toque em Salvar. Leva menos de um minuto.</span></div>');
 anchor?.scrollIntoView({block:'center'});}
if(userProfile)setTimeout(profileCompletePrompt,1500);
/* Ajuste 23: Células. Todas as terças a partir de 17/11/2026, com PDFs de lição em cada data.
   Servidor (_worker.js, handleCells): /api/celulas lista, envia e apaga (só o gestor envia e apaga);
   /api/celulas/arquivo/<id> abre o PDF. */
const CELLS_START='2026-11-17',CELLS_MAX=20*1024*1024;
let cellsData=null,cellsOwner='',cellsLoading=false,cellsError='',cellsBusy={},cellsPastOpen=false;
const CELLS_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-5.5h5V21"/></svg>';
function cellsAddDays(iso,n){const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function cellsDates(){const today=todayISO(),last=(cellsData?.files||[]).reduce((m,f)=>f.date>m?f.date:m,'');let end=cellsAddDays(today>CELLS_START?today:CELLS_START,7*12);if(last>end)end=last;const out=[];for(let d=CELLS_START;d<=end;d=cellsAddDays(d,7))out.push(d);return out;}
function cellsSize(n){return n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1).replace('.',',')+' MB';}
async function cellsApi(method,query='',body){const token=await currentUser.getIdToken();let r;try{r=await fetch('/api/celulas'+query,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/pdf'}:{})},body});}catch{throw Error('Sem conexão com o servidor. Tente de novo.');}let result;try{result=await r.json();}catch{throw Error('Resposta inválida do servidor.');}if(!r.ok)throw Error(result.error||'Não foi possível acessar as lições.');return result;}
async function cellsLoad(force){const uid=currentUser?.uid||'';if(!uid||cellsLoading||(!force&&cellsOwner===uid&&cellsData))return;cellsLoading=true;cellsError='';
 try{const data=await cellsApi('GET');if(currentUser?.uid!==uid)return;cellsData=data;cellsOwner=uid;cellsOffline=false;cellsStore('list:'+uid,data);cellsPrefetch();}
 catch(err){const saved=cellsStored('list:'+uid);if(saved&&currentUser?.uid===uid&&!/líderes|Entre/.test(err?.message||'')){cellsData=saved;cellsOwner=uid;cellsOffline=true;}else cellsError=err?.message||'Não foi possível carregar as lições.';}
 finally{cellsLoading=false;}
 if(churchArea==='cells')churchRender();}
/* Ajuste 29: leitura sem internet. A lista e o texto das lições já abertas ficam guardados neste aparelho
   (até 12 lições); as lições da semana são preparadas sozinhas quando há internet. */
let cellsOffline=false;
function cellsStore(key,value){try{localStorage.setItem('louvor_cells_'+key,JSON.stringify(value));}catch{}}
function cellsStored(key){try{return JSON.parse(localStorage.getItem('louvor_cells_'+key)||'null');}catch{return null;}}
function cellsSaveText(id,html){cellsTexts[id]=html;const index=(cellsStored('index')||[]).filter(x=>x!==id);index.push(id);while(index.length>12){const old=index.shift();try{localStorage.removeItem('louvor_cells_text:'+old);}catch{}}cellsStore('text:'+id,html);cellsStore('index',index);}
function cellsSavedText(id){return cellsTexts[id]||(cellsTexts[id]=cellsStored('text:'+id))||'';}
async function cellsPrefetch(){if(cellsPrefetch.running||!navigator.onLine||navigator.connection?.saveData)return;cellsPrefetch.running=true;
 try{const today=todayISO(),until=cellsAddDays(today,6);for(const f of (cellsData?.files||[]).filter(f=>f.date>=today&&f.date<=until))if(!cellsSavedText(f.id))await cellsPrepare(f.id).catch(()=>{});}
 finally{cellsPrefetch.running=false;}}
/* Ajuste 28: cada PDF vira um botão que abre a lição como leitura dentro do app.
   O texto sai do próprio PDF no aparelho (pdf.js em vendor/pdfjs-3.11.174, carregado só ao abrir uma lição). */
let cellsReading='',cellsTexts={};
function cellsTitle(name){return String(name||'').replace(/\.pdf$/i,'').replace(/\s*[-–]\s*De \d{1,2} a \d{1,2} de .*$/i,'').trim()||'Lição';}
function cellsPdfLib(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);return cellsPdfLib.loading||(cellsPdfLib.loading=new Promise((ok,fail)=>{const s=document.createElement('script');s.src='/vendor/pdfjs-3.11.174/pdf.min.js';s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='/vendor/pdfjs-3.11.174/pdf.worker.min.js';ok(window.pdfjsLib);};s.onerror=()=>{cellsPdfLib.loading=null;fail(Error('Não foi possível carregar o leitor. Confira a internet.'));};document.head.appendChild(s);}));}
function cellsLessonLines(pages){const lines=[];for(const items of pages){let cur='';for(const it of items){cur+=it.str||'';if(it.hasEOL){lines.push(cur);cur='';}}if(cur)lines.push(cur);lines.push('');}return lines.map(l=>l.replace(/[-]/g,'').replace(/\s+/g,' ').trim());}
function cellsLessonHtml(lines){
 const lens=lines.filter(Boolean).map(l=>l.length).sort((a,b)=>a-b),full=lens[Math.floor(lens.length*.9)]||80;
 const upper=t=>/[A-ZÀ-Ý]/.test(t)&&t===t.toLocaleUpperCase('pt-BR');
 const section=t=>/^(?:(?:\d{1,2}|[ivx]+)[.)\s–—-]+)?(?:louvor(?:\s+e\s+adora[cç][aã]o)?|quebra[\s‐‑–—-]*gelo|pergunte)\s*(?:\([^)]{0,40}\))?$/i.test(t.trim());
 const labelOf=l=>{const m=l.match(/^([^:]{2,70}):\s*(.*)$/);return m&&(upper(m[1])||section(m[1]))&&!/^https?$/i.test(m[1])?m:null;};
 const blocks=[];let cur=null;const flush=()=>{if(cur)blocks.push(cur);cur=null;};
 for(const line of lines){
  if(!line){if(cur&&(cur.label||cur.text.length<full*.72))flush();continue;}
  const label=labelOf(line),heading=!label&&line.length<=110&&(section(line)||upper(line)&&/[A-ZÀ-Ý]{3}/.test(line));
  if(heading){flush();blocks.push({type:'h',text:line});continue;}
  if(label||!cur){flush();cur={type:'p',label:label?label[1].trim():'',text:label?label[2]:line};}
  else cur.text=/[A-Za-zÀ-ÿ]-$/.test(cur.text)&&/^[a-zà-ÿ]/.test(line)?cur.text.slice(0,-1)+line:(cur.text+' '+line);
  if((line.length<full*.72&&/[.!?:)”"]$/.test(line))||line.length<full*.45)flush();
 }
 flush();
 const link=t=>esc(t).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
 return blocks.map(b=>b.type==='h'||(b.label&&!b.text.trim())?`<h3>${esc(b.type==='h'?b.text:b.label)}</h3>`:`<p${/^PERGUNTE/.test(b.label)?' class="cell-ask"':''}>${b.label?`<strong>${esc(b.label)}:</strong> `:''}${link(b.text)}</p>`).join('');}
async function cellsRead(id){const f=(cellsData?.files||[]).find(x=>x.id===id);if(!f)return;
 cellsReading=id;try{history.pushState({...history.state,cellsReader:id},'',location.hash);}catch{}window.scrollTo(0,0);
 delete cellsReadErrors[id];
 if(cellsSavedText(id)&&!navigator.onLine){
  const owner=currentUser?.uid;churchRender();
  try{const html=await cellsPrepare(id);if(currentUser?.uid===owner&&cellsReading===id&&churchArea==='cells'&&cellsAllowed()){const reader=document.querySelector('.cell-reader');if(reader?.dataset.id===id){const article=reader.querySelector('.cell-reader-text');if(article)article.innerHTML=html;}}}catch{/* Keep the readable saved copy on cache errors. */}
  return;
 }
 churchRender();
 try{await cellsPrepare(id);}
 catch(err){console.warn('cells read',err);cellsReadErrors[id]=`<p class="hint">${navigator.onLine?'Não foi possível preparar a leitura agora. '+esc(err?.message||''):'Sem internet. Esta lição ainda não foi aberta neste aparelho; abra com internet uma vez para ela ficar disponível offline.'}</p>`;}
 if(cellsReading===id&&churchArea==='cells')churchRender();}
async function cellsPrepare(id){const owner=currentUser?.uid;if(!owner||!cellsAllowed())throw Error('Entre com acesso aprovado às Células.');const token=await currentUser.getIdToken(),lib=await cellsPdfLib(),pdf=await lib.getDocument({url:'/api/celulas/arquivo/'+encodeURIComponent(id),httpHeaders:{Authorization:'Bearer '+token},verbosity:0,isEvalSupported:false}).promise,pages=[];
 try{if(pdf.numPages>80)throw Error('Este PDF tem mais de 80 páginas. Use uma lição menor para a leitura.');
 for(let p=1;p<=pdf.numPages;p++)pages.push((await (await pdf.getPage(p)).getTextContent()).items);
 const html=cellsLessonHtml(cellsLessonLines(pages))||'<p class="hint">Este PDF não tem texto para leitura (pode ser só imagem). Use o botão abaixo para abrir o original.</p>';
 if(currentUser?.uid!==owner||!cellsAllowed())throw Error('A conta ou o acesso foi alterado.');cellsSaveText(id,html);return html;}finally{await pdf.destroy();}}
function cellsCloseReader(){if(history.state?.cellsReader){history.back();return;}cellsReading='';churchRender();}
window.addEventListener('popstate',()=>{if(cellsReading&&!history.state?.cellsReader){cellsReading='';if(churchArea==='cells')churchRender();}});
const cellsReadErrors={};
function cellsReaderHtml(f){const ready=cellsSavedText(f.id)||cellsReadErrors[f.id],font=uxLessonFont();
 return `<div class="cell-reader" data-id="${esc(f.id)}" data-ready="${ready?'1':''}"><div class="ux-reader-bar"><button class="btn ghost church-back" type="button" onclick="cellsCloseReader()">‹ Lições</button><div class="ux-font-bar" role="group" aria-label="Tamanho da letra"><button type="button" onclick="uxAdjustLessonFont(-1)" aria-label="Diminuir letra">A−</button><span id="uxLessonFontLbl">${font}</span><button type="button" onclick="uxAdjustLessonFont(1)" aria-label="Aumentar letra">A+</button></div></div><header class="church-heading"><p>${esc(fmtDate(f.date).full)}</p><h1>${esc(cellsTitle(f.name))}</h1></header><article class="card cell-reader-text" style="--lesson-font:${font}px">${ready||'<p class="hint" role="status">Preparando a leitura…</p>'}</article><button class="btn p full" type="button" onclick="aiOpen(&quot;Resuma a lição de Células aberta e sugira perguntas para a reunião&quot;)">✦ Perguntar à IA sobre esta lição</button><button class="btn ghost full" type="button" onclick="cellsDownloadOriginal(${jsArg(f.id)},this)">Baixar PDF original (com imagens)</button></div>`;}
function cellsFileHtml(f,edit){return `<li class="cell-file"><button type="button" class="cell-open" onclick="cellsRead(${jsArg(f.id)})"><span class="cell-file-icon">${mobileIcon('file')}</span><span class="cell-file-text"><strong>${esc(cellsTitle(f.name))}</strong><small>${cellsSavedText(f.id)?'Toque para ler · disponível sem internet':'Toque para ler'}</small></span><span class="cell-open-arrow" aria-hidden="true">›</span></button>${edit?`<button type="button" class="cell-file-remove" aria-label="Apagar ${esc(f.name)}" onclick="cellsRemove(${jsArg(f.id)},${jsArg(f.name)})">${mobileIcon('trash')}</button>`:''}</li>`;}
function cellsDayHtml(date,today,edit){const files=(cellsData?.files||[]).filter(f=>f.date===date),busy=cellsBusy[date];
 return `<section class="card cell-day${date===today?' is-today':''}"><div class="cell-day-head"><h2>${esc(fmtDate(date).full)}</h2>${date===today?'<span class="cell-today">Hoje</span>':''}</div>${files.length?`<ul class="cell-files">${files.map(f=>cellsFileHtml(f,edit)).join('')}</ul>`:'<p class="hint">Nenhuma lição enviada.</p>'}${edit?`<label class="btn ghost full cell-upload${busy?' is-busy':''}">${busy?esc(busy):files.length?'Enviar mais PDFs':'Enviar PDFs'}<input type="file" accept="application/pdf,.pdf" multiple${busy?' disabled':''} onchange="cellsUpload(${jsArg(date)},this)"></label>`:''}</section>`;}
/* Ajuste 29 + Ajuste 32: "Sou líder de célula" é um pedido; quem ainda não pediu tem botão direto para solicitar em 1 passo. */
function cellsAllowed(){const email=String(currentUser?.email||'').toLowerCase();return isRegistrationManager()||(!!currentUser&&membershipConfirmed(currentUser)&&(appPermissions.cells||[]).includes(email));}
function cellsRequested(){return !!currentUser&&userProfile?.cellLeader==='sim'&&!cellsAllowed();}
function cellsRequestAccess(){modalAccount();const box=document.getElementById('accCellLeader');if(box){box.checked=true;accountMinistryToggle();box.scrollIntoView?.({block:'center',behavior:'smooth'});}}
function cellsRender(page){
 if(!currentUser)return churchSignedOut(page,'Células');
 if(!cellsAllowed()){
  const email=String(currentUser.email||'').toLowerCase(),approvedUnverified=!membershipConfirmed(currentUser)&&(appPermissions.cells||[]).includes(email);
  if(approvedUnverified){
   page.innerHTML=`<header class="church-heading"><p>IEB Interlagos</p><h1>Células</h1></header><section class="card church-empty"><div class="ux-step-badge">Falta 1 passo</div><h2>Confirme seu e-mail para liberar</h2><p>Seu acesso de líder de célula já foi aprovado pela gestão! Confirme seu e-mail abaixo para abrir as lições.</p>${uxVerifyCardHtml('Enviamos um link para '+(currentUser.email||'seu e-mail')+'. Se não encontrou, toque em Enviar link.')}</section>`;
   return;
  }
  page.innerHTML=cellsRequested()?`<header class="church-heading"><p>IEB Interlagos</p><h1>Células</h1></header><section class="card church-empty"><div class="ux-step-badge">Aguardando aprovação</div><h2>Seu pedido já foi enviado</h2><p>Você marcou que é líder de célula. Assim que a liderança aprovar no painel, as lições de cada terça-feira aparecerão aqui automaticamente.</p>${!membershipConfirmed(currentUser)?uxVerifyCardHtml('Aproveite para deixar seu e-mail confirmado agora — assim as lições abrem na hora em que for aprovado.'):''}</section>`:'<header class="church-heading"><p>IEB Interlagos</p><h1>Células</h1></header><section class="card church-empty"><h2>Área dos líderes de células</h2><p>Aqui ficam as lições de cada terça-feira para ler no celular (mesmo sem internet). Solicite seu acesso abaixo para a liderança aprovar.</p><button class="btn p full" type="button" style="margin-top:14px" onclick="cellsRequestAccess()">Solicitar acesso de líder de célula</button></section>';
  return;
 }
 if(!cellsError&&(cellsOwner!==currentUser.uid||!cellsData))cellsLoad();
 const head='<header class="church-heading"><p>IEB Interlagos</p><h1>Células</h1><p>Lições de cada terça-feira. Toque na lição para ler com letra ajustável, mesmo sem internet.</p></header>';
 if(cellsError){page.innerHTML=head+`<section class="card church-empty"><h2>Não foi possível carregar</h2><p>${esc(cellsError)}</p><button class="btn p full" onclick="cellsError='';cellsLoad(true)">Tentar novamente</button></section>`;return;}
 if(!cellsData||cellsOwner!==currentUser.uid){page.innerHTML=head+'<p class="hint" role="status">Carregando lições…</p>';return;}
 const reading=cellsReading&&(cellsData.files||[]).find(f=>f.id===cellsReading);
 if(reading){const open=page.querySelector(':scope > .cell-reader');if(open&&open.dataset.id===reading.id&&open.dataset.ready===(cellsSavedText(reading.id)||cellsReadErrors[reading.id]?'1':''))return;page.innerHTML=cellsReaderHtml(reading);return;}
 cellsReading='';
 const today=todayISO(),edit=!!cellsData.canEdit,dates=cellsDates(),next=dates.filter(d=>d>=today),past=dates.filter(d=>d<today).reverse();
 page.innerHTML=head+(cellsOffline?'<p class="hint cell-offline" role="status">Sem internet: mostrando as lições guardadas neste aparelho.</p>':'')+(edit?'<p class="hint cell-note">Só você envia e apaga. PDFs de até 20 MB. Leem as lições os líderes de célula aprovados no Painel de gestão, que recebem um aviso no celular quando você envia.</p>':'')+next.map(d=>cellsDayHtml(d,today,edit)).join('')+(past.length?`<details class="cell-past"${cellsPastOpen?' open':''} ontoggle="cellsPastOpen=this.open"><summary>Terças anteriores (${past.length})</summary>${past.map(d=>cellsDayHtml(d,today,edit)).join('')}</details>`:'');}
/* Vários PDFs por terça: dá para escolher vários de uma vez; são enviados um por um. */
async function cellsUpload(date,input){const files=[...(input.files||[])];input.value='';if(!files.length)return;
 const bad=files.filter(f=>(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')||f.size>CELLS_MAX);
 if(bad.length)return alert('Estes arquivos não foram enviados (só PDF de até 20 MB):\n'+bad.map(f=>'• '+f.name).join('\n'));
 const failed=[];
 for(let i=0;i<files.length;i++){const file=files[i];cellsBusy[date]=files.length>1?`Enviando ${i+1} de ${files.length}…`:'Enviando '+file.name+'…';churchRender();
  try{await cellsApi('POST',`?date=${encodeURIComponent(date)}&name=${encodeURIComponent(file.name)}`,file);}catch(err){failed.push(file.name+': '+(err?.message||'erro'));}}
 delete cellsBusy[date];await cellsLoad(true);churchRender();
 if(failed.length)alert('Não foi possível enviar:\n'+failed.join('\n'));
 if(failed.length<files.length)cellsNotify(date);}
/* Ajuste 29: depois do envio, avisa no celular os líderes de célula aprovados (de 5 em 5 aparelhos). */
async function cellsNotify(date){try{let offset=0,sent=0;do{const r=await webPushApi('cells',{date,offset});sent+=r.sent||0;offset=r.next;}while(offset!==null&&offset<=5000);if(sent&&typeof mobileNotice==='function')mobileNotice('Aviso enviado para '+sent+' aparelho(s) de líderes.');}catch(err){console.warn('cells push',err);}}
async function cellsRemove(id,name){if(!confirm('Apagar a lição "'+name+'"? Não dá para desfazer.'))return;
 try{await cellsApi('DELETE','?id='+encodeURIComponent(id));await cellsLoad(true);}catch(err){alert(err?.message||'Não foi possível apagar agora.');}}
const cellsChurchRenderBase=churchRender;
churchRender=function(){
 if(churchArea==='cells'){const page=document.getElementById('pg-inicio');if(page)cellsRender(page);churchNavigation();return;}
 cellsReading='';
 cellsChurchRenderBase();
 if(churchArea!=='church')return;
 const list=document.querySelector('#pg-inicio .church-ministries');if(!list||list.querySelector('.church-cells'))return;
 const sub=cellsAllowed()?'Lições de terça-feira · Liberado':cellsRequested()?'Lições de terça-feira · Aguardando aprovação':'Lições de terça-feira · Líderes de célula';
 const html=`<button class="church-ministry church-cells" data-min="celulas" onclick="churchOpen('cells')"><span class="church-ministry-icon">${CELLS_ICON}</span><span><strong>Células</strong><small>${sub}</small></span><span aria-hidden="true">›</span></button>`;
 const ebd=list.querySelector('[onclick^="ebdOpen"]');if(ebd)ebd.insertAdjacentHTML('beforebegin',html);else list.insertAdjacentHTML('beforeend',html);};

/* Ajuste 31 + segurança 22/12/2026: editar músicas/cultos/grupos só gestor ou
   líder aprovado (inclui gestor do Louvor); membro vinculado confirma presença e
   disponibilidade próprias. O servidor aplica a mesma regra. */
function isWorshipLeader(){return isMinistryLeader()||(typeof ministryAdminOf==='function'&&ministryAdminOf('louvor'));}
canEdit=function(){return !!currentUser&&!sharedSetlistId&&isWorshipLeader();};
requireEdit=function(){if(canEdit())return true;alert(sharedSetlistId?'Este link está em modo de visualização. Abra o aplicativo sem o link compartilhado para editar.':!currentUser?'Entre na sua conta para editar.':'Somente o gestor ou líderes de ministério aprovados podem editar músicas e cultos.');return false;};
const leaderDelSvcBase=delSvc;
delSvc=async function(sid){if(!isWorshipLeader())return mobileNotice('Somente o gestor ou líderes de ministério aprovados podem remover cultos.');return leaderDelSvcBase(sid);};
const leaderGroupFormBase=mobileGroupForm;
mobileGroupForm=function(id){if(!isWorshipLeader())return mobileNotice('Somente o gestor ou líderes de ministério aprovados podem editar os grupos.');return leaderGroupFormBase(id);};
const leaderServiceRenderBase=renderService;
renderService=function(){leaderServiceRenderBase();if(isWorshipLeader())return;const page=document.getElementById('pg-service');page?.querySelectorAll('[onclick^="delSvc("]').forEach(btn=>btn.remove());const more=page?.querySelector('.organized-more');if(more&&!more.querySelector('button'))more.remove();};
const leaderTeamRenderBase=mobileTeam;
mobileTeam=function(){leaderTeamRenderBase();if(isWorshipLeader())return;document.getElementById('pg-equipe')?.querySelectorAll('[onclick^="mobileGroupForm("]').forEach(btn=>btn.remove());};
let areaPushOpened=false;
function openInitialPushArea(){
 if(!appReady||areaPushOpened||!currentUser||sharedSetlistId||ebdOnlyAccount)return;
 const area=new URLSearchParams(location.search).get('area');
 if(area==='comunicacao'||area==='celulas'){areaPushOpened=true;churchOpen(area==='comunicacao'?'communication':'cells');}
}
const areaReadyBase=checkReady;
checkReady=function(){areaReadyBase();openInitialPushArea();};
const permissionsProfileBase=loadUserProfile;
loadUserProfile=async function(...args){const res=await permissionsProfileBase(...args);await permissionsEnsure();openInitialPushArea();return res;};
if(currentUser){permissionsEnsure().then(openInitialPushArea);}

/* Ajuste 32 + Ajuste 33: refinamento visual mobile-first (teclado do celular, botão Mostrar senha, cartões sem quebra estreita, barra fixa de leitura e compartilhamento rápido). */
copyText=function(txt,message='Texto copiado!'){
 navigator.clipboard?.writeText(txt).then(()=>mobileNotice(message)).catch(()=>prompt('Copie o texto:',txt));
};
let uxAuthTab='login';
function uxSetAuthTab(tab){
 uxAuthTab=tab==='signup'?'signup':'login';
 const sheet=document.getElementById('sheet');if(!sheet||currentUser)return;
 sheet.querySelectorAll('[data-auth-tab]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.authTab===uxAuthTab)));
 const loginBtn=document.getElementById('uxLoginBtn'),signupBtn=document.getElementById('uxSignupBtn'),forgot=document.getElementById('accForgot'),hint=document.getElementById('uxAuthModeHint'),pass=document.getElementById('accPass');
 if(loginBtn)loginBtn.hidden=uxAuthTab!=='login';
 if(signupBtn)signupBtn.hidden=uxAuthTab!=='signup';
 if(forgot)forgot.hidden=uxAuthTab!=='login';
 if(pass){pass.autocomplete=uxAuthTab==='signup'?'new-password':'current-password';pass.placeholder=uxAuthTab==='signup'?'Crie uma senha (mín. 6 caracteres)':'Digite sua senha';}
 if(hint)hint.textContent=uxAuthTab==='signup'?'Primeiro acesso: informe seu e-mail e crie uma senha. Depois você escolhe seus ministérios.':'Use o e-mail e a senha que você cadastrou.';
}
function uxTogglePass(btn){
 const pass=document.getElementById('accPass');if(!pass)return;
 const show=pass.type==='password';pass.type=show?'text':'password';
 btn.textContent=show?'Ocultar':'Mostrar';btn.setAttribute('aria-pressed',String(show));
 pass.focus({preventScroll:true});
}
function uxSubmitAuth(){if(uxAuthTab==='signup')createAccount();else loginAccount();}
const uxAccountBase=modalAccount;
modalAccount=function(){
 uxAccountBase();
 const sheet=document.getElementById('sheet');if(!sheet)return;
 const sub=sheet.querySelector('.sh-sub');
 if(currentUser){
  if(sub)sub.textContent='Escolha os ministérios de que você participa e mantenha seu cadastro em dia.';
  sheet.querySelectorAll('.input-note').forEach(el=>{if(/push FCM/i.test(el.textContent))el.textContent='Conecta sua conta às suas escalas, confirmações de presença e avisos no celular.';});
  if(!membershipConfirmed(currentUser)&&!sheet.querySelector('#uxVerifyBox')){
   const card=sheet.querySelector('.card');
   card?.insertAdjacentHTML('afterend',uxVerifyCardHtml());
  }
  return;
 }
 if(sheet.querySelector('.ux-auth-tabs'))return;
 sheet.innerHTML=`<div class="sh-bar"></div><div class="ux-sheet-head"><h2 class="sh-title">Acessar aplicativo</h2><button class="sh-x" type="button" onclick="closeModal()" aria-label="Fechar">✕</button></div><p class="sh-sub">Entre com o Google em um toque ou use seu e-mail.</p><button class="btn ghost full ux-google-btn" type="button" onclick="loginGoogleAccount()"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.4 7.4 24 12 24z"/><path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.3 2.6 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg><span>Continuar com Google</span></button><div class="ux-divider"><span>ou com e-mail e senha</span></div><div class="ux-auth-tabs" role="group" aria-label="Modo de acesso"><button type="button" data-auth-tab="login" aria-pressed="true" onclick="uxSetAuthTab('login')">Já tenho conta</button><button type="button" data-auth-tab="signup" aria-pressed="false" onclick="uxSetAuthTab('signup')">Criar conta</button></div><p class="hint" id="uxAuthModeHint"></p><form onsubmit="event.preventDefault();uxSubmitAuth()"><div class="field"><label for="accEmail">E-mail</label><input id="accEmail" type="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" autocomplete="email" placeholder="contact@example.invalid" onkeydown="if(event.key==='Enter'){event.preventDefault();document.getElementById('accPass')?.focus();}"></div><div class="field"><label for="accPass">Senha</label><div class="ux-pass-wrap"><input id="accPass" type="password" enterkeyhint="go" autocomplete="current-password" placeholder="Digite sua senha"><button type="button" class="ux-pass-toggle" aria-pressed="false" onclick="uxTogglePass(this)">Mostrar</button></div></div><button id="accForgot" class="account-forgot" type="button" onclick="accountPasswordReset()">Esqueci minha senha</button><button id="uxLoginBtn" class="btn p full" type="submit">Entrar na minha conta</button><button id="uxSignupBtn" class="btn p full" type="submit" hidden>Criar minha conta</button></form>`;
 uxSetAuthTab(uxAuthTab);
};
document.addEventListener('focusin',event=>{
 const el=event.target;
 if(!el||!el.closest?.('#sheet')||!['INPUT','TEXTAREA'].includes(el.tagName)||el.type==='checkbox'||el.type==='file')return;
 if(window.matchMedia?.('(max-width: 760px)').matches)setTimeout(()=>el.scrollIntoView?.({block:'center',behavior:'smooth'}),260);
});

function uxPendingRequestsCount(){
 if(!Array.isArray(adminUsers))return 0;
 const cells=appPermissions.cells||[],leaders=appPermissions.ministryLeaders||[];
 return adminUsers.filter(u=>{const email=String(u.email||'').toLowerCase();if(!email)return false;const leads=String(u.ministryLeads||'').split(',').filter(Boolean);return (u.ministryLeader==='sim'&&leads.length>0&&!leaders.includes(email))||(u.cellLeader==='sim'&&!cells.includes(email)&&email!==MANAGER_EMAIL);}).length;
}
const uxPortalChurchRenderBase=churchRender;
churchRender=function(){
 uxPortalChurchRenderBase();
 if(currentUser&&!profileConnectionFailed&&profileLoadedOwner===currentUser.uid&&userProfile)rememberMinistryProfile(currentUser.uid,userProfile);
 const page=document.getElementById('pg-inicio');if(!page)return;
 if(churchArea==='ebd'&&!ebdGroup)page.querySelector(':scope > .church-back')?.remove();
 if(churchArea!=='church'||!currentUser)return;
 if(isRegistrationManager()){adminUsersEnsure();const n=uxPendingRequestsCount(),adminBtn=page.querySelector('.church-admin small');if(adminBtn&&n>0)adminBtn.innerHTML=`<span class="ux-pill warn">${n} pedido${n===1?'':'s'} aguardando</span> · Cultos, pessoas e permissões`;}
 const chosen=new Set(accountList(userProfile?.ministries));
 if(!chosen.size&&userProfile?.ministry)chosen.add(userProfile.ministry);


 if(['juniores','jovens','adolescentes','ebd'].some(k=>chosen.has(k)))chosen.add('ebd');
 page.querySelectorAll('.church-ministry[data-min]').forEach(card=>{
  const key=card.dataset.min;
  card.hidden=!isRegistrationManager()&&!chosen.has(key);
  if(chosen.has(key)&&!card.querySelector('.ux-my-badge')){
   card.classList.add('is-mine');
   card.querySelector('strong')?.insertAdjacentHTML('beforebegin','<span class="ux-my-badge">Meu acesso</span>');
  }
 });
 if(!page.querySelector('.church-ministry[data-min]:not([hidden])')&&!page.querySelector('.ux-empty-ministries'))page.querySelector('.church-ministries')?.insertAdjacentHTML('afterend','<p class="ux-empty-ministries">'+(profileConnectionFailed?'Não foi possível carregar seus ministérios nesta conexão. Reconecte e tente novamente.':'Escolha seus ministérios em Meus ministérios para montar seu painel.')+'</p>');
 const fullName=String(userProfile?.memberName||currentUser.displayName||'').trim(),shortName=fullName?fullName.split(/\s+/).slice(0,2).join(' '):(currentUser.email||'');
 if(shortName&&!page.querySelector('.ux-user-strip')){
  const heading=page.querySelector('.church-heading');
  heading?.insertAdjacentHTML('afterend',`<div class="ux-user-strip"><span>Olá, <strong>${esc(shortName)}</strong></span><button type="button" onclick="modalAccount()">Meus ministérios ›</button></div>`);
 }
};

const uxMobileSongModalBase=openSongModal;
openSongModal=function(id){
 uxMobileSongModalBase(id);
 const stage=document.querySelector('#sheet .music-stage-entry');
 if(stage)stage.textContent='Tela cheia (ajusta ao celular)';
};

const uxServiceLayoutBase=renderService;
renderService=function(){
 uxServiceLayoutBase();
 const page=document.getElementById('pg-service'),s=state.services.find(x=>x.id===openSvcId);
 if(!page||!s)return;
 const rep=page.querySelector('.service-repertoire'),approval=page.querySelector('.flow-approval'),prep=page.querySelector('.organized-prep');
 if(rep){
  rep.querySelectorAll('.organized-song-more').forEach(el=>el.remove());
  const heading=rep.querySelector('.organized-repertoire-title'),count=(s.songIds||[]).length;
  if(heading&&canEdit()&&count>0&&!rep.querySelector('.ux-rep-head')){
   const head=document.createElement('div');head.className='ux-rep-head';
   heading.before(head);head.append(heading);
   head.insertAdjacentHTML('beforeend',`<button type="button" class="btn ghost sm ux-order-btn" onclick="uxOpenOrderModal(${jsArg(s.id)})">${count>1?'↕ Ordenar':'Gerenciar'}</button>`);
  }
  if(count&&!rep.querySelector('.ux-repertoire-tip')){
   (rep.querySelector('.ux-rep-head')||heading)?.insertAdjacentHTML('afterend','<p class="ux-repertoire-tip">Toque em uma música para ver a cifra, ajustar seu tom/capo ou abrir o vídeo.</p>');
  }
 }
 if(rep&&approval&&(canEdit()||s.repertoireApproval)){
  rep.after(approval);
  if(prep&&!prep.querySelector('.card,.mobile-service-tools'))prep.remove();
 }
};

/* Ajuste 34: confirmação simples de e-mail para contas criadas com senha (destrava Células/Pastoral/Comunicação/Liderança)
   e ordenador rápido de músicas no culto pensado para celular (move várias vezes e salva de uma vez só). */
let uxVerifyBusy=false;
function uxVerifyCardHtml(note){
 const email=currentUser?.email||'seu e-mail';
 return `<section class="ux-verify-card" id="uxVerifyBox"><strong>Confirme seu e-mail</strong><p>${esc(note||'Confirme '+email+' para liberar acessos de liderança, Células, EBD, Pastoral e Comunicação.')}</p><div class="ux-inline-actions"><button class="btn p sm" type="button" id="uxVerifySendBtn" onclick="uxSendVerifyEmail()">Enviar link por e-mail</button><button class="btn ghost sm" type="button" id="uxVerifyCheckBtn" onclick="uxCheckVerifyEmail(false)">Já confirmei</button></div><p class="hint" id="uxVerifyStatus" role="status"></p></section>`;
}
async function uxSendVerifyEmail(){
 if(!currentUser||uxVerifyBusy)return;
 const btn=document.getElementById('uxVerifySendBtn'),status=document.getElementById('uxVerifyStatus');
 uxVerifyBusy=true;if(btn){btn.disabled=true;btn.textContent='Enviando…';}
 try{
  auth.languageCode='pt-BR';
  await currentUser.sendEmailVerification();
  if(status)status.textContent='Link enviado para '+(currentUser.email||'seu e-mail')+'! Abra seu e-mail (confira também o spam), clique no link e volte ao app.';
 }catch(err){
  const code=String(err?.code||'');
  if(status)status.textContent=code.includes('too-many-requests')?'Um link já foi enviado agora há pouco. Confira sua caixa de entrada e o spam, ou aguarde 1 minuto.':'Não foi possível enviar agora. Confira sua conexão e tente novamente.';
 }finally{
  uxVerifyBusy=false;if(btn?.isConnected){btn.disabled=false;btn.textContent='Reenviar link';}
 }
}
async function uxCheckVerifyEmail(silent=false){
 if(!currentUser||uxVerifyBusy)return;
 const btn=document.getElementById('uxVerifyCheckBtn'),status=document.getElementById('uxVerifyStatus');
 if(!silent){uxVerifyBusy=true;if(btn){btn.disabled=true;btn.textContent='Conferindo…';}}
 try{
  await currentUser.reload();
  if(membershipConfirmed(currentUser)){
   await currentUser.getIdToken(true);
   appPermissionsOwner='';cellsOwner='';cellsData=null;
   await permissionsEnsure();
   if(document.getElementById('overlay')?.classList.contains('open'))modalAccount();
   if(churchArea!=='worship')churchRender();else if(appReady)rerender();
   mobileNotice('E-mail confirmado! Seus acessos já estão liberados.');
  }else if(!silent&&status){
   status.textContent='Ainda não consta como confirmado. Clique no link enviado para '+(currentUser.email||'seu e-mail')+' (veja também o spam) e toque em Já confirmei.';
  }
 }catch{
  if(!silent&&status)status.textContent='Sem conexão para conferir agora. Tente novamente em instantes.';
 }finally{
  if(!silent){uxVerifyBusy=false;if(btn?.isConnected){btn.disabled=false;btn.textContent='Já confirmei';}}
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&currentUser&&!membershipConfirmed(currentUser))uxCheckVerifyEmail(true);
});

let uxOrderState=null;
function uxOpenOrderModal(sid){
 if(!requireEdit())return;
 const s=state.services.find(x=>x.id===sid);if(!s)return;
 uxOrderState={sid,ids:[...(s.songIds||[])],removed:[],moved:''};
 mobileCaptureDraft();mobileDraftSession=null;
 document.getElementById('sheet').innerHTML=`<div class="sh-bar"></div><div class="ux-sheet-head"><h2 class="sh-title">Ordenar músicas</h2><button class="sh-x" type="button" onclick="closeModal()" aria-label="Fechar">✕</button></div><p class="sh-sub">Use ↑ e ↓ para mudar a sequência ou ✕ para tirar do culto. Só grava quando tocar em Salvar.</p><div id="uxOrderList" class="ux-order-list"></div><div id="uxOrderUndo" class="ux-order-undo"></div><div class="ux-order-footer"><button id="uxOrderSaveBtn" class="btn p full" type="button" onclick="uxSaveOrder()">Salvar nova ordem</button><button class="btn ghost full" type="button" onclick="closeModal()">Cancelar</button></div>`;
 document.getElementById('overlay').classList.add('open');
 uxRenderOrderList();
}
function uxRenderOrderList(){
 const box=document.getElementById('uxOrderList'),undo=document.getElementById('uxOrderUndo');
 if(!box||!uxOrderState)return;
 const ids=uxOrderState.ids;
 box.innerHTML=ids.length?ids.map((id,i)=>{const song=byId(id);return `<div class="ux-order-row${uxOrderState.moved===id?' is-moved':''}"><span class="ux-order-num">${i+1}</span><div class="ux-order-meta"><strong>${esc(song?.title||'Música removida')}</strong><small>${esc([song?.artist,song?.key?'Tom '+song.key:''].filter(Boolean).join(' · ')||'Sem detalhes')}</small></div><div class="ux-order-acts"><button type="button" onclick="uxMoveOrder(${i},-1)" ${i===0?'disabled':''} aria-label="Subir música">↑</button><button type="button" onclick="uxMoveOrder(${i},1)" ${i===ids.length-1?'disabled':''} aria-label="Descer música">↓</button><button type="button" class="is-remove" onclick="uxRemoveOrder(${i})" aria-label="Tirar música do culto">✕</button></div></div>`;}).join(''):'<p class="empty" style="padding:22px 14px">Nenhuma música neste culto. Toque em Salvar para confirmar ou Cancelar para voltar.</p>';
 if(undo)undo.innerHTML=uxOrderState.removed.length?`<button type="button" class="btn ghost sm full" onclick="uxUndoRemoveOrder()">↶ Desfazer remoção de “${esc(byId(uxOrderState.removed.at(-1).id)?.title||'música')}”</button>`:'';
}
function uxMoveOrder(index,dir){
 if(!uxOrderState)return;
 const ids=uxOrderState.ids,target=index+dir;
 if(index<0||target<0||target>=ids.length)return;
 const moved=ids[index];[ids[index],ids[target]]=[ids[target],ids[index]];
 uxOrderState.moved=moved;uxRenderOrderList();
}
function uxRemoveOrder(index){
 if(!uxOrderState)return;
 const [id]=uxOrderState.ids.splice(index,1);
 if(id)uxOrderState.removed.push({id,index});
 uxOrderState.moved='';uxRenderOrderList();
}
function uxUndoRemoveOrder(){
 if(!uxOrderState||!uxOrderState.removed.length)return;
 const last=uxOrderState.removed.pop();
 uxOrderState.ids.splice(Math.min(last.index,uxOrderState.ids.length),0,last.id);
 uxOrderState.moved=last.id;uxRenderOrderList();
}
async function uxSaveOrder(){
 if(!uxOrderState)return;
 const {sid,ids}=uxOrderState,s=state.services.find(x=>x.id===sid);
 if(!s){closeModal();return;}
 if(JSON.stringify(ids)===JSON.stringify(s.songIds||[])){closeModal();return;}
 const btn=document.getElementById('uxOrderSaveBtn');
 if(btn){btn.disabled=true;btn.textContent='Salvando…';}
 const ok=await changeServiceSongs(sid,()=>[...ids]);
 if(ok){
  s.songIds=[...ids];
  uxOrderState=null;closeModal();renderService();
  mobileNotice('Ordem das músicas atualizada!');
 }else if(btn?.isConnected){
  btn.disabled=false;btn.textContent='Salvar nova ordem';
 }
}

function uxLessonFont(){const n=Number(localStorage.getItem('louvor_lesson_font'))||17;return Math.min(24,Math.max(15,n));}
function uxAdjustLessonFont(delta){
 const next=Math.min(24,Math.max(15,uxLessonFont()+delta));
 try{localStorage.setItem('louvor_lesson_font',String(next));}catch{}
 document.querySelectorAll('.cell-reader-text,.ebd-reader .ebd-lesson-text,.ebd-reader .ebd-recap,.ebd-reader .ebd-trip').forEach(el=>el.style.setProperty('--lesson-font',next+'px'));
 document.querySelectorAll('#uxLessonFontLbl,.ux-ebd-font-lbl').forEach(el=>el.textContent=String(next));
}
if(typeof ebdReader==='function'){
 const uxEbdReaderBase=ebdReader;
 ebdReader=function(page,...args){
  uxEbdReaderBase(page,...args);
  const reader=page?.querySelector('.ebd-reader'),back=reader?.querySelector('.ebd-reader-back'),article=reader?.querySelector('.ebd-lesson-text');
  if(!reader||!back||!article||reader.querySelector('.ux-reader-bar'))return;
  const font=uxLessonFont();
  article.style.setProperty('--lesson-font',font+'px');
  reader.querySelector('.ebd-recap')?.style.setProperty('--lesson-font',font+'px');
  reader.querySelector('.ebd-trip')?.style.setProperty('--lesson-font',font+'px');
  const bar=document.createElement('div');bar.className='ux-reader-bar';
  back.before(bar);bar.append(back);
  bar.insertAdjacentHTML('beforeend',`<div class="ux-font-bar" role="group" aria-label="Tamanho da letra"><button type="button" onclick="uxAdjustLessonFont(-1)" aria-label="Diminuir letra">A−</button><span class="ux-ebd-font-lbl">${font}</span><button type="button" onclick="uxAdjustLessonFont(1)" aria-label="Aumentar letra">A+</button></div>`);
 };
}

function uxDismissStageTip(){try{localStorage.setItem('louvor_stage_tip_v1','1');}catch{}document.getElementById('uxStageTip')?.remove();}
const uxStageOpenBase=openApresMode;
openApresMode=function(...args){
 uxStageOpenBase(...args);
 let seen=false;try{seen=!!localStorage.getItem('louvor_stage_tip_v1');}catch{}
 const root=document.getElementById('apres');
 if(!seen&&root?.classList.contains('open')&&!document.getElementById('uxStageTip')){
  root.insertAdjacentHTML('beforeend','<div id="uxStageTip" class="ux-stage-tip" role="status"><span><strong>Dica do Modo Palco:</strong> deslize para os lados para trocar de música e toque no topo para ajustar tom, capo ou 2 colunas.</span><button type="button" onclick="uxDismissStageTip()">Entendi</button></div>');
 }
};
if(appReady){if(route==='inicio')mobileHome();else rerender();}

/* Ajuste 36: painel de gestão de cada ministério (integrantes, funções, escala dos cultos, pedidos e avisos).
   Servidor: /api/ministerio?m=<ministério> (GET lê, PUT grava com versão) e /api/push/ministry (avisos).
   Quem gerencia cada ministério é definido no Painel de gestão global (permissions.ministryAdmins "email#ministério"). */
let mpanelKey='',ministryDocs={},ministryLoading={},ministryErrors={},ministryPushBusy=false;
function ministryLabel(k){return (ACCOUNT_MINISTRIES.find(([x])=>x===k)?.[1]||k).replace(/ · .*$/,'');}
function ministryAdminOf(m){if(isRegistrationManager())return true;const email=String(currentUser?.email||'').toLowerCase();return !!currentUser&&membershipConfirmed(currentUser)&&(appPermissions.ministryAdmins||[]).includes(email+'#'+m);}
function ministryAdminKeys(){if(isRegistrationManager())return ACCOUNT_MINISTRIES.map(([k])=>k);const selected=accountList(userProfile?.ministries);if(!selected.length&&userProfile?.ministry)selected.push(userProfile.ministry);return ACCOUNT_MINISTRIES.map(([k])=>k).filter(k=>selected.includes(k)&&ministryAdminOf(k));}
async function ministryApi(m,method='GET',body){const token=await currentUser.getIdToken();let r;try{r=await fetch('/api/ministerio?m='+encodeURIComponent(m),{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});}catch{throw Error('Sem conexão com o servidor. Tente de novo.');}let out;try{out=await r.json();}catch{throw Error('Resposta inválida do servidor.');}if(!r.ok)throw Error(out.error||'Não foi possível acessar o ministério.');return out;}
async function ministryLoad(m,force){if(!currentUser||ministryLoading[m]||(!force&&ministryDocs[m]))return;ministryLoading[m]=true;delete ministryErrors[m];
 try{ministryDocs[m]=await ministryApi(m);}catch(err){ministryErrors[m]=err?.message||'Não foi possível carregar.';}finally{ministryLoading[m]=false;}
 if(['sound','mpanel','communication','admin'].includes(churchArea))churchRender();}
async function ministrySave(m,mutate,okMsg){const cur=ministryDocs[m];if(!cur)return false;
 const data={roles:[...cur.roles],members:cur.members.map(x=>({...x,roles:[...(x.roles||[])]})),scales:JSON.parse(JSON.stringify(cur.scales||{}))};
 if(mutate(data)===false)return false;
 try{const r=await ministryApi(m,'PUT',{version:cur.version,data});ministryDocs[m]={...cur,...data,version:r.version};churchRender();if(okMsg&&typeof mobileNotice==='function')mobileNotice(okMsg);return true;}
 catch(err){alert('Não foi possível salvar: '+(err?.message||''));if(/alterou/.test(err?.message||''))ministryLoad(m,true);return false;}}
function ministryPanelOpen(m){mpanelKey=m||'';if(churchArea!=='mpanel')churchOpen('mpanel');else churchRender();window.scrollTo(0,0);}
function ministryVal(id){return (document.getElementById(id)?.value||'').trim();}
/* Integrantes */
function ministryMemberAdd(m){const name=ministryVal('mpName');if(!name)return alert('Escreva o nome do integrante.');
 const roles=[...document.querySelectorAll('#mpNewRoles input:checked')].map(i=>i.value),email=ministryVal('mpEmail').toLowerCase(),phone=ministryVal('mpPhone');
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return alert('E-mail inválido.');
 ministrySave(m,d=>{d.members.push({id:crypto.randomUUID(),name:name.slice(0,80),roles,...(email?{email:email.slice(0,200)}:{}),...(phone?{phone:phone.slice(0,30)}:{})});d.members.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));},'Integrante adicionado.');}
function ministryMemberRemove(m,id){const x=ministryDocs[m]?.members.find(p=>p.id===id);if(!x||!confirm('Remover '+x.name+' do ministério? Ele também sai das escalas.'))return;
 ministrySave(m,d=>{d.members=d.members.filter(p=>p.id!==id);for(const v of Object.values(d.scales))for(const r of Object.keys(v))v[r]=v[r].filter(n=>n!==x.name);},'Integrante removido.');}
function ministryMemberRole(m,id,role,on){ministrySave(m,d=>{const x=d.members.find(p=>p.id===id);if(!x)return false;x.roles=on?[...new Set([...x.roles,role])]:x.roles.filter(r=>r!==role);});}
/* Funções da escala */
function ministryRoleAdd(m){const role=ministryVal('mpRole');if(!role)return;ministrySave(m,d=>{if(d.roles.includes(role)){alert('Essa função já existe.');return false;}if(d.roles.length>=12){alert('Até 12 funções.');return false;}d.roles.push(role.slice(0,40));},'Função adicionada.');}
function ministryRoleRemove(m,role){if(!confirm('Remover a função "'+role+'"? Ela sai também das escalas e dos integrantes.'))return;
 ministrySave(m,d=>{d.roles=d.roles.filter(r=>r!==role);d.members.forEach(x=>x.roles=x.roles.filter(r=>r!==role));for(const v of Object.values(d.scales))delete v[role];},'Função removida.');}
/* Escala: várias pessoas por função em cada culto */
function ministryScaleAdd(m,sid,role,select){const name=select.value;select.value='';if(!name)return;
 ministrySave(m,d=>{const v=d.scales[sid]||(d.scales[sid]={}),list=v[role]||(v[role]=[]);if(list.includes(name))return false;if(list.length>=10){alert('Até 10 pessoas por função.');return false;}list.push(name);
  const keep=new Set(churchUpcoming(40).map(s=>s.id));for(const k of Object.keys(d.scales))if(!keep.has(k)&&k!==sid&&Object.keys(d.scales).length>150)delete d.scales[k];});}
function ministryScaleRemove(m,sid,role,name){ministrySave(m,d=>{const v=d.scales[sid];if(!v?.[role])return false;v[role]=v[role].filter(n=>n!==name);if(!v[role].length)delete v[role];if(!Object.keys(v).length)delete d.scales[sid];});}
/* Pedidos: quem marcou este ministério no cadastro e ainda não está nos integrantes */
function ministryRequestAccept(m,uid){const p=(ministryDocs[m]?.people||[]).find(x=>x.uid===uid);if(!p)return;
 ministrySave(m,d=>{d.members.push({id:crypto.randomUUID(),name:(p.name||p.email).slice(0,80),roles:[],...(p.email?{email:p.email}:{})});d.members.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));},'Integrante adicionado.');}
/* Avisos no celular para quem é do ministério */
async function ministryPushSend(m){if(ministryPushBusy)return;const text=ministryVal('mpPushText'),out=document.getElementById('mpPushResult');if(!text)return alert('Escreva o aviso.');
 if(!confirm('Enviar este aviso para quem é do Ministério de '+ministryLabel(m).replace(/^Ministério (de )?/,'')+'?\n\n'+text))return;
 ministryPushBusy=true;const id=crypto.randomUUID();let offset=0,sent=0,total=0;
 try{if(out)out.textContent='Enviando…';do{const r=await webPushApi('ministry',{m,id,message:text,offset});sent+=r.sent||0;total=r.total||0;offset=r.next;}while(offset!==null&&offset<=200);
  if(out)out.textContent=total?'Aviso enviado para '+sent+' de '+total+' aparelho(s).':'Ninguém deste ministério ativou as notificações no celular ainda.';const t=document.getElementById('mpPushText');if(t)t.value='';}
 catch(err){if(out)out.textContent='Não foi possível enviar: '+(err?.message||'');}finally{ministryPushBusy=false;}}
function ministryPanelHtml(m){const d=ministryDocs[m],louvor=m==='louvor',services=churchUpcoming(8);
 const members=d.members||[],memberNames=new Set(members.map(x=>x.email).filter(Boolean)),pending=(d.people||[]).filter(p=>p.email&&!memberNames.has(p.email));
 const roleChecks=(x)=>d.roles.map(r=>`<label class="mp-chip-check"><input type="checkbox"${x.roles?.includes(r)?' checked':''} onchange="ministryMemberRole(${jsArg(m)},${jsArg(x.id)},${jsArg(r)},this.checked)"> ${esc(r)}</label>`).join('');
 const membersHtml=members.length?`<ul class="mp-list">${members.map(x=>`<li class="mp-member"><div class="mp-member-head"><strong>${esc(x.name)}</strong><button type="button" class="mp-remove" aria-label="Remover ${esc(x.name)}" onclick="ministryMemberRemove(${jsArg(m)},${jsArg(x.id)})">${mobileIcon('trash')}</button></div>${x.email||x.phone?`<small>${esc([x.phone,x.email].filter(Boolean).join(' · '))}</small>`:''}${d.roles.length?`<div class="mp-chips">${roleChecks(x)}</div>`:''}</li>`).join('')}</ul>`:'<p class="hint">Nenhum integrante cadastrado ainda.</p>';
 const addForm=`<details class="mp-add"><summary>Adicionar integrante</summary><div class="field"><label for="mpName">Nome</label><input id="mpName" maxlength="80" autocomplete="off"></div>${d.roles.length?`<fieldset class="field" id="mpNewRoles"><legend>Funções</legend><div class="mp-chips">${d.roles.map(r=>`<label class="mp-chip-check"><input type="checkbox" value="${esc(r)}"> ${esc(r)}</label>`).join('')}</div></fieldset>`:''}<div class="field"><label for="mpPhone">Telefone (opcional)</label><input id="mpPhone" type="tel" inputmode="tel" maxlength="30" autocomplete="off"></div><div class="field"><label for="mpEmail">E-mail (opcional)</label><input id="mpEmail" type="email" maxlength="200" autocomplete="off" spellcheck="false"></div><button class="btn p full" type="button" onclick="ministryMemberAdd(${jsArg(m)})">Adicionar</button></details>`;
 const rolesHtml=`<div class="mp-roles">${d.roles.map(r=>`<span class="mp-role">${esc(r)}<button type="button" aria-label="Remover a função ${esc(r)}" onclick="ministryRoleRemove(${jsArg(m)},${jsArg(r)})">✕</button></span>`).join('')||'<p class="hint">Nenhuma função ainda.</p>'}</div><div class="admin-perm-add"><input id="mpRole" maxlength="40" placeholder="Nova função (ex.: Fotografia)" aria-label="Nova função"><button class="btn ghost sm" type="button" onclick="ministryRoleAdd(${jsArg(m)})">Adicionar</button></div>`;
 const scaleHtml=louvor?'<p class="hint">A escala do Louvor continua sendo montada em Escalas, no próprio app do Louvor.</p>':!d.roles.length?'<p class="hint">Cadastre as funções acima para montar a escala.</p>':services.length?services.map(s=>{const v=d.scales?.[s.id]||{};return `<div class="mp-service"><h3>${esc(s.title||s.type)} <small>${esc(churchServiceWhen(s))}</small></h3>${d.roles.map(r=>{const chosen=v[r]||[],opts=members.filter(x=>!chosen.includes(x.name)).sort((a,b)=>(b.roles?.includes(r)?1:0)-(a.roles?.includes(r)?1:0));return `<div class="mp-slot"><span class="mp-slot-role">${esc(r)}</span><div class="mp-slot-people">${chosen.map(n=>`<span class="mp-person">${esc(n)}<button type="button" aria-label="Tirar ${esc(n)} de ${esc(r)}" onclick="ministryScaleRemove(${jsArg(m)},${jsArg(s.id)},${jsArg(r)},${jsArg(n)})">✕</button></span>`).join('')}${opts.length?`<select aria-label="Escalar em ${esc(r)}" onchange="ministryScaleAdd(${jsArg(m)},${jsArg(s.id)},${jsArg(r)},this)"><option value="">+ Escalar</option>${opts.map(x=>`<option value="${esc(x.name)}">${esc(x.name)}${x.roles?.includes(r)?'':' (outra função)'}</option>`).join('')}</select>`:chosen.length?'':'<small class="hint">Cadastre integrantes.</small>'}</div></div>`;}).join('')}</div>`;}).join(''):'<p class="hint">Nenhum culto agendado.</p>';
 const requestsHtml=pending.length?`<ul class="mp-list">${pending.map(p=>`<li class="admin-request-row"><span><strong>${esc(p.name||p.email)}</strong><small class="mp-sub">${esc(p.email)}</small></span><button class="btn p sm" type="button" onclick="ministryRequestAccept(${jsArg(m)},${jsArg(p.uid)})">Adicionar</button></li>`).join('')}</ul>`:'<p class="hint">Nenhum pedido. Aqui aparece quem marcou este ministério no cadastro e ainda não está na lista de integrantes.</p>';
 const pushHtml=`<label class="field" for="mpPushText"><span>Mensagem</span><textarea id="mpPushText" rows="3" maxlength="300" placeholder="Ex.: Reunião da equipe no sábado às 16h."></textarea></label><button class="btn p full" type="button" onclick="ministryPushSend(${jsArg(m)})">Enviar aviso no celular</button><p class="hint" id="mpPushResult" role="status">Vai para quem marcou este ministério no cadastro e ativou as notificações. Até 10 avisos por dia.</p>`;
 return `<section class="card admin-section"><h2>Integrantes (${members.length})</h2>${membersHtml}${addForm}</section>`+
  `<section class="card admin-section"><h2>Escala dos próximos cultos</h2><p class="hint">Mais de uma pessoa por função. Quem tem a função aparece primeiro na lista.</p>${scaleHtml}</section>`+
  `<section class="card admin-section"><h2>Funções da escala</h2>${rolesHtml}</section>`+
  `<section class="card admin-section"><h2>Pedidos para entrar</h2>${requestsHtml}</section>`+
  `<section class="card admin-section"><h2>Avisos</h2>${pushHtml}</section>`;}
function ministryPanelRender(page){
 const keys=ministryAdminKeys(),head=t=>`<header class="church-heading"><p>IEB Interlagos</p><h1>${esc(t)}</h1><p>Integrantes, escala, pedidos e avisos.</p></header>`;
 if(!currentUser)return churchSignedOut(page,'Gestão do ministério');
 if(mpanelKey&&!ministryAdminOf(mpanelKey))mpanelKey='';
 if(!mpanelKey&&keys.length===1)mpanelKey=keys[0];
 if(!mpanelKey){page.innerHTML=head('Gestão dos ministérios')+(keys.length?`<div class="church-ministries">${keys.map(k=>`<button class="church-ministry mp-pick" type="button" onclick="ministryPanelOpen(${jsArg(k)})"><span class="church-ministry-icon">${ADMIN_ICON}</span><span><strong>${esc(ministryLabel(k))}</strong><small>Integrantes, escala, pedidos e avisos</small></span><span aria-hidden="true">›</span></button>`).join('')}</div>`:'<section class="card church-empty"><h2>Sem acesso</h2><p>Peça à liderança para liberar a gestão do seu ministério.</p></section>');return;}
 const m=mpanelKey,d=ministryDocs[m],back=keys.length>1?`<button class="btn ghost church-back" type="button" onclick="ministryPanelOpen('')">‹ Meus ministérios</button>`:'';
 if(!d){if(!ministryErrors[m])ministryLoad(m);page.innerHTML=back+head(ministryLabel(m))+(ministryErrors[m]?`<section class="card church-empty"><h2>Não foi possível carregar</h2><p>${esc(ministryErrors[m])}</p><button class="btn p full" type="button" onclick="ministryLoad(${jsArg(m)},true)">Tentar novamente</button></section>`:'<p class="hint" role="status">Carregando…</p>');return;}
 const open=[...page.querySelectorAll('details.mp-add[open]')].length>0,typing={name:ministryVal('mpName'),phone:ministryVal('mpPhone'),email:ministryVal('mpEmail'),push:ministryVal('mpPushText')};
 page.innerHTML=back+head(ministryLabel(m))+ministryPanelHtml(m);
 if(open)page.querySelector('details.mp-add')?.setAttribute('open','');
 for(const [id,v] of [['mpName',typing.name],['mpPhone',typing.phone],['mpEmail',typing.email],['mpPushText',typing.push]]){const el=document.getElementById(id);if(el&&v)el.value=v;}}
/* Gestão global: quem gerencia cada ministério */
function adminMinistryAdminsHtml(){const list=appPermissions.ministryAdmins||[];
 return ACCOUNT_MINISTRIES.map(([k])=>{const emails=list.filter(e=>e.endsWith('#'+k)).map(e=>e.slice(0,-k.length-1));
  return `<div class="admin-perm"><h3>${esc(ministryLabel(k))}</h3><ul>${emails.map(e=>`<li><span>${esc(e)}</span><button type="button" class="admin-remove" aria-label="Remover ${esc(e)}" onclick="adminMinistryAdminRemove(${jsArg(e+'#'+k)})">✕</button></li>`).join('')||'<li class="hint">Só você, por enquanto.</li>'}</ul><div class="admin-perm-add"><input id="adminMA_${k}" type="email" autocomplete="off" placeholder="e-mail de quem vai gerenciar" aria-label="E-mail do gestor de ${esc(ministryLabel(k))}"><button class="btn ghost sm" type="button" onclick="adminMinistryAdminAdd(${jsArg(k)})">Adicionar</button></div></div>`;}).join('');}
function adminMinistryAdminAdd(k){const input=document.getElementById('adminMA_'+k),email=String(input?.value||'').trim().toLowerCase();if(!/^[^\s@#]+@[^\s@#]+\.[^\s@#]+$/.test(email))return alert('Digite um e-mail válido.');
 const entry=email+'#'+k,list=[...(appPermissions.ministryAdmins||[])];if(list.includes(entry)){input.value='';return;}list.push(entry);adminPermSave({...appPermissions,ministryAdmins:list});}
function adminMinistryAdminRemove(entry){if(!confirm('Tirar '+entry.split('#')[0]+' da gestão deste ministério?'))return;adminPermSave({...appPermissions,ministryAdmins:(appPermissions.ministryAdmins||[]).filter(e=>e!==entry)});}
const mpanelAdminRenderBase=adminRender;
adminRender=function(page){mpanelAdminRenderBase(page);const perms=[...page.querySelectorAll('.admin-section')].find(s=>s.querySelector('#adminPermStatus'));
 if(perms&&!page.querySelector('.admin-ministry-admins'))perms.insertAdjacentHTML('afterend',`<section class="card admin-section admin-ministry-admins"><h2>Gestores dos ministérios</h2><p class="hint">Quem pode abrir o painel de cada ministério: cadastrar integrantes, montar a escala, aceitar pedidos e enviar avisos. A pessoa precisa entrar no app com esse e-mail.</p>${adminMinistryAdminsHtml()}</section>`);};
/* Comunicação: escala com Fotografia e Datashow (várias pessoas por função), vinda do painel do ministério */
communicationScaleHtml=function(s){const d=ministryDocs.comunicacao;if(!d){if(!ministryErrors.comunicacao)ministryLoad('comunicacao');return '<div class="comm-scale"><p class="hint">Carregando escala…</p></div>';}
 const v=d.scales?.[s.id]||{},filled=d.roles.filter(r=>(v[r]||[]).length);
 return `<div class="comm-scale"><div class="home-section-label">Escala da comunicação</div>${filled.length?`<dl class="mp-scale-view">${filled.map(r=>`<dt>${esc(r)}</dt><dd>${esc(v[r].join(', '))}</dd>`).join('')}</dl>`:'<p class="hint">Escala ainda não definida.</p>'}${ministryAdminOf('comunicacao')?`<button class="btn ghost sm" type="button" onclick="ministryPanelOpen('comunicacao')">Montar escala no painel</button>`:''}</div>`;};
adminServiceRow=(base=>function(s){const html=base(s),d=ministryDocs.comunicacao;if(!d){ministryLoad('comunicacao');return html;}
 const v=d.scales?.[s.id]||{},filled=d.roles.filter(r=>(v[r]||[]).length).length,total=d.roles.length,label='Escala comunicação'+(filled&&filled<total?' '+filled+'/'+total:'');
 return html.replace(/<span class="admin-chip (ok|miss)">(✓|!) Escala comunicação[^<]*<\/span>/,adminChip(total>0&&filled===total,label));})(adminServiceRow);
/* Navegação: área "mpanel" e cartão "Gestão do meu ministério" em Ministérios */
const mpanelChurchOpenBase=churchOpen;
churchOpen=function(area){if(area==='mpanel'&&!ebdOnlyAccount&&ministryAdminKeys().length){churchChosen=true;churchArea='mpanel';go('inicio');return;}if(area!=='mpanel')mpanelKey='';return mpanelChurchOpenBase(area);};
const mpanelNavigationBase=churchNavigation;
churchNavigation=function(){mpanelNavigationBase();if(churchArea==='mpanel'){const sub=document.getElementById('topSub');if(sub)sub.textContent='Gestão do ministério';}};
const mpanelLocationBase=appLocationUrl;
appLocationUrl=function(screen){return screen.area==='mpanel'?'#/gestao-ministerio'+(mpanelKey?'/'+encodeURIComponent(mpanelKey):''):mpanelLocationBase(screen);};
const mpanelChurchRenderBase=churchRender;
churchRender=function(){
 if(churchArea==='mpanel'){if(!ministryAdminKeys().length){churchArea='church';}else{const page=document.getElementById('pg-inicio');if(page)ministryPanelRender(page);churchNavigation();return;}}
 mpanelChurchRenderBase();
 if(churchArea!=='church')return;
 const keys=ministryAdminKeys(),list=document.querySelector('#pg-inicio .church-ministries');
 if(!keys.length||!list||list.querySelector('.church-mpanel'))return;
 const html=`<button class="church-ministry church-mpanel" type="button" onclick="churchOpen('mpanel')"><span class="church-ministry-icon">${ADMIN_ICON}</span><span><strong>Gestão do meu ministério</strong><small>${esc(keys.length===1?ministryLabel(keys[0]):keys.length+' ministérios')}: integrantes, escala, pedidos e avisos</small></span><span aria-hidden="true">›</span></button>`;
 const admin=list.querySelector('.church-admin');if(admin)admin.insertAdjacentHTML('afterend',html);else list.insertAdjacentHTML('afterbegin',html);};


const removableServiceRenderBase=renderService;
renderService=function(...args){
 const result=removableServiceRenderBase(...args);
 if(!canEdit())return result;
 document.querySelectorAll('#pg-service .song-item').forEach(row=>{
   let button=row.querySelector('button[onclick^="rmFromSvc("]');
   if(!button){
     const service=state.services.find(service=>service.id===openSvcId);
     const action=row.querySelector('.song-meta')?.getAttribute('onclick')||'';
     const song=(service?.songIds||[]).map(byId).filter(Boolean).find(song=>action===`openSongModal(${JSON.stringify(String(song.id))})`);
     if(!song)return;
     button=document.createElement('button');
     button.type='button';
     button.onclick=()=>rmFromSvc(service.id,song.id);
   }
   button.textContent='Remover do culto';
   button.classList.add('service-remove-song');
   button.setAttribute('aria-label','Remover '+(row.querySelector('.s-title')?.textContent||'música')+' deste culto');
   row.append(button);
 });
 return result;
};
const removeServiceSongBase=rmFromSvc;
rmFromSvc=async function(serviceId,songId){
 if(!canEdit())return;
 const song=byId(songId);
 if(!confirm('Remover "'+(song?.title||'esta música')+'" deste culto?'))return;
 return removeServiceSongBase(serviceId,songId);
};

const communicationChangesRenderBase=communicationRender;
communicationRender=function(page){
 communicationChangesRenderBase(page);
 if(!currentUser)return;
 const pending=churchUpcoming().filter(service=>(service.songIds||[]).length&&!communicationSeenOk(service));
 if(!pending.length)return;
 const notice=document.createElement('section');
 notice.className='card communication-change-notice';
 notice.setAttribute('role','status');
 notice.innerHTML='<h2>Repertórios para conferir</h2><p>'+pending.length+' culto(s) com músicas novas ou alteradas aguardando a Comunicação.</p>';
 for(const service of pending){
   const button=document.createElement('button');
   button.type='button';button.className='btn ghost full';
   button.textContent=(service.title||service.type)+' · '+churchServiceWhen(service)+(service.communicationSeen?' · Repertório alterado':' · Aguardando conferência');
   button.onclick=()=>{
     const cards=[...page.querySelectorAll('.church-service')];
     const target=cards[churchUpcoming().findIndex(item=>item.id===service.id)];
     target?.scrollIntoView({block:'start',behavior:'smooth'});
   };
   notice.append(button);
 }
 page.querySelector('.church-heading')?.after(notice);
};

/* Sound ministry: existing ministry roster, roles and scales; no duplicate store. */
function soundRender(page){
 if(!currentUser){churchSignedOut(page,'Ministério de Som');return;}
 const data=ministryDocs.som,services=churchUpcoming(16);
 page.innerHTML='<header class="church-heading"><p>IEB Interlagos</p><h1>Ministério de Som</h1><p>Equipe técnica, escalas e preparação dos cultos.</p></header>'+
 (ministryAdminOf('som')?'<button class="btn p full" type="button" onclick="ministryPanelOpen(\'som\')">Gerenciar equipe e escalas do som</button>':'')+
 (!data?'<section class="card"><p>'+esc(ministryErrors.som||'Carregando a escala do som…')+'</p>'+(ministryErrors.som?'<button class="btn ghost" onclick="ministryLoad(\'som\',true)">Tentar novamente</button>':'')+'</section>':'')+
 '<h2 style="margin:24px 0 12px">Próximos cultos</h2>'+(services.length?services.map(service=>{
 const scale=data?.scales?.[service.id]||{},roles=Object.keys(scale).filter(role=>scale[role]?.length);
 return '<article class="card" style="margin-bottom:14px;padding:18px"><h3>'+esc(service.title||service.type)+'</h3><p class="hint">'+esc(churchServiceWhen(service))+'</p><h4 style="margin-top:16px">Equipe de som</h4>'+(roles.length?'<dl class="mp-scale-view">'+roles.map(role=>'<dt>'+esc(role)+'</dt><dd>'+esc(scale[role].join(', '))+'</dd>').join('')+'</dl>':'<p class="hint">'+(data?'Escala do som ainda não definida.':'Escala não confirmada nesta conexão.')+'</p>')+'<p style="margin:14px 0">'+serviceSongs(service).length+' músicas no repertório</p><button type="button" class="btn ghost" onclick="churchOpen(\'worship\');go(\'service\','+jsArg(service.id)+')">Ver repertório e cifras</button></article>';
 }).join(''):'<p class="empty">Nenhum culto futuro cadastrado.</p>');
 if(!data&&!ministryLoading.som&&!ministryErrors.som)ministryLoad('som');
}
const soundChurchRenderBase=churchRender;
churchRender=function(){
 if(churchArea==='sound'){const page=document.getElementById('pg-inicio');if(page)soundRender(page);churchNavigation();return;}
 soundChurchRenderBase();if(churchArea!=='church'||!currentUser||ebdOnlyAccount)return;
 if(!isRegistrationManager()&&!accountList(userProfile?.ministries).includes('som')&&userProfile?.ministry!=='som')return;
 const list=document.querySelector('#pg-inicio .church-ministries');if(!list||list.querySelector('[data-min="som"]'))return;
 list.insertAdjacentHTML('beforeend','<button class="church-ministry" data-min="som" type="button" onclick="churchOpen(\'sound\')"><span class="church-ministry-icon">'+mobileIcon('metronome')+'</span><span><strong>Ministério de Som</strong><small>Equipe técnica, escalas e repertório dos cultos</small></span><span aria-hidden="true">›</span></button>');
 document.querySelector('.ux-empty-ministries')?.remove();
};
/* Manager-only backup health. Never cache or expose members or backup credentials. */
const backupPanelStates={healthy:['Em dia','A última cópia foi verificada.','ok'],running:['Em andamento','Uma nova cópia está sendo preparada.','waiting'],overdue:['Backup atrasado','Ainda não há uma cópia válida para o período esperado.','danger'],error:['Precisa de atenção','A rotina informou uma falha. A última cópia válida foi preservada.','danger'],monitor_stale:['Sem confirmação recente','O monitor não enviou confirmação nos últimos 45 minutos. Isso não confirma falha na cópia.','waiting'],unconfirmed:['Aguardando confirmação','Ainda não recebemos uma cópia verificada da rotina na nuvem.','waiting']};
function backupPanelDate(value){if(!value)return 'Ainda não confirmado';const date=new Date(value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(date):'Ainda não confirmado';}
async function backupPanelLoad(card){
 if(!card?.isConnected||!isRegistrationManager())return;const owner=currentUser?.uid,button=card.querySelector('button'),body=card.querySelector('.backup-health-body');if(card.dataset.busy==='true')return;card.dataset.busy='true';button.disabled=true;
 try{const token=await currentUser.getIdToken(),r=await fetch('/api/manager/backup',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('status');const data=await r.json();if(!card.isConnected||currentUser?.uid!==owner||!isRegistrationManager())return;const [label,message,tone]=backupPanelStates[data.health]||backupPanelStates.unconfirmed;
 card.dataset.tone=tone;card.querySelector('.backup-health-badge').textContent=label;
 body.innerHTML=`<p class="backup-health-message">${esc(message)}</p><dl><div><dt>Última cópia válida</dt><dd>${esc(backupPanelDate(data.lastBackupAt))}</dd></div><div><dt>Integridade conferida</dt><dd>${esc(backupPanelDate(data.lastVerifiedAt))}</dd></div></dl>${data.counts?`<div class="backup-health-counts"><span><strong>${data.counts.firebase}</strong> contas Firebase</span><span><strong>${data.counts.radio}</strong> áudios da rádio</span></div>`:''}${data.health==='running'&&data.progress?.total?`<p>Áudios: ${data.progress.done} de ${data.progress.total}.</p>`:''}<p class="hint">Diário, entre 3h e 4h (Brasília). Retenção de 7 dias. Funciona com seu computador desligado.</p><small>Monitor: ${esc(backupPanelDate(data.receivedAt))}. O indicador alerta se a cópia estiver atrasada após 7h.</small>`;
 }catch{if(card.isConnected&&currentUser?.uid===owner){card.dataset.tone='waiting';card.querySelector('.backup-health-badge').textContent='Consulta indisponível';body.innerHTML='<p>Não foi possível consultar o monitor agora. Confira sua conexão e tente atualizar. Isso não significa que o backup falhou.</p>';}}
 finally{card.dataset.busy='false';button.disabled=false;}
}
const backupPanelAdminBase=adminRender;
adminRender=function(page){backupPanelAdminBase(page);if(!isRegistrationManager())return;const card=document.createElement('section');card.className='card admin-section backup-health';card.dataset.tone='waiting';card.innerHTML='<div class="backup-health-heading"><h2>Backup na nuvem</h2><span class="backup-health-badge" role="status">Conferindo…</span></div><div class="backup-health-body" aria-live="polite"><p>Consultando a última cópia verificada…</p></div><button class="btn ghost full" type="button">Atualizar status</button>';page.querySelector('.church-heading').after(card);card.querySelector('button').onclick=()=>backupPanelLoad(card);backupPanelLoad(card);const timer=setInterval(()=>{if(!card.isConnected||!isRegistrationManager()){clearInterval(timer);return;}if(!document.hidden)backupPanelLoad(card);},60000);};
/* Keep management tasks separate on mobile without changing permissions. */
let adminTaskTab='summary';
const adminTaskBase=adminRender;
adminRender=function(page){adminTaskBase(page);if(!isRegistrationManager())return;const tabs=document.createElement('nav');tabs.className='admin-task-tabs';tabs.setAttribute('aria-label','Áreas da gestão');const groups=[['summary','Resumo'],['people','Pessoas'],['ministries','Ministérios'],['messages','Comunicados']];const sections=[...page.querySelectorAll(':scope > .admin-section')];for(const section of sections){const title=section.querySelector('h2')?.textContent||'';section.dataset.adminTask=title==='Pessoas e acessos'||title==='Pedidos de liderança'?'people':title==='Permissões'||title==='Gestores dos ministérios'?'ministries':title==='Comunicados'?'messages':'summary';}function select(key){adminTaskTab=key;for(const section of sections)section.hidden=section.dataset.adminTask!==key;for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.tab===key));}for(const [key,label]of groups){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.tab=key;b.onclick=()=>select(key);tabs.append(b);}page.querySelector('.church-heading').after(tabs);select(adminTaskTab);};
const serviceHeadingBase=renderService;
renderService=function(){serviceHeadingBase();for(const heading of document.querySelectorAll('#pg-service h2'))if(heading.textContent==='Repertório'&&heading.parentElement.textContent.includes('Reabrir preparação'))heading.textContent='Preparação do repertório';};
/* Mobile reading order: context, clothing, songs, then secondary actions. */
const mobileCultoLayoutBase=renderService;
renderService=function(){mobileCultoLayoutBase();const page=document.getElementById('pg-service'),heading=page.querySelector('.service-heading')||page.querySelector('header'),summary=page.querySelector('.experience-summary'),clothes=page.querySelector('.wardrobe-card');if(clothes&&summary)summary.after(clothes);const tools=page.querySelector('.organized-more');if(tools){const label=tools.querySelector('summary');if(label)label.textContent='Mais opções do culto';}const back=page.querySelector('button');if(back?.textContent.includes('Agenda')){back.setAttribute('aria-label','Voltar para a agenda');back.classList.add('mobile-page-back');}const service=state.services.find(s=>s.id===openSvcId);if(heading&&service?.time&&!heading.querySelector('.mobile-service-time')){const time=document.createElement('p');time.className='mobile-service-time';time.textContent='Horário: '+service.time.replace(':','h');heading.append(time);}};
const mobileLibraryReadingBase=renderBiblioteca;
renderBiblioteca=function(...args){mobileLibraryReadingBase(...args);for(const row of document.querySelectorAll('#pg-biblioteca .song-item')){row.classList.add('mobile-library-row');row.querySelector('.song-meta')?.setAttribute('title','Abrir cifra e informações da música');}};

async function cellsDownloadOriginal(id,button){
 const owner=currentUser?.uid;if(!owner||!cellsAllowed())return mobileNotice('Entre com acesso aprovado às Células.');
 button.disabled=true;try{
  const file=(cellsData?.files||[]).find(f=>f.id===id);if(!file)throw Error('Lição não encontrada.');
  const token=await currentUser.getIdToken(),r=await fetch('/api/celulas/arquivo/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(45000)});
  if(!r.ok)throw Error('Não foi possível abrir o PDF. Confira seu acesso e conexão.');
  const blob=await r.blob();if(currentUser?.uid!==owner)return;
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name||'licao.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch(e){if(currentUser?.uid===owner)mobileNotice(e.message);}finally{button.disabled=false;}
}
