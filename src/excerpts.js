// Extract a preview from the locally opened page only when the panel is expanded.
let excerptVersion=0;
function referenceLine(a,p){
 if(!a||a.id>=60)return null;
 const anchors=['uint8_t','byte_write',a.id<12?'bit_read':'byte_read','if(value1','for(i=','value1<<','delay_ms','byte_write','adc_in1','pwm_duty_cycle','lcd_setcursor',a.id<58?'addieren':'meinText'];
 const marker=normalized(anchors[a.topic.index]);
 return reader.lines.find(l=>l.page===p&&normalized(l.text).includes(marker));
}
async function previewSource(){
 const n=++excerptVersion,box=$('localExcerpt'),a=lessonNow();
 box.hidden=true;
 if(!reader.doc||!$('sources').open||!a)return;
 const p=referencePage(a);
 if(p>reader.doc.numPages)return;
 const line=referenceLine(a,p);
 if(!line)return;
 try{
  const page=await reader.doc.getPage(p);
  const base=page.getViewport({scale:1});
  const viewport=page.getViewport({scale:Math.min(1400/base.width,2200/base.height)});
  const canvas=document.createElement('canvas');
  canvas.width=viewport.width;canvas.height=viewport.height*.155;
  const top=Math.max(0,Math.min(viewport.height-canvas.height,(line.y-.045)*viewport.height));
  await page.render({canvasContext:canvas.getContext('2d'),viewport,transform:[1,0,0,1,0,-top]}).promise;
  if(n!==excerptVersion||!liveReader())return;
  canvas.setAttribute('aria-label',line.text);
  box.replaceChildren(canvas);box.hidden=false;
 }catch{ /* The page link is still available. */ }
}
$('sources').ontoggle=previewSource;
