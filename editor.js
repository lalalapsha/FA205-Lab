const ed=$('code'), menu=$('suggest');
const pairs={'(':')','[':']','{':'}','"':'"',"'":"'"};
function scanCode(s){
 const stack=[],mates=new Map();
 let state='';
 for(let i=0;i<s.length;i++){
  const c=s[i],next=s[i+1],top=stack.at(-1);
  if(state==='//'){if(c==='\n')state='';continue}
  if(state==='/*'){if(c==='*'&&next==='/'){state='';i++}continue}
  if(state){
   if(c==='\\'){i++;continue}
   if(c===state){mates.set(i,top.i);mates.set(top.i,i);stack.pop();state=''}
   else if(c==='\n'){stack.pop();state=''}
   continue;
  }
  if(c==='/'&&(next==='/'||next==='*')){state=c+next;i++;continue}
  if(c in pairs){
   if(c==='"'||c==="'")state=c;
   const fn=c==='('?s.slice(Math.max(0,i-100),i).match(/([a-zA-Z_]\w*)\s*$/)?.[1]:'';
   stack.push({c,i,fn,arg:0});
  }else if(top&&c===pairs[top.c]){
   mates.set(i,top.i);mates.set(top.i,i);stack.pop();
  }else if(c===','&&top)top.arg++;
 }
 return {state,stack,mates};
}
const portOptions=['PORTx','PORTy'],dirOptions=['IN','OUT'];
const slots={
 byte_init:[portOptions,dirOptions],byte_read:[portOptions],byte_write:[portOptions,['0','255']],
 bit_init:[portOptions,[...'01234567'],dirOptions],bit_read:[portOptions,[...'01234567']],
 bit_write:[portOptions,[...'01234567'],['0','1']],delay_ms:[['1000','500','100']],
 delay_100us:[['10','100']],lcd_setcursor:[['1','2'],Array.from({length:16},(_,i)=>String(i+1))],
 pwm_duty_cycle:[['0','127','255']]
};
// Tolerant index for unfinished C. Read only the prefix preceding the edited word.
function visibleSymbols(prefix){
 const t=prefix.match(/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*|[A-Za-z_]\w*|\d+|[^\s]/g)?.filter(x=>!/^\/[*/]/.test(x))||[];
 const types=/^(?:void|char|short|int|long|unsigned|signed|u?int(?:8|16|32)_t)$/;
 const id=x=>!!x&&/^[A-Za-z_]\w*$/.test(x);
 const globals=new Map(),layers=[{names:globals}],last=()=>layers.at(-1);
 let decl='',expectName=false,paren=0,bracket=0,initializer=0;
 const closeFor=()=>{while(last().loop&&last().body)layers.pop()};
 for(let i=0;i<t.length;i++){
  const x=t[i];
  if(x[0]==='#'){
   const m=x.match(/^#\s*define\s+(\w+)\s+(\S+)/);
   if(m)globals.set(m[1],{type:'#define '+m[2],port:/^PORT[xy]$/.test(m[2])});
   continue;
  }
  if(initializer){if(x==='{')initializer++;if(x==='}')initializer--;continue}
  if(x==='{'&&t[i-1]==='='){initializer++;continue}
  if(x==='{'){layers.push({names:new Map()});decl='';expectName=false;continue}
  if(x==='}'){
   if(layers.length>1)layers.pop();
   if(last().params)layers.pop();
   closeFor();decl='';expectName=false;continue;
  }
  if(x==='for'&&t[i+1]==='('){
   layers.push({names:new Map(),loop:true,depth:paren});continue;
  }
  if(x==='('){paren++;continue}
  if(x===')'){
   paren=Math.max(0,paren-1);
   if(last().loop&&last().depth===paren)last().body=true;
   continue;
  }
  if(x==='['){bracket++;continue}
  if(x===']'){bracket--;continue}
  if(x===';'){decl='';expectName=false;closeFor();continue}
  if(bracket||paren>(last().loop&&!last().body?1:0))continue;
  if(types.test(x)&&(t[i-1]!=='('||t[i-2]==='for')){
   decl=expectName?decl+' '+x:x;expectName=true;continue;
  }
  if(x===','&&decl){expectName=true;continue}
  if(!expectName||!id(x))continue;
  expectName=false;
  if(t[i+1]==='('){
   const args=new Map();
   i+=2;
   let ty='';
   for(;i<t.length&&t[i]!==')';i++){
    if(types.test(t[i]))ty=(ty+' '+t[i]).trim();
    else if(t[i]===',')ty='';
    else if(id(t[i])&&ty)args.set(t[i],{type:ty});
   }
   if(x!=='main')globals.set(x,{type:decl+' ()',fn:true,count:args.size});
   if(t[i+1]==='{')layers.push({params:true,names:args});
   decl='';continue;
  }
  last().names.set(x,{type:decl+(t[i+1]==='['?'[]':'')});
 }
 const names=new Map();
 for(const layer of layers.reverse())for(const [name,data] of [...layer.names].reverse())if(!names.has(name))names.set(name,data);
 return {names,expectName};
}
let symbolInfo=new Map();
function suggestions(src,pos,force){
 const head=src.slice(0,pos),{state,stack}=scanCode(head),top=stack.at(-1);
 if(state)return [];
 const word=head.match(/[a-zA-Z_]\w*$|\d+$/)?.[0]||'';
 const before=head.slice(0,pos-word.length).trimEnd();
 const fn=top?.fn,idx=top?.arg;
 if(!force&&!word&&!/[,(]$/.test(before))return [];
 const prefix=head.slice(0,pos-word.length);
 if(/^\s*#\s*(include|define)\b[^\n]*$/.test(prefix.split('\n').pop()))return [];
 const scope=visibleSymbols(prefix);
 symbolInfo=scope.names;
 if(scope.expectName&&!force)return [];
 const count=Object.hasOwn(FA205.API,fn)?FA205.API[fn]:symbolInfo.get(fn)?.count;
 const inCall=idx<count&&/[,(]$/.test(before);
 if(!force&&!inCall&&!word)return [];
 const names=[...symbolInfo.keys()];
 if(!force&&names.includes(word))return [];
 const vars=names.filter(k=>!symbolInfo.get(k).fn);
 const aliases=vars.filter(k=>symbolInfo.get(k).port);
 const choices=inCall?slots[fn]?.[idx]||[]:[];
 const values=inCall?[...choices,...(choices===portOptions?aliases:vars),...(!choices.length?['adc_in1','adc_in2','byte_read','bit_read']:[])]:[];
 if(word||!inCall)values.push(...names);
 if((word||!inCall)&&(force||word.length>=2||inCall))values.push(...Object.keys(FA205.API));
 return [...new Set(values)].filter(v=>v.startsWith(word)&&v!==word);
}
let list=[],active=0,anchor=0,source='',cursor=-1;
function hideMenu(){menu.style.display='none';list=[]}
function change(a,b,text,left=text.length,right=left){
 rememberCursor();
 ed.focus();ed.setSelectionRange(a,b);
 ed.setRangeText(text,a,b,'end');
 ed.setSelectionRange(a+left,a+right);
 edited();
 hideMenu();paint();
}
function acceptItem(i){
 if(!list[i]||ed.value!==source||ed.selectionStart!==cursor)return hideMenu();
 const end=cursor+(ed.value.slice(cursor).match(/^\w+/)?.[0].length||0);
 change(anchor,end,list[i]);
}
function complete(force=true){
 if(!force&&!workspace.prefs.hints)return hideMenu();
 hideMenu();
 if(ed.selectionStart!==ed.selectionEnd)return;
 source=ed.value;cursor=ed.selectionStart;
 list=suggestions(source,cursor,force);
 if(!list.length)return;
 anchor=cursor-(source.slice(0,cursor).match(/[A-Za-z_]\w*$|\d+$/)?.[0].length||0);
 active=0;menu.innerHTML='';
 list.forEach((v,i)=>{
  const b=document.createElement('button');b.textContent=v;b.type='button';
  const info=symbolInfo.get(v);
  if(info)b.setAttribute?.('data-kind',info.type);
  b.onmousedown=e=>e.preventDefault();b.onclick=()=>acceptItem(i);
  b.className=i===0?'chosen':'';menu.append(b);
 });
 menu.style.display='block';menu.scrollTop=0;place();
}
function metrics(){
 const r=ed.getBoundingClientRect(),width=$('cell').getBoundingClientRect().width/10;
 return {x:r.left-ed.scrollLeft,y:r.top+14-ed.scrollTop,width,r};
}
function col(s){let n=0;for(let c of s)n+=c==='\t'?4-n%4:1;return n}
function coords(i,m){
 const rows=ed.value.slice(0,i).split('\n');
 return [m.x+col(rows.at(-1))*m.width,m.y+(rows.length-1)*22];
}
function place(){
 if(!list.length)return;
 const m=metrics(),[x,y]=coords(cursor,m);
 if(y+22<m.r.top||y>=m.r.bottom||x<m.r.left||x>m.r.right)return hideMenu();
 const bottom=y+29,room=window.innerHeight-bottom-8;
 menu.style.maxHeight=Math.min(210,Math.max(92,room))+'px';
 menu.style.left=Math.max(6,Math.min(x,window.innerWidth-menu.offsetWidth-10))+'px';
 menu.style.top=(room>=92?bottom:Math.max(4,y-menu.offsetHeight-7))+'px';
}
let cache='',matches=new Map();
function paint(hover){
 if(!$('mark0'))return;
 const s=ed.value;
 const pos=ed.selectionDirection==='backward'?ed.selectionStart:ed.selectionEnd;
 const rows=s.slice(0,pos).split('\n');
 $('position').textContent=T.lineLabel+rows.length+T.columnLabel+(col(rows.at(-1))+1);
 if(cache!==s){cache=s;matches=scanCode(s).mates}
 const p=ed.selectionStart;
 const i=hover??(matches.has(p)?p:p-1);
 const j=matches.get(i);
 const marks=[$('mark0'),$('mark1')];
 marks.forEach(el=>el.hidden=true);
 if(j===undefined||(hover===undefined&&ed.selectionStart!==ed.selectionEnd))return;
 const m=metrics(),wrap=ed.parentElement.getBoundingClientRect();
 [i,j].forEach((at,k)=>{
  const [x,y]=coords(at,m),el=marks[k];
  if(x<m.r.left||x+m.width>m.r.left+ed.clientWidth+1||y<m.r.top||y+22>m.r.top+ed.clientHeight)return;
  el.style.left=(x-wrap.left)+'px';el.style.top=(y-wrap.top)+'px';
  el.style.width=m.width+'px';el.hidden=false;
 });
}
ed.onmousemove=e=>{
 const m=metrics(),row=Math.floor((e.clientY-m.y)/22),rows=ed.value.split('\n');
 if(row<0||row>=rows.length)return paint();
 let target=(e.clientX-m.x)/m.width,n=0,k=0;
 for(;k<rows[row].length;k++){n+=rows[row][k]==='\t'?4-n%4:1;if(n>target)break}
 const i=rows.slice(0,row).reduce((a,r)=>a+r.length+1,0)+k;
 inspectValue(rows[row],k,e);
 paint(matches.has(i)?i:undefined);
};
ed.onmouseleave=()=>{$('inspect').hidden=true;paint()};
ed.onblur=()=>{hideMenu();paint(-1)};
menu.onpointerdown=e=>e.preventDefault();
ed.onclick=()=>{hideMenu();paint()};
ed.onselect=()=>{if(cursor!==ed.selectionStart)hideMenu();paint()};
ed.onkeyup=()=>paint();
ed.onfocus=()=>paint();
ed.onpointerup=()=>paint();
document.onselectionchange=()=>{if(document.activeElement===ed)paint()};
ed.onscroll=()=>{$('inspect').hidden=true;syncHighlight();$('lines').scrollTop=ed.scrollTop;paint();place()};
window.onresize=()=>{syncHighlight();paint();place()};
window.onscroll=place;
ed.oninput=e=>{edited();paint();if(!e?.isComposing)complete(false)};
ed.onbeforeinput=e=>{
 if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();historyMove(e.inputType==='historyRedo');return}
 rememberCursor();
 if(!e.cancelable||e.isComposing)return;
 const a=ed.selectionStart,b=ed.selectionEnd,s=ed.value,c=e.data;
 if(e.inputType==='deleteContentBackward'&&a===b&&a>0&&a<s.length&&pairs[s[a-1]]===s[a]&&scanCode(s).mates.get(a)===a-1){
  e.preventDefault();change(a-1,a+1,'');return;
 }
 if(e.inputType!=='insertText'||!c||c.length!==1||!'(){}[]"\''.includes(c))return;
 const ctx=scanCode(s.slice(0,a));
 if(a===b&&s[a]===c&&pairs[ctx.stack.at(-1)?.c]===c&&scanCode(s).mates.get(a)<a){
  e.preventDefault();ed.setSelectionRange(a+1,a+1);hideMenu();paint();return;
 }
 if(ctx.state||!(c in pairs))return;
 e.preventDefault();change(a,b,c+s.slice(a,b)+pairs[c],1,1+b-a);
 if(c==='('&&a===b)complete(false);
};
ed.onkeydown=e=>{
 if(e.isComposing||toolShortcut(e))return;
 const a=ed.selectionStart,b=ed.selectionEnd;
 if(e.key==='Escape'){hideMenu();return}
 if(e.ctrlKey&&e.code==='Space'){e.preventDefault();complete();return}
 if(e.ctrlKey&&e.code==='KeyS'){e.preventDefault();$('save').click();return}
 if(list.length&&(a!==b||a!==cursor||source!==ed.value))hideMenu();
 if(list.length&&!e.shiftKey){
  if(['Enter','Tab'].includes(e.key)){e.preventDefault();acceptItem(active);return}
  if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();menu.children[active].className='';
   active=(active+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;
   menu.children[active].className='chosen';menu.children[active].scrollIntoView({block:'nearest'});return;
  }
 }
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))hideMenu();
 if(e.key==='Tab'){
  e.preventDefault();
  if(a===b&&!e.shiftKey)return change(a,b,'    ');
  const start=ed.value.lastIndexOf('\n',a-1)+1;
  const text=ed.value.slice(start,b).split('\n').map(l=>e.shiftKey?l.replace(/^ {1,4}/,''):'    '+l).join('\n');
  change(start,b,text,0,text.length);
 }
 if(e.key==='Enter'){
  e.preventDefault();
  const line=ed.value.slice(0,a).split('\n').pop(),indent=line.match(/^\s*/)[0],block=line.trimEnd().endsWith('{');
  const first='\n'+indent+(block?'    ':'');
  change(a,b,first+(block&&ed.value[b]==='}'?'\n'+indent:''),first.length);
 }
};
$('complete').onclick=()=>{ed.focus();complete()};

document.onclick=e=>{if(!e.target.closest('#suggest')&&e.target.id!=='complete'&&e.target.id!=='code')hideMenu()};

