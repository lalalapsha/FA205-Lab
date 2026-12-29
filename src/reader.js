// Runtime-only state. Never serialize user documents in a project.
const reader=window.restoreState?.reader||{page:1,lines:[],zoom:100,q:'',saved:false};
const pdfNode=$('localPDF');
const liveReader=()=>$('localPDF')===pdfNode;
function readerMessage(s){if(liveReader())$('pdfMessage').textContent=s}
function pdfCache(action,file){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('fa205-local-manual-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('books');
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('blocked'));
  req.onsuccess=()=>{
   const db=req.result;
   const tx=db.transaction('books',action==='get'?'readonly':'readwrite');
   const table=tx.objectStore('books');
   const op=action==='put'?table.put(file,'pdf'):table[action]('pdf');
   tx.oncomplete=()=>{db.close();resolve(op.result)};
   tx.onabort=()=>{db.close();reject(tx.error)};
  };
 });
}
function moduleURL(b64){
 const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 return URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
}
async function pdfLibrary(){
 if(!BOOK.lib){
  const url=moduleURL(BOOK.core);
  try{
   const lib=await import(url);
   lib.GlobalWorkerOptions.workerSrc=moduleURL(BOOK.worker);
   BOOK.lib=lib;
  }finally{URL.revokeObjectURL(url)}
 }
 return BOOK.lib;
}
function groupText(content,page,num){
 const view=page.getViewport({scale:1});
 const rows=[];
 for(const item of content.items){
  if(!item.str?.trim())continue;
  const [x,y]=view.convertToViewportPoint(item.transform[4],item.transform[5]);
  const last=rows.at(-1),h=Math.abs(item.height)||10;
  if(last&&Math.abs(last.base-y)<2&&x>=last.x-2&&x-last.right<28){
   last.text+=(x-last.right>h*.17?' ':'')+item.str;
   last.right=x+item.width;
  }else rows.push({text:item.str,x,base:y,right:x+item.width,h});
 }
 return rows.map(r=>({page:num,text:r.text.trim(),x:r.x/view.width,y:(r.base-r.h)/view.height,w:(r.right-r.x)/view.width,h:r.h*1.35/view.height}));
}
const normalized=s=>s.toLowerCase().replace(/\s+/g,'');
function findInBook(){
 const q=reader.q=$('pdfQuery').value||'';
 const key=normalized(q),out=$('pdfHits');
 reader.matches=key?reader.lines.filter(l=>normalized(l.text).includes(key)):[];
 out.hidden=!key;
 $('hitCount').textContent=key?String(reader.matches.length):'';
 out.innerHTML=reader.matches.map((l,i)=>'<button data-idx="'+i+'"><b>'+l.page+'</b> '+esc(l.text)+'</button>').join('');
 if(key&&!reader.matches.length)out.textContent=T.noMatch;
}
function updateBook(){
 if(reader.doc||reader.loadSeq)queueMicrotask(()=>{if(liveReader())previewSource()});
 const doc=reader.doc;
 if(BOOK.personal){
  $('pickPDF').parentElement.hidden=true;
  $('manual').querySelector('.notice').textContent=T.personalPDF;
 }
 $('pdfTools').hidden=!doc;
 $('pdfWindow').hidden=!doc;
 $('pdfRemove').hidden=!doc&&!reader.saved;
 $('pdfKeep').hidden=!doc||reader.saved;
 $('pdfName').textContent=reader.name||'';
 $('pdfQuery').value=reader.q;
 $('pdfScale').value=String(reader.zoom);
 $('pdfSelect').innerHTML=Array.from({length:doc?.numPages||0},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' / '+doc.numPages+'</option>').join('');
 findInBook();showOwnPage(reader.page,reader.focus);
}
async function showOwnPage(p,focus=null){
 const doc=reader.doc;
 reader.page=doc?Math.max(1,Math.min(p,doc.numPages)):p;
 reader.focus=focus;
 $('pageInfo').textContent=T.page+' '+reader.page+' · FA 205 (03/2016)';
 if(!doc||currentTab!=='manual')return;
 const seq=reader.renderSeq=(reader.renderSeq||0)+1;
 const area=$('pdfWindow');
 $('pdfSelect').value=String(reader.page);
 $('pdfPrev').disabled=reader.page===1;$('pdfNext').disabled=reader.page===doc.numPages;
 try{
  const page=await doc.getPage(reader.page);
  if(!liveReader()||reader.renderSeq!==seq||doc!==reader.doc)return;
  const size=page.getViewport({scale:1});
  const view=page.getViewport({scale:Math.min(1900/size.width,2400/size.height)});
  const canvas=document.createElement('canvas');
  canvas.width=view.width;canvas.height=view.height;
  await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
  if(!liveReader()||reader.renderSeq!==seq||doc!==reader.doc)return;
  const paper=$('pdfPaper');
  paper.style.width=reader.zoom+'%';
  paper.replaceChildren(canvas);
  if(focus){
   const marker=document.createElement('span');
   Object.assign(marker.style,{top:100*focus.y+'%',left:100*focus.x+'%',width:100*focus.w+'%',height:100*focus.h+'%'});
   paper.append(marker);
  }
  area.scrollTop=focus?paper.clientHeight*focus.y-area.clientHeight*.3:0;
  area.scrollLeft=focus?paper.clientWidth*focus.x-20:0;
 }catch{if(doc===reader.doc)readerMessage(T.readFailed)}
}
async function loadBook(file,saved=false){
 const token=reader.loadSeq=(reader.loadSeq||0)+1;
 const valid=()=>liveReader()&&token===reader.loadSeq;
 readerMessage(T.indexing);
 let job;
 try{
  if(file.size>25000000||await file.slice(0,5).text()!=='%PDF-')throw Error();
  const lib=await pdfLibrary();
  job=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),useWasm:false,isEvalSupported:false,useSystemFonts:true,maxImageSize:16000000});
  job.onPassword=()=>job.destroy();
  const doc=await job.promise,lines=[];
  if(doc.numPages>100)throw Error();
  for(let n=1;n<=doc.numPages;n++){
   if(!valid())throw Error();
   const page=await doc.getPage(n);
   lines.push(...groupText(await page.getTextContent(),page,n));
  }
  if(!valid())throw Error();
  if(!saved&&reader.saved)await pdfCache('delete');
  if(!valid())throw Error();
  reader.doc?.destroy();
  Object.assign(reader,{file,name:file.name,doc,lines,saved,q:'',focus:null});
  updateBook();
  readerMessage(BOOK.personal?T.personalPDF:lines.length?(saved?T.savedPDF:T.loadedPDF):T.scanPDF);
 }catch{job?.destroy();if(valid())readerMessage(T.bookError)}
}
pdfNode.onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadBook(f)};
$('pdfKeep').onclick=async()=>{
 try{
  await pdfCache('put',reader.file);reader.saved=true;
  $('pdfKeep').hidden=true;readerMessage(T.savedPDF);
 }catch{readerMessage(T.savePDFError)}
};
$('pdfRemove').onclick=async()=>{
 reader.loadSeq=(reader.loadSeq||0)+1;
 let failed=false;
 if(reader.saved)try{await pdfCache('delete')}catch{failed=true}
 reader.doc?.destroy();
 Object.assign(reader,{file:null,name:'',doc:null,lines:[],saved:failed,page:1,q:'',focus:null});
 $('pdfPaper').replaceChildren();updateBook();
 readerMessage(failed?T.forgetError:'');
};
$('pdfPrev').onclick=()=>showOwnPage(reader.page-1);
$('pdfNext').onclick=()=>showOwnPage(reader.page+1);
$('pdfSelect').onchange=()=>showOwnPage(+$('pdfSelect').value);
$('pdfScale').onchange=()=>{reader.zoom=+$('pdfScale').value;showOwnPage(reader.page,reader.focus)};
$('pdfQuery').oninput=findInBook;
$('pdfQuery').onkeydown=e=>{if(e.key==='Enter'&&reader.matches.length)showOwnPage(reader.matches[0].page,reader.matches[0])};
$('pdfHits').onclick=e=>{
 const b=e.target.closest('[data-idx]'),hit=b&&reader.matches[+b.dataset.idx];
 if(hit)showOwnPage(hit.page,hit);
};
updateBook();
if(reader.doc)readerMessage(BOOK.personal?T.personalPDF:reader.saved?T.savedPDF:T.loadedPDF);
else if(BOOK.personal){
 const data=Uint8Array.from(atob(BOOK.personal),c=>c.charCodeAt(0));
 loadBook(new File([data],'FA205.pdf',{type:'application/pdf'}));
}
else if(typeof indexedDB!=='undefined'){
 const initial=reader.loadSeq;
 pdfCache('get').then(file=>{
  if(file&&liveReader()&&initial===reader.loadSeq){
   reader.saved=true;$('pdfRemove').hidden=false;loadBook(file,true);
  }
 }).catch(()=>{});
}

$('pickPDF').onclick=()=>pdfNode.click();
$('pdfLicense').textContent=BOOK.license;
