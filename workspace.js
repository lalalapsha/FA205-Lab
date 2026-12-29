const STORAGE='fa205-workspace-v1';
const DEFAULTS={font:14,split:54,school:false,hints:true,colors:true};
const histories=window.restoreState?.histories||new WeakMap();
function makeDoc(name,code='',example=null){
 return {name,code:code.replace(/\r\n?/g,'\n'),example,a:0,b:0,x:0,y:0,dirty:false};
}
function cleanName(value){
 if(typeof value!=='string')return '';
 const name=value.trim().replace(/\.c$/i,'');
 return !name||name.length>100||/[\\/:*?"<>|\x00-\x1f]/.test(name)?'':name+'.c';
}
function uniqueName(name,docs){
 const used=new Set(docs.map(d=>d.name.toLowerCase()));
 let n=1,result=name;
 while(used.has(result.toLowerCase()))result=name.slice(0,-2).slice(0,90)+'-'+(++n)+'.c';
 return result;
}
function decodeWorkspace(raw){
 const data=JSON.parse(raw);
 if(data?.format!=='FA205/1'||!Array.isArray(data.docs)||!data.docs.length||
   !Number.isInteger(data.index)||!data.docs[data.index])throw Error(T.badProject);
 const extras=(Array.isArray(data.extras)?data.extras:[]).map(x=>parseTask(x));
 if(extras.length>100||new Set(extras.map(x=>x.id)).size!==extras.length)throw Error(T.badProject);
 const limit=60+extras.length;
 const docs=[],names=new Set();
 const nat=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 const closed=Array.isArray(data.closed)?data.closed:[];
 for(const d of [...data.docs,...closed]){
  const name=cleanName(d.name);
  if(!name||(docs.length<data.docs.length&&names.has(name.toLowerCase()))||typeof d.code!=='string')throw Error(T.badProject);
  names.add(name.toLowerCase());
  const doc=makeDoc(name,d.code,Number.isInteger(d.example)&&examples[d.example]?d.example:null);
  Object.assign(doc,{dirty:!!d.dirty,a:nat(d.a),b:nat(d.b),x:nat(d.x),y:nat(d.y)});
  doc.board=validBoard(d.board);
  doc.points=Array.isArray(d.points)?[...new Set(d.points.filter(x=>Number.isSafeInteger(x)&&x>0&&x<=100001))]:[];
  if(Number.isInteger(d.assignment)&&d.assignment>=0&&d.assignment<limit){doc.assignment=d.assignment;doc.model=!!d.model}
  docs.push(doc);
 }
 const prefs={...DEFAULTS},p=data.prefs||{};
 for(const k of ['hints','colors','school'])if(typeof p[k]==='boolean')prefs[k]=p[k];
 if(Number.isInteger(p.font)&&p.font>=12&&p.font<=19)prefs.font=p.font;
 if(Number.isInteger(p.split)&&p.split>=40&&p.split<=67)prefs.split=p.split;
 return {format:'FA205/1',extras,closed:docs.splice(data.docs.length).filter(d=>d.assignment!=null&&!d.model),docs,index:data.index,prefs,
  learn:!!data.learn,unit:nat(data.unit)<limit?nat(data.unit):0,doneUnits:Array.isArray(data.doneUnits)?[...new Set(data.doneUnits.filter(n=>Number.isInteger(n)&&n>=0&&n<limit))]:[]};
}
function initialWorkspace(){
 if(window.restoreState?.workspace)return window.restoreState.workspace;
 try{
  const raw=localStorage.getItem(STORAGE);
  if(raw)return decodeWorkspace(raw);
 }catch{}
 return {format:'FA205/1',docs:[makeDoc('main.c')],index:0,prefs:{...DEFAULTS},learn:false,unit:0};
}
const workspace=initialWorkspace();
const current=()=>workspace.docs[workspace.index];
function rememberCursor(){
 const doc=current();
 if(!doc||doc.code!==ed.value)return;
 doc.a=ed.selectionStart;doc.b=ed.selectionEnd;
 doc.x=ed.scrollLeft;doc.y=ed.scrollTop;
}
function persist(){
 try{
  localStorage.setItem(STORAGE,JSON.stringify(workspace));
  $('draft').textContent=T.savedDraft;
 }catch{$('draft').textContent=T.blocked}
}
function tabs(){
 $('documents').innerHTML=workspace.docs.map((d,i)=>
  '<div class="doc '+(i===workspace.index?'current':'')+'"><button data-doc="'+i+'" aria-pressed="'+(i===workspace.index)+'">'+
  (d.dirty?'● ':'')+esc(d.name)+'</button><button data-close="'+i+'" aria-label="'+esc(T.close+' '+d.name)+'">×</button></div>').join('');
 $('filelabel').textContent=current().name;
 const h=histories.get(current());
 $('undo').disabled=!h?.past.length;
 $('redo').disabled=!h?.future.length;
}
function syncDoc(){
 const doc=current();
 $('lesson').hidden=doc.example==null;
 $('lesson').textContent=examples[doc.example]?.task||'';
 tabs();highlight();updateHits();persist();
}
function activate(index){
 releaseKey();rememberCursor();hideMenu();reset();
 workspace.index=index;
 const d=current();
 ed.value=d.code;syncBoard();render();$('gradeResult').textContent='';
 if(workspace.learn&&d.assignment!=null&&!activate.restoring)changeUnit(d.assignment);
 ed.setSelectionRange?.(d.a,d.b);
 ed.scrollTop=d.y;ed.scrollLeft=d.x;
 lastSvg='';
 $('diagram').textContent=T.quelltext_geandert_bitte_erstellen_wahlen;
 lines();syncDoc();paint(-1);
 $('documents').querySelector?.('.current')?.scrollIntoView?.({inline:'nearest',block:'nearest'});
 status(d.code?T.startbereit:T.emptyProgram);
 if(currentTab==='structure'&&d.code.trim())diagram();
}
function openDocument(name,code='',example=null){
 const docs=workspace.docs;
 docs.push(makeDoc(uniqueName(cleanName(name)||'main.c',docs),code,example));
 activate(docs.length-1);
 ed.focus();
}
function closeDoc(i){
 const d=workspace.docs[i];
 if(!d||d.dirty&&(d.assignment==null||d.model)&&!confirm(formatText(T.closeAsk,d.name)))return;
 rememberCursor();
 const old=workspace.index;
 if(d.assignment!=null&&!d.model)(workspace.closed??=[]).push(d);
 workspace.docs.splice(i,1);
 if(!workspace.docs.length)workspace.docs.push(makeDoc('main.c'));
 if(i===old){
  workspace.index=-1;
  activate(Math.min(i,workspace.docs.length-1));
 }else{
  if(i<old)workspace.index--;
  tabs();persist();
 }
}
function snapshot(d){return {code:d.code,a:d.a,b:d.b,x:d.x,y:d.y}}
function recordEdit(){
 const d=current();
 if(d.code!==ed.value){
  if(!histories.has(d))histories.set(d,{past:[],future:[]});
  const h=histories.get(d);
  h.past.push(snapshot(d));h.future=[];
  if(h.past.length>Math.min(100,Math.max(3,Math.floor(1500000/ed.value.length))))h.past.shift();
  if(d.code.split('\n').length!==ed.value.split('\n').length){d.points=[];lines()}
  d.code=ed.value;d.dirty=true;d.example=null;
 }
 rememberCursor();syncDoc();
}
function historyMove(forward){
 const d=current(),h=histories.get(d);
 if(!h)return;
 const from=forward?h.future:h.past,to=forward?h.past:h.future;
 if(!from.length)return;
 rememberCursor();to.push(snapshot(d));
 Object.assign(d,from.pop(),{dirty:true});
 activate(workspace.index);ed.focus();
}
function setMode(learn){
 workspace.learn=!!learn;
 $('academy').hidden=!learn;
 $('learn').setAttribute?.('aria-pressed',String(!!learn));
 const label=learn?T.testCode:T.syntax_prufen;
 $('check').setAttribute?.('aria-label',label);$('check').setAttribute?.('data-tip',label);
 const caption=$('check').lastChild;if(caption?.nodeType===3)caption.nodeValue=label;
 if(learn)refreshCourse();


 $('free').setAttribute?.('aria-pressed',String(!learn));

 persist();
}
function importProject(text){
 const next=decodeWorkspace(text);
 const merged=[...(workspace.extras||[])];
 const keys=next.extras.map(item=>{
  let i=merged.findIndex(x=>x.id===item.id);
  if(i>=0&&JSON.stringify(item)!==JSON.stringify(merged[i]))throw Error(T.duplicateTask);
  if(i<0)i=merged.push(item)-1;
  return 60+i;
 });
 if(merged.length>100)throw Error(T.badProject);
 workspace.extras=merged;registerExtras();
 const remap=i=>i<60?i:keys[i-60];
 next.unit=remap(next.unit);next.doneUnits=next.doneUnits.map(remap);
 for(const d of [...next.docs,...next.closed]){
  if(d.assignment==null)continue;
  d.assignment=remap(d.assignment);
  if(!d.model){
   const prior=findDraft(d.assignment);
   if(prior){
    if(workspace.closed?.includes(prior)){workspace.closed.splice(workspace.closed.indexOf(prior),1);prior.name=uniqueName(prior.name,workspace.docs);workspace.docs.push(prior)}
    delete prior.assignment;
   }
  }
 }
 (workspace.closed??=[]).push(...next.closed);
 const first=workspace.docs.length;
 for(const d of next.docs){
  d.name=uniqueName(d.name,workspace.docs);
  workspace.docs.push(d);
 }
 workspace.prefs=next.prefs;

 workspace.unit=next.unit;workspace.doneUnits=[...new Set([...(workspace.doneUnits||[]),...next.doneUnits])];applyPrefs();setMode(next.learn);activate(first+next.index);
}
$('documents').onclick=e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.close!==undefined)closeDoc(+b.dataset.close);
 else if(+b.dataset.doc!==workspace.index)activate(+b.dataset.doc);
};
$('new-file').onclick=()=>openDocument('main.c');
$('free').onclick=()=>setMode(false);

$('rename').onclick=()=>{
 const d=current(),value=prompt(T.namePrompt,d.name);
 if(value===null)return;
 const name=cleanName(value);
 if(!name||workspace.docs.some(other=>other!==d&&other.name.toLowerCase()===name.toLowerCase()))return status(T.invalidName,true);
 d.name=name;tabs();persist();
};
$('save').onclick=()=>{
 download(current().name,ed.value,'text/plain;charset=utf-8');
 current().dirty=false;tabs();persist();
};
$('projectSave').onclick=()=>{
 rememberCursor();
 const raw=JSON.stringify(workspace);
 if(new Blob([raw]).size>10000000)return status(T.badProject,true);
 download('FA205.fa205',raw,'application/json');
};
function bindFile(button,input,project){
 $(button).onclick=()=>$(input).click();
 $(input).onchange=async e=>{
  const f=e.target.files[0];e.target.value='';
  if(!f)return;
  if(f.size>(project?10000000:100000))return status(project?T.badProject:T.datei_zu_gro_hochstgro_e_100,true);
  try{
  const text=await f.text();
  if($('code')!==ed)return;
   if(project)importProject(text);else openDocument(f.name,text);
  }catch{status(project?T.badProject:T.readFailed,true)}
 };
}
bindFile('open','file',false);
bindFile('projectLoad','project',true);
$('undo').onclick=()=>historyMove(false);
$('redo').onclick=()=>historyMove(true);
