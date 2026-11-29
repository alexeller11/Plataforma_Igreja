const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const sqlite=new DatabaseSync(':memory:');sqlite.exec('CREATE TABLE cell_files(id TEXT PRIMARY KEY,name TEXT,date TEXT);');
const id='00000000-0000-0000-0000-000000000002';sqlite.prepare('INSERT INTO cell_files VALUES(?,?,?)').run(id,'Lição autorizada.pdf','2026-12-01');
const db={prepare(sql){let args=[];return{bind(...v){args=v;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async run(){return{meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}};}};},async batch(statements){sqlite.exec('BEGIN');try{const results=[];for(const stmt of statements)results.push(await stmt.run());sqlite.exec('COMMIT');return results;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
let actor=null,approved=['leader@test.invalid','second@test.invalid'];
const c={Response,URL,console,Date,d1Identity:async()=>actor,membershipConfirmedActor:a=>a.email_verified===true,manager:a=>a.email==='manager@test.invalid',actorEmail:a=>a.email,loadPermissions:async()=>({cells:approved})};
vm.createContext(c);vm.runInContext(fs.readFileSync('app/cells-text-worker.js','utf8').replaceAll('export ',''),c);
const worker=fs.readFileSync('app/_worker.js','utf8');assert(worker.includes('path.startsWith("/api/celulas/texto/")')); vm.runInContext(worker.slice(worker.indexOf('async function cellsAccess'),worker.indexOf('/* Ajuste 36:',worker.indexOf('async function cellsAccess'))),c);
const env={LOUVOR_DB:db,PUSH_STORE:{delete:async()=>{}}};
function call(method='GET',body,origin='https://test.invalid'){return c.handleCells(new Request('https://test.invalid/api/celulas/texto/'+id,{method,headers:{Origin:origin},body:body?JSON.stringify(body):undefined}),env);}
const payload={revision:0,text:'Texto reconhecido de uma lição para compartilhar.',engine:'test',pageCount:2,ocr:true};
(async()=>{
 assert.equal((await call()).status,401);actor={sub:'x',email:'stranger@test.invalid',email_verified:true};assert.equal((await call()).status,403);assert.equal((await call('PUT',payload)).status,403);
 actor={sub:'one',email:'leader@test.invalid',email_verified:false};assert.equal((await call()).status,401);actor.email_verified=true;
 let data=await(await call()).json();assert.equal(data.ready,false);assert.equal(data.revision,0);assert.equal(data.canReset,false);
 assert.equal((await call('PUT',payload,'https://evil.invalid')).status,403);assert.equal((await call('POST',{action:'reset',revision:0})).status,403);
 data=await(await call('PUT',payload)).json();assert.equal(data.text,payload.text);assert.equal(data.ready,true);assert(!JSON.stringify(data).includes('one'));
 actor={sub:'two',email:'second@test.invalid',email_verified:true};data=await(await call('PUT',{...payload,text:'Outro texto que chegou depois.'})).json();assert.equal(data.text,payload.text);assert.equal((await(await call()).json()).text,payload.text);
 actor={sub:'admin',email:'manager@test.invalid',email_verified:true};data=await(await call('POST',{action:'reset',revision:0})).json();assert.equal(data.revision,1);assert.equal(data.ready,false);assert.equal(data.canReset,true);
 assert.equal((await call('POST',{action:'reset',revision:0})).status,409);assert.equal((await call('PUT',payload)).status,409);assert.equal((await(await call()).json()).ready,false);
 const fresh={...payload,revision:1,text:'Texto novo após refazer o reconhecimento.'};data=await(await call('PUT',fresh)).json();assert.equal(data.revision,1);assert.equal(data.text,fresh.text);
 // The assistant prefers current shared text to an old local copy.
 data=await c.assistantCellsContext(new Request('https://test.invalid/api/assistente'),env,{id,text:'Cópia local antiga'});assert.equal(data.context.text,fresh.text);
 actor={sub:'two',email:'second@test.invalid',email_verified:true};approved=[];assert.equal((await call()).status,403);assert.equal((await call('PUT',fresh)).status,403);assert.equal((await c.assistantCellsContext(new Request('https://test.invalid'),env,{id,text:'x'})).status,403);
 actor={sub:'admin',email:'manager@test.invalid',email_verified:true};assert.equal((await call('PUT',{...fresh,text:'x'.repeat(200001)})).status,400);assert.equal((await call('PUT',{...fresh,pageCount:81})).status,400);
 await call('POST',{action:'reset',revision:1});data=await c.assistantCellsContext(new Request('https://test.invalid'),env,{id,text:'Antigo'});assert.equal(data.status,409);
 sqlite.prepare('DELETE FROM cell_files WHERE id=?').run(id);assert.equal((await call()).status,404);assert.equal((await call('PUT',{...fresh,revision:2})).status,404);
 console.log('PASS: shared SQLite text, fresh ACL on read/write, verified accounts, CSRF, first writer wins, manager-only reset, revision conflicts, stale-result rejection, authoritative AI context, revocation, deletion and bounded storage.');
})().catch(e=>{console.error(e);process.exitCode=1;});
