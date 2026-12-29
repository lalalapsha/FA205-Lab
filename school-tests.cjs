const assert=require('node:assert/strict'),vm=require('node:vm');
const {read,languages}=require('./build.cjs');
const school={school:true};
for(const T of Object.values(languages)){
 const {FA205,grade}=vm.runInNewContext(['format','integers','analysis','engine','grader'].map(n=>read(n+'.js')).join('\n')+'\n;({FA205,grade})',{T});
 const top='#include "controller.h"\n#define LED PORTx\n';
 const main='int main(void){}';
 const code=top+'byte_init(LED, OUT);\nbyte_write(LED, 17);\n'+main;
 assert.throws(()=>FA205.compile(code),e=>e.line===3);
 const program=FA205.compile(code,school);
 const m=new FA205.Machine(program);
 m.step();assert.equal(m.line,3);assert.equal(m.dirs[0],255);
 m.step();assert.equal(m.line,4);assert.equal(m.ports[0],17);
 assert.equal(grade(FA205,code,{kind:'port',mask:255,value:17},school).ok,true);
 const bits=top+'bit_init(LED, 1, OUT);bit_write(LED, 1, 1);'+main;
 assert.equal(grade(FA205,bits,{kind:'port',mask:2,value:2},school).ok,true);
 assert.throws(()=>FA205.compile(top+main+'byte_init(LED,OUT);',school));
 for(const bad of ['delay_ms(1);','byte_init(LED);','byte_init(LED, OUT)','unknown();','byte_init(NOT_LED,OUT);']){
  assert.throws(()=>FA205.compile(top+bad+'\n'+main,school));
 }
 assert.throws(()=>FA205.compile(code.replace('PORTx','PORTX'),school),/PORTX.*PORTx/);
 assert.throws(()=>FA205.compile(code));
}
console.log('Strict default, school mode, original line numbers, diagnostics and grading OK');
