import fs from 'node:fs';
const target='dist-iebi';
if(!fs.existsSync('dist/deployment.json'))throw Error('Gere primeiro o pacote validado.');
fs.rmSync(target,{recursive:true,force:true});fs.cpSync('dist',target,{recursive:true});
fs.copyFileSync('hosting/iebi-proxy.js',target+'/_worker.js');
fs.writeFileSync(target+'/_routes.json',JSON.stringify({version:1,include:['/api/*'],exclude:[]}));
const metadata=JSON.parse(fs.readFileSync(target+'/deployment.json','utf8'));
fs.writeFileSync(target+'/deployment.json',JSON.stringify({...metadata,address:'iebi.pages.dev',backend:'ministeriolouvor.pages.dev'}));
console.log('Pacote iebi pronto, com frontend estático e API ligada à origem existente.');
