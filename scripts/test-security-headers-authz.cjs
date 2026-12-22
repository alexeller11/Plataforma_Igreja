const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
/* Segurança 22/12/2026: CSP/Permissions-Policy e escrita nas coleções
   compartilhadas só para gestor/líder aprovado, com exceções estreitas. */
const headers=fs.readFileSync('app/_headers','utf8');
assert.match(headers,/Content-Security-Policy: default-src 'self';/);
assert.match(headers,/object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'/);
assert.match(headers,/frame-src 'self' https:\/\/www\.youtube\.com/);
assert.match(headers,/connect-src 'self' https:\/\/identitytoolkit\.googleapis\.com https:\/\/securetoken\.googleapis\.com/);
const reportOnly=headers.split('\n').find(line=>line.includes('Content-Security-Policy-Report-Only:'))||'';
assert(reportOnly.includes("script-src 'self' blob:;"),'report-only target has no unsafe-inline');
assert(!reportOnly.includes('unsafe-inline')&&!reportOnly.includes('unsafe-eval'));
assert.match(headers,/Permissions-Policy: .*camera=\(\).*geolocation=\(\).*microphone=\(self\)/);
const index=fs.readFileSync('app/index.html','utf8');
for(const snippet of ['<title>Setlist — ${esc(s.type)}</title>','<div class="title">${esc(sg.title)}</div>','${esc(s.notes)}','${esc(m.name)}'])assert(index.includes(snippet),'print setlist escapes '+snippet);
const devotionals=fs.readFileSync('app/devotionals.js','utf8');
assert(devotionals.includes('devotionalMessageReply(this,${jsArg(m.id)})'));
assert(devotionals.includes('devotionalReply(this,${jsArg(q.id)})'));
const experience=fs.readFileSync('app/experience.js','utf8');
assert(experience.includes("canEdit=function(){return !!currentUser&&!sharedSetlistId&&isWorshipLeader();};"));

const sqlite=new DatabaseSync(':memory:');
const db={prepare(sql){let values=[];return{bind(...args){values=args;return this;},
  async first(){return sqlite.prepare(sql).get(...values)||null;},
  async all(){return{results:sqlite.prepare(sql).all(...values)};},
  async run(){return{meta:{changes:Number(sqlite.prepare(sql).run(...values).changes)}};}};},
  async batch(jobs){sqlite.exec('BEGIN');try{const result=[];for(const job of jobs)result.push(await job.run());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const context={Response,Request,URL,JSON,Intl,Date,TextEncoder,TextDecoder,crypto:require('crypto').webcrypto,console,
  getDevotionalRouting(){},handleDevotionalRecipients(){},notifyDevotionalMail(){},
  handleCellsText(){},cellsSharedRead(){},CELLS_TEXT_SCHEMA:'',ECOSYSTEM_HELP:'',
  handleInbox(){},handleDevotionals(){}};
vm.createContext(context);
const worker=fs.readFileSync('app/_worker.js','utf8')
  .replace(/^import .*;$/gm,'')
  .replace(/export \{[\s\S]*?\};?\s*$/,'');
vm.runInContext(worker,context);
sqlite.exec(`CREATE TABLE app_meta(id INTEGER PRIMARY KEY,revision INTEGER,active INTEGER);
  INSERT INTO app_meta VALUES(1,10,1);
  CREATE TABLE app_documents(collection TEXT,id TEXT,data TEXT,version INTEGER,deleted INTEGER,PRIMARY KEY(collection,id));
  CREATE TABLE app_settings(id TEXT PRIMARY KEY,data TEXT,version INTEGER);
  CREATE TABLE transaction_checks(token TEXT,valid INTEGER);`);
let version=1;
const save=(collection,id,data)=>sqlite.prepare('INSERT INTO app_documents VALUES(?,?,?,?,0) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data,version=excluded.version,deleted=0').run(collection,id,JSON.stringify(data),version++);
const docVersion=(collection,id)=>sqlite.prepare('SELECT version FROM app_documents WHERE collection=? AND id=?').get(collection,id)?.version||0;
sqlite.prepare('INSERT INTO app_settings VALUES(?,?,1)').run('permissions',JSON.stringify({
  ministryLeaders:['leader@example.test'],ministryAdmins:['admin@example.test#louvor'],
  pastoral:['pastor@example.test'],communication:['media@example.test'],cells:[]}));
save('users','member',{email:'member@example.test',memberKey:'voz:Ana',ministries:'louvor'});
save('users','leader',{email:'leader@example.test',memberKey:'voz:Lia',ministries:'louvor'});
save('users','admin',{email:'admin@example.test',memberKey:'voz:Adm',ministries:'louvor'});
save('users','pastor',{email:'pastor@example.test',ministries:'pastoral'});
save('users','media',{email:'media@example.test',ministries:'comunicacao'});
save('songs','s1',{id:'s1',title:'Canção',artist:'Equipe',key:'G',songIds:[]});
save('services','svc',{id:'svc',date:'2026-12-27',type:'Domingo',songIds:['s1'],memberStatus:{},pastoral:{theme:'Tema'},communication:{projecao:'Ana'}});
save('groups','g1',{id:'g1',name:'Equipe',members:[{role:'voz',name:'Ana'}],availability:{'voz:Ana':['2026-12-27'],'voz:Lia':[]}});
let actor=null;
const commit=async(collection,id,data,type='update')=>{
  const body={reads:[{collection,id,version:docVersion(collection,id)}],
    operations:[{collection,id,type,data,merge:true}]};
  const response=await context.handleData(new Request('https://app.test/api/data/commit',{
    method:'POST',headers:{Origin:'https://app.test','Content-Type':'application/json'},
    body:JSON.stringify(body)}),{LOUVOR_DB:db},async()=>actor);
  return response.status;
};
const as=(sub,email)=>{actor={sub,email,email_verified:true};};
(async()=>{
  as('member','member@example.test');
  assert.equal(await commit('songs','s1',{title:'Alterada'}),403,'linked member cannot edit songs');
  assert.equal(await commit('songs','s2',{id:'s2',title:'Nova'},'set'),403,'linked member cannot create songs');
  assert.equal(await commit('services','svc',{songIds:[]}),403,'linked member cannot edit worship fields');
  assert.equal(await commit('services','svc2',{id:'svc2',date:'2027-01-03',songIds:[]},'set'),403,'linked member cannot create services');
  assert.equal(await commit('groups','g1',{members:[]}),403,'linked member cannot edit group members');
  assert.equal(await commit('songs','s1',{},'delete'),403,'linked member cannot delete shared records');
  assert.equal(await commit('services','svc',{memberStatus:{'voz:Lia':'confirmed'}}),403,'member cannot confirm someone else');
  assert.equal(await commit('services','svc',{memberStatus:{'voz:Ana':'confirmed'}}),200,'member confirms own presence');
  assert.equal(await commit('groups','g1',{availability:{'voz:Ana':[],'voz:Lia':['2027-01-03']}}),403,'member cannot change someone else availability');
  assert.equal(await commit('groups','g1',{availability:{'voz:Ana':['2027-01-03'],'voz:Lia':[]}}),200,'member changes own availability');

  as('pastor','pastor@example.test');
  assert.equal(await commit('services','svc',{pastoral:{theme:'Novo tema',verse:'Salmo 1'}}),200,'pastoral editor changes pastoral field');
  assert.equal(await commit('services','svc',{pastoral:{theme:'Outro'},songIds:[]}),403,'pastoral editor cannot change worship fields');

  as('media','media@example.test');
  assert.equal(await commit('services','svc',{communicationSeen:{songs:'s1',by:'media@example.test',name:'Mídia',at:'2026-12-22'}}),200,'communication member confirms receipt as self');
  assert.equal(await commit('services','svc',{songIds:[]}),403,'communication member cannot edit worship fields');

  as('leader','leader@example.test');
  assert.equal(await commit('songs','s1',{title:'Canção revisada'}),200,'approved leader edits songs');
  assert.equal(await commit('services','svc',{songIds:['s1']}),200,'approved leader edits services');
  assert.equal(await commit('groups','g1',{name:'Equipe revisada'}),200,'approved leader edits groups');

  as('admin','admin@example.test');
  assert.equal(await commit('songs','s1',{artist:'Equipe revisada'}),200,'worship ministry admin edits songs');

  console.log('PASS: CSP baseline + report-only target, Permissions-Policy, print/devotional escaping, shared-collection writes denied for linked members and allowed for approved leader/worship admin, narrow own-presence/availability/pastoral/communication exceptions preserved.');
})().catch(error=>{console.error(error);process.exitCode=1;});
