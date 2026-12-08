/* Local Portuguese OCR. No PDF/image leaves this device for recognition.
   Final text is account-scoped; the assistant still checks current server access. */
const CELLS_OCR_VERSION='por-fast-4.1.0-tess6-v1';
const cellsOcrJobs=new Map();
let cellsOcrActive=null,cellsOcrDbPromise=null;
function cellsOcrOwnerFile(id){
 const owner=currentUser?.uid;
 if(!owner||!cellsAllowed()||cellsOwner!==owner||!(cellsData?.files||[]).some(f=>f.id===id))throw Error('Abra a lição com uma conta autorizada às Células.');
 return owner;
}
function cellsOcrKey(owner,id){return owner+':'+id+':'+CELLS_OCR_VERSION;}
function cellsOcrDb(){
 if(cellsOcrDbPromise)return cellsOcrDbPromise;
 return cellsOcrDbPromise=new Promise((resolve,reject)=>{
  const open=indexedDB.open('iebi-cells-ocr',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('lessons',{keyPath:'key'});
  open.onsuccess=()=>{open.result.onversionchange=()=>{open.result.close();cellsOcrDbPromise=null;};resolve(open.result);};
  open.onerror=()=>{cellsOcrDbPromise=null;reject(Error('Não foi possível guardar o OCR neste aparelho.'));};
  open.onblocked=()=>{cellsOcrDbPromise=null;reject(Error('Feche outras abas para guardar o OCR neste aparelho.'));};
 });
}
async function cellsOcrCache(method,key,value){
 try{const db=await cellsOcrDb();return await new Promise((resolve,reject)=>{
  const tx=db.transaction('lessons',method==='get'?'readonly':'readwrite'),store=tx.objectStore('lessons');
  const req=method==='get'?store.get(key):method==='delete'?store.delete(key):store.put(value);
  tx.oncomplete=()=>resolve(method==='get'?req.result||null:true);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}catch{return method==='get'?null:false;}
}
// Do not reuse another account's legacy shared reading cache.
cellsSaveText=function(id,html){
 const owner=cellsOcrOwnerFile(id),key=owner+':'+id;cellsTexts[key]=html;
 try{localStorage.setItem('louvor_cells_text:'+key,JSON.stringify(html));return true;}catch{return false;}
};
cellsSavedText=function(id){
 try{const owner=cellsOcrOwnerFile(id),key=owner+':'+id;return cellsTexts[key]||(cellsTexts[key]=cellsStored('text:'+key))||'';}catch{return '';}
};
function cellsOcrLibrary(){
 if(window.Tesseract)return Promise.resolve(window.Tesseract);
 return cellsOcrLibrary.loading||(cellsOcrLibrary.loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='/vendor/tesseract-6.0.1/tesseract.min.js';
  script.onload=()=>resolve(window.Tesseract);script.onerror=()=>{cellsOcrLibrary.loading=null;script.remove();reject(Error('Não foi possível carregar o OCR. Confira a conexão e tente novamente.'));};document.head.append(script);
 }));
}
function cellsOcrCheck(job){if(job.cancelled||currentUser?.uid!==job.owner||!cellsAllowed())throw Error('Leitura interrompida. As páginas já salvas poderão ser retomadas.');}
function cellsOcrProgress(job,message,percent=job.percent||0){
 job.message=message;job.percent=Math.max(0,Math.min(100,Math.round(percent)));
 if(currentUser?.uid!==job.owner||churchArea!=='cells'||cellsReading!==job.id)return;
 const box=document.getElementById('cellsOcrStatus');if(!box)return;
 box.querySelector('[data-ocr-message]').textContent=message;
 const bar=box.querySelector('progress');bar.value=job.percent;bar.hidden=job.done;
 box.querySelector('[data-ocr-cancel]').hidden=job.done;
 box.querySelector('[data-ocr-retry]').hidden=!job.done||!job.failed;
}
function cellsOcrStatusHtml(id){
 const owner=currentUser?.uid,job=cellsOcrJobs.get(owner+':'+id);
 return `<section id="cellsOcrStatus" class="card" aria-label="Preparação da leitura"><p data-ocr-message role="status" aria-live="polite">${esc(job?.message||'O texto desta lição será guardado neste aparelho. Páginas digitalizadas usam reconhecimento automático, que pode conter erros.')}</p><progress aria-label="Progresso das páginas" max="100" value="${job?.percent||0}" style="width:100%" ${!job||job.done?'hidden':''}></progress><button data-ocr-cancel type="button" class="btn ghost" onclick="cellsOcrCancel(${jsArg(id)})" ${!job||job.done?'hidden':''}>Cancelar leitura</button><button data-ocr-retry type="button" class="btn ghost" onclick="cellsOcrRetry(${jsArg(id)})" ${!job?.failed?'hidden':''}>Tentar novamente</button></section>`;
}
const cellsOcrReaderBase=cellsReaderHtml;
cellsReaderHtml=function(file){return cellsOcrReaderBase(file).replace('<article class="card cell-reader-text"',cellsOcrStatusHtml(file.id)+'<article class="card cell-reader-text"');};
function cellsOcrCancel(id){
 const job=cellsOcrJobs.get(currentUser?.uid+':'+id);if(!job||job.done)return;
 job.cancelled=true;job.abort?.abort();job.loading?.destroy().catch(()=>{});job.worker?.terminate().catch(()=>{});
 cellsOcrProgress(job,'Interrompendo… As páginas concluídas ficam salvas.');
}
async function cellsOcrRetry(id){
 const owner=cellsOcrOwnerFile(id),key=cellsOcrKey(owner,id),record=await cellsOcrCache('get',key);
 if(record){record.pages=record.pages.map(page=>page&&page.text.replace(/[^\p{L}\p{N}]/gu,'').length>=5?page:null);record.complete=false;delete record.html;await cellsOcrCache('put',key,record);}
 delete cellsTexts[owner+':'+id];try{localStorage.removeItem('louvor_cells_text:'+owner+':'+id);}catch{}
 delete cellsReadErrors[id];await cellsRead(id);
}
function cellsOcrTimed(job,promise,timeout=120000){
 return new Promise((resolve,reject)=>{
  const finish=()=>{clearTimeout(timer);job.abort.signal.removeEventListener('abort',cancel);};
  const cancel=()=>{finish();reject(Error('Leitura interrompida. As páginas já salvas poderão ser retomadas.'));};
  const timer=setTimeout(()=>{finish();job.cancelled=true;job.loading?.destroy().catch(()=>{});job.worker?.terminate().catch(()=>{});reject(Error('O reconhecimento demorou demais. Tente novamente; as páginas concluídas foram preservadas.'));},timeout);
  job.abort.signal.addEventListener('abort',cancel,{once:true});
  if(job.abort.signal.aborted){cancel();return;}
  Promise.resolve(promise).then(v=>{finish();try{cellsOcrCheck(job);resolve(v);}catch(e){reject(e);}},e=>{finish();reject(e);});
 });
}
async function cellsOcrRecognize(job,page){
 if(!job.worker){
  cellsOcrProgress(job,'Preparando o leitor em português…');
  const lib=await cellsOcrTimed(job,cellsOcrLibrary(),60000);
  const pending=lib.createWorker('por',1,{
   workerPath:'/vendor/tesseract-6.0.1/worker.min.js',corePath:'/vendor/tesseract-6.0.1',langPath:'/vendor/tesseract-6.0.1/lang',workerBlobURL:false,gzip:true,
   logger:m=>{if(m.status==='recognizing text')cellsOcrProgress(job,'Reconhecendo página '+job.page+' de '+job.total+' · '+Math.round((m.progress||0)*100)+'%',((job.page-1+(m.progress||0))/job.total)*100);}
  }).then(worker=>{if(job.cancelled)worker.terminate();return worker;});
  job.worker=await cellsOcrTimed(job,pending,60000);
 }
 cellsOcrCheck(job);
 const original=page.getViewport({scale:1}),scale=Math.min(2.5,2200/Math.max(original.width,original.height)),viewport=page.getViewport({scale});
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 try{
  await cellsOcrTimed(job,page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport,background:'rgb(255,255,255)'}).promise);
  const result=await cellsOcrTimed(job,job.worker.recognize(canvas));
  return {text:String(result.data.text||'').replace(/\u0000/g,'').trim(),confidence:Number(result.data.confidence)||0,source:'ocr'};
 }finally{canvas.width=canvas.height=1;}
}
cellsPrepare=function(id,options={}){
 let owner;try{owner=cellsOcrOwnerFile(id);}catch(e){return Promise.reject(e);}
 const key=owner+':'+id,existing=cellsOcrJobs.get(key);
 if(existing&&!existing.done)return existing.promise;
 if(cellsOcrActive&&!cellsOcrActive.done)return Promise.reject(Error('Há outra lição em leitura. Aguarde ou cancele antes de abrir esta.'));
 const job={id,owner,percent:0,page:0,total:0,done:false,failed:false,cancelled:false,abort:new AbortController()};cellsOcrJobs.set(key,job);cellsOcrActive=job;
 job.promise=(async()=>{
  let pdf,record;const cacheKey=cellsOcrKey(owner,id);
  try{
   record=await cellsOcrCache('get',cacheKey);cellsOcrCheck(job);
   if(record?.complete&&record.html){const html=record.text?cellsLessonHtml(record.text.split(/\r?\n/)):record.html;cellsSaveText(id,html);cellsOcrProgress(job,'Texto recuperado do aparelho · sem processar novamente.'+(record.ocr?' Reconhecimento automático: confira com o PDF original.':''),100);return html;}
   if(!navigator.onLine&&cellsSavedText(id)){cellsOcrProgress(job,'Cópia salva neste aparelho · sem processar novamente.',100);return cellsSavedText(id);}
   // Revalidate access before fetching/rendering new pages, including resumed work.
   const data=await cellsApi('GET');cellsOcrCheck(job);
   if(!(data.files||[]).some(f=>f.id===id))throw Error('Essa lição não está mais disponível.');
   const token=await currentUser.getIdToken(),lib=await cellsPdfLib();cellsOcrCheck(job);
   job.loading=lib.getDocument({url:'/api/celulas/arquivo/'+encodeURIComponent(id),httpHeaders:{Authorization:'Bearer '+token},verbosity:0,isEvalSupported:false});
   pdf=await cellsOcrTimed(job,job.loading.promise,60000);job.total=pdf.numPages;
   if(pdf.numPages>80)throw Error('Este PDF tem mais de 80 páginas. Use uma lição menor para a leitura.');
   if(!record||record.total!==pdf.numPages)record={key:cacheKey,total:pdf.numPages,pages:[],complete:false,cloudRevision:options.cloudRevision};
   let saved=true;
   for(let p=1;p<=pdf.numPages;p++){
    cellsOcrCheck(job);job.page=p;
    if(!record.pages[p-1]){
     cellsOcrProgress(job,'Lendo página '+p+' de '+pdf.numPages+'…',(p-1)/pdf.numPages*100);
     const page=await pdf.getPage(p);
     try{
      const text=cellsLessonLines([(await page.getTextContent()).items]).join('\n').trim();
      if(text.replace(/\s/g,'').length>=40)record.pages[p-1]={text,source:'pdf'};
      else {if(options.background)return '';record.pages[p-1]=await cellsOcrRecognize(job,page);}
     }finally{page.cleanup();}
     cellsOcrCheck(job);saved=await cellsOcrCache('put',cacheKey,record)&&saved;
    }
    cellsOcrProgress(job,'Página '+p+' de '+pdf.numPages+' concluída'+(saved?' e salva.':'. Não foi possível guardar neste aparelho.'),p/pdf.numPages*100);
   }
   cellsOcrCheck(job);
   const text=record.pages.map(p=>p.text).join('\n\n');
   if(text.replace(/[^\p{L}\p{N}]/gu,'').length<5)throw Error('Não consegui reconhecer texto legível neste PDF. Confira a imagem original e tente novamente.');
   const html=cellsLessonHtml(text.split(/\r?\n/));
   record.html=html;record.text=text;record.complete=true;record.ocr=record.pages.some(p=>p.source==='ocr');
   saved=await cellsOcrCache('put',cacheKey,record);const localSaved=cellsSaveText(id,html);
   cellsOcrProgress(job,(record.ocr?'Texto reconhecido automaticamente · confira com o original. ':'Texto do PDF preparado. ')+(saved||localSaved?'Salvo neste aparelho; não precisa processar novamente.':'Não foi possível guardar neste aparelho; a leitura está disponível nesta sessão.'),100);
   return html;
  }catch(e){job.failed=true;cellsOcrProgress(job,String(e?.message||'Não foi possível preparar o PDF.'));throw e;}
  finally{
   job.done=true;await job.worker?.terminate().catch(()=>{});if(pdf)await pdf.destroy().catch(()=>{});
   cellsOcrProgress(job,job.message||'Leitura encerrada.',job.percent);
  }
 })();return job.promise;
};
// Never start CPU-heavy image recognition from automatic background prefetch.
cellsPrefetch=async function(){
 if(cellsPrefetch.running||!navigator.onLine||navigator.connection?.saveData||cellsOcrActive&&!cellsOcrActive.done)return;
 cellsPrefetch.running=true;
 try{const today=todayISO(),until=cellsAddDays(today,6);for(const file of(cellsData?.files||[]).filter(f=>f.date>=today&&f.date<=until)){if(!cellsSavedText(file.id))await cellsPrepare(file.id,{background:true}).catch(()=>{});}}finally{cellsPrefetch.running=false;}
};
const cellsOcrAiTextBase=aiPrepareCells;
aiPrepareCells=async function(){
 if(churchArea==='cells'&&cellsReading&&!cellsSavedText(cellsReading))await cellsPrepare(cellsReading);
 return cellsOcrAiTextBase();
};
auth.onAuthStateChanged(()=>{const job=cellsOcrActive;if(job&&!job.done&&job.owner!==currentUser?.uid){job.cancelled=true;job.abort.abort();job.loading?.destroy().catch(()=>{});job.worker?.terminate().catch(()=>{});}});
