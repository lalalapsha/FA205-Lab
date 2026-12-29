const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {versions,read,languages,validate}=require('./build.cjs');
const engineFor=T=>vm.runInNewContext(read('format.js')+read('integers.js')+read('analysis.js')+read('engine.js')+';FA205',{T});
const F=engineFor(languages.en);
let passed=0;
function test(name, fn) {try {fn();console.log('PASS',name);passed++;}catch(e){console.error('FAIL',name,e);process.exitCode=1;}}
function run(src, count=1000,setup=()=>{}){let m=new F.Machine(F.compile(src));setup(m);for(let i=0;i<count&&!m.done;i++)m.step();return m;}
const head='#include "controller.h"\n';
test('button controls output in both states',()=>{let m=run(head+'int main(void){bit_init(PORTx,2,IN);bit_init(PORTy,0,OUT);while(1){bit_write(PORTy,0,bit_read(PORTx,2));}}',50);assert.equal(m.ports[1],0);m.inputs[0]=4;for(let i=0;i<20;i++)m.step();assert.equal(m.ports[1],1);m.inputs[0]=0;for(let i=0;i<20;i++)m.step();assert.equal(m.ports[1],0)});
test('unsigned overflow',()=>{let m=run('uint8_t wert=254;int main(void){wert++;wert++;wert++;}');assert.equal(m.global.vars.wert.value,1)});
test('for continue break scope',()=>{let m=run('int result=0;int main(void){for(int i=0;i<10;i++){if(i==2)continue;if(i==6)break;result+=i;}}');assert.equal(m.global.vars.result.value,13)});
test('do while executes once with false condition',()=>{let m=run('int x=0;int main(void){do{x++;}while(0);}');assert.equal(m.global.vars.x.value,1)});
test('do while repeats condition',()=>{let m=run('int x=0;int main(void){do{x++;}while(x<3);}');assert.equal(m.global.vars.x.value,3)});
test('function calls and return',()=>{let m=run('uint16_t out=0;uint16_t add(uint16_t a,uint16_t b){return a+b;}int main(void){out=add(5,123);}');assert.equal(m.global.vars.out.value,128)});
test('recursive function',()=>{let m=run('int out=0;int fact(int n){if(n<2)return 1;return n*fact(n-1);}int main(void){out=fact(5);}');assert.equal(m.global.vars.out.value,120)});
test('switch fallthrough and break',()=>{let m=run('int x=0;int main(void){switch(2){case 1:x=7;break;case 2:x=2;case 3:x+=3;break;default:x=99;}}');assert.equal(m.global.vars.x.value,5)});
test('switch default',()=>{let m=run('int x=0;int main(void){switch(9){case 1:x=7;break;default:x=99;}}');assert.equal(m.global.vars.x.value,99)});
test('array initializer and index assignment',()=>{let m=run('uint8_t a[3]={1,2,3};int main(void){a[1]=a[0]+a[2];}');assert.deepEqual([...m.global.vars.a.value],[1,4,3])});
test('LCD positions',()=>{let m=run(head+'int main(void){lcd_init();lcd_print("Test");lcd_setcursor(2,2);lcd_byte(7);lcd_char(65);}');assert.equal(m.lcd[0].trim(), 'Test');assert.equal(m.lcd[1].slice(0,3),' 7A')});
test('ADC and PWM boundary values',()=>{for(let value of [0,1,127,255]){let m=run(head+'int main(void){adc_init();pwm_init();pwm_duty_cycle(adc_in1());pwm_start();byte_init(PORTx,OUT);byte_write(PORTx,adc_in2());}',100,m=>m.adc=[value,value]);assert.equal(m.pwm.duty,value);assert.equal(m.ports[0],value);assert.equal(m.pwm.on,true)}});
test('virtual delay',()=>{let m=run(head+'int main(void){delay_ms(50);delay_100us(5);}');assert.equal(m.time,50.5)});
test('RS232 queue and output',()=>{let m=run(head+'int main(void){rs232_init();rs232_print("Hi");rs232_put(rs232_get());}',100,m=>m.rx=[65]);assert.equal(m.serial,'HiA')});
test('short circuit',()=>{let m=run('int x=0;int main(void){if(0 && ++x)x=2;if(1 || ++x)x+=3;}');assert.equal(m.global.vars.x.value,3)});
test('hex constants, bitwise, compound assignment, casts',()=>{let m=run('#define MASK 0x0F\nuint8_t x=0;int main(void){x=(uint8_t)258;x|=MASK;x=x<<1;x&=0x1C;}');assert.equal(m.global.vars.x.value,28)});
test('signed / unsigned aliases',()=>{let m=run('unsigned char x=255;unsigned int y=65535;int main(void){x++;y++;}');assert.equal(m.global.vars.x.value,0);assert.equal(m.global.vars.y.value,0)});
test('comments and line reporting',()=>{assert.throws(()=>F.compile('// hi\nint main(void){\nint x=1\nx++;}'),/Line 4/)});
test('unknown function rejected',()=>assert.throws(()=>F.compile('int main(void){i2c_init();}'),/unsupported/));
test('wrong arity rejected',()=>assert.throws(()=>F.compile('int main(void){bit_write(0,1);}'),/expects 3/));
test('wrong pin rejected',()=>assert.throws(()=>run('int main(void){bit_init(0,9,0);}'),/0 to 7/));
test('write to unconfigured output rejected',()=>assert.throws(()=>run('int main(void){bit_write(1,0,1);}'),/OUT/));
test('uninitialized local rejected',()=>assert.throws(()=>run('int main(void){int a;int b=a;}'),/uninitialized/));
test('array bounds rejected',()=>assert.throws(()=>run('int main(void){int a[2]={1,2};a[2]=3;}'),/out of bounds/));
test('division by zero rejected',()=>assert.throws(()=>run('int main(void){int a=1/0;}'),/Division by zero/));
test('syntax invalid does not execute',()=>assert.throws(()=>F.compile('int main(void){bit_init(0,0,1)'),/Expected/));
test('long infinite loop remains resumable',()=>{let m=run('int main(void){while(1);}',10000);assert.equal(m.done,false);assert.equal(m.steps,10000)});
const examples=vm.runInNewContext(read('examples.js')+';examples',{T:languages.ru});
test('all eight bundled examples compile and execute',()=>{assert.equal(examples.length,8);for(let e of examples)run(e.code,1000)});
test('SVG generation for every example',()=>{let source=read('diagram.js');let context={FA205:F,T:languages.ru,$:()=>({value:''}),esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};vm.createContext(context);vm.runInContext(source+';this.draw=makeDiagram',context);for(let e of examples){let svg=context.draw(F.compile(e.code).functions.main);assert.match(svg,/<svg /);assert.doesNotMatch(svg,/NaN|undefined/);assert.match(svg,/<\/svg>$/)}});
test('single-file bundle JavaScript syntax',()=>{let bundle=fs.readFileSync('../FA205-Lab-Public-0.10.6.html','utf8');for(let m of bundle.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);assert.doesNotMatch(bundle,/<script[^>]+src=|<link[^>]+href=/)});
for(const lang of ['ru','de','en'])test(lang+' UI startup, step, reset, examples and diagram controls',()=>{
 const elements=new Map();
 function element(id){if(!elements.has(id)){const e={id,value:'',textContent:'',style:{},hidden:false,disabled:false,scrollTop:0,classList:{toggle(){}},children:[],append(x){this.children.push(x)},focus(){},click(){this.onclick?.()},setRangeText(){}};let markup='';Object.defineProperty(e,'innerHTML',{get:()=>markup,set:s=>{markup=s;if(id==='function'&&!e.value)e.value=s.match(/value="([^"]+)"/)?.[1]||''}});elements.set(id,e)}return elements.get(id)}
 const context={console,document:{getElementById:element,querySelectorAll:()=>[],addEventListener(){},createElement:()=>element('temp')},localStorage:{getItem:()=>'',setItem(){}},window:{print(){}},performance:{now:()=>0},setTimeout:()=>0,clearTimeout(){},confirm:()=>true,Blob,URL};
 vm.createContext(context);const scripts=[...versions[lang].matchAll(/<script>([\s\S]*?)<\/script>/g)];for(let script of scripts)vm.runInContext(script[1],context);
 assert.doesNotMatch(versions[lang],/id="(?:practice|training)"/);
 element('learn').click();element('chapter').value='6';element('chapter').onchange();
 for(let i=30;i<35;i++){
  element('unit').value=String(i);element('unit').onchange();element('showSolution').click();
  element('build').click();assert.match(element('diagram').innerHTML,/<svg /);
  assert.doesNotMatch(element('diagram').innerHTML,/NaN|undefined|width="-/);
 }
 element('free').click();
 assert.match(element('code').value,/byte_init/);element('step').click();assert.match(element('clock').textContent,/1 (.*) ·/);element('reset').click();assert.match(element('clock').textContent,/0 (.*) ·/);
 element('examples').value='3';element('load').click();for(let i=0;i<12;i++)element('step').click();assert.ok(element('lcd').textContent.includes(languages[lang].channelTwo));
 element('build').click();assert.match(element('diagram').innerHTML,/<svg /);
 element('code').value='int main(void){bad();}';element('code').oninput();element('check').click();assert.match(element('status').textContent,/bad/);
});
test('translation validation rejects a missing key and a dropped argument',()=>{
 const copy=structuredClone(languages);
 delete copy.ru.outside;
 assert.throws(()=>validate(copy),/Missing translation/);
 copy.ru.outside='Test';
 assert.throws(()=>validate(copy),/Placeholder mismatch/);
});
test('delay counts once and keeps local variables visible',()=>{
 const m=run('int main(void){int wert=2;delay_ms(15);wert++;}',2);
 assert.equal(m.time,15);
 assert.equal(m.watches()[0].value,2);
 m.step();assert.equal(m.watches()[0].value,3);
});
test('runtime failure cannot become a successful completion on next step',()=>{
 const m=new F.Machine(F.compile('int main(void){int wert=5/0;}'));
 for(let i=0;i<2;i++)assert.throws(()=>m.step(),/Division by zero/);
 assert.equal(m.done,false);
});
for(const lang of ['de','ru','en'])test(lang+' feedback for the copied assignment',()=>{
 const f=engineFor(languages[lang]);
 const bad=head+'#define LED PORTx\nbyte_init(LED, OUT);\nint main(void){}';
 assert.throws(()=>f.compile(bad),e=>e.line===3&&e.message.includes(languages[lang].outside.replace('{0}','byte_init')));
 assert.throws(()=>f.compile('int main(void){delay_ms(uint16_t 1000);}'),e=>e.message.includes(languages[lang].parameterType));
 assert.throws(()=>f.compile('int main(void){uint8_t laufcariable=0;laufvariable++;}'),/laufvariable/);
});
test('ordinary C identifiers do not inherit JavaScript built-ins',()=>{
 const m=run('int constructor=1;int main(void){constructor++;}');
 assert.equal(m.global.vars.constructor.value,2);
 assert.throws(()=>F.compile('int main(void){toString();}'),/toString/);
});

test('directive diagnostics retain source lines',()=>{
 assert.throws(()=>F.compile('\n#define N 09\nint main(void){}'),e=>e.line===2);
 assert.throws(()=>F.compile('#include "controller.h" // OK\n\n#define LED PORTx\nbyte_init(LED,OUT);\nint main(void){}'),e=>e.line===4);
});
test('diagram preserves literal notation',()=>{
 const fn=F.compile('int main(void){uint32_t x=0x80000000UL;}').functions.main;
 assert.equal(F.label(fn.body.body[0]),'uint32_t x = 0x80000000UL');
});
const value=expression=>run('uint32_t x; int main(void){x='+expression+';}').global.vars.x.value;
for(const [expression,expected] of [
 ['0x80000000u >> 31',1],['0xffffffffUL * 0xffffffffUL',1],['(65535U+1)/2',0],
 ['(uint8_t)255+1',256],['010+0x10',24],['-1<1U',0],['-1L<1U',1],
 ['~0U',65535],['1UL<<31',2147483648],['0 && (1/0)',0],['(uint32_t)1<<24',16777216]
])test(expression,()=>assert.equal(value(expression),expected));
test('macro width and compound shift',()=>{
 const m=run('#define TOP 0x80000000UL\nuint32_t x=TOP;int main(void){x>>=31;}');
 assert.equal(m.global.vars.x.value,1);
});
for(const lang of ['ru','de','en']){
 const t=languages[lang],f=engineFor(t);
 for(const [code,key] of [
  ['if(0){laufvariable++;}','unbekannte_variable_0'],
  ['for(int i=0;i<2;i++){} i++;','unbekannte_variable_0'],
  ['int x;int x;','mehrfachdeklaration_von_0'],
  ['int x=delay_ms(1);','voidValue'],['continue;','badJump'],
  ['int x=09;','invalidNumber'],['return;','badReturn']
 ])test(lang+' '+key+' '+code,()=>assert.throws(()=>f.compile('int main(void){\n'+code+'}'),e=>e.line===2&&e.message.includes(t[key].split('{')[0])));
 for(const [code,key] of [['1<<16','shiftWidth'],['1U>>-1','shiftWidth'],['32767+1','signedOverflow'],['-1<<2','negativeShift']]){
  test(lang+' '+code,()=>assert.throws(()=>new f.Machine(f.compile('int main(void){\n'+code+';}')).step(),e=>e.line===2&&e.message.includes(t[key].split('{')[0])));
 }
 test(lang+' accessible tools',()=>{
  const html=versions[lang].split('<script>')[0];
  assert.equal(html.split('data-tip=').length-1,18);
  for(const label of [t.c_speichern,t.c_offnen,t.snapshot,t.snapshotLoad,t.undo,t.redo]){
   assert.ok(html.includes('aria-label="'+label+'" data-tip="'+label));
  }
  assert.ok(html.includes(t.c_speichern+' · '+(lang==='de'?'Strg':'Ctrl')+'+S'));
 });
}
test('tooltips follow keyboard, stay in bounds and preserve editor handlers',()=>{
 const tip={style:{},offsetWidth:110,offsetHeight:22};
 const button={dataset:{tip:'Öffnen'},matches:()=>true,isConnected:true,getBoundingClientRect:()=>({left:300,width:34,top:250,bottom:284})};
 let count=0;
 const window={innerWidth:340,innerHeight:290,onresize(){count++},onscroll(){count++}};
 vm.runInNewContext(read('tooltips.js'),{$:()=>tip,document:{querySelectorAll:()=>[button]},window});
 button.onfocus();assert.equal(tip.textContent,'Öffnen');assert.equal(tip.style.left,'224px');assert.equal(tip.style.top,'221px');
 button.onblur();assert.ok(tip.hidden);button.onpointerenter({pointerType:'mouse'});assert.equal(tip.hidden,false);
 window.onscroll();window.onresize();assert.ok(tip.hidden);assert.equal(count,2);
});
console.log(`${passed} tests passed`);


