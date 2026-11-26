/* Mobile paste workflow. No automatic requests to Cifra Club. */
function cifraPasteGuide(prefix,song){const url=normalizeImportUrl(song?.sourceUrl||'')||'https://www.cifraclub.com.br/?q='+encodeURIComponent((song?.title||'')+' '+(song?.artist||''));return `<section class="card cifra-paste-guide"><h3>Copiar, colar e revisar</h3><p class="hint">Abra a cifra no site, copie o texto e volte para colar. Preencha nome e artista e confira o tom que soa e o capotraste antes de salvar.</p><a class="btn ghost full" href="${esc(url)}" target="_blank" rel="noopener">Abrir no Cifra Club ↗</a><button class="btn p full" type="button" onclick="cifraPaste('${prefix}')">Colar cifra copiada</button><p class="hint" id="${prefix}PasteStatus" role="status" aria-live="polite">Você também pode tocar no campo da cifra e escolher Colar.</p></section>`;}
async function cifraPaste(prefix){const field=document.getElementById(prefix==='imp'?'impText':'nmChord'),status=document.getElementById(prefix+'PasteStatus');if(!field)return;try{if(!navigator.clipboard?.readText)throw Error('clipboard');const text=await navigator.clipboard.readText();if(!text.trim())throw Error('empty');if(!field.isConnected)return;field.value=text;cifraPastePreview(prefix);mobileCaptureDraft();status.textContent='Texto colado. Confira as linhas, os acordes, o tom e o capotraste antes de salvar.';field.focus();}catch{if(field.isConnected){field.focus();status.textContent='Toque e segure no campo da cifra e escolha Colar. O texto atual foi mantido.';}}}
function cifraPastePreview(prefix){if(prefix==='imp')return previewImport();const field=document.getElementById('nmChord');if(!field)return;let preview=document.getElementById('nmImportPreview');if(!preview){preview=document.createElement('div');preview.id='nmImportPreview';preview.className='card';field.closest('.field').after(preview);}preview.innerHTML='<h3>Preview da cifra</h3><div class="cif preview-cifra">'+renderCifra(field.value,0)+'</div>';}
const cifraNewSongBase=modalNovaMusica;
modalNovaMusica=function(id){cifraNewSongBase(id);const title=document.getElementById('nmTitle');if(!title)return;title.closest('.field').insertAdjacentHTML('beforebegin',cifraPasteGuide('nm',byId(id)));document.getElementById('nmChord').addEventListener('input',()=>cifraPastePreview('nm'));mobileStartDraft('song',id);};
const cifraEditorBase=modalImportCifra;
modalImportCifra=function(id){cifraEditorBase(id);const field=document.getElementById('impText');if(!field)return;document.querySelectorAll('#sheet .imp-step').forEach(el=>el.remove());const link=document.getElementById('impUrl');link.closest('.field').insertAdjacentHTML('beforebegin',cifraPasteGuide('imp',byId(id))+`<section class="card cifra-metadata"><h3>Dados da música</h3><div class="field"><label for="impTitle">Nome da música</label><input id="impTitle" value="${esc(byId(id)?.title||'')}"></div><div class="field"><label for="impArtist">Artista / ministério</label><input id="impArtist" value="${esc(byId(id)?.artist||'')}"></div></section>`);const details=document.createElement('details');details.className='group-calendar';const box=link.closest('.field');box.before(details);details.innerHTML='<summary>Guardar link de referência</summary>';details.append(box);mobileStartDraft('cifra',id);};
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
