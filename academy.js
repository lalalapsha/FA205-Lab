const course=createCourse();
registerExtras();
const lessonNow=()=>course.tasks[workspace.unit??0];
function refreshCourse(){
 const a=lessonNow(),done=workspace.doneUnits||[];
 const label=x=>(done.includes(x.id)?'✓ ':'')+x.number+' · '+x.title;
  $('progress').max=course.tasks.length;
 $('progress').value=done.length;
 $('completion').textContent=done.includes(a.id)?'✓ '+T.completed:T.openUnit;
 $('completion').className=done.includes(a.id)?'complete':'';
 showReference(a);
 $('progressText').textContent=done.length+' / '+course.tasks.length;
 $('chapter').innerHTML=course.topics.map((q,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(q.name)+'</option>').join('');
 $('chapter').value=String(a.topic.index);
 $('unit').innerHTML=course.tasks.filter(x=>x.topic===a.topic).map(x=>'<option value="'+x.id+'">'+esc(label(x))+'</option>').join('');
 $('unit').value=String(a.id);
 $('objective').textContent=a.topic.goal;
 $('assignment').textContent=a.text;
 $('clueText').textContent=a.hint;
 $('why').textContent=a.why;
 $('conceptText').textContent=T.concepts.split('|')[a.topic.index]||T.imported;
 $('advance').disabled=a.id===course.tasks.length-1;
}
function changeUnit(i){
 if(!course.tasks[i])return;
 workspace.unit=i;
 $('clue').open=$('reason').open=$('concept').open=false;
 $('gradeResult').textContent='';
 refreshCourse();persist();
}
function findDraft(id){return [...workspace.docs,...(workspace.closed||[])].find(d=>d.assignment===id&&!d.model)}
function selectUnit(id){
 const from=lessonNow(),draft=findDraft(from.id);
 const inherit=course.tasks[id]?.topic===from.topic&&id<60?draft?.code:undefined;
 changeUnit(id);loadUnit(false,inherit);
}
function loadUnit(answer=false,inherit){
 const a=lessonNow(),file='FA-'+a.number.replace('.','-')+(answer?'-'+T.sampleFile:'')+'.c';
 const saved=answer?null:findDraft(a.id);
 if(saved&&workspace.closed?.includes(saved)){
  workspace.closed.splice(workspace.closed.indexOf(saved),1);
  saved.name=uniqueName(saved.name,workspace.docs);workspace.docs.push(saved);
 }
 const index=workspace.docs.findIndex(d=>d.assignment===a.id&&d.model===answer&&(!answer||d.code===a.solution));
 if(index>=0)activate(index);
 else{
  openDocument(file,answer?a.solution:inherit??a.starter);
  Object.assign(current(),{assignment:a.id,model:answer,board:{...boardDefaults,display:a.test.segments?'seg':'led',inputMode:a.id===10?'hold':'toggle'}});
  syncBoard();render();persist();
 }
 if(!answer&&currentTab==='structure')document.querySelector('[data-tab="hardware"]').click();
 $('gradeResult').textContent='';
}
$('chapter').onchange=()=>selectUnit(5*Number($('chapter').value));
$('unit').onchange=()=>selectUnit(Number($('unit').value));
$('advance').onclick=()=>selectUnit(lessonNow().id+1);
$('begin').onclick=()=>loadUnit();
$('showSolution').onclick=()=>loadUnit(true);
$('solutionDiagram').onclick=()=>{
 loadUnit(true);
 if(expanded)$('focus').click();
 document.querySelector('[data-tab="structure"]').click();
 $('function').value='main';diagram();

};
$('grade').onclick=()=>{
 pause();
 const a=lessonNow(),panel=$('gradeResult');
 panel.style.color='var(--red)';
 try{
  const result=grade(FA205,ed.value,a.test,workspace.prefs);
  if(!result.ok){
   panel.textContent=formatText(T.diff,result.input,result.expected,result.actual);status(panel.textContent,true);
   return;
  }
  panel.style.color='var(--green)';
  if(current().model&&ed.value===a.solution){panel.style.color='#f5c979';panel.textContent=T.referenceOK;status(T.referenceOK);return}
  workspace.doneUnits??=[];
  if(!workspace.doneUnits.includes(a.id))workspace.doneUnits.push(a.id);
  panel.textContent='✓ '+a.number+' · '+T.passed;
  refreshCourse();persist();status(panel.textContent);
 }catch(e){panel.textContent=e.message;handleError(e)}
};
$('learn').onclick=()=>{setMode(true);loadUnit()};
$('restartUnit').onclick=()=>{
 if(!confirm(T.resetAsk))return;
 loadUnit();ed.value=lessonNow().starter;ed.setSelectionRange(0,0);edited();
};
