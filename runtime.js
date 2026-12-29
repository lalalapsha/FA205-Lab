function mountLab(pages) {
 const key='fa205-language-041';
 const get=id=>document.getElementById(id);
 const picker=get('localePicker'),toggle=get('localeToggle'),list=get('localeList');
 const buttons=Object.keys(pages).map(id=>get('switch-'+id));
 function setOpen(open){
  list.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
 }
 window.closeLocale=()=>setOpen(false);
 toggle.onclick=()=>setOpen(list.hidden);
 picker.onkeydown=e=>{
  if(e.key==='Escape'){
   setOpen(false);toggle.focus();return;
  }
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();
  const i=buttons.indexOf(e.target),last=buttons.length-1;
  setOpen(true);
  const next=e.key==='Home'?0:e.key==='End'?last:e.key==='ArrowDown'?(i+1)%buttons.length:i<=0?last:i-1;
  buttons[next].focus();
 };
 picker.onfocusout=e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))setOpen(false)};
 document.addEventListener?.('pointerdown',e=>{if(!picker.contains(e.target))setOpen(false)});
 list.onclick=()=>{setOpen(false);toggle.focus()};
 window.swapLanguage=(lang,state)=>{
  const page=pages[lang];
  get('localeName').textContent=page.messages.languageName;
  toggle.setAttribute('aria-label',page.messages.languageLabel+' · '+page.messages.languageName);
  setOpen(false);
  window.restoreState=state;
  document.documentElement.lang=lang;
  document.title=page.title;
  document.getElementById('lab').innerHTML=page.markup;
  for(const id of Object.keys(pages)){
   document.getElementById('switch-'+id).setAttribute('aria-pressed',String(id===lang));
  }
  startApp(page.messages);
  try{localStorage.setItem(key,lang)}catch{}
 };
 let initial='de';
 try{const saved=localStorage.getItem(key);if(Object.hasOwn(pages,saved))initial=saved}catch{}
 window.swapLanguage(initial,null);
}
