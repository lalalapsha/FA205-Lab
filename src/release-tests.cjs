const fs=require('node:fs'),assert=require('node:assert/strict');
const start=Function('require',fs.readFileSync('language-tests.cjs','utf8').split('const map=new Map()')[0]+'\nreturn start;')(require);
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const app=start(storage),get=app.get;
const click=id=>get(id).click(),edit=code=>{get('code').value=code;get('code').oninput()};
function change(id,val){get(id).value=String(val);get(id).onchange()}
function load(node,text){return node.onchange({target:{files:[{size:text.length,text:async()=>text}]}})}
async function test(){
 click('learn');
 const one='int main(void){uint8_t ergebnis=3;}',two='int main(void){int16_t ergebnis=-3;}';
 edit(one);click('check');click('grade');assert.equal(get('progress').value,1);
 get('code').setSelectionRange(9,9);click('advance');assert.equal(get('code').value,one);
 edit(two);click('grade');assert.equal(get('progress').value,2);
 change('unit',0);assert.equal(get('code').value,one);assert.equal(get('code').selectionStart,9);
 get('documents').onclick({target:{closest:()=>({dataset:{close:'1'}})}});
 change('unit',0);assert.equal(get('code').value,one);
 change('unit',1);assert.equal(get('code').value,two);
 click('showSolution');click('advance');assert.equal(get('code').value,two);
 change('chapter',1);assert.notEqual(get('code').value,two);
 click('showSolution');click('grade');assert.equal(get('progress').value,2);
 click('switch-ru');assert.equal(get('progress').value,2);
 for(let i=0;i<60;i++){
  change('unit',i);
  assert.match(get('quoteLabel').textContent,/[2-8]/);
 }
 const html=fs.readFileSync('../FA205-Lab-Public-0.10.6.html','utf8');
 assert.doesNotMatch(html,/application\/pdf;base64|data:image\/jpeg;base64|manual\.json|JVBERi0|Arbeitsblatt/);
 const raw=fs.readFileSync('ADC-Fenster.json','utf8'),example=JSON.parse(raw);
 await load(get('taskFile'),raw);assert.equal(get('progress').max,61);
 assert.equal(get('unit').value,'60');
 edit(example.solution.replace('>= 80','> 80'));click('grade');assert.equal(get('progress').value,2);
 edit(example.solution);click('check');assert.equal(get('progress').value,3);
 await load(get('taskFile'),raw);assert.equal(get('progress').max,61);
 for(const bad of ['{',raw.replace('>= 80','> 80'),raw.replace('"cases"','"script"')]){
  await load(get('taskFile'),bad);assert.equal(get('status').className,'status error');
 }
 click('projectSave');const project=await app.download();
 const other=start({getItem(){},setItem(){}});await load(other.get('project'),project);
 for(const restored of [other,start(storage)]){
  assert.equal(restored.get('progress').value,3);assert.equal(restored.get('progress').max,61);
  assert.equal(restored.get('code').value,example.solution);
 }
 console.log('Progress, draft inheritance, cursor, closing, 60 page references, public build, task import, invalid files, export and reload OK');
}
test().catch(e=>{console.error(e);process.exitCode=1});
