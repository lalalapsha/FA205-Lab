const boardDefaults={display:'led',bus:0,ledCount:8,inputMode:'toggle',invert:false};
function validBoard(b){
 return {display:b?.display==='seg'?'seg':'led',bus:b?.bus===1?1:0,
  ledCount:Number.isInteger(b?.ledCount)&&b.ledCount>=1&&b.ledCount<=8?b.ledCount:8,
  inputMode:b?.inputMode==='hold'?'hold':'toggle',invert:b?.invert===true};
}
const board=()=>current()?.board||boardDefaults;
function syncBoard(){
 const b=board();
 for(const k of ['display','bus','ledCount','inputMode'])$(k).value=String(b[k]);
 $('invert').checked=b.invert;
 $('digitPanel').hidden=b.display!=='seg';
 $('ledLabel').hidden=b.display==='seg';
 $('mapping').textContent=(b.bus?'PORTy':'PORTx')+' · a … g + DP';
}
const segments=['M14 8H46','M52 14V46','M52 58V90','M14 96H46','M8 58V90','M8 14V46','M14 52H46'];
function drawDevices(){
 const b=board(),p=b.bus;
 const bits=((machine?.ports[p]||0)^(b.invert?255:0))&(machine?.dirs[p]||0);
 if(b.display==='seg'&&drawDevices.last!==bits){
  const color=i=>bits&(1<<i)?'#ff655e':'#392831';
  $('digit').innerHTML='<svg viewBox="0 0 78 104" width="82" height="108" role="img" aria-label="0x'+bits.toString(16)+'">'+segments.map((d,i)=>'<path d="'+d+'" stroke="'+color(i)+'" stroke-width="8" stroke-linecap="round"/>').join('')+'<circle cx="69" cy="96" r="5" fill="'+color(7)+'"/></svg>';
  drawDevices.last=bits;
 }
 const duty=machine?.pwm.on?machine.pwm.duty:0;
 if(drawDevices.duty!==duty){
 drawDevices.duty=duty;
 const x=duty*80/255;
 $('pulse').innerHTML='<svg width="100%" height="34" viewBox="0 0 320 34" preserveAspectRatio="none"><path fill="none" stroke="currentColor" stroke-width="2" d="'+Array.from({length:4},(_,i)=>'M'+i*80+' 30v-25h'+x+'v25h'+(80-x)).join('')+'"/></svg>';
 if(duty===0||duty===255)$('pulse').innerHTML='<svg width="100%" height="34"><path stroke="currentColor" stroke-width="2" d="M0 '+(duty?5:30)+'h2000"/></svg>';
 }
 for(let i=0;i<2;i++)$('adcval'+i).textContent=String(+$('adc'+i).value||0)+' / 255';
 $('lcd').classList.toggle('powered',!!machine?.lcdReady);
}
for(const k of Object.keys(boardDefaults))$(k).onchange=()=>{
 releaseKey();
 current().board=validBoard({display:$('display').value,bus:+$('bus').value,ledCount:+$('ledCount').value,inputMode:$('inputMode').value,invert:$('invert').checked});
 syncBoard();render();persist();
};
let held=null;
function setInput(p,b,state){
 inputs[p]=(inputs[p]&~(1<<b))|(Number(state)<<b);
 if(machine)machine.inputs=[...inputs];
 render();
}
function releaseKey(){
 if(!held)return;
 const [p,b]=held;held=null;setInput(p,b,false);
}
const ports=$('ports');
function pressKey(e){
 const btn=e.target.closest('[data-port]');
 if(!btn||btn.disabled||board().inputMode!=='hold'||held)return;
 e.preventDefault();
 if(e.pointerId!=null)ports.setPointerCapture?.(e.pointerId);
 held=[+btn.dataset.port,+btn.dataset.bit];
 setInput(...held,true);
}
ports.onpointerdown=pressKey;
ports.onpointerup=ports.onpointercancel=ports.onlostpointercapture=window.onblur=releaseKey;
ports.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat)pressKey(e)};
window.onkeyup=e=>{if([' ','Enter'].includes(e.key))releaseKey()};
ports.onclick=e=>{
 const btn=e.target.closest('[data-port]');
 if(!btn||btn.disabled||board().inputMode==='hold')return;
 const p=+btn.dataset.port,b=+btn.dataset.bit;
 setInput(p,b,!(inputs[p]&(1<<b)));
};
