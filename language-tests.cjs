const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const bundle=fs.readFileSync('../FA205-Lab-Public-0.10.6.html','utf8');
const boot=bundle.match(/<script>([\s\S]*)<\/script>/)[1];
function start(storage){
 const nodes=new Map();
 function make(id){
  const el={value:'',style:{},textContent:'',scrollTop:0,scrollLeft:0,selectionStart:0,selectionEnd:0,
   setAttribute(k,v){this[k]=v},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b},
   classList:{toggle(){}},focus(){},select(){},append(){},click(){this.onclick?.()},
   setRangeText(t,a,b){this.value=this.value.slice(0,a)+t+this.value.slice(b)}};
  nodes.set(id,el);return el;
 }
 function add(html){for(const m of html.matchAll(/\bid="([^"]+)"/g))make(m[1])}
 add(bundle.split('<script>')[0]);
 function get(id){assert(nodes.has(id),'Missing '+id);return nodes.get(id)}
 const document={documentElement:{},getElementById:get,createElement:()=>({click(){}}),head:make('head'),querySelectorAll:()=>[]};
 Object.defineProperty(get('lab'),'innerHTML',{set:markup=>add(markup)});
 let now=0,tick=null,allow=false;
 let downloaded;
 const ctx=vm.createContext({document,window:{},Blob,URL:{createObjectURL(blob){downloaded=blob;return 'blob:test'},revokeObjectURL(){}},performance:{now:()=>now},setTimeout(fn){tick=fn;return 1},
   clearTimeout(){tick=null},localStorage:storage,confirm:()=>allow});
 vm.runInContext(boot,ctx);
 return {get,document,download:()=>downloaded.text(),approve(){allow=true},advance(ms){now+=ms;tick?.()}};
}
const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
for(const s of [storage,{getItem(){throw Error()},setItem(){throw Error()}}]){
 const {get,document}=start(s);
 assert.equal(document.documentElement.lang,'de');
 assert.equal(get('academy').hidden,true);
 assert.equal(get('code').value,'');
 get('learn').onclick();
 get('unit').value='3';get('unit').onchange();
 get('code').value='int main(void){return 5;}';get('code').oninput();get('code').setSelectionRange(6,9);

 for(const lang of ['ru','en','de','en','ru']){
  get('switch-'+lang).onclick();
  assert.equal(document.documentElement.lang,lang);
  assert.equal(get('academy').hidden,false);
  assert.equal(get('switch-'+lang)['aria-pressed'],'true');
  assert.equal(get('code').value,'int main(void){return 5;}');
  assert.equal(get('code').selectionStart,6);assert.equal(get('code').selectionEnd,9);
  assert.equal(get('unit').value,'3');assert.match(get('assignment').textContent,/0xABCD/);
  get('check').onclick();assert.equal(get('gradeResult').style.color,'var(--red)');
 }
 assert.equal(start(s).document.documentElement.lang,s===storage?'ru':'de');
}
map.clear();
console.log('Language switching, selection, code, task, persistence and blocked storage passed');
const lab=start(storage),get=lab.get;
const code='int main(void){delay_ms(1000);delay_ms(500);}';
get('code').value=code;get('code').oninput();get('speed').value='fast';
get('run').onclick();lab.advance(300);get('pause').onclick();lab.advance(6000);
get('run').onclick();lab.advance(699);assert.match(get('clock').textContent,/1000\.0/);
lab.advance(1);assert.match(get('clock').textContent,/1500\.0/);
get('new-file').onclick();assert.equal(get('code').value,'');
assert.equal(start(storage).get('code').value,'');
function tab(index,action='doc'){
 get('documents').onclick({target:{closest:()=>({dataset:{[action]:String(index)}})}});
}
tab(0);assert.equal(get('code').value,code);
tab(0,'close');assert.equal(get('code').value,code);
get('query').value='delay_ms';get('replacement').value='wait';
get('replaceAll').onclick();assert.equal(get('code').value,code.replaceAll('delay_ms','wait'));
tab(1);get('code').value='int other;';get('code').oninput();
tab(0);get('undo').onclick();assert.equal(get('code').value,code);
tab(1);assert.equal(get('code').value,'int other;');
get('undo').onclick();assert.equal(get('code').value,'');
get('redo').onclick();assert.equal(get('code').value,'int other;');
lab.approve();tab(1,'close');assert.equal(get('code').value,code);
get('examples').value='3';get('load').onclick();assert.match(get('code').value,/lcd_init/);
tab(0);assert.equal(get('code').value,code);
get('code').value='// <b>\nuint8_t wert = 1;';get('code').oninput();
assert.match(get('highlight').innerHTML,/&lt;b&gt;/);
assert.match(get('highlight').innerHTML,/tok-type/);
get('colors').checked=false;get('colors').oninput();
assert.equal(start(storage).get('highlight').hidden,true);
console.log('Timing, tabs, find/replace, history, examples, syntax colors and persistence passed');
async function exchange(){
 const source='int main(void) {\n    byte_init(PORTx, OUT);\n    byte_write(PORTx, 7);\n}';
 get('code').value=source;get('code').oninput();get('projectSave').click();
 const json=await lab.download(),file=JSON.parse(json);
 assert.equal(file.docs.length,2);
 assert.equal(file.docs[0].code,source);
 async function load(text){
  await get('project').onchange({target:{files:[{size:text.length,text:async()=>text}]}});
 }
 await load(json);
 assert.equal(get('filelabel').textContent,'main-2.c');
 assert.equal(get('code').value,source);
 let state=map.get('fa205-workspace-v1');
 assert.equal(JSON.parse(state).docs.length,4);
 for(const bad of ['{','null',json.replace('FA205/1','unknown'),json.replace('main.c','../main.c')]){
  await load(bad);
  assert.equal(map.get('fa205-workspace-v1'),state);
  assert.equal(get('status').className,'status error');
 }
 get('code').value='#include "controller.h"\n#define LED PORTx\nbyte_init(LED, OUT);';
 get('code').oninput();get('check').click();assert.equal(get('jump').hidden,false);
 get('jump').click();
 assert.equal(get('code').value.slice(get('code').selectionStart,get('code').selectionEnd),'byte_init(LED, OUT);');
 get('comment').click();assert.match(get('code').value,/\/\/ byte_init/);
 get('switch-de').click();get('undo').click();
 assert.doesNotMatch(get('code').value,/\/\/ byte_init/);
 tab(0);assert.equal(get('code').value,source);
 console.log('Project round trip, collisions, invalid files, diagnostic navigation and comment undo passed');
}
exchange().catch(err=>{console.error(err);process.exitCode=1});


