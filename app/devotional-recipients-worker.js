const groups=['adolescentes','jovens','juniores'];
export async function getDevotionalRouting(env){
 const db=env.LOUVOR_DB;
 await db.prepare("CREATE TABLE IF NOT EXISTS devotional_routing(id INTEGER PRIMARY KEY,data TEXT NOT NULL,version INTEGER NOT NULL)").run();
 const row=await db.prepare('SELECT data,version FROM devotional_routing WHERE id=1').first();
 return {routes:row?JSON.parse(row.data):[],version:row?.version||0};
}
export async function handleDevotionalRecipients(request,env,identity){
 const out=(d,s=200)=>Response.json(d,{status:s,headers:{'Cache-Control':'private, no-store'}});
 const actor=await identity(request);
 if(!actor||actor.email_verified!==true||String(actor.email||'').toLowerCase()!=='manager@example.invalid')return out({error:'Área exclusiva do gestor.'},403);
 if(!['GET','POST'].includes(request.method))return out({error:'Método inválido.'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return out({error:'Origem inválida.'},403);
 const db=env.LOUVOR_DB,current=await getDevotionalRouting(env);
 await db.prepare('CREATE TABLE IF NOT EXISTS devotional_test_archive(id TEXT PRIMARY KEY,archived_at TEXT NOT NULL)').run();
 const accounts=(await db.prepare("SELECT id AS uid,json_extract(data,'$.email') AS email,COALESCE(json_extract(data,'$.memberName'),json_extract(data,'$.displayName'),'Integrante') AS name FROM app_documents WHERE collection='users' AND deleted=0 ORDER BY name,id").all()).results;
 if(request.method==='GET'){
 const tables=(await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('devotional_messages','devotional_mail')").all()).results.map(r=>r.name);
 let deliveries=[];
 if(tables.includes('devotional_messages')){const columns=(await db.prepare('PRAGMA table_info(devotional_messages)').all()).results;if(columns.some(c=>c.name==='recipient_uid')){const rows=(await db.prepare("SELECT m.id,m.recipient_group,m.recipient_uid,m.created,"+(tables.includes('devotional_mail')?"e.status":"NULL")+" AS email_status FROM (SELECT * FROM devotional_messages WHERE id NOT IN (SELECT id FROM devotional_test_archive)) m "+(tables.includes('devotional_mail')?"LEFT JOIN devotional_mail e ON e.message_id=m.id ":"")+"WHERE m.recipient_uid IS NOT NULL ORDER BY m.created DESC LIMIT 15").all()).results;deliveries=rows.map(r=>({id:r.id,group:r.recipient_group,created:r.created,appAssigned:current.routes.some(t=>t.group===r.recipient_group&&t.uid===r.recipient_uid),emailStatus:r.email_status||'unavailable'}));}}
 return out({...current,accounts,deliveries});
 }
 let body;try{const raw=await request.text();if(raw.length>4096)return out({error:'Pedido muito grande.'},413);body=JSON.parse(raw);}catch{return out({error:'Pedido inválido.'},400);}
 if(body.action==='archive-tests'||body.action==='restore-tests'){
 const exists=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='devotional_messages'").first();if(!exists)return out({ok:true,count:0});
 const match="uid=? AND (message LIKE '[TESTE TÉCNICO]%' OR message LIKE '[TESTE AUTOMÁTICO 30/11]%')";
 const result=body.action==='archive-tests'?await db.prepare('INSERT INTO devotional_test_archive(id,archived_at) SELECT id,? FROM devotional_messages WHERE '+match+' ON CONFLICT(id) DO NOTHING').bind(new Date().toISOString(),actor.sub).run():await db.prepare('DELETE FROM devotional_test_archive WHERE id IN (SELECT id FROM devotional_messages WHERE '+match+')').bind(actor.sub).run();
 return out({ok:true,count:result.meta.changes});
 }
 if(!Number.isInteger(body.version)||body.version<0||!Array.isArray(body.routes)||body.routes.length!==3)return out({error:'Confira os três grupos.'},400);
 const routes=[];
 for(const group of groups){
  const value=body.routes.find(r=>r?.group===group),account=accounts.find(a=>a.uid===value?.uid);
  if(!account||typeof account.email!=='string'||!account.email||typeof value.emailNotify!=='boolean')return out({error:'Escolha uma conta cadastrada para cada grupo.'},400);
  routes.push({group,uid:account.uid,email:account.email.trim().toLowerCase(),emailNotify:value.emailNotify});
 }
 await db.prepare("INSERT INTO devotional_routing(id,data,version) VALUES(1,'[]',0) ON CONFLICT(id) DO NOTHING").run();
 const result=await db.prepare('UPDATE devotional_routing SET data=?,version=version+1 WHERE id=1 AND version=?').bind(JSON.stringify(routes),body.version).run();
 if(!result.meta.changes)return out({error:'A configuração mudou. Reabra antes de salvar.'},409);
 return out({ok:true,routes,version:body.version+1});
}
export async function notifyDevotionalMail(env,message){
 if(!message.recipient?.emailNotify||!env.IEBI_MAIL_URL||!env.IEBI_MAIL_SECRET)return;
 const destination=new URL(env.IEBI_MAIL_URL);
 if(destination.origin!=='https://script.google.com'||!destination.pathname.startsWith('/macros/s/')||!destination.pathname.endsWith('/exec'))return;
 const db=env.LOUVOR_DB;
 await db.prepare('CREATE TABLE IF NOT EXISTS devotional_mail(message_id TEXT PRIMARY KEY,status TEXT NOT NULL,at TEXT NOT NULL)').run();
 const claim=await db.prepare("INSERT INTO devotional_mail(message_id,status,at) VALUES(?,'pending',?) ON CONFLICT(message_id) DO NOTHING").bind(message.id,new Date().toISOString()).run();
 if(!claim.meta.changes)return;
 let status='failed';
 try{
  const response=await fetch(destination,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),body:JSON.stringify({secret:env.IEBI_MAIL_SECRET,mode:'broadcast',recipients:[message.recipient.email],message:'Nova conversa privada no Devocional da Juventude · '+({adolescentes:'Adolescentes (Alex e Lívia)',jovens:'Jovens (Leandro e Cris)',juniores:'Juniores (Daniel e Morgana)'}[message.group]||'Seu grupo')+'. Entre no app para ler e responder: https://iebi.pages.dev/#/devocionais/juventude/falar'})});
  const result=await response.json();if(response.ok&&result.ok===true&&result.count===1)status='sent';
 }catch{}
 await db.prepare('UPDATE devotional_mail SET status=?,at=? WHERE message_id=?').bind(status,new Date().toISOString(),message.id).run();
}
