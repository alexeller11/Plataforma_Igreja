/* Shared derived text. No images are uploaded for OCR; no public URLs or ACL changes. */
const cellsCloudStates=new Map(),cellsCloudTasks=new Map();
async function cellsCloudApi(id,method='GET',body){
 const owner=currentUser?.uid;if(!owner)throw Object.assign(Error('Entre novamente.'),{status:401});
 const token=await currentUser.getIdToken();
 let response;try{response=await fetch('/api/celulas/texto/'+encodeURIComponent(id),{
  method,headers:{Authorization:'Bearer '+token,...body?{'Content-Type':'application/json'}:{}},
  body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(method==='GET'?15000:30000)
 });}catch{throw Object.assign(Error('Não foi possível conectar à nuvem.'),{status:0});}
 const data=await response.json().catch(()=>({}));
 if(currentUser?.uid!==owner)throw Object.assign(Error('A conta foi alterada.'),{status:401});
 if(!response.ok)throw Object.assign(Error(data.error||'Não foi possível acessar o texto compartilhado.'),{status:response.status,data});
 return data;
}
function cellsCloudState(id){return cellsCloudStates.get(currentUser?.uid+':'+id)||{};}
function cellsCloudMarkup(id){
 const state=cellsCloudState(id);
 return `<p data-cells-cloud-message role="status">${esc(state.message||'O texto pode ser compartilhado na nuvem com os líderes autorizados. Sua cópia offline continua neste aparelho.')}</p><button type="button" class="btn ghost" data-cells-cloud-reset onclick="cellsCloudReset(${jsArg(id)})" ${state.canReset?'':'hidden'} ${state.busy?'disabled':''}>Refazer reconhecimento para todos</button><button type="button" class="btn ghost" data-cells-cloud-sync onclick="cellsCloudRefresh(${jsArg(id)})" ${state.unsynced?'':'hidden'} ${state.busy?'disabled':''}>Tentar salvar na nuvem</button>`;
}
const cellsCloudStatusBase=cellsOcrStatusHtml;
cellsOcrStatusHtml=function(id){return cellsCloudStatusBase(id).replace('</section>',cellsCloudMarkup(id)+'</section>');};
function cellsCloudPaint(owner,id,patch){
 if(currentUser?.uid!==owner)return;
 const key=owner+':'+id,state={...cellsCloudStates.get(key),...patch};cellsCloudStates.set(key,state);
 if(churchArea!=='cells'||cellsReading!==id)return;
 const box=document.getElementById('cellsOcrStatus');if(!box)return;
 if(!box.querySelector('[data-cells-cloud-message]'))box.insertAdjacentHTML('beforeend',cellsCloudMarkup(id));
 box.querySelector('[data-cells-cloud-message]').textContent=state.message||'';
 const reset=box.querySelector('[data-cells-cloud-reset]');reset.hidden=!state.canReset;reset.disabled=!!state.busy;
 const sync=box.querySelector('[data-cells-cloud-sync]');sync.hidden=!state.unsynced;sync.disabled=!!state.busy;
}
async function cellsCloudDiscard(owner,id){
 delete cellsTexts[owner+':'+id];try{localStorage.removeItem('louvor_cells_text:'+owner+':'+id);}catch{}
 await cellsOcrCache('delete',cellsOcrKey(owner,id));
 if(currentUser?.uid===owner&&churchArea==='cells'&&cellsReading===id){
  const reader=document.querySelector('.cell-reader');
  if(reader?.dataset.id===id){reader.dataset.ready='0';const article=reader.querySelector('.cell-reader-text');if(article)article.textContent='Preparando a leitura atualizada…';}
 }
}
async function cellsCloudUse(owner,id,data){
 if(currentUser?.uid!==owner||!cellsAllowed())throw Error('A conta ou o acesso foi alterado.');
 const html=cellsLessonHtml(data.text.split(/\r?\n/));
 const record={key:cellsOcrKey(owner,id),complete:true,html,text:data.text,total:data.pageCount,pages:[],ocr:data.ocr,cloudRevision:data.revision};
 await cellsOcrCache('put',record.key,record);
 if(currentUser?.uid!==owner)throw Error('A conta foi alterada.');
 cellsSaveText(id,html);
 if(churchArea==='cells'&&cellsReading===id){const reader=document.querySelector('.cell-reader');if(reader?.dataset.id===id){reader.dataset.ready='1';const article=reader.querySelector('.cell-reader-text');if(article)article.innerHTML=html;}}
 cellsCloudPaint(owner,id,{revision:data.revision,canReset:data.canReset,unsynced:false,message:'Texto salvo na nuvem · disponível aos líderes autorizados, sem repetir o OCR.'});
 return html;
}
const cellsCloudLocalPrepare=cellsPrepare;
cellsPrepare=function(id,options={}){
 let owner;try{owner=cellsOcrOwnerFile(id);}catch(e){return Promise.reject(e);}
 const key=owner+':'+id;if(cellsCloudTasks.has(key))return cellsCloudTasks.get(key);
 const task=(async()=>{
  cellsCloudPaint(owner,id,{busy:true,message:'Conferindo o texto compartilhado…'});
  let remote;
  try{
   if(!navigator.onLine){const local=await cellsCloudLocalPrepare(id,options);cellsCloudPaint(owner,id,{canReset:false,message:'Cópia offline deste aparelho. Conecte-se para conferir atualizações da nuvem.'});return local;}
   try{remote=await cellsCloudApi(id);}catch(e){
    if([401,403,404].includes(e.status)){await cellsCloudDiscard(owner,id);throw e;}
    if(e.status&&e.status<500)throw e;
    const local=await cellsCloudLocalPrepare(id,options);
    cellsCloudPaint(owner,id,{message:'Nuvem indisponível. Usando a cópia deste aparelho; ela pode estar desatualizada.',unsynced:true});return local;
   }
   if(currentUser?.uid!==owner)throw Error('A conta foi alterada.');
   cellsCloudPaint(owner,id,{revision:remote.revision,canReset:remote.canReset});
   if(remote.ready)return await cellsCloudUse(owner,id,remote);
   const record=await cellsOcrCache('get',cellsOcrKey(owner,id));
   // A manager reset forbids re-publishing an older local result or checkpoint.
   if(options.force||remote.revision>0&&record?.cloudRevision!==remote.revision)await cellsCloudDiscard(owner,id);
   const html=await cellsCloudLocalPrepare(id,{...options,cloudRevision:remote.revision});if(!html)return html;
   const prepared=await cellsOcrCache('get',cellsOcrKey(owner,id));
   const text=prepared?.text||(prepared?.pages||[]).map(page=>page?.text||'').join('\n\n')||aiCellsText(id);
   if(!text||text.length>200000){cellsCloudPaint(owner,id,{unsynced:true,message:'A leitura ficou neste aparelho; o texto ultrapassa o limite de compartilhamento.'});return html;}
   try{
    const saved=await cellsCloudApi(id,'PUT',{revision:remote.revision,text,pageCount:prepared?.total||1,ocr:prepared?.ocr===true,engine:CELLS_OCR_VERSION});
    return await cellsCloudUse(owner,id,saved);
   }catch(e){
    if([401,403,404,409].includes(e.status)){await cellsCloudDiscard(owner,id);throw e;}
    cellsCloudPaint(owner,id,{unsynced:true,message:'Texto salvo neste aparelho. Não foi possível salvar na nuvem agora; tente novamente.'});return html;
   }
  }catch(e){cellsCloudPaint(owner,id,{message:e.message,canReset:false});throw e;}
  finally{cellsCloudPaint(owner,id,{busy:false});}
 })().finally(()=>cellsCloudTasks.delete(key));cellsCloudTasks.set(key,task);return task;
};
async function cellsCloudRefresh(id){
 const owner=currentUser?.uid;try{await cellsPrepare(id);if(currentUser?.uid===owner&&cellsReading===id)churchRender();}catch(e){if(currentUser?.uid===owner)mobileNotice(e.message);}
}
async function cellsCloudReset(id){
 const owner=cellsOcrOwnerFile(id),state=cellsCloudState(id);
 if(!state.canReset||state.busy)return;
 if(!confirm('Refazer o reconhecimento desta lição para todos os líderes? O PDF original será preservado. O texto compartilhado ficará em atualização até concluir.'))return;
 cellsCloudPaint(owner,id,{busy:true,message:'Preparando um novo reconhecimento…'});
 try{
  const reset=await cellsCloudApi(id,'POST',{action:'reset',revision:state.revision});
  await cellsCloudDiscard(owner,id);delete cellsReadErrors[id];cellsOcrJobs.delete(owner+':'+id);
  cellsCloudPaint(owner,id,{revision:reset.revision,canReset:reset.canReset});
  if(currentUser?.uid===owner&&cellsReading===id)churchRender();
  await cellsPrepare(id,{force:true});
  if(currentUser?.uid===owner&&cellsReading===id)churchRender();
 }catch(e){if(currentUser?.uid===owner){cellsCloudPaint(owner,id,{message:e.message});mobileNotice(e.message);}}
 finally{cellsCloudPaint(owner,id,{busy:false});}
}
const cellsCloudAiBase=aiPrepareCells;
aiPrepareCells=async function(){
 if(churchArea==='cells'&&cellsReading)await cellsPrepare(cellsReading);
 return cellsCloudAiBase();
};
