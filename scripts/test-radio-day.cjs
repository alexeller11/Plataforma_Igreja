const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// Use the client handlers with controlled responses. Deliberately ignore abort
// in fetch so an already-delivered old response can still reach the client.
const ui = {radioDay:{}, radioPublish:{}, radioDraftLabel:{}, radioStatus:{}};
const noop = () => {};
const writes = [];
let accept = true;
let request;
const reply = (date, version) => ({
  ok:true, json:async () => ({
    date, version, canEdit:true, serverNow:Date.now(), programDate:'2026-12-01',
    tracks:[{id:date,title:date,duration:30}], program:[{start:60,trackId:date}], blocks:[]
  })
});
const app = {
  document:{
    createElement:()=>({append:noop,addEventListener:noop,setAttribute:noop}),
    getElementById:id=>ui[id],querySelector:()=>null,body:{append:noop},addEventListener:noop
  },
  currentUser:{uid:'test',getIdToken:async()=>'fixture'},
  auth:{onAuthStateChanged:noop},churchArea:'radio',churchOpen:noop,churchRender:noop,
  appLocationUrl:noop,confirm:()=>accept,addEventListener:noop,setInterval:noop,
  AbortController,setTimeout,clearTimeout,
  fetch:async (url,opts)=>{
    if(opts.method==='PUT'){
      writes.push(JSON.parse(opts.body));
      return {ok:true};
    }
    const date=new URL(url,'https://example.invalid').searchParams.get('date');
    if(date==='2026-12-12')return {ok:false,json:async()=>({error:'offline'})};
    if(date==='2026-12-13')return new Promise(resolve=>{request=resolve;});
    if(date==='2026-12-15')return reply('2026-12-11',3);
    return reply(date,Number(date.slice(-2)));
  }
};
app.window=app;
vm.runInNewContext(fs.readFileSync('app/radio.js','utf8'),app);
app.churchRender=noop;
const select=date=>{ui.radioDay.value=date;return app.radioLoadDay();};
(async()=>{
  await select('2026-12-11');
  app.radioSetRepeat(true);
  accept=false;
  await select('2026-12-14');
  assert.equal(ui.radioDay.value,'2026-12-11');
  accept=true;
  await select('2026-12-12');
  assert.equal(ui.radioDay.value,'2026-12-11');
  assert.match(ui.radioStatus.textContent,/rascunho/);
  assert.equal(ui.radioPublish.disabled,false);
  await select('2026-12-15');
  assert.equal(ui.radioDay.value,'2026-12-11');
  await app.radioPublish();
  assert.equal(writes[0].repeat,true);
  assert.equal(writes[0].date,'2026-12-11');
  app.radioSetRepeat(true);
  const slow=select('2026-12-13');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ui.radioPublish.disabled,true);
  await app.radioPublish();
  assert.equal(writes.length,1);
  await select('2026-12-14');
  request(reply('2026-12-13',13));
  await slow;
  app.radioSetRepeat(true);
  ui.radioDay.value='2026-12-16';
  await app.radioPublish();
  assert.equal(writes.length,1);
  ui.radioDay.value='2026-12-14';
  await app.radioPublish();
  assert.equal(writes.length,2);
  const {date,version,items,blocks}=writes[1];
  assert.equal(date,'2026-12-14');
  assert.equal(version,14);
  assert.equal(items[0].trackId,date);
  assert.equal(blocks[0].name,date);
  console.log('PASS: radio day, retained draft, stale responses and publish payload');
})().catch(e=>{console.error(e);process.exitCode=1;});
