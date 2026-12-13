/* Mobile paste workflow. No automatic requests to Cifra Club. */
function cifraPasteGuide(prefix,song){const url=normalizeImportUrl(song?.sourceUrl||'')||'https://www.cifraclub.com.br/?q='+encodeURIComponent((song?.title||'')+' '+(song?.artist||''));return `<section class="card cifra-paste-guide"><h3>Copiar, colar e revisar</h3><p class="hint">Abra a cifra no site, copie o texto e volte para colar. Preencha nome e artista e confira o tom que soa e o capotraste antes de salvar.</p><a class="btn ghost full" href="${esc(url)}" target="_blank" rel="noopener">Abrir no Cifra Club ↗</a><button class="btn p full" type="button" onclick="cifraPaste('${prefix}')">Colar cifra copiada</button><p class="hint" id="${prefix}PasteStatus" role="status" aria-live="polite">Você também pode tocar no campo da cifra e escolher Colar.</p></section>`;}
async function cifraPaste(prefix){const field=document.getElementById(prefix==='imp'?'impText':'nmChord'),status=document.getElementById(prefix+'PasteStatus');if(!field)return;try{if(!navigator.clipboard?.readText)throw Error('clipboard');const text=await navigator.clipboard.readText();if(!text.trim())throw Error('empty');if(!field.isConnected)return;field.value=text;cifraPastePreview(prefix);mobileCaptureDraft();status.textContent='Texto colado. Confira as linhas, os acordes, o tom e o capotraste antes de salvar.';field.focus();}catch{if(field.isConnected){field.focus();status.textContent='Toque e segure no campo da cifra e escolha Colar. O texto atual foi mantido.';}}}
function cifraPastePreview(prefix){if(prefix==='imp')return previewImport();const field=document.getElementById('nmChord');if(!field)return;let preview=document.getElementById('nmImportPreview');if(!preview){preview=document.createElement('div');preview.id='nmImportPreview';preview.className='card';field.closest('.field').after(preview);}preview.innerHTML='<h3>Preview da cifra</h3><div class="cif preview-cifra">'+renderCifra(field.value,0,false,cifraMarkLines(field.value,cifraEditorRanges(field)))+'</div>';}
const cifraNewSongBase=modalNovaMusica;
modalNovaMusica=function(id){cifraNewSongBase(id);const title=document.getElementById('nmTitle');if(!title)return;title.closest('.field').insertAdjacentHTML('beforebegin',cifraPasteGuide('nm',byId(id)));document.getElementById('nmChord').addEventListener('input',()=>cifraPastePreview('nm'));cifraHighlighter(document.getElementById('nmChord'),'nm',byId(id));mobileStartDraft('song',id);};
const cifraEditorBase=modalImportCifra;
modalImportCifra=function(id){cifraEditorBase(id);const field=document.getElementById('impText');if(!field)return;document.querySelectorAll('#sheet .imp-step').forEach(el=>el.remove());const link=document.getElementById('impUrl');link.closest('.field').insertAdjacentHTML('beforebegin',cifraPasteGuide('imp',byId(id))+`<section class="card cifra-metadata"><h3>Dados da música</h3><div class="field"><label for="impTitle">Nome da música</label><input id="impTitle" value="${esc(byId(id)?.title||'')}"></div><div class="field"><label for="impArtist">Artista / ministério</label><input id="impArtist" value="${esc(byId(id)?.artist||'')}"></div></section>`);const details=document.createElement('details');details.className='group-calendar';const box=link.closest('.field');box.before(details);details.innerHTML='<summary>Guardar link de referência</summary>';details.append(box);cifraHighlighter(field,'imp',byId(id));mobileStartDraft('cifra',id);};
importCifraFromUrl=function(){mobileNotice('A busca por link foi retirada. Copie e cole a cifra para revisar.');};
const cifraSaveSongBase=saveSong;
saveSong=function(song){const title=document.getElementById('impTitle'),artist=document.getElementById('impArtist');if(document.getElementById('impText')&&title){if(!title.value.trim()){mobileNotice('Informe o nome da música.');return Promise.resolve(false);}song={...song,title:title.value.trim(),artist:artist?.value.trim()||''};}return cifraSaveSongBase(song);};
if(appReady)rerender();


function cifraDetectedCapo(text){
 const match=String(text||'').match(/(?:capotraste|capo)\s*(?:na\s*)?(?:casa\s*)?[:=–-]?\s*([0-7])(?:[ªºa])?(?:\s*casa)?/i);
 return match ? Number(match[1]) : null;
}
function cifraSyncSource(prefix){
 const field=document.getElementById(prefix==='imp'?'impText':'nmChord');
 const source=document.getElementById(prefix+'SourceCapo');
 if(!field||!source)return;
 const detected=cifraDetectedCapo(field.value);
 if(detected===null||source.dataset.manual==='true')return;
 if(source.dataset.detected===String(detected))return;
 source.value=String(detected);
 source.dataset.detected=String(detected);
 const capo=document.getElementById(prefix==='imp'?'impCapo':'nmCapo');
 if(capo&&!capo.dataset.manual)capo.value=String(detected);
 const key=document.getElementById(prefix==='imp'?'impKey':'nmKey');
 const written=document.getElementById(prefix+'WrittenKey');
 if(written)written.value=tKey(key?.value||'',-detected);
 ministrySourceHint(prefix);
 const hint=document.getElementById(prefix+'SourceHint');
 if(hint)hint.textContent='Capotraste '+detected+' detectado no texto. '+hint.textContent;
}
const sourcePreviewBase=previewImport;
previewImport=function(){cifraSyncSource('imp');return sourcePreviewBase();};
const sourcePastePreviewBase=cifraPastePreview;
cifraPastePreview=function(prefix){cifraSyncSource(prefix);return sourcePastePreviewBase(prefix);};
const sourceFieldsBase=ministrySourceFields;
ministrySourceFields=function(song,prefix){
 return sourceFieldsBase(song,prefix).replace(
  "ministrySourceFromWritten('"+prefix+"')",
  "this.dataset.manual='true';ministrySourceCapoChanged('"+prefix+"')");

};
function ministrySourceCapoChanged(prefix){
 const key=document.getElementById(prefix==='imp'?'impKey':'nmKey');
 const written=document.getElementById(prefix+'WrittenKey');
 const source=Number(document.getElementById(prefix+'SourceCapo')?.value)||0;
 if(written)written.value=tKey(key?.value||'',-source);
 ministrySourceHint(prefix);
 mobileCaptureDraft();
}
const sourceSaveBase=saveSong;
saveSong=function(song){
 const prefix=document.getElementById('impText')?'imp':document.getElementById('nmChord')?'nm':null;
 if(prefix)cifraSyncSource(prefix);
 return sourceSaveBase(song);
};

/* Ajuste 43 (refeito em 27/11/2026 sobre o código atual):
   - "Abrir no Cifra Club" e "Buscar no YouTube" usam o nome e o artista DIGITADOS (antes usava só o nome salvo,
     então numa música nova a busca ia vazia). Se a música já tem link de referência salvo, ele é usado.
   - Ao colar a cifra num campo vazio, o topo copiado do Cifra Club preenche nome, artista e tom que estiverem vazios.
     A linha "Tom:" FICA no texto: a checagem de tom (cifra-tone.js) depende dela. O capotraste já é lido por
     cifraSyncSource. Só as linhas de nome/artista acima de "Tom:" saem do texto da cifra.
   O app nunca baixa nada do site: a pessoa copia e cola. */
const CIFRA_FIELDS={nm:{title:'nmTitle',artist:'nmArtist',key:'nmKey',text:'nmChord',yt:'nmYt'},imp:{title:'impTitle',artist:'impArtist',key:'impKey',text:'impText',yt:'impYoutube'}};
function cifraParseHeader(text){
 const lines=String(text||'').replace(/\r/g,'').split('\n'),out={text:''},drop=new Set();
 const tomAt=lines.slice(0,12).findIndex(l=>/^\s*tom\s*:\s*[A-G]/i.test(l));
 if(tomAt>=0){
  const m=lines[tomAt].match(/^\s*tom\s*:\s*([A-G](?:#|b)?m?)(?![a-z])/i);
  if(m)out.key=m[1][0].toUpperCase()+m[1].slice(1);
  const before=lines.slice(0,tomAt).map((l,i)=>({t:l.trim(),i})).filter(x=>x.t);
  const plain=x=>x.t.length<=80&&!/^[\[{(]/.test(x.t)&&!/capo|tom\s*:/i.test(x.t)&&!(typeof isChordLine==='function'&&isChordLine(x.t));
  if(before.length&&before.length<=2&&before.every(plain)){out.title=before[0].t;if(before[1])out.artist=before[1].t;before.forEach(x=>drop.add(x.i));}
 }
 out.text=lines.filter((_,i)=>!drop.has(i)).join('\n').replace(/^\s*\n+/,'');
 return out;
}
function cifraApplyPaste(prefix,text){
 const f=CIFRA_FIELDS[prefix],el=id=>document.getElementById(id),info=cifraParseHeader(text),filled=[];
 const fill=(id,value,label)=>{const input=el(id);if(input&&value&&!input.value.trim()){input.value=value;filled.push(label);}};
 fill(f.title,info.title,'nome');fill(f.artist,info.artist,'artista');fill(f.key,info.key,'tom '+info.key);
 const field=el(f.text);if(field)field.value=info.text||text;
 return filled;
}
function cifraPasteMessage(filled){return 'Texto colado.'+(filled.length?' Preenchi: '+filled.join(', ')+'.':'')+' Confira as linhas, os acordes, o tom e o capotraste antes de salvar.';}
function cifraQuery(prefix,song){const f=CIFRA_FIELDS[prefix],v=id=>(document.getElementById(id)?.value||'').trim();return [v(f.title)||song?.title||'',v(f.artist)||song?.artist||''].join(' ').trim();}
function cifraSearch(prefix,site,id){
 const song=id?byId(id):null,q=cifraQuery(prefix,song);
 if(site==='cifra'){const saved=normalizeImportUrl(document.getElementById('impUrl')?.value||song?.sourceUrl||'');if(!saved&&!q)return mobileNotice('Escreva o nome da música primeiro.');window.open(saved||'https://www.cifraclub.com.br/?q='+encodeURIComponent(q),'_blank','noopener');return;}
 if(!q)return mobileNotice('Escreva o nome da música primeiro.');
 window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(q),'_blank','noopener');
}
function cifraYoutubeButton(prefix,id){const input=document.getElementById(CIFRA_FIELDS[prefix].yt);if(!input||document.getElementById(prefix+'YtSearch'))return;input.insertAdjacentHTML('afterend',`<button id="${prefix}YtSearch" class="btn ghost sm cifra-yt-search" type="button" onclick="cifraSearch('${prefix}','youtube',${jsArg(id||'')})">Buscar no YouTube ↗</button>`);}
function cifraSearchLink(prefix,id){const link=document.querySelector('#sheet .cifra-paste-guide a.btn');if(!link||link.dataset.typedSearch)return;link.dataset.typedSearch='1';link.addEventListener('click',e=>{e.preventDefault();cifraSearch(prefix,'cifra',id);});}
function cifraWatchPaste(prefix){
 const field=document.getElementById(CIFRA_FIELDS[prefix].text);if(!field||field.dataset.smartPaste)return;field.dataset.smartPaste='1';
 field.addEventListener('paste',e=>{if(field.value.trim())return;const text=e.clipboardData?.getData('text/plain')||'';if(!text.trim())return;e.preventDefault();const filled=cifraApplyPaste(prefix,text);cifraPastePreview(prefix);mobileCaptureDraft();const status=document.getElementById(prefix+'PasteStatus');if(status)status.textContent=cifraPasteMessage(filled);});
}
cifraPaste=async function(prefix){
 const field=document.getElementById(CIFRA_FIELDS[prefix].text),status=document.getElementById(prefix+'PasteStatus');if(!field)return;
 try{if(!navigator.clipboard?.readText)throw Error('clipboard');const text=await navigator.clipboard.readText();if(!text.trim())throw Error('empty');if(!field.isConnected)return;const filled=cifraApplyPaste(prefix,text);cifraPastePreview(prefix);mobileCaptureDraft();if(status)status.textContent=cifraPasteMessage(filled);field.focus();}
 catch{if(field.isConnected){field.focus();if(status)status.textContent='Toque e segure no campo da cifra e escolha Colar. O texto atual foi mantido.';}}
};
function cifraSmartEditor(prefix,id){cifraSearchLink(prefix,id);cifraWatchPaste(prefix);cifraYoutubeButton(prefix,id);}
const smartNewSongBase=modalNovaMusica;
modalNovaMusica=function(id){const result=smartNewSongBase(id);setTimeout(()=>cifraSmartEditor('nm',id),0);return result;};
const smartImportBase=modalImportCifra;
modalImportCifra=function(id){const result=smartImportBase(id);setTimeout(()=>cifraSmartEditor('imp',id),0);return result;};
