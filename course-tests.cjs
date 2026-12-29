const {read,languages}=require('./build.cjs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const [lang,T] of Object.entries(languages)){
 const {FA205,createCourse,grade}=vm.runInNewContext(['format','integers','analysis','engine','course','grader'].map(n=>read(n+'.js')).join('\n')+'\n;({FA205,createCourse,grade})',{T});
 const editor={value:''};
 const draw=vm.runInNewContext(read('format.js')+read('diagram.js')+';makeDiagram',{T,FA205,$:()=>editor,esc:s=>String(s).replaceAll('<','&lt;')});
 const {tasks}=createCourse();
 for(let i=1;i<=4;i++){
  const x=JSON.parse(read('../extras/'+lang+'/Lauflicht-'+i+'.json'));
  assert.ok(grade(FA205,x.solution,x.test).ok);
  assert.equal(grade(FA205,x.solution.replace('delay_ms(1000)','delay_ms(250)'),x.test).ok,false);
 }
 assert.equal(tasks.length,60);
 for(const a of tasks){
  const check=code=>grade(FA205,code,a.test);
  editor.value=a.solution;
  for(const fn of Object.values(FA205.compile(a.solution).functions)){
   const svg=draw(fn);assert.match(svg,/^<svg/);assert.doesNotMatch(svg,/NaN|undefined/);
  }
  const r=check(a.solution);
  assert.ok(r.ok,a.number+JSON.stringify(r));
  assert.equal(check(a.starter).ok,false,a.number);
  assert.equal(check(a.solution.replace('while (1)','for (;;)')).ok,true,a.number);
  const wrong=a.solution.replace(/delay_ms\(\d+\)/,'delay_ms(1)').replace('while (1)','if (1)');
  if(['live','trace'].includes(a.test.kind))assert.equal(check(wrong).ok,false,a.number);
 }
 console.log(lang,'60 reference solutions, diagrams, starters, loop alternatives and negative cases OK');
}
