/* IEBI radio: persistent cloud library, daily UTC-03 schedule, local 48h audio cache. */
(function(){
 let data=null,live=null,day=radioToday(),draft=[],repeat=false,version=0,dirty=false,busy=false,playing=false,activeId='',blobUrl='',sequence=0,clockOffset=0,loadedOwner='',internalPause=false,inGap=false;
 window.radioUpdateBusy=()=>!!pendingDay||playing||busy||dirty||voice.pending||voice.saving||!!voice.blob||voice.recorder?.state==='recording';
 const audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.id='radioAudio';
 const player=document.createElement('aside');player.id='radioPlayer';player.hidden=true;player.setAttribute('aria-label','Player da Rádio 70x7');player.innerHTML='<div><strong>Rádio 70x7</strong><span id="radioNow"></span><button type="button" class="btn ghost sm" onclick="radioStop()">Parar</button></div>';player.append(audio);document.body.append(player);
 function radioToday(){return new Date(Date.now()-10800000).toISOString().slice(0,10);}
 const dateBase=date=>Date.parse(date+'T00:00:00-03:00');
 const timeLabel=s=>new Date(Math.round(s)*1000).toISOString().slice(11,19);
 function timeSeconds(value){const p=value.split(':').map(Number);return p[0]*3600+p[1]*60+(p[2]||0);}
 function flash(text){const editor=document.getElementById('radioBlockDialog');if(editor?.open){let status=editor.querySelector('#radioBlockStatus');if(!status){status=document.createElement('p');status.id='radioBlockStatus';status.setAttribute('role','status');status.className='radio-status';editor.querySelector('#radioBlockForm').append(status);}status.textContent=text;}const el=document.getElementById('radioStatus');if(el)el.textContent=text;if(typeof mobileNotice==='function')mobileNotice(text);}
 async function api(kind,method='GET',body,headers={},signal){const user=currentUser;if(!user)throw Error('Entre na sua conta.');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),method==='POST'?120000:45000),cancel=()=>controller.abort();signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)controller.abort();try{const token=await user.getIdToken(),r=await fetch('/api/radio/'+kind,{method,headers:{Authorization:'Bearer '+token,...headers},body,cache:'no-store',signal:controller.signal});if(currentUser?.uid!==user.uid)throw Error('A conta foi alterada.');if(!r.ok){let msg;try{msg=(await r.json()).error;}catch{}throw Error(msg||'Serviço indisponível.');}return r;}finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}}
 async function state(date,signal){const begin=Date.now(),result=await(await api('state?date='+date,'GET',undefined,{},signal)).json();if(!signal?.aborted)clockOffset=result.serverNow-(begin+Date.now())/2;return result;}
 function onAir(program,tracks,date,now=Date.now()+clockOffset,loop=false,grid=[]){let seconds=(now-dateBase(date))/1000;if(loop&&program.length){const first=grid.length?grid[0].start:program[0].start,last=program.at(-1),end=grid.length?grid.at(-1).start+grid.at(-1).duration:last.start+(tracks.find(t=>t.id===last.trackId)?.duration||0),length=end-first;if(seconds>=first&&length>0)seconds=first+(seconds-first)%length;}for(const item of program){const track=tracks.find(t=>t.id===item.trackId);if(track&&seconds>=item.start&&seconds<item.start+track.duration)return {track,offset:seconds-item.start,end:item.start+track.duration};}return null;}
 window.radioOpen=function(){churchOpen('radio');};
 // Only a validated response can replace the currently loaded day and its draft.
 let pendingDay=null;
 function showDayLoad(){
  const input=document.getElementById('radioDay');
  if(input)input.value=pendingDay?.date||day;
  const editor=document.querySelector('.radio-grid-editor');
  editor?.classList.toggle('radio-loading-day',!!pendingDay);
  const list=document.querySelector('.studio-schedule');
  list?.classList.toggle('radio-loading-day',!!pendingDay);
  const publish=document.getElementById('radioPublish');
  if(publish)publish.disabled=!!pendingDay||busy||!dirty;
  const status=document.getElementById('radioStatus');
  if(status)status.textContent=pendingDay?'Carregando a programação de '+pendingDay.date.split('-').reverse().join('/')+'…':'';
 }
 function cancelDayLoad(){
  const previous=pendingDay;
  pendingDay=null;
  previous?.controller.abort();
  showDayLoad();
 }
 function validSchedule(next,date){
  // programDate may be an earlier day when a recurring schedule is inherited.
  return next?.date===date&&Number.isSafeInteger(next.version)&&next.version>=0&&
   Array.isArray(next.tracks)&&Array.isArray(next.program)&&Array.isArray(next.blocks||[]);
 }
 async function load(date=day,replaceDraft=false){
  const owner=currentUser?.uid;
  if(!owner)return;
  const request={owner,date,controller:new AbortController()};
  pendingDay?.controller.abort();
  pendingDay=request;
  showDayLoad();
  try{
   const next=await state(date,request.controller.signal);
   if(pendingDay!==request||currentUser?.uid!==owner)return;
   if(!validSchedule(next,date))throw Error('Grade inválida');
   if(replaceDraft||!dirty){
    const items=next.program.map(i=>({...i}));
    const schedule=next.blocks?.length?next.blocks.map(b=>({...b,trackIds:[...b.trackIds]})):
     items.map((item,i)=>{
      const track=next.tracks.find(t=>t.id===item.trackId);
      return {id:'legacy-'+i,name:track?.title||'Áudio',category:'music',start:item.start,duration:track?.duration||1,trackIds:[item.trackId]};
     });
    draft=items;blocks=schedule.sort((a,b)=>a.start-b.start);version=next.version;repeat=next.repeat===true;
    editingBlock=-1;pickedTracks=[];dirty=false;
   }
   day=date;data=next;loadedOwner=owner;
  }catch(e){
   if(pendingDay!==request||currentUser?.uid!==owner)return;
   pendingDay=null;
   if(churchArea==='radio'){
    showDayLoad();
    const previous=data?' Mantivemos '+(dirty?'o rascunho':'a grade')+' de '+day.split('-').reverse().join('/')+'.':'';
    flash('Não foi possível carregar '+date.split('-').reverse().join('/')+'.'+previous+' Tente novamente.');
   }
   return;
  }finally{
   if(pendingDay===request)pendingDay=null;
  }
  if(churchArea==='radio')churchRender();
 }
 auth.onAuthStateChanged(user=>{
  if(pendingDay&&pendingDay.owner!==user?.uid)cancelDayLoad();
 });
 window.radioLoadDay=async function(){
  const input=document.getElementById('radioDay');
  const date=input?.value;
  if(!date||busy){if(input)input.value=pendingDay?.date||day;return;}
  if(date===day&&data?.canEdit&&pendingDay){cancelDayLoad();return;}
  if(dirty&&!confirm('Descartar as alterações ainda não publicadas se a nova grade carregar?')){
   cancelDayLoad();return;
  }
  await load(date,true);
 };
 function canUseDay(){
  if(busy||pendingDay||!data?.canEdit||loadedOwner!==currentUser?.uid)return false;
  if(data.date!==day||document.getElementById('radioDay')?.value!==day||version!==data.version){
   flash('Confira a data e recarregue a grade antes de continuar.');
   return false;
  }
  return true;
 }
 function currentData(){if(loadedOwner!==currentUser?.uid){data=null;draft=[];blocks=[];pickedTracks=[];dirty=false;loadedOwner=currentUser?.uid||'';}return data;}

 let voice={owner:'',recorder:null,stream:null,parts:[],blob:null,url:'',timer:null,seconds:0,pending:false,saving:false,title:'',author:'',rights:false};
 function voiceRelease(){clearInterval(voice.timer);voice.timer=null;voice.stream?.getTracks().forEach(t=>t.stop());voice.stream=null;}
 function voiceClear(){voiceRelease();if(voice.url)URL.revokeObjectURL(voice.url);voice.blob=null;voice.url='';voice.parts=[];voice.seconds=0;voice.title='';voice.author='';voice.rights=false;}
 function voiceRender(){const host=document.getElementById('radioRecorder');if(!host)return;const recording=voice.recorder?.state==='recording',locked=voice.pending||voice.saving;host.innerHTML='<h2>Gravar mensagem pelo app</h2><p>Grave a mensagem do pastor, um devocional ou seu aviso. Até 10 minutos. Mantenha esta tela aberta: ao sair ou bloquear, a gravação é encerrada.</p><p role="status" id="radioRecordStatus">'+(voice.pending?'Aguardando permissão do microfone…':voice.saving?'Convertendo e guardando na nuvem…':recording?'Gravando · '+timeLabel(voice.seconds):voice.blob?'Gravação pronta. Ouça antes de guardar.':'O microfone só é ligado ao tocar em Gravar.')+'</p>'+(recording?'<button class="btn p full" onclick="radioRecordStop()">Parar gravação</button>':'<button class="btn ghost full" onclick="radioRecordStart()" '+(locked?'disabled':'')+'>'+(voice.blob?'Gravar novamente':'Gravar pelo microfone')+'</button>')+(voice.blob?'<audio controls src="'+esc(voice.url)+'" style="width:100%"></audio><label for="radioVoiceTitle">Nome da mensagem</label><input id="radioVoiceTitle" maxlength="120" value="'+esc(voice.title)+'" oninput="radioVoiceField(\'title\',this.value)"><label for="radioVoiceAuthor">Quem está falando?</label><input id="radioVoiceAuthor" maxlength="120" value="'+esc(voice.author)+'" oninput="radioVoiceField(\'author\',this.value)"><label class="radio-rights"><input type="checkbox" '+(voice.rights?'checked':'')+' onchange="radioVoiceField(\'rights\',this.checked)"> Tenho autorização para transmitir esta gravação.</label><button class="btn p full" onclick="radioRecordSave()" '+(locked?'disabled':'')+'>Guardar gravação na biblioteca</button><button class="btn ghost" onclick="radioRecordDiscard()" '+(locked?'disabled':'')+'>Descartar gravação</button>':'');}
 window.radioVoiceField=(key,value)=>{if(['title','author','rights'].includes(key))voice[key]=value;};
 window.radioRecordStart=async function(){if(pendingDay||busy||voice.pending||voice.saving||!data?.canEdit)return;if(voice.blob&&!confirm('Descartar esta gravação e começar outra?'))return;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return flash('Este navegador não permite gravação. Use Chrome ou Safari atualizado, ou envie um MP3.');voiceClear();voice.owner=currentUser?.uid;voice.pending=true;busy=true;radioStop();voiceRender();try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});if(currentUser?.uid!==voice.owner||churchArea!=='radio'){stream.getTracks().forEach(t=>t.stop());throw Error('Volte à rádio para gravar.');}voice.stream=stream;const mime=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);voice.recorder=recorder;voice.parts=[];recorder.ondataavailable=e=>{if(e.data.size)voice.parts.push(e.data);};recorder.onerror=()=>{radioRecordStop();flash('O microfone foi interrompido. Confira a gravação antes de salvar.');};recorder.onstop=()=>{voiceRelease();voice.pending=false;busy=false;if(currentUser?.uid===voice.owner&&voice.parts.length){voice.blob=new Blob(voice.parts,{type:recorder.mimeType||mime||'audio/webm'});voice.url=URL.createObjectURL(voice.blob);}else voiceClear();voice.recorder=null;voiceRender();};recorder.start(1000);voice.pending=false;voice.timer=setInterval(()=>{voice.seconds++;const el=document.getElementById('radioRecordStatus');if(el)el.textContent='Gravando · '+timeLabel(voice.seconds);if(voice.seconds>=600)radioRecordStop();},1000);voiceRender();}catch(e){voice.pending=false;busy=false;voiceRelease();voiceRender();flash(e.name==='NotAllowedError'?'Permita o microfone nas configurações do navegador para gravar.':e.name==='NotFoundError'?'Nenhum microfone foi encontrado.':e.message||'Não foi possível abrir o microfone.');}};
 window.radioRecordStop=function(){if(voice.recorder&&voice.recorder.state!=='inactive'){voice.recorder.stop();voiceRelease();}};
 window.radioRecordDiscard=function(){if(voice.saving||voice.pending)return;if(voice.blob&&!confirm('Descartar a gravação que ainda não foi salva?'))return;voiceClear();voiceRender();};
 window.radioRecordSave=async function(){if(pendingDay||busy||voice.saving||!data?.canEdit)return;if(!voice.blob||!voice.title.trim()||!voice.rights)return flash('Informe o nome da mensagem e confirme a autorização.');const owner=currentUser?.uid;if(owner!==voice.owner)return flash('Grave novamente na sua conta.');voice.saving=true;busy=true;voiceRender();let ctx;try{ctx=new(window.AudioContext||window.webkitAudioContext)({sampleRate:32000});const decoded=await ctx.decodeAudioData(await voice.blob.arrayBuffer());if(!(decoded.duration>0&&decoded.duration<=605))throw Error('A gravação deve ter até 10 minutos.');const encoder=new lamejs.Mp3Encoder(1,ctx.sampleRate,64),chunks=[];for(let pos=0;pos<decoded.length;pos+=1152){const pcm=new Int16Array(Math.min(1152,decoded.length-pos));for(let j=0;j<pcm.length;j++){let value=0;for(let c=0;c<decoded.numberOfChannels;c++)value+=decoded.getChannelData(c)[pos+j]||0;value=Math.max(-1,Math.min(1,value/decoded.numberOfChannels));pcm[j]=value<0?value*32768:value*32767;}const bytes=encoder.encodeBuffer(pcm);if(bytes.length)chunks.push(new Uint8Array(bytes));if(pos%(1152*80)===0)await new Promise(r=>setTimeout(r,0));}const tail=encoder.flush();if(tail.length)chunks.push(new Uint8Array(tail));const blob=new Blob(chunks,{type:'audio/mpeg'});if(blob.size>24*1048576)throw Error('A gravação ultrapassou 24 MB. Grave uma mensagem menor.');if(currentUser?.uid!==owner)throw Error('A conta foi alterada.');await api('upload?'+new URLSearchParams({title:voice.title.trim(),artist:voice.author.trim(),duration:String(Math.ceil(decoded.duration)),rights:'yes'}),'POST',blob,{'Content-Type':'audio/mpeg'});voiceClear();await load();flash('Gravação salva na biblioteca. Agora ela pode ser escolhida na programação.');}catch(e){flash('Não foi possível salvar: '+e.message+'. A gravação continua aqui para tentar novamente.');}finally{if(ctx)await ctx.close().catch(()=>{});voice.saving=false;busy=false;voiceRender();}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)radioRecordStop();});window.addEventListener('pagehide',()=>{radioRecordStop();voiceRelease();});window.addEventListener('beforeunload',e=>{if(busy||dirty||voice.blob||voice.pending||voice.recorder?.state==='recording'){e.preventDefault();e.returnValue='';}});auth.onAuthStateChanged(user=>{if(voice.owner&&user?.uid!==voice.owner){radioRecordStop();voiceClear();voiceRender();}});

 let studioTab='listen';
 window.radioStudioTab=function(tab){if(!['listen','program','library','mic'].includes(tab))return;if(tab!=='mic')radioRecordStop();studioTab=tab;for(const panel of document.querySelectorAll('[data-studio-panel]'))panel.hidden=panel.dataset.studioPanel!==tab;for(const button of document.querySelectorAll('[data-studio-tab]'))button.setAttribute('aria-pressed',String(button.dataset.studioTab===tab));const page=document.getElementById('pg-inicio');page.dataset.radioView=tab;if(tab==='program'){timelineNow();const scroll=document.getElementById('radioTimelineScroll');if(scroll)scroll.scrollTop=gridScroll||Math.max(0,scale.y(blocks[0]?.start??8*3600)-50);}};
 function studioLayout(page){
  page.classList.add('radio-studio');
  const heading=page.querySelector('.church-heading');
  heading.innerHTML='<h1>Rádio 70×7</h1><small>Fé no coração. Som no seu dia.</small>';
  const listener=page.querySelector('.radio-card');
  listener.classList.add('radio-console');
  const title=listener.querySelector('h2'),play=listener.querySelector('button');
  const wave=document.createElement('span');
  wave.className='studio-wave';
  wave.setAttribute('aria-hidden','true');
  for(const height of [10,20,32,18,38,52,26,14,34,42,18,26,10]){
    const bar=document.createElement('i');bar.style.height=height+'px';wave.append(bar);
  }
  const meta=document.createElement('div');
  meta.className='studio-meta';
  const tag=document.createElement('span');
  tag.textContent='Rádio web · IEB Interlagos';
  const status=listener.querySelector('.studio-now');
  title.textContent=status?.textContent||'Carregando a programação…';
  status?.remove();
  meta.append(tag,title);
  play.textContent='▶ Ouvir agora';
  const help=document.createElement('details');
  help.className='studio-info';
  help.innerHTML='<summary>Como ouvir com a tela bloqueada</summary>';
  help.append(...listener.querySelectorAll('p'));
  const continuity=page.querySelector('.studio-continuity');
  if(continuity){help.append(continuity.querySelector('p'));continuity.remove();}
  listener.replaceChildren(meta,wave,play,help);
  if(!data?.canEdit)return;
  const nav=document.createElement('nav');
  nav.className='radio-simple-nav';
  nav.setAttribute('aria-label','Rádio e estúdio');
  for(const [tab,label,path] of [
    ['listen','Ouvir','M5 5v14l14-7Z'],
    ['program','Grade','M4 5h16v15H4z M4 10h16 M9 10v10 M8 3v4 M16 3v4'],
    ['library','Biblioteca','M4 4v16 M9 4v16 M14 5l5 14'],
    ['mic','Gravar','M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0 M12 18v3 M9 21h6']
  ]){
    const button=document.createElement('button');
    button.type='button';button.dataset.studioTab=tab;
    button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'+label;
    button.onclick=()=>radioStudioTab(tab);
    nav.append(button);
  }
  heading.after(nav);
 const panels={};for(const key of ['listen','program','library','mic']){panels[key]=document.createElement('div');panels[key].dataset.studioPanel=key;page.append(panels[key]);}panels.listen.append(listener);const advanced=document.getElementById('radioAdvancedContent');
 for(const section of [...page.querySelectorAll(':scope > section')]){if(section.id==='radioRecorder')panels.mic.append(section);else if(section.querySelector('#radioUpload'))panels.library.append(section);else if(section.classList.contains('radio-grid-editor'))panels.program.append(section);else if(section.querySelector('#radioBuild'))advanced.append(section);else section.remove();}
 radioStudioTab(studioTab);
 }
 function radioEditorOpen(){const dialog=document.getElementById('radioBlockDialog');if(!dialog.open)dialog.showModal();document.getElementById('radioBlockName').focus();}
 window.radioEditorClose=function(){document.getElementById('radioBlockDialog')?.close();editingBlock=-1;pickedTracks=[];};
 function mountGrid(page){if(!data?.canEdit)return;const old=page.querySelector('#radioPublish')?.closest('section');if(!old)return;page.querySelector('#radioDay')?.closest('section')?.remove();const section=document.createElement('section');section.className='card radio-card radio-grid-editor';section.innerHTML='<div class="radio-day-heading"><div><h2>Monte seu dia</h2><p>'+radioWeekday()+' · Brasília</p></div><label for="radioDay"><input aria-label="Dia da programação" type="date" id="radioDay" value="'+esc(day)+'" onchange="radioLoadDay()"></label></div><div class="radio-category-key"><span class="cat-devotional">Devocional</span><span class="cat-music">Músicas</span><span class="cat-message">Mensagem</span><span class="cat-notice">Avisos</span></div><div id="radioDayGrid"></div><details id="radioAdvanced" class="radio-advanced"><summary>Opções avançadas</summary><div id="radioAdvancedContent"><label class="radio-rights"><input type="checkbox" id="radioRepeat" '+(repeat?'checked':'')+' onchange="radioSetRepeat(this.checked)"> Repetir ao terminar</label><p class="hint">Inclui os intervalos da programação.</p><div class="radio-grid-copy"><label for="radioCopyDate">Copiar grade para outro dia</label><input type="date" id="radioCopyDate"><button class="btn ghost" onclick="radioGridCopy()">Copiar como rascunho</button></div></div></details><div id="radioDraft" hidden></div><div class="radio-publish-bar"><span id="radioDraftLabel">'+(dirty?'Alterações não publicadas':'Grade publicada')+'</span><button class="btn p" id="radioPublish" onclick="radioPublish()" '+(!dirty?'disabled':'')+'>Publicar alterações</button></div><dialog id="radioBlockDialog" class="radio-block-dialog" aria-labelledby="radioBlockFormTitle"><div class="radio-editor-top"><span>Editar programação</span><button type="button" aria-label="Fechar editor do quadro" onclick="radioEditorClose()">×</button></div><div id="radioBlockForm"></div></dialog>';old.replaceWith(section);renderGrid();gridForm();renderPicks();}

 let blocks=[],editingBlock=-1,dayView='list';
 function radioWeekday(){
  const name=new Date(dateBase(day)+43200000).toLocaleDateString('pt-BR',{weekday:'long',timeZone:'America/Sao_Paulo'});
  return name[0].toUpperCase()+name.slice(1);
 }
 function blockLength(value){
  const h=Math.floor(value/3600),m=Math.floor(value%3600/60),s=value%60;
  return [h&&h+' h',m&&m+' min',s&&s+' s'].filter(Boolean).join(' ');
 }
 function radioList(){
  const rows=blocks.map((b,i)=>{
   const label=blockClock(b.start);
   const category=['devotional','message','notice'].includes(b.category)?b.category:'music';
   return '<button type="button" class="radio-item cat-'+category+'" data-block-index="'+i+'" onclick="radioGridEdit('+i+')"><time>'+label+'</time><span class="radio-slot-title">'+esc(b.name)+'<small><em hidden>No ar</em><span class="radio-next" hidden>A seguir · </span>'+blockLength(b.duration)+'</small></span><i aria-hidden="true">›</i></button>';
  }).join('');
  return '<div class="radio-slots">'+(rows||'<p class="hint">Nenhum quadro neste dia.</p>')+'</div><button type="button" class="radio-add" onclick="radioListNew()">＋ Adicionar quadro</button>'+(rows?'<p class="radio-caption">Toque em um quadro para ajustar o horário e os áudios.</p>':'');
 }
 window.radioListNew=function(){
  let start=blocks.length?blocks.at(-1).start+blocks.at(-1).duration:8*3600;
  if(start>=86400){
   start=0;
   for(const b of blocks){if(b.start>start)break;start=b.start+b.duration;}
  }
  if(start>=86400)return flash('Este dia está completo. Ajuste um quadro para liberar espaço.');
  radioTimelineNew(start);
 };
 window.radioDayView=function(view){
  if(pendingDay||busy||view===dayView||!['list','grid'].includes(view))return;
  dayView=view;renderGrid();
  document.querySelector('.radio-switch [aria-pressed="true"]')?.focus({preventScroll:true});
 };
 function viewButtons(){
  return '<div class="radio-switch" role="group" aria-label="Visualização da programação"><button type="button" aria-pressed="'+(dayView==='list')+'" onclick="radioDayView(this.value)" value="list">Lista</button><button type="button" aria-pressed="'+(dayView==='grid')+'" onclick="radioDayView(this.value)" value="grid">Grade de 24h</button></div>';
 }
 const blockAudioSeconds=b=>b.trackIds.reduce((sum,id)=>sum+(data?.tracks.find(t=>t.id===id)?.duration||0),0);
 function compileBlocks(list){return list.flatMap(b=>{let cursor=b.start;return b.trackIds.map(id=>{const result={trackId:id,start:cursor};cursor+=data.tracks.find(t=>t.id===id).duration;return result;});}).sort((a,b)=>a.start-b.start);}
 function gridDirty(){dirty=true;draft=compileBlocks(blocks);renderGrid();renderDraft();const status=document.getElementById('radioDraftLabel');if(status)status.textContent='Alterações não publicadas';const publish=document.getElementById('radioPublish');if(publish)publish.disabled=false;}
 function gridForm(){const host=document.getElementById('radioBlockForm');if(!host)return;host.innerHTML='<h3 id="radioBlockFormTitle">Adicionar quadro</h3><label for="radioBlockName">Nome do quadro</label><input id="radioBlockName" maxlength="120" list="radioBlockNames" placeholder="Nome livre"><datalist id="radioBlockNames"><option value="Bom dia com Jesus"><option value="Palavras de bênçãos"><option value="Sintonia Total"></datalist><label for="radioBlockCategory">Tipo e cor do quadro</label><select id="radioBlockCategory"><option value="music">♫ Músicas · roxo</option><option value="devotional">☀ Devocional · laranja</option><option value="message">◉ Mensagem do pastor · azul</option><option value="notice">✦ Avisos e participação · verde</option></select><div class="radio-grid-fields"><div><label for="radioBlockStart">Começa às</label><input id="radioBlockStart" type="time" step="1"></div><div><label for="radioBlockDuration">Duração do quadro (HH:MM:SS)</label><input id="radioBlockDuration" placeholder="00:30:00" inputmode="numeric"></div></div><p class="hint">Você define todo o tempo. Os áudios tocam na ordem escolhida; o espaço restante fica em silêncio. Para preencher, acrescente ou repita áudios.</p><label for="radioBlockTrack">Áudio da biblioteca</label><select id="radioBlockTrack"><option value="">Selecione</option>'+data.tracks.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+' · '+timeLabel(t.duration)+'</option>').join('')+'</select><button type="button" class="btn ghost" onclick="radioGridPick()">Incluir no quadro</button><div id="radioBlockPicks"></div><button type="button" class="btn p full" onclick="radioGridSaveBlock()">Aplicar quadro na grade</button><button type="button" class="btn ghost" onclick="radioGridCancel()">Cancelar edição</button>';}
 let pickedTracks=[];
 function renderPicks(){const el=document.getElementById('radioBlockPicks');if(!el)return;el.innerHTML='<ol class="radio-program">'+pickedTracks.map((id,i)=>'<li><span>'+esc(data.tracks.find(t=>t.id===id)?.title||'Áudio indisponível')+'</span><button class="btn ghost sm" onclick="radioGridMoveTrack('+i+',-1)" aria-label="Subir áudio" '+(!i?'disabled':'')+'>↑</button><button class="btn ghost sm" onclick="radioGridMoveTrack('+i+',1)" aria-label="Descer áudio" '+(i===pickedTracks.length-1?'disabled':'')+'>↓</button><button class="btn ghost sm" onclick="radioGridRemoveTrack('+i+')">Tirar</button></li>').join('')+'</ol><p class="hint">Áudios: '+timeLabel(blockAudioSeconds({trackIds:pickedTracks}))+'</p>';}
 window.radioGridPick=function(){const id=document.getElementById('radioBlockTrack').value;if(!id)return; pickedTracks.push(id);renderPicks();};
 window.radioGridRemoveTrack=function(i){pickedTracks.splice(i,1);renderPicks();};
 window.radioGridMoveTrack=function(i,delta){const j=i+delta;if(j<0||j>=pickedTracks.length)return;[pickedTracks[i],pickedTracks[j]]=[pickedTracks[j],pickedTracks[i]];renderPicks();};
 window.radioGridCancel=function(){radioEditorClose();gridForm();renderPicks();};
 window.radioGridEdit=function(i){if(pendingDay||busy)return;editingBlock=i;const b=blocks[i];pickedTracks=[...b.trackIds];gridForm();document.getElementById('radioBlockFormTitle').textContent='Editar quadro';
  const remove=document.createElement('button');remove.className='btn ghost';remove.type='button';remove.textContent='Retirar quadro';
  remove.onclick=()=>{if(radioGridRemove(i))radioGridCancel();};
  document.getElementById('radioBlockForm').append(remove);
  document.getElementById('radioBlockName').value=b.name;document.getElementById('radioBlockStart').value=timeLabel(b.start);document.getElementById('radioBlockDuration').value=timeLabel(b.duration);document.getElementById('radioBlockCategory').value=b.category||'music';renderPicks();radioEditorOpen();document.getElementById('radioBlockName').focus();};
 window.radioGridSaveBlock=function(){if(pendingDay||busy)return;const name=document.getElementById('radioBlockName').value.trim(),start=document.getElementById('radioBlockStart').value?timeSeconds(document.getElementById('radioBlockStart').value):NaN,text=document.getElementById('radioBlockDuration').value.trim();if(!/^\d{1,2}:[0-5]\d:[0-5]\d$/.test(text))return flash('Informe duração em HH:MM:SS, por exemplo 00:30:00.');const duration=timeSeconds(text);if(!name||!Number.isInteger(start)||start<0||start>=86400||duration<=0||start+duration>86400)return flash('Confira nome, início e duração. O quadro deve terminar até meia-noite.');const b={id:editingBlock>=0?blocks[editingBlock].id:'block-'+Date.now()+'-'+Math.random().toString(16).slice(2),name,start,duration,category:document.getElementById('radioBlockCategory').value,trackIds:[...pickedTracks]};if(blockAudioSeconds(b)>duration)return flash('Os áudios ultrapassam o quadro. Aumente a duração ou retire áudios.');if(blocks.some((x,i)=>i!==editingBlock&&start<x.start+x.duration&&start+duration>x.start))return flash('Este horário coincide com outro quadro. Ajuste o horário ou a duração.');if(editingBlock>=0)blocks[editingBlock]=b;else blocks.push(b);blocks.sort((a,b)=>a.start-b.start);gridDirty();radioGridCancel();flash('Quadro aplicado ao rascunho. Publique para entrar no ar.');};
 window.radioGridRemove=function(i){if(pendingDay||busy||!confirm('Retirar este quadro da grade? Os arquivos continuam na biblioteca.'))return;blocks.splice(i,1);gridDirty();return true;};
 let timelineHour=120,gridScroll=0,timelineDay='';
 // Expand short blocks in the editor only. Drag, zoom and the clock use the same scale.
 function timelineScale(list,hour){
  const rate=hour/3600,segments=[];
  let offset=0;
  for(const b of list){
   const extra=54-b.duration*rate;
   if(extra<=0)continue;
   const y=b.start*rate+offset;
   offset+=extra;
   segments.push({start:b.start,end:b.start+b.duration,y,offset,duration:b.duration});
  }
  function y(time){
   let extra=0;
   for(const s of segments){
    if(time<s.start)break;
    if(time<s.end)return s.y+(time-s.start)*54/s.duration;
    extra=s.offset;
   }
   return time*rate+extra;
  }
  function time(px){
   let extra=0;
   for(const s of segments){
    if(px<s.y)break;
    if(px<s.y+54)return s.start+(px-s.y)*s.duration/54;
    extra=s.offset;
   }
   return (px-extra)/rate;
  }
  return {y,time};
 }
 let scale=timelineScale([],timelineHour);
 const timelineClock=s=>s===86400?'24:00':timeLabel(s).slice(0,5);
 const blockClock=s=>s%60?timeLabel(s):timelineClock(s);
 function timelineValidate(index,start,duration){if(!Number.isInteger(start)||!Number.isInteger(duration)||start<0||duration<1||start+duration>86400||blockAudioSeconds(blocks[index])>duration)return false;return !blocks.some((b,i)=>i!==index&&start<b.start+b.duration&&start+duration>b.start);}
 function timelineApply(index,start,duration){if(pendingDay||busy)return;if(!timelineValidate(index,start,duration)){renderGrid();return flash('Não cabe nesse espaço: confira sobreposição, duração e tempo dos áudios.');}const b=blocks[index];b.start=start;b.duration=duration;blocks.sort((a,b)=>a.start-b.start);editingBlock=-1;pickedTracks=[];gridDirty();gridForm();renderPicks();flash('Grade ajustada no rascunho. Publique para entrar no ar.');}
 window.radioTimelineNew=function(start){if(pendingDay||busy)return;radioGridCancel();radioEditorOpen();document.getElementById('radioBlockStart').value=timeLabel(start);document.getElementById('radioBlockName').focus();flash('Escolha o nome, a duração e os áudios deste quadro.');};
 window.radioTimelineZoom=function(value){const el=document.getElementById('radioTimelineScroll');const logical=el?scale.time(el.scrollTop):0;timelineHour=Number(value);if(![60,120,240,480].includes(timelineHour))timelineHour=120;renderGrid();gridScroll=scale.y(logical);document.getElementById('radioTimelineScroll').scrollTop=gridScroll;};
 window.radioTimelineGo=function(){const el=document.getElementById('radioTimelineScroll');if(!el)return;let seconds=day===radioToday()?((Date.now()+clockOffset-dateBase(day))/1000):blocks[0]?.start||8*3600;el.scrollTop=Math.max(0,scale.y(seconds)-80);};
 function timelineNow(){
  const line=document.getElementById('radioTimelineNow'),sec=(Date.now()+clockOffset-dateBase(day))/1000;
  const today=sec>=0&&sec<86400;
  if(line){
   if(line.hidden===today)line.hidden=!today;
   if(today){line.style.top=scale.y(sec)+'px';const label=line.querySelector('span'),clock='Agora '+timelineClock(sec);if(label.textContent!==clock)label.textContent=clock;}
  }
  const live=today&&!dirty&&!pendingDay&&data?.program.length;
  let at=sec;
  if(live&&repeat&&blocks.length){
   const first=blocks[0].start,end=blocks.at(-1).start+blocks.at(-1).duration;
   at=(Date.now()+clockOffset-dateBase(data.programDate||day))/1000;
   if(at>=first&&end>first)at=first+(at-first)%(end-first);
  }
  let next=live?blocks.findIndex(b=>b.start>at):-1;
  if(live&&next<0&&repeat&&blocks.length>1)next=0;
  for(const element of document.querySelectorAll('#radioDayGrid [data-block-index]')){
   const i=Number(element.dataset.blockIndex),b=blocks[i];
   const active=!!(live&&b&&at>=b.start&&at<b.start+b.duration&&at<b.start+blockAudioSeconds(b));
   element.classList.toggle('is-on-air',active);
   const badge=element.querySelector('em'),upcoming=element.querySelector('.radio-next');
   if(badge&&badge.hidden===active)badge.hidden=!active;
   if(upcoming&&upcoming.hidden!==(i!==next||active))upcoming.hidden=i!==next||active;
  }
 }
 function timelinePointer(event,index,mode){if(pendingDay||busy||event.button!==0)return;event.preventDefault();event.stopPropagation();const handle=event.currentTarget,block=handle.closest('.radio-timeline-block'),startY=event.clientY,original={...blocks[index]},scroller=document.getElementById('radioTimelineScroll'),scrollY=scroller.scrollTop;handle.setPointerCapture?.(event.pointerId);let start=original.start,duration=original.duration,moved=false;block.classList.add('is-dragging');const label=block.querySelector('.radio-timeline-preview');
 function move(e){if(e.pointerId!==event.pointerId)return;const pixels=e.clientY-startY+scroller.scrollTop-scrollY;if(Math.abs(pixels)>3)moved=true;const edge=original.start+(mode==='move'?0:original.duration);
 const delta=Math.round((scale.time(scale.y(edge)+pixels)-edge)/300)*300;if(mode==='move')start=original.start+delta;else duration=original.duration+delta;const valid=timelineValidate(index,start,duration);block.classList.toggle('is-invalid',!valid);block.style.top=scale.y(start)+'px';block.style.height=Math.max(54,scale.y(start+duration)-scale.y(start))+'px';label.textContent=valid?blockClock(start)+'–'+blockClock(start+duration):'Espaço indisponível';}
 function finish(e){if(e.pointerId!==event.pointerId)return;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',cancel);if(moved)timelineApply(index,start,duration);else renderGrid();}
 function cancel(){handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',cancel);renderGrid();}
 handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',cancel);
 }
 function renderGrid(){const el=document.getElementById('radioDayGrid');if(!el)return;const prior=document.getElementById('radioTimelineScroll');if(prior)gridScroll=prior.scrollTop;
 if(dayView==='list'){el.innerHTML=viewButtons()+radioList();timelineNow();return;}
 scale=timelineScale(blocks,timelineHour);
 el.innerHTML=viewButtons()+'<div class="radio-timeline-toolbar"><div><strong>Horários · Brasília</strong></div><button class="btn ghost sm" type="button" onclick="radioTimelineGo()">Agora</button><details class="radio-agenda-adjust"><summary>Ajustar visão</summary><label>Zoom<select id="radioTimelineZoom" onchange="radioTimelineZoom(this.value)"><option value="60">Compacto</option><option value="120">Normal</option><option value="240">Detalhado</option><option value="480">Quadros curtos</option></select></label></details></div><div id="radioTimelineScroll" class="radio-timeline-scroll" tabindex="0" aria-label="Agenda de 24 horas"><div class="radio-timeline" style="height:'+scale.y(86400)+'px;--radio-hour:'+timelineHour+'px"><div class="radio-timeline-hours">'+Array.from({length:25},(_,h)=>'<span style="top:'+scale.y(h*3600)+'px">'+String(h).padStart(2,'0')+':00</span>').join('')+'</div><div class="radio-timeline-lane">'+Array.from({length:96},(_,i)=>'<button class="radio-timeline-slot" style="top:'+scale.y(i*900)+'px;height:'+(scale.y((i+1)*900)-scale.y(i*900))+'px" type="button" aria-label="Criar quadro às '+timelineClock(i*900)+'" onclick="radioTimelineNew('+i*900+')"></button>').join('')+blocks.map((b,i)=>{const seconds=blockAudioSeconds(b),height=(scale.y(b.start+b.duration)-scale.y(b.start)),tiny=height<94;return '<article class="radio-timeline-block cat-'+(['music','devotional','message','notice'].includes(b.category)?b.category:'music')+' '+(tiny?'is-short':'')+'" data-block-index="'+i+'" style="top:'+scale.y(b.start)+'px;height:'+height+'px"><button class="radio-timeline-move" data-move="'+i+'" type="button" aria-label="Mover '+esc(b.name)+'" title="Arraste para mudar horário">↕</button><button class="radio-timeline-open" type="button" onclick="radioGridEdit('+i+')" aria-label="Editar '+esc(b.name)+'"><strong>'+esc(b.name)+'</strong><span class="radio-timeline-preview">'+blockClock(b.start)+'–'+blockClock(b.start+b.duration)+'</span><span class="radio-timeline-detail">'+timeLabel(seconds)+' preenchidos · '+timeLabel(b.duration-seconds)+' livres</span><span class="radio-timeline-fill" aria-hidden="true"><i style="width:'+Math.min(100,seconds/b.duration*100)+'%"></i></span></button><button class="radio-timeline-resize" data-resize="'+i+'" type="button" aria-label="Ajustar duração de '+esc(b.name)+'" title="Arraste para ajustar duração">═</button></article>';}).join('')+'<div id="radioTimelineNow" class="radio-timeline-now" hidden><span></span></div></div></div></div><div class="radio-grid-summary"><strong>'+blocks.length+' quadro(s)</strong><span>'+timeLabel(blocks.reduce((sum,b)=>sum+b.duration,0))+' reservados</span></div><details class="radio-grid-accessible"><summary>Ver quadros em lista e retirar</summary>'+blocks.map((b,i)=>'<div class="radio-grid-list-row"><span><strong>'+esc(b.name)+'</strong><small>'+timeLabel(b.start)+' · duração '+timeLabel(b.duration)+' · livre '+timeLabel(b.duration-blockAudioSeconds(b))+'</small></span><button class="btn ghost sm" onclick="radioGridEdit('+i+')">Editar</button><button class="btn ghost sm" onclick="radioGridRemove('+i+')">Retirar</button></div>').join('')+(!blocks.length?'<p>Nenhum quadro neste dia.</p>':'')+'</details>';
 document.getElementById('radioTimelineZoom').value=String(timelineHour);const scroll=document.getElementById('radioTimelineScroll');scroll.scrollTop=gridScroll;if(timelineDay!==day){timelineDay=day;scroll.scrollTop=Math.max(0,scale.y(blocks[0]?.start??8*3600)-50);gridScroll=scroll.scrollTop;}scroll.addEventListener('scroll',()=>{gridScroll=scroll.scrollTop;},{passive:true});for(const handle of el.querySelectorAll('[data-move],[data-resize]')){const index=Number(handle.dataset.move??handle.dataset.resize),mode=handle.hasAttribute('data-move')?'move':'resize';handle.addEventListener('pointerdown',event=>timelinePointer(event,index,mode));handle.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const b=blocks[index],delta=(event.key==='ArrowUp'?-1:1)*(mode==='move'?300:60);timelineApply(index,b.start+(mode==='move'?delta:0),b.duration+(mode==='resize'?delta:0));});}timelineNow();
 }
 setInterval(()=>{if(churchArea==='radio'&&studioTab==='program'&&!document.hidden)timelineNow();},1000);

 window.radioGridCopy=async function(){if(!canUseDay())return;const target=document.getElementById('radioCopyDate').value;if(!target||target===day)return flash('Escolha outro dia.');if(!confirm('Copiar esta grade para o rascunho de '+target+'? Você revisará antes de publicar.'))return;busy=true;try{const next=await state(target);if(!validSchedule(next,target)||!next.canEdit||loadedOwner!==currentUser?.uid)throw Error('Não foi possível confirmar a data de destino.');const saved=blocks.map(b=>({...b,trackIds:[...b.trackIds]}));day=target;data=next;version=next.version;blocks=saved;dirty=true;draft=compileBlocks(blocks);churchRender();flash('Grade copiada como rascunho. Revise e publique este dia.');}catch(e){flash(e.message);}finally{busy=false;}};

 function render(page){const d=currentData();page.innerHTML='<header class="church-heading"><p>IEB Interlagos · piloto</p><h1>Rádio 70x7</h1><p>A mesma programação para todos, no horário de Brasília.</p></header><section class="card radio-card"><h2>Ouça a programação</h2><p>Toque para entrar no ponto atual. Nos intervalos sem programação, a rádio fica em silêncio.</p><button class="btn p full" type="button" onclick="radioListen()">Ouvir rádio agora</button><p class="hint">Precisa de internet. A reprodução com tela bloqueada depende do navegador e das configurações do aparelho.</p></section><p id="radioStatus" role="status" class="radio-status"></p>';
 if(!d){page.insertAdjacentHTML('beforeend','<button class="btn ghost" onclick="radioRetry()">Carregar rádio</button>');return;}
 const current=onAir(d.program,d.tracks,d.programDate||day,undefined,d.repeat,d.blocks||[]);page.querySelector('.radio-card').insertAdjacentHTML('beforeend','<p class="studio-now">'+esc(day===radioToday()?(current?'Agora: '+current.track.title:'Fora do ar neste momento'):'Grade de '+day.split("-").reverse().join("/"))+'</p>');
 page.insertAdjacentHTML('beforeend','<section class="card radio-card studio-schedule"><label for="radioDay">Programação do dia</label><input type="date" id="radioDay" value="'+esc(day)+'"><button class="btn ghost" onclick="radioLoadDay()">Ver este dia</button><p class="hint">Horários de Brasília</p><p class="hint">'+(d.repeat?'Repetição automática ativada.':'Sem repetição automática.')+'</p><ol class="radio-program">'+(d.program.length?d.program.map(i=>'<li><time>'+timeLabel(i.start)+'</time><span>'+esc(d.tracks.find(t=>t.id===i.trackId)?.title||'Áudio indisponível')+'</span></li>').join(''):'<li>Nenhum áudio programado.</li>')+'</ol></section>');
 page.insertAdjacentHTML('beforeend','<section class="card radio-card studio-continuity"><h2>Teste com tela bloqueada</h2><p>'+ (d.continuous?'Áudio contínuo pronto. As faixas deste bloco tocam em um único arquivo.':d.program.length===1?'Programação em um único arquivo. Os trechos dentro dele tocam sem depender de troca de arquivos pelo app.':'Ainda sem áudio contínuo preparado. A troca de faixas no modo normal pode parar com a tela bloqueada.') +'</p></section>');if(d.program.length&&!d.repeat){const last=d.program.at(-1),finish=last.start+(d.tracks.find(t=>t.id===last.trackId)?.duration||0);page.querySelector('.radio-console')?.insertAdjacentHTML('beforeend','<p>Término previsto: '+timeLabel(finish)+' · Brasília</p>');}if(!d.canEdit)return;page.insertAdjacentHTML('beforeend','<section id="radioRecorder" class="card radio-card"></section>');voiceRender();
 page.insertAdjacentHTML('beforeend','<section class="card radio-card"><h2>Músicas, mensagens e devocionais</h2><p>Envie aqui músicas, mensagens, devocionais e áudios recebidos de outras pessoas, em MP3 ou áudio do WhatsApp. Eles ficam na nuvem para reutilizar. Não são apagados após dois dias.</p><p class="hint">'+(d.bytes/1048576).toFixed(1)+' de '+(d.limit/1048576)+' MB · até 24 MB por arquivo. Serviço gratuito: ao atingir uma cota, pode ficar indisponível.</p><label for="radioTitle">Nome da música, mensagem ou devocional</label><input id="radioTitle" maxlength="120" placeholder="Ex.: Devocional da manhã — Gestor"><label for="radioArtist">Artista ou pessoa que gravou</label><input id="radioArtist" maxlength="120"><label for="radioFile">Arquivo de áudio</label><input id="radioFile" type="file" accept="audio/*,.mp3,.opus,.ogg,.m4a,.wav,.webm,.aac" onchange="radioUploadFileChanged()"><p class="hint">Áudios do WhatsApp (OPUS), M4A, OGG, WAV e WebM são convertidos para MP3. Passou de 24 MB? O app também reduz antes de enviar. Até 100 MB e 30 minutos para redução neste aparelho. O original não é alterado; pode haver perda de qualidade.</p><p id="radioUploadStatus" role="status" class="radio-compress-status"></p><label class="radio-rights"><input id="radioRights" type="checkbox"> Tenho autorização para armazenar e transmitir este áudio.</label><button id="radioUpload" class="btn p full" onclick="radioUpload()">Guardar áudio na biblioteca</button><button type="button" id="radioUploadCancel" class="btn ghost" onclick="radioUploadCancel()" hidden>Cancelar</button><ul class="radio-library">'+d.tracks.map(t=>'<li><strong>'+esc(t.title)+'</strong><span>'+esc(t.artist||'Sem autor informado')+' · '+timeLabel(t.duration)+'</span></li>').join('')+'</ul></section>');
 page.insertAdjacentHTML('beforeend','<section class="card radio-card"><h2>Montar programação</h2><p>Escolha o dia acima e adicione áudios da biblioteca. O próximo horário é preenchido com o fim do áudio anterior.</p><label for="radioTrack">Áudio da biblioteca</label><select id="radioTrack"><option value="">Selecione</option>'+d.tracks.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>').join('')+'</select><label for="radioStart">Horário de início (Brasília)</label><input id="radioStart" type="time" step="1" value="'+timeLabel(draft.length?Math.min(86399,Math.ceil(draft.at(-1).start+(d.tracks.find(t=>t.id===draft.at(-1).trackId)?.duration||0))):8*3600)+'"><button class="btn ghost" onclick="radioAddSlot()">Adicionar à programação</button><label class="radio-rights"><input type="checkbox" id="radioRepeat" '+(repeat?'checked':'')+' onchange="radioSetRepeat(this.checked)"> Repetir automaticamente ao terminar</label><p class="hint">Repete a sequência e os intervalos até uma nova programação entrar no ar, inclusive nos próximos dias.</p><div id="radioDraft"></div><button id="radioPublish" class="btn p full" onclick="radioPublish()">Publicar programação de '+esc(day)+'</button><p class="hint">A publicação substitui apenas este dia. A mesma música pode ser usada em vários dias.</p></section>');renderDraft();page.insertAdjacentHTML('beforeend','<section class="card radio-card"><h2>Preparar áudio contínuo</h2><p>Primeiro publique a programação. Depois prepare um bloco de até 30 minutos. Mantenha esta tela aberta durante o preparo. O processamento é feito neste aparelho, sem serviço pago.</p><button id="radioBuild" class="btn p full" onclick="radioBuildContinuous()">Preparar programação para tela bloqueada</button><p class="hint">O bloco pronto fica na nuvem. Quem ouvir não precisa montar ou baixar manualmente. O teste final deve ser feito no celular. Codificação MP3: LAME/lamejs (LGPL), lame.sourceforge.net.</p></section>');
 
 }
 function renderDraft(){const el=document.getElementById('radioDraft');if(!el)return;el.innerHTML='<ol class="radio-program">'+draft.map((i,n)=>'<li><time>'+timeLabel(i.start)+'</time><span>'+esc(data.tracks.find(t=>t.id===i.trackId)?.title||'Áudio')+'</span><button class="btn ghost sm" aria-label="Tirar da programação" onclick="radioRemoveSlot('+n+')">Tirar</button></li>').join('')+'</ol><p class="hint">'+(dirty?'Alterações ainda não publicadas.':'Programação carregada da nuvem.')+'</p>';}
 window.radioRetry=()=>load();
 window.radioAddSlot=function(){const track=data?.tracks.find(t=>t.id===document.getElementById('radioTrack')?.value),start=timeSeconds(document.getElementById('radioStart')?.value||'');if(!track||!Number.isFinite(start))return flash('Selecione um áudio e um horário.');const end=start+track.duration;if(end>86400||draft.some(i=>start<i.start+(data.tracks.find(t=>t.id===i.trackId)?.duration||0)&&end>i.start))return flash('Este horário sobrepõe outro áudio ou ultrapassa a meia-noite.');draft.push({trackId:track.id,start});draft.sort((a,b)=>a.start-b.start);dirty=true;renderDraft();document.getElementById('radioStart').value=timeLabel(Math.min(86399,Math.ceil(end)));};
 window.radioRemoveSlot=function(index){draft.splice(index,1);dirty=true;renderDraft();};
 window.radioPublish=async function(){if(!canUseDay()||!dirty)return;if(!confirm('Publicar '+blocks.length+' quadro(s) e '+draft.length+' áudio(s) em '+day+'? Isso substitui a programação desse dia.'))return;busy=true;document.getElementById('radioPublish').disabled=true;try{await api('day','PUT',JSON.stringify({date:day,version,items:draft,repeat,blocks}),{'Content-Type':'application/json'});dirty=false;await load();flash('Programação publicada na nuvem.');}catch(e){flash(e.message);}finally{busy=false;const b=document.getElementById('radioPublish');if(b)b.disabled=!dirty;}};
 window.radioSetRepeat=function(value){if(pendingDay||busy){const input=document.getElementById('radioRepeat');if(input)input.checked=repeat;return;}repeat=value;gridDirty();};
 async function durationOf(file){const a=document.createElement('audio'),url=URL.createObjectURL(file);try{return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Não foi possível ler a duração. Confira o MP3.')),15000);a.onloadedmetadata=()=>{clearTimeout(timer);resolve(Math.ceil(a.duration));};a.onerror=()=>{clearTimeout(timer);reject(Error('O navegador não reconheceu este MP3.'));};a.src=url;});}finally{a.removeAttribute('src');URL.revokeObjectURL(url);}}
 let radioUploadJob=null,radioPreparedUpload=null;
 const radioMB=bytes=>(bytes/1048576).toFixed(1)+' MB';
 window.radioUploadFileChanged=function(){radioPreparedUpload=null;const file=document.getElementById('radioFile')?.files?.[0],status=document.getElementById('radioUploadStatus');if(!status)return;status.textContent=file?(radioMB(file.size)+(!/\.mp3$/i.test(file.name)?' · Será convertido para MP3.':file.size>24*1048576?' · Será reduzido antes do envio.':' · Pronto para enviar.')):'';};
 window.radioUploadCancel=function(){radioUploadJob?.abort();};
 window.radioUpload=async function(){
  if(pendingDay||busy||!data?.canEdit)return;const title=document.getElementById('radioTitle')?.value.trim(),artist=document.getElementById('radioArtist')?.value.trim(),file=document.getElementById('radioFile')?.files?.[0];
  if(!title||!file||!document.getElementById('radioRights')?.checked)return flash('Informe nome, MP3 e a autorização de uso.');if(!/\.(mp3|opus|ogg|m4a|wav|webm|aac)$/i.test(file.name))return flash('Escolha MP3, áudio do WhatsApp (OPUS), M4A, OGG, WAV, WebM ou AAC.');if(file.size>100*1048576)return flash('Escolha um áudio de até 100 MB para converter no aparelho.');
  busy=true;radioUploadJob=new AbortController();const job=radioUploadJob,owner=currentUser.uid,button=document.getElementById('radioUpload'),status=document.getElementById('radioUploadStatus'),cancel=document.getElementById('radioUploadCancel');button.disabled=true;cancel.hidden=false;
  const progress=message=>{if(status?.isConnected)status.textContent=message;};
  try{
   let prepared=radioPreparedUpload?.file===file&&radioPreparedUpload.owner===owner?radioPreparedUpload:null;
   if(!prepared){const mp3=/\.mp3$/i.test(file.name);let duration=null;if(mp3){progress('Lendo a duração do MP3…');duration=await durationOf(file);if(!Number.isFinite(duration)||duration<1||duration>7200)throw Error('O áudio deve ter até duas horas.');}if(job.signal.aborted)throw new DOMException('Envio cancelado.','AbortError');
    if(!mp3||file.size>24*1048576){button.textContent=mp3?'Reduzindo áudio…':'Convertendo áudio…';prepared={...await iebiCompressRadioAudio(file,duration,{signal:job.signal,onProgress:p=>progress(p.text)}),file,converted:!mp3};}
    else prepared={file,blob:file,duration,originalSize:file.size,compressedSize:file.size};
    prepared.owner=owner;radioPreparedUpload=prepared;
   }
   if(currentUser?.uid!==owner)throw Error('A conta foi alterada.');if(job.signal.aborted)throw new DOMException('Envio cancelado.','AbortError');
   if(prepared.compressedSize>(data.limit-data.bytes))throw Error('Não há espaço suficiente na biblioteca. O limite total é 100 MB.');
   const reduced=prepared.compressedSize<prepared.originalSize,summary=prepared.converted?'Convertido para MP3: '+radioMB(prepared.originalSize)+' → '+radioMB(prepared.compressedSize):reduced?'Reduzido: '+radioMB(prepared.originalSize)+' → '+radioMB(prepared.compressedSize):radioMB(prepared.compressedSize);
   progress(summary+' · Enviando para a biblioteca…');button.textContent='Enviando MP3…';cancel.textContent='Interromper envio';
   await api('upload?'+new URLSearchParams({title,artist,duration:String(prepared.duration),rights:'yes'}),'POST',prepared.blob,{'Content-Type':'audio/mpeg'},job.signal);
   radioPreparedUpload=null;await load();flash(summary+'. Áudio salvo na biblioteca.');
  }catch(error){const message=error.name==='AbortError'?'Envio interrompido. Se ele já tinha começado, confira a biblioteca antes de reenviar.':error.message;progress(message);flash(message);}finally{busy=false;if(radioUploadJob===job)radioUploadJob=null;if(button.isConnected){button.disabled=false;button.textContent='Guardar áudio na biblioteca';}if(cancel.isConnected){cancel.hidden=true;cancel.textContent='Cancelar';}}
 };

 auth.onAuthStateChanged(user=>{if(radioPreparedUpload&&user?.uid!==radioPreparedUpload.owner)radioPreparedUpload=null;if(radioUploadJob&&user?.uid!==loadedOwner)radioUploadJob.abort();});
 window.radioBuildContinuous=async function(){
 if(!canUseDay())return;if(dirty)return flash('Publique as alterações antes de preparar o áudio contínuo.');
 const d=data,items=d.program;if(!items.length)return flash('Adicione áudios e publique a programação primeiro.');
 if((d.programDate||day)!==day)return flash('Publique uma programação neste dia antes de preparar o bloco.');
 const first=d.blocks?.length?d.blocks[0].start:items[0].start,last=items.at(-1),duration=(d.blocks?.length?d.blocks.at(-1).start+d.blocks.at(-1).duration:last.start+(d.tracks.find(t=>t.id===last.trackId)?.duration||0))-first;
 if(!(duration>0&&duration<=1800))return flash('Neste piloto, prepare uma programação de até 30 minutos, incluindo os intervalos.');
 if(!window.lamejs||!(window.AudioContext||window.webkitAudioContext))return flash('Este navegador não permite preparar o MP3. Use Chrome ou Edge atualizado.');
 busy=true;const button=document.getElementById('radioBuild');button.disabled=true;let context;
 try{
 context=new (window.AudioContext||window.webkitAudioContext)({sampleRate:32000});
 const rate=context.sampleRate,encoder=new lamejs.Mp3Encoder(1,rate,64),chunks=[];let written=0,chunkNo=0;
 async function samples(length,buffer){const channelCount=buffer?.numberOfChannels||0;for(let offset=0;offset<length;offset+=1152){const size=Math.min(1152,length-offset),pcm=new Int16Array(size);if(buffer){for(let j=0;j<size;j++){let v=0;for(let c=0;c<channelCount;c++)v+=buffer.getChannelData(c)[offset+j]||0;v=Math.max(-1,Math.min(1,v/channelCount));pcm[j]=v<0?v*32768:v*32767;}}const encoded=encoder.encodeBuffer(pcm);if(encoded.length)chunks.push(new Uint8Array(encoded));if(++chunkNo%80===0)await new Promise(r=>setTimeout(r,0));}written+=length;}
 for(let i=0;i<items.length;i++){const item=items[i],track=d.tracks.find(t=>t.id===item.trackId);button.textContent='Preparando '+(i+1)+' de '+items.length+'…';flash('Preparando: '+track.title+'. Mantenha a tela aberta.');const start=Math.round((item.start-first)*rate);if(start>written)await samples(start-written);const blob=await localAudio(track),decoded=await context.decodeAudioData(await blob.arrayBuffer());await samples(Math.round(track.duration*rate),decoded);}
 if(written<Math.round(duration*rate))await samples(Math.round(duration*rate)-written);const tail=encoder.flush();if(tail.length)chunks.push(new Uint8Array(tail));const blob=new Blob(chunks,{type:'audio/mpeg'});if(blob.size>24*1048576)throw Error('O bloco ultrapassou 24 MB. Diminua a programação.');
 button.textContent='Guardando bloco na nuvem…';await api('continuous?'+new URLSearchParams({date:day,version:String(d.version)}),'POST',blob,{'Content-Type':'audio/mpeg'});await load();flash('Áudio contínuo pronto na nuvem. Toque em Ouvir rádio agora e faça o teste bloqueando a tela.');
 }catch(e){flash('Não foi possível preparar: '+e.message);}finally{if(context)await context.close().catch(()=>{});busy=false;if(button.isConnected){button.disabled=false;button.textContent='Preparar programação para tela bloqueada';}}
 };

 async function localAudio(track){let cache=null;const key=location.origin+'/__iebi-radio/'+encodeURIComponent(currentUser.uid)+'/'+track.id;
 try{cache=await caches.open('iebi-radio-audio-v1');for(const r of await cache.keys()){const hit=await cache.match(r);if(Number(hit.headers.get('X-IEBI-Expires'))<Date.now())await cache.delete(r);}const hit=await cache.match(key);if(hit)return await hit.blob();}catch{}
 const response=await api((track.continuous?'continuous-audio':'audio')+'?id='+encodeURIComponent(track.id)),blob=await response.blob();if(cache)try{let size=0;for(const r of await cache.keys()){const h=await cache.match(r);size+=Number(h.headers.get('X-IEBI-Size')||0);}if(size+blob.size>32*1048576)for(const r of await cache.keys())await cache.delete(r);await cache.put(key,new Response(blob,{headers:{'Content-Type':'audio/mpeg','X-IEBI-Size':String(blob.size),'X-IEBI-Expires':String(Date.now()+172800000)}}));}catch{}return blob;}
 window.radioStop=function(){playing=false;sequence++;audio.pause();audio.removeAttribute('src');audio.loop=false;audio.load();activeId='';if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl='';player.hidden=true;document.body.classList.remove('radio-listening');};
 async function tune(){if(!playing)return;const uid=currentUser?.uid;if(!uid){radioStop();return;}const n=++sequence;try{live=await state(radioToday());if(!playing||n!==sequence||currentUser?.uid!==uid)return;let slot=onAir(live.program,live.tracks,live.programDate||live.date,undefined,live.repeat,live.blocks||[]);if(live.continuous){const c=live.continuous,seconds=(Date.now()+clockOffset-dateBase(live.programDate||live.date))/1000-c.start;if(seconds>=0&&(live.repeat||seconds<c.duration)){slot={track:{id:c.id,title:'Programação contínua da Rádio 70x7',artist:'Músicas, mensagens e devocionais',continuous:true},offset:live.repeat?seconds%c.duration:seconds};}}if(!slot){inGap=true;internalPause=true;audio.pause();internalPause=false;activeId='';document.getElementById('radioNow').textContent='Intervalo sem programação';return;}inGap=false;document.getElementById('radioNow').textContent=slot.track.title+(slot.track.artist?' · '+slot.track.artist:'');if(activeId!==slot.track.id||!audio.src){const blob=await localAudio(slot.track);if(!playing||n!==sequence||currentUser?.uid!==uid)return;if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=URL.createObjectURL(blob);internalPause=true;audio.src=blobUrl;audio.loop=!!(slot.track.continuous&&live.repeat);activeId=slot.track.id;await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('O áudio demorou para abrir.')),15000);audio.onloadedmetadata=()=>{clearTimeout(timer);resolve();};audio.onerror=()=>{clearTimeout(timer);reject(Error('Não foi possível reproduzir o MP3.'));};audio.load();});internalPause=false;}
 if(!playing||n!==sequence)return;const now=slot.track.continuous?{track:slot.track,offset:((Date.now()+clockOffset-dateBase(live.programDate||live.date))/1000-live.continuous.start)%live.continuous.duration}:onAir(live.program,live.tracks,live.programDate||live.date,undefined,live.repeat,live.blocks||[]);if(!now||now.track.id!==slot.track.id)return;if(Math.abs(audio.currentTime-now.offset)>4)audio.currentTime=now.offset;
 try{await audio.play();}catch{flash('Áudio pronto. Toque no play do player para ouvir.');}
 if('mediaSession' in navigator&&typeof MediaMetadata!=='undefined'){navigator.mediaSession.metadata=new MediaMetadata({title:slot.track.title,artist:slot.track.artist||'Rádio 70x7',album:'IEB Interlagos'});navigator.mediaSession.setActionHandler('play',()=>radioListen());navigator.mediaSession.setActionHandler('pause',()=>{playing=false;audio.pause();});}
 }catch(e){internalPause=false;flash('Rádio: '+e.message);}}
 window.radioListen=async function(){if(voice.recorder?.state==='recording'||voice.pending)return flash('Pare a gravação antes de ouvir a rádio.');playing=true;player.hidden=false;document.body.classList.add('radio-listening');await tune();};audio.addEventListener('play',()=>{if(!playing&&!internalPause){playing=true;tune();}});audio.addEventListener('pause',()=>{if(!internalPause&&!inGap&&!audio.ended)playing=false;});auth.onAuthStateChanged(user=>{if(loadedOwner&&user?.uid!==loadedOwner)radioStop();});audio.addEventListener('ended',()=>{activeId='';tune();});setInterval(()=>{if(playing&&!document.hidden)tune();},30000);document.addEventListener('visibilitychange',()=>{if(playing&&!document.hidden)tune();});
 const openBase=churchOpen;churchOpen=function(area){if(area!=='radio')radioRecordStop();if(area==='radio'&&currentUser){churchChosen=true;churchArea='radio';go('inicio');if(!data||loadedOwner!==currentUser.uid)load();return;}return openBase(area);};
 const renderBase=churchRender;churchRender=function(){if(churchArea==='radio'){render(document.getElementById('pg-inicio'));mountGrid(document.getElementById('pg-inicio'));studioLayout(document.getElementById('pg-inicio'));if(pendingDay)showDayLoad();churchNavigation();return;}document.getElementById('pg-inicio').classList.remove('radio-studio');renderBase();if(churchArea==='church'&&currentUser){const list=document.querySelector('#pg-inicio .church-ministries');if(list&&!list.querySelector('[data-radio]'))list.insertAdjacentHTML('afterbegin','<button class="church-ministry" aria-label="Rádio 70x7 — abrir estação" data-radio="true" onclick="radioOpen()"><span class="radio-home-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span><strong><small class="radio-home-label">RÁDIO WEB</small>70<span class="radio-home-x">×</span>7</strong><small>Fé no coração. Som no seu dia.</small></span><span class="radio-home-play" aria-hidden="true">▶</span></button>');}};
 const locationBase=appLocationUrl;appLocationUrl=function(screen){return screen.area==='radio'?'#/radio':locationBase(screen);};
})();
