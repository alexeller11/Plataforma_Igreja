/* Repertoire assistant: suggestions refer only to existing song IDs. */
const assistantTopics={gratidao:['gratidao','grato','grata','agradeco','agradecer','agradecimento','obrigado'],comunhao:['comunhao','ceia','pao','vinho','irmaos','unidos','comunidade'],espirito:['espirito santo','consolador','espirito de deus','sopro'],esperanca:['esperanca','confiar','confio','promessa','fidelidade','fe'],perdao:['perdao','perdoa','perdoar','arrependimento','misericordia'],amor:['amor','amar','amou','amado'],adoracao:['adoracao','adorar','adoramos','louvor','louvamos','exaltar'],ressurreicao:['ressurreicao','ressuscitou','vive','vitoria sobre a morte'],cruz:['cruz','calvario','sangue','sacrificio'],paz:['paz','descanso','descansar','ansiedade']};
let assistantBusy=false,assistantQuery='',assistantResults=[],assistantMode='',assistantMessage='';
function assistantNormalize(text){return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();}
function assistantText(song){return String(song.chordpro||'').split('\n').filter(line=>!isChordLine(line)).join('\n').replace(/\[[^\]]*\]|\{[^}]*\}/g,'').replace(/[\u200b-\u200d\ufeff]/g,'').trim();}
function assistantTerms(query){const normalized=assistantNormalize(query),stop=new Set('uma umas um uns musica musicas cancoes cancao louvor louvores quero queremos sugira sugere sugestao preciso sobre fale fala falem assunto tema que de do da dos das para ao no na nos nas por e a o os as em qual quais com tenha tem encontrar mostre me favor pessoal tres duas duas gostaria cantamos ultima vez quando'.split(' '));const terms=normalized.split(' ').filter(w=>w.length>2&&!stop.has(w));for(const [topic,words]of Object.entries(assistantTopics))if(normalized.includes(topic)||words.some(w=>(' '+normalized+' ').includes(' '+w+' ')))terms.push(...words);return [...new Set(terms)].filter(term=>!normalized.includes('espirito santo')||!['espirito','santo'].includes(term));}
function assistantLocal(query){const terms=assistantTerms(query);if(!terms.length)return[];return state.songs.map(song=>{const title=assistantNormalize(song.title+' '+(song.artist||'')),tags=assistantNormalize((song.tags||[]).join(' ')),lyrics=assistantNormalize(assistantText(song));const has=(text,term)=>(' '+text+' ').includes(' '+term+' ');const matched=terms.filter(term=>has(title,term)||has(tags,term)||has(lyrics,term)),score=matched.reduce((sum,term)=>sum+(has(tags,term)?5:0)+(has(title,term)?4:0)+(has(lyrics,term)?1:0),0);return{id:song.id,score,reason:matched.length?'Encontrei no título, nas tags ou na letra: '+matched.slice(0,4).join(', ')+'.':''};}).filter(row=>row.score>0).sort((a,b)=>b.score-a.score||String(byId(a.id)?.title).localeCompare(String(byId(b.id)?.title),'pt'));}
function assistantCatalogue(query){const ranked=assistantLocal(query).map(x=>x.id),songs=[...state.songs].sort((a,b)=>String(a.title).localeCompare(String(b.title),'pt'));return [...new Set([...ranked,...songs.map(s=>s.id)])].slice(0,40).map(id=>{const s=byId(id),text=assistantText(s);return{id:s.id,title:s.title,artist:s.artist||'',tags:s.tags||[],text:text.length>2200?text.slice(0,1600)+'\n'+text.slice(-600):text};});}
function assistantResultCards(){return assistantResults.map(result=>{const song=byId(result.id);if(!song)return '';const last=state.services.filter(s=>s.date<=todayISO()&&(s.songIds||[]).includes(song.id)).sort((a,b)=>b.date.localeCompare(a.date))[0];return `<article class="card assistant-result"><h3>${esc(song.title)}</h3><p class="hint">${esc(song.artist||'Artista não informado')} · Tom ${esc(song.key||'não informado')}</p><p>${esc(result.reason||'Sugestão pelo conteúdo cadastrado.')}</p>${last?`<p class="hint">Último uso registrado: ${esc(fmtDate(last.date).full)}</p>`:''}<button class="btn p full" onclick="openSongModal(${jsArg(song.id)})">Abrir cifra</button></article>`;}).join('');}
function assistantOpen(query){if(!currentUser)return modalAccount();if(typeof query==='string')assistantQuery=query;flowSheet('Assistente do repertório',`<p class="hint">Encontre músicas cadastradas por assunto. A IA sugere; você confere a letra antes de escolher.</p><form onsubmit="event.preventDefault();assistantSearch(true)"><div class="field"><label for="assistantQuestion">Que assunto você procura?</label><input id="assistantQuestion" maxlength="350" placeholder="Uma música que fale de gratidão" value="${esc(assistantQuery)}" oninput="assistantQuery=this.value"></div><div class="assistant-examples">${['Gratidão','Espírito Santo','Comunhão','Fé e esperança'].map(topic=>`<button class="btn ghost sm" type="button" onclick="assistantExample(${jsArg(topic)})">${esc(topic)}</button>`).join('')}</div><div class="assistant-actions"><button class="btn p" type="submit" ${assistantBusy?'disabled':''}>${assistantBusy?'Consultando…':'Consultar IA'}</button><button class="btn ghost" type="button" onclick="assistantSearch(false)" ${assistantBusy?'disabled':''}>Buscar sem IA</button></div></form><p class="hint">A consulta à IA envia sua pergunta, título, tags e trechos das cifras analisadas. Não envia contatos ou dados da equipe. Se a cota diária gratuita acabar, use a busca sem IA.</p><div id="assistantOutput" aria-live="polite"><p class="hint" role="status">${esc(assistantMessage||'Pergunte por um tema ou toque em um dos exemplos.')}</p>${assistantResultCards()}</div>`);}
function assistantExample(topic){assistantQuery=topic;document.getElementById('assistantQuestion').value=topic;assistantSearch(true);}
function assistantRenderOutput(){const output=document.getElementById('assistantOutput');if(output)output.innerHTML=`<p class="hint" role="status">${esc(assistantMessage)}</p>${assistantResultCards()}`;}
async function assistantSearch(useAi){if(assistantBusy)return;if(!currentUser)return modalAccount();const input=document.getElementById('assistantQuestion'),query=input?.value.trim()||assistantQuery.trim();if(!query)return mobileNotice('Digite o assunto que você procura.');assistantQuery=query;if(!state.songs.length){assistantResults=[];assistantMessage='Cadastre músicas para consultar o repertório.';assistantRenderOutput();return;}assistantBusy=true;assistantResults=[];assistantMessage='Consultando o repertório…';assistantRenderOutput();const buttons=[...document.querySelectorAll('.assistant-actions button,.assistant-examples button')];buttons.forEach(b=>b.disabled=true);const owner=currentUser.uid;let serviceMessage='';try{if(!useAi||!navigator.onLine){assistantResults=assistantLocal(query).slice(0,8);assistantMode='local';assistantMessage=(navigator.onLine?'Busca local por palavras e temas.':'Sem conexão: busca local no repertório carregado.')+(assistantResults.length?' Encontrei '+assistantResults.length+' música(s).':' Não encontrei correspondência no conteúdo cadastrado. Tente outro assunto.');}else{const songs=assistantCatalogue(query),token=await currentUser.getIdToken();const response=await fetch('/api/repertoire-assistant',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({query,songs}),signal:AbortSignal.timeout(45000)});const data=await response.json();if(!response.ok){serviceMessage=typeof data.error==='string'?data.error:'';throw Error('unavailable');}if(!Array.isArray(data.results))throw Error('A IA não retornou sugestões válidas.');const allowed=new Set(songs.map(s=>s.id));assistantResults=data.results.filter(r=>allowed.has(r.id)&&byId(r.id)).slice(0,8).map(r=>({id:r.id,reason:String(r.reason||'Sugestão da IA pelo conteúdo cadastrado.')}));assistantMode='ai';assistantMessage=(assistantResults.length?'Sugestões da IA para você conferir.':'A IA não encontrou uma música adequada nesta consulta.')+' '+songs.length+' de '+state.songs.length+' música(s) analisadas.';}}catch(error){assistantResults=assistantLocal(query).slice(0,8);assistantMode='local';assistantMessage=(serviceMessage||'IA indisponível nesta consulta.')+' Mostrando busca local por palavras e temas.'+(assistantResults.length?'':' Não encontrei correspondência; tente outro tema.');}finally{if(currentUser?.uid!==owner){assistantResults=[];assistantMessage='';assistantQuery='';}else if(assistantQuery!==query){assistantResults=[];assistantMessage='A pergunta foi alterada. Consulte novamente para ver resultados desse assunto.';}assistantBusy=false;buttons.forEach(b=>{if(b.isConnected)b.disabled=false;});assistantRenderOutput();}}
const assistantHomeBase=mobileHome;
mobileHome=function(){assistantHomeBase();document.querySelector('#pg-inicio .mobile-hero')?.insertAdjacentHTML('afterend','<section class="card assistant-entry"><h2>Qual música combina com o tema?</h2><p class="hint">Consulte as músicas do nosso repertório por assunto.</p><button class="btn ghost full" onclick="assistantOpen()">Perguntar ao repertório</button></section>');};
const assistantLibraryBase=renderBiblioteca;
renderBiblioteca=function(...args){assistantLibraryBase(...args);document.getElementById('pg-biblioteca').insertAdjacentHTML('afterbegin','<button class="btn ghost full assistant-library" onclick="assistantOpen()">Encontrar músicas por tema</button>');};

/* Ajuste 38: assistente IA geral, aberto pelo botão ✦ IA fixo no topo (em todas as telas).
   Servidor: /api/assistente (Gemini gratuito, com a IA da Cloudflare de reserva). Sem resposta da IA,
   cai na busca local por palavras. Sugere só músicas cadastradas; quem decide e salva é a pessoa. */
let aiBusy=false,aiDraftQuestion='',aiReply=null,aiError='';
function aiContext(){const ctx={screen:churchArea==='worship'?route:churchArea};
 if(churchArea==='worship'&&route==='service'&&openSvcId){const s=state.services.find(x=>x.id===openSvcId);if(s){const p=s.pastoral||{};ctx.service={title:s.title||s.type,date:s.date,theme:p.theme||'',verse:p.verse||'',note:p.note||'',songs:serviceSongs(s).map(x=>x.title)};}}
 return ctx;}
/* Ajuste 42: as músicas que mais combinam com a pergunta (busca local) vão primeiro; a IA reserva só lê as 40 primeiras. */
function aiCatalogue(q){const ranked=q?assistantLocal(q).map(x=>x.id):[],order=new Map(ranked.map((id,i)=>[id,i]));
 return [...state.songs].sort((a,b)=>(order.has(a.id)?order.get(a.id):1e6)-(order.has(b.id)?order.get(b.id):1e6)).slice(0,600).map(s=>({id:s.id,title:s.title,artist:s.artist||'',tags:s.tags||[],text:assistantText(s).replace(/\s+/g,' ').slice(0,500)}));}
function aiExamples(){const s=aiContext().service;return s?[`Monte um repertório para este culto${s.theme?' com o tema "'+s.theme+'"':''}`,'Sugira uma música de abertura','Que música combina para a ceia?']:['Músicas sobre gratidão','Músicas sobre o Espírito Santo','Como ativo as notificações?','Como monto a escala do meu ministério?'];}
function aiOpen(q){if(!currentUser)return modalAccount();if(typeof q==='string'){aiDraftQuestion=q;aiReply=null;aiError='';}
 const s=aiContext().service;
 flowSheet('✦ Assistente IA',`<p class="hint">${s?'Você está no culto '+esc(s.title)+' de '+esc(fmtDate(s.date).full)+'. Peça músicas ou um repertório completo.':'Pergunte sobre as músicas do repertório, peça um repertório ou tire dúvidas sobre o app.'}</p><form onsubmit="event.preventDefault();aiAsk()"><div class="field"><label for="aiQuestionInput">Sua pergunta</label><textarea id="aiQuestionInput" rows="3" maxlength="500" oninput="aiDraftQuestion=this.value" placeholder="Ex.: músicas sobre fé para domingo à noite">${esc(aiDraftQuestion)}</textarea></div><div class="assistant-examples">${aiExamples().map(t=>`<button class="btn ghost sm" type="button" onclick="aiDraftQuestion=${jsArg(t)};document.getElementById('aiQuestionInput').value=aiDraftQuestion;aiAsk()">${esc(t)}</button>`).join('')}</div><button class="btn p full" type="submit" id="aiSend"${aiBusy?' disabled':''}>${aiBusy?'Pensando…':'Perguntar'}</button></form><div id="aiOutput" aria-live="polite">${aiOutputHtml()}</div><p class="hint ai-privacy">Vão para a IA (Google Gemini, plano gratuito): sua pergunta, o culto aberto e os títulos e trechos das músicas. Não vão contatos nem dados da equipe. A IA sugere; você confere antes de usar.</p>`);}
function aiOutputHtml(){if(aiBusy)return '<p class="hint" role="status">Pensando…</p>';if(aiError)return `<p class="hint" role="alert">${esc(aiError)}</p>`;if(!aiReply)return '';
 const cards=aiReply.songs.map(r=>{const s=byId(r.id);if(!s)return '';return `<article class="card assistant-result">${r.part?`<div class="home-section-label">${esc(r.part)}</div>`:''}<h3>${esc(s.title)}</h3><p class="hint">${esc(s.artist||'Artista não informado')} · Tom ${esc(s.key||'não informado')}</p>${r.reason?`<p>${esc(r.reason)}</p>`:''}<button class="btn ghost full" type="button" onclick="openSongModal(${jsArg(s.id)})">Abrir cifra</button></article>`;}).join('');
 return `${aiReply.answer?`<div class="card ai-answer">${esc(aiReply.answer).replace(/\n/g,'<br>')}</div>`:''}${cards}${aiReply.model==='reserva'?'<p class="hint">Resposta da IA reserva: o Gemini não respondeu agora.</p>':aiReply.model==='local'?'<p class="hint">Busca sem IA, por palavras.</p>':''}${!aiReply.answer&&!cards?'<p class="hint">Não encontrei nada para essa pergunta. Tente com outras palavras.</p>':''}`;}
function aiRender(){const o=document.getElementById('aiOutput');if(o)o.innerHTML=aiOutputHtml();const b=document.getElementById('aiSend');if(b){b.disabled=aiBusy;b.textContent=aiBusy?'Pensando…':'Perguntar';}}
async function aiAsk(){if(aiBusy||!currentUser)return;const input=document.getElementById('aiQuestionInput');if(input)aiDraftQuestion=input.value;const q=String(aiDraftQuestion||'').trim();if(!q)return mobileNotice('Escreva sua pergunta.');
 aiBusy=true;aiError='';aiReply=null;aiRender();const owner=currentUser.uid;
 try{const serviceAnswer=aiServiceAnswer(q);if(serviceAnswer!==null){aiReply={answer:serviceAnswer,songs:[],model:'dados'};return;}const scaleAnswer=await aiScaleAnswer(q);if(scaleAnswer!==null){aiReply={answer:scaleAnswer,songs:[],model:'dados'};return;}if(!navigator.onLine)throw Error('Sem internet.');const token=await currentUser.getIdToken();
  const r=await fetch('/api/assistente',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({question:q,context:aiContext(),songs:aiCatalogue(q)}),signal:AbortSignal.timeout(50000)});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw Error((data.error||'A IA não respondeu.')+(data.geminiProblem?' Detalhe: '+data.geminiProblem:''));
  if(currentUser?.uid!==owner)return;aiReply={answer:String(data.answer||''),songs:(Array.isArray(data.songs)?data.songs:[]).filter(x=>byId(x.id)),model:data.model};}
 catch(err){const local=(()=>{try{return assistantLocal(q).slice(0,8);}catch{return [];}})(),msg=err?.name==='TimeoutError'?'A IA demorou demais.':err?.message||'A IA não respondeu.';
  if(local.length){aiReply={answer:msg+' Veja o que encontrei sem IA:',songs:local,model:'local'};}else aiError=msg+' Tente de novo daqui a pouco.';}
 finally{aiBusy=false;aiRender();}}
assistantOpen=function(query){aiOpen(typeof query==='string'?query:aiDraftQuestion);};
function aiTopButton(){const bar=document.querySelector('.topbar');if(!bar||document.getElementById('aiTopBtn'))return;const b=document.createElement('button');b.id='aiTopBtn';b.type='button';b.className='ai-top-btn';b.setAttribute('aria-label','Abrir o assistente IA');b.innerHTML='<span aria-hidden="true">✦</span> IA';b.onclick=()=>aiOpen();const acc=document.getElementById('accountBtn');if(acc&&acc.parentElement)acc.before(b);else bar.append(b);}
const aiRerenderBase=rerender;
rerender=function(...args){const r=aiRerenderBase(...args);aiTopButton();return r;};
aiTopButton();
if(appReady)rerender();

async function aiScaleAnswer(question){
 const q=question.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 if(!/escala|escalad/.test(q)||!/domingo/.test(q))return null;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
 const date=new Date(today+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+(7-date.getUTCDay())%7);
 const sunday=date.toISOString().slice(0,10);
 let services=state.services.filter(s=>s.date===sunday&&!s.archived);
 if(/noite/.test(q))services=services.filter(s=>parseInt(s.time||'0')>=12);
 if(/manha/.test(q))services=services.filter(s=>parseInt(s.time||'0')<12);
 if(!services.length)return 'Não encontrei culto cadastrado para domingo, '+fmtDate(sunday).full+'.';
 const communication=/comunicacao|storymaker|fotografia|datashow/.test(q);
 let doc;
 if(communication){try{doc=await ministryApi('comunicacao');}catch{return 'Não consegui consultar a escala de Comunicação agora. Confira sua conexão e tente novamente.';}}
 return services.map(service=>{
   const heading=(service.title||service.type||'Culto')+' · '+churchServiceWhen(service);
   if(communication){const slots=doc.scales?.[service.id]||{};return heading+'\n'+doc.roles.map(role=>role+' · '+((slots[role]||[]).join(', ')||'A definir')).join('\n');}
   const members=serviceMembers(service);
   return heading+'\n'+(members.length?members.map(m=>(ROLE_LABEL[m.role]||m.role||'Integrante')+' · '+m.name).join('\n'):'A escala do Louvor ainda está sem integrantes.');
 }).join('\n\n');
}

function aiServiceAnswer(question){
 const q=question.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const clothes=/roupa|paleta|vestir|cores/.test(q), songs=/quais.*music|que.*music|repertorio.*(domingo|culto)|tocaremos|vamos tocar/.test(q);
 if(!clothes&&!songs)return null;
 if(songs&&!clothes&&!/domingo|hoje|culto|tocaremos|vamos tocar/.test(q))return null;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
 let services=[];
 if(!/domingo|hoje/.test(q)&&route==='service'&&openSvcId)services=state.services.filter(s=>s.id===openSvcId);
 else{
   const date=new Date(today+'T12:00:00Z');
   if(!/hoje/.test(q))date.setUTCDate(date.getUTCDate()+(7-date.getUTCDay())%7);
   const day=date.toISOString().slice(0,10);
   services=state.services.filter(s=>s.date===day&&!s.archived);
   if(!services.length)return 'Não encontrei culto cadastrado para '+fmtDate(day).full+'.';
 }
 if(/noite/.test(q))services=services.filter(s=>parseInt(s.time||'0')>=12||/noite/i.test(s.type||''));
 else if(/manha/.test(q))services=services.filter(s=>parseInt(s.time||'0')<12&&!/noite/i.test(s.type||''));
 else if(clothes&&services.length>1){const evening=services.filter(s=>parseInt(s.time||'0')>=12||/noite/i.test(s.type||''));if(evening.length)services=evening;}
 if(!services.length)return 'Não encontrei culto cadastrado para esse período.';
 return services.map(service=>{
   const lines=[(service.title||service.type||'Culto')+' · '+churchServiceWhen(service)];
   if(songs){const list=serviceSongs(service);lines.push('Músicas'+(list.length?'\n'+list.map((song,i)=>(i+1)+'. '+song.title).join('\n'):' · Repertório ainda não cadastrado.'));}
   if(clothes){const colors=wardrobeColors(service);lines.push('Roupas · '+(colors.length?colors.map(c=>c.name).join(', '):'Paleta ainda não definida.'));if(service.wardrobe?.note)lines.push('Orientação · '+service.wardrobe.note);}
   return lines.join('\n');
 }).join('\n\n');
}
