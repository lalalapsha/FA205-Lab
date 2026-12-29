function formatText(message,...values) {
 return message.replace(/\{(\d+)\}/g,(_,index)=>String(values[index]));
}
