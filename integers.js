// FA 205: char 8, int 16, long 32. All 8-bit values fit in signed int.
function promote(type){
  return type==='uint8_t'||type==='int8_t'?'int16_t':type;
}
function commonType(left,right){
  const types=[promote(left),promote(right)];
  return ['uint32_t','int32_t','uint16_t','int16_t'].find(t=>types.includes(t));
}
function integerLiteral(text,at,fail){
  const suffix=text.match(/[uUlL]+$/)?.[0].toLowerCase()||'';
  const raw=text.slice(0,text.length-suffix.length);
  const decimal=!raw.startsWith('0');
  if(!/^(u|l|ul|lu)?$/.test(suffix)||/^0[0-9]*[89]/.test(raw))fail(T.invalidNumber,at);
  const value=Number(/^0[0-7]+$/.test(raw)?'0o'+raw:raw);
  const unsigned=suffix.includes('u'),long=suffix.includes('l');
  let type;
  if(!long&&!unsigned&&value<=32767)type='int16_t';
  else if(!long&&(unsigned||!decimal)&&value<=65535)type='uint16_t';
  else if(!unsigned&&value<=2147483647)type='int32_t';
  else if((unsigned||!decimal)&&value<=4294967295)type='uint32_t';
  else fail(T.invalidNumber,at);
  return {value,type};
}
function intResult(value,type,n,fail){
  const bits=type.includes('32')?32:16;
  if(type.startsWith('u'))return Number(BigInt.asUintN(bits,value));
  if(BigInt.asIntN(bits,value)!==value)fail(formatText(T.signedOverflow,type),n);
  return Number(value);
}
function calculate(op,a,b,n,convert,fail){
  const type=n.opType;
  const x=BigInt(convert(a,type));
  const shift=op==='<<'||op==='>>';
  const y=BigInt(shift?b:convert(b,type));
  const width=type.includes('32')?32:16;
  if(shift&&(y<0n||y>=width))fail(formatText(T.shiftWidth,width-1),n);
  if(op==='<<'&&x<0n)fail(T.negativeShift,n);
  if(op==='/'||op==='%'){
    if(y===0n)fail(T.division_durch_null,n);
    if(y===-1n&&x===-(1n<<BigInt(width-1)))fail(formatText(T.signedOverflow,type),n);
  }
  const result=v=>intResult(v,type,n,fail);
  switch(op){
    case '+':return result(x+y);
    case '-':return result(x-y);
    case '*':return result(x*y);
    case '/':return result(x/y);
    case '%':return result(x%y);
    case '<<':return result(x<<y);
    case '>>':return result(x>>y);
    case '&':return result(x&y);
    case '|':return result(x|y);
    case '^':return result(x^y);
    case '==':return +(x===y);
    case '!=':return +(x!==y);
    case '<':return +(x<y);
    case '>':return +(x>y);
    case '<=':return +(x<=y);
    case '>=':return +(x>=y);
    case '&&':return +(!!x&&!!y);
    case '||':return +(!!x||!!y);
    default:fail(T.unbekannter_operator,n);
  }
}
