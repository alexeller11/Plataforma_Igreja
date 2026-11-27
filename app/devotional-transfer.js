/* Only completed reading IDs move from this device to the authenticated owner.
   No questions, prayer requests or credentials are stored in transfer records. */
const youthTransferKey='iebi-youth-guest-v1';
const youthTransferRawApi=youthAccountApi;
function youthTransferRead(){try{const value=JSON.parse(localStorage.getItem(youthTransferKey)||'null');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return{};}}
function youthTransferIds(values){const allowed=new Set(teenDevotions.map(d=>d.id));return [...new Set((Array.isArray(values)?values:[]).filter(id=>allowed.has(id)))];}
function youthTransferItems(value=youthTransferRead()){return(Array.isArray(value.transfers)?value.transfers:[]).filter(t=>t&&typeof t.owner==='string'&&typeof t.id==='string'&&Array.isArray(t.completed));}
function youthTransferLock(task){if(!navigator.locks?.request)return Promise.reject(Error('Seu navegador não permite transferir com segurança entre abas. As conclusões continuam neste aparelho; atualize o navegador para transferir.'));return navigator.locks.request('iebi-youth-progress-transfer',task);}
async function youthTransferClaim(owner){return youthTransferLock(()=>{if(currentUser?.uid!==owner)throw Object.assign(Error('A conta mudou.'),{status:401});const value=youthTransferRead(),completed=youthTransferIds(value.completed),transfers=youthTransferItems(value);if(completed.length){transfers.push({owner,id:crypto.randomUUID(),completed});localStorage.setItem(youthTransferKey,JSON.stringify({...value,completed:[],transfers}));}return transfers.filter(t=>t.owner===owner);});}
async function youthTransferAck(owner,id){return youthTransferLock(()=>{const value=youthTransferRead();localStorage.setItem(youthTransferKey,JSON.stringify({...value,transfers:youthTransferItems(value).filter(t=>t.owner!==owner||t.id!==id)}));});}
const youthTransferTasks=new Map();
function youthTransferRun(owner){if(!youthTransferIds(youthTransferRead().completed).length&&!youthTransferPending(owner).length)return Promise.resolve(false);if(youthTransferTasks.has(owner))return youthTransferTasks.get(owner);const task=(async()=>{const items=await youthTransferClaim(owner);for(const item of items){if(currentUser?.uid!==owner)throw Object.assign(Error('A conta mudou.'),{status:401});const result=await youthTransferRawApi({action:'import-progress',importId:item.id,completed:item.completed});if(currentUser?.uid!==owner)throw Object.assign(Error('A conta mudou.'),{status:401});if(!result?.ok||result.importId!==item.id)throw Error('A transferência ainda não foi confirmada.');await youthTransferAck(owner,item.id);}return items.length>0;})().finally(()=>youthTransferTasks.delete(owner));youthTransferTasks.set(owner,task);return task;}
function youthTransferPending(owner){return youthTransferIds(youthTransferItems().filter(t=>t.owner===owner).flatMap(t=>t.completed));}
function youthTransferPaint(message){const box=document.getElementById('devotionalBody');if(!box||churchArea!=='devotionals')return;box.querySelector('[data-youth-transfer]')?.remove();if(!message)return;const note=document.createElement('p');note.dataset.youthTransfer='true';note.className='youth-test-note';note.setAttribute('role','status');note.textContent=message;box.prepend(note);}
let youthTransferStatus='';
const youthTransferDraw=devotionalDraw;devotionalDraw=function(){youthTransferDraw();youthTransferPaint(currentUser?youthTransferStatus:'');};
devotionalApi=async function(body,query=''){
 if(!currentUser){if(!body)return youthGuestRead();if(!devotionalOfflineKinds.has(body.action))throw Object.assign(Error('Entre para enviar uma mensagem.'),{status:401});
 // The same lock serializes guest edits and account claims across browser tabs.
 const write=()=>{if(currentUser)throw Object.assign(Error('Você entrou na conta. Tente novamente.'),{status:409});const value=youthTransferRead(),data=youthGuestRead();devotionalOfflineApply(data,body);localStorage.setItem(youthTransferKey,JSON.stringify({...devotionalOfflineSnapshot(data),transfers:youthTransferItems(value)}));return{ok:true,local:true};};
 return navigator.locks?.request?youthTransferLock(write):write();}
 const owner=currentUser.uid;if(query==='?alerts=1')return youthTransferRawApi(body,query);
 let failure=null;try{const moved=await youthTransferRun(owner);youthTransferStatus=moved?'Suas conclusões deste aparelho foram unidas às da conta, sem apagar nenhuma.':'';}catch(e){if(e.status===401||e.status===403)throw e;failure=e;youthTransferStatus=navigator.locks?.request?'Suas conclusões estão guardadas neste aparelho e aguardam conexão para concluir a transferência.':e.message;}
 if(currentUser?.uid!==owner)throw Object.assign(Error('A conta mudou.'),{status:401});
 if(failure&&body?.action==='progress'&&!body.completed)throw Error('Conecte-se para concluir a transferência antes de desfazer uma conclusão. Nenhum dia foi apagado.');
 let data;try{data=await youthTransferRawApi(body,query);}catch(e){if(body||!failure||e.status===401||e.status===403)throw e;data={completed:[],favorites:[],bookmarks:[],reader:{font:17,theme:'auto'},messages:[],questions:[],manager:false,teacher:false,offline:true};}
 if(currentUser?.uid!==owner)throw Object.assign(Error('A conta mudou.'),{status:401});
 if(!body&&failure)data.completed=[...new Set([...(data.completed||[]),...youthTransferPending(owner),...(!navigator.locks?.request?youthTransferIds(youthTransferRead().completed):[])])];
 youthTransferPaint(youthTransferStatus);return data;
};
auth.onAuthStateChanged(()=>{youthTransferStatus='';});
window.addEventListener('online',()=>{if(currentUser)devotionalApi(null,'?summary=1').then(()=>{if(churchArea==='devotionals')devotionalRender(true);}).catch(()=>{});});
