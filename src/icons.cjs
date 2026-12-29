// Inline paths keep the standalone build independent of icon fonts or a CDN.
const paths={
 'new-file':'M14 2H5v20h14V7l-5-5v5h5 M9 14h6m-3-3v6',
 open:'M3 19V5h7l2 3h8v3 M3 19l3-8h16l-3 8Z',
 save:'M4 3h13l4 4v14H3V3Z M8 3v6h8V3 M7 21v-8h10v8',
 rename:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1Z M14 6l4 4 M13 21h8',
 undo:'M9 5 3 11l6 6 M3 11h11q7 0 7 8',
 redo:'M15 5l6 6-6 6 M21 11H10q-7 0-7 8',
 find:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 comment:'M3 4h18v13H9l-6 4Z M11 8l-2 5m6-5-2 5',
 format:'M3 4h18 M11 9h10 M11 15h10 M3 20h18 M3 9l3 3-3 3',
 complete:'M9 6 3 12l6 6 M15 6l6 6-6 6',
 check:'M4 12l5 5L20 6',
 run:'M6 4v16l13-8Z',pause:'M6 5h4v14H6Z M14 5h4v14h-4Z',
 step:'M4 5v14l11-7Z M19 5v14',
 reset:'M4 4v6h6 M4 10a8.3 8.3 0 1 1 1 7',
 projectSave:'M3 18V4h7l2 3h9v11 M12 11v11m-4-4 4 4 4-4',
 projectLoad:'M3 18V4h7l2 3h9v11 M12 22V11m-4 4 4-4 4 4',
 options:'M3 6h4m4 0h10 M3 12h10m4 0h4 M3 18h4m4 0h10 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0'
};
module.exports=function icons(html,lang,T){
 const keys={save:'S',undo:'Z',redo:'Y',find:'F',comment:'/',complete:T.spaceKey};
 return html.replace(/<button([^>]*? id="([^"]+)"[^>]*)>([^<]*)<\/button>/g,(all,attrs,id,label)=>{
  if(!Object.hasOwn(paths,id))return all;
  const suffix=keys[id]?' · '+(lang==='de'?'Strg':'Ctrl')+'+'+keys[id]:'';
  const keep=['run','step','check'].includes(id);
  const icon='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>';
  return '<button'+attrs+' aria-label="'+label+'" data-tip="'+label+suffix+'">'+icon+(keep?label:'')+'</button>';
 });
};
