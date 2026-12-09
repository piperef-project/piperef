/* Iso checker (Pipe Ref Pro): check one isometric against the P&IDs, the piping spec (PMS), the stress isometrics and its
   previous revision, all from the active project, on one screen. Automatic first-pass checks, a checklist and an Excel report.
   Files are read in this browser only (pdf.js, Apache-2.0); nothing is uploaded. */
import * as PRO from './procore.js?v=20261210b';
import * as PJ from './proj.js?v=20261210b';
import {parsePDF, parsePCF, combine} from './imcore.js?v=20261210b';
import {lib, readPage, U, LINE1, LINE2} from './pidtext.js?v=20261210b';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261210b';
import {Markup, snapper, exportPdf, COLORS} from './mk.js?v=20261210b';
let PL = null; const pdfLib = () => PL || (PL = new Promise((res, rej) => { if (window.PDFLib) return res(window.PDFLib); const sc = document.createElement('script'); sc.src = new URL('./pdflib/pdf-lib.min.js', import.meta.url).href; sc.onload = () => res(window.PDFLib); sc.onerror = () => { PL = null; rej(new Error('The PDF writer could not load. Check your connection.')); }; document.head.appendChild(sc); }));
const P = document.getElementById('p-ichk');
const $ = s => P.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const N = s => U(String(s || '')).replace(/GRADE/g, 'GR').replace(/[\s.\-_,\/()]/g, '');

if (!document.getElementById('ik-css')) { const st = document.createElement('style'); st.id = 'ik-css'; st.textContent = `
#p-ichk .ik-note{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;color:var(--ink-2);background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 14px;margin:14px 0}
#p-ichk .ik-note svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;margin-top:1px}
#p-ichk .ik-b{font:inherit;font-size:13.5px;font-weight:600;border-radius:9px;padding:0 13px;min-height:38px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-ichk .ik-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}#p-ichk .ik-b:disabled{opacity:.45;cursor:not-allowed}
#p-ichk .ik-b:focus-visible,#p-ichk button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-ichk .ik-empty{border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:22px;display:grid;gap:12px;max-width:760px}
#p-ichk .ik-empty h2{margin:0;font-size:18px}#p-ichk .ik-empty p{margin:0;color:var(--ink-2);line-height:1.55}#p-ichk .ik-empty ul{margin:0;padding-left:20px;color:var(--ink-2);line-height:1.6}
#p-ichk .ik-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#p-ichk .ik-app{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;margin:16px 0 28px}
#p-ichk .ik-side{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);display:flex;flex-direction:column;min-height:0;max-height:calc(100vh - 140px);position:sticky;top:76px}
#p-ichk .ik-side h3{margin:0;padding:12px 14px 8px;font-size:14px}#p-ichk .ik-side .ik-f{padding:0 12px 10px}
#p-ichk .ik-side input{width:100%;font:inherit;font-size:13.5px;padding:7px 10px;border:1px solid var(--rule);border-radius:9px;background:var(--paper);color:var(--ink)}
#p-ichk .ik-list{list-style:none;margin:0;padding:0 6px 8px;overflow:auto}
#p-ichk .ik-list li{padding:8px 10px;border-radius:9px;cursor:pointer;display:grid;gap:2px;font-size:13px}
#p-ichk .ik-list li:hover{background:var(--paper)}#p-ichk .ik-list li.on{background:var(--accent-soft,#EEF3FD);box-shadow:inset 3px 0 0 var(--accent)}
#p-ichk .ik-list b{font-size:13.5px;overflow-wrap:anywhere}#p-ichk .ik-list small{color:var(--muted)}
#p-ichk .ik-st{font-size:11.5px;font-weight:700;border-radius:999px;padding:1px 8px;justify-self:start}
#p-ichk .ik-st.ok{background:#DCFCE7;color:#166534}#p-ichk .ik-st.bad{background:#FEE2E2;color:#991B1B}#p-ichk .ik-st.part{background:#FEF3C7;color:#92400E}
:root[data-theme=dark] #p-ichk .ik-st.ok{background:#12301f;color:#86efac}:root[data-theme=dark] #p-ichk .ik-st.bad{background:#3b1515;color:#fca5a5}:root[data-theme=dark] #p-ichk .ik-st.part{background:#3a2d0b;color:#fcd34d}
#p-ichk .ik-main{display:grid;gap:14px;min-width:0}
#p-ichk .ik-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#p-ichk .ik-head h2{margin:0;font-size:18px;margin-right:auto;overflow-wrap:anywhere}
#p-ichk .ik-head small{display:block;font-size:13px;color:var(--muted);font-weight:500;margin-top:2px}
#p-ichk .ik-split{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#p-ichk .ik-pane{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);display:flex;flex-direction:column;min-width:0;overflow:hidden}
#p-ichk .ik-ph{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--rule);flex-wrap:wrap;font-size:13px}
#p-ichk .ik-ph b{margin-right:auto;font-size:13.5px}
#p-ichk .ik-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-right:auto}
#p-ichk .ik-tabs button{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--rule);background:var(--paper);color:var(--ink-2);border-radius:999px;padding:4px 10px;cursor:pointer}
#p-ichk .ik-tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}#p-ichk .ik-tabs button i{font-style:normal;opacity:.75;margin-left:3px}
#p-ichk .ik-pg{display:flex;gap:4px;align-items:center;color:var(--muted)}#p-ichk .ik-pg button{width:28px;height:28px;border-radius:8px;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);cursor:pointer}
#p-ichk .ik-v{position:relative;height:min(64vh,720px);background:#E9ECEF;overflow:hidden;touch-action:none;cursor:grab}:root[data-theme=dark] #p-ichk .ik-v{background:#1b2230}
#p-ichk .ik-v.drag{cursor:grabbing}#p-ichk .ik-v canvas{position:absolute;left:0;top:0;transform-origin:0 0}
#p-ichk .ik-vt{position:absolute;right:8px;top:8px;display:grid;gap:6px;z-index:2}
#p-ichk .ik-vt button{width:34px;height:34px;border-radius:9px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet);color:var(--ink);font:700 16px/1 system-ui;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.08)}
#p-ichk .ik-vm{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;color:var(--muted);font-size:14px;line-height:1.5;pointer-events:none}
#p-ichk .ik-ov{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}#p-ichk .ik-ov g g{pointer-events:none}
#p-ichk .ik-v[data-tool=select] .ik-ov g g,#p-ichk .ik-v[data-tool=select] .ik-ov [data-h]{pointer-events:auto;cursor:move}
#p-ichk .ik-v[data-tool=pen],#p-ichk .ik-v[data-tool=line],#p-ichk .ik-v[data-tool=arrow],#p-ichk .ik-v[data-tool=rect],#p-ichk .ik-v[data-tool=ell],#p-ichk .ik-v[data-tool=cloud],#p-ichk .ik-v.snap{cursor:crosshair}#p-ichk .ik-v[data-tool=text]{cursor:text}#p-ichk .ik-v[data-tool=select]{cursor:default}
#p-ichk .ik-ta{position:absolute;z-index:3;min-width:160px;min-height:2.4em;padding:2px 4px;border:1.5px dashed #1849A9;background:rgba(255,255,255,.92);font-family:Helvetica,Arial,sans-serif;line-height:1.2;resize:both;outline:none;border-radius:4px}
#p-ichk .ik-snapbox{position:absolute;border:2px dashed #1849A9;background:rgba(24,73,169,.1);pointer-events:none;z-index:3}
#p-ichk .ik-tb{display:flex;gap:4px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid var(--rule);background:var(--paper)}
#p-ichk .ik-tb button{width:32px;height:32px;border-radius:8px;border:1px solid transparent;background:none;color:var(--ink);cursor:pointer;display:grid;place-items:center;padding:0}
#p-ichk .ik-tb button:hover{border-color:var(--rule-strong,#CBD5E1);background:var(--sheet)}#p-ichk .ik-tb button.on{background:var(--accent);color:#fff;border-color:var(--accent)}#p-ichk .ik-tb button:disabled{opacity:.35;cursor:default}
#p-ichk .ik-tb svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#p-ichk .ik-tb .sep{width:1px;height:22px;background:var(--rule-strong,#CBD5E1);margin:0 3px}
#p-ichk .ik-tb .sw{width:20px;height:20px;border-radius:50%;border:2px solid var(--sheet);box-shadow:0 0 0 1px var(--rule-strong,#CBD5E1);padding:0}#p-ichk .ik-tb .sw.on{box-shadow:0 0 0 2px var(--accent)}
#p-ichk .ik-tb select{font:inherit;font-size:12.5px;height:30px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet);color:var(--ink);padding:0 6px}
#p-ichk .ik-tb .dl{width:auto;padding:0 10px;font-size:12.5px;font-weight:600;gap:6px;display:inline-flex;margin-left:auto;background:var(--accent);color:#fff;border-color:var(--accent)}#p-ichk .ik-tb .dl:hover{background:var(--accent);opacity:.9}
#p-ichk .ik-snapb{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);border-radius:999px;padding:4px 10px;cursor:pointer;display:inline-flex;gap:5px;align-items:center}
#p-ichk .ik-snapb.on{background:#1849A9;color:#fff;border-color:#1849A9}#p-ichk .ik-snapb svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}
#p-ichk .ik-cols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px}
#p-ichk .ik-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;display:grid;gap:10px;align-content:start}
#p-ichk .ik-card h3{margin:0;font-size:15px;display:flex;align-items:center;gap:8px}#p-ichk .ik-card h3 small{font-weight:500;color:var(--muted);font-size:12.5px;margin-left:auto}
#p-ichk .ik-ck{display:grid;grid-template-columns:22px 1fr;gap:4px 8px;padding:9px 10px;border:1px solid var(--rule);border-radius:10px;font-size:13.5px;line-height:1.45}
#p-ichk .ik-ck.go{cursor:pointer}#p-ichk .ik-ck.go:hover{border-color:var(--accent)}
#p-ichk .ik-ck .ic{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:800 12px/1 system-ui;color:#fff;margin-top:1px}
#p-ichk .ik-ck.pass .ic{background:#16A34A}#p-ichk .ik-ck.fail .ic{background:#DC2626}#p-ichk .ik-ck.warn .ic{background:#D97706}#p-ichk .ik-ck.info .ic{background:#2563EB}#p-ichk .ik-ck.skip .ic{background:#94A3B8}
#p-ichk .ik-ck .d{grid-column:2;color:var(--ink-2);font-size:13px}#p-ichk .ik-ck .d ul{margin:4px 0 0;padding-left:18px}#p-ichk .ik-ck .d li{margin:1px 0}
#p-ichk .ik-ck .d code{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--paper);border-radius:4px;padding:0 3px}
#p-ichk .ik-man{display:grid;gap:6px}
#p-ichk .ik-mi{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px solid var(--rule);font-size:13.5px}
#p-ichk .ik-mi:first-child{border-top:0}
#p-ichk .ik-seg{display:inline-flex;border:1px solid var(--rule);border-radius:8px;overflow:hidden}
#p-ichk .ik-seg button{font:inherit;font-size:12px;font-weight:650;border:0;border-left:1px solid var(--rule);background:var(--sheet);color:var(--muted);padding:5px 9px;cursor:pointer}
#p-ichk .ik-seg button:first-child{border-left:0}
#p-ichk .ik-seg button.on[data-v=ok]{background:#16A34A;color:#fff}#p-ichk .ik-seg button.on[data-v=issue]{background:#DC2626;color:#fff}#p-ichk .ik-seg button.on[data-v=na]{background:#64748B;color:#fff}
#p-ichk .ik-mi input{grid-column:1/-1;font:inherit;font-size:13px;padding:6px 9px;border:1px solid var(--rule);border-radius:8px;background:var(--paper);color:var(--ink)}
#p-ichk .ik-mi input[hidden]{display:none}
#p-ichk .ik-card>label{display:grid;gap:6px}
#p-ichk textarea{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid var(--rule);border-radius:10px;background:var(--paper);color:var(--ink);min-height:70px;resize:vertical}
#p-ichk .ik-busy{color:var(--muted);font-size:13.5px;margin:0}#p-ichk .ik-busy:empty{display:none}
#p-ichk .ik-bom{max-height:280px;overflow:auto;border:1px solid var(--rule);border-radius:10px}
#p-ichk .ik-bom table{width:100%;border-collapse:collapse;font-size:12.5px}#p-ichk .ik-bom th,#p-ichk .ik-bom td{padding:5px 8px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}
#p-ichk .ik-bom th{position:sticky;top:0;background:var(--paper);font-weight:650}#p-ichk .ik-bom tr.bad td{background:rgba(220,38,38,.07)}
@media(max-width:1100px){#p-ichk .ik-split,#p-ichk .ik-cols {grid-template-columns:1fr}}
@media(max-width:860px){#p-ichk .ik-app{grid-template-columns:1fr}#p-ichk .ik-side{position:static;max-height:300px}#p-ichk .ik-v{height:58vh}}
`; document.head.appendChild(st); }

/* ------------------------------------------------------------ PDF viewer: pan and zoom, always drawn at screen resolution */
class View {
  constructor(host) { this.host = host; host.innerHTML = '<div class="ik-v"><canvas></canvas><div class="ik-vt"><button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="fit" aria-label="Fit" style="font-size:11px">Fit</button></div><div class="ik-vm"></div></div>';
    this.el = host.firstChild; this.cv = this.el.querySelector('canvas'); this.msgEl = this.el.querySelector('.ik-vm'); this.page = null; this.marks = []; this.z = 1; this.tx = 0; this.ty = 0; this.last = null; this.tok = 0;
    const pts = new Map(); let drag = null, pinch = null;
    this.el.addEventListener('wheel', e => { if (!this.page) return; e.preventDefault(); const r = this.el.getBoundingClientRect(); this.zoomAt(Math.exp(-e.deltaY * .0015), e.clientX - r.left, e.clientY - r.top); }, {passive: false});
    this.el.addEventListener('pointerdown', e => { if (!this.page || e.target.closest('.ik-vt,.ik-ta')) return;
      if (!pts.size && this.capture && this.capture(e, 'down')) { this.cap = e.pointerId; this.el.setPointerCapture(e.pointerId); e.preventDefault(); return; }
      this.el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) drag = {x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty}; else if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; } this.el.classList.add('drag'); });
    this.el.addEventListener('pointermove', e => { if (this.cap === e.pointerId) { this.capture(e, 'move'); return; } if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = this.el.getBoundingClientRect(); this.zoomAt(d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch = d; return; }
      if (drag) { this.tx = drag.tx + e.clientX - drag.x; this.ty = drag.ty + e.clientY - drag.y; this.soon(); } });
    const end = e => { if (this.cap === e.pointerId) { this.cap = null; this.capture(e, 'up'); return; } pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; this.el.classList.remove('drag'); } };
    this.el.addEventListener('pointerup', end); this.el.addEventListener('pointercancel', end);
    this.el.querySelector('.ik-vt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !this.page) return; const w = this.el.clientWidth, h = this.el.clientHeight;
      if (b.dataset.z === 'fit') this.fit(); else this.zoomAt(b.dataset.z === 'in' ? 1.5 : 1 / 1.5, w / 2, h / 2); });
    new ResizeObserver(() => this.page && this.soon()).observe(this.el); }
  msg(t) { this.msgEl.innerHTML = t || ''; this.msgEl.hidden = !t; if (t) { this.page = null; this.cv.width = 0; this.onT && this.onT(); } }
  async show(doc, n, marks) { const tok = ++this.tok; this.msg(''); const pg = await doc.getPage(n); if (tok !== this.tok) return; this.page = pg; const vp = pg.getViewport({scale: 1}); this.W = vp.width; this.H = vp.height; this.marks = marks || []; this.fit(this.marks.length ? this.marks : null); }
  fit(focus) { const w = this.el.clientWidth || 600, h = this.el.clientHeight || 500, fz = Math.min(w / this.W, h / this.H) * .96;
    if (focus) { let b = [1e9, 1e9, -1e9, -1e9]; for (const m of focus) b = [Math.min(b[0], m[0]), Math.min(b[1], m[1]), Math.max(b[2], m[2]), Math.max(b[3], m[3])];
      const bw = Math.max(this.W * .18, b[2] - b[0]) * 1.6, bh = Math.max(this.H * .18, b[3] - b[1]) * 1.6; this.z = Math.max(fz, Math.min(w / bw, h / bh, fz * 12));
      this.tx = w / 2 - (b[0] + b[2]) / 2 * this.z; this.ty = h / 2 - (b[1] + b[3]) / 2 * this.z; }
    else { this.z = fz; this.tx = (w - this.W * fz) / 2; this.ty = (h - this.H * fz) / 2; }
    this.fz = fz; this.soon(true); }
  zoomAt(f, x, y) { const nz = Math.max((this.fz || .05) * .5, Math.min((this.fz || 1) * 40, this.z * f)); f = nz / this.z; this.tx = x - (x - this.tx) * f; this.ty = y - (y - this.ty) * f; this.z = nz; this.soon(); }
  soon(now) { const L = this.last; if (L && !now) { const s = this.z / L.z; this.cv.style.transform = `translate(${this.tx - L.tx * s}px,${this.ty - L.ty * s}px) scale(${s})`; } this.onT && this.onT();
    clearTimeout(this.t); this.t = setTimeout(() => this.render(), now ? 0 : 90); }
  async render() { if (!this.page) return; if (this.busy) { this.again = true; return; } this.busy = true;
    try { const {z, tx, ty} = this, dpr = Math.min(2.5, devicePixelRatio || 1), w = this.el.clientWidth, h = this.el.clientHeight, W = Math.round(w * dpr), H = Math.round(h * dpr);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(Math.max(0, tx * dpr), Math.max(0, ty * dpr), Math.min(W, (tx + this.W * z) * dpr) - Math.max(0, tx * dpr), Math.min(H, (ty + this.H * z) * dpr) - Math.max(0, ty * dpr));
      await this.page.render({canvasContext: x, viewport: this.page.getViewport({scale: z * dpr, offsetX: tx * dpr, offsetY: ty * dpr})}).promise;
      if (this.marks.length) { x.setTransform(z * dpr, 0, 0, z * dpr, tx * dpr, ty * dpr); const pad = 4 / z; x.lineWidth = 2.2 / z; x.strokeStyle = '#E11D48'; x.fillStyle = 'rgba(250,204,21,.28)';
        for (const m of this.marks) { x.fillRect(m[0] - pad, m[1] - pad, m[2] - m[0] + 2 * pad, m[3] - m[1] + 2 * pad); x.strokeRect(m[0] - pad, m[1] - pad, m[2] - m[0] + 2 * pad, m[3] - m[1] + 2 * pad); } }
      this.cv.width = W; this.cv.height = H; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.cv.getContext('2d').drawImage(c, 0, 0); this.cv.style.transform = ''; this.last = {z, tx, ty};
    } catch (e) { /* a page that cannot draw leaves the last picture */ }
    this.busy = false; if (this.again) { this.again = false; this.render(); } }
}

/* ------------------------------------------------------------ reading the project */
const S = {proj: null, recs: [], docs: new Map(), isos: [], cur: null, idx: null, tab: 'pid', ref: {}, data: {}, filter: ''};
const LS = 'ichk';
async function docOf(rec) { if (S.docs.has(rec.id)) return S.docs.get(rec.id); const L = await lib(); const d = await L.getDocument({data: new Uint8Array(await rec.data.arrayBuffer())}).promise; S.docs.set(rec.id, d); return d; }
const isPdf = r => /\.pdf$/i.test(r.name) || /pdf/.test(r.type || '');
/* a line number into its parts; works for 6"-P-10001-A1A-H and P-10001-6"-A1A */
function parseLine(s) { const u = U(s || ''); let m = LINE1.exec(u);
  if (m) { const i = m[1].search(new RegExp('\\s*[-_ ]\\s*' + m[2] + '\\s*[-_ ]\\s*' + m[3])); return {raw: m[1], size: sz(i > 0 ? m[1].slice(0, i) : ''), fluid: m[2], num: m[3], cls: m[4], ins: m[5] || ''}; }
  m = LINE2.exec(u); if (m) return {raw: m[1], size: sz(m[4]), fluid: m[2], num: m[3], cls: m[5], ins: m[6] || ''};
  return null; }
const sz = s => String(s || '').replace(/["\s]|IN|NB|''/g, '').replace(/^0+(?=\d)/, '');
const key = p => p ? (p.fluid + '-' + p.num) : '';
const revCmp = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, {numeric: true});
const base = n => String(n).replace(/\.[a-z0-9]+$/i, '').replace(/(?:^|[_\-\s.(])(?:REV|R)[_\-\s.]?[A-Z0-9]{1,4}(?=[_\-\s.)]|$)/i, '').replace(/[_\-\s.]+$/, '').toUpperCase();

async function load() {
  S.proj = await PJ.active(); S.recs = S.proj ? await PJ.files(S.proj.id) : []; S.docs.clear(); S.idx = null; S.data = (S.proj && S.proj.settings && S.proj.settings[LS]) || {};
  S.isos = []; const isoRecs = S.recs.filter(r => r.kind === 'iso');
  for (const r of isoRecs) S.isos.push({rec: r, line: '', p: null, rows: null, text: '', kind: isPdf(r) ? 'PDF' : 'PCF', base: base(r.name)});
  paint(); if (!S.isos.length) return;
  /* read the line number of every iso (text only, quick) */
  const L = await lib();
  for (const it of S.isos) { try { const buf = new Uint8Array(await it.rec.data.arrayBuffer());
      const r = it.kind === 'PDF' ? await parsePDF(buf, it.rec.name, L) : parsePCF(new TextDecoder().decode(buf), it.rec.name);
      it.rows = r.rows; it.text = r.text || ''; it.note = r.note || ''; it.line = r.line || ''; it.p = parseLine(it.line) || parseLine(it.rec.name); } catch (e) { it.note = 'This file could not be read.'; } }
  /* latest revision of each iso; the others are kept as its history */
  const groups = new Map(); for (const it of S.isos) { const k = it.base + '|' + (key(it.p) || it.base); (groups.get(k) || groups.set(k, []).get(k)).push(it); }
  for (const g of groups.values()) { g.sort((a, b) => revCmp(a.rec.rev, b.rec.rev)); g.forEach((it, i) => { it.older = g.slice(0, i).reverse(); it.latest = i === g.length - 1; }); }
  paintList(); if (!S.cur || !S.isos.some(i => i.rec.id === S.cur)) { const f = S.isos.find(i => i.latest); if (f) open(f.rec.id); } }

/* index of the reference files: line numbers on P&IDs, spec pages by class, stress iso pages; built once per project */
async function index() { if (S.idx) return S.idx; const I = {pid: [], spec: [], stress: [], classes: []}; const bar = $('#ikBusy');
  const say = t => { if (bar) bar.textContent = t; };
  for (const r of S.recs.filter(r => r.kind === 'pid' && isPdf(r))) { try { const d = await docOf(r);
      for (let n = 1; n <= d.numPages; n++) { say(`Reading P&IDs: ${r.name} sheet ${n}…`); const pg = await readPage(await d.getPage(n));
        for (const run of pg.runs) { const p = parseLine(run.s); if (p) I.pid.push({rec: r, n, p, b: run.b, s: U(run.s)}); } } } catch (e) {} }
  for (const r of S.recs.filter(r => r.kind === 'spec' && isPdf(r))) { try { const d = await docOf(r); let prev = '';
      for (let n = 1; n <= d.numPages; n++) { if (n % 5 === 1) say(`Reading the piping spec: page ${n} of ${d.numPages}…`); const ls = await specLines(await d.getPage(n)), text = ls.join('\n');
        let c = classOf(ls.slice(0, 8).join('\n')) || classOf(text); if (!c && prev && text.length > 200 && !/index|contents|general notes/i.test(ls.slice(0, 6).join(' '))) c = prev;
        I.spec.push({rec: r, n, ls, text, nt: N(text), cls: c}); if (c) prev = c; } } catch (e) {} }
  I.classes = [...new Set(I.spec.map(p => p.cls).filter(Boolean))];
  for (const r of S.recs.filter(r => r.kind === 'stress' && isPdf(r))) { try { const d = await docOf(r);
      for (let n = 1; n <= d.numPages; n++) { say(`Reading stress isometrics: ${r.name} page ${n}…`); const pg = await readPage(await d.getPage(n)), text = pg.runs.map(x => x.s).join('\n');
        const lines = pg.runs.map(x => ({p: parseLine(x.s), b: x.b})).filter(x => x.p); I.stress.push({rec: r, n, text, runs: pg.runs, lines}); } } catch (e) {} }
  say(''); return (S.idx = I); }
async function specLines(pg) { const tc = await pg.getTextContent(), rows = [];
  for (const it of tc.items) { if (!it.str || !it.str.trim()) continue; const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || 8;
    let r = rows.find(r => Math.abs(r.y - y) < Math.max(r.h, h) * .5); if (!r) { r = {y, h, its: []}; rows.push(r); } r.its.push({x, s: it.str, w: it.width || 0}); }
  rows.sort((a, b) => b.y - a.y);
  return rows.map(r => { r.its.sort((a, b) => a.x - b.x); let o = '', end = null; for (const t of r.its) { if (end !== null) { const g = t.x - end; o += g > r.h * 1.6 ? ' | ' : (g > r.h * .12 ? ' ' : ''); } o += t.s; end = t.x + t.w; } return o.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
const CLS_RE = /(?:piping\s+)?(?:class|spec(?:ification)?)\s*(?:no\.?|code)?\s*[:#\-]?\s*([A-Z0-9]{1,3}[A-Z0-9\-]{1,6})\b/gi;
function classOf(text) { const m = {}; for (const x of text.matchAll(CLS_RE)) { const c = x[1].toUpperCase(); if (/\d/.test(c) && /[A-Z]/.test(c) && c.length >= 2 && c.length <= 8) m[c] = (m[c] || 0) + 1; }
  const k = Object.keys(m).sort((a, b) => m[b] - m[a]); return k.length === 1 || (k.length > 1 && m[k[0]] > m[k[1]]) ? k[0] : ''; }

/* ------------------------------------------------------------ the checks */
const TAG_RE = /\b(?:PS|SP|PSS|SH|GD|GS|AN|RS|HG|SPR|LS|SU|PSU|SPS|PSP)\s?-?\s?\d{1,5}[A-Z]?\b/g;
const tagsOf = t => { const m = new Map(); for (const x of U(t).matchAll(TAG_RE)) { const k = x[0].replace(/[\s-]/g, ''); if (!m.has(k)) m.set(k, x[0].replace(/\s+/g, '')); } return m; };
/* what a material list row asks of the spec: material grades, schedule or wall, pressure rating, facing */
function wants(desc) { const u = U(desc), out = [];
  for (const m of u.matchAll(/\b(?:ASTM\s*)?([AB])\s?(\d{2,4})\b/g)) out.push({t: m[1] + m[2], any: [m[1] + m[2]]});
  for (const m of u.matchAll(/\b(?:GR|GRADE)\.?\s*([A-Z0-9]{1,5})\b/g)) out.push({t: 'GR ' + m[1], any: ['GR' + m[1]]});
  for (const m of u.matchAll(/\b(WP[A-Z0-9]{1,6}|F\d{1,3}[A-Z]?|TP\s?\d{3}[A-Z]?|LF\d|B7M?|2HM?|WPHY\d{2})\b/g)) out.push({t: m[1], any: [m[1].replace(/\s/g, '')]});
  for (const m of u.matchAll(/\bSCH(?:EDULE)?\.?\s*(\d{2,3}S?|XXS|XS|STD)\b/g)) out.push({t: 'SCH ' + m[1], any: ['SCH' + m[1], m[1] === '40' ? 'STD' : 'SCH' + m[1], m[1] === '80' ? 'XS' : 'SCH' + m[1]]});
  for (const m of u.matchAll(/\b(?:CL(?:ASS)?\.?\s*(\d{3,4})|(\d{3,4})\s*(?:#|LBS?\b))/g)) { const r = m[1] || m[2]; if (/^(150|300|400|600|900|1500|2500|3000|6000|9000)$/.test(r)) out.push({t: 'Class ' + r, any: ['CL' + r, 'CLASS' + r, r + '#', r + 'LB', r + 'LBS']}); }
  for (const m of u.matchAll(/\b(RTJ|RF|FF)\b/g)) out.push({t: m[1], any: [m[1]]});
  const seen = new Set(); return out.filter(w => !seen.has(w.t) && seen.add(w.t)); }
function textDiff(a, b) { const bag = t => { const m = new Map(); for (const l of String(t).split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length > 1)) m.set(l, (m.get(l) || 0) + 1); return m; };
  const A = bag(a), B = bag(b), rem = [], add = []; for (const [k, v] of A) { const d = v - (B.get(k) || 0); for (let i = 0; i < d; i++) rem.push(k); } for (const [k, v] of B) { const d = v - (A.get(k) || 0); for (let i = 0; i < d; i++) add.push(k); } return {rem, add}; }

async function runChecks(it) { const I = await index(), C = [], p = it.p, refs = {pid: [], spec: [], stress: [], old: []};
  /* 1 line number */
  if (p) C.push({s: 'pass', t: 'Line number read', d: `<code>${esc(it.line || p.raw)}</code>: size ${esc(p.size || '?')}, fluid ${esc(p.fluid)}, number ${esc(p.num)}, class ${esc(p.cls)}${p.ins ? `, insulation ${esc(p.ins)}` : ''}.`});
  else C.push({s: 'warn', t: 'Line number not recognised', d: `Read <code>${esc(it.line || it.rec.name)}</code>, which does not look like a line number, so it cannot be matched with the P&amp;IDs, spec or stress isos. Check it by eye.`});
  /* 2 material list */
  C.push(it.rows && it.rows.length ? {s: 'pass', t: 'Material list read', d: `${it.rows.length} item${it.rows.length > 1 ? 's' : ''} on the iso.`} : {s: 'warn', t: 'No material list read', d: esc(it.note || 'No material list was found on this iso.')});
  /* 3 P&ID */
  const pids = S.recs.filter(r => r.kind === 'pid');
  if (!pids.length) C.push({s: 'skip', t: 'P&ID', d: 'No P&amp;IDs in this project. Add them in Projects to check the line against them.'});
  else if (p) { const hits = I.pid.filter(h => h.p.num === p.num && (!h.p.fluid || !p.fluid || h.p.fluid === p.fluid)); refs.pid = hits;
    if (!hits.length) C.push({s: 'fail', t: 'Not found on the P&IDs', d: `Line ${esc(p.fluid)}-${esc(p.num)} does not appear on the ${pids.length} P&amp;ID file${pids.length > 1 ? 's' : ''} in the project. Check the line number, or add the missing P&amp;ID.`});
    else { const bad = hits.filter(h => (h.p.size && p.size && h.p.size !== p.size) || (h.p.cls && p.cls && h.p.cls !== p.cls)), where = [...new Set(hits.map(h => `${h.rec.name} p.${h.n}`))];
      if (bad.length) C.push({s: 'fail', t: 'Size or class differs from the P&ID', go: 'pid', d: `<ul>${bad.slice(0, 6).map(h => `<li>P&amp;ID shows <code>${esc(h.s)}</code> (${esc(h.rec.name)} p.${h.n}); iso has size ${esc(p.size || '?')}, class ${esc(p.cls)}.</li>`).join('')}</ul>`});
      else C.push({s: 'pass', t: 'Matches the P&ID', go: 'pid', d: `Same size and class at ${hits.length} place${hits.length > 1 ? 's' : ''}: ${esc(where.slice(0, 4).join(', '))}${where.length > 4 ? '…' : ''}. Check the valves, instruments and specialty items against the P&amp;ID by eye.`}); } }
  /* 4 PMS */
  const specs = S.recs.filter(r => r.kind === 'spec');
  if (!specs.length) C.push({s: 'skip', t: 'Piping spec', d: 'No piping spec in this project. Add the PMS PDF in Projects to check the material list against it.'});
  else if (p && p.cls) { const pages = I.spec.filter(x => x.cls === p.cls); refs.spec = pages;
    if (!pages.length) C.push({s: 'fail', t: `Class ${p.cls} not found in the spec`, d: `The spec in the project has ${I.classes.length ? 'classes ' + esc(I.classes.slice(0, 12).join(', ')) + (I.classes.length > 12 ? '…' : '') : 'no readable class headings'}. Check the class on the line number, or add the right spec.`});
    else { const nt = pages.map(x => x.nt).join(' '), rows = (it.rows || []).filter(r => r.cat !== 'Supports'), miss = [];
      for (const r of rows) { const w = wants(r.desc), lost = w.filter(x => !x.any.some(a => nt.includes(N(a)))); r.lost = lost.map(x => x.t); if (lost.length) miss.push(r); }
      it.specRows = rows;
      C.push(miss.length ? {s: 'warn', t: `${miss.length} item${miss.length > 1 ? 's' : ''} to check against class ${p.cls}`, go: 'spec', d: `Not found on the class ${esc(p.cls)} pages (${pages.map(x => 'p.' + x.n).join(', ')}):<ul>${miss.slice(0, 10).map(r => `<li>${esc(r.size)} ${esc(r.desc)}: <b>${esc(r.lost.join(', '))}</b></li>`).join('')}</ul>${miss.length > 10 ? `<small>and ${miss.length - 10} more in the material list below.</small>` : ''}`}
        : {s: 'pass', t: `Material list fits class ${p.cls}`, go: 'spec', d: `Every material grade, schedule and rating on the iso appears on the class pages (${pages.map(x => 'p.' + x.n).join(', ')}). Size ranges and branch rules still need a look.`}); } }
  /* 5 previous revision */
  const old = it.older && it.older[0];
  if (!old) C.push({s: 'skip', t: 'Previous revision', d: 'No earlier revision of this iso in the project. Add it to see what changed.'});
  else { refs.old = [old]; const key2 = r => U(r.desc) + '|' + r.size + '|' + r.unit, A = new Map(combine(old.rows || [], false).map(r => [key2(r), r])), B = new Map(combine(it.rows || [], false).map(r => [key2(r), r]));
    const add = [], rem = [], qty = [];
    for (const [k, r] of B) { const o = A.get(k); if (!o) add.push(r); else if (Math.abs(o.qty - r.qty) > (r.unit === 'm' ? .05 : .01)) qty.push([o, r]); }
    for (const [k, r] of A) if (!B.has(k)) rem.push(r);
    const td = textDiff(old.text, it.text), q = v => v.unit === 'm' ? v.qty.toFixed(1) + ' m' : Math.round(v.qty * 100) / 100;
    const n = add.length + rem.length + qty.length;
    C.push({s: n || td.add.length || td.rem.length ? 'info' : 'pass', t: `Changes since Rev ${old.rec.rev || '(earlier)'}`, go: 'old',
      d: (n ? `<ul>${add.slice(0, 8).map(r => `<li>Added: ${esc(r.size)} ${esc(r.desc)} (${q(r)})</li>`).join('')}${rem.slice(0, 8).map(r => `<li>Removed: ${esc(r.size)} ${esc(r.desc)} (${q(r)})</li>`).join('')}${qty.slice(0, 8).map(([o, r]) => `<li>Quantity: ${esc(r.size)} ${esc(r.desc)}: ${q(o)} → ${q(r)}</li>`).join('')}</ul>` : 'Material list unchanged. ')
        + (td.add.length || td.rem.length ? `<details><summary>${td.add.length + td.rem.length} text change${td.add.length + td.rem.length > 1 ? 's' : ''} (dimensions, notes, tags)</summary><ul>${td.rem.slice(0, 15).map(s => `<li>Removed: <code>${esc(s.slice(0, 120))}</code></li>`).join('')}${td.add.slice(0, 15).map(s => `<li>Added: <code>${esc(s.slice(0, 120))}</code></li>`).join('')}</ul></details>` : '')
        + (n || td.add.length || td.rem.length ? 'Check every change is clouded and in the revision block.' : 'No text changes found.')}); }
  /* 6 stress iso */
  const stress = S.recs.filter(r => r.kind === 'stress');
  if (!stress.length) C.push({s: 'skip', t: 'Stress isometric', d: 'No stress isometrics in this project. Add them in Projects to check the supports.'});
  else if (p) { const pages = I.stress.filter(x => x.lines.some(l => l.p.num === p.num && (!l.p.fluid || l.p.fluid === p.fluid))); refs.stress = pages;
    if (!pages.length) C.push({s: 'info', t: 'No stress isometric for this line', d: 'None of the stress isos mentions this line, so it may not be stress-critical. Confirm with the stress list.'});
    else { const st = new Map(); pages.forEach(x => tagsOf(x.text).forEach((v, k) => st.set(k, v))); const mine = tagsOf(it.text), miss = [...st].filter(([k]) => !mine.has(k)).map(x => x[1]), extra = [...mine].filter(([k]) => !st.has(k)).map(x => x[1]);
      if (!st.size) C.push({s: 'info', t: 'Stress isometric found', go: 'stress', d: `${esc(pages.map(x => `${x.rec.name} p.${x.n}`).join(', '))}. No support tags could be read from it: compare the supports by eye.`});
      else C.push({s: miss.length ? 'fail' : 'pass', t: miss.length ? `${miss.length} support${miss.length > 1 ? 's' : ''} from the stress iso missing` : 'Supports match the stress iso', go: 'stress',
        d: `${st.size} support tag${st.size > 1 ? 's' : ''} on the stress iso (${esc(pages.map(x => `${x.rec.name} p.${x.n}`).join(', '))}).${miss.length ? ` Not on this iso: <b>${esc(miss.join(', '))}</b>.` : ''}${extra.length ? ` On this iso but not the stress iso: ${esc(extra.join(', '))}.` : ''} Check support types and locations by eye.`}); } }
  return {C, refs}; }

/* ------------------------------------------------------------ checklist */
const MAN = ['Line number, size, class and insulation match the line list and P&ID', 'Valves, instruments and specialty items match the P&ID (type, size, tag)', 'Materials, ratings, facings and gaskets match the piping class',
  'Branch connections follow the branch table', 'Dimensions add up between fixed points', 'Elevations and coordinates match the model and plot plan', 'North arrow, orientation and continuation sheets correct',
  'Supports match the stress iso (type, tag, location)', 'Vents, drains and test points shown', 'Slope and low points where required', 'Insulation, tracing and painting codes', 'Weld numbers, NDE and PWHT notes',
  'Spool breaks and field welds', 'Revision clouds and revision block updated', 'Material list complete (quantities and item codes)'];
const rec = id => (S.data[id] = S.data[id] || {m: {}, c: {}, note: ''});
let saveT = null; const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => PJ.setSetting(LS, S.data).catch(() => {}), 500); };
function status(id) { const r = S.data[id]; if (!r) return null; const v = MAN.map((_, i) => r.m[i]); const iss = v.filter(x => x === 'issue').length, done = v.filter(Boolean).length;
  return iss ? {c: 'bad', t: `${iss} issue${iss > 1 ? 's' : ''}`} : done === MAN.length ? {c: 'ok', t: 'Checked'} : done ? {c: 'part', t: `${done} of ${MAN.length}`} : null; }

/* ------------------------------------------------------------ page */
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function shell() { P.innerHTML = `<div class="phead"><div><h1>Iso checker</h1><p>Check an isometric against the P&amp;IDs, the piping spec, the stress isometric and its previous revision on one screen. Pipe Ref runs the first-pass checks for you; you work through the checklist and download the check report.</p></div></div>
  <div class="ik-note">${LOCK}<span><b>Your drawings are never uploaded.</b> The checker reads the files saved in your project, in this browser only.</span></div><div id="ikBody"></div>`; }
function paint() { const B = $('#ikBody'); if (!B) return;
  if (!PRO.active()) { B.innerHTML = `<div class="ik-empty"><h2>Iso checker is part of Pipe Ref Pro</h2><p>Checking an iso usually means opening the P&amp;ID, the piping spec, the stress iso and the old revision side by side. The iso checker puts them on one screen for the line you are checking and does the first pass:</p>
    <ul><li>Line size and class against every P&amp;ID sheet it appears on</li><li>Each material grade, schedule and rating against the piping class pages</li><li>Support tags against the stress isometric</li><li>Material and text changes since the previous revision</li><li>A 15-point checklist with comments, saved per iso, and an Excel check report</li></ul>
    <div class="ik-row"><button type="button" class="ik-b pri" data-a="pro">See Pipe Ref Pro</button><button type="button" class="ik-b" data-a="key">I have a Pro key</button></div></div>`; return; }
  if (!S.proj) { B.innerHTML = `<div class="ik-empty"><h2>Choose a project</h2><p>The checker works on a project: save the job's isometrics, P&amp;IDs, piping spec and stress isometrics in it once, and every iso can be checked against them.</p><div class="ik-row"><button type="button" class="ik-b pri" data-a="proj">Create or choose a project</button></div></div>`; return; }
  const n = k => S.recs.filter(r => r.kind === k).length;
  if (!S.isos.length) { B.innerHTML = `<div class="ik-empty"><h2>Add the isometrics to check</h2><p>Project <b>${esc(S.proj.name)}</b> has ${n('pid')} P&amp;ID${n('pid') === 1 ? '' : 's'}, ${n('spec')} spec and ${n('stress')} stress iso${n('stress') === 1 ? '' : 's'}, but no isometrics yet. Add the isos (PDF or PCF), with older revisions if you have them.</p><div class="ik-row"><button type="button" class="ik-b pri" data-a="proj-iso">Add isometrics</button><button type="button" class="ik-b" data-a="proj-stress">Add stress isometrics</button></div></div>`; return; }
  B.innerHTML = `<div class="ik-app"><aside class="ik-side"><h3>Isometrics <small style="font-weight:500;color:var(--muted)">· ${esc(S.proj.name)}</small></h3><div class="ik-f"><input type="search" id="ikQ" placeholder="Find a line or file" aria-label="Find a line or file" value="${esc(S.filter)}"></div><ul class="ik-list" id="ikList"></ul>
     <div class="ik-f ik-row" style="border-top:1px solid var(--rule);padding-top:10px"><button type="button" class="ik-b" data-a="proj-iso" style="min-height:32px;font-size:12.5px">Add files</button><button type="button" class="ik-b" data-a="report-all" style="min-height:32px;font-size:12.5px">Status report</button></div></aside>
    <div class="ik-main"><div class="ik-head" id="ikHead"></div><p class="ik-busy" id="ikBusy" role="status"></p>
     <div class="ik-split"><section class="ik-pane"><div class="ik-ph"><b>Isometric <small style="font-weight:500;color:var(--muted)">· mark up and download</small></b><span class="ik-pg" id="ikIsoPg"></span></div><div class="ik-tb" id="ikTb" role="toolbar" aria-label="Markup tools"></div><div id="ikIsoV"></div><input type="file" id="ikPic" accept="image/*" hidden></section>
      <section class="ik-pane"><div class="ik-ph"><div class="ik-tabs" role="tablist" id="ikTabs"></div><button type="button" class="ik-snapb" id="ikSnap" title="Drag a box on this drawing to paste that part onto the iso"><svg viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3"/></svg>Snapshot</button></div><div class="ik-tb" style="justify-content:flex-end;min-height:45px"><span class="ik-pg" id="ikRefPg"></span></div><div id="ikRefV"></div></section></div>
     <div class="ik-cols"><section class="ik-card"><h3>Automatic checks <small>first pass: confirm by eye</small></h3><div id="ikAuto" style="display:grid;gap:8px"></div><div id="ikBom"></div></section>
      <section class="ik-card"><h3>Checklist <small id="ikProg"></small></h3><div class="ik-man" id="ikMan"></div><label style="font-size:13px;font-weight:650;color:var(--ink-2)">Comments for the designer<textarea id="ikNote" placeholder="General comments on this iso"></textarea></label></section></div></div></div>`;
  S.vIso = new View($('#ikIsoV')); S.vRef = new View($('#ikRefV'));
  S.mk = new Markup(S.vIso, {save: items => { const it = S.isos.find(i => i.rec.id === S.cur); if (!it) return; const r = rec(it.rec.id); r.mk = r.mk || {}; if (items.length) r.mk[S.isoPg] = items; else delete r.mk[S.isoPg]; saveSoon(); }, onChange: paintTb, onSel: paintTb});
  snapper(S.vRef, (src, w, h) => { S.vRef.snapOn = false; $('#ikSnap').classList.remove('on'); S.vRef.el.classList.remove('snap'); if (!S.vIso.page) { alert('Open a PDF isometric to paste the snapshot onto.'); return; } S.mk.addImage(src, w, h); });
  paintTb(); paintList(); }
const IC = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const TOOLS = [['pan', 'Pan (drag the drawing)', IC('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1V4.5a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L3.3 14a1.5 1.5 0 0 1 2.4-1.8L8 15"/>')],
  ['select', 'Select, move and resize', IC('<path d="M5 3l14 8-6 1.5L10 19z"/>')], 0,
  ['pen', 'Pencil', IC('<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>')], ['line', 'Line', IC('<path d="M5 19L19 5"/>')], ['arrow', 'Arrow', IC('<path d="M5 19L19 5M10 5h9v9"/>')],
  ['rect', 'Rectangle', IC('<rect x="4" y="6" width="16" height="12" rx="1"/>')], ['ell', 'Ellipse', IC('<ellipse cx="12" cy="12" rx="8" ry="6"/>')],
  ['cloud', 'Revision cloud', IC('<path d="M7 18a3 3 0 0 1-1-5.8A4 4 0 0 1 13 9a3.5 3.5 0 0 1 6 2.5A3 3 0 0 1 18 18z"/>')], ['text', 'Typewriter (click to type)', IC('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>')]];
function paintTb() { const tb = $('#ikTb'); if (!tb || !S.mk) return; const m = S.mk, on = !!S.vIso.page;
  tb.innerHTML = TOOLS.map(t => t ? `<button type="button" data-tool="${t[0]}" class="${m.tool === t[0] ? 'on' : ''}" title="${t[1]}" aria-label="${t[1]}" aria-pressed="${m.tool === t[0]}" ${on ? '' : 'disabled'}>${t[2]}</button>` : '<span class="sep"></span>').join('')
    + `<button type="button" data-act="pic" title="Attach a picture" aria-label="Attach a picture" ${on ? '' : 'disabled'}>${IC('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>')}</button><span class="sep"></span>`
    + COLORS.map(([c, n]) => `<button type="button" class="sw ${m.color === c ? 'on' : ''}" data-col="${c}" style="background:${c}" title="${n}" aria-label="${n}"></button>`).join('')
    + `<select data-act="th" aria-label="Line weight" title="Line weight"><option value="1" ${m.th === 1 ? 'selected' : ''}>Thin</option><option value="2" ${m.th === 2 ? 'selected' : ''}>Medium</option><option value="4" ${m.th === 4 ? 'selected' : ''}>Thick</option></select><span class="sep"></span>`
    + `<button type="button" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo" ${m.undo.length ? '' : 'disabled'}>${IC('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button type="button" data-act="redo" title="Redo" aria-label="Redo" ${m.redo.length ? '' : 'disabled'}>${IC('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>')}</button>`
    + `<button type="button" data-act="del" title="Delete the selected mark (Del)" aria-label="Delete selected" ${m.sel >= 0 ? '' : 'disabled'}>${IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button>`
    + `<button type="button" class="dl" data-act="pdf" title="Download the iso with your marks and the check sheet" ${on ? '' : 'disabled'}>${IC('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span>PDF with comments</span></button>`; }
async function loadPic(f) { const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; }); const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.mk.addImage(c.toDataURL('image/png'), Math.min(360, c.width), Math.min(360, c.width) * c.height / c.width); }
async function downloadPdf() { const it = S.isos.find(i => i.rec.id === S.cur); if (!it || it.kind !== 'PDF') return; const r = rec(it.rec.id), btn = $('#ikTb .dl'); if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Preparing…'; }
  try { const L = await pdfLib(), RES = {pass: 'OK', fail: 'FAIL', warn: 'CHECK', info: 'INFO', skip: 'NOT CHECKED'}, COL = {pass: '#15803D', fail: '#B91C1C', warn: '#B45309', info: '#1D4ED8', skip: '#64748B'};
    const issues = MAN.map((t, i) => [t, r.m[i], r.c[i]]).filter(x => x[1] === 'issue' || x[2]);
    const sheet = {title: `Iso check: ${it.line || it.rec.name}`, meta: [`${it.rec.name}${it.rec.rev ? ' - Rev ' + it.rec.rev : ''}`, `Project: ${S.proj.name} - checked ${today()}`, `Checklist: ${MAN.filter((_, i) => r.m[i]).length} of ${MAN.length} done, ${MAN.filter((_, i) => r.m[i] === 'issue').length} issue(s)`],
      sections: [{h: 'Comments for the designer', rows: [[r.note || 'None', '']]}, {h: 'Checklist issues', rows: issues.length ? issues.map(([t, v, c]) => [`${v === 'issue' ? 'ISSUE' : v === 'ok' ? 'OK' : v === 'na' ? 'N/A' : '-'}: ${t}`, c || '', v === 'issue' ? '#B91C1C' : null]) : [['No issues marked.', '']]},
        {h: 'Automatic checks (first pass)', rows: (it.checks || []).map(c => [`${RES[c.s]}: ${plain(c.t)}`, plain(c.d), COL[c.s]])}]};
    const bytes = await exportPdf(L, new Uint8Array(await it.rec.data.arrayBuffer()), await docOf(it.rec), r.mk || {}, sheet);
    saveFile(new Blob([bytes], {type: 'application/pdf'}), `${String(it.rec.name).replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '_')}-checked.pdf`);
  } catch (e) { console.error(e); alert(e.message || 'The PDF could not be written.'); }
  paintTb(); }
function paintList() { const L = $('#ikList'); if (!L) return; const q = S.filter.toUpperCase();
  const shown = S.isos.filter(i => i.latest !== false && (!q || (i.rec.name + ' ' + i.line).toUpperCase().includes(q)));
  L.innerHTML = shown.map(i => { const st = status(i.rec.id); return `<li data-id="${i.rec.id}" class="${i.rec.id === S.cur ? 'on' : ''}" tabindex="0"><b>${esc(i.line || i.rec.name)}</b><small>${esc(i.rec.name)}${i.rec.rev ? ' · Rev ' + esc(i.rec.rev) : ''}${i.older && i.older.length ? ` · ${i.older.length} older` : ''}</small>${st ? `<span class="ik-st ${st.c}">${st.t}</span>` : ''}</li>`; }).join('') || '<li><small>No match.</small></li>'; }

async function open(id) { const it = S.isos.find(i => i.rec.id === id); if (!it) return; S.cur = id; paintList();
  $('#ikHead').innerHTML = `<h2>${esc(it.line || it.rec.name)}<small>${esc(it.rec.name)}${it.rec.rev ? ' · Rev ' + esc(it.rec.rev) : ''}${it.older && it.older.length ? ' · previous: Rev ' + esc(it.older.map(o => o.rec.rev || '?').join(', ')) : ''}</small></h2><button type="button" class="ik-b" data-a="report">Download check report</button>`;
  if (it.kind === 'PDF') { const d = await docOf(it.rec).catch(() => null); if (d) { S.isoDoc = d; S.isoPg = 1; showIso(); } else S.vIso.msg('This PDF could not be opened.'); }
  else { S.isoDoc = null; $('#ikIsoPg').innerHTML = ''; S.vIso.msg('PCF file: there is no drawing to show.<br>The material list is checked below.'); S.mk.load([]); paintTb(); }
  paintMan(it); $('#ikAuto').innerHTML = '<p class="ik-busy">Running the checks…</p>'; $('#ikBom').innerHTML = '';
  const r = await runChecks(it).catch(e => { console.error(e); return null; }); if (S.cur !== id) return;
  if (!r) { $('#ikAuto').innerHTML = '<p class="ik-busy">The checks could not run on this iso.</p>'; return; }
  it.checks = r.C; S.ref = r.refs;
  $('#ikAuto').innerHTML = r.C.map((c, i) => `<div class="ik-ck ${c.s}${c.go ? ' go' : ''}" data-go="${c.go || ''}" ${c.go ? 'tabindex="0" title="Show it on the right"' : ''}><span class="ic">${{pass: '✓', fail: '!', warn: '?', info: 'i', skip: '–'}[c.s]}</span><b>${esc(c.t)}</b><div class="d">${c.d}</div></div>`).join('');
  const rows = it.specRows || it.rows || [];
  $('#ikBom').innerHTML = rows.length ? `<details><summary style="cursor:pointer;font-size:13.5px;font-weight:650">Material list (${rows.length})</summary><div class="ik-bom" style="margin-top:8px"><table><thead><tr><th>Size</th><th>Description</th><th>Qty</th><th>Spec</th></tr></thead><tbody>${rows.map(x => `<tr class="${x.lost && x.lost.length ? 'bad' : ''}"><td>${esc(x.size)}</td><td>${esc(x.desc)}</td><td>${x.unit === 'm' ? x.qty.toFixed(1) + ' m' : Math.round(x.qty * 100) / 100}</td><td>${x.lost ? (x.lost.length ? 'Check: ' + esc(x.lost.join(', ')) : 'OK') : '–'}</td></tr>`).join('')}</tbody></table></div></details>` : '';
  S.tab = r.refs.pid.length ? 'pid' : r.refs.spec.length ? 'spec' : r.refs.stress.length ? 'stress' : r.refs.old.length ? 'old' : 'pid'; S.refI = 0; paintTabs(); showRef(); }
function showIso() { if (!S.isoDoc) return; const n = S.isoDoc.numPages; $('#ikIsoPg').innerHTML = n > 1 ? `<button type="button" data-ip="-1" aria-label="Previous sheet">‹</button>${S.isoPg} / ${n}<button type="button" data-ip="1" aria-label="Next sheet">›</button>` : '';
  const r = rec(S.cur); S.vIso.show(S.isoDoc, S.isoPg).then(() => { S.mk.load(JSON.parse(JSON.stringify((r.mk || {})[S.isoPg] || []))); paintTb(); }); }
const TABS = [['pid', 'P&amp;ID'], ['spec', 'Piping spec'], ['stress', 'Stress iso'], ['old', 'Previous rev']];
function refList() { const R = S.ref || {};
  if (S.tab === 'pid') { const m = new Map(); for (const h of R.pid || []) { const k = h.rec.id + ':' + h.n; (m.get(k) || m.set(k, {rec: h.rec, n: h.n, marks: []}).get(k)).marks.push(h.b); } return [...m.values()]; }
  if (S.tab === 'spec') return (R.spec || []).map(x => ({rec: x.rec, n: x.n, marks: []}));
  if (S.tab === 'stress') { const it = S.isos.find(i => i.rec.id === S.cur); return (R.stress || []).map(x => ({rec: x.rec, n: x.n, marks: it && it.p ? x.lines.filter(l => l.p.num === it.p.num).map(l => l.b) : []})); }
  return (R.old || []).filter(o => o.kind === 'PDF').map(o => ({rec: o.rec, n: 1, marks: []})); }
function paintTabs() { const R = S.ref || {}; $('#ikTabs').innerHTML = TABS.map(([k, l]) => { const n = k === 'pid' ? new Set((R.pid || []).map(h => h.rec.id + ':' + h.n)).size : (R[k] || []).length; return `<button type="button" role="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}" aria-selected="${S.tab === k}">${l}<i>${n}</i></button>`; }).join(''); }
async function showRef() { const L = refList(), pg = $('#ikRefPg');
  if (!L.length) { pg.innerHTML = ''; const k = S.recs.filter(r => r.kind === (S.tab === 'old' ? 'iso' : S.tab)).length;
    S.vRef.msg(S.tab === 'old' ? 'No earlier revision of this iso in the project.' : !k ? `No ${S.tab === 'pid' ? 'P&amp;IDs' : S.tab === 'spec' ? 'piping spec' : 'stress isometrics'} in this project yet.<br>Add them in Projects.` : S.tab === 'pid' ? 'This line was not found on the P&amp;IDs.' : S.tab === 'spec' ? 'The class of this line was not found in the spec.' : 'No stress isometric mentions this line.'); return; }
  S.refI = Math.max(0, Math.min(L.length - 1, S.refI || 0)); const x = L[S.refI];
  pg.innerHTML = `<small style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.rec.name)} p.${x.n}${x.rec.rev && S.tab !== 'spec' ? ' · Rev ' + esc(x.rec.rev) : ''}</small>${L.length > 1 ? `<button type="button" data-rp="-1" aria-label="Previous">‹</button>${S.refI + 1} / ${L.length}<button type="button" data-rp="1" aria-label="Next">›</button>` : ''}`;
  const d = await docOf(x.rec).catch(() => null); if (!d) { S.vRef.msg('This PDF could not be opened.'); return; } S.vRef.show(d, x.n, x.marks); }
function paintMan(it) { const r = rec(it.rec.id);
  $('#ikMan').innerHTML = MAN.map((t, i) => `<div class="ik-mi" data-i="${i}"><span>${esc(t)}</span><span class="ik-seg">${[['ok', 'OK'], ['issue', 'Issue'], ['na', 'N/A']].map(([v, l]) => `<button type="button" data-v="${v}" class="${r.m[i] === v ? 'on' : ''}" aria-pressed="${r.m[i] === v}">${l}</button>`).join('')}</span><input type="text" data-c="${i}" placeholder="What needs fixing?" value="${esc(r.c[i] || '')}" ${r.m[i] === 'issue' || r.c[i] ? '' : 'hidden'}></div>`).join('');
  $('#ikNote').value = r.note || ''; prog(it); }
function prog(it) { const r = rec(it.rec.id), done = MAN.filter((_, i) => r.m[i]).length, iss = MAN.filter((_, i) => r.m[i] === 'issue').length; $('#ikProg').textContent = `${done} of ${MAN.length} done${iss ? ` · ${iss} issue${iss > 1 ? 's' : ''}` : ''}`; }

/* ------------------------------------------------------------ reports */
const today = () => new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const plain = h => String(h).replace(/<\/ul>|<\/summary>|<\/details>/g, '\n').replace(/<li>/g, '\n• ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').trim();
function report() { const it = S.isos.find(i => i.rec.id === S.cur); if (!it) return; const r = rec(it.rec.id), RES = {pass: 'OK', fail: 'Fail', warn: 'Check', info: 'Info', skip: 'Not checked'};
  saveFile(xlsx([
    {name: 'Check', title: `Iso check: ${it.line || it.rec.name}`, head: 0, rows: [['Isometric', it.rec.name], ['Line number', it.line || ''], ['Revision', it.rec.rev || ''], ['Previous revision', it.older && it.older[0] ? it.older[0].rec.rev || it.older[0].rec.name : ''], ['Project', S.proj.name], ['Date', today()], [], ['Comments', r.note || '']]},
    {name: 'Automatic checks', title: 'Automatic first-pass checks (confirm by eye)', rows: [['Check', 'Result', 'Detail'], ...(it.checks || []).map(c => [c.t.replace(/&amp;/g, '&'), RES[c.s], plain(c.d)])]},
    {name: 'Checklist', title: 'Checklist', rows: [['#', 'Item', 'Result', 'Comment'], ...MAN.map((t, i) => [i + 1, t, {ok: 'OK', issue: 'Issue', na: 'N/A'}[r.m[i]] || '', r.c[i] || ''])]},
    {name: 'Material list', title: 'Material list read from the iso', rows: [['Size', 'Description', 'Item code', 'Qty', 'Unit', 'Spec check'], ...(it.specRows || it.rows || []).map(x => [x.size, x.desc, x.code || '', Math.round(x.qty * 100) / 100, x.unit, x.lost ? (x.lost.length ? 'Check: ' + x.lost.join(', ') : 'OK') : ''])]}
  ], {title: 'Iso check report'}), `iso-check-${String(it.line || it.rec.name).replace(/[^\w.-]+/g, '_')}.xlsx`); }
function reportAll() { saveFile(xlsx([{name: 'Status', title: `Iso check status: ${S.proj.name} (${today()})`, rows: [['Line number', 'File', 'Revision', 'Status', 'Done', 'Issues', 'Comments'],
  ...S.isos.filter(i => i.latest !== false).map(i => { const r = S.data[i.rec.id] || {m: {}, c: {}}, st = status(i.rec.id), iss = MAN.map((t, k) => r.m[k] === 'issue' ? `${t}${r.c[k] ? ': ' + r.c[k] : ''}` : '').filter(Boolean);
    return [i.line || '', i.rec.name, i.rec.rev || '', st ? st.t : 'Not started', MAN.filter((_, k) => r.m[k]).length + ' of ' + MAN.length, iss.join('\n'), r.note || '']; })]}], {title: 'Iso check status'}), `iso-check-status-${S.proj.name.replace(/[^\w.-]+/g, '_')}.xlsx`); }

/* ------------------------------------------------------------ events */
P.addEventListener('click', async e => { const b = e.target.closest('button,[data-id],.ik-ck.go'); if (!b || !P.contains(b)) return; const a = b.dataset.a;
  if (a === 'pro') { (window.openProSheet || (() => PRO.gate('Iso checker')))({title: 'Iso checker'}); return; }
  if (a === 'key') { (window.openProSheet || (() => PRO.gate('Iso checker')))({key: true}); return; }
  if (a === 'proj' || a === 'proj-iso' || a === 'proj-stress') { if (window.openProjects) window.openProjects(a === 'proj' ? {} : {tab: a === 'proj-iso' ? 'iso' : 'stress'}); return; }
  if (a === 'report') { if (PRO.gate('The check report')) report(); return; }
  if (a === 'report-all') { if (PRO.gate('The status report')) reportAll(); return; }
  if (b.dataset.id && b.tagName === 'LI') { open(b.dataset.id); return; }
  if (b.dataset.tool) { S.mk.setTool(b.dataset.tool); paintTb(); return; }
  if (b.dataset.col) { S.mk.color = b.dataset.col; const it = S.mk.items[S.mk.sel]; if (it && it.t !== 'img') { S.mk.snap(); it.c = b.dataset.col; S.mk.changed(); } paintTb(); return; }
  if (b.dataset.act === 'undo') { S.mk.doUndo(); return; } if (b.dataset.act === 'redo') { S.mk.doRedo(); return; } if (b.dataset.act === 'del') { S.mk.del(); return; }
  if (b.dataset.act === 'pic') { $('#ikPic').click(); return; } if (b.dataset.act === 'pdf') { if (PRO.gate('Downloading the marked-up iso')) downloadPdf(); return; }
  if (b.id === 'ikSnap') { const on = !S.vRef.snapOn; if (on && !S.vRef.page) { alert('Open a drawing on this side first (P&ID, spec, stress iso or previous revision).'); return; } S.vRef.snapOn = on; b.classList.toggle('on', on); S.vRef.el.classList.toggle('snap', on); return; }
  if (b.dataset.tab) { S.tab = b.dataset.tab; S.refI = 0; paintTabs(); showRef(); return; }
  if (b.dataset.rp) { S.refI += +b.dataset.rp; showRef(); return; }
  if (b.dataset.ip && S.isoDoc) { S.isoPg = Math.max(1, Math.min(S.isoDoc.numPages, S.isoPg + +b.dataset.ip)); showIso(); return; }
  if (b.classList.contains('ik-ck') && b.dataset.go) { S.tab = b.dataset.go; S.refI = 0; paintTabs(); showRef(); if (innerWidth < 1100) $('#ikRefV').scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if (b.dataset.v) { const it = S.isos.find(i => i.rec.id === S.cur), row = b.closest('.ik-mi'); if (!it || !row) return; const i = +row.dataset.i, r = rec(it.rec.id);
    r.m[i] = r.m[i] === b.dataset.v ? undefined : b.dataset.v; if (!r.m[i]) delete r.m[i]; r.at = Date.now();
    row.querySelectorAll('[data-v]').forEach(x => { x.classList.toggle('on', x.dataset.v === r.m[i]); x.setAttribute('aria-pressed', x.dataset.v === r.m[i]); });
    const inp = row.querySelector('input'); inp.hidden = !(r.m[i] === 'issue' || r.c[i]); if (r.m[i] === 'issue') inp.focus(); prog(it); saveSoon(); paintList(); } });
P.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ik-list li[data-id], .ik-ck.go')) e.target.click(); });
P.addEventListener('change', e => { if (e.target.id === 'ikPic') { const f = e.target.files[0]; e.target.value = ''; if (f) loadPic(f).catch(() => alert('This picture could not be read.')); } else if (e.target.dataset.act === 'th' && S.mk) { S.mk.th = +e.target.value; const it = S.mk.items[S.mk.sel]; if (it && it.w) { S.mk.snap(); it.w = S.mk.unit() * S.mk.th; S.mk.changed(); } } });
P.addEventListener('input', e => { const it = S.isos.find(i => i.rec.id === S.cur), t = e.target;
  if (t.id === 'ikQ') { S.filter = t.value; paintList(); return; } if (!it) return; const r = rec(it.rec.id);
  if (t.dataset.c != null) { r.c[t.dataset.c] = t.value; saveSoon(); } else if (t.id === 'ikNote') { r.note = t.value; saveSoon(); } });

let pending = null; const reload = () => { clearTimeout(pending); pending = setTimeout(async () => { shell(); paint(); await load(); }, 150); };
document.addEventListener('pro-change', reload);
document.addEventListener('proj-change', async () => { const p = await PJ.active().catch(() => null), fs = p ? await PJ.files(p.id) : [];
  const sig = (p ? p.id : '') + '|' + fs.map(f => f.id + f.rev).join(','); if (sig !== S.sig) { S.sig = sig; reload(); } });
window.renderICHK = () => { if (S.vIso && S.vIso.page) S.vIso.soon(); if (S.vRef && S.vRef.page) S.vRef.soon(); };
(async () => { shell(); paint(); const p = await PJ.active().catch(() => null), fs = p ? await PJ.files(p.id) : []; S.sig = (p ? p.id : '') + '|' + fs.map(f => f.id + f.rev).join(','); await load(); })();
