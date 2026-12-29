// Resolve names and annotate expression types before the first simulation step.
function checkProgram({globals,functions,constants,constantTypes},api,fail){
 const scopes=[new Map()];
 const readers=new Set(['bit_read','byte_read','adc_in1','adc_in2','rs232_get']);
 const INT='int16_t';
 let resultType,loops=0,switches=0;
 function declare(d,n){
  if(d.type==='void')fail(T.variablen_durfen_nicht_den_typ_void,n);
  if(scopes.at(-1).has(d.name)||d.name in constants||
     (scopes.length===1&&(d.name in functions||Object.hasOwn(api,d.name))))
    fail(formatText(T.mehrfachdeklaration_von_0,d.name),n);
  scopes.at(-1).set(d.name,d);
 }
 function lookup(name){
  for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(name))return scopes[i].get(name);
 }
 function writable(n){
  if(n.k==='id'&&n.name in constants)fail(T.eine_konstante_darf_nicht_geandert_werden,n);
  if(n.k!=='id'&&n.k!=='index')fail(T.links_vom_zuweisungsoperator_muss_eine_variable,n);
  return expr(n);
 }
 function expr(n,mode='number'){
  let type=INT;
  switch(n.k){
   case 'num':type=typeof n.value==='string'?'string':n.type||INT;break;
   case 'id':{
    if(n.name in constants){type=constantTypes[n.name]||INT;break}
    const d=lookup(n.name);
    if(!d)fail(formatText(T.unbekannte_variable_0,n.name),n);
    type=d.array?'string':d.type;break;
   }
   case 'index':
    if(n.a.k!=='id')fail(T.feldname_erwartet,n);
    expr(n.a,'string');expr(n.index);type=lookup(n.a.name).type;break;
   case 'call':{
    if(lookup(n.name)||n.name in constants)fail(formatText(T.notCallable,n.name),n);
    const print=['lcd_print','rs232_print'].includes(n.name);
    for(const a of n.args)expr(a,print?'string':'number');
    type=functions[n.name]?.type??(readers.has(n.name)?'uint8_t':'void');break;
   }
   case 'cast':expr(n.a);type=n.type;break;
   case 'post':case 'unary':
    if(['++','--'].includes(n.op)){type=writable(n.a);n.opType=promote(type)}
    else {type=promote(expr(n.a));if(n.op==='!')type=INT}
    break;
   case 'assign':case 'binary':{
    const assign=n.k==='assign';
    const a=assign?writable(n.a):expr(n.a),b=expr(n.b);
    n.opType=['<<','>>','<<=','>>='].includes(n.op)?promote(a):commonType(a,b);
    type=assign?a:['==','!=','<','>','<=','>=','&&','||'].includes(n.op)?INT:n.opType;
    break;
   }
  }
  if(mode==='string'&&type!=='string')fail(T.zeichenkette_oder_zeichenfeld_erwartet,n);
  if(mode==='number'&&type==='string')fail(T.feldindex_erforderlich,n);
  if(mode==='number'&&type==='void')fail(T.voidValue,n);
  return n.ctype=type;
 }
 function body(n){
  if(n?.k==='decl')fail(T.needBlock,n);
  if(n)statement(n);
 }
 function statement(n){
  switch(n.k){
   case 'decl':
    for(const d of n.items){
     if(d.size)expr(d.size);
     declare(d,n);
     if(Array.isArray(d.init)){
      if(!d.array){if(d.init.length!==1)fail(T.ganzzahl_erwartet,n);d.init=d.init[0];expr(d.init)}
      else for(const a of d.init)expr(a);
     }else if(d.init)expr(d.init,d.array?'string':'number');
    }break;
   case 'expr':expr(n.expr,'discard');break;
   case 'block':scopes.push(new Map());n.body.forEach(statement);scopes.pop();break;
   case 'if':expr(n.cond);body(n.yes);body(n.no);break;
   case 'for':case 'while':case 'do':
    scopes.push(new Map());loops++;
    if(n.init)statement(n.init);
    if(n.cond)expr(n.cond);
    if(n.inc)expr(n.inc,'discard');
    body(n.body);loops--;scopes.pop();break;
   case 'switch':
    expr(n.value);scopes.push(new Map());switches++;
    if(n.cases.filter(c=>!c.test).length>1)fail(T.doubleDefault,n);
    for(const c of n.cases){if(c.test)expr(c.test);c.body.forEach(statement)}
    switches--;scopes.pop();break;
   case 'return':
    if((resultType==='void')===!!n.value)fail(T.badReturn,n);
    if(n.value)expr(n.value);break;
   case 'break':case 'continue':
    if(!loops&&!(switches&&n.k==='break'))fail(formatText(T.badJump,n.k),n);
  }
 }
 globals.forEach(statement);
 for(const fn of Object.values(functions)){
  if(fn.body.k!=='block')fail(T.needBlock,fn);
  resultType=fn.type;scopes.push(new Map());
  for(const p of fn.params)declare(p,fn);
  fn.body.body.forEach(statement);scopes.pop();
 }
}
