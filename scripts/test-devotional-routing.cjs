const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');const sqlite=new DatabaseSync(':memory:');
const db={prepare(sql){let args=[];return{bind(...v){args=v;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return{results:sqlite.prepare(sql).all(...args)};},async run(){const r=sqlite.prepare(sql).run(...args);return{meta:{changes:Number(r.changes)}};}};},async batch(items){for(const item of items)await item.run();}};
const c={Response,URL,Date,JSON,crypto:require('crypto').webcrypto};vm.createContext(c);vm.runInContext(fs.readFileSync('app/devotionals-worker.js','utf8').replace('export async function','async function'),c);
let actor={sub:'student-a',email:'a@example.test',email_verified:true};const call=async(body,options={})=>c.handleDevotionals(new Request('https://app.test/api/devocionais'+(options.alerts?'?alerts=1':''),{method:body?'POST':'GET',headers:body?{Origin:options.origin||'https://app.test'}:{},body:body?JSON.stringify(body):undefined}),{LOUVOR_DB:db,DEVOTIONAL_CONTACT_PHONE:'5511999999999'},()=>actor,()=>false,()=>null,()=>true,routing);

let routing={routes:[],version:0};
(async()=>{
const routes=[{group:'adolescentes',uid:'manager',email:'manager@example.invalid',emailNotify:true},{group:'jovens',uid:'leader-y',email:'y@example.test',emailNotify:true},{group:'juniores',uid:'leader-j',email:'j@example.test',emailNotify:true}];
const sender={sub:'sender',email:'s@example.test',email_verified:true};actor=sender;
await call({action:'message',group:'jovens',lesson:'iebi-2co-1',kind:'vent',message:'legacy'});
routing={routes,version:1};const mail=[];routing.notify=async m=>mail.push(m);
for(const group of ['adolescentes','jovens','juniores']){const response=await call({action:'message',routingVersion:1,group,lesson:'iebi-2co-1',kind:'prayer',message:'private-'+group});assert.equal(response.status,200);}
assert.equal(mail.length,3);assert(!JSON.stringify(mail).includes('private-'));
assert.equal((await call({action:'message',routingVersion:0,group:'jovens',lesson:'iebi-2co-1',kind:'vent',message:'stale'})).status,409);
const dataFor=async a=>{actor=a;return(await call()).json();};
for(const r of routes){const a={sub:r.uid,email:r.email,email_verified:true};const d=await dataFor(a);assert.equal(d.messages.filter(m=>m.canAnswer&&m.deliveryMode==='group').length,1);assert.equal(d.messages.filter(m=>m.deliveryMode==='test').length,r.uid==='manager'?1:0);const own=d.messages.find(m=>m.deliveryMode==='group');assert.equal(own.recipient_group,r.group);assert.equal((await call({action:'answer-message',id:own.id,answer:'reply'})).status,200);a.email_verified=false;assert.equal((await dataFor(a)).messages.filter(m=>m.deliveryMode==='group').length,0);}
const own=await dataFor(sender);assert.equal(own.messages.filter(m=>m.unread).length,3);assert(own.messages.filter(m=>m.kind==='prayer').every(m=>!m.message));
actor={sub:'fake',email:'y@example.test',email_verified:true};assert.equal((await(await call()).json()).messages.length,0);
const id=own.messages.find(m=>m.recipient_group==='jovens'&&m.deliveryMode==='group').id;assert.equal((await call({action:'answer-message',id,answer:'wrong'})).status,403);
routing.routes=routes.map(r=>r.group==='jovens'?{...r,uid:'replacement',email:'r@example.test'}:r);actor={sub:'replacement',email:'r@example.test',email_verified:true};assert.equal((await(await call()).json()).messages.length,0);
console.log('PASS: recipient UID/email verification, per-group isolation, legacy privacy, three email tasks without private content, stale routing, replies and replacement isolation.');
})().catch(e=>{console.error(e);process.exitCode=1});