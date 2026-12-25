// Runs the bracket simulation off the page's main thread.
import { makeEngine } from './engine.js';

let EO = null, EB = null;
onmessage = (e) => {
  const d = e.data;
  if (d.type === 'init') { EO = makeEngine(d.M); EB = d.MB ? makeEngine(d.MB) : null; return; }
  const E = d.view === 'book' && EB ? EB : EO;
  if (d.type === 'run' && E) {
    const ev = E.evaluate(d.gs, d.clock);
    postMessage({ id: d.id, ...E.simulate(ev, d.n, 2027, d.players || null) });
  }
};
