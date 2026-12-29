'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const parts = ['integers','analysis','engine','dom','examples','view-state','simulation','render','files','diagram',
               'controls','course','grader','board','workspace','highlight','editor','tools','debug','extensions','reader','manual','academy','excerpts','session','tooltips'];
const source = parts.map(id=>read(id+'.js')).join('\n');
const layout = read('layout.html');
const codes=['de','en','ru'];
const languages=Object.fromEntries(codes.map(code=>[code,JSON.parse(read(code+'.json'))]));
const runtime = read('runtime.js');
const required = new Set([...source.matchAll(/\bT\.(\w+)/g),...layout.matchAll(/\{\{(\w+)\}\}/g)].map(m=>m[1]));
const slots = text => (text.match(/\{\d+\}/g)||[]).sort().join();
function validate(messages){
 for(const key of new Set([...required,...codes.flatMap(code=>Object.keys(messages[code]))])){
  for(const lang of codes){
   if(typeof messages[lang][key]!=='string'||!messages[lang][key].trim())
    throw Error('Missing translation: '+lang+'.'+key);
  }
  if(codes.some(code=>slots(messages.de[key])!==slots(messages[code][key])))throw Error('Placeholder mismatch: '+key);
 }
}
validate(languages);
const htmlEscape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const json = obj=>JSON.stringify(obj).replaceAll('<','\\u003c');
const pages = {}, versions={};
const app='const BOOK='+json({core:Buffer.from(read('../vendor/pdfjs/pdf.min.mjs')).toString('base64'),worker:Buffer.from(read('../vendor/pdfjs/pdf.worker.min.mjs')).toString('base64'),license:read('../vendor/pdfjs/LICENSE'),englishPrompt:read('Exercise-Prompt.txt'),prompt:read('Aufgaben-Prompt.txt')})+';\nfunction startApp(T){\n"use strict";\n'+read('format.js')+'\n'+source+'\n}';
for(const [lang,T] of Object.entries(languages)){
 const markup=require("./icons.cjs")(layout.replace(/\{\{(\w+)\}\}/g,(_,key)=>htmlEscape(T[key])),lang,T);
 pages[lang]={title:T.title,markup,messages:T};
 versions[lang]=markup+'<script>'+app+'\nstartApp('+json(T)+')</script>';
}
const script=app+'\n'+runtime+'\nmountLab('+json(pages)+');';
new vm.Script(script);
if(/<\/script/i.test(script))throw Error('Unexpected script terminator');
const html='<!doctype html><html lang="de"><head><meta charset="utf-8">'+
 '<meta name="viewport" content="width=device-width,initial-scale=1"><title>FA205 Lab</title>'+
 '<style>'+read('style.css')+read('lab.css')+'</style></head><body>'+
 '<div id="languages"><span>FA205 Lab · 0.10.6 Public</span><div id="localePicker">'+
 '<button id="localeToggle" aria-controls="localeList" aria-expanded="false"><span id="localeName">Deutsch</span><svg width="14" height="14" aria-hidden="true" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button>'+
 '<div id="localeList" hidden>'+codes.map(code=>'<button id="switch-'+code+'" lang="'+code+'">'+htmlEscape(languages[code].languageName)+'</button>').join('')+'</div></div></div>'+
 '<div id="lab">Bitte im Browser öffnen.</div><script>'+script+'</script></body></html>';
if(require.main===module)fs.writeFileSync(path.join(__dirname,'..','FA205-Lab-Public-0.10.6.html'),html);
module.exports={versions,languages,validate,html,read};


