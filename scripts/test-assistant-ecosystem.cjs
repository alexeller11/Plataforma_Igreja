const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('app/assistant-ecosystem.js','utf8');
let allowed=true,radioAllowed=true,network=0;
const lesson={dataset:{owner:'u'},querySelector:s=>({textContent:s==='h1'?'Lição aberta':'Texto da lição'})};
const c={Date,Intl,AbortSignal,currentUser:{uid:'u',getIdToken:async()=>'token'},churchArea:'ebd',ebdGroup:'adolescentes',ebdClasses:{adolescentes:'Adolescentes'},document:{querySelector:()=>lesson},aiContext:()=>({screen:'ebd'}),ebdApi:async()=>{network++;if(!allowed)throw Error('403');return {lessons:[{date:'2099-01-01',title:'Estudo cadastrado'}],schedule:[{date:'2099-01-01',teacher:'Professor autorizado'}],teachers:[{email:'private@example.com'}]}},fetch:async()=>({ok:radioAllowed,json:async()=>({date:'2099-01-01',blocks:[{start:64800,name:'Sintonia total'}],tracks:[{author:'private'}]})}),fmtDate:d=>({full:d})};
vm.createContext(c);vm.runInContext(source,c);
(async()=>{
 let ctx=c.aiContext();assert.equal(ctx.lesson.title,'Lição aberta');assert(!JSON.stringify(ctx).includes('private'));
 lesson.dataset.owner='other';assert(!c.aiContext().lesson);lesson.dataset.owner='u';
 let answer=await c.aiEcosystemAnswer('Quem é o professor da EBD adolescentes?');assert(answer.includes('Professor autorizado'));assert(!answer.includes('private@example'));
 allowed=false;answer=await c.aiEcosystemAnswer('Quem é o professor da EBD adolescentes?');assert(answer.includes('permissão'));assert(!answer.includes('Professor autorizado'));
 answer=await c.aiEcosystemAnswer('Qual é a programação da rádio hoje?');assert(answer.includes('18:00 · Sintonia total'));assert(!answer.includes('private'));radioAllowed=false;assert((await c.aiEcosystemAnswer('Qual é a programação da rádio hoje?')).includes('Não consegui'));
 assert((await c.aiEcosystemAnswer('Mostre os pedidos de oração')).includes('Não consulto'));
 assert.equal(await c.aiEcosystemAnswer('Explique Romanos 12'),null);
 for(const area of ['ebd','radio','sound','communication','cells','devotionals','pastoral','church']){c.churchArea=area;assert(c.aiExamples().length>=3);}
 const worker=fs.readFileSync('app/_worker.js','utf8');const bounded=worker.slice(worker.indexOf('function assistantBoundedContext'),worker.indexOf('async function geminiJson'));
 vm.runInContext(bounded,c);ctx=c.assistantBoundedContext({screen:'ebd',lesson:{title:'t'.repeat(500),text:'x'.repeat(30000),teacherEmail:'secret'},messages:['secret'],prayers:['secret'],contacts:['secret']});
 assert.equal(ctx.lesson.title.length,160);assert.equal(ctx.lesson.text.length,24000);assert(!JSON.stringify(ctx).includes('secret'));assert.equal(ctx.lesson.truncated,true);
 assert.equal(await c.aiEcosystemAnswer('Qual é o objetivo desta lição?'),null);
 assert.equal(await c.aiEcosystemAnswer('Quem foi Elimas nesta lição?'),null);
 assert.equal(await c.aiEcosystemAnswer('Quais perguntas posso fazer aos alunos sobre esta lição?'),null);
 c.churchArea='devotionals';c.teenView='today';c.devotionalDay=0;c.teenDevotions=[{title:'Leitura pública',reading:'2 Coríntios 1:3–7',mission:'Reserve cinco minutos',prayer:'Oração publicada'}];c.devotionalData={messages:[{message:'segredo privado'}],completed:['x']};
 ctx=c.aiContext();assert.equal(ctx.devotional.title,'Leitura pública');assert(!JSON.stringify(ctx).includes('segredo privado'));
 assert((await c.aiEcosystemAnswer('Qual é o desafio do devocional que estou lendo?')).includes('Reserve cinco minutos'));
 c.teenView='talk';assert(!c.aiContext().devotional);c.teenView='today';
 ctx=c.assistantBoundedContext({devotional:{...c.teenDevotions[0],day:1,messages:['segredo privado']}});assert.equal(ctx.devotional.day,1);assert(!JSON.stringify(ctx).includes('segredo privado'));
 const help=fs.readFileSync('app/assistant-guide.js','utf8');for(const label of ['Som','EBD','Células','Rádio 70x7','Juventude','Comunicação','Pastoral'])assert(help.includes(label));
 assert(worker.includes('body.question) ? body.songs || [] : []'));assert(assistantGuard());
 function assistantGuard(){return fs.readFileSync('app/assistant.js','utf8').includes('aiCatalogue(q):[]');}
 assert(worker.includes('!catalogue.length || !/m[uú]sic')); // No unrelated song-only fallback.
 const assistant=fs.readFileSync('app/assistant.js','utf8');
 vm.runInContext(assistant.slice(assistant.indexOf('async function aiScaleAnswer'),assistant.indexOf('function aiServiceAnswer')),c);
 const day=c.aiQuestionDay('quarta');assert.equal(new Date(day+'T12:00Z').getUTCDay(),3);
 c.state={services:[{id:'s',date:c.aiQuestionDay('domingo'),type:'Domingo Noite'}]};c.churchServiceWhen=s=>s.date;c.ministryApi=async m=>{assert.equal(m,'som');return{roles:['Mesa'],scales:{s:{Mesa:['Técnico']}}}};
 answer=await c.aiScaleAnswer('Quem está na escala do som domingo à noite?');assert(answer.includes('Mesa · Técnico'));
 vm.runInContext(assistant.slice(assistant.indexOf('function aiServiceAnswer')),c);assert.equal(c.aiServiceAnswer('Como o tema do culto informado pela Pastoral chega ao Louvor e à Comunicação?'),null);assert.equal(c.aiServiceAnswer('Como escolho as roupas do culto?'),null);
 assert(fs.readFileSync('app/sw.js','utf8').includes('/assistant-ecosystem.js'));
 assert(fs.readFileSync('app/index.html','utf8').includes('/assistant-ecosystem.js'));
 console.log('PASS: ecosystem examples, authorized EBD/radio consultation, denied access, owner isolation, safe bounded context, private conversation exclusion and sound scale at night.');
})().catch(e=>{console.error(e);process.exitCode=1;});
