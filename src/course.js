// Lessons contain independent expected values, never executable student JavaScript.
function createCourse(){
 const topics=[],tasks=[];
 let topic;
 function chapter(name,goal){
  topic={name,goal,index:topics.length};topics.push(topic);
 }
 const source=(body,fn='')=>'#include "controller.h"\n\n'+fn+'int main(void)\n{\n'+body.split('\n').map(l=>'    '+l).join('\n')+'\n}\n';
 function add(title,text,hint,why,body,test,fn=''){
  const id=tasks.length;
  tasks.push({id,number:(topic.index+1)+'.'+(id%5+1),topic,title,text,hint,why,
   solution:source(body,fn),starter:source('// '+T.course_yourCode+'\n'),test});
 }
 const out='byte_init(PORTx, OUT);\n',input='byte_init(PORTy, IN);\n',adc='adc_init();\n';
 const write=x=>'byte_write(PORTx, '+x+');';
 const loop=x=>'while (1)\n{\n    '+x.replaceAll('\n','\n    ')+'\n}';
 chapter(T.course_basics,T.course_basicsGoal);
 const numbers=[
 ['uint8_t','250 + 9',3,T.course_byteSize,'259 − 256 = 3'],
 ['int16_t','-17 / 5',-3,T.course_rounding,'−17 / 5 → −3'],
 ['uint16_t','1000 % 60',40,T.course_remainder,'1000 − 16 × 60 = 40'],
 ['uint16_t','0xABCD >> 8',171,T.course_highByte,'0xAB = 171'],
 ['uint32_t','60000UL * 3',180000,T.course_suffix,'180000 > 65535 → 32 Bit']
 ];
 for(const [type,formula,value,hint,why] of numbers)
  add(formula,T.course_declare+type+T.course_storeValue+formula+'.',hint,why,type+' ergebnis = '+formula+';',{kind:'variable',type,value});
 chapter(T.course_outputs,T.course_outputsGoal);
 function maskTask(label,bits,mask){
  const hex='0x'+mask.toString(16).padStart(2,'0').toUpperCase();
  add(label,T.course_ledTask+bits+'.',T.course_ledHint,bits+' → '+mask.toString(2).padStart(8,'0')+' → '+hex,out+write(hex),{kind:'port',mask:255,value:mask});
 }
 maskTask(T.course_firstLED,'0',1);maskTask(T.course_outerLED,'7, 0',129);
 maskTask(T.course_center,'4, 3',24);maskTask(T.course_alternateLED,'6, 4, 2, 0',85);
 maskTask(T.course_twoPairs,'7, 6, 1, 0',195);
 function reactive(title,task,hint,why,expr,expected,opts={}){
  const {analog=false,bit=false,body,init,fn='',pwm=false}=opts;
  const setup=init??((analog?adc:input)+(pwm?'pwm_init();\npwm_start();\n':bit?'bit_init(PORTx, 0, OUT);\n':out));
  const command=pwm?'pwm_duty_cycle('+expr+');':bit?'bit_write(PORTx, 0, '+expr+');':write(expr);
  add(title,task+T.course_live,hint,why,setup+loop(body??command),
   {kind:'live',analog,mask:bit?1:255,pwm,expected,channel:opts.channel||0},fn);
 }
 chapter(T.course_inputs,T.course_inputsGoal);
 const y='byte_read(PORTy)',bitY=k=>'bit_read(PORTy, '+k+')';
 for(const [i,k,invert] of [[1,2,false],[2,5,true]]){
  reactive(T.course_button+'Y'+k,T.course_lightIf+k+' = '+(invert?0:1)+'.',
   T.course_pinSetup,invert?'!0 = 1, !1 = 0':'Y2 → X0',
   (invert?'!':'')+bitY(k),v=>((v>>k)&1)^Number(invert),{bit:true,init:'bit_init(PORTy, '+k+', IN);\nbit_init(PORTx, 0, OUT);\n'});
 }
 for(const [title,desc,op,f,why] of [
  ['1:1',T.course_copyPort,'',v=>v,'0xA5 → 0xA5'],
  ['NOT',T.course_invertPort,' ^ 0xFF',v=>255-v,'0xA5 XOR 0xFF = 0x5A'],
  ['Y0 … Y3',T.course_lowNibble,' & 0x0F',v=>v&15,'0xA5 AND 0x0F = 5']
 ])reactive(title,desc,T.course_readByte,why,y+op,f);
 chapter(T.course_branches,T.course_branchesGoal);
 for(const [cond,check,yes,no,why] of [
  ['v >= 128',v=>v>=128,255,0,'127 → 0, 128 → 255'],
  ['v == 42',v=>v===42,1,2,'41 → 2, 42 → 1'],
  ['v >= 10 && v <= 20',v=>v>=10&&v<=20,15,240,'9 → 240, 10 … 20 → 15'],
  ['v < 5 || v > 250',v=>v<5||v>250,128,0,'4 → 128, 5 → 0, 251 → 128'],
  ['(v & 3) == 3',v=>(v&3)===3,85,170,'0b11 → 85, 0b10 → 170']
 ])reactive(cond,T.course_condition+yes+T.course_otherwise+no+'.',T.course_boundary,why,'',v=>check(v)?yes:no,{body:'uint8_t v = '+y+';\nif ('+cond+')\n{\n    '+write(yes)+'\n}\nelse\n{\n    '+write(no)+'\n}'});
 function sequence(title,values,ms,code,why,segments=false){
  add(title,T.course_trace+values.join(' → ')+'. '+ms+T.course_duration,T.course_afterWrite,why,out+loop(code),{kind:'trace',values,ms,segments});
 }
 chapter(T.course_loops,T.course_loopsGoal);
 for(const [a,b,step,ms] of [[0,4,1,500],[5,1,-1,250],[0,10,2,200],[15,3,-3,300],[1,16,3,100]]){
  const values=[];for(let i=a;step>0?i<=b:i>=b;i+=step)values.push(i);
  sequence(a+' → '+b,values,ms,'for (int i = '+a+'; i '+(step>0?'<= ':'>= ')+b+'; i += '+step+')\n{\n    '+write('i')+'\n    delay_ms('+ms+');\n}',T.course_stride+step+T.course_cycleDuration+ms*values.length+' ms.');
 }
 chapter(T.course_bits,T.course_bitsGoal);
 for(const [op,desc,expr,f,why] of [
  ['AND',T.course_clearBit,'v & 0xF7',v=>v&247,'11110111'],
  ['OR',T.course_setBit,'v | 0x40',v=>v|64,'01000000'],
  ['XOR',T.course_toggleBits,'v ^ 0x81',v=>v^129,'10000001'],
  ['>>',T.course_shiftRight,'v >> 2',v=>v>>2,'128 → 32'],
  ['4 ↔ 4',T.course_swapNibbles,'(uint8_t)((v << 4) | (v >> 4))',v=>(v%16)*16+(v>>4),'0xAB → 0xBA']
 ])reactive(op,'PORTy → PORTx. '+desc,T.course_preserveBits,why,'',f,{body:'uint8_t v = '+y+';\n'+write(expr)});
 function pattern(title,values,ms,why,segments=false){
  sequence(title,values,ms,'uint8_t bild[] = {'+values.join(', ')+'};\nfor (uint8_t i = 0; i < '+values.length+'; i++)\n{\n    '+write('bild[i]')+'\n    delay_ms('+ms+');\n}',why,segments);
 }
 chapter(T.lightTitle,T.course_lightsGoal);
 pattern('→',[128,64,32,16,8,4,2,1],500,'X7 → X0');
 pattern('←',[1,2,4,8,16,32,64,128],1000,'X0 → X7');
 pattern('← ●●',[3,6,12,24,48,96,192],250,'00000011 → 00000110');
 pattern('→ ←',[129,66,36,24],400,'10000001 → 01000010 → 00100100 → 00011000');
 pattern('↔',[1,2,4,8,4,2],200,T.course_turnOnce);
 chapter(T.course_segments,T.course_segmentsGoal);
 for(const [digit,bits,mask] of [['1','b c',6],['2','a b d e g',91],['5','a c d f g',109],['8.','a b c d e f g DP',255]]){
  add(T.course_digit+digit,T.course_digitTask,T.course_activeSegments+bits,bits+' → '+mask.toString(2).padStart(8,'0'),out+write('0x'+mask.toString(16).toUpperCase()),{kind:'port',value:mask,mask:255,segments:true});
 }
 pattern('3 → 2 → 1 → 0',[79,91,6,63],1000,'3 = a b c d g, 0 = a b c d e f',true);
 chapter(T.course_adc,T.course_adcGoal);
 for(const [ch,expr,desc,f,why] of [
  [1,'v','1:1',v=>v,'255 → 255'],[2,'255 - v','255 − v',v=>255-v,'0 → 255'],
  [1,'v / 2','v / 2',v=>v>>1,'255 / 2 → 127'],[2,'v >= 128','v ≥ 128 → 1, v < 128 → 0',v=>+(v>=128),'127 → 0, 128 → 1'],
  [1,'v / 32','0 … 31 → 0, 32 … 63 → 1, …, 224 … 255 → 7',v=>v>>5,'256 / 8 = 32']
 ])reactive('ADC '+ch+' · '+desc,'v = ADC '+ch+'. PORTx ← '+desc+'.',T.course_initADC,why,'',f,{analog:true,channel:ch-1,body:'uint8_t v = adc_in'+ch+'();\n'+write(expr)});
 chapter('PWM',T.course_pwmGoal);
 for(const [d,percent] of [[63,25],[127,50],[191,75]]){
  add('≈ '+percent+' %',T.course_startPWM+d+'.',T.course_initPWM,d+' / 255 ≈ '+percent+' %','pwm_init();\npwm_duty_cycle('+d+');\npwm_start();',{kind:'pwm',value:d});
 }
 for(const reverse of [false,true])reactive(reverse?'PWM ↓':'PWM ↑','ADC 1 → PWM. '+(reverse?'255 − v':'1:1')+'.',T.course_pwmBeforeLoop,reverse?'0 → 255, 255 → 0':'0 → 0, 255 → 255',reverse?'255 - adc_in1()':'adc_in1()',v=>reverse?255-v:v,{analog:true,pwm:true});
 chapter('LCD',T.course_lcdGoal);
 for(const [row,col,str,cmd] of [[1,1,'Hallo','lcd_print("Hallo");'],[2,4,'A',"lcd_char('A');"],[1,14,'255','lcd_byte(255);'],[2,12,'65535','lcd_int(65535);'],[1,1,'FA205','lcd_print("FA205");\nlcd_setcursor(2, 1);\nlcd_print("OK");']]){
  const extra=str==='FA205';
  const lines=['',''];lines[row-1]=' '.repeat(col-1)+str;if(extra)lines[1]='OK';
  add(str,T.course_printText+str+T.course_startRow+row+T.course_startColumn+col+'. '+(extra?T.course_secondRow:'')+T.course_emptyCells,T.course_coordinates,'lcd_setcursor('+row+', '+col+') → '+str+(extra?' → (2, 1) OK':''),'lcd_init();\nlcd_setcursor('+row+', '+col+');\n'+cmd,{kind:'lcd',lines});
 }
 chapter(T.course_functions,T.course_functionsGoal);
 for(const [name,expr,f,why] of [['quadrat','v * v',v=>v*v,'15² = 225'],['spiegel','15 - v',v=>15-v,'0 → 15, 15 → 0'],['gerade','v % 2 == 0',v=>+(v%2===0),'2 → 1, 3 → 0']]){
  reactive(name,T.course_functionTask+' PORTx ← '+expr+'.',T.course_masked,why,name+'('+y+' & 15)',v=>f(v%16),{fn:'uint8_t '+name+'(uint8_t v)\n{\n    return '+expr+';\n}\n\n'});
 }
 for(const table of [[1,2,4,8],[63,6,91,79]]){
  reactive(T.course_table+table[0],T.course_indexTask+' ['+table.join(', ')+'].',T.course_firstIndex,'0 → '+table[0]+', 3 → '+table[3],'werte['+y+' & 3]',v=>table[v%4],{init:input+out+'uint8_t werte[] = {'+table.join(', ')+'};\n'});
  tasks.at(-1).test.segments=table[0]===63;
 }
 return {topics,tasks};
}
