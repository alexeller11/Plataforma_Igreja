/* Reading controls only. Song content, team keys and access permissions are unchanged. */
function readerToneModel(song,steps=0,capo=0){
  return {sound:capoSoundKey(song,steps),shapes:capoPlayKey(song,steps,capo),capo:Number(capo)||0,personal:!!steps||(Number(capo)||0)!==(Number(song?.capo)||0)};
}
function readerToneHtml(song,steps,capo){
  const tone=readerToneModel(song,steps,capo);
  return `<span>Soa <strong>${esc(tone.sound)}</strong></span><span>Acordes <strong>${esc(tone.shapes)}</strong></span><span>${tone.capo?'Capo <strong>'+tone.capo+'</strong>':'Sem capo'}</span>`;
}
function readerCurrent(stage){return stage==='perf'?{song:_curSong,steps:perfSteps,capo:perfCapo}:{song:apresSongs[apresSongIdx],steps:apresSteps[apresSongIdx]||0,capo:apresCapos[apresSongIdx]||0};}
function readerUpdate(stage){
  const root=document.getElementById(stage),current=readerCurrent(stage);if(!root||!current.song)return;
  const large=root.dataset.reading==='large',columns=stage==='perf'?perfColumnsOn:apresColumnsOn;
  root.querySelectorAll('[data-reader-mode]').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.readerMode==='large')===large)));
  const summary=root.querySelector('.stage-tone-values'),html=readerToneHtml(current.song,current.steps,current.capo);if(summary&&summary.innerHTML!==html)summary.innerHTML=html;
  const toneButton=root.querySelector('.stage-tone-toggle'),tone=readerToneModel(current.song,current.steps,current.capo);
  if(toneButton)toneButton.setAttribute('aria-label',`Ajustar tom e capotraste. Soa ${tone.sound}, acordes ${tone.shapes}, ${tone.capo?'capo na casa '+tone.capo:'sem capotraste'}. Mais opções da cifra.`);
  const column=document.getElementById(stage==='perf'?'fitBtn':'apresColsBtn');
  if(column){column.textContent=columns?'2 colunas':'1 coluna';column.classList.toggle('active',columns);column.setAttribute('aria-pressed',String(columns));column.setAttribute('aria-label',columns?'Usar uma coluna':'Usar duas colunas');column.title=columns?'Duas colunas ativas. Toque para usar uma.':'Uma coluna ativa. Toque para usar duas.';}
  const settings=document.getElementById(stage+'ReaderSettings');
  const label=settings?.querySelector('.stage-personal-hint');
  if(label)label.textContent=(readerToneModel(current.song,current.steps,current.capo).personal?'Você está usando um ajuste pessoal. ':'Padrão da música. ')+'As mudanças de tom e capo ficam neste aparelho; a cifra da equipe não é alterada.';
  const next=document.getElementById('readerNext'),previous=document.getElementById('readerPrevious');
  if(stage==='apres'){if(next)next.disabled=apresSongIdx>=apresSongs.length-1;if(previous)previous.disabled=apresSongIdx<=0;}
}
function readerSetMode(stage,mode){
  const root=document.getElementById(stage),current=readerCurrent(stage);if(!root||!current.song)return;
  if(root.dataset.reading===mode)return;
  const previous=root.dataset.reading==='large'?'large':'whole',preferences=mobileReading(current.song.id),columns=stage==='perf'?perfColumnsOn:apresColumnsOn;
  // Each view remembers its own columns: a complete two-column overview can
  // coexist with a larger one-column view without discarding either choice.
  const nextColumns=!!(preferences[mode+'Columns']??(mode==='whole'?preferences.columns:false));
  root.dataset.reading=mode;
  if(mode==='large'){
    const preferred=Math.max(18,Number(mobileReading(current.song.id).font)||24);
    if(stage==='perf')perfFitOrigSize=preferred;else apresFontSize=preferred;
  }
  mobileSaveReading(current.song.id,{mode,columns:nextColumns,[previous+'Columns']:columns});
  if(stage==='perf'){perfColumnsOn=nextColumns;document.getElementById('perfCif').innerHTML=renderSongCifra(current.song,current.steps,current.capo,nextColumns);applyFitLayout();}
  else{apresColumnsOn=nextColumns;apresRender(false);}
  readerUpdate(stage);
}
function readerOpenSettings(stage){
  const dialog=document.getElementById(stage+'ReaderSettings');if(!dialog||dialog.open)return;
  readerUpdate(stage);dialog.showModal();
}
function readerCloseSettings(stage){const dialog=document.getElementById(stage+'ReaderSettings');if(dialog?.open)dialog.close();}
function readerReference(song){
  const lines=String(song.chordpro||'').replace(/\r\n?/g,'\n').split('\n').filter(cifraIsReferenceLine);
  if(!lines.length)return null;
  const details=document.createElement('details');details.className='reader-source-reference';
  details.innerHTML='<summary>Referência do texto original</summary><p>Informação colada com a cifra. Para tocar, siga o tom e o capotraste exibidos nos controles acima.</p><pre>'+esc(lines.join('\n'))+'</pre>';
  return details;
}
function readerSetupStage(stage){
  const individual=stage==='perf',root=document.getElementById(stage),top=root.querySelector(individual?'.perf-top':'.apres-top');
  root.classList.add('reader-stage');top.classList.add('reader-stage-header');
  const titleRow=root.querySelector(individual?'.perf-row1':'.apres-row1'),title=root.querySelector(individual?'#perfTitle':'.apres-title-wrap');
  const close=titleRow.querySelector(individual?'[onclick="closePerfMode()"]':'[onclick="closeApresMode()"]');
  close.setAttribute('aria-label','Sair do palco');close.title='Sair do palco';close.classList.add('stage-close');
  const more=individual?document.getElementById('perfMoreBtn'):document.createElement('button');
  more.className=individual?'pbtn':'apbtn';more.textContent='⋯';more.setAttribute('aria-label','Mais opções da cifra');more.title='Mais opções da cifra';more.onclick=()=>readerOpenSettings(stage);
  more.classList.add('stage-more');
  const heading=document.createElement('div');heading.className='stage-heading';heading.append(title,more,close);
  const dialog=document.createElement('dialog');dialog.id=stage+'ReaderSettings';dialog.className='stage-settings';dialog.setAttribute('aria-labelledby',stage+'ReaderSettingsTitle');
  dialog.innerHTML=`<header><h2 id="${stage}ReaderSettingsTitle">Ajustes da cifra</h2><button class="btn ghost" autofocus aria-label="Fechar ajustes">✕</button></header><p class="stage-personal-hint"></p>`;
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();dialog.close();}});
  const adjustments=root.querySelector(individual?'.perf-row2':'.apres-row2');
  const column=document.getElementById(individual?'fitBtn':'apresColsBtn'),font=document.getElementById(individual?'perfFontCtl':'apresFontCtl');
  const row=document.createElement('div');row.className='stage-reading-toolbar';
  const modes=document.createElement('div');modes.className='stage-reading-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Modo de leitura');
  for(const [value,label,aria]of [['whole','Inteira','Cifra inteira ajustada à tela'],['large','Maior','Leitura maior com rolagem vertical']]){const button=document.createElement('button');button.textContent=label;button.dataset.readerMode=value;button.setAttribute('aria-label',aria);button.title=aria;button.onclick=()=>readerSetMode(stage,value);modes.append(button);}
  row.append(modes,column,font);column.classList.add('stage-columns-btn');
  font.querySelectorAll('button').forEach((button,index)=>button.setAttribute('aria-label',index?'Aumentar fonte da cifra':'Diminuir fonte da cifra'));
  const tone=document.createElement('div');tone.className='stage-tone-summary';tone.innerHTML=`<button type="button" class="stage-tone-toggle" aria-haspopup="dialog" aria-controls="${stage}ReaderSettings"><span class="stage-tone-values"></span><span class="stage-tone-action">Ajustar</span><span class="stage-tone-chevron" aria-hidden="true">⌄</span></button>`;tone.querySelector('button').onclick=()=>readerOpenSettings(stage);
  adjustments.querySelectorAll('.pctrl-label').forEach((label,index)=>label.textContent=index?'Casa do capo':'Tom que soa');
  adjustments.querySelectorAll('.perf-ctrl-group').forEach((group,index)=>group.querySelectorAll('button').forEach((button,n)=>button.setAttribute('aria-label',index?(n?'Subir casa do capotraste':'Baixar casa do capotraste'):(n?'Subir tom que soa':'Baixar tom que soa'))));
  const auto=individual?null:document.getElementById('apresScrollBtn');
  const panel=document.getElementById(individual?'perfMorePanel':'apresMorePanel');
  if(auto)panel.append(auto);panel.style.display='flex';panel.classList.add('reader-settings-actions');
  const info=document.getElementById(individual?'perfCapoInfo':'apresCapoInfo');
  dialog.append(adjustments,info,panel);
  const explanation=document.createElement('p');explanation.className='stage-reading-explanation';explanation.textContent='Inteira mostra toda a cifra, inclusive em duas colunas. Maior permite rolagem vertical. A− e A+ ajustam a fonte. O capotraste muda os acordes exibidos, mantendo o tom que soa.';dialog.append(explanation);document.body.append(dialog);
  const retained=document.createElement('div');retained.hidden=true;
  // Legacy renderers still update hidden select and metadata IDs.
  [...top.children].forEach(child=>retained.append(child));
  top.replaceChildren(heading,row,tone,retained);
  if(!individual){
    const footer=document.createElement('nav');footer.className='stage-song-navigation';footer.setAttribute('aria-label','Músicas do repertório');
    const previous=document.createElement('button');previous.id='readerPrevious';previous.textContent='‹ Anterior';previous.onclick=()=>apresNav(-1);
    const next=document.createElement('button');next.id='readerNext';next.textContent='Próxima ›';next.onclick=()=>apresNav(1);
    footer.append(previous,document.getElementById('apresNext'),next);root.append(footer);
  }
}
readerSetupStage('perf');readerSetupStage('apres');

// Keep one stable reading viewport. Automatic toolbar hiding used to refit the chart.
wakePerfControls=function(){clearTimeout(perfControlsTimer);document.getElementById('perf').classList.remove('controls-hidden');};
apresHideControls=function(){};
apresWakeControls=function(){clearTimeout(apresControlsTmr);document.getElementById('apres').classList.remove('controls-hidden');};
apresBodyTap=function(){};
perfToggleMore=function(){readerOpenSettings('perf');};
apresToggleMore=function(){readerOpenSettings('apres');};
mobileReadingButton=function(stage){readerUpdate(stage);};
mobileToggleReading=function(stage){readerSetMode(stage,document.getElementById(stage).dataset.reading==='large'?'whole':'large');};
const readerAdjustFontBase=mobileAdjustFont;
mobileAdjustFont=function(stage,delta){
  const root=document.getElementById(stage),cifra=document.getElementById(stage==='perf'?'perfCif':'apresCif');
  if(delta>0&&root.dataset.reading!=='large'){
    const before=parseFloat(getComputedStyle(cifra).fontSize)||0;
    readerSetMode(stage,'large');
    if((parseFloat(getComputedStyle(cifra).fontSize)||0)>before+.1)return;
  }
  readerAdjustFontBase(stage,delta);
};
const readerPerfFitBase=applyFitLayout;
applyFitLayout=function(){readerPerfFitBase();readerUpdate('perf');};
const readerApresFitBase=apresApplyFitLayout;
apresApplyFitLayout=function(){readerApresFitBase();readerUpdate('apres');};
const readerColumnsBase=toggleFit;
toggleFit=function(){readerColumnsBase();if(_curSong)mobileSaveReading(_curSong.id,{[document.getElementById('perf').dataset.reading==='large'?'largeColumns':'wholeColumns']:perfColumnsOn});};
const readerApresColumnsBase=apresToggleColumns;
apresToggleColumns=function(){readerApresColumnsBase();const song=apresSongs[apresSongIdx];if(song)mobileSaveReading(song.id,{[document.getElementById('apres').dataset.reading==='large'?'largeColumns':'wholeColumns']:apresColumnsOn});};
const readerPerfInfoBase=updatePerfCapoInfo;
updatePerfCapoInfo=function(){readerPerfInfoBase();readerUpdate('perf');};
const readerClosePerfBase=closePerfMode;
closePerfMode=function(){readerCloseSettings('perf');readerClosePerfBase();};
const readerCloseApresBase=closeApresMode;
closeApresMode=function(){readerCloseSettings('apres');readerCloseApresBase();};

experienceReadingSummary=function(){
  const summary=document.querySelector('#sheet .reading-adjustments>summary');
  if(summary&&_curSong)summary.innerHTML='<span class="reader-tone-values">'+readerToneHtml(_curSong,curSteps,curCapo)+'</span><span>Ajustar</span>';
};
const readerOpenSongBase=openSongModal;
openSongModal=function(id){
  readerOpenSongBase(id);const song=byId(id),sheet=document.getElementById('sheet'),controls=sheet.querySelector('.music-reading-controls'),cifra=sheet.querySelector('#cifBox');if(!song||!controls||!cifra)return;
  sheet.classList.add('reader-song-sheet');
  const layout=document.createElement('div');layout.className='reader-song-layout';const tools=document.createElement('aside');tools.className='reader-song-tools';tools.setAttribute('aria-label','Leitura e ajustes');const main=document.createElement('div');main.className='reader-song-content';
  controls.before(layout);tools.append(controls);main.append(cifra);layout.append(tools,main);
  const stage=controls.querySelector('.music-stage-entry');if(stage)stage.textContent='Abrir no palco';
  const settings=controls.querySelector('.reading-adjustments');
  const personal=document.createElement('p');personal.className='reader-personal-hint';personal.textContent='Seu ajuste neste aparelho. Não altera a música da equipe.';settings?.append(personal);
  const reference=readerReference(song);if(reference)settings?.append(reference);
  experienceReadingSummary();
};
new MutationObserver(()=>{const sheet=document.getElementById('sheet');if(!sheet.querySelector('.reader-song-layout'))sheet.classList.remove('reader-song-sheet');}).observe(document.getElementById('sheet'),{childList:true});
