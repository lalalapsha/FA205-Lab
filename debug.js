let runTarget=0,previousValues=new Map();
const cursorLine=()=>ed.value.slice(0,ed.selectionStart).split('\n').length;
function togglePoint(line){
 const doc=current(),pts=doc.points||[];
 doc.points=pts.includes(line)?pts.filter(n=>n!==line):[...pts,line];
 lines();persist();
}
$('lines').onclick=e=>{const i=+e.target.dataset.line;if(i)togglePoint(i)};
$('lines').title=T.bp;
$('point').onclick=()=>togglePoint(cursorLine());
$('clearPoints').onclick=()=>{current().points=[];lines();persist()};
$('target').onclick=()=>{if(!running){runTarget=cursorLine();run()}};
function debugStop(){
 if(machine.done||!(runTarget===machine.line||current().points?.includes(machine.line)))return false;
 runTarget=0;pause();render();
 status(formatText(T.hit,machine.line));
 followLine();return true;
}
function followLine(){
 if(!machine?.line)return;
 const y=(machine.line-1)*22;
 if(y<ed.scrollTop||y+44>ed.scrollTop+ed.clientHeight)ed.scrollTop=Math.max(0,y-ed.clientHeight/3);
}
function debugRows(rows){
 $('stack').textContent=machine?.frames.join(' → ')||'';
 const next=new Map(),changed=new Set();
 for(const v of rows){
  const key=v.name,val=JSON.stringify(v.value);
  if(previousValues.has(key)&&previousValues.get(key)!==val)changed.add(key);
  next.set(key,val);
 }
 previousValues=next;
 $('inspect').hidden=true;
 return changed;
}
function inspectValue(row,k,e){
 const box=$('inspect');box.hidden=true;
 if(!machine||running||!/\w/.test(row[k]||''))return;
 const name=(row.slice(0,k).match(/\w+$/)?.[0]||'')+row.slice(k).match(/^\w+/)[0];
 const v=machine.watches().find(x=>x.name===name);
 if(!v)return;
 box.textContent=v.type+' '+name+' = '+(Array.isArray(v.value)?'['+v.value.slice(0,16).join(', ')+(v.value.length>16?', …':'')+']':v.value??T.nicht_initialisiert);
 box.hidden=false;
 box.style.left=Math.max(6,Math.min(e.clientX,window.innerWidth-box.offsetWidth-8))+'px';
 box.style.top=(e.clientY+box.offsetHeight+26>window.innerHeight?e.clientY-box.offsetHeight-10:e.clientY+20)+'px';
}
