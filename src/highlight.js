// Render only escaped text in the non-interactive mirror. The textarea owns the caret.
const lexeme=/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*(?:"|$)|'(?:\\.|[^'\\\n])*(?:'|$)|#\s*(?:include|define)\b|\b(?:0[xX][\dA-Fa-f]+|\d+)[uUlL]*\b|[A-Za-z_]\w*/gm;
function colorCode(src){
 let html='',last=0;
 for(const match of src.matchAll(lexeme)){
  const token=match[0],end=match.index+token.length;
  let kind;
  if(token.startsWith('/'))kind='comment';
  else if(/^["']/.test(token))kind='literal';
  else if(/^(?:if|else|switch|case|default|break|continue|for|while|do|return)$/.test(token)||token[0]==='#')kind='keyword';
  else if(/^(?:u?int(?:8|16|32)_t|int|void|long|unsigned|signed|char)$/.test(token))kind='type';
  else if(/^\d|^(?:PORT[xy]|IN|OUT|[A-Z_][A-Z_0-9]*)$/.test(token))kind='constant';
  else if(Object.hasOwn(FA205.API,token)||/^\s*\(/.test(src.slice(end,end+24)))kind='call';
  if(!kind)continue;
  html+=esc(src.slice(last,match.index))+'<span class="tok-'+kind+'">'+esc(token)+'</span>';
  last=end;
 }
 return html+esc(src.slice(last))+'\n';
}
function syncHighlight(){
 const layer=$('highlight');
 if(layer.hidden||!ed.clientWidth)return;
 Object.assign(layer.style,{left:ed.offsetLeft+'px',width:ed.clientWidth+'px',height:ed.clientHeight+'px'});
 layer.scrollTop=ed.scrollTop;layer.scrollLeft=ed.scrollLeft;
}
function highlight(){
 const enabled=workspace.prefs.colors;
 $('highlight').hidden=!enabled;
 if(enabled)$('highlight').innerHTML=colorCode(ed.value);
 ed.classList.toggle('colored',enabled);
 syncHighlight();
}
function applyPrefs(){
 const prefs=workspace.prefs;
 $('school').checked=prefs.school;
 $('schoolBadge').hidden=!prefs.school;
 for(const id of ['colors','hints'])$(id).checked=prefs[id];
 for(const id of ['font','split'])$(id).value=prefs[id];
 $('workspace').style.setProperty?.('--editor-size',prefs.font+'px');
 $('workspace').style.setProperty?.('--editor-width',prefs.split+'%');
 if(!prefs.hints)hideMenu();
 highlight();paint(-1);
}
for(const id of ['colors','hints','font','split'])$(id).oninput=()=>{
 workspace.prefs[id]=['colors','hints'].includes(id)?$(id).checked:+$(id).value;
 applyPrefs();persist();
};
$('options').onclick=()=>$('settings').showModal();
$('closePrefs').onclick=()=>$('settings').close();
$('settings').onclick=e=>{if(e.target===$('settings')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
$('school').onchange=()=>{
 workspace.prefs.school=$('school').checked;
 reset();lastSvg='';$('diagram').textContent=T.quelltext_geandert_bitte_erstellen_wahlen;
 $('gradeResult').textContent='';
 applyPrefs();persist();status(workspace.prefs.school?T.schoolInfo:T.strictMode);
};
let expanded=false;
$('focus').onclick=()=>{
 expanded=!expanded;
 $('workspace').classList.toggle('expanded',expanded);
 $('focus').textContent=expanded?T.normal:T.focus;
 syncHighlight();paint(-1);
};

