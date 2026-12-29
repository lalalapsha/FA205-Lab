// The tooltip lives outside the editor card so overflow cannot cut it off.
function installTips(){
 const tip=$('tool-tip');
 let active;
 function hide(){tip.hidden=true;active=null}
 function show(button){
  if(!button.isConnected)return;
  active=button;
  tip.textContent=button.dataset.tip;
  tip.hidden=false;
  const r=button.getBoundingClientRect();
  const x=r.left+(r.width-tip.offsetWidth)/2;
  tip.style.left=Math.max(6,Math.min(x,window.innerWidth-tip.offsetWidth-6))+'px';
  tip.style.top=(r.bottom+tip.offsetHeight+10>window.innerHeight?
    Math.max(4,r.top-tip.offsetHeight-7):r.bottom+7)+'px';
 }
 for(const b of document.querySelectorAll('#lab button[data-tip]')){
  b.onpointerenter=e=>{if(e.pointerType!=='touch')show(b)};
  b.onfocus=()=>{if(b.matches(':focus-visible'))show(b)};
  b.onblur=b.onpointerleave=b.onpointerdown=()=>{if(active===b)hide()};
 }
 $('lab').onkeydown=hide;
 const {onscroll,onresize}=window;
 window.onscroll=e=>{hide();onscroll?.(e)};
 window.onresize=e=>{hide();onresize?.(e)};
}
installTips();
