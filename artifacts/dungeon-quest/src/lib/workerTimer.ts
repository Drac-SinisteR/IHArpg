/**
 * Worker-based timer shim.
 *
 * Browser tabs throttle setTimeout/setInterval to ~1 s when the tab is
 * hidden or minimised. Web Workers run in a separate OS thread and are NOT
 * subject to that throttling policy. Crucially, `postMessage` from a Worker
 * to the main thread is NOT a timer event, so it bypasses the throttle too.
 *
 * Usage: replace setTimeout → wSetTimeout, clearTimeout → wClearTimer,
 *        replace setInterval → wSetInterval, clearInterval → wClearTimer.
 *
 * The module is a singleton: one Worker is created lazily and reused for
 * the lifetime of the page.
 */

const WORKER_SRC = /* js */`
var _t = {};
self.onmessage = function(e) {
  var d = e.data;
  if (d.cmd === 'set') {
    _t[d.id] = d.rep
      ? setInterval(function() { postMessage(d.id); }, d.ms)
      : setTimeout(function()  { delete _t[d.id]; postMessage(d.id); }, d.ms);
  } else if (d.cmd === 'clr') {
    clearTimeout(_t[d.id]);
    clearInterval(_t[d.id]);
    delete _t[d.id];
  }
};
`;

type Cb = () => void;

let _worker: Worker | null = null;
let _seq = 0;
const _cbs = new Map<number, { fn: Cb; rep: boolean }>();

function getWorker(): Worker {
  if (_worker) return _worker;
  const blob = new Blob([WORKER_SRC], { type: 'application/javascript' });
  _worker = new Worker(URL.createObjectURL(blob));
  _worker.onmessage = (e: MessageEvent<number>) => {
    const entry = _cbs.get(e.data);
    if (!entry) return;
    if (!entry.rep) _cbs.delete(e.data);
    entry.fn();
  };
  return _worker;
}

export function wSetTimeout(fn: Cb, ms: number): number {
  const id = ++_seq;
  _cbs.set(id, { fn, rep: false });
  getWorker().postMessage({ cmd: 'set', id, ms, rep: false });
  return id;
}

export function wSetInterval(fn: Cb, ms: number): number {
  const id = ++_seq;
  _cbs.set(id, { fn, rep: true });
  getWorker().postMessage({ cmd: 'set', id, ms, rep: true });
  return id;
}

export function wClearTimer(id: number | null | undefined): void {
  if (!id) return;
  _cbs.delete(id);
  if (_worker) _worker.postMessage({ cmd: 'clr', id });
}
