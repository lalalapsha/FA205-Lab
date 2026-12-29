/* FA205 learning interpreter. No eval or generated JavaScript. */
'use strict';
const FA205 = (() => {
const TYPES = new Set(['void','char','int','long','signed','unsigned','int8_t','uint8_t','int16_t','uint16_t','int32_t','uint32_t']);
const BASE = {IN:0,OUT:1,PORTx:0,PORTy:1,ACK:0,NACK:1};
const API = {
 bit_init:3,bit_write:3,bit_read:2,byte_init:2,byte_write:2,byte_read:1,
 delay_ms:1,delay_100us:1,pwm_init:0,pwm_start:0,pwm_stop:0,pwm_duty_cycle:1,
 adc_init:0,adc_in1:0,adc_in2:0,lcd_init:0,lcd_clear:0,lcd_setcursor:2,lcd_print:1,lcd_char:1,lcd_byte:1,lcd_int:1,
 rs232_init:0,rs232_get:0,rs232_put:1,rs232_print:1
};
function error(msg,t){
 const failure=new Error((t?.line ? formatText(T.zeile_0,t.line):'')+msg);
 failure.line=t?.line;
 throw failure;
}
function lex(source){
 const re=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?:0[xX][\da-fA-F]+|\d+)[uUlL]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_]\w*|<<=|>>=|\+\+|--|==|!=|<=|>=|&&|\|\||<<|>>|[+\-*/%&|^]=|[{}()[\];,:?~!+\-*/%&|^<>=]/gy;
 let tokens=[],pos=0,line=1,m;
 while(pos<source.length){re.lastIndex=pos;m=re.exec(source);if(!m)error(formatText(T.nicht_unterstutztes_zeichen_0, source[pos]),{line});const s=m[0];if(!/^\s|^\/\//.test(s)&&!s.startsWith('/*'))tokens.push({v:s,line});line+=(s.match(/\n/g)||[]).length;pos=re.lastIndex;}
 tokens.push({v:'<end>',line});return tokens;
}
function compile(source,options={}){
 const constantTypes=Object.create(null);
 let constants=Object.assign(Object.create(null),BASE);
 source=source.replace(/^[ \t]*#([^\n]*)/gm,(whole,d,offset)=>{
  const at={line:1+(source.slice(0,offset).match(/\n/g)||[]).length};
  d=d.trim().replace(/\/\/.*$/,'').trim();
  if(/^include\s+["<](controller|stdint|in_out|delay|lcd|communication)\.h[">]$/.test(d))return '';
  const m=d.match(/^define\s+([A-Za-z_]\w*)\s+(PORTx|PORTy|-?(?:0[xX][\da-fA-F]+|\d+)[uUlL]*)$/);
  const port=d.match(/^define\s+\w+\s+(port[xy])\s*;?$/i)?.[1];
  if(port&&!['PORTx','PORTy'].includes(port))error(formatText(T.portCase,port,'PORT'+port.at(-1).toLowerCase()),at);
  if(!m)error(T.nur_die_vorgesehenen_header_und_define,at);
  const [,name,raw]=m;
  if(name in constants)error(T.konstante_mehrfach_definiert+name,at);
  const literal=raw in BASE?{value:BASE[raw],type:'int16_t'}:integerLiteral(raw.replace(/^-/,'') ,at,error);
  constantTypes[name]=literal.type;
  constants[name]=convert(raw.startsWith('-')?-literal.value:literal.value,literal.type);
  return '';
 });
 const ts=lex(source);let i=0;const peek=()=>ts[i],is=v=>peek().v===v,take=()=>ts[i++],accept=v=>is(v)?take():null;
 const expect=v=>{if(!is(v))error(formatText(T.erwartet_wurde_0_gefunden_wurde_1, v, peek().v),peek());return take()};
 function ident(){let t=take();if(!/^[A-Za-z_]\w*$/.test(t.v)||TYPES.has(t.v))error(T.bezeichner_erwartet,t);return t.v}
 function type(){let t=take().v;if(!TYPES.has(t))error(T.datentyp_erwartet,ts[i-1]);if(t==='unsigned'||t==='signed'){let u=t==='unsigned';t=TYPES.has(peek().v)?take().v:'int';return (u?'u':'')+({char:'int8_t',int:'int16_t',long:'int32_t'}[t]||'int16_t')}return {char:'int8_t',int:'int16_t',long:'int32_t'}[t]||t}
 const prec={'=':1,'+=':1,'-=':1,'*=':1,'/=':1,'%=':1,'&=':1,'|=':1,'^=':1,'<<=':1,'>>=':1,'||':2,'&&':3,'|':4,'^':5,'&':6,'==':7,'!=':7,'<':8,'>':8,'<=':8,'>=':8,'<<':9,'>>':9,'+':10,'-':10,'*':11,'/':11,'%':11};
 function expr(min=1){let t=take(),a;
  if(TYPES.has(t.v))error(T.parameterType,t);
  if(['!','~','-','+','++','--'].includes(t.v))a={k:'unary',op:t.v,a:expr(12),line:t.line};
  else if(t.v==='('){if(TYPES.has(peek().v)){const ty=type();expect(')');a={k:'cast',type:ty,a:expr(12),line:t.line}}else{a=expr();expect(')')}}
  else if(/^\d/.test(t.v))a={k:'num',...integerLiteral(t.v,t,error),raw:t.v,line:t.line};
  else if(t.v[0]==='"'||t.v[0]==="'"){let v=t.v.slice(1,-1).replace(/\\([nrt0\\"'])/g,(_,c)=>({n:'\n',r:'\r',t:'\t',0:'\0'}[c]??c));if(t.v[0]==="'"&&v.length!==1)error(T.charExpected,t);a={k:'num',value:t.v[0]==="'"?v.charCodeAt(0):v,line:t.line};}
  else if(/^[A-Za-z_]\w*$/.test(t.v))a={k:'id',name:t.v,line:t.line};
  else error(T.ausdruck_erwartet,t);
  while(true){
   if(accept('(')){if(a.k!=='id')error(T.funktionsaufruf_uber_den_funktionsnamen_erwartet,t);let args=[];if(!is(')')){do{args.push(expr())}while(accept(','))}expect(')');a={k:'call',name:a.name,args,line:t.line};}
   else if(accept('[')){let index=expr();expect(']');a={k:'index',a,index,line:t.line}}
   else if(is('++')||is('--'))a={k:'post',op:take().v,a,line:t.line};else break;
  }
  while(prec[peek().v]>=min){let op=take().v,b=expr(prec[op]+(prec[op]===1?0:1));a={k:prec[op]===1?'assign':'binary',op,a,b,line:t.line}}
  return a;
 }
 function declaration(ty,name,line,semicolon=true){let items=[];do{
  let size=null,array=false,init=null;if(accept('[')){array=true;if(!is(']'))size=expr();expect(']')}
  if(accept('=')){if(accept('{')){init=[];if(!is('}'))do{init.push(expr())}while(accept(',')&&!is('}'));expect('}')}else init=expr()}
  items.push({name,type:ty,array,size,init});if(!accept(','))break;name=ident();
 }while(true);if(semicolon)expect(';');return {k:'decl',items,line};}
 function stmt(){let t=peek();
  if(accept('{')){let body=[];while(!is('}')){if(is('<end>'))error(T.schlie_ende_geschweifte_klammer_fehlt,t);body.push(stmt())}expect('}');return {k:'block',body,line:t.line}}
  if(accept(';'))return {k:'empty',line:t.line};
  if(TYPES.has(t.v)){let ty=type();return declaration(ty,ident(),t.line)}
  if(accept('if')){expect('(');let cond=expr();expect(')');let yes=stmt(),no=accept('else')?stmt():null;return{k:'if',cond,yes,no,line:t.line}}
  if(accept('while')){expect('(');let cond=expr();expect(')');return{k:'while',cond,body:stmt(),line:t.line}}
  if(accept('do')){let body=stmt();expect('while');expect('(');let cond=expr();expect(')');expect(';');return{k:'do',cond,body,line:t.line}}
  if(accept('for')){expect('(');let init=null,cond=null,inc=null;if(TYPES.has(peek().v)){let ty=type();init=declaration(ty,ident(),t.line)}else{if(!is(';'))init={k:'expr',expr:expr(),line:t.line};expect(';')}if(!is(';'))cond=expr();expect(';');if(!is(')'))inc=expr();expect(')');return{k:'for',init,cond,inc,body:stmt(),line:t.line}}
  if(accept('switch')){expect('(');let value=expr();expect(')');expect('{');let cases=[];while(!is('}')){let test=null;if(accept('case'))test=expr();else expect('default');expect(':');let body=[];while(!['case','default','}'].includes(peek().v))body.push(stmt());cases.push({test,body})}expect('}');return{k:'switch',value,cases,line:t.line}}
  if(accept('return')){let value=is(';')?null:expr();expect(';');return{k:'return',value,line:t.line}}
  if(is('break')||is('continue')){let k=take().v;expect(';');return{k,line:t.line}}
  let e=expr();expect(';');return{k:'expr',expr:e,line:t.line};
 }
 const setup=[];
 const portCalls=new Set(['byte_init','byte_write','bit_init','bit_write']);
 let globals=[],functions=Object.create(null);
 while(!is('<end>')){
  if(!TYPES.has(peek().v)&&ts[i+1]?.v==='('){
   const t=peek(),allowed=!functions.main&&portCalls.has(t.v);
   if(!allowed||options.school!==true)error(formatText(T.outside,t.v)+(allowed?' '+T.schoolTip:''),t);
   const command=stmt();
   if(command.expr?.k!=='call'||command.expr.name!==t.v)error(formatText(T.outside,t.v),t);
   setup.push(command);continue;
  }
  let line=peek().line,ty=type(),name=ident();if(accept('(')){let params=[];if(is('void')&&ts[i+1].v===')')take();else if(!is(')'))do{let typeName=type(),param=ident();params.push({name:param,type:typeName})}while(accept(','));expect(')');if(accept(';'))continue;if(functions[name]||Object.hasOwn(API,name))error(T.funktion_mehrfach_definiert+name,{line});functions[name]={name,type:ty,params,body:stmt(),line};}else globals.push(declaration(ty,name,line));}
 if(!functions.main)error(T.die_funktion_int_main_void_fehlt);
 function walk(n){if(!n||typeof n!=='object')return;if(n.k==='call'){let count=(Object.hasOwn(API,n.name)?API[n.name]:undefined)??functions[n.name]?.params.length;if(count===undefined)error(formatText(T.funktion_0_ist_nicht_deklariert_oder, n.name),n);if(n.args.length!==count)error(formatText(T.funktion_0_erwartet_1_argument_e, n.name, count),n)}for(let v of Object.values(n)){if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v)}}
 // Preserve the original source locations for the debugger and diagnostics.
 if(setup.length&&functions.main.body.k==='block')functions.main.body.body=setup.concat(functions.main.body.body);
 walk(globals);Object.values(functions).forEach(walk);
 checkProgram({globals,functions,constants,constantTypes},API,error);
 return {globals,functions,constants,source};
}
function convert(v,type){if(type==='void')return 0;if(typeof v!=='number'||!Number.isFinite(v))error(T.ganzzahl_erwartet);let bits=Number(type.match(/\d+/)?.[0]||16),unsigned=type[0]==='u',m=2**bits;v=((Math.trunc(v)%m)+m)%m;return !unsigned&&v>=m/2?v-m:v;}
class Env {constructor(parent=null){this.parent=parent;this.vars=Object.create(null)}get(name,n){if(name in this.vars)return this.vars[name];if(this.parent)return this.parent.get(name,n);error(formatText(T.unbekannte_variable_0, name),n)}add(name,value,n){if(name in this.vars)error(formatText(T.mehrfachdeklaration_von_0, name),n);this.vars[name]=value;}}
class Machine {
 constructor(program){this.program=program;this.global=new Env();this.current=this.global;this.time=0;this.line=0;this.steps=0;this.frames=[];this.depth=0;this.warnings=[];this.logs=[];this.ports=[0,0];this.inputs=[0,0];this.dirs=[0,0];this.config=[0,0];this.adc=[0,0];this.adcReady=false;this.pwm={ready:false,on:false,duty:127};this.lcd=Array(2).fill(' '.repeat(16));this.cursor=[0,0];this.lcdReady=false;this.serial='';this.rx=[];this.serialReady=false;this.done=false;this.iterator=this.start();}
 warn(s){if(!this.warnings.includes(s)){this.warnings.push(s);if(this.warnings.length>30)this.warnings.shift()}}
 log(s){this.logs.push(`${this.time.toFixed(1)} ms · ${s}`);if(this.logs.length>100)this.logs.shift()}
 *tick(n,e){this.line=n.line;this.current=e;this.steps++;yield {line:n.line};}
 *start(){for(let n of this.program.globals)yield* this.statement(n,this.global,true);yield* this.call('main',[],{line:1});this.done=true;}
 step(){
  if(this.failure)throw this.failure;
  if(this.done)return;
  try {const r=this.iterator.next();this.done=r.done;return r}
  catch(err){this.failure=err;throw err}
 }
 ref(n,e){if(n.k==='id'){if(n.name in this.program.constants)error(T.eine_konstante_darf_nicht_geandert_werden,n);let cell=e.get(n.name,n);if(Array.isArray(cell.value))error(T.feldindex_erforderlich,n);return {get:()=>{if(cell.value===undefined)error(T.variable+n.name+T.ist_nicht_initialisiert,n);return cell.value},set:v=>cell.value=convert(v,cell.type)}}error(T.links_vom_zuweisungsoperator_muss_eine_variable,n)}
 *reference(n,e){if(n.k==='index'){if(n.a.k!=='id')error(T.feldname_erwartet,n);let cell=e.get(n.a.name,n),i=yield* this.eval(n.index,e);if(!Array.isArray(cell.value)||!Number.isInteger(i)||i<0||i>=cell.value.length)error(T.feldindex_au_erhalb_des_gultigen_bereichs,n);return{get:()=>cell.value[i],set:v=>cell.value[i]=convert(v,cell.type)}}return this.ref(n,e)}
 *eval(n,e){
  if(n.k==='num')return n.value;
  if(n.k==='id'){if(n.name in this.program.constants)return this.program.constants[n.name];let c=e.get(n.name,n);if(c.value===undefined)error(T.variable+n.name+T.ist_nicht_initialisiert,n);return c.value}
  if(n.k==='index')return (yield* this.reference(n,e)).get();
  if(n.k==='cast')return convert(yield* this.eval(n.a,e),n.type);
  if(n.k==='call'){let args=[];for(let a of n.args)args.push(yield* this.eval(a,e));return yield* this.call(n.name,args,n)}
  if(n.k==='assign'){let r=yield* this.reference(n.a,e),v=yield* this.eval(n.b,e);if(n.op!=='=')v=this.binary(n.op.slice(0,-1),r.get(),v,n);return r.set(v)}
  if(n.k==='post'||(n.k==='unary'&&['++','--'].includes(n.op))){let r=yield* this.reference(n.a,e),v=r.get(),next=r.set(this.binary(n.op[0],v,1,n));return n.k==='post'?v:next}
  if(n.k==='unary'){let v=yield* this.eval(n.a,e);return n.op==='!'?Number(!v):intResult(n.op==='~'?~BigInt(v):n.op==='-'?-BigInt(v):BigInt(v),n.ctype,n,error)}
  if(n.k==='binary'){let a=yield* this.eval(n.a,e);if(n.op==='&&'&&!a)return 0;if(n.op==='||'&&a)return 1;return this.binary(n.op,a,yield* this.eval(n.b,e),n)}
  error(T.unbekannter_ausdruck,n);
 }
 binary(op,a,b,n){return calculate(op,a,b,n,convert,error)}
 *statement(n,e,global=false){
  if(n.k==='block'){let local=new Env(e);for(let s of n.body){let r=yield* this.statement(s,local);if(r)return r}return}
  if(n.k==='empty'){yield* this.tick(n,e);return}
  if(n.k==='decl'){for(let d of n.items){if(d.type==='void')error(T.variablen_durfen_nicht_den_typ_void,n);let v=d.init==null?(global?0:undefined):Array.isArray(d.init)?null:yield* this.eval(d.init,e);if(d.array){let values=[];if(Array.isArray(d.init))for(let a of d.init)values.push(yield* this.eval(a,e));else if(typeof v==='string')values=[...v].map(c=>c.charCodeAt(0)).concat(0);else if(d.init)error(T.initialisierungsliste_oder_zeichenkette_erwartet,n);let size=d.size?yield* this.eval(d.size,e):values.length;if(!Number.isInteger(size)||size<1||size>4096)error(T.feldgro_e_au_erhalb_des_bereichs,n);if(values.length>size)error(T.zu_viele_anfangswerte_fur_das_feld,n);v=Array.from({length:size},(_,i)=>convert(values[i]??0,d.type));}else if(v!==undefined)v=convert(v,d.type);e.add(d.name,{type:d.type,value:v},n)}yield* this.tick(n,e);return}
  if(n.k==='expr'){yield* this.eval(n.expr,e);yield* this.tick(n,e);return}
  if(n.k==='return'){let value=n.value?yield* this.eval(n.value,e):0;yield* this.tick(n,e);return {kind:'return',value}}
  if(n.k==='break'||n.k==='continue'){yield* this.tick(n,e);return {kind:n.k}}
  if(n.k==='if'){let cond=yield* this.eval(n.cond,e);yield* this.tick(n,e);return yield* this.statement(cond?n.yes:n.no||{k:'block',body:[]},e)}
  if(n.k==='while'||n.k==='for'||n.k==='do'){let local=n.k==='for'?new Env(e):e;if(n.init)yield* this.statement(n.init,local);let first=true;while(true){if(!(n.k==='do'&&first)){let ok=n.cond?yield* this.eval(n.cond,local):1;yield* this.tick(n,local);if(!ok)break}first=false;let r=yield* this.statement(n.body,local);if(r?.kind==='return')return r;if(r?.kind==='break')break;if(n.inc)yield* this.eval(n.inc,local);}return}
  if(n.k==='switch'){let v=yield* this.eval(n.value,e),start=-1,def=-1;for(let i=0;i<n.cases.length;i++){if(!n.cases[i].test)def=i;else if(convert(yield* this.eval(n.cases[i].test,e),promote(n.value.ctype))===v&&start<0)start=i}if(start<0)start=def;yield* this.tick(n,e);let local=new Env(e);if(start>=0)for(let i=start;i<n.cases.length;i++)for(let s of n.cases[i].body){let r=yield* this.statement(s,local);if(r?.kind==='break')return;if(r)return r}return}
 }
 *call(name,args,n){if(Object.hasOwn(API,name))return yield* this.api(name,args,n);let fn=this.program.functions[name];if(++this.depth>64)error(T.rekursionstiefe_uberschritten,n);this.frames.push(name);let e=new Env(this.global);fn.params.forEach((p,i)=>e.add(p.name,{type:p.type,value:convert(args[i],p.type)},n));let result=yield* this.statement(fn.body,e);this.frames.pop();this.depth--;if(result&&result.kind!=='return')error(T.break_continue_au_erhalb_einer_schleife,n);return convert(result?.value??0,fn.type)}
 *api(name,a,n){
  const range=(v,lo,hi,label)=>{if(!Number.isInteger(v)||v<lo||v>hi)error(formatText(T.msg_0_au_erhalb_des_bereichs_1, label, lo, hi),n);return v};
  let p,b;if(/^(bit|byte)_/.test(name)){p=range(a[0],0,1,T.port_portx_oder_porty);if(name.startsWith('bit_'))b=range(a[1],0,7,T.bitnummer)}
  const ready=(v,label)=>{if(!v)error(formatText(T.zuerst_aufrufen_0_init, label),n)};
  const string=v=>{if(typeof v==='string')return v.split('\0')[0];if(Array.isArray(v)){let end=v.indexOf(0);if(end<0)error(T.die_zeichenkette_muss_mit_einem_nullzeichen,n);return v.slice(0,end).map(c=>String.fromCharCode(c&255)).join('')}error(T.zeichenkette_oder_zeichenfeld_erwartet,n)};
  const print=s=>{ready(this.lcdReady,'lcd');for(let c of s){let [r,col]=this.cursor;if(col<16){this.lcd[r]=this.lcd[r].slice(0,col)+c+this.lcd[r].slice(col+1);this.cursor[1]++}else this.warn(T.text_am_rechten_rand_des_lcd)}};
  switch(name){
   case 'bit_init':range(a[2],0,1,T.datenrichtung);this.config[p]|=1<<b;this.dirs[p]=(this.dirs[p]&~(1<<b))|(a[2]<<b);break;
   case 'byte_init':range(a[1],0,1,T.datenrichtung);this.config[p]=255;this.dirs[p]=a[1]?255:0;break;
   case 'bit_write':range(a[2],0,1,T.bitwert);if(!(this.dirs[p]&(1<<b)))error(T.anschluss_nicht_als_ausgang_out_konfiguriert,n);this.ports[p]=(this.ports[p]&~(1<<b))|(a[2]<<b);break;
   case 'byte_write':range(a[1],0,255,T.bytewert);if(this.dirs[p]!==255)error(T.den_gesamten_port_als_ausgang_out,n);this.ports[p]=a[1];break;
   case 'bit_read':if(!(this.config[p]&(1<<b)))error(T.zuerst_den_anschluss_mit_bit_init,n);return ((this.inputs[p]&~this.dirs[p])|(this.ports[p]&this.dirs[p]))>>b&1;
   case 'byte_read':if(this.config[p]!==255)error(T.zuerst_den_gesamten_port_mit_byte,n);return ((this.inputs[p]&~this.dirs[p])|(this.ports[p]&this.dirs[p]))&255;
   case 'delay_ms':case 'delay_100us':range(a[0],0,65535,T.wartezeit);this.time+=a[0]*(name==='delay_ms'?1:.1);break;
   case 'adc_init':this.adcReady=true;break;
   case 'adc_in1':case 'adc_in2':ready(this.adcReady,'adc');return this.adc[name==='adc_in1'?0:1];
   case 'pwm_init':this.pwm={ready:true,on:false,duty:127};break;
   case 'pwm_start':ready(this.pwm.ready,'pwm');this.pwm.on=true;break;
   case 'pwm_stop':ready(this.pwm.ready,'pwm');this.pwm.on=false;break;
   case 'pwm_duty_cycle':ready(this.pwm.ready,'pwm');this.pwm.duty=range(a[0],0,255,'PWM');break;
   case 'lcd_init':this.lcdReady=true;this.lcd=Array(2).fill(' '.repeat(16));this.cursor=[0,0];break;
   case 'lcd_clear':ready(this.lcdReady,'lcd');this.lcd=Array(2).fill(' '.repeat(16));this.cursor=[0,0];break;
   case 'lcd_setcursor':ready(this.lcdReady,'lcd');this.cursor=[range(a[0],1,2,T.lcd_zeile)-1,range(a[1],1,16,T.lcd_spalte)-1];break;
   case 'lcd_print':print(string(a[0]));break;
   case 'lcd_char':print(String.fromCharCode(range(a[0],0,255,T.zeichencode)));break;
   case 'lcd_byte':print(String(range(a[0],0,255,T.lcd_byte)));break;
   case 'lcd_int':print(String(range(a[0],0,65535,T.lcd_zahlenwert)));break;
   case 'rs232_init':this.serialReady=true;break;
   case 'rs232_get':ready(this.serialReady,'rs232');return this.rx.shift()??0;
   case 'rs232_put':ready(this.serialReady,'rs232');this.serial+=String.fromCharCode(range(a[0],0,255,T.rs232_byte));break;
   case 'rs232_print':ready(this.serialReady,'rs232');this.serial+=string(a[0]);break;
  }
  if(this.serial.length>10000)this.serial=this.serial.slice(-10000);return 0;
 }
 watches(){let rows=[],seen=new Set();for(let e=this.current;e;e=e.parent)for(let [name,v] of Object.entries(e.vars)){if(!seen.has(name)){rows.push({name,...v});seen.add(name)}}return rows}
}
function expression(n){if(!n)return '';switch(n.k){case 'num':if(n.raw)return n.raw;return typeof n.value==='string'?JSON.stringify(n.value):String(n.value);case 'id':return n.name;case 'call':return n.name+'('+n.args.map(expression).join(', ')+')';case 'index':return expression(n.a)+'['+expression(n.index)+']';case 'binary':case 'assign':return '('+expression(n.a)+' '+n.op+' '+expression(n.b)+')';case 'unary':return n.op+expression(n.a);case 'post':return expression(n.a)+n.op;case 'cast':return '('+n.type+')'+expression(n.a)}}
function label(n){if(n.k==='expr')return expression(n.expr);if(n.k==='decl')return n.items.map(d=>d.type+' '+d.name+(d.array?'['+expression(d.size)+']':'')+(d.init?' = '+(Array.isArray(d.init)?'{…}':expression(d.init)):'')).join(', ');if(n.k==='return')return 'return '+expression(n.value);return n.k==='empty'?T.leere_anweisung:n.k}
return {compile,Machine,expression,label,API,convert};
})();
