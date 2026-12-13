const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('app/index.html','utf8'),ux=fs.readFileSync('app/experience.js','utf8'),workspace=fs.readFileSync('app/workspace.js','utf8');
const morning={date:'2026-12-13',time:'08:00',type:'Domingo Manhã',members:['a']};
const night={...morning,time:'19:00',type:'Domingo Noite'};
const future={...morning,date:'2026-12-20'};
let now=Date.parse('2026-12-13T10:59:59.999-03:00'),refresh,count=0;
const c={state:{services:[night,future,morning]},profileMemberKey:()=>'a',memberKey:m=>m,serviceMembers:s=>s.members,
 Date:class extends Date{static now(){return now}},document:{addEventListener(){},querySelector(){return null}},window:{addEventListener(){}},
 currentUser:{},appReady:true,churchArea:'church',route:'inicio',workspacePersonalPaint(){count++},setTimeout(fn){refresh=fn},clearTimeout(){}};
vm.createContext(c);
vm.runInContext(ux.match(/^function experienceServiceOrder.*$/m)[0],c);
vm.runInContext(html.slice(html.indexOf('function serviceUpcoming('),html.indexOf('function renderMyNextCard(')),c);
vm.runInContext(workspace.match(/^function workspaceMyNext.*$/m)[0],c);
vm.runInContext(workspace.slice(workspace.indexOf('(function watchSundayMorning()')),c);
assert.equal(c.workspaceMyNext(),morning);
assert.equal(c.myNextService(),morning);
now++;refresh();assert.equal(count,1);
assert.equal(c.workspaceMyNext(),night);
assert.equal(c.myNextService(),night);
assert.equal(c.serviceUpcoming(morning),false);
night.members=['b'];assert.equal(c.myNextService(),future);
assert.equal(c.serviceUpcoming({...morning,type:'Quarta'}),true);
console.log('PASS Sunday cutoff at 11:00 in Brasilia, membership and automatic refresh');
