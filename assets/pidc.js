/* P&ID revision compare: load Rev A and Rev B (multi-sheet CAD PDFs), pair sheets by drawing number,
   overlay them (red = removed, green = added), cloud each change and list changed lines, valves, instruments,
   equipment and notes. Everything runs in the browser; files are never uploaded. PDF reading by pdf.js (Apache-2.0). */
import * as PRO from './procore.js?v=20261210b';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261210b';
import {lib, readPage, U, LINE1, LINE2, dwgNo} from './pidtext.js?v=20261210b';
import * as PJ from './proj.js?v=20261210b';
const P = document.getElementById('p-pidc');
const V = '20261210b';
if (!document.getElementById('pc-css')) { const st = document.createElement('style'); st.id = 'pc-css'; st.textContent = `
#p-pidc [hidden]{display:none!important}
#p-pidc .pc-note{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--paper,#F7F9FC);font-size:13.5px;line-height:1.5;color:var(--ink-2);margin:12px 0}
#p-pidc .pc-note svg{flex:none;width:18px;height:18px;margin-top:1px;stroke:#147A4A;fill:none;stroke-width:2}
#p-pidc .pc-drops{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#p-pidc .pc-drop{display:grid;place-items:center;gap:4px;text-align:center;padding:20px 14px;border:2px dashed var(--rule-strong);border-radius:16px;background:var(--sheet);cursor:pointer;min-width:0}
#p-pidc .pc-drop:hover,#p-pidc .pc-drop.over{border-color:var(--accent);background:var(--accent-soft,#EEF3FD)}
#p-pidc .pc-drop b{font-size:16px}#p-pidc .pc-drop small{color:var(--muted);font-size:13px;overflow-wrap:anywhere}
#p-pidc .pc-drop .rv{display:inline-block;font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px;margin-bottom:2px}
#p-pidc .pc-drop.a .rv{background:#FDE8E7;color:#B42318}#p-pidc .pc-drop.b .rv{background:#E5F6EC;color:#147A4A}
#p-pidc .pc-drop.has{border-style:solid}
#p-pidc .pc-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 10px}
#p-pidc .pc-b{height:36px;padding:0 13px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
#p-pidc .pc-b:hover{border-color:var(--accent)}#p-pidc .pc-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
#p-pidc .pc-b[aria-pressed=true]{background:var(--accent-soft,#E8EFFD);border-color:var(--accent);color:var(--accent)}
#p-pidc .pc-b:focus-visible,#p-pidc button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-pidc .pc-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#p-pidc .pc-seg{display:inline-flex;border:1px solid var(--rule-strong);border-radius:9px;overflow:hidden}
#p-pidc .pc-seg button{height:34px;border:0;background:var(--sheet);padding:0 12px;font:inherit;font-size:13.5px;font-weight:600;color:var(--ink-2);cursor:pointer}
#p-pidc .pc-seg button+button{border-left:1px solid var(--rule)}#p-pidc .pc-seg button.on{background:var(--accent);color:#fff}
#p-pidc .pc-chk{display:inline-flex;gap:6px;align-items:center;font-size:13.5px}
#p-pidc .pc-msg{font-size:13.5px;color:var(--ink-2);margin:6px 0;min-height:18px}#p-pidc .pc-msg.warn{color:#B42318}
#p-pidc .pc-main{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;align-items:start}
#p-pidc .pc-wrap{position:relative;border:1px solid var(--rule);border-radius:14px;overflow:hidden;background:#E9EDF2}
#p-pidc .pc-wrap:fullscreen{border-radius:0;display:flex;flex-direction:column;background:#E9EDF2}
#p-pidc .pc-view{position:relative;height:min(74vh,800px);overflow:hidden;touch-action:none;cursor:grab}
#p-pidc .pc-wrap:fullscreen .pc-view{height:auto;flex:1}
#p-pidc .pc-view.drag{cursor:grabbing}
#p-pidc .pc-stage{position:absolute;left:0;top:0;transform-origin:0 0;background:#fff;box-shadow:0 1px 4px rgba(15,27,45,.2)}
#p-pidc .pc-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#p-pidc .pc-stage canvas.pc-sharp{inset:auto;image-rendering:auto}#p-pidc .pc-stage canvas.pc-sharp[hidden]{display:none}
#p-pidc .pc-stage svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#p-pidc .pc-stage svg path{fill:none;stroke-width:1.6;vector-effect:non-scaling-stroke;cursor:pointer;pointer-events:stroke}
#p-pidc .pc-stage svg .add{stroke:#16A34A}#p-pidc .pc-stage svg .rem{stroke:#D63031}#p-pidc .pc-stage svg .chg{stroke:#D97706}
#p-pidc .pc-stage svg .fl{stroke-width:4}
#p-pidc .pc-stage svg text{font:700 9px Geist,system-ui,sans-serif;paint-order:stroke;stroke:#fff;stroke-width:3px;pointer-events:none}
#p-pidc .pc-stage svg text.add{fill:#147A4A}#p-pidc .pc-stage svg text.rem{fill:#B42318}#p-pidc .pc-stage svg text.chg{fill:#9A5B06}
#p-pidc .pc-vtool{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:6px;z-index:2}
#p-pidc .pc-vtool button{width:34px;height:34px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:17px;font-weight:700;cursor:pointer;display:grid;place-items:center}
#p-pidc .pc-vtool svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#p-pidc .pc-legend{display:flex;flex-wrap:wrap;gap:6px 14px;padding:8px 12px;border-top:1px solid var(--rule);background:var(--sheet);font-size:12.5px;color:var(--ink-2)}
#p-pidc .pc-legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-2px}
#p-pidc .pc-busy{position:absolute;inset:0;display:grid;place-items:center;background:rgba(233,237,242,.75);font-size:14px;font-weight:600;color:var(--ink-2);z-index:3}
#p-pidc .pc-empty{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--muted);font-size:14px;padding:20px}
#p-pidc .pc-empty b{display:block;color:var(--ink);font-size:16px;margin-bottom:6px}
#p-pidc .pc-side{display:flex;flex-direction:column;gap:12px;min-width:0}
#p-pidc .pc-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:12px 14px;min-width:0}
#p-pidc .pc-card h3{font-size:15px;margin:0 0 8px;display:flex;align-items:center;justify-content:space-between;gap:8px}
#p-pidc .pc-card h3 small{font-weight:500;color:var(--muted);font-size:12.5px}
#p-pidc .pc-sheets{list-style:none;margin:0;padding:0;max-height:220px;overflow:auto}
#p-pidc .pc-sheets li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:7px 8px;border-radius:9px;cursor:pointer;font-size:13.5px}
#p-pidc .pc-sheets li:hover{background:var(--paper,#F7F9FC)}#p-pidc .pc-sheets li.on{background:var(--accent-soft,#E8EFFD)}
#p-pidc .pc-sheets b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#p-pidc .pc-sheets small{grid-column:1/-1;color:var(--muted);font-size:12px}
#p-pidc .pc-n{font-weight:700;font-variant-numeric:tabular-nums;color:var(--ink-2)}#p-pidc .pc-n.hot{color:#B45309}
#p-pidc .pc-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#p-pidc .pc-sum div{border:1px solid var(--rule);border-radius:10px;padding:7px 9px}#p-pidc .pc-sum span{display:block;font-size:11.5px;color:var(--muted)}#p-pidc .pc-sum b{font-size:18px}
#p-pidc .pc-list{max-height:430px;overflow:auto;margin:0 -4px}
#p-pidc .pc-list h4{font-size:12.5px;color:var(--muted);margin:10px 4px 4px;font-weight:700}
#p-pidc .pc-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:start;padding:6px 4px;border-radius:8px;cursor:pointer;font-size:13px}
#p-pidc .pc-row:hover{background:var(--paper,#F7F9FC)}
#p-pidc .pc-row .t{overflow-wrap:anywhere}#p-pidc .pc-row .t small{display:block;color:var(--muted);font-size:12px}
#p-pidc .pc-k{font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;white-space:nowrap}
#p-pidc .pc-k.add{background:#E5F6EC;color:#147A4A}#p-pidc .pc-k.rem{background:#FDE8E7;color:#B42318}#p-pidc .pc-k.chg{background:#FEF3E2;color:#9A5B06}
#p-pidc .pc-x{border:0;background:none;color:var(--muted);cursor:pointer;font-size:12px;padding:2px 5px;border-radius:6px}#p-pidc .pc-x:hover{color:#B42318;background:rgba(194,65,42,.08)}
#p-pidc .pc-lock{position:relative;border:1px dashed var(--rule-strong);border-radius:12px;padding:14px;text-align:center;font-size:13.5px;color:var(--ink-2);margin-top:10px}
#p-pidc .pc-lock p{margin:0 0 10px}
#p-pidc .pc-pair select{height:30px;border:1px solid var(--rule-strong);border-radius:8px;font:inherit;font-size:12.5px;background:var(--sheet);color:var(--ink);max-width:100%}
#p-pidc .pc-how{padding-left:20px;line-height:1.6}
@media (max-width:980px){#p-pidc .pc-main{grid-template-columns:minmax(0,1fr)}#p-pidc .pc-view{height:62vh}}
@media (max-width:560px){#p-pidc .pc-drops{grid-template-columns:1fr}}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ISA1 = 'AFLPTHSDEKQWJZBGIMNORUVXY', ISA2 = 'ACDEGHIKLNORSTUVWXYZQFP';
const EQ2 = new Set(['TK', 'PK', 'HX', 'AC', 'CT', 'BL', 'CP', 'PU', 'ME', 'MX', 'SK', 'EJ', 'FL']);
const VALVE = /^(?:[A-Z]{1,4}V|PSV|PRV|TSV|RV|MOV|ROV|SDV|BDV|ESDV|ESV|BV|CV|VRV|PCV|FCV|LCV|TCV|HCV|PDCV)$/;
const STOP = /^(?:REV|DWG|NO|SH|NOTE|NOTES|PAGE|DN|NPS|SCH|CL|PN|UNIT|AREA|ITEM|SHEET|TYPE|ZONE|PLOT|FIG|SEE|TO|OF|AT|ON|IN|EL|ELEV|HOLD|QTY)$/;
const TAG = /(?:^|[^A-Z0-9])([A-Z]{1,5})\s*-?\s*(\d{2,6}[A-Z]{0,2})(?![A-Z0-9])/g;
const kindOf = L => { if (L.length <= 2 && (L.length === 1 || EQ2.has(L))) return 'eq'; if (L.length < 2 || L.length > 5) return null;
  if (!ISA1.includes(L[0])) return null; for (const c of L.slice(1)) if (!ISA2.includes(c)) return null; return VALVE.test(L) ? 'valve' : 'inst'; };
function classify(runs, W, H) {
  const items = [], used = new Set();
  runs.forEach((r, i) => { const u = U(r.s); const m = LINE1.exec(u) || LINE2.exec(u); if (!m) return;
    const full = m[1].replace(/\s*-\s*/g, '-').replace(/\s+/g, ' '); const isL2 = !LINE1.exec(u);
    const svc = isL2 ? m[2] : m[2], seq = isL2 ? m[3] : m[3];
    items.push({cat: 'line', key: svc + '-' + seq, val: full, b: r.b, cx: r.cx, cy: r.cy}); used.add(i); });
  /* instrument bubbles: letters on top, number below */
  runs.forEach((a, i) => { if (used.has(i)) return; const la = U(a.s); if (!/^[A-Z]{2,5}$/.test(la) || !kindOf(la) || kindOf(la) === 'eq') return;
    let best = -1, bd = 1e9; runs.forEach((o, j) => { if (j === i || used.has(j) || !/^\d{2,6}[A-Z]?$/.test(U(o.s))) return; const dy = o.cy - a.cy, dx = Math.abs(o.cx - a.cx);
      if (dy > 0 && dy < a.h * 2.6 && dx < a.h * 1.6 && dy + dx < bd) { bd = dy + dx; best = j; } });
    if (best < 0) return; const o = runs[best]; used.add(i); used.add(best);
    const b = [Math.min(a.b[0], o.b[0]), Math.min(a.b[1], o.b[1]), Math.max(a.b[2], o.b[2]), Math.max(a.b[3], o.b[3])];
    items.push({cat: kindOf(la), key: la + '-' + U(o.s), val: la + '-' + U(o.s), b, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2}); });
  runs.forEach((r, i) => { if (used.has(i)) return; const u = U(r.s); TAG.lastIndex = 0; let m, hit = false;
    while ((m = TAG.exec(u))) { const k = kindOf(m[1]); if (!k) continue; if (STOP.test(m[1])) continue;
      if (!/-/.test(m[0]) && u.length > m[0].trim().length + 2) continue; /* "UNIT 100" inside a sentence is not a tag */
      if (k === 'eq' && u.replace(m[0], '').trim().length > 6) continue; /* single letters inside sentences are not equipment */
      items.push({cat: k, key: m[1] + '-' + m[2], val: m[1] + '-' + m[2], b: r.b, cx: r.cx, cy: r.cy}); hit = true; }
    if (hit) used.add(i); });
  runs.forEach((r, i) => { if (used.has(i)) return; const u = U(r.s); if (u.length < 2 || !/[A-Z0-9]/.test(u)) return;
    items.push({cat: 'text', key: u, val: r.s.trim(), b: r.b, cx: r.cx, cy: r.cy}); });
  return items;
}
/* ------------------------------------------------------------ state */
const S = {ignKeys: new Set(), A: [], B: [], pairs: [], cur: -1, view: 'ov', clouds: true, fade: true, busy: false, cv: null, z: 1, tx: 0, ty: 0};
const pro = () => PRO.active();
async function addFiles(side, list) {
  const L = await lib();
  for (const f of list) {
    if (!/\.pdf$/i.test(f.name)) { msg(`${f.name} is not a PDF, so it was skipped.`, 'warn'); continue; }
    msg(`Reading ${f.name}…`);
    let doc; try { doc = await L.getDocument({data: new Uint8Array(await f.arrayBuffer())}).promise; } catch (e) { msg(`${f.name} could not be read as a PDF.`, 'warn'); continue; }
    for (let n = 1; n <= doc.numPages; n++) { const pg = await doc.getPage(n), d = await readPage(pg);
      S[side].push({file: f.name, doc, n, W: d.W, H: d.H, runs: d.runs, dwg: dwgNo(d.runs, d.W, d.H), items: classify(d.runs, d.W, d.H)}); }
  }
  paintDrops(); msg(''); if (S.A.length && S.B.length) await pairAll();
}
function pairAll() {
  const A = S.A, B = S.B, usedB = new Set(); S.pairs = [];
  const byDwg = A.every(p => p.dwg) && B.every(p => p.dwg);
  if (byDwg || A.some(p => p.dwg && B.some(q => q.dwg === p.dwg))) {
    A.forEach((p, i) => { const j = B.findIndex((q, k) => !usedB.has(k) && q.dwg && q.dwg === p.dwg); if (j >= 0) usedB.add(j); S.pairs.push({a: i, b: j >= 0 ? j : null}); });
    B.forEach((q, k) => { if (!usedB.has(k)) S.pairs.push({a: null, b: k, dup: !!q.dwg && B.some((o, j) => j !== k && usedB.has(j) && o.dwg === q.dwg)}); });
    A.forEach((q, i) => { const pr = S.pairs.find(x => x.a === i); if (pr && pr.b == null && q.dwg && A.some((o, j) => j !== i && o.dwg === q.dwg && S.pairs.some(x => x.a === j && x.b != null))) pr.dup = true; });
  } else { const n = Math.max(A.length, B.length); for (let i = 0; i < n; i++) S.pairs.push({a: i < A.length ? i : null, b: i < B.length ? i : null}); }
  S.pairs.forEach(p => textDiff(p)); S.cur = S.pairs.findIndex(p => p.a != null && p.b != null); if (S.cur < 0) S.cur = 0;
  renderSide(); return runAll();
}
const name = p => { const a = p.a != null ? S.A[p.a] : null, b = p.b != null ? S.B[p.b] : null; return (b && b.dwg) || (a && a.dwg) || (b ? `${b.file} p.${b.n}` : `${a.file} p.${a.n}`); };

/* ------------------------------------------------------------ alignment and text diff */
function align(a, b) { /* scale by sheet width, then shift by the median offset of strings found once on each sheet */
  const s = Math.abs(a.W - b.W) / b.W > .02 ? b.W / a.W : 1; const cnt = arr => { const m = new Map(); arr.forEach(r => { const k = U(r.s); if (k.length >= 3) m.set(k, m.has(k) ? null : r); }); return m; };
  const ma = cnt(a.runs), mb = cnt(b.runs), dx = [], dy = [];
  for (const [k, r] of ma) { const q = mb.get(k); if (r && q) { dx.push(q.cx - r.cx * s); dy.push(q.cy - r.cy * s); } }
  const med = v => { if (v.length < 3) return 0; v.sort((p, q) => p - q); return v[v.length >> 1]; };
  return {s, dx: med(dx), dy: med(dy), anchors: dx.length};
}
const CAT = {line: 'Lines', valve: 'Valves', inst: 'Instruments', eq: 'Equipment', text: 'Notes and text', gfx: 'Graphic changes'};
function textDiff(p) {
  p.changes = []; p.ign = p.ign || new Set();
  const a = p.a != null ? S.A[p.a] : null, b = p.b != null ? S.B[p.b] : null;
  if (!a || !b) { p.T = a ? {s: 1, dx: 0, dy: 0} : null; p.sheet = a ? 'removed' : 'new'; return; }
  const T = p.T = align(a, b), mapA = it => { const k = [it.b[0] * T.s + T.dx, it.b[1] * T.s + T.dy, it.b[2] * T.s + T.dx, it.b[3] * T.s + T.dy]; return {...it, b: k, cx: (k[0] + k[2]) / 2, cy: (k[1] + k[3]) / 2}; };
  const IA = a.items.map(mapA), IB = b.items, add = c => p.changes.push({id: p.changes.length, ...c});
  for (const cat of ['line', 'valve', 'inst', 'eq']) {
    const ga = new Map(), gb = new Map(); IA.filter(i => i.cat === cat).forEach(i => (ga.get(i.key) || ga.set(i.key, []).get(i.key)).push(i)); IB.filter(i => i.cat === cat).forEach(i => (gb.get(i.key) || gb.set(i.key, []).get(i.key)).push(i));
    for (const [k, la] of ga) { const lb = gb.get(k);
      if (!lb) { add({cat, kind: 'rem', what: la[0].val, a: la[0].val, bv: '', box: la[0].b}); continue; }
      if (cat === 'line') { const va = new Set(la.map(i => i.val.replace(/\s/g, ''))), vb = new Set(lb.map(i => i.val.replace(/\s/g, '')));
        lb.forEach(i => { if (!va.has(i.val.replace(/\s/g, ''))) { const old = la.find(x => !vb.has(x.val.replace(/\s/g, ''))) || la[0]; add({cat, kind: 'chg', what: `${old.val} → ${i.val}`, a: old.val, bv: i.val, box: i.b, note: lineWhy(old.val, i.val)}); } }); }
      else { const moved = la.length === 1 && lb.length === 1 && Math.hypot(la[0].cx - lb[0].cx, la[0].cy - lb[0].cy) > Math.max(25, b.W * .012);
        if (moved) add({cat, kind: 'chg', what: lb[0].val, a: la[0].val, bv: lb[0].val, box: lb[0].b, note: 'Moved on the sheet'});
        else if (lb.length !== la.length) add({cat, kind: lb.length > la.length ? 'add' : 'rem', what: lb[0].val, a: `${la.length}×`, bv: `${lb.length}×`, box: lb[0].b, note: `Shown ${la.length} times in Rev A, ${lb.length} in Rev B`}); } }
    for (const [k, lb] of gb) if (!ga.has(k)) add({cat, kind: 'add', what: lb[0].val, a: '', bv: lb[0].val, box: lb[0].b});
  }
  /* other text: count each string; ignore strings that only moved slightly */
  const ta = IA.filter(i => i.cat === 'text'), tb = IB.filter(i => i.cat === 'text'), left = [...tb];
  for (const i of ta) { const j = left.findIndex(o => o.key === i.key); if (j >= 0) left.splice(j, 1); else add({cat: 'text', kind: 'rem', what: i.val, a: i.val, bv: '', box: i.b}); }
  for (const o of left) add({cat: 'text', kind: 'add', what: o.val, a: '', bv: o.val, box: o.b});
  /* a removed and an added note at the same place read better as one change */
  const T2 = p.changes.filter(c => c.cat === 'text');
  for (const r of T2.filter(c => c.kind === 'rem')) { const o = T2.find(c => c.kind === 'add' && !c.gone && Math.abs(c.box[1] - r.box[1]) < 4 && Math.abs(c.box[0] - r.box[0]) < 6); if (o) { r.kind = 'chg'; r.bv = o.bv; r.what = `${r.a} → ${o.bv}`; o.gone = 1; } }
  p.changes = p.changes.filter(c => !c.gone);
  /* a tagged item also shows as text change nowhere else, but near line numbers help the reader */
  p.changes.forEach(c => { if (!c.near && c.cat !== 'line') c.near = nearLine(IB.concat(IA), c.box); });
  p.changes.forEach((c, i) => c.id = i);
}
function lineWhy(a, b) { const pa = a.split('-'), pb = b.split('-'), w = [];
  if (pa[0] !== pb[0]) w.push('size'); if (pa.slice(-2).join() !== pb.slice(-2).join()) w.push('class or insulation');
  return w.length ? `Changed: ${w.join(', ')}` : 'Line number changed'; }
function nearLine(items, box) { const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2; let best = null, bd = 160;
  items.forEach(i => { if (i.cat !== 'line') return; const d = Math.hypot(i.cx - cx, i.cy - cy); if (d < bd) { bd = d; best = i.val; } }); return best; }

/* ------------------------------------------------------------ rendering and pixel diff */
const MAXPX = 3000;
function pool(src, f, dst) { /* shrink keeping the darkest pixel, so thin lines survive when zoomed out */
  const W = src.width, H = src.height, w = Math.ceil(W / f), h = Math.ceil(H / f), c = dst || document.createElement('canvas'); c.width = w; c.height = h;
  const sd = src.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, W, H).data, x = c.getContext('2d'), out = x.createImageData(w, h), o = out.data;
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { let best = 766, bj = 0;
    for (let dy = 0; dy < f; dy++) { const yy = y * f + dy; if (yy >= H) break; for (let dx = 0; dx < f; dx++) { const xx = X * f + dx; if (xx >= W) break; const j = (yy * W + xx) * 4, v = sd[j] + sd[j + 1] + sd[j + 2]; if (v < best) { best = v; bj = j; } } }
    const k = (y * w + X) * 4; o[k] = sd[bj]; o[k + 1] = sd[bj + 1]; o[k + 2] = sd[bj + 2]; o[k + 3] = 255; }
  x.putImageData(out, 0, 0); return c; }
async function renderPage(pg, scale) { const page = await pg.doc.getPage(pg.n), vp = page.getViewport({scale});
  const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height); const x = c.getContext('2d', {willReadFrequently: true});
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await page.render({canvasContext: x, viewport: vp}).promise; return c; }
async function build(p) { /* returns canvases a (aligned to b), b, o (overlay) and the change clusters */
  const a = p.a != null ? S.A[p.a] : null, b = p.b != null ? S.B[p.b] : null, ref = b || a, R = Math.min(2.4, MAXPX / Math.max(ref.W, ref.H));
  const W = Math.ceil(ref.W * R), H = Math.ceil(ref.H * R);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); return [c, x]; };
  const [ca, xa] = mk(), [cb, xb] = mk();
  if (a) { const T = p.T || {s: 1, dx: 0, dy: 0}; const r = await renderPage(a, R * T.s); xa.drawImage(r, T.dx * R, T.dy * R); }
  if (b) xb.drawImage(await renderPage(b, R), 0, 0);
  const da = xa.getImageData(0, 0, W, H).data, db = xb.getImageData(0, 0, W, H).data, N = W * H;
  const ma = new Uint8Array(N), mb = new Uint8Array(N), la = new Uint8Array(N), lb = new Uint8Array(N);
  for (let i = 0, j = 0; i < N; i++, j += 4) { la[i] = da[j] * .3 + da[j + 1] * .59 + da[j + 2] * .11; lb[i] = db[j] * .3 + db[j + 1] * .59 + db[j + 2] * .11; ma[i] = la[i] < 200 ? 1 : 0; mb[i] = lb[i] < 200 ? 1 : 0; }
  const dil = (m, r) => { const t = new Uint8Array(N), o = new Uint8Array(N);
    for (let y = 0; y < H; y++) { const row = y * W; let run = -1e9; for (let x = 0; x < W; x++) { if (m[row + x]) run = x; if (x - run <= r) t[row + x] = 1; } run = 1e9; for (let x = W - 1; x >= 0; x--) { if (m[row + x]) run = x; if (run - x <= r) t[row + x] = 1; } }
    for (let x = 0; x < W; x++) { let run = -1e9; for (let y = 0; y < H; y++) { if (t[y * W + x]) run = y; if (y - run <= r) o[y * W + x] = 1; } run = 1e9; for (let y = H - 1; y >= 0; y--) { if (t[y * W + x]) run = y; if (run - y <= r) o[y * W + x] = 1; } }
    return o; };
  const r = Math.max(2, Math.round(R)), DA = dil(ma, r), DB = dil(mb, r);
  const kind = new Uint8Array(N); /* 1 common, 2 removed, 3 added */
  for (let i = 0; i < N; i++) kind[i] = mb[i] ? (DA[i] ? 1 : 3) : ma[i] ? (DB[i] ? 1 : 2) : 0;
  /* clusters on a coarse grid */
  const C = Math.max(8, Math.round(5 * R)), gw = Math.ceil(W / C), gh = Math.ceil(H / C), cr = new Uint16Array(gw * gh), cg = new Uint16Array(gw * gh);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = kind[y * W + x]; if (k > 1) { const g = ((y / C) | 0) * gw + ((x / C) | 0); if (k === 2) cr[g]++; else cg[g]++; } }
  const on = new Uint8Array(gw * gh); for (let g = 0; g < on.length; g++) on[g] = cr[g] + cg[g] >= 4 ? 1 : 0;
  const seen = new Int32Array(gw * gh).fill(-1), cl = [], GAP = 2;
  for (let g = 0; g < on.length; g++) { if (!on[g] || seen[g] >= 0) continue; const q = [g]; seen[g] = cl.length; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, nr = 0, ng = 0;
    while (q.length) { const v = q.pop(), vx = v % gw, vy = (v / gw) | 0; x0 = Math.min(x0, vx); y0 = Math.min(y0, vy); x1 = Math.max(x1, vx); y1 = Math.max(y1, vy); nr += cr[v]; ng += cg[v];
      for (let dy = -GAP; dy <= GAP; dy++) for (let dx = -GAP; dx <= GAP; dx++) { const nx = vx + dx, ny = vy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const u = ny * gw + nx; if (on[u] && seen[u] < 0) { seen[u] = cl.length; q.push(u); } } }
    if (nr + ng < 10 * R) continue;
    cl.push({b: [x0 * C / R, y0 * C / R, (x1 + 1) * C / R, (y1 + 1) * C / R], kind: nr > ng * 3 ? 'rem' : ng > nr * 3 ? 'add' : 'chg'}); }
  const [co, xo] = mk(); const img = xo.getImageData(0, 0, W, H), d = img.data;
  p.paint = fade => { /* keep the real grey levels so lines and text stay smooth; tint what is only in one revision */
    const set = (j, r, g, b, k) => { d[j] = 255 - (255 - r) * k; d[j + 1] = 255 - (255 - g) * k; d[j + 2] = 255 - (255 - b) * k; };
    for (let i = 0, j = 0; i < N; i++, j += 4) { const k = kind[i], ka = (255 - la[i]) / 255, kb = (255 - lb[i]) / 255; d[j + 3] = 255;
      if (k === 2 || (!DB[i] && ka > .04 && k !== 3)) set(j, 214, 48, 49, Math.min(1, ka * 1.3));
      else if (k === 3 || (!DA[i] && kb > .04)) set(j, 22, 150, 70, Math.min(1, kb * 1.3));
      else { const g = Math.min(la[i], lb[i]); const v = fade ? 255 - (255 - g) * .32 : g; d[j] = v; d[j + 1] = v; d[j + 2] = Math.min(255, v + (fade ? 6 : 0)); } }
    xo.putImageData(img, 0, 0); };
  p.paint(S.fade);
  const sm = {a: pool(ca, 3), b: pool(cb, 3), o: pool(co, 3)};
  const pp = p.paint; p.paint = fade => { pp(fade); pool(co, 3, sm.o); };
  return {a: ca, b: cb, o: co, sm, R, W: ref.W, H: ref.H, clusters: cl};
}
function attach(p, clusters) { /* link pixel clusters to text changes; the rest are graphic changes (symbols, line work) */
  p.changes = p.changes.filter(c => c.cat !== 'gfx');
  if (p.a == null || p.b == null) { p.done = true; return; }
  const hit = (b, c) => !(b[2] < c[0] - 3 || b[0] > c[2] + 3 || b[3] < c[1] - 3 || b[1] > c[3] + 3);
  const items = (p.b != null ? S.B[p.b].items : []).concat(p.a != null ? S.A[p.a].items : []);
  for (const k of clusters) { const tc = p.changes.filter(c => hit(c.box, k.b));
    const textOnly = tc.length && tc.every(c => { const cb = c.box; return k.b[0] >= cb[0] - 12 && k.b[2] <= cb[2] + 12 && k.b[1] >= cb[1] - 12 && k.b[3] <= cb[3] + 12; });
    if (textOnly) continue;
    p.changes.push({cat: 'gfx', kind: k.kind, what: k.kind === 'add' ? 'Added symbol or line work' : k.kind === 'rem' ? 'Removed symbol or line work' : 'Changed symbol or line work', a: '', bv: '', box: k.b, near: nearLine(items, k.b)}); }
  p.changes.forEach((c, i) => c.id = i); p.done = true;
  p.changes.forEach(c => { if (S.ignKeys.has(igKey(p, c))) p.ign.add(c.id); });
}
/* ignored changes are kept in the active project, so they stay ignored next time */
const igKey = (p, c) => [name(p), c.cat, c.kind, c.what, c.cat === 'gfx' ? Math.round((c.box[0] + c.box[2]) / 20) + ',' + Math.round((c.box[1] + c.box[3]) / 20) : ''].join('|');
async function loadIgn() { S.ignKeys = new Set((await PJ.setting('pidcIgnore').catch(() => null)) || []); }
const saveIgn = () => PJ.setSetting('pidcIgnore', S.ignKeys.size ? [...S.ignKeys].slice(-2000) : undefined).catch(() => {});
async function runAll() { /* compare every sheet once for the counts, keep the canvases of the sheet on screen */
  S.busy = true; const order = [S.cur, ...S.pairs.map((_, i) => i).filter(i => i !== S.cur)];
  for (let n = 0; n < order.length; n++) { const i = order[n], p = S.pairs[i]; if (p.done) continue; msg(`Comparing sheet ${n + 1} of ${S.pairs.length}…`);
    try { const r = await build(p); attach(p, r.clusters); if (i === S.cur) { S.cv = r; show(true); } else { p.paint = null; } } catch (e) { console.error(e); p.err = 1; p.done = true; }
    renderSide(); await new Promise(r => setTimeout(r, 0)); }
  S.busy = false; msg(S.pairs.length ? `${S.pairs.length} sheet${S.pairs.length > 1 ? 's' : ''} compared. Changes are shown in red (removed) and green (added).` : ''); renderSide();
}
async function open(i) { if (i === S.cur && S.cv) return; const old = S.pairs[S.cur]; if (old) old.paint = null; S.cv = null; S.cur = i; const p = S.pairs[i]; renderSide(); busy(true);
  try { const r = await build(p); if (!p.done) attach(p, r.clusters); S.cv = r; show(true); } catch (e) { console.error(e); msg('This sheet could not be drawn.', 'warn'); }
  busy(false); renderSide(); }

/* ------------------------------------------------------------ viewer */
const $ = s => P.querySelector(s);
function show(fit) { const r = S.cv; if (!r) return; const st = $('#pcStage'); $('#pcEmpty').hidden = true;
  st.style.width = r.W + 'px'; st.style.height = r.H + 'px';
  drawClouds(); if (fit) fitView(); else apply(); }
function pick() { const r = S.cv, st = $('#pcStage'); if (!r) return; const set = r.R / S.z > 2.2 && r.sm ? r.sm : r;
  const c = S.view === 'a' ? set.a : S.view === 'b' ? set.b : set.o; const old = st.querySelector('canvas:not(.pc-sharp)'); if (old !== c) old ? st.replaceChild(c, old) : st.prepend(c); }
function cloud(b) { const pad = 4, x0 = b[0] - pad, y0 = b[1] - pad, x1 = b[2] + pad, y1 = b[3] + pad, R = Math.max(4, Math.min(12, Math.min(x1 - x0, y1 - y0) / 4));
  let d = `M${x0} ${y0}`; const edge = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (R * 1.6))); for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; d += ` A${R} ${R} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`; } };
  edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1); edge(x0, y1, x0, y0); return d; }
function visible(p) { return (p.changes || []).filter(c => !p.ign.has(c.id)); }
function drawClouds() { const p = S.pairs[S.cur], svg = $('#pcSvg'), r = S.cv; if (!p || !r) return; svg.setAttribute('viewBox', `0 0 ${r.W} ${r.H}`);
  if (!S.clouds) { svg.innerHTML = ''; return; } const ch = visible(p);
  svg.innerHTML = ch.map((c, n) => `<path class="${c.kind}" data-id="${c.id}" d="${cloud(c.box)}"><title>${esc(CAT[c.cat])}: ${esc(c.what)}</title></path><text class="${c.kind}" x="${c.box[0] - 4}" y="${c.box[1] - 8}">${n + 1}</text>`).join(''); }
function apply() { $('#pcStage').style.transform = `translate(${S.tx}px,${S.ty}px) scale(${S.z})`; pick(); sharpSoon(); }
/* ------------------------------------------------------------ sharp view: when zoomed in past the comparison resolution, redraw just the
   part on screen straight from the PDFs at full screen resolution, so lines and text stay crisp at any zoom */
let SH = {t: 0, tok: 0, key: ''};
const shKey = () => [S.cur, S.view, S.fade, S.pairs[S.cur]?.a, S.pairs[S.cur]?.b, JSON.stringify(S.pairs[S.cur]?.T || null)].join('|');
function sharpEl() { let c = $('#pcStage .pc-sharp'); if (!c) { c = document.createElement('canvas'); c.className = 'pc-sharp'; c.hidden = true; const svg = $('#pcSvg'); svg.parentNode.insertBefore(c, svg); } return c; }
function sharpSoon() { const c = sharpEl(); if (SH.key !== shKey()) { c.hidden = true; SH.key = ''; } clearTimeout(SH.t); SH.t = setTimeout(sharp, 140); }
async function sharp() {
  const r = S.cv, p = S.pairs[S.cur], c = sharpEl(), tok = ++SH.tok; if (!r || !p) { c.hidden = true; return; }
  const dpr = Math.min(3, devicePixelRatio || 1), k0 = S.z * dpr; if (k0 <= r.R * 1.05) { c.hidden = true; return; }
  const v = $('#pcView'), x0 = Math.max(0, -S.tx / S.z), y0 = Math.max(0, -S.ty / S.z), x1 = Math.min(r.W, (v.clientWidth - S.tx) / S.z), y1 = Math.min(r.H, (v.clientHeight - S.ty) / S.z);
  if (x1 <= x0 || y1 <= y0) { c.hidden = true; return; }
  const k = Math.min(k0, Math.sqrt(9e6 / ((x1 - x0) * (y1 - y0)))), w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k);
  const pageCv = async (pg, sc, ox, oy) => { const page = await pg.doc.getPage(pg.n), vp = page.getViewport({scale: sc, offsetX: ox, offsetY: oy}), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); await page.render({canvasContext: x, viewport: vp}).promise; return cv; };
  const a = p.a != null ? S.A[p.a] : null, b = p.b != null ? S.B[p.b] : null, T = p.T || {s: 1, dx: 0, dy: 0};
  const key = shKey(), out = document.createElement('canvas'); out.width = w; out.height = h; const xo = out.getContext('2d');
  try {
    const ca = a && S.view !== 'b' ? await pageCv(a, k * T.s, (T.dx - x0) * k, (T.dy - y0) * k) : null, cb = b && S.view !== 'a' ? await pageCv(b, k, -x0 * k, -y0 * k) : null;
    if (tok !== SH.tok) return;
    if (S.view === 'a' || S.view === 'b' || !ca || !cb) { const one = S.view === 'a' ? ca : S.view === 'b' ? cb : ca || cb; xo.fillStyle = '#fff'; xo.fillRect(0, 0, w, h); if (one) xo.drawImage(one, 0, 0); }
    else { const N = w * h, da = ca.getContext('2d').getImageData(0, 0, w, h).data, db = cb.getContext('2d').getImageData(0, 0, w, h).data, la = new Uint8Array(N), lb = new Uint8Array(N), ma = new Uint8Array(N), mb = new Uint8Array(N);
      for (let i = 0, j = 0; i < N; i++, j += 4) { la[i] = da[j] * .3 + da[j + 1] * .59 + da[j + 2] * .11; lb[i] = db[j] * .3 + db[j + 1] * .59 + db[j + 2] * .11; ma[i] = la[i] < 200 ? 1 : 0; mb[i] = lb[i] < 200 ? 1 : 0; }
      const rad = Math.max(2, Math.round(Math.max(2, Math.round(r.R)) / r.R * k));
      const dil = m => { const t = new Uint8Array(N), o = new Uint8Array(N);
        for (let y = 0; y < h; y++) { const row = y * w; let run = -1e9; for (let x = 0; x < w; x++) { if (m[row + x]) run = x; if (x - run <= rad) t[row + x] = 1; } run = 1e9; for (let x = w - 1; x >= 0; x--) { if (m[row + x]) run = x; if (run - x <= rad) t[row + x] = 1; } }
        for (let x = 0; x < w; x++) { let run = -1e9; for (let y = 0; y < h; y++) { if (t[y * w + x]) run = y; if (y - run <= rad) o[y * w + x] = 1; } run = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) run = y; if (run - y <= rad) o[y * w + x] = 1; } }
        return o; };
      const DA = dil(ma), DB = dil(mb), img = xo.createImageData(w, h), d = img.data, fade = S.fade;
      const set = (j, R_, G, B, f) => { d[j] = 255 - (255 - R_) * f; d[j + 1] = 255 - (255 - G) * f; d[j + 2] = 255 - (255 - B) * f; };
      for (let i = 0, j = 0; i < N; i++, j += 4) { const kd = mb[i] ? (DA[i] ? 1 : 3) : ma[i] ? (DB[i] ? 1 : 2) : 0, ka = (255 - la[i]) / 255, kb = (255 - lb[i]) / 255; d[j + 3] = 255;
        if (kd === 2 || (!DB[i] && ka > .04 && kd !== 3)) set(j, 214, 48, 49, Math.min(1, ka * 1.3));
        else if (kd === 3 || (!DA[i] && kb > .04)) set(j, 22, 150, 70, Math.min(1, kb * 1.3));
        else { const g = Math.min(la[i], lb[i]), vv = fade ? 255 - (255 - g) * .32 : g; d[j] = vv; d[j + 1] = vv; d[j + 2] = Math.min(255, vv + (fade ? 6 : 0)); } }
      xo.putImageData(img, 0, 0); }
    if (tok !== SH.tok || key !== shKey()) return;
    c.width = w; c.height = h; c.getContext('2d').drawImage(out, 0, 0);
    Object.assign(c.style, {left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px'}); c.hidden = false; SH.key = key;
  } catch (e) { if (tok === SH.tok) c.hidden = true; } }
function fitView() { const v = $('#pcView'), r = S.cv; if (!r) return; const z = Math.min(v.clientWidth / r.W, v.clientHeight / r.H) * .96; S.z = z; S.tx = (v.clientWidth - r.W * z) / 2; S.ty = (v.clientHeight - r.H * z) / 2; S.fit = z; apply(); }
function zoomAt(f, mx, my) { const nz = Math.max((S.fit || .1) * .5, Math.min((S.fit || 1) * 40, S.z * f)); f = nz / S.z; S.tx = mx - (mx - S.tx) * f; S.ty = my - (my - S.ty) * f; S.z = nz; apply(); }
function zoomTo(b) { const v = $('#pcView'), w = b[2] - b[0] + 220, h = b[3] - b[1] + 220; S.z = Math.min(v.clientWidth / w, v.clientHeight / h, (S.fit || 1) * 6);
  S.tx = v.clientWidth / 2 - (b[0] + b[2]) / 2 * S.z; S.ty = v.clientHeight / 2 - (b[1] + b[3]) / 2 * S.z; apply(); }
function flash(id) { const el = $(`#pcSvg path[data-id="${id}"]`); if (!el) return; el.classList.add('fl'); setTimeout(() => el.classList.remove('fl'), 1400); }
function busy(on) { $('#pcBusy').hidden = !on; }

/* ------------------------------------------------------------ side panel */
function paintDrops() { for (const s of ['A', 'B']) { const el = $('#pcDrop' + s), f = [...new Set(S[s].map(p => p.file))];
  el.classList.toggle('has', !!f.length); el.querySelector('small').textContent = f.length ? `${f.join(', ')} · ${S[s].length} sheet${S[s].length > 1 ? 's' : ''}` : 'Drop one multi-sheet PDF or one PDF per sheet'; } }
function renderSide() {
  const L = $('#pcSheets'), p = S.pairs[S.cur];
  $('#pcSide').hidden = !S.pairs.length;
  if (!S.pairs.length) return;
  L.innerHTML = S.pairs.map((q, i) => { const n = q.done ? visible(q).length : null; const st = q.dup ? `Same drawing number appears twice in Rev ${q.a == null ? 'B' : 'A'} (${esc((q.a == null ? S.B[q.b] : S.A[q.a]).file)})` : q.sheet === 'new' ? 'New sheet in Rev B' : q.sheet === 'removed' ? 'Only in Rev A' : `Rev A ${esc(S.A[q.a].file)} p.${S.A[q.a].n} · Rev B p.${S.B[q.b].n}`;
    return `<li data-i="${i}" class="${i === S.cur ? 'on' : ''}" tabindex="0"><b>${esc(name(q))}</b><span class="pc-n ${n ? 'hot' : ''}">${n == null ? '…' : n ? n + ' change' + (n > 1 ? 's' : '') : 'No change'}</span><small>${st}</small></li>`; }).join('');
  if (!p) return;
  const pairSel = p.a == null || p.b == null || !S.A[p.a].dwg ? `<div class="pc-pair" style="margin-top:8px"><label style="font-size:12.5px;color:var(--muted)">Compare with Rev A sheet<br><select id="pcPair">${['<option value="">None</option>', ...S.A.map((a, i) => `<option value="${i}" ${p.a === i ? 'selected' : ''}>${esc(a.dwg || a.file + ' p.' + a.n)}</option>`)].join('')}</select></label></div>` : '';
  $('#pcPairBox').innerHTML = pairSel;
  const ch = visible(p), cnt = k => ch.filter(c => c.cat === k).length;
  const sum = `<div class="pc-sum">${['line', 'valve', 'inst', 'eq', 'text', 'gfx'].map(k => `<div><span>${CAT[k]}</span><b>${p.done ? cnt(k) : '…'}</b></div>`).join('')}</div>`;
  let list;
  if (!p.done) list = '<p class="pc-msg">Comparing…</p>';
  else if (!ch.length) list = `<p class="pc-msg">${p.dup ? 'This drawing number is already compared in another sheet. Remove the duplicate file or pick its Rev A sheet below.' : p.sheet === 'new' ? 'This sheet is new in Rev B.' : p.sheet === 'removed' ? 'This sheet is not in Rev B.' : 'No changes found on this sheet.'}</p>`;
  else if (!pro()) list = `<div class="pc-lock"><p><b>${ch.length} change${ch.length > 1 ? 's' : ''} clouded on the sheet.</b><br>Get the list of changed line numbers, valves and instrument tags, click to zoom, and the Excel change report with Pipe Ref Pro.</p><button type="button" class="pc-b pri" id="pcUnlock">See the change list${PRO.tag()}</button></div>`;
  else { const num = new Map(ch.map((c, n) => [c.id, n + 1]));
    list = `<div class="pc-list" id="pcList">${['line', 'valve', 'inst', 'eq', 'text', 'gfx'].map(k => { const r = ch.filter(c => c.cat === k); if (!r.length) return '';
      return `<h4>${CAT[k]}</h4>` + r.map(c => `<div class="pc-row" data-id="${c.id}" tabindex="0"><span class="pc-k ${c.kind}">${num.get(c.id)} · ${c.kind === 'add' ? 'Added' : c.kind === 'rem' ? 'Removed' : 'Changed'}</span><span class="t">${esc(c.what)}${c.note || c.near ? `<small>${esc([c.note, c.near ? 'near ' + c.near : ''].filter(Boolean).join(' · '))}</small>` : ''}</span><button type="button" class="pc-x" data-ign="${c.id}" title="Ignore this change">Ignore</button></div>`).join(''); }).join('')}</div>`; }
  const ignN = p.ign.size;
  $('#pcChanges').innerHTML = `<h3>Changes on this sheet <small>${esc(name(p))}</small></h3>${sum}${list}${ignN ? `<p class="pc-msg">${ignN} ignored · <button type="button" class="pc-x" id="pcUnign">Show again</button></p>` : ''}`;
}
function msg(t, c) { const m = $('#pcMsg'); if (!m) return; m.textContent = t; m.className = 'pc-msg' + (c ? ' ' + c : ''); }

/* ------------------------------------------------------------ outputs (Pro) */
function report() {
  const rows = [], sum = [['Drawing', 'Rev A sheet', 'Rev B sheet', 'Status', ...Object.values(CAT), 'Total']];
  S.pairs.forEach(p => { const ch = visible(p), a = p.a != null ? S.A[p.a] : null, b = p.b != null ? S.B[p.b] : null;
    sum.push([name(p), a ? `${a.file} p.${a.n}` : '', b ? `${b.file} p.${b.n}` : '', p.sheet === 'new' ? 'New sheet' : p.sheet === 'removed' ? 'Sheet removed' : ch.length ? 'Changed' : 'No change', ...Object.keys(CAT).map(k => ch.filter(c => c.cat === k).length), ch.length]);
    ch.forEach((c, n) => rows.push([name(p), n + 1, CAT[c.cat], c.kind === 'add' ? 'Added' : c.kind === 'rem' ? 'Removed' : 'Changed', c.what, c.a || '', c.bv || '', c.note || '', c.near || '', b || a ? `${Math.round((c.box[0] + c.box[2]) / 2 / (b || a).W * 100)}% across, ${Math.round((c.box[1] + c.box[3]) / 2 / (b || a).H * 100)}% down` : ''])); });
  saveFile(xlsx([
    {name: 'Summary', title: 'P&ID revision compare: sheets', rows: sum},
    {name: 'Changes', title: 'Changes by sheet (numbers match the clouds)', rows: [['Drawing', 'Cloud', 'Category', 'Change', 'Item', 'Rev A', 'Rev B', 'Note', 'Near line', 'Location on sheet'], ...rows]},
    {name: 'Notes', head: 0, rows: [['Made with Pipe Ref P&ID revision compare (piperef.net), ' + new Date().toLocaleDateString('en-GB')], ['Rev A: ' + [...new Set(S.A.map(p => p.file))].join(', ')], ['Rev B: ' + [...new Set(S.B.map(p => p.file))].join(', ')], ['Lines, valves, instruments and equipment come from the text on the sheets; graphic changes from the drawing itself.'], ['Untagged valves and symbols are reported as graphic changes near the closest line number. Check each cloud on the drawing.']]}
  ], {title: 'P&ID revision compare'}), 'pid-revision-compare.xlsx');
}
function savePng() { const r = S.cv, p = S.pairs[S.cur]; if (!r) return; const c = document.createElement('canvas'); c.width = r.o.width; c.height = r.o.height; const x = c.getContext('2d');
  x.drawImage(S.view === 'a' ? r.a : S.view === 'b' ? r.b : r.o, 0, 0); x.scale(r.R, r.R); x.lineWidth = 1.4; x.font = 'bold 10px sans-serif';
  visible(p).forEach((ch, n) => { x.strokeStyle = x.fillStyle = ch.kind === 'add' ? '#16A34A' : ch.kind === 'rem' ? '#D63031' : '#D97706'; x.stroke(new Path2D(cloud(ch.box))); x.fillText(String(n + 1), ch.box[0] - 4, ch.box[1] - 8); });
  c.toBlob(b => saveFile(b, `${String(name(p)).replace(/[^\w.-]+/g, '_')}-compare.png`), 'image/png'); }

/* ------------------------------------------------------------ page */
const ICON_FS = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
P.innerHTML = `<div class="phead"><div><h1>P&amp;ID revision compare</h1><p>Load two revisions of your P&amp;IDs and see every change clouded: red was removed, green was added. Sheets are paired by drawing number, and changed line numbers, valves and instrument tags are listed.</p></div></div>
 <div class="pc-note"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b>Your P&amp;IDs are never uploaded.</b> Files are read in this browser tab only.</span></div>
 <div id="pcProj"></div>
 <div class="pc-drops">
  <label class="pc-drop a" id="pcDropA"><span class="rv">Rev A · older</span><b>Drop the old revision</b><small>Drop one multi-sheet PDF or one PDF per sheet</small><input type="file" multiple accept=".pdf,application/pdf" hidden></label>
  <label class="pc-drop b" id="pcDropB"><span class="rv">Rev B · newer</span><b>Drop the new revision</b><small>Drop one multi-sheet PDF or one PDF per sheet</small><input type="file" multiple accept=".pdf,application/pdf" hidden></label>
 </div>
 <div class="pc-bar"><button type="button" class="pc-b" id="pcSample">Try the sample P&amp;IDs</button><button type="button" class="pc-b" id="pcClear">Clear all</button></div>
 <p class="pc-msg" id="pcMsg" role="status"></p>
 <div class="pc-main">
  <div>
   <div class="pc-bar" id="pcTools"><div class="pc-seg" role="group" aria-label="View"><button type="button" data-v="ov" class="on">Overlay</button><button type="button" data-v="a">Rev A</button><button type="button" data-v="b">Rev B</button></div>
    <label class="pc-chk"><input type="checkbox" id="pcClouds" checked> Clouds</label><label class="pc-chk"><input type="checkbox" id="pcFade" checked> Fade unchanged</label>
    <span style="flex:1"></span><button type="button" class="pc-b" id="pcPng">Save image${PRO.tag()}</button><button type="button" class="pc-b pri" id="pcXlsx">Excel report${PRO.tag()}</button></div>
   <div class="pc-wrap" id="pcWrap"><div class="pc-view" id="pcView"><div class="pc-stage" id="pcStage"><svg id="pcSvg" xmlns="http://www.w3.org/2000/svg"></svg></div>
     <div class="pc-empty" id="pcEmpty"><div><b>Drop Rev A and Rev B above</b>CAD PDFs from SmartPlant P&amp;ID, AutoCAD Plant 3D, AVEVA Diagrams and similar.<br>Or try the sample P&amp;IDs.</div></div>
     <div class="pc-busy" id="pcBusy" hidden>Drawing the sheet…</div></div>
    <div class="pc-vtool"><button type="button" id="pcZin" aria-label="Zoom in">+</button><button type="button" id="pcZout" aria-label="Zoom out">−</button><button type="button" id="pcFit" aria-label="Fit sheet" style="font-size:12px">Fit</button><button type="button" id="pcFs" aria-label="Full screen">${ICON_FS}</button></div>
    <div class="pc-legend"><span><i style="background:#D63031"></i>Only in Rev A (removed)</span><span><i style="background:#16A34A"></i>Only in Rev B (added)</span><span><i style="background:#BEC1C8"></i>Unchanged</span><span>Scroll or pinch to zoom, drag to pan</span></div></div>
  </div>
  <div class="pc-side" id="pcSide" hidden>
   <div class="pc-card"><h3>Sheets <small>matched by drawing no.</small></h3><ul class="pc-sheets" id="pcSheets"></ul><div id="pcPairBox"></div></div>
   <div class="pc-card" id="pcChanges"></div>
  </div>
 </div>
 <h2 style="margin-top:28px;font-size:18px">How it works</h2>
 <ul class="note pc-how"><li><b>Sheets are paired by drawing number</b> read from the title block, so a reordered or renumbered set still matches. If a number can't be read, pick the Rev A sheet by hand.</li>
 <li><b>Sheets are lined up</b> using text that appears on both revisions, so a shifted border or a different paper size doesn't show as a change.</li>
 <li><b>The change list</b> (Pro) reads line numbers like 6"-P-1001-A1A1, instrument and valve tags like FIC-101 or XV-105, equipment like P-101A and notes. A new class or size on the same line number shows as one change.</li>
 <li><b>Untagged valves, reducers and line work</b> show as graphic changes, with the closest line number.</li>
 <li>Scanned P&amp;IDs have no text: the overlay still works, but the change list needs CAD PDFs. Use <a href="iso-compare.html">Iso compare</a> for isometrics.</li></ul>`;

const bar = PJ.mountBar($('#pcProj'), {kind: 'pid', pair: true, onLoad: async (A, B) => { reset('A'); reset('B'); await addFiles('A', A); await addFiles('B', B); }});
loadIgn(); document.addEventListener('proj-change', loadIgn);
for (const s of ['A', 'B']) { const el = $('#pcDrop' + s), inp = el.querySelector('input');
  inp.onchange = () => { const fl = [...inp.files]; inp.value = ''; bar.keep(fl, {revDefault: s}); reset(s); addFiles(s, fl); };
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); }); el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); const fl = [...e.dataTransfer.files]; bar.keep(fl, {revDefault: s}); reset(s); addFiles(s, fl); }); }
function reset(s) { S[s] = []; S.pairs = []; S.cv = null; S.cur = -1; const st = $('#pcStage'), c = st.querySelector('canvas:not(.pc-sharp)'); c && c.remove(); const sc = st.querySelector('.pc-sharp'); if (sc) sc.hidden = true; SH.tok++; $('#pcSvg').innerHTML = ''; $('#pcEmpty').hidden = false; renderSide(); paintDrops(); }
P.addEventListener('click', e => { const b = e.target.closest('button,li[data-i],.pc-row,svg path[data-id]'); if (!b) return;
  if (b.matches('li[data-i]')) open(+b.dataset.i);
  else if (b.dataset.ign) { e.stopPropagation(); const p = S.pairs[S.cur]; p.ign.add(+b.dataset.ign); S.ignKeys.add(igKey(p, p.changes[+b.dataset.ign])); saveIgn(); drawClouds(); renderSide(); }
  else if (b.matches('.pc-row')) { const c = S.pairs[S.cur].changes[+b.dataset.id]; zoomTo(c.box); flash(c.id); }
  else if (b.matches('svg path[data-id]')) { if (!pro()) { PRO.gate('The P&ID change list'); return; } const row = $(`.pc-row[data-id="${b.dataset.id}"]`); if (row) { row.scrollIntoView({block: 'nearest'}); row.focus(); } }
  else if (b.dataset.v) { S.view = b.dataset.v; P.querySelectorAll('.pc-seg button').forEach(x => x.classList.toggle('on', x === b)); show(false); }
  else if (b.id === 'pcZin' || b.id === 'pcZout') { const v = $('#pcView'); zoomAt(b.id === 'pcZin' ? 1.4 : 1 / 1.4, v.clientWidth / 2, v.clientHeight / 2); }
  else if (b.id === 'pcFit') fitView();
  else if (b.id === 'pcFs') { const w = $('#pcWrap'); document.fullscreenElement ? document.exitFullscreen() : (w.requestFullscreen ? w.requestFullscreen().catch(() => {}) : 0); }
  else if (b.id === 'pcUnlock') PRO.gate('The P&ID change list');
  else if (b.id === 'pcUnign') { const p = S.pairs[S.cur]; p.changes.forEach(c => S.ignKeys.delete(igKey(p, c))); saveIgn(); p.ign.clear(); drawClouds(); renderSide(); }
  else if (b.id === 'pcXlsx') { if (!S.pairs.length) { msg('Load Rev A and Rev B first.', 'warn'); return; } if (PRO.gate('The Excel change report')) report(); }
  else if (b.id === 'pcPng') { if (!S.cv) { msg('Load Rev A and Rev B first.', 'warn'); return; } if (PRO.gate('Saving the marked-up sheet')) savePng(); }
  else if (b.id === 'pcClear') { reset('A'); reset('B'); msg(''); }
  else if (b.id === 'pcSample') (async () => { reset('A'); reset('B'); const get = async n => new File([await (await fetch('assets/samples/' + n + '?v=' + V)).blob()], n);
    const [fa, fb] = await Promise.all([get('sample-pid-rev-A.pdf'), get('sample-pid-rev-B.pdf')]); await addFiles('A', [fa]); await addFiles('B', [fb]); })();
});
P.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('li[data-i],.pc-row')) { e.preventDefault(); e.target.click(); } });
P.addEventListener('change', e => { const t = e.target;
  if (t.id === 'pcClouds') { S.clouds = t.checked; drawClouds(); }
  else if (t.id === 'pcFade') { S.fade = t.checked; const p = S.pairs[S.cur]; if (p && p.paint) p.paint(S.fade);
    if (S.view !== 'ov') { S.view = 'ov'; P.querySelectorAll('.pc-seg button').forEach(x => x.classList.toggle('on', x.dataset.v === 'ov')); } show(false); }
  else if (t.id === 'pcPair') { const p = S.pairs[S.cur], v = t.value === '' ? null : +t.value; S.pairs.forEach(q => { if (q !== p && q.a === v && v != null) q.a = null; }); p.a = v; p.sheet = null; p.done = false; p.ign = new Set(); textDiff(p); S.cv = null; const i = S.cur; S.cur = -1; open(i); }
});
document.addEventListener('fullscreenchange', () => setTimeout(fitView, 60));
{ const v = $('#pcView'), pts = new Map(); let last = null, pinch = null;
  v.addEventListener('wheel', e => { if (!S.cv) return; e.preventDefault(); const r = v.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  v.addEventListener('pointerdown', e => { if (!S.cv || e.target.closest('path')) return; v.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); last = {x: e.clientX, y: e.clientY}; v.classList.add('drag');
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y)}; } });
  v.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = v.getBoundingClientRect(); zoomAt(d / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch.d = d; return; }
    S.tx += e.clientX - last.x; S.ty += e.clientY - last.y; last = {x: e.clientX, y: e.clientY}; apply(); });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) v.classList.remove('drag'); else last = [...pts.values()][0]; };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); }
document.addEventListener('pro-change', renderSide);
window.renderPIDC = () => { if (S.cv) setTimeout(fitView, 30); };
