let machine = null;
let inputs = [0, 0];
let running = false;
let timer = null;
let nextDue = 0;
let remainingDelay = 0;

function pause() {
  if (running) remainingDelay = Math.max(0, nextDue - performance.now());
  running = false;runTarget=0;
  clearTimeout(timer);
  $('run').disabled = false;
  $('pause').disabled = true;
}

function reset() {
  pause();
  machine = null;
  nextDue = remainingDelay = 0;
  render();
  status(T.ausfuhrung_zuruckgesetzt_die_eingange_bleiben_unverandert);
}

function boot() {
  if (!machine) {
    machine = new FA205.Machine(FA205.compile($('code').value,workspace.prefs));
    machine.inputs = [...inputs];
    machine.adc = [+$('adc0').value, +$('adc1').value];
  }
  return machine;
}

function handleError(error) {
  pause();
  status(error.message, true);
  if(error.line){
    diagnosticLine=error.line;
    $('jump').hidden=false;
    $('jump').textContent=T.lineLabel+error.line+' ↗';
  }
  render();
}

function step() {
  pause();
  remainingDelay = 0;
  try {
    boot().step();followLine();
    render();
    status(machine.done ? T.programm_beendet_wahlen_sie_zum_neustart
                        : formatText(T.ausgefuhrte_zeile_0, machine.line));
  } catch (error) {
    handleError(error);
  }
}

function run() {
  if (running) return;
  try {
    if (boot().done) return status(T.programm_bereits_beendet_bitte_zurucksetzen_wahlen);
    running = true;
    $('run').disabled = true;
    $('pause').disabled = false;
    nextDue = performance.now() + remainingDelay;
    remainingDelay = 0;
    status(T.programm_lauft_die_eingange_lassen_sich);
    pump();
  } catch (error) {
    handleError(error);
  }
}

// Yield to the browser between batches, even for an empty while(1).
function pump() {
  if (!running) return;
  try {
    const start = performance.now();
    if (start >= nextDue) {
      const slow = $('speed').value === 'slow';
      const limit = slow ? 1 : 150;
      for (let i = 0; i < limit && !machine.done; i++) {
        const before = machine.time;
        machine.step();
        const delay = machine.time - before;
        if (delay > 0) {
          nextDue = performance.now() + delay;
          if(debugStop())return;
          break;
        }
        if(debugStop())return;
        if (performance.now() - start > 10) break;
      }
      if (slow && nextDue <= start) nextDue = start + 120;
      render();
    }
    if (machine.done) {
      pause();
      status(T.programm_beendet);
    } else {
      timer = setTimeout(pump, 16);
    }
  } catch (error) {
    handleError(error);
  }
}
