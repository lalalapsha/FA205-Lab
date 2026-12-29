let lastSvg = '';
let currentTab = 'hardware';
let diagnosticLine=0;

function status(message, bad = false) {
  diagnosticLine=0;
  $('jump').hidden=true;
  $('status').textContent = message;
  $('status').className = bad ? 'status error' : 'status ok';
}

function lines() {
  const count = $('code').value.split('\n').length;
  const line = machine?.line;
  const points=new Set(current()?.points||[]),key=[...points].join();
  if (lines.key!==key || lines.count !== count || lines.active !== line || lines.error!==diagnosticLine) {
    $('lines').innerHTML = Array.from({length: count}, (_, i) =>
      '<div data-line="'+(i+1)+'" data-point="'+Number(points.has(i+1))+'"' + (diagnosticLine===i+1?' class="badline"':line === i + 1 ? ' class="active"' : '') + '>' + (i + 1) + '</div>'
    ).join('');
    lines.key=key;lines.count = count;
    lines.active = line;
    lines.error = diagnosticLine;
  }
  $('lines').scrollTop = $('code').scrollTop;
}

function edited() {
  $('gradeResult').textContent='';

  reset();
  lastSvg = '';
  $('diagram').textContent = T.quelltext_geandert_bitte_erstellen_wahlen;
  recordEdit();
}
