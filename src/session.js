const st=window.restoreState;
if(st){
 $('examples').value=st.example;$('speed').value=st.speed;
 inputs=st.inputs;
 st.adc.forEach((v,i)=>{$('adc'+i).value=v;$('adcval'+i).textContent=v});
}
applyPrefs();
setMode(workspace.learn);
activate.restoring=true;activate(workspace.index);activate.restoring=false;
if(st?.tab&&st.tab!=='hardware')document.querySelector('[data-tab="'+st.tab+'"]').click();
for(const lang of ['de','en','ru'])$('switch-'+lang).onclick=()=>{
 window.closeLocale?.();
 if(lang===document.documentElement.lang)return;
 releaseKey();pause();rememberCursor();persist();
 window.swapLanguage(lang,{reader,workspace,histories,tab:currentTab,
  inputs,adc:[$('adc0').value,$('adc1').value],example:$('examples').value,speed:$('speed').value});
};
window.onpagehide=()=>{rememberCursor();persist()};

