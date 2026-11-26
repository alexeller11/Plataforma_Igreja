/* Compact navigation without changing service data or stage gestures. */
let organizedCultosTab='mine',organizedLibraryFilters=false;
renderCultos=function(){
 const page=document.getElementById('pg-cultos'),future=state.services.filter(s=>s.date>=todayISO()).sort((a,b)=>a.date.localeCompare(b.date)||a.type.localeCompare(b.type)),past=state.services.filter(s=>s.date<todayISO()).sort((a,b)=>b.date.localeCompare(a.date)),pending=future.reduce((n,s)=>n+(s.swapRequests||[]).filter(r=>r.status==='open').length,0);
 page.innerHTML=`<h2>Cultos</h2><div class="organized-tabs" role="group" aria-label="Visualização de cultos">${[['mine','Minhas escalas'],['next','Próximos cultos'],['past','Histórico']].map(([id,label])=>`<button aria-pressed="${organizedCultosTab===id}" onclick="organizedCultosTab='${id}';renderCultos()">${label}</button>`).join('')}</div><details class="card organized-swaps"><summary>Trocas da equipe <span class="badge">${pending?pending+' pendente(s)':'Sem pendências'}</span></summary>${flowSwapList(future)}</details><section id="organizedCultosList">${organizedCultosTab==='mine'?ministryCalendar():(organizedCultosTab==='past'?past:future).map(s=>svcCard(s,fmtDate(s.date),organizedCultosTab==='past')).join('')||'<div class="empty">Nenhum culto neste período.</div>'}</section>`;
};
function organizedSection(title,className){const el=document.createElement('details');el.className='card organized-section '+className;const summary=document.createElement('summary');summary.textContent=title;el.append(summary);return el;}
const organizedServiceBase=renderService;
renderService=function(){
 organizedServiceBase();const page=document.getElementById('pg-service'),service=state.services.find(s=>s.id===openSvcId);if(!service)return;
 const roster=page.querySelector('.scale-list')?.closest('.card'),checklist=page.querySelector('.ready-list')?.closest('.card'),flow=page.querySelector('.flow-scale'),approval=page.querySelector('.flow-approval'),tools=page.querySelector('.mobile-service-tools');
 const team=organizedSection(PRESENCE_ON?'Equipe e confirmações':'Equipe','organized-team'),more=organizedSection('Mais opções do culto','organized-more'),prep=organizedSection('Preparação e conferência','organized-prep');
 if(roster){const members=serviceMembers(service),confirmed=members.filter(m=>memberStatus(service,m)==='confirmed').length;team.querySelector('summary').textContent=PRESENCE_ON?`Equipe e confirmações · ${confirmed}/${members.length}`:`Equipe · ${members.length}`;team.append(roster);}
 if(flow)team.append(flow);
 if(checklist)prep.append(checklist);if(approval)prep.append(approval);
 if(tools){for(const b of [...tools.querySelectorAll('button')])if((b.getAttribute('onclick')||'').startsWith('mobileDuplicate('))more.append(b);prep.append(tools);}
 const menuActions=['exportSetlist(','pdfSetlist(','shareSetlist(','modalEditCulto(','delSvc('];
 for(const button of [...page.querySelectorAll('button')])if(menuActions.some(action=>(button.getAttribute('onclick')||'').startsWith(action)))more.append(button);
 const songs=[...page.querySelectorAll('.song-item')],heading=document.createElement('h2');heading.className='organized-repertoire-title';heading.textContent='Músicas do culto';
 const anchor=songs[0]||page.querySelector('.empty');if(anchor)anchor.before(heading);
 for(const song of songs){const actions=song.querySelector('.song-acts');if(!actions)continue;const secondary=organizedSection('Organizar música','organized-song-more');secondary.classList.remove('card');for(const b of [...actions.querySelectorAll('button')]){const action=b.getAttribute('onclick')||'';if(action.startsWith('moveSvc(')||action.startsWith('rmFromSvc(')){b.setAttribute('aria-label',action.startsWith('rmFromSvc(')?'Remover música do culto':action.endsWith(',-1)')?'Mover música para cima':'Mover música para baixo');secondary.append(b);}}actions.querySelectorAll('.move-btn').forEach(el=>el.remove());if(secondary.querySelector('button'))song.append(secondary);}
 if(team.children.length>1)page.append(team);if(prep.children.length>1)page.append(prep);if(more.children.length>1)page.append(more);
};
const organizedLibraryBase=renderBiblioteca;
renderBiblioteca=function(...args){
 const oldInput=document.querySelector('#pg-biblioteca .search-w input'),keepCursor=oldInput===document.activeElement&&(args[0]===undefined||oldInput.value===args[0]),oldStart=oldInput?.selectionStart,oldEnd=oldInput?.selectionEnd;
 organizedLibraryBase(...args);const page=document.getElementById('pg-biblioteca'),search=page.querySelector('.search-w'),tools=page.querySelector('.mobile-library-tools'),chips=[...page.querySelectorAll('.key-chips')],stats=page.querySelector('.library-overview'),assistant=page.querySelector('.assistant-library');
 if(!search)return;const input=search.querySelector('input'),focused=document.activeElement===input,start=input?.selectionStart,end=input?.selectionEnd;const filter=organizedSection('Filtros e estatísticas','organized-filters');filter.open=organizedLibraryFilters;filter.addEventListener('toggle',()=>{organizedLibraryFilters=filter.open;});if(tools)filter.append(tools);chips.forEach(el=>filter.append(el));if(stats)filter.append(stats);search.after(filter);if(assistant){assistant.classList.add('organized-theme-search');filter.after(assistant);}page.querySelector('h2')?.after(search);if(focused){input.focus({preventScroll:true});input.setSelectionRange(keepCursor?oldStart:start,keepCursor?oldEnd:end);}
};
const organizedApresBase=apresRender;
apresRender=function(...args){organizedApresBase(...args);document.getElementById('apresCounter').textContent=`Música ${apresSongIdx+1} de ${apresSongs.length}`;};
if(appReady)rerender();
