function referencePage(a){return [2,7,7,4,4,3,6,7,7,7,8,a.id<58?5:8][a.topic.index]||a.page||7;
}
function showReference(a){
 const p=referencePage(a);previewSource();
 $('origin').textContent=a.id>=60?T.imported:T.author;
 $('quoteLabel').textContent=T.page+' '+p;
 $('sourcePage').onclick=()=>{
  if(expanded)$('focus').click();
  document.querySelector('[data-tab="manual"]').click();
  showOwnPage(p,referenceLine(a,p));
 };
}
