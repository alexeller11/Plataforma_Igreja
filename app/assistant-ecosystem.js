/* Read authorized records in the app, never forward private conversations to a model. */
function aiNormalize(value){return String(value||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();}
const aiBaseContext=aiContext;
aiContext=function(){
 const context=aiBaseContext();
 // Only the displayed educational article, never notes, teacher contacts or inboxes.
 if(churchArea==='ebd'){
  const reader=document.querySelector('.ebd-reader');
  if(reader?.dataset.owner===currentUser?.uid)context.lesson={
   title:reader.querySelector('h1')?.textContent||'',
   text:reader.querySelector('.ebd-lesson-text')?.innerText||reader.querySelector('.ebd-lesson-text')?.textContent||''
  };
 }
 if(churchArea==='devotionals'&&typeof teenView!=='undefined'&&teenView==='today'&&typeof devotionalDay==='number'&&devotionalDay>=0){
  const d=teenDevotions[devotionalDay];
  if(d)context.devotional={day:devotionalDay+1,title:d.title,reading:d.reading,story:d.story||'',text:d.text,reflection:d.reflection,mission:d.mission,prayer:d.prayer};
 }
 if(churchArea==='cells'&&typeof cellsReading==='string'&&cellsReading&&cellsOwner===currentUser?.uid&&cellsAllowed()){
  const file=(cellsData?.files||[]).find(f=>f.id===cellsReading),text=aiCellsText(cellsReading);
  if(file&&text)context.cells={id:file.id,text:text.slice(0,24000),truncated:text.length>24000};
 }
 return context;
};
aiExamples=function(){
 const area=churchArea;
 if(area==='ebd')return ['Como preparo uma aula da EBD?','Explique a lição aberta','Sugira perguntas para discutir esta lição'];
 if(area==='devotionals')return ['Como salvo meu progresso?','Como enviar um pedido de oração?','Como criar um hábito de leitura bíblica?'];
 if(area==='radio')return ['Qual é a programação da rádio hoje?','Como monto a grade da rádio?','Como gravo uma mensagem no app?'];
 if(area==='cells')return ['Resuma a lição de Células aberta','Sugira perguntas para discutir esta lição','Como aplicamos esta lição durante a semana?'];
 if(area==='communication')return ['Quem está na escala da Comunicação domingo?','Quais músicas e roupas para domingo à noite?','Como confirmo que recebi o repertório?'];
 if(area==='sound')return ['Quem está na escala do Som domingo?','Como monto a escala do meu ministério?','Como ativo as notificações?'];
 if(area==='pastoral')return ['Como informo o tema do culto?','Como o tema chega à Comunicação?','Sugira uma reflexão sobre gratidão'];
 if(area==='worship')return ['Quais músicas e roupas para domingo à noite?','Quem está na escala domingo?','Músicas sobre gratidão'];
 return ['Como uso o devocional da Juventude?','Como preparo uma aula da EBD?','Como ouço a Rádio 70x7?','Quais músicas e roupas para domingo à noite?'];
};
function aiQuestionDay(q){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
 const date=new Date(today+'T12:00:00Z');
 if(/amanha/.test(q))date.setUTCDate(date.getUTCDate()+1);
 else if(!/hoje/.test(q)){
  const days=['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
  const target=days.findIndex(d=>q.includes(d));
  date.setUTCDate(date.getUTCDate()+((target<0?0:target)-date.getUTCDay()+7)%7);
 }
 return date.toISOString().slice(0,10);
}
async function aiEcosystemAnswer(question){
 const q=aiNormalize(question),owner=currentUser?.uid;
 const devotion=aiContext().devotional;
 if(devotion&&/qual.*desafio|qual.*leitura|qual.*titulo/.test(q)&&/devocional|lendo|leitura|dia/.test(q))return 'Dia '+devotion.day+' · '+devotion.title+'\n'+(/desafio/.test(q)?'Desafio · '+devotion.mission:/titulo/.test(q)?'': 'Leitura bíblica · '+devotion.reading);

 // EBD permissions are enforced by the existing endpoint; no teacher emails leave it.
 if((/escala.*ebd|ebd.*escala/.test(q)||/professor|professora/.test(q)&&/quem|qual|quando|escala/.test(q)&&!/perguntas|atividade|dinamica|objetivo|explique/.test(q)||/(?:proxima[s]?.*(?:licao|licoes|aula)|(?:qual|quais).*(?:licao|licoes).*(?:domingo|hoje|amanha))/.test(q))&&(/ebd|turma|professor|professora/.test(q)||churchArea==='ebd')){
  const group=/adolesc/.test(q)?'adolescentes':/jovens/.test(q)?'jovens':/adult/.test(q)?'adultos':typeof ebdGroup==='string'?ebdGroup:'';
  if(!group)return 'Qual turma da EBD: Adultos, Jovens ou Adolescentes? Abra a turma e pergunte novamente.';
  try{
   const data=await ebdApi(group);if(currentUser?.uid!==owner)return '';
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
   const reader=churchArea==='ebd'?document.querySelector('.ebd-reader'):null;
   const selected=/desta|dessa|aberta/.test(q)&&reader?.dataset.owner===owner?reader.dataset.date:/domingo|hoje|amanha/.test(q)?aiQuestionDay(q):null;
   const lessons=(data.lessons||[]).filter(l=>selected?l.date===selected:l.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
   if(!lessons.length)return 'Não encontrei lições cadastradas para essa turma e período.';
   return 'EBD · '+ebdClasses[group]+'\n'+lessons.map(l=>fmtDate(l.date).full+' · '+l.title+'\nProfessor: '+((data.schedule||[]).find(s=>s.date===l.date)?.teacher||'a definir')).join('\n\n');
  }catch{return 'Não consegui consultar essa turma. Abra a EBD para conferir sua permissão e conexão.';}
 }
 if(/radio|70.?7/.test(q)&&/qual.*program|program.*hoje|tocando agora|no ar/.test(q)){
  try{
   const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
   const token=await currentUser.getIdToken();
   const response=await fetch('/api/radio/state?date='+day,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000),cache:'no-store'});
   if(!response.ok)throw Error();const data=await response.json();if(currentUser?.uid!==owner)return '';
   const blocks=data.blocks||[];
   if(!blocks.length)return 'Não encontrei blocos de programação para hoje. Abra a Rádio 70x7 para conferir a programação publicada.';
   return 'Rádio 70x7 · '+fmtDate(data.programDate||day).full+'\n'+blocks.slice(0,20).map(b=>new Date(Math.max(0,Number(b.start)||0)*1000).toISOString().slice(11,16)+' · '+String(b.name||'Bloco')).join('\n')+(data.repeat?'\nProgramação em repetição.':'');
  }catch{return 'Não consegui consultar a programação agora. Abra a Rádio 70x7 e tente novamente com conexão.';}
 }
 // Sensitive data is intentionally not a source for this assistant, even for managers.
 if(/(leia|mostre|liste|quais|quem).*(pedido[s]? de oracao|desabafo|mensagen[s]? privada|email[s]?|telefone[s]?)/.test(q))return 'Não consulto conversas privadas, pedidos de oração, desabafos ou contatos. Use a área autorizada do app para acessar suas mensagens.';
 return null;
}

function aiCellsText(id){
 const html=cellsSavedText(id);if(!html)return '';const box=document.createElement('div');box.innerHTML=html;
 if(box.querySelector('.hint'))return '';return (box.innerText||box.textContent||'').trim();
}
async function aiPrepareCells(){
 if(churchArea!=='cells'||!cellsReading)return;
 const owner=currentUser?.uid,id=cellsReading;if(!owner||!cellsAllowed())throw Error('Seu acesso às Células precisa estar aprovado.');
 // Refresh authorization even when the selected PDF has already been cached offline.
 const data=await cellsApi('GET');if(currentUser?.uid!==owner)throw Error('A conta foi alterada.');
 if(!(data.files||[]).some(f=>f.id===id))throw Error('Essa lição não está mais disponível.');
 cellsData=data;cellsOwner=owner;
 if(!cellsSavedText(id))await cellsPrepare(id);
 if(currentUser?.uid!==owner||cellsReading!==id||churchArea!=='cells')throw Error('A lição ou a conta foi alterada. Pergunte novamente.');
 if(!aiCellsText(id))throw Error('Este PDF não tem texto extraível; pode ser uma imagem digitalizada. Abra o original. A IA não recebeu conteúdo para analisar.');
}
