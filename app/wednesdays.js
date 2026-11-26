/* Only creates missing Wednesdays for the supplied Nov/Dec 2026 schedule. */
function wednesdayPlan(){
 const items=[];
 for(const roster of ministryRoster)for(const sunday of roster.dates){
  const sources=state.services.filter(s=>s.date===sunday&&['Domingo Manhã','Domingo Noite'].includes(s.type));
  if(!sources.length)throw Error('Domingo não encontrado: '+sunday);
  const source=sources.find(s=>s.type==='Domingo Noite')||sources[0],ids=source.groupIds||[source.groupId];
  if(sources.some(s=>JSON.stringify([...(s.groupIds||[s.groupId])].sort())!==JSON.stringify([...ids].sort())))throw Error('Os grupos da manhã e da noite são diferentes em '+sunday+'. Confira antes de aplicar.');
  const date=new Date(sunday+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+3);const iso=date.toISOString().slice(0,10);
  const existing=state.services.filter(s=>s.date===iso&&ministryNormalize(s.type).startsWith('quarta'));
  if(existing.length>1)throw Error('Há quartas duplicadas em '+iso);
  if(existing.length){if(JSON.stringify([...(existing[0].groupIds||[existing[0].groupId])].sort())!==JSON.stringify([...ids].sort()))throw Error('A quarta '+iso+' já tem outra equipe. Nenhum dado foi alterado.');continue;}
  items.push({source:cloneData(source),service:{id:'escala-'+iso+'-quarta',date:iso,type:'Quarta',time:'19:30',notes:'Culto às 19h30.',songIds:[],groupId:source.groupId,groupIds:cloneData(ids),members:cloneData(serviceMembers(source)),memberStatus:{},scheduleRevision:'quartas-nov-dez-2026-v1'}});
 }
 return items.sort((a,b)=>a.service.date.localeCompare(b.service.date));
}
function wednesdayOpen(){if(!isRegistrationManager())return;try{const plan=wednesdayPlan();flowSheet('Escalas de quarta-feira',`<p class="hint">Mesmo grupo do domingo anterior, às 19h30. Somente quartas ausentes de novembro e dezembro de 2026 serão criadas. Repertórios e confirmações existentes serão mantidos.</p>${plan.map(({source,service})=>`<p class="card">${esc(fmtDate(service.date).full)} · 19h30<br><strong>${esc(state.groups.find(g=>g.id===service.groupId)?.name||'Equipe do domingo')}</strong><br><small>Domingo de origem: ${esc(fmtDate(source.date).full)}</small></p>`).join('')}<p>${plan.length} quarta(s) para acrescentar.</p>${plan.length?'<button id="wednesdayApply" class="btn p full" onclick="wednesdayApply()">Acrescentar quartas à escala</button>':'<p class="hint">As quartas já estão cadastradas.</p>'}`);}catch(error){mobileNotice(error.message);}}
async function wednesdayApply(){if(!isRegistrationManager())return mobileNotice('Entre como gestor e conecte-se para aplicar.');const button=document.getElementById('wednesdayApply');if(!button||button.disabled)return;button.disabled=true;try{const plan=wednesdayPlan();await db.runTransaction(async tx=>{for(const {source,service}of plan){const origin=await tx.get(db.collection('services').doc(source.id));if(!origin.exists||!ministrySameRecord(origin.data(),source))throw Error('O domingo mudou. Reabra a conferência.');const target=await tx.get(db.collection('services').doc(service.id));if(target.exists)throw Error('Uma quarta já foi criada. Reabra a conferência.');}for(const {service}of plan){const {id,...data}=service;tx.set(db.collection('services').doc(id),{...data,updatedAt:({__louvorServerTimestamp:true})});}});for(const {service}of plan)if(!state.services.some(s=>s.id===service.id))state.services.push(service);if(window.webPushQueue)for(const item of plan)webPushQueue(item.service.id,'scale');closeModal();go('cultos');mobileNotice(plan.length+' quartas acrescentadas às 19h30.');}catch(error){mobileNotice(error.message);}finally{if(button.isConnected)button.disabled=false;}}
const wednesdayAccountBase=mobileAccount;
mobileAccount=function(){wednesdayAccountBase();if(isRegistrationManager())document.querySelector('#pg-conta .mobile-menu')?.insertAdjacentHTML('beforeend','<button onclick="wednesdayOpen()">Conferir quartas · nov/dez <span>›</span></button>');};
if(appReady)rerender();
