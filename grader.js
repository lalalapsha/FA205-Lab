// Run isolated bounded simulations. Only the observable contract is graded.
function grade(engine,code,t,options){
 const m=new engine.Machine(engine.compile(code,options));
 const bad=(expected,actual,input='')=>({ok:false,expected,actual,input});
 const port=()=>((m.dirs[0]&t.mask)===t.mask?m.ports[0]&t.mask:'—');
 const pwm=()=>m.pwm.on?m.pwm.duty:'OFF';
 const advance=n=>{for(let i=0;i<n&&!m.done;i++)m.step()};
 if(t.kind==='live'){
  const probes=[0,255,1,2,3,4,5,9,10,11,19,20,21,31,32,33,41,42,43,63,64,127,128,129,170,85,223,224,250,251,254,0];
  for(const [v,want] of (t.pairs||probes.map(v=>[v,t.expected(v)]))){
   m.inputs[1]=t.analog?0:v;
   if(t.analog){m.adc[t.channel]=v;m.adc[1-t.channel]=255-v}
   advance(160);
   const get=t.pwm?pwm:port;
   const label=(t.analog?'ADC '+(t.channel+1):'PORTy')+' = '+v;
   if(get()!==want)return bad(want,get(),label);
   for(let i=0;i<12&&!m.done;i++){
    m.step();if(get()!==want)return bad(want,get(),label);
   }
  }
 }else if(t.kind==='trace'){
  const end=t.ms*t.values.length*2;
  for(let i=0;i<5000&&!m.done&&m.time<end-1e-6;i++){
   const before=m.time;m.step();
   if(m.time===before)continue;
   const k=Math.floor((before+1e-6)/t.ms),want=t.values[k%t.values.length];
   const actual=m.dirs[0]===255?m.ports[0]:'—';
   if(actual!==want)return bad(want,actual,before.toFixed(1)+' ms');
   if(m.time>(k+1)*t.ms+1e-6)return bad((k+1)*t.ms+' ms',m.time+' ms','Δt');
  }
  if(m.time<end-1e-6)return bad(end+' ms',m.time+' ms','Δt');
 }else{
  advance(180);
  function check(){
   if(t.kind==='variable'){
    const v=m.watches().find(x=>x.name==='ergebnis');
    if(v?.type!==t.type||v?.value!==t.value)return bad(t.type+' '+t.value,(v?.type||'')+' '+(v?.value??'—'),'ergebnis');
   }else if(t.kind==='lcd'){
    for(let i=0;i<2;i++)if(!m.lcdReady||m.lcd[i].trimEnd()!==t.lines[i])return bad('"'+t.lines[i]+'"','"'+m.lcd[i].trimEnd()+'"','LCD '+(i+1));
   }else{
    const actual=t.kind==='pwm'?pwm():port();
    if(actual!==t.value)return bad(t.value,actual,t.kind==='pwm'?'PWM':'PORTx');
   }
  }
  for(let i=0;i<32;i++){const error=check();if(error)return error;if(m.done)break;m.step()}
 }
 return {ok:true};
}
