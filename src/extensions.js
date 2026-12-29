// Extra tasks are data, never JavaScript. Reject unknown test formats.
function parseTask(o,verify=false){
 const fail=()=>{throw Error(T.badTask)};
 const str=(s,max=2500)=>{if(typeof s!=='string'||!s.trim()||s.length>max)fail();return s};
 const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
 if(o?.format!=='FA205-Task/1'||! /^[a-z0-9-]{1,60}$/.test(str(o.id,60)))fail();
 const a={format:o.format,id:o.id,title:str(o.title,100),text:str(o.text),hint:str(o.hint),why:str(o.why),solution:str(o.solution,10000),page:o.page};
 if(!Number.isInteger(a.page)||a.page<1||a.page>9)fail();
 const t=o.test;
 if(!t||typeof t!=='object')fail();
 switch(t.kind){
  case 'port':case 'pwm':
   if(!byte(t.value))fail();
   a.test={kind:t.kind,value:t.value,mask:255,segments:t.segments===true};break;
  case 'trace':
   if(!Number.isInteger(t.ms)||t.ms<1||t.ms>65535||!Array.isArray(t.values)||t.values.length<2||t.values.length>64||!t.values.every(byte))fail();
   a.test={kind:t.kind,ms:t.ms,values:t.values,segments:t.segments===true};break;
  case 'lcd':
   if(!Array.isArray(t.lines)||t.lines.length!==2||!t.lines.every(x=>typeof x==='string'&&x.length<=16)||!t.lines.join('').trim())fail();
   a.test={kind:t.kind,lines:t.lines.map(x=>x.trimEnd())};break;
  case 'cases':
   if(!['PORTy','ADC1','ADC2'].includes(t.input)||!['PORTx','PWM'].includes(t.output)||!Array.isArray(t.pairs)||t.pairs.length<2||t.pairs.length>64||!t.pairs.every(p=>Array.isArray(p)&&p.length===2&&p.every(byte)))fail();
   a.test={kind:t.kind,input:t.input,output:t.output,pairs:t.pairs};break;
  default:fail();
 }
 if(verify&&!grade(FA205,a.solution,taskTest(a.test)).ok)fail();
 return a;
}
function taskTest(t){
 if(t.kind!=='cases')return t;
 return {kind:'live',analog:t.input!=='PORTy',channel:t.input==='ADC2'?1:0,pwm:t.output==='PWM',mask:255,pairs:t.pairs};
}
function registerExtras(){
 course.tasks.length=60;course.topics.length=12;
 if(!workspace.extras?.length)return;
 const topic={name:T.extra,goal:T.imported,index:12};course.topics.push(topic);
 workspace.extras.forEach((item,i)=>course.tasks.push({...item,id:60+i,topic,number:'X.'+(i+1),starter:'#include "controller.h"\n\nint main(void)\n{\n    \n}\n',test:taskTest(item.test)}));
}
function installExercise(raw){
 const item=parseTask(JSON.parse(raw),true);
 workspace.extras??=[];
 const ix=workspace.extras.findIndex(x=>x.id===item.id);
 if(ix>=0){if(JSON.stringify(workspace.extras[ix])!==JSON.stringify(item))throw Error(T.duplicateTask);selectUnit(60+ix);return}
 if(workspace.extras.length>=100)throw Error(T.badTask);
 workspace.extras.push(item);registerExtras();selectUnit(course.tasks.length-1);
}
$('addTask').onclick=()=>$('taskFile').click();
$('taskFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>100000)throw Error(T.badTask);
  const raw=await f.text();if($('code')!==ed)return;
  installExercise(raw);status(T.addedTask);
 }catch(error){status(error instanceof SyntaxError?T.badTask:error.message,true)}
};

$('promptFile').onclick=()=>download(document.documentElement?.lang==='en'?'Exercise-Prompt.txt':'Aufgaben-Prompt.txt',document.documentElement?.lang==='en'?BOOK.englishPrompt:BOOK.prompt,'text/plain;charset=utf-8');


