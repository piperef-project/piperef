/* PDF markup for the iso checker: pencil, line, arrow, rectangle, ellipse, revision cloud, typewriter text, snapshots and pictures,
   drawn over a pdf.js page in page units, and written back into the PDF with pdf-lib (MIT) as real vector lines and text. */
const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const COLORS = [['#DC2626', 'Red'], ['#2563EB', 'Blue'], ['#16A34A', 'Green'], ['#111827', 'Black'], ['#D97706', 'Orange']];

/* ------------------------------------------------------------ geometry: every shape becomes point lists */
function cloudPts(x1, y1, x2, y2, r) { const a = Math.min(x1, x2), b = Math.min(y1, y2), c = Math.max(x1, x2), d = Math.max(y1, y2), out = [];
  const edge = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (r * 1.6))), ux = (bx - ax) / L || 0, uy = (by - ay) / L || 0, nx = uy, ny = -ux;
    for (let k = 0; k < n; k++) { const sx = ax + (bx - ax) * k / n, sy = ay + (by - ay) * k / n, ex = ax + (bx - ax) * (k + 1) / n, ey = ay + (by - ay) * (k + 1) / n, mx = (sx + ex) / 2, my = (sy + ey) / 2, h = Math.hypot(ex - sx, ey - sy) / 2;
      for (let j = 0; j <= 8; j++) { const t = Math.PI * j / 8; out.push([mx - Math.cos(t) * (ex - sx) / 2 + nx * Math.sin(t) * h * 1.1 * -1 * -1, my - Math.cos(t) * (ey - sy) / 2 + ny * Math.sin(t) * h * 1.1]); } } };
  edge(a, b, c, b); edge(c, b, c, d); edge(c, d, a, d); edge(a, d, a, b); return out; }
function ellPts(x1, y1, x2, y2) { const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = Math.abs(x2 - x1) / 2, ry = Math.abs(y2 - y1) / 2, o = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2; o.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return o; }
export function paths(it) { /* [{pts, closed}] for line work */
  if (it.t === 'pen') return [{pts: it.pts}];
  if (it.t === 'line') return [{pts: [[it.x1, it.y1], [it.x2, it.y2]]}];
  if (it.t === 'arrow') { const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), L = it.w * 5 + 4 * it.w; const h1 = [it.x2 - L * Math.cos(a - .4), it.y2 - L * Math.sin(a - .4)], h2 = [it.x2 - L * Math.cos(a + .4), it.y2 - L * Math.sin(a + .4)];
    return [{pts: [[it.x1, it.y1], [it.x2, it.y2]]}, {pts: [h1, [it.x2, it.y2], h2]}]; }
  if (it.t === 'rect') return [{pts: [[it.x1, it.y1], [it.x2, it.y1], [it.x2, it.y2], [it.x1, it.y2], [it.x1, it.y1]], closed: true}];
  if (it.t === 'ell') return [{pts: ellPts(it.x1, it.y1, it.x2, it.y2), closed: true}];
  if (it.t === 'cloud') return [{pts: cloudPts(it.x1, it.y1, it.x2, it.y2, it.r || it.w * 6), closed: true}];
  return []; }
const d = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('');
const box = it => it.t === 'pen' ? it.pts.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9])
  : it.t === 'text' ? [it.x, it.y, it.x + it.fs * .55 * Math.max(...it.s.split('\n').map(l => l.length), 1), it.y + it.fs * 1.2 * it.s.split('\n').length]
  : [Math.min(it.x1, it.x2), Math.min(it.y1, it.y2), Math.max(it.x1, it.x2), Math.max(it.y1, it.y2)];
const move = (it, dx, dy) => { if (it.t === 'pen') it.pts = it.pts.map(p => [p[0] + dx, p[1] + dy]); else if (it.t === 'text') { it.x += dx; it.y += dy; } else { it.x1 += dx; it.x2 += dx; it.y1 += dy; it.y2 += dy; } };

/* ------------------------------------------------------------ editor on a View (see ichk.js) */
export class Markup {
  constructor(view, opts) { this.v = view; this.o = opts; this.items = []; this.tool = 'pan'; this.color = COLORS[0][0]; this.th = 2; this.sel = -1; this.undo = []; this.redo = [];
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'ik-ov'); this.g = document.createElementNS(NS, 'g'); svg.appendChild(this.g); view.el.insertBefore(svg, view.el.querySelector('.ik-vt')); this.svg = svg;
    view.onT = () => this.place(); view.capture = (e, ph) => this.ptr(e, ph);
    view.el.addEventListener('dblclick', e => { const g = e.target.closest('[data-i]'); if (g && this.items[+g.dataset.i]?.t === 'text') this.editText(+g.dataset.i); });
    this.keys = e => { if (!this.v.el.isConnected) return removeEventListener('keydown', this.keys); if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.sel >= 0) { e.preventDefault(); this.del(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.doRedo() : this.doUndo(); } };
    addEventListener('keydown', this.keys); }
  load(items) { this.items = items || []; this.sel = -1; this.undo = []; this.redo = []; this.draw(); }
  unit() { return Math.max(this.v.W || 800, this.v.H || 600) / 900; }
  setTool(t) { this.tool = t; this.sel = t === 'select' ? this.sel : -1; this.v.el.dataset.tool = t; this.draw(); }
  snap() { this.undo.push(JSON.stringify(this.items)); if (this.undo.length > 60) this.undo.shift(); this.redo = []; }
  changed() { this.draw(); this.o.save(this.items); this.o.onChange && this.o.onChange(); }
  doUndo() { if (!this.undo.length) return; this.redo.push(JSON.stringify(this.items)); this.items = JSON.parse(this.undo.pop()); this.sel = -1; this.changed(); }
  doRedo() { if (!this.redo.length) return; this.undo.push(JSON.stringify(this.items)); this.items = JSON.parse(this.redo.pop()); this.sel = -1; this.changed(); }
  del() { if (this.sel < 0) return; this.snap(); this.items.splice(this.sel, 1); this.sel = -1; this.changed(); }
  clear() { if (!this.items.length) return; this.snap(); this.items = []; this.sel = -1; this.changed(); }
  addImage(src, w, h) { const v = this.v, cw = v.el.clientWidth, ch = v.el.clientHeight, cx = (cw / 2 - v.tx) / v.z, cy = (ch / 2 - v.ty) / v.z; let pw = w / v.z, ph = h / v.z; const k = Math.min(1, (cw * .6 / v.z) / pw, (ch * .6 / v.z) / ph); pw *= k; ph *= k;
    this.snap(); this.items.push({t: 'img', src, x1: cx - pw / 2, y1: cy - ph / 2, x2: cx + pw / 2, y2: cy + ph / 2}); this.sel = this.items.length - 1; this.setTool('select'); this.changed(); }
  place() { const v = this.v; this.g.setAttribute('transform', `translate(${v.tx} ${v.ty}) scale(${v.z})`); this.svg.style.display = v.page ? '' : 'none'; if (this.lz !== v.z && !this.act) this.draw(); }
  pt(e) { const r = this.v.el.getBoundingClientRect(), v = this.v; return [(e.clientX - r.left - v.tx) / v.z, (e.clientY - r.top - v.ty) / v.z]; }
  ptr(e, ph) { const t = this.tool; if (t === 'pan' || !this.v.page) return false; if (e.pointerType === 'touch' && ph === 'down' && this.touches > 0) return false;
    const p = this.pt(e);
    if (ph === 'down') { if (e.button > 0) return false;
      if (t === 'select') { const h = e.target.closest('[data-h]'), g = e.target.closest('[data-i]');
        if (h && this.sel >= 0) { this.snap(); this.act = {k: 'size', p}; return true; }
        if (g) { this.sel = +g.dataset.i; this.snap(); this.act = {k: 'move', p, moved: false}; this.draw(); return true; }
        this.sel = -1; this.draw(); return false; }
      if (t === 'text') { const open = this.v.el.querySelector('.ik-ta'); if (open) open.blur(); else this.newText(p); return true; }
      const w = this.unit() * this.th; this.snap();
      const it = t === 'pen' ? {t, pts: [p], c: this.color, w} : {t, x1: p[0], y1: p[1], x2: p[0], y2: p[1], c: this.color, w, r: t === 'cloud' ? this.unit() * 9 : undefined};
      this.items.push(it); this.act = {k: 'draw', it}; this.draw(); return true; }
    if (!this.act) return true;
    if (ph === 'move') { const a = this.act;
      if (a.k === 'draw') { if (a.it.t === 'pen') { const l = a.it.pts[a.it.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > .6 / this.v.z) a.it.pts.push(p); } else { a.it.x2 = p[0]; a.it.y2 = p[1]; } }
      else if (a.k === 'move') { const it = this.items[this.sel]; move(it, p[0] - a.p[0], p[1] - a.p[1]); a.p = p; a.moved = true; }
      else if (a.k === 'size') { const it = this.items[this.sel]; if (it.t === 'img') { const ar = Math.abs((it.y2 - it.y1) / (it.x2 - it.x1)) || 1; it.x2 = p[0]; it.y2 = it.y1 + (p[0] - it.x1) * ar; } else if (it.t === 'text') { it.fs = Math.max(this.unit() * 4, p[1] - it.y); } else { it.x2 = p[0]; it.y2 = p[1]; } }
      this.draw(); return true; }
    if (ph === 'up') { const a = this.act; this.act = null;
      if (a.k === 'draw') { const b = box(a.it); if (Math.max(b[2] - b[0], b[3] - b[1]) < 3 / this.v.z) { this.items.pop(); this.undo.pop(); this.draw(); return true; } }
      if (a.k === 'move' && !a.moved) { this.undo.pop(); return true; }
      this.changed(); return true; }
    return true; }
  newText(p) { this.editText(-1, p); }
  editText(i, p) { const v = this.v, it = i >= 0 ? this.items[i] : {t: 'text', x: p[0], y: p[1], s: '', c: this.color, fs: this.unit() * 11}; const ta = document.createElement('textarea'); ta.className = 'ik-ta';
    Object.assign(ta.style, {left: (it.x * v.z + v.tx) + 'px', top: (it.y * v.z + v.ty) + 'px', fontSize: Math.max(10, it.fs * v.z) + 'px', color: it.c}); ta.value = it.s; ta.placeholder = 'Type a comment'; v.el.appendChild(ta); ta.focus({preventScroll: true}); setTimeout(() => ta.focus({preventScroll: true}), 0);
    if (i >= 0) { it.hide = true; this.draw(); }
    let done = false; const fin = ok => { if (done) return; done = true; const s = ta.value.replace(/\s+$/, ''); ta.remove(); delete it.hide;
      if (ok && s) { this.snap(); it.s = s; if (i < 0) this.items.push(it); this.changed(); } else if (ok && !s && i >= 0) { this.snap(); this.items.splice(i, 1); this.sel = -1; this.changed(); } else this.draw(); };
    ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') fin(false); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) fin(true); }); ta.addEventListener('blur', () => fin(true)); ta.addEventListener('pointerdown', e => e.stopPropagation()); }
  draw() { const z = this.v.z || 1, hit = 10 / z; let h = '';
    this.items.forEach((it, i) => { if (it.hide) return; const on = i === this.sel;
      if (it.t === 'text') { const L = it.s.split('\n'); h += `<g data-i="${i}"><rect x="${it.x}" y="${it.y}" width="${box(it)[2] - it.x}" height="${box(it)[3] - it.y}" fill="transparent"/><text x="${it.x}" y="${it.y}" fill="${it.c}" font-size="${it.fs}" font-family="Helvetica,Arial,sans-serif">${L.map((l, k) => `<tspan x="${it.x}" y="${it.y + it.fs * (.9 + k * 1.2)}">${esc(l) || ' '}</tspan>`).join('')}</text></g>`; }
      else if (it.t === 'img') h += `<g data-i="${i}"><image href="${it.src}" x="${Math.min(it.x1, it.x2)}" y="${Math.min(it.y1, it.y2)}" width="${Math.abs(it.x2 - it.x1)}" height="${Math.abs(it.y2 - it.y1)}" preserveAspectRatio="none"/><rect x="${Math.min(it.x1, it.x2)}" y="${Math.min(it.y1, it.y2)}" width="${Math.abs(it.x2 - it.x1)}" height="${Math.abs(it.y2 - it.y1)}" fill="none" stroke="#475569" stroke-width="${1 / z}"/></g>`;
      else h += `<g data-i="${i}">${paths(it).map(p => `<path d="${d(p.pts)}" fill="none" stroke="transparent" stroke-width="${hit}" stroke-linecap="round"/><path d="${d(p.pts)}" fill="none" stroke="${it.c}" stroke-width="${it.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>`;
      if (on) { const b = box(it), pd = 4 / z; h += `<rect x="${b[0] - pd}" y="${b[1] - pd}" width="${b[2] - b[0] + 2 * pd}" height="${b[3] - b[1] + 2 * pd}" fill="none" stroke="#1849A9" stroke-width="${1.2 / z}" stroke-dasharray="${5 / z} ${3 / z}" pointer-events="none"/>`;
        if (it.t !== 'pen') { const hx = it.t === 'text' ? b[2] : it.t === 'line' || it.t === 'arrow' ? it.x2 : Math.max(it.x1, it.x2), hy = it.t === 'text' ? b[3] : it.t === 'line' || it.t === 'arrow' ? it.y2 : Math.max(it.y1, it.y2), s = 9 / z;
          h += `<rect data-h="1" x="${hx - s / 2}" y="${hy - s / 2}" width="${s}" height="${s}" fill="#fff" stroke="#1849A9" stroke-width="${1.5 / z}" style="cursor:nwse-resize"/>`; } } });
    this.g.innerHTML = h; this.lz = z; this.place(); this.o.onSel && this.o.onSel(this.sel >= 0); }
}

/* ------------------------------------------------------------ snapshot: drag a box on a View and take that part of the drawing */
export function snapper(view, done) { let a = null, boxEl = null;
  view.capture = (e, ph) => { if (!view.snapOn || !view.page) return false; const r = view.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (ph === 'down') { a = [x, y]; boxEl = document.createElement('div'); boxEl.className = 'ik-snapbox'; view.el.appendChild(boxEl); }
    if (!a) return true;
    const x0 = Math.min(a[0], x), y0 = Math.min(a[1], y), w = Math.abs(x - a[0]), h = Math.abs(y - a[1]); Object.assign(boxEl.style, {left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: h + 'px'});
    if (ph === 'up') { boxEl.remove(); a = null; if (w < 8 || h < 8) return true; const cv = view.cv, k = cv.width / view.el.clientWidth, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(cv, x0 * k, y0 * k, w * k, h * k, 0, 0, c.width, c.height); done(c.toDataURL('image/png'), w, h); }
    return true; }; }

/* ------------------------------------------------------------ write the markup into the PDF */
const ascii = s => String(s ?? '').replace(/[“”″]/g, '"').replace(/[‘’′]/g, "'").replace(/[–—−]/g, '-').replace(/→/g, '->').replace(/×/g, 'x').replace(/•/g, '-').replace(/°/g, ' deg').replace(/[^\x20-\x7E\n]/g, '?');
const rgbOf = (L, hex) => { const n = parseInt(hex.slice(1), 16); return L.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const bytesOf = src => { const b = atob(src.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
/* bytes: original PDF; pdfDoc: the pdf.js document (for page geometry); marks: {page: items}; sheet: optional {title, rows:[[label, text, colour?]]} appended as a last page */
export async function exportPdf(L, bytes, pdfDoc, marks, sheet) {
  const doc = await L.PDFDocument.load(bytes, {ignoreEncryption: true}), font = await doc.embedFont(L.StandardFonts.Helvetica), bold = await doc.embedFont(L.StandardFonts.HelveticaBold), pages = doc.getPages();
  for (const [n, items] of Object.entries(marks || {})) { if (!items || !items.length) continue; const pg = pages[+n - 1]; if (!pg) continue;
    const vp = (await pdfDoc.getPage(+n)).getViewport({scale: 1}), P = (x, y) => vp.convertToPdfPoint(x, y), ang = (x, y) => { const a = P(x, y), b = P(x + 10, y); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
    for (const it of items) {
      if (it.t === 'text') { const lines = ascii(it.s).split('\n'), deg = ang(it.x, it.y); lines.forEach((l, k) => { const q = P(it.x, it.y + it.fs * (.9 + k * 1.2)); if (l) pg.drawText(l, {x: q[0], y: q[1], size: it.fs, font, color: rgbOf(L, it.c), rotate: L.degrees(deg)}); }); }
      else if (it.t === 'img') { const x1 = Math.min(it.x1, it.x2), x2 = Math.max(it.x1, it.x2), y1 = Math.min(it.y1, it.y2), y2 = Math.max(it.y1, it.y2), im = await doc.embedPng(bytesOf(it.src)), o = P(x1, y2);
        pg.drawImage(im, {x: o[0], y: o[1], width: x2 - x1, height: y2 - y1, rotate: L.degrees(ang(x1, y2))}); pg.drawRectangle({x: o[0], y: o[1], width: x2 - x1, height: y2 - y1, borderColor: L.rgb(.28, .33, .41), borderWidth: .5, rotate: L.degrees(ang(x1, y2))}); }
      else for (const p of paths(it)) { const path = p.pts.map((q, i) => { const r = P(q[0], q[1]); return (i ? 'L' : 'M') + r[0].toFixed(2) + ' ' + (-r[1]).toFixed(2); }).join(' ');
        pg.drawSvgPath(path, {x: 0, y: 0, borderColor: rgbOf(L, it.c), borderWidth: it.w, borderLineCap: L.LineCapStyle.Round}); } } }
  if (sheet) { let pg = doc.addPage([595.28, 841.89]), y = 800; const M = 50, W = 495;
    const wrap = (t, f, s, w) => { const out = []; for (const para of ascii(t).split('\n')) { let line = ''; for (const word of para.split(' ')) { const tt = line ? line + ' ' + word : word; if (f.widthOfTextAtSize(tt, s) > w && line) { out.push(line); line = word; } else line = tt; } out.push(line); } return out; };
    const put = (t, f, s, c, ind = 0) => { for (const l of wrap(t, f, s, W - ind)) { if (y < 60) { pg = doc.addPage([595.28, 841.89]); y = 800; } pg.drawText(l, {x: M + ind, y, size: s, font: f, color: c || L.rgb(.06, .09, .16)}); y -= s * 1.35; } };
    put(sheet.title, bold, 15); y -= 4; for (const l of sheet.meta || []) put(l, font, 9.5, L.rgb(.3, .34, .4)); y -= 8;
    for (const sec of sheet.sections) { y -= 6; put(sec.h, bold, 11.5); y -= 2;
      for (const [a, b, col] of sec.rows) { const c = col ? rgbOf(L, col) : null; put(a, bold, 9.5, c); if (b) put(b, font, 9, null, 12); y -= 3; } } }
  return doc.save(); }
