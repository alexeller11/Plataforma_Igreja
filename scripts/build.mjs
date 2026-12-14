import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const out='dist';
const config=JSON.parse(process.env.IEBI_BUILD_CONFIG||'null');
if(!Array.isArray(config?.replacements))throw Error('IEBI_BUILD_CONFIG ausente ou inválido; publicação bloqueada.');
for(const [from,to] of config.replacements)if(typeof from!=='string'||!from||typeof to!=='string'||!to)throw Error('Configuração inválida');
fs.rmSync(out,{recursive:true,force:true});fs.cpSync('app',out,{recursive:true});
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){walk(file);continue;}if(!/\.(js|html|json|css|txt)$/.test(entry.name)||file.includes(path.sep+'vendor'+path.sep))continue;let text=fs.readFileSync(file,'utf8');for(const [from,to] of config.replacements)text=text.replaceAll(from,to);text=text.replaceAll('__IEB_BUILD_COMMIT__',process.env.GITHUB_SHA||'local');if(/CONFIGURE_LOCALLY|(?:manager|radio-editor|teacher-one|teacher-two|teacher-three)@example\.invalid/.test(text))throw Error('Configuração incompleta em '+entry.name);if(entry.name==='sw.js')text=text.replace("const CACHE='louvor-v422';","const CACHE='louvor-v422-"+(process.env.GITHUB_SHA||'local').slice(0,12)+"';");fs.writeFileSync(file,text);if(entry.name.endsWith('.js'))execFileSync(process.execPath,['--check',file],{stdio:'pipe'});}}
walk(out);
const worker=fs.readFileSync(out+'/_worker.js','utf8');
if(!worker.includes('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'))throw Error('Endpoint público de certificados Firebase incorreto');

fs.writeFileSync(out+'/deployment.json',JSON.stringify({commit:process.env.GITHUB_SHA||'local',source:'github-actions',version:'4.22'}));
console.log('Build validado; configurações não são exibidas nem guardadas em artefatos.');
