const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('app/index.html','utf8');let count=0;
for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/\bsrc\s*=/.test(match[1]))continue;new vm.Script(match[2],{filename:'inline-'+(++count)});}
assert(count>=2);assert.equal((html.match(/src="\/devotionals.js"/g)||[]).length,1);assert(html.lastIndexOf('src="/devotionals.js"')>html.lastIndexOf('src="/radio.js"'));
console.log('PASS: inline script syntax and devotional script footer order.');
