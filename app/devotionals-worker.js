// Private, account-scoped progress and questions. No third-party AI or paid service.
export async function handleDevotionals(request,env,identity,isEbdOnly,ebdOnlyTeacher,membershipConfirmedActor,options={}){
 const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 try{
 const actor=await identity(request);if(!actor)return out({error:'Entre na sua conta.'},401);
 const db=env.LOUVOR_DB,email=String(actor.email||'').toLowerCase();
 const manager=actor.email_verified===true&&email==='manager@example.invalid';
 await db.prepare('CREATE TABLE IF NOT EXISTS devotional_test_archive(id TEXT PRIMARY KEY,archived_at TEXT NOT NULL)').run();
 const table=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ebd_teachers'").first();
 const assignment=table?await db.prepare("SELECT emails FROM ebd_teachers WHERE class='adolescentes'").first():null;
 const teachers=assignment?JSON.parse(assignment.emails):[];
 const routes=options.routes||[],routeVersion=options.version||0;
 const receivingGroups=actor.email_verified===true?routes.filter(r=>r.uid===actor.sub&&r.email===email).map(r=>r.group):[];
 const receiveSql="((recipient_uid IS NULL AND ?=1) OR (recipient_uid=? AND recipient_group IN (SELECT value FROM json_each(?))))";
 const receiveArgs=[manager?1:0,actor.sub,JSON.stringify(receivingGroups)];
 const canReceive=m=>!m.recipient_uid?manager:m.recipient_uid===actor.sub&&receivingGroups.includes(m.recipient_group);
 const teacher=manager||(membershipConfirmedActor(actor)&&Boolean(ebdOnlyTeacher(actor)||email==='teacher-three@example.invalid'||teachers.some(t=>(typeof t==='string'?t:t.email)===email)));
 if(!['GET','POST'].includes(request.method))return out({error:'Método inválido.'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return out({error:'Origem inválida.'},403);
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS devotional_progress(uid TEXT NOT NULL,lesson TEXT NOT NULL,completed_at TEXT NOT NULL,PRIMARY KEY(uid,lesson))'),
 db.prepare('CREATE TABLE IF NOT EXISTS devotional_questions(id TEXT PRIMARY KEY,uid TEXT NOT NULL,name TEXT NOT NULL,lesson TEXT NOT NULL,question TEXT NOT NULL,answer TEXT NOT NULL DEFAULT \'\',created TEXT NOT NULL,answered_at TEXT)'),
 db.prepare('CREATE INDEX IF NOT EXISTS devotional_questions_owner ON devotional_questions(uid,created)'),
 db.prepare("CREATE TABLE IF NOT EXISTS devotional_messages(id TEXT PRIMARY KEY,uid TEXT NOT NULL,name TEXT NOT NULL,lesson TEXT NOT NULL,kind TEXT NOT NULL,message TEXT NOT NULL,answer TEXT NOT NULL DEFAULT '',created TEXT NOT NULL,answered_at TEXT)"),
 db.prepare('CREATE INDEX IF NOT EXISTS devotional_messages_owner ON devotional_messages(uid,created)'),
 db.prepare('CREATE TABLE IF NOT EXISTS devotional_receipts(uid TEXT NOT NULL,message_id TEXT NOT NULL,revision TEXT NOT NULL,PRIMARY KEY(uid,message_id))'),
 db.prepare("CREATE TABLE IF NOT EXISTS devotional_reader(uid TEXT PRIMARY KEY,font INTEGER NOT NULL DEFAULT 17,theme TEXT NOT NULL DEFAULT 'auto',last_lesson TEXT)"),
 db.prepare('CREATE TABLE IF NOT EXISTS devotional_bookmarks(uid TEXT NOT NULL,lesson TEXT NOT NULL,section INTEGER NOT NULL,fraction REAL NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(uid,lesson))'),
 db.prepare('CREATE TABLE IF NOT EXISTS devotional_favorites(uid TEXT NOT NULL,lesson TEXT NOT NULL,PRIMARY KEY(uid,lesson))')]);
 await db.prepare('CREATE TABLE IF NOT EXISTS devotional_imports(uid TEXT NOT NULL,import_id TEXT NOT NULL,created TEXT NOT NULL,PRIMARY KEY(uid,import_id))').run();
 const columns=(await db.prepare('PRAGMA table_info(devotional_messages)').all()).results;
 if(!columns.some(c=>c.name==='recipient_group')){try{await db.prepare("ALTER TABLE devotional_messages ADD COLUMN recipient_group TEXT NOT NULL DEFAULT 'legacy'").run();}catch(e){const checked=(await db.prepare('PRAGMA table_info(devotional_messages)').all()).results;if(!checked.some(c=>c.name==='recipient_group'))throw e;}}
 if(!columns.some(c=>c.name==='recipient_uid')){try{await db.prepare('ALTER TABLE devotional_messages ADD COLUMN recipient_uid TEXT').run();}catch(e){const checked=(await db.prepare('PRAGMA table_info(devotional_messages)').all()).results;if(!checked.some(c=>c.name==='recipient_uid'))throw e;}}
 if(request.method==='GET'&&new URL(request.url).searchParams.get('alerts')==='1'){
 const pending=(await db.prepare("SELECT count(*) AS n FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) WHERE answer='' AND "+receiveSql).bind(...receiveArgs).first()).n;
 const unread=(await db.prepare("SELECT count(*) AS n FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) m LEFT JOIN devotional_receipts r ON r.message_id=m.id AND r.uid=? WHERE m.uid=? AND m.answer<>'' AND (r.revision IS NULL OR r.revision<>m.answered_at)").bind(actor.sub,actor.sub).first()).n;
 return out({manager:manager||receivingGroups.length>0,pending,unread});}
 if(request.method==='GET'&&new URL(request.url).searchParams.get('summary')==='1'){
 const completed=(await db.prepare('SELECT lesson FROM devotional_progress WHERE uid=?').bind(actor.sub).all()).results.map(r=>r.lesson),pref=await db.prepare('SELECT font,theme,last_lesson FROM devotional_reader WHERE uid=?').bind(actor.sub).first(),bookmarks=(await db.prepare('SELECT lesson,section,fraction FROM devotional_bookmarks WHERE uid=?').bind(actor.sub).all()).results,favorites=(await db.prepare('SELECT lesson FROM devotional_favorites WHERE uid=?').bind(actor.sub).all()).results.map(r=>r.lesson);
 return out({completed,reader:pref?{font:pref.font,theme:pref.theme,lastLesson:pref.last_lesson}:{font:17,theme:'auto',lastLesson:null},bookmarks,favorites,messages:[],questions:[],teacher:false,manager:false});}
 if(request.method==='GET'){
 const completed=(await db.prepare('SELECT lesson FROM devotional_progress WHERE uid=?').bind(actor.sub).all()).results.map(r=>r.lesson);
 const questions=(await (teacher?db.prepare('SELECT id,name,lesson,question,answer,created FROM devotional_questions ORDER BY created DESC LIMIT 200'):db.prepare('SELECT id,name,lesson,question,answer,created FROM devotional_questions WHERE uid=? ORDER BY created DESC LIMIT 200').bind(actor.sub)).all()).results;
 const messages=(await db.prepare('SELECT id,uid,name,lesson,kind,message,answer,created,answered_at,recipient_group,recipient_uid FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) WHERE uid=? OR '+receiveSql+' ORDER BY created DESC LIMIT 200').bind(actor.sub,...receiveArgs).all()).results;
 const receipts=(await db.prepare('SELECT message_id,revision FROM devotional_receipts WHERE uid=?').bind(actor.sub).all()).results;
 for(const m of messages){m.own=m.uid===actor.sub;m.canAnswer=canReceive(m);m.deliveryMode=m.recipient_uid?'group':'test';m.unread=Boolean(m.own&&m.answer&&!receipts.some(r=>r.message_id===m.id&&r.revision===m.answered_at));delete m.uid;delete m.recipient_uid;if(!m.canAnswer&&m.kind==='prayer'){delete m.message;delete m.name;}}
 const preference=await db.prepare('SELECT font,theme,last_lesson FROM devotional_reader WHERE uid=?').bind(actor.sub).first();
 const reader=preference?{font:preference.font,theme:preference.theme,lastLesson:preference.last_lesson}:{font:17,theme:'auto',lastLesson:null};
 const bookmarks=(await db.prepare('SELECT lesson,section,fraction FROM devotional_bookmarks WHERE uid=?').bind(actor.sub).all()).results;
 const favorites=(await db.prepare('SELECT lesson FROM devotional_favorites WHERE uid=?').bind(actor.sub).all()).results.map(r=>r.lesson);
 return out({completed,questions,teacher,manager,messages,reader,bookmarks,favorites,deliveryMode:routes.length===3?'groups':'test',routingVersion:routeVersion,receiver:receivingGroups.length>0,receivingGroups});}
 const raw=await request.text();if(raw.length>4096)return out({error:'Mensagem muito longa.'},413);let body;try{body=JSON.parse(raw);}catch{return out({error:'Pedido inválido.'},400);}
 if(body.action==='import-progress'){
 if(typeof body.importId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.importId)||!Array.isArray(body.completed)||body.completed.length<1||body.completed.length>31||body.completed.some(id=>typeof id!=='string'||!/^(?:iebi-2co-[1-7]|iebi-teen-(?:0[89]|[12][0-9]|3[01]))$/.test(id)))return out({error:'Transferência de progresso inválida.'},400);
 const stamp=new Date().toISOString();
 // D1 batch is atomic. A receipt prevents a retry from re-adding a day later undone.
 await db.batch([db.prepare('INSERT INTO devotional_progress(uid,lesson,completed_at) SELECT ?,value,? FROM json_each(?) WHERE NOT EXISTS(SELECT 1 FROM devotional_imports WHERE uid=? AND import_id=?) ON CONFLICT(uid,lesson) DO NOTHING').bind(actor.sub,stamp,JSON.stringify([...new Set(body.completed)]),actor.sub,body.importId),db.prepare('INSERT INTO devotional_imports(uid,import_id,created) VALUES(?,?,?) ON CONFLICT(uid,import_id) DO NOTHING').bind(actor.sub,body.importId,stamp)]);
 return out({ok:true,importId:body.importId});}
 if(body.action==='reader-settings'){
 if(!Number.isInteger(body.font)||body.font<16||body.font>25||!['auto','light','dark','sepia'].includes(body.theme))return out({error:'Preferência de leitura inválida.'},400);
 await db.prepare('INSERT INTO devotional_reader(uid,font,theme) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET font=excluded.font,theme=excluded.theme').bind(actor.sub,body.font,body.theme).run();return out({ok:true});}
 if(body.action==='read-message'){
 if(typeof body.id!=='string'||typeof body.revision!=='string')return out({error:'Pedido inválido.'},400);
 const row=await db.prepare("SELECT answered_at FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) WHERE id=? AND uid=? AND answer<>''").bind(body.id,actor.sub).first();if(!row)return out({error:'Mensagem não encontrada.'},404);if(row.answered_at!==body.revision)return out({error:'A resposta mudou. Atualize a conversa.'},409);
 await db.prepare('INSERT INTO devotional_receipts(uid,message_id,revision) VALUES(?,?,?) ON CONFLICT(uid,message_id) DO UPDATE SET revision=excluded.revision').bind(actor.sub,body.id,body.revision).run();return out({ok:true});}
 if(body.action==='answer-message'){
 const row=typeof body.id==='string'?await db.prepare('SELECT recipient_group,recipient_uid FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) WHERE id=?').bind(body.id).first():null;
 if(!row||!canReceive(row))return out({error:'Somente o responsável desta conversa pode responder.'},403);
 if(typeof body.id!=='string'||typeof body.answer!=='string'||!body.answer.trim()||body.answer.length>2000)return out({error:'Resposta inválida.'},400);
 const result=await db.prepare('UPDATE devotional_messages SET answer=?,answered_at=? WHERE id=?').bind(body.answer.trim(),new Date().toISOString(),body.id).run();return result.meta.changes?out({ok:true}):out({error:'Mensagem não encontrada.'},404);}
 if(body.action==='answer'){
 if(!teacher)return out({error:'Somente professores vinculados podem responder.'},403);
 if(typeof body.id!=='string'||typeof body.answer!=='string'||!body.answer.trim()||body.answer.length>2000)return out({error:'Resposta inválida.'},400);
 const result=await db.prepare('UPDATE devotional_questions SET answer=?,answered_at=? WHERE id=?').bind(body.answer.trim(),new Date().toISOString(),body.id).run();return result.meta.changes?out({ok:true}):out({error:'Pergunta não encontrada.'},404);}
 if(!/^(?:iebi-2co-[1-7]|iebi-teen-(?:0[89]|[12][0-9]|3[01]))$/.test(body.lesson||''))return out({error:'Leitura inválida.'},400);
 if(body.action==='favorite'){
 if(typeof body.favorite!=='boolean')return out({error:'Favorito inválido.'},400);
 await (body.favorite?db.prepare('INSERT INTO devotional_favorites(uid,lesson) VALUES(?,?) ON CONFLICT(uid,lesson) DO NOTHING').bind(actor.sub,body.lesson):db.prepare('DELETE FROM devotional_favorites WHERE uid=? AND lesson=?').bind(actor.sub,body.lesson)).run();return out({ok:true});}
 if(body.action==='position'){
 if(!Number.isInteger(body.section)||body.section<0||body.section>5||typeof body.fraction!=='number'||!Number.isFinite(body.fraction)||body.fraction<0||body.fraction>1)return out({error:'Posição de leitura inválida.'},400);
 await db.batch([db.prepare('INSERT INTO devotional_bookmarks(uid,lesson,section,fraction,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(uid,lesson) DO UPDATE SET section=excluded.section,fraction=excluded.fraction,updated_at=excluded.updated_at').bind(actor.sub,body.lesson,body.section,body.fraction,new Date().toISOString()),db.prepare('INSERT INTO devotional_reader(uid,last_lesson) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET last_lesson=excluded.last_lesson').bind(actor.sub,body.lesson)]);return out({ok:true});}
 if(body.action==='progress'){
 if(typeof body.completed!=='boolean')return out({error:'Progresso inválido.'},400);
 await (body.completed?db.prepare('INSERT INTO devotional_progress(uid,lesson,completed_at) VALUES(?,?,?) ON CONFLICT(uid,lesson) DO NOTHING').bind(actor.sub,body.lesson,new Date().toISOString()):db.prepare('DELETE FROM devotional_progress WHERE uid=? AND lesson=?').bind(actor.sub,body.lesson)).run();return out({ok:true});}
 if(body.action==='message'){
 if(!['adolescentes','jovens','juniores'].includes(body.group))return out({error:'Escolha seu grupo.'},400);
 if(!['question','prayer','vent'].includes(body.kind)||typeof body.message!=='string'||!body.message.trim()||body.message.length>1000)return out({error:'Escreva uma mensagem de até 1.000 caracteres.'},400);
 const since=new Date(Date.now()-86400000).toISOString();const count=await db.prepare('SELECT count(*) AS n FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) WHERE uid=? AND created>=?').bind(actor.sub,since).first();if(count.n>=10)return out({error:'Você já enviou 10 mensagens hoje. Aguarde para enviar mais.'},429);
 const recipient=body.routingVersion===undefined?null:routes.find(r=>r.group===body.group);
 if(body.routingVersion!==undefined&&(!recipient||body.routingVersion!==routeVersion))return out({error:'O responsável mudou. Atualize a conversa antes de enviar.'},409);
 const id=crypto.randomUUID();await db.prepare('INSERT INTO devotional_messages(id,uid,name,lesson,kind,message,created,recipient_group,recipient_uid) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,actor.sub,String(actor.name||'Integrante').slice(0,80),body.lesson,body.kind,body.message.trim(),new Date().toISOString(),body.group,recipient?.uid||null).run();
 if(recipient?.emailNotify&&options.notify){const task=Promise.resolve(options.notify({id,group:body.group,recipient})).catch(()=>{});if(options.waitUntil)options.waitUntil(task);else await task;}
 return out({ok:true,deliveryMode:recipient?'groups':'test'});}
 if(body.action==='question'){
 if(typeof body.question!=='string'||!body.question.trim()||body.question.length>500)return out({error:'Use uma pergunta de até 500 caracteres.'},400);
 const since=new Date(Date.now()-86400000).toISOString();const count=await db.prepare('SELECT count(*) AS n FROM devotional_questions WHERE uid=? AND created>=?').bind(actor.sub,since).first();if(count.n>=10)return out({error:'Você já enviou 10 perguntas hoje. Aguarde para enviar mais.'},429);
 await db.prepare('INSERT INTO devotional_questions(id,uid,name,lesson,question,created) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),actor.sub,String(actor.name||'Integrante').slice(0,80),body.lesson,body.question.trim(),new Date().toISOString()).run();return out({ok:true});}
 return out({error:'Ação inválida.'},400);
 }catch{return out({error:'Não foi possível acessar os devocionais. Tente novamente.'},503);}
}
