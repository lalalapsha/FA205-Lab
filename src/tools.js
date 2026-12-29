function occurrences(src,term){
 const indexes=[];
 if(term)for(let i=src.indexOf(term);i!==-1;i=src.indexOf(term,i+term.length))indexes.push(i);
 return indexes;
}
function updateHits(){
 if(!$('searchbar').hidden)$('hits').textContent=formatText(T.positionMatch,occurrences(ed.value,$('query').value).length);
}
function openSearch(){
 const selected=ed.value.slice(ed.selectionStart,ed.selectionEnd);
 if(selected&&!selected.includes('\n'))$('query').value=selected;
 hideMenu();$('searchbar').hidden=false;updateHits();
 $('query').focus();$('query').select();
}
function closeSearch(){$('searchbar').hidden=true;ed.focus()}
$('jump').onclick=()=>{
 const rows=ed.value.split('\n'),row=diagnosticLine-1;
 if(!rows[row]&&rows[row]!=='')return;
 const start=ed.value.length-rows.slice(row).join('\n').length;
 ed.focus();ed.setSelectionRange?.(start,start+rows[row].length);
 ed.scrollLeft=0;ed.scrollTop=Math.max(0,row*22-ed.clientHeight/3);
 syncHighlight();
};
function findNext(back=false){
 const term=$('query').value,hits=occurrences(ed.value,term);
 if(!hits.length)return;
 const i=back?(hits.reverse().find(n=>n<ed.selectionStart)??hits[0]):(hits.find(n=>n>=ed.selectionEnd)??hits[0]);
 ed.focus();ed.setSelectionRange(i,i+term.length);
 const rows=ed.value.slice(0,i).split('\n');
 ed.scrollTop=Math.max(0,(rows.length-1)*22-ed.clientHeight/3);
 ed.scrollLeft=Math.max(0,col(rows.at(-1))*metrics().width-ed.clientWidth/3);
 syncHighlight();paint(-1);
}
function replaceMatches(all){
 const term=$('query').value,value=$('replacement').value;
 if(!term||!ed.value.includes(term))return;
 if(all){
  const size=ed.value.length+occurrences(ed.value,term).length*(value.length-term.length);
  if(size>Math.max(ed.value.length,100000))return status(T.datei_zu_gro_hochstgro_e_100,true);
  const next=ed.value.split(term).join(value);
  change(0,ed.value.length,next,0);
 }else{
  if(ed.value.slice(ed.selectionStart,ed.selectionEnd)===term)change(ed.selectionStart,ed.selectionEnd,value);
  findNext();
 }
}
function toggleComment(){
 const a=ed.selectionStart,b=ed.selectionEnd;
 const start=ed.value.slice(0,a).lastIndexOf('\n')+1;
 const last=b>a&&ed.value[b-1]==='\n'?b-1:b;
 let end=ed.value.indexOf('\n',last);if(end<0)end=ed.value.length;
 const rows=ed.value.slice(start,end).split('\n');
 const remove=rows.every(line=>!line.trim()||/^\s*\/\//.test(line));
 const result=rows.map(line=>!line.trim()?line:remove?line.replace(/^(\s*)\/\/ ?/,'$1'):line.replace(/^(\s*)/,'$1// ')).join('\n');
 change(start,end,result,0,result.length);
}
function toolShortcut(e){
 if(e.key==='Escape'&&!list.length&&!$('searchbar').hidden){closeSearch();return true}
 if(!e.ctrlKey&&!e.metaKey)return false;
 const actions={KeyF:openSearch,KeyH:openSearch,Slash:toggleComment,KeyZ:()=>historyMove(e.shiftKey),KeyY:()=>historyMove(true)};
 if(!Object.hasOwn(actions,e.code))return false;
 e.preventDefault();actions[e.code]();return true;
}
$('find').onclick=openSearch;
$('comment').onclick=toggleComment;

$('prev').onclick=()=>findNext(true);
$('next').onclick=()=>findNext();
$('replace').onclick=()=>replaceMatches(false);
$('replaceAll').onclick=()=>replaceMatches(true);
$('dismiss').onclick=closeSearch;
$('query').oninput=updateHits;
$('searchbar').onkeydown=e=>{
 if(e.key==='Escape')closeSearch();
 if(e.key==='Enter'){e.preventDefault();findNext(e.shiftKey)}
};

