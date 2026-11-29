const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const worker=fs.readFileSync('app/_worker.js','utf8');
let actor=null,approved=['leader@test.invalid'],exists=true,reads=0,modelCalls=0;
const id='12345678-1234-1234-1234-123456789abc';
const env={GEMINI_API_KEY:'test',LOUVOR_DB:{prepare(sql){return{bind(){return this;},async first(){reads++;return sql.includes('sqlite_master')?{exists:1}:exists?{id,name:'Lição de teste.pdf',date:'2026-12-01'}:null;}};}},PUSH_STORE:{get:async()=>new Uint8Array([37,80,68,70,45])}};
const c={Response,URL,console,cellsSharedRead:async()=>null,d1Identity:async()=>actor,membershipConfirmedActor:a=>a.email_verified===true,manager:a=>a.email==='manager@test.invalid',actorEmail:a=>a.email,loadPermissions:async()=>({cells:approved}),responseJson:(data,status=200)=>Response.json(data,{status}),verifiedUid:async()=>actor?.sub,aiRateAllowed:()=>true,assistantBoundedCatalogue:()=>[],assistantBoundedContext:()=>({}),geminiJson:async(_env,_system,user)=>{modelCalls++;const context=JSON.parse(user).context;assert.equal(context.cells.title,'Lição de teste.pdf');assert.equal(context.cells.text,'Texto extraído');assert(!JSON.stringify(context).includes('contato privado'));return '{}';},assistantParse:()=>({answer:'Resposta',songs:[]}),APP_HELP:'Guia'};
vm.createContext(c);vm.runInContext(worker.slice(worker.indexOf('async function cellsAccess'),worker.indexOf('/* Ajuste 36:',worker.indexOf('async function cellsAccess'))),c);
vm.runInContext(worker.slice(worker.indexOf('async function handleAssistant'),worker.indexOf('/* Radio pilot:')),c);
const req=()=>new Request('https://example.test/api/celulas/arquivo/'+id);
const ask=()=>c.handleAssistant(new Request('https://example.test/api/assistente',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json'},body:JSON.stringify({question:'Resuma a lição',context:{cells:{id,text:'Texto extraído',contacts:'contato privado'}}})}),env);
(async()=>{
 assert.equal((await c.handleCells(req(),env)).status,401);assert.equal(reads,0);
 actor={sub:'x',email:'other@test.invalid',email_verified:true};assert.equal((await c.handleCells(req(),env)).status,403);assert.equal((await ask()).status,403);assert.equal(modelCalls,0);assert.equal(reads,0);
 actor={sub:'l',email:'leader@test.invalid',email_verified:false};assert.equal((await c.handleCells(req(),env)).status,401);assert.equal((await ask()).status,401);
 actor.email_verified=true;let r=await c.handleCells(req(),env);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('content-type'),'application/pdf');assert.equal((await ask()).status,200);assert.equal(modelCalls,1);
 let result=await c.assistantCellsContext(req(),env,{id,text:'x'.repeat(30000),title:'Inventado',date:'2099-01-01',contacts:'private'});assert.equal(result.context.text.length,24000);assert.equal(result.context.truncated,true);assert.equal(result.context.title,'Lição de teste.pdf');assert.equal(result.context.date,'2026-12-01');assert(!JSON.stringify(result).includes('private'));
 approved=[];assert.equal((await ask()).status,403);assert.equal(modelCalls,1);assert.equal((await c.handleCells(req(),env)).status,403);
 actor={sub:'m',email:'manager@test.invalid',email_verified:true};assert.equal((await ask()).status,200);exists=false;assert.equal((await ask()).status,404);assert.equal(modelCalls,2);
 assert.equal((await c.assistantCellsContext(req(),env,{id,text:''})).status,400);
 // The browser extracts only the selected cached PDF and rechecks server access first.
 let fresh=true,saved='<p>Texto extraído</p>',owner='u';
 const ui={churchArea:'cells',currentUser:{uid:'u'},cellsReading:id,cellsOwner:'u',cellsData:{files:[{id}]},cellsAllowed:()=>true,cellsSavedText:()=>saved,cellsApi:async()=>{if(!fresh)throw Error('403');return{files:[{id}]};},cellsPrepare:async()=>{throw Error('unexpected extraction');},document:{createElement(){return {set innerHTML(v){this.textContent=v.replace(/<[^>]+>/g,'');},querySelector(){return saved.includes('class="hint"')?{}:null;}};}}};
 vm.createContext(ui);const client=fs.readFileSync('app/assistant-ecosystem.js','utf8');vm.runInContext(client.slice(client.indexOf('function aiCellsText')),ui);await ui.aiPrepareCells();assert.equal(ui.aiCellsText(id),'Texto extraído');fresh=false;await assert.rejects(ui.aiPrepareCells(),/403/);fresh=true;saved='<p class="hint">PDF sem texto</p>';await assert.rejects(ui.aiPrepareCells(),/não tem texto extraível/);
 const experience=fs.readFileSync('app/experience.js','utf8');assert(experience.includes("httpHeaders:{Authorization:'Bearer '+token}"));assert(experience.includes('await pdf.destroy()'));assert(experience.includes('isEvalSupported:false'));assert(!experience.includes('href="/api/celulas/arquivo/'));assert(experience.includes('Perguntar à IA sobre esta lição'));
 console.log('PASS: protected PDFs, approved verified leaders/manager, denied and revoked access before model call, deleted files, authoritative metadata, bounded text, fresh client permission check and image-only PDF handling.');
})().catch(e=>{console.error(e);process.exitCode=1;});
