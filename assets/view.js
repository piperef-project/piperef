/* Shared PDF page viewer and markup toolbar for the Smart tools (iso checker, vendor drawing checker). */
import {COLORS} from './mk.js?v=20261226a';
const CSS = `SCOPE .ik-v{position:relative;height:min(64vh,720px);background:#E9ECEF;overflow:hidden;touch-action:none;cursor:grab}:root[data-theme=dark] SCOPE .ik-v{background:#1b2230}
SCOPE .ik-v.drag{cursor:grabbing}SCOPE .ik-v canvas{position:absolute;left:0;top:0;transform-origin:0 0}
SCOPE .ik-vt{position:absolute;right:8px;top:8px;display:grid;gap:6px;z-index:2}
SCOPE .ik-vt button{width:34px;height:34px;border-radius:9px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet);color:var(--ink);font:700 16px/1 system-ui;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.08)}
SCOPE .ik-vm{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;color:var(--muted);font-size:14px;line-height:1.5;pointer-events:none}
SCOPE .ik-ov{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}SCOPE .ik-ov g g{pointer-events:none}
SCOPE .ik-v[data-tool=select] .ik-ov g g,SCOPE .ik-v[data-tool=select] .ik-ov [data-h]{pointer-events:auto;cursor:move}
SCOPE .ik-v[data-tool=pen],SCOPE .ik-v[data-tool=line],SCOPE .ik-v[data-tool=arrow],SCOPE .ik-v[data-tool=rect],SCOPE .ik-v[data-tool=ell],SCOPE .ik-v[data-tool=cloud],SCOPE .ik-v.snap{cursor:crosshair}SCOPE .ik-v[data-tool=text]{cursor:text}SCOPE .ik-v[data-tool=select]{cursor:default}
SCOPE .ik-ta{position:absolute;z-index:3;min-width:160px;min-height:2.4em;padding:2px 4px;border:1.5px dashed #1849A9;background:rgba(255,255,255,.92);font-family:Helvetica,Arial,sans-serif;line-height:1.2;resize:both;outline:none;border-radius:4px}
SCOPE .ik-snapbox{position:absolute;border:2px dashed #1849A9;background:rgba(24,73,169,.1);pointer-events:none;z-index:3}
SCOPE .ik-tb{display:flex;gap:4px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid var(--rule);background:var(--paper)}
SCOPE .ik-tb button{width:32px;height:32px;border-radius:8px;border:1px solid transparent;background:none;color:var(--ink);cursor:pointer;display:grid;place-items:center;padding:0}
SCOPE .ik-tb button:hover{border-color:var(--rule-strong,#CBD5E1);background:var(--sheet)}SCOPE .ik-tb button.on{background:var(--accent);color:#fff;border-color:var(--accent)}SCOPE .ik-tb button:disabled{opacity:.35;cursor:default}
SCOPE .ik-tb svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
SCOPE .ik-tb .sep{width:1px;height:22px;background:var(--rule-strong,#CBD5E1);margin:0 3px}
SCOPE .ik-tb .sw{width:20px;height:20px;border-radius:50%;border:2px solid var(--sheet);box-shadow:0 0 0 1px var(--rule-strong,#CBD5E1);padding:0}SCOPE .ik-tb .sw.on{box-shadow:0 0 0 2px var(--accent)}
SCOPE .ik-tb select{font:inherit;font-size:12.5px;height:30px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet);color:var(--ink);padding:0 6px}
SCOPE .ik-tb .dl{width:auto;padding:0 10px;font-size:12.5px;font-weight:600;gap:6px;display:inline-flex;margin-left:auto;background:var(--accent);color:#fff;border-color:var(--accent)}SCOPE .ik-tb .dl:hover{background:var(--accent);opacity:.9}
SCOPE .ik-snapb{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);border-radius:999px;padding:4px 10px;cursor:pointer;display:inline-flex;gap:5px;align-items:center}
SCOPE .ik-snapb.on{background:#1849A9;color:#fff;border-color:#1849A9}SCOPE .ik-snapb svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2}`;
export function viewCss(scope) { const id = 'pv-css-' + scope.replace(/\W/g, ''); if (document.getElementById(id)) return; const st = document.createElement('style'); st.id = id; st.textContent = CSS.replace(/SCOPE/g, scope); document.head.appendChild(st); }
let PL = null; export const pdfLib = () => PL || (PL = new Promise((res, rej) => { if (window.PDFLib) return res(window.PDFLib); const sc = document.createElement('script'); sc.src = new URL('./pdflib/pdf-lib.min.js', import.meta.url).href; sc.onload = () => res(window.PDFLib); sc.onerror = () => { PL = null; rej(new Error('The PDF writer could not load. Check your connection.')); }; document.head.appendChild(sc); }));
/* ------------------------------------------------------------ PDF viewer: pan and zoom, always drawn at screen resolution */
export class View {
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
  setOverlay(o) { this.ovl = o || null; if (this.page) this.soon(true); }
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
      if (this.ovl && this.ovl.page) { /* a second drawing laid over this one, scaled to the same sheet: blue = this drawing, red = the other, black = both */
        const o = this.ovl, ov = o.page.getViewport({scale: 1}), k = Math.min(this.W / ov.width, this.H / ov.height), px = tx * dpr, py = ty * dpr, pw = this.W * z * dpr, ph = this.H * z * dpr;
        const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const y2 = c2.getContext('2d'); y2.fillStyle = '#fff'; y2.fillRect(0, 0, W, H);
        await o.page.render({canvasContext: y2, viewport: o.page.getViewport({scale: z * dpr * k, offsetX: px, offsetY: py})}).promise;
        x.save(); x.beginPath(); x.rect(px, py, pw, ph); x.clip();
        if (o.color) { y2.globalCompositeOperation = 'lighter'; y2.fillStyle = 'rgb(255,0,0)'; y2.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgb(0,70,255)'; x.fillRect(px, py, pw, ph); }
        x.globalCompositeOperation = 'multiply'; x.globalAlpha = o.alpha ?? .6; x.drawImage(c2, 0, 0); x.restore(); }
      if (this.marks.length) { x.setTransform(z * dpr, 0, 0, z * dpr, tx * dpr, ty * dpr); const pad = 4 / z; x.lineWidth = 2.2 / z; x.strokeStyle = '#E11D48'; x.fillStyle = 'rgba(250,204,21,.28)';
        for (const m of this.marks) { x.fillRect(m[0] - pad, m[1] - pad, m[2] - m[0] + 2 * pad, m[3] - m[1] + 2 * pad); x.strokeRect(m[0] - pad, m[1] - pad, m[2] - m[0] + 2 * pad, m[3] - m[1] + 2 * pad); } }
      this.cv.width = W; this.cv.height = H; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.cv.getContext('2d').drawImage(c, 0, 0); this.cv.style.transform = ''; this.last = {z, tx, ty};
    } catch (e) { /* a page that cannot draw leaves the last picture */ }
    this.busy = false; if (this.again) { this.again = false; this.render(); } }
}


const IC = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const TOOLS = [['pan', 'Pan (drag the drawing)', IC('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1V4.5a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V13m0-4.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L3.3 14a1.5 1.5 0 0 1 2.4-1.8L8 15"/>')],
  ['select', 'Select, move and resize', IC('<path d="M5 3l14 8-6 1.5L10 19z"/>')], 0,
  ['pen', 'Pencil', IC('<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/>')], ['line', 'Line', IC('<path d="M5 19L19 5"/>')], ['arrow', 'Arrow', IC('<path d="M5 19L19 5M10 5h9v9"/>')],
  ['rect', 'Rectangle', IC('<rect x="4" y="6" width="16" height="12" rx="1"/>')], ['ell', 'Ellipse', IC('<ellipse cx="12" cy="12" rx="8" ry="6"/>')],
  ['cloud', 'Revision cloud', IC('<path d="M7 18a3 3 0 0 1-1-5.8A4 4 0 0 1 13 9a3.5 3.5 0 0 1 6 2.5A3 3 0 0 1 18 18z"/>')], ['text', 'Typewriter (click to type)', IC('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>')]];
export function tbHTML(m, on) { return TOOLS.map(t => t ? `<button type="button" data-tool="${t[0]}" class="${m.tool === t[0] ? 'on' : ''}" title="${t[1]}" aria-label="${t[1]}" aria-pressed="${m.tool === t[0]}" ${on ? '' : 'disabled'}>${t[2]}</button>` : '<span class="sep"></span>').join('')
    + `<button type="button" data-act="pic" title="Attach a picture" aria-label="Attach a picture" ${on ? '' : 'disabled'}>${IC('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>')}</button><span class="sep"></span>`
    + COLORS.map(([c, n]) => `<button type="button" class="sw ${m.color === c ? 'on' : ''}" data-col="${c}" style="background:${c}" title="${n}" aria-label="${n}"></button>`).join('')
    + `<select data-act="th" aria-label="Line weight" title="Line weight"><option value="1" ${m.th === 1 ? 'selected' : ''}>Thin</option><option value="2" ${m.th === 2 ? 'selected' : ''}>Medium</option><option value="4" ${m.th === 4 ? 'selected' : ''}>Thick</option></select><span class="sep"></span>`
    + `<button type="button" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo" ${m.undo.length ? '' : 'disabled'}>${IC('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>')}</button><button type="button" data-act="redo" title="Redo" aria-label="Redo" ${m.redo.length ? '' : 'disabled'}>${IC('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>')}</button>`
    + `<button type="button" data-act="del" title="Delete the selected mark (Del)" aria-label="Delete selected" ${m.sel >= 0 ? '' : 'disabled'}>${IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button>`
    + `<button type="button" class="dl" data-act="pdf" title="Download the iso with your marks and the check sheet" ${on ? '' : 'disabled'}>${IC('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}<span>PDF with comments</span></button>`; }
export async function loadPic(f, mk) { const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  const im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = url; }); const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); mk.addImage(c.toDataURL('image/png'), Math.min(360, c.width), Math.min(360, c.width) * c.height / c.width); }
