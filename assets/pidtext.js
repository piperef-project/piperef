/* Shared P&ID PDF text reading for P&ID compare and the line list extractor: text runs with positions,
   line-number patterns and the drawing number from the title block. PDF reading by pdf.js (Apache-2.0). */
const V = '20261208c';
let pdfjs = null;
export async function lib() { if (pdfjs) return pdfjs; pdfjs = await import(`./pdfjs/pdf.min.mjs?v=${V}`); pdfjs.GlobalWorkerOptions.workerSrc = new URL(`./pdfjs/pdf.worker.min.mjs?v=${V}`, import.meta.url).href; return pdfjs; }

/* ------------------------------------------------------------ text: read, join into runs, classify */
export const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
export async function readPage(page) {
  const vp = page.getViewport({scale: 1}), tc = await page.getTextContent(), it = [];
  for (const t of tc.items) { if (!t.str || !t.str.trim()) continue;
    const m = mul(vp.transform, t.transform), h = Math.hypot(m[2], m[3]) || 6, n = Math.hypot(m[0], m[1]) || 1, ux = m[0] / n, uy = m[1] / n;
    const w = t.width * (n / (Math.hypot(t.transform[0], t.transform[1]) || 1));
    it.push({s: t.str, x: m[4], y: m[5], w, h, ux, uy}); }
  return {W: vp.width, H: vp.height, runs: joinRuns(it)};
}
export function joinRuns(it) { /* pieces on one baseline and close together become one string */
  /* group by direction, then by baseline: pieces whose baselines are within a third of the text height belong together
     (sorting and sweeping avoids splitting one baseline across two rounding buckets) */
  const byAng = new Map();
  for (const t of it) { let a = Math.round(Math.atan2(t.uy, t.ux) * 180 / Math.PI); if (a <= -180) a += 360; const nx = -t.uy, ny = t.ux;
    (byAng.get(a) || byAng.set(a, []).get(a)).push({...t, off: t.x * nx + t.y * ny, along: t.x * t.ux + t.y * t.uy}); }
  const groups = [];
  for (const arr of byAng.values()) { arr.sort((p, q) => p.off - q.off); let g = null;
    for (const t of arr) { if (g && t.off - g.off0 < Math.max(1.2, Math.min(g.h, t.h) * .35)) g.items.push(t); else { g = {off0: t.off, h: t.h, items: [t]}; groups.push(g); } } }
  const runs = [];
  for (const G of groups) { const g = G.items; g.sort((p, q) => p.along - q.along); let cur = null;
    for (const t of g) { if (cur && t.along - cur.end < t.h * .9) { cur.s += (t.along - cur.end > t.h * .18 && !/\s$/.test(cur.s) ? ' ' : '') + t.s; cur.end = Math.max(cur.end, t.along + t.w); cur.pieces.push(t); }
      else { cur && runs.push(cur); cur = {s: t.s, end: t.along + t.w, pieces: [t], h: t.h, ux: t.ux, uy: t.uy, x: t.x, y: t.y}; } }
    cur && runs.push(cur); }
  return runs.map(r => { const xs = [], ys = []; for (const p of r.pieces) { const hx = r.uy * p.h, hy = -r.ux * p.h; [[p.x, p.y], [p.x + r.ux * p.w, p.y + r.uy * p.w], [p.x + hx, p.y + hy], [p.x + r.ux * p.w + hx, p.y + r.uy * p.w + hy]].forEach(([x, y]) => { xs.push(x); ys.push(y); }); }
    const b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return {s: r.s.replace(/\s+/g, ' ').trim(), h: r.h, b, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2}; }).filter(r => r.s);
}
export const U = s => s.toUpperCase().replace(/[“”″]|’’|''/g, '"').replace(/[‐‑‒–—−]/g, '-').replace(/\s+/g, ' ').trim();
export const LINE1 = /(?:^|[^A-Z0-9])((?:\d{1,2}(?:[-\s]\d\/\d)?|\d\/\d|\d{2,4}(?:\.\d)?)\s*(?:"|''|IN|NB|MM)?\s*[-_ ]\s*([A-Z]{1,4})\s*[-_ ]\s*(\d{3,6}[A-Z]?)\s*[-_ ]\s*([A-Z0-9]{2,8})(?:\s*[-_ ]\s*([A-Z]{1,4}))?)(?![A-Z0-9])/;
export const LINE2 = /(?:^|[^A-Z0-9])(([A-Z]{1,4})\s*-\s*(\d{3,6}[A-Z]?)\s*-\s*(\d{1,2}(?:\.\d)?\s*"|\d{2,4})\s*-\s*([A-Z0-9]{2,8})(?:\s*-\s*([A-Z]{1,4}))?)(?![A-Z0-9])/;
export function dwgNo(runs, W, H) { /* drawing number: a coded string in the title block, near a DWG / DRAWING label */
  const labels = runs.filter(r => /\b(DWG|DRAWING|DRG|DOC(UMENT)?)\b/i.test(r.s)); let best = null, bs = -1;
  for (const r of runs) { const u = U(r.s).replace(/^(?:DWG|DRAWING|DRG|DOC)\.?\s*(?:NO|NUMBER)?\.?\s*:?\s*/, '');
    const m = /^[A-Z0-9]{1,8}(?:[-_.][A-Z0-9&]{1,10}){2,7}$/.exec(u); if (!m || !/\d/.test(u) || LINE1.test(u) || LINE2.test(u)) continue;
    let s = r.h / 4; if (r.cx > W * .55 && r.cy > H * .6) s += 3; if (/PID|P&ID|PFD|UFD|-PI-|-PD-/.test(u)) s += 3;
    if (labels.some(l => Math.hypot(l.cx - r.cx, l.cy - r.cy) < 90 && l !== r)) s += 4; if (s > bs) { bs = s; best = u; } }
  return bs >= 3 ? best : null;
}

