const vm=require('vm'),assert=require('assert/strict'),fs=require('fs');
const {versions}=require('./build.cjs');
for(const [lang,html] of Object.entries(versions)){
 const nodes={};
 function node(id){
  return nodes[id]??={style:{},value:'',children:[],classList:{toggle(){}},clientWidth:570,clientHeight:480,scrollTop:0,scrollLeft:0,offsetWidth:160,offsetHeight:110,
   getBoundingClientRect(){return {left:60,top:100,right:630,bottom:580,width:id==='cell'?80:570}},
   set innerHTML(v){this.children=[]},append(b){this.children.push(b)},focus(){},scrollIntoView(){},
   setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b},
   setRangeText(t,a,b){this.value=this.value.slice(0,a)+t+this.value.slice(b)}
  };
 }
 const ed=node('code'),box=node('suggest');ed.parentElement=node('wrap');
 const document={getElementById:node,createElement:()=>({scrollIntoView(){},setAttribute(k,v){this[k]=v}}),querySelectorAll:()=>[],addEventListener(){}};
 const ctx={document,window:{innerWidth:1000,innerHeight:900},clearTimeout(){},confirm:()=>true};
 ed.setSelectionRange(0,0);
 vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
 const set=(s,a=s.length,b=a)=>{ed.value=s;ed.setSelectionRange(a,b);ed.oninput()};
 const press=key=>ed.onkeydown({key,preventDefault(){}});
 const type=c=>{let prevented=false;ed.onbeforeinput({cancelable:true,data:c,inputType:c?'insertText':'deleteContentBackward',preventDefault(){prevented=true}});return prevented};
 const choices=()=>box.children.map(x=>x.textContent);
 for(let pair of ['{}','[]','()','""',"''"]){
  set('');assert(type(pair[0]));assert.equal(ed.value,pair);assert.equal(ed.selectionStart,1);
  assert(type(pair[1]));assert.equal(ed.selectionStart,2);assert.equal(ed.value,pair);
  ed.setSelectionRange(1,1);assert(type(null));assert.equal(ed.value,'');
 }
 set('abc',0,3);type('(');assert.equal(ed.value,'(abc)');assert.equal(ed.selectionEnd,4);
 set('byte_i');assert.deepEqual(choices(),['byte_init']);press('Tab');assert.equal(ed.value,'byte_init');
 type('(');assert.equal(ed.value,'byte_init()');assert.deepEqual(choices(),['PORTx','PORTy']);
 assert.equal(box.style.top,'143px');press('ArrowDown');press('Enter');assert.equal(ed.value,'byte_init(PORTy)');
 set('byte_init(PORTy, )',17);assert.deepEqual(choices(),['IN','OUT']);press('Escape');assert.equal(box.style.display,'none');
 set('bit_write(PORTx, 1, bit_re');assert.deepEqual(choices(),['bit_read']);
 set('/* ( */ f(")")');ed.onmousemove({clientX:60+9*8+1,clientY:120});assert.equal(node('mark1').style.left,'104px');
 set('lcd_print("byte_i');assert.equal(box.style.display,'none');
 set('// comment');assert(!type('('));set('{}',1);press('Enter');assert.equal(ed.value,'{\n    \n}');
 set('\n\n\nbyte_i');ed.scrollTop=44;ed.onscroll();assert.equal(box.style.top,'165px');
 ed.scrollTop=0;
 const offered=()=>box.style.display==='none'?[]:choices();
 set('uint8_t wert = 3; int main(void){ w');assert.deepEqual(offered(),['wert']);
 assert.equal(box.children[0]['data-kind'],'uint8_t');press('Tab');assert(ed.value.endsWith('{ wert'));
 set('int a,wert,weit; we');assert.deepEqual(offered(),['weit','wert']);
 set('uint8_t wert; void f(int wert){ we');assert.deepEqual(offered(),['wert']);assert.equal(box.children[0]['data-kind'],'int');
 set('uint8_t wert; void f(int wert){} int main(void){ we');assert.equal(box.children[0]['data-kind'],'uint8_t');
 set('int main(void){int wert; {int wechsel;} we');assert.deepEqual(offered(),['wert']);
 set('int f(int wert){int wechsel;return wert;} int main(void){ we');assert.deepEqual(offered(),[]);
 set('int main(void){for(uint8_t lauf=0; lau');assert.deepEqual(offered(),['lauf']);
 set('int main(void){for(uint8_t lauf=0;lauf<8;lauf++){lau');assert.deepEqual(offered(),['lauf']);
 set('int main(void){for(uint8_t lauf=0;lauf<8;lauf++){} lau');assert.deepEqual(offered(),[]);
 set('int main(void){uint8_t mask[3]={1,2,3},maximal; ma');assert.deepEqual(offered(),['maximal','mask']);
 set('#define LED PORTx\nint main(void){byte_write(');assert(offered().includes('LED'));
 set('int main(void){uint8_t sensor; byte_write(PORTx, se');assert.deepEqual(offered(),['sensor']);
 set('int main(void){uint8_t sensor; if (se');assert.deepEqual(offered(),['sensor']);
 set('int main(void){uint8_t sensor; uint8_t se');assert.deepEqual(offered(),[]);
 set('int main(void){se; uint8_t sensor;',17);assert(!offered().includes('sensor'));
 set('int main(void){ /* int sensor; */ lcd_print("int sensor;"); se');assert.deepEqual(offered(),[]);
 set('int main(void){int neuerWert; we');assert.deepEqual(offered(),[]);
 set('int addieren(int a, int b){return a+b;} int main(void){ add');assert.deepEqual(offered(),['addieren']);
 set('int main(void){int a; ');ed.onkeydown({ctrlKey:true,code:'Space',preventDefault(){}});assert(offered().includes('a'));
 set('() ',1);assert(!node('mark0').hidden);assert(!node('mark1').hidden);
 set('() ',0,2);assert(node('mark0').hidden);
 console.log(lang,'editor interactions passed');
}
