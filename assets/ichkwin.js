/* Iso checker: the reference drawing (P&ID, spec, stress iso or previous revision) in its own window, so it can sit on a second screen.
   The iso checker page tells this window what to show over a BroadcastChannel; the files are read from this browser's project store. */
import * as PJ from './proj.js?v=20261222a';
import {lib} from './pidtext.js?v=20261222a';
import {View, viewCss} from './view.js?v=20261222a';
viewCss('#w');
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const view = new View($('#wV')), docs = new Map(), ch = new BroadcastChannel('pr-ichk');
view.msg('Waiting for the iso checker…<br>Keep the iso checker page open in your other window.');
let tok = 0;
async function docOf(pid, id) { if (docs.has(id)) return docs.get(id); const r = (await PJ.files(pid)).find(x => x.id === id); if (!r) return null;
  const L = await lib(), d = await L.getDocument({data: new Uint8Array(await r.data.arrayBuffer())}).promise; docs.set(id, d); return d; }
function head(m) { $('#wT').textContent = m.iso ? `Checking ${m.iso}` : 'Reference drawing'; document.title = `${m.label || 'Reference drawing'} · Iso checker | Pipe Ref`;
  $('#wTabs').innerHTML = (m.tabs || []).map(t => `<button type="button" data-tab="${t.k}" class="${t.k === m.tab ? 'on' : ''}" aria-selected="${t.k === m.tab}">${t.l}<i>${t.n}</i></button>`).join('');
  $('#wPg').innerHTML = (m.label ? `<span>${esc(m.label)}</span>` : '') + (m.total > 1 ? `<button type="button" data-rp="-1" aria-label="Previous">‹</button>${m.idx + 1} / ${m.total}<button type="button" data-rp="1" aria-label="Next">›</button>` : ''); }
ch.onmessage = async e => { const m = e.data || {}; const t = ++tok;
  if (m.t === 'bye') { window.close(); return; }
  if (m.t === 'msg') { head(m); view.msg(m.text); return; }
  if (m.t === 'show') { head(m); const d = await docOf(m.pid, m.rec).catch(() => null); if (t !== tok) return; if (!d) { view.msg('This drawing could not be opened here.'); return; } view.show(d, m.n, m.marks || []); } };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) ch.postMessage({t: 'tab', k: b.dataset.tab}); else if (b.dataset.rp) ch.postMessage({t: 'rp', d: +b.dataset.rp}); });
addEventListener('pagehide', () => ch.postMessage({t: 'closed'}));
ch.postMessage({t: 'hello'});
