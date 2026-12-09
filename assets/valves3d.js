/* Valves in 3D: how gate, globe, swing check, lift check, ball, plug and butterfly valves work.
   One engine (views, flow, labels, exploded view, zoom, tour) and one model per valve. Generic flanged valves, simplified, not to scale.
   Used by the "How it works" pages. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

export const VALVES = [
  {key: 'gv3d', id: 'gate', name: 'Gate valve', page: 'gate-valve-3d.html'},
  {key: 'glv3d', id: 'globe', name: 'Globe valve', page: 'globe-valve-3d.html'},
  {key: 'scv3d', id: 'swing', name: 'Swing check valve', page: 'swing-check-valve-3d.html'},
  {key: 'lcv3d', id: 'lift', name: 'Lift check valve', page: 'lift-check-valve-3d.html'},
  {key: 'bv3d', id: 'ball', name: 'Ball valve', page: 'ball-valve-3d.html'},
  {key: 'pv3d', id: 'plug', name: 'Plug valve', page: 'plug-valve-3d.html'},
  {key: 'bfv3d', id: 'bfy', name: 'Butterfly valve', page: 'butterfly-valve-3d.html'}];
/* other How it works models, shown in the switcher */
const MORE = [{key: 'cp3d', id: 'pump', name: 'Centrifugal pump', page: 'centrifugal-pump-3d.html'}, {key: 'jp3d', id: 'jet', name: 'Jet pump (eductor)', page: 'jet-pump-3d.html'}, {key: 'rp3d', id: 'piston', name: 'Piston pump (triplex)', page: 'piston-pump-3d.html'}, {key: 'pc3d', id: 'pcp', name: 'Progressive cavity pump', page: 'progressive-cavity-pump-3d.html'}];
const HX = [{key: 'hx3d', id: 'stx', name: 'Shell and tube', page: 'shell-and-tube-heat-exchanger-3d.html'}, {key: 'ac3d', id: 'acx', name: 'Air cooled (fin fan)', page: 'air-cooled-heat-exchanger-3d.html'}];

/* the switcher above each model: valves in one row, pumps in another */
function switcher(cur, onSwitch) { const pill = v => v.id === cur ? `<span class="on" aria-current="page" style="height:32px;display:inline-flex;align-items:center;padding:0 12px;border-radius:99px;font-size:13px;font-weight:650">${v.name}</span>` : onSwitch ? `<button type="button" data-sw="${v.id}">${v.name}</button>` : `<a href="${v.page}">${v.name}</a>`;
  return `<nav class="v3-sw" aria-label="How it works in 3D"><div class="v3-row"><span class="v3-rl">Valves</span>${VALVES.map(pill).join('')}</div><div class="v3-row"><span class="v3-rl">Pumps</span>${MORE.map(pill).join('')}</div><div class="v3-row"><span class="v3-rl">Heat exchangers</span>${HX.map(pill).join('')}</div></nav>`; }
/* ============================================================ styles */
function css() { if (document.getElementById('v3d-css')) return; const st = document.createElement('style'); st.id = 'v3d-css'; st.textContent = `
.v3d{--gv-stage:radial-gradient(120% 90% at 50% 12%,#FFFFFF 0%,#EEF2F7 62%,#DFE6EF 100%)}
:root[data-theme=dark] .v3d{--gv-stage:radial-gradient(120% 90% at 50% 12%,#1E2633 0%,#121822 70%,#0B1018 100%)}
.v3d [hidden]{display:none!important}
.v3d .v3-sw{display:grid;gap:8px;margin:12px 0 0}.v3d .v3-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.v3d .v3-rl{width:58px;flex:none;font-size:12px;font-weight:700;color:var(--muted)}
@media (max-width:560px){.v3d .v3-rl{width:100%}}
.v3d .v3-sw a,.v3d .v3-sw button{height:32px;display:inline-flex;align-items:center;padding:0 12px;border:1px solid var(--rule-strong);border-radius:99px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13px;font-weight:650;text-decoration:none;cursor:pointer;white-space:nowrap}
.v3d .v3-sw a:hover,.v3d .v3-sw button:hover{border-color:var(--accent)}.v3d .v3-sw .on{background:var(--accent);border-color:var(--accent);color:#fff}
.v3d .gv-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start;margin-top:12px}
.v3d .gv-sw{position:relative;min-width:0}
.v3d .gv-stage{position:relative;height:min(72vh,720px);min-height:420px;border:1px solid var(--rule);border-radius:16px;overflow:hidden;background:var(--gv-stage);touch-action:none}
.v3d .gv-stage canvas{display:block;width:100%;height:100%}
.v3d .gv-tour{position:absolute;left:12px;right:12px;top:12px;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--rule);border-radius:12px;background:color-mix(in srgb,var(--sheet) 92%,transparent);backdrop-filter:blur(6px);z-index:4;box-shadow:0 4px 18px rgba(15,27,45,.08)}
.v3d .gv-tour .t{flex:1;min-width:0}.v3d .gv-tour b{display:block;font-size:15px;margin-bottom:2px}.v3d .gv-tour p{margin:0;font-size:13.5px;line-height:1.45;color:var(--ink-2)}
.v3d .gv-tour .n{font-size:12px;font-weight:700;color:var(--accent);white-space:nowrap}
.v3d .gv-tour .nav{display:flex;gap:6px;flex:none}
.v3d .gv-b{height:36px;padding:0 12px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.v3d .gv-b:hover{border-color:var(--accent)}.v3d .gv-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
.v3d .gv-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.v3d button:focus-visible,.v3d input:focus-visible,.v3d a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.v3d .gv-hint{position:absolute;left:12px;bottom:10px;font-size:12px;color:var(--muted);z-index:2;pointer-events:none}
.v3d .gv-state{position:absolute;right:12px;bottom:10px;z-index:2;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:99px;background:var(--sheet);border:1px solid var(--rule)}
.v3d .gv-state.c{color:#B42318}.v3d .gv-state.o{color:#147A4A}.v3d .gv-state.m{color:#9A5B06}
.v3d .gv-zoom{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px;border:1px solid var(--rule);border-radius:12px;background:color-mix(in srgb,var(--sheet) 92%,transparent)}
.v3d .gv-zoom button{width:32px;height:32px;border:1px solid var(--rule-strong);border-radius:8px;background:var(--sheet);color:var(--ink);font:700 18px/1 system-ui,sans-serif;cursor:pointer}
.v3d .gv-zt{width:32px;height:150px;position:relative}
.v3d .gv-zt input[type=range]{position:absolute;left:50%;top:50%;width:150px;margin:0;transform:translate(-50%,-50%) rotate(-90deg);-webkit-appearance:none;appearance:none;height:6px;border-radius:99px;background:var(--rule-strong);cursor:pointer}
.v3d .gv-zt input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--accent);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)}
.v3d .gv-zt input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--accent);border:2px solid #fff}
.v3d .gv-lbls{position:absolute;inset:0;pointer-events:none;z-index:2}
.v3d .gv-lbl{position:absolute;transform:translate(-50%,-50%);font-size:12px;font-weight:700;white-space:nowrap;padding:3px 8px;border-radius:99px;background:var(--sheet);color:var(--ink);border:1px solid var(--rule-strong);box-shadow:0 2px 8px rgba(15,27,45,.12);pointer-events:auto;cursor:pointer}
.v3d .gv-lbl.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.v3d .gv-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.v3d .gv-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:12px 14px}
.v3d .gv-card h3{font-size:14px;margin:0 0 8px;color:var(--ink-2)}
.v3d .gv-seg{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--rule-strong);border-radius:10px;overflow:hidden}
.v3d .gv-seg button{height:36px;border:0;background:var(--sheet);font:inherit;font-size:13.5px;font-weight:650;color:var(--ink-2);cursor:pointer}
.v3d .gv-seg button+button{border-left:1px solid var(--rule)}.v3d .gv-seg button.on{background:var(--accent);color:#fff}
.v3d input[type=range]{width:100%;accent-color:var(--accent)}
.v3d .gv-rl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:-2px}
.v3d .gv-row{display:flex;gap:6px;margin-top:8px}.v3d .gv-row .gv-b{flex:1}
.v3d .gv-chk{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px}.v3d .gv-chk label{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
.v3d .gv-read{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.v3d .gv-read div{border:1px solid var(--rule);border-radius:10px;padding:7px 10px}.v3d .gv-read span{display:block;font-size:11.5px;color:var(--muted)}.v3d .gv-read b{font-size:18px}
.v3d .gv-warn{margin-top:10px;padding:8px 10px;border-radius:10px;font-size:13px;line-height:1.45}
.v3d .gv-warn.warn{background:#FFF7E6;border:1px solid #F3D9A8;color:#7A4B00}.v3d .gv-warn.tip{background:#EEF4FF;border:1px solid #C9D8F6;color:#1E3A72}
:root[data-theme=dark] .v3d .gv-warn.warn{background:#2B2210;border-color:#5C4817;color:#F3D9A8}:root[data-theme=dark] .v3d .gv-warn.tip{background:#14213A;border-color:#2A3F66;color:#C9D8F6}
.v3d .gv-info h3{color:var(--ink);font-size:16px;margin:0 0 6px}.v3d .gv-info p{margin:0 0 8px;font-size:13.5px;line-height:1.5;color:var(--ink-2)}
.v3d .gv-info dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:13px}.v3d .gv-info dt{color:var(--muted)}.v3d .gv-info dd{margin:0}
.v3d .gv-parts{display:flex;flex-wrap:wrap;gap:6px}.v3d .gv-parts button{height:30px;padding:0 10px;border:1px solid var(--rule-strong);border-radius:99px;background:var(--sheet);color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
.v3d .gv-parts button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.v3d .gv-fallback{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:30px;color:var(--ink-2)}
@media (max-width:980px){.v3d .gv-wrap{grid-template-columns:minmax(0,1fr)}.v3d .gv-stage{height:62vh;min-height:380px}}
@media (max-width:560px){.v3d .gv-tour{position:static;margin-bottom:8px;box-shadow:none;background:var(--sheet);flex-wrap:wrap}.v3d .gv-tour .nav{width:100%}.v3d .gv-tour .nav .gv-b{flex:1}.v3d .gv-tour p{font-size:13px}.v3d .gv-zt{height:110px}.v3d .gv-zt input[type=range]{width:110px}}
`; document.head.appendChild(st); }

/* ============================================================ geometry helpers */
const BORE = .78;
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const ring = (ri, ro, y0, y1, seg = 64) => lathe([[ri, y0], [ro, y0], [ro, y1], [ri, y1], [ri, y0]], seg);
const alongX = g => g.rotateZ(-Math.PI / 2); /* lathe axis Y → X */
const outline = (o, path) => { if (o[0] === 'r') { const [, w, d] = o; path.moveTo(-w / 2, -d / 2); path.lineTo(w / 2, -d / 2); path.lineTo(w / 2, d / 2); path.lineTo(-w / 2, d / 2); path.lineTo(-w / 2, -d / 2); return path; }
  const [, a, b = a] = o; path.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0); return path; };
/* flat plate between heights y0 and y1; outlines ['c', r], ['e', rx, rz] or ['r', w(x), d(z)] */
function plate(out, hole, y0, y1) { const sh = outline(out, new THREE.Shape()); if (hole) sh.holes.push(outline(hole, new THREE.Path()));
  return new THREE.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false, curveSegments: 48}).rotateX(-Math.PI / 2).translate(0, y0, 0); }
/* pipe end with a raised-face flange, from xi (body side) to xo (flange face), on the +x side; mirror for -x */
function flangedEnd(xi, xo, {bore = BORE, od = 1.0, fr = 1.42} = {}) { const hub = Math.max(xi + .02, xo - .42), f0 = xo - .3;
  const pts = [[bore, xi], [od, xi], [od, hub], [od + .06, f0], [fr, f0], [fr, xo - .04], [od + .02, xo - .04], [od + .02, xo], [bore, xo], [bore, xi]];
  return alongX(lathe(pts)); }

/* closed body walls. The pipe openings are round (radius OPEN, about the x axis), so the pipe end always covers them: no gaps */
const OPEN = .82;
/* triangles from a grid of points; faces turned so they point along ref(p) */
function gridGeo(rows, ref) { const pos = [], idx = [], R = rows.length, C = rows[0].length;
  for (const r of rows) for (const q of r) pos.push(q[0], q[1], q[2]);
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c2 = a + C, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  return orient(pos, idx, ref); }
function orient(pos, idx, ref) { let sum = 0; const P = k => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]];
  for (let t = 0; t < idx.length; t += 3) { const A = P(idx[t]), B = P(idx[t + 1]), C = P(idx[t + 2]);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3], r = ref(m); sum += n[0] * r[0] + n[1] * r[1] + n[2] * r[2]; }
  if (sum < 0) for (let t = 0; t < idx.length; t += 3) { const x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; }
const span = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
/* elliptic wall (inner semi-axes rx, rz; thickness t) from y0 to y1, with round openings on +x and -x */
function cavity(c, g, rx, rz, t, y0, y1, part) { const M = c.M, add = geo => c.add(g, geo, M.body, part, true);
  const ys = [...new Set([...span(y0, y1, 64), -OPEN, OPEN, ...span(-OPEN, OPEN, 40)].map(y => +y.toFixed(5)))].filter(y => y >= y0 && y <= y1).sort((p, q) => p - q);
  const fa = (b, y) => { const zh = Math.abs(y) < OPEN ? Math.sqrt(OPEN * OPEN - y * y) : 0; return Math.asin(Math.min(.999, zh / b)); };
  const sides = [[rx, rz, -1], [rx + t, rz + t, 1]];
  for (const [a, b, out] of sides) for (const half of [0, 1]) {
    const rows = ys.map(y => { const f = fa(b, y), p0 = half ? Math.PI + f : f, p1 = half ? 2 * Math.PI - f : Math.PI - f; return span(p0, p1, 48).map(ph => [a * Math.cos(ph), y, b * Math.sin(ph)]); });
    add(gridGeo(rows, m => [out * m[0] / (a * a), 0, out * m[2] / (b * b)])); }
  /* rims round the openings */
  for (const sx of [1, -1]) for (const half of [0, 1]) { const ry = ys.filter(y => Math.abs(y) <= OPEN);
    const ed = (a, b, y) => { const f = fa(b, y), ph = half ? (sx > 0 ? 2 * Math.PI - f : Math.PI + f) : (sx > 0 ? f : Math.PI - f); return [a * Math.cos(ph), y, b * Math.sin(ph)]; };
    add(gridGeo(ry.map(y => [ed(rx, rz, y), ed(rx + t, rz + t, y)]), m => [0, -m[1], -m[2]])); }
  /* top and bottom edges */
  for (const [y, d] of [[y0, -1], [y1, 1]]) { const rows = [rx, rx + t].map((a, k) => { const b = k ? rz + t : rz; return span(0, 2 * Math.PI, 96).map(ph => [a * Math.cos(ph), y, b * Math.sin(ph)]); });
    add(gridGeo(rows, () => [0, d, 0])); } }
/* a flat plate cut to fit inside a round body: rectangle [a0,a1]x[b0,b1] trimmed by a circle of radius r (centre 0,0); returns a convex outline */
function fitShape(a0, a1, b0, b1, r) { const pts = [], inR = (a, b) => a >= a0 - 1e-6 && a <= a1 + 1e-6 && b >= b0 - 1e-6 && b <= b1 + 1e-6, inC = (a, b) => a * a + b * b <= r * r + 1e-9;
  for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) if (inC(a, b)) pts.push([a, b]);
  for (const a of [a0, a1]) if (Math.abs(a) <= r) { const h = Math.sqrt(r * r - a * a); for (const b of [h, -h]) if (inR(a, b)) pts.push([a, b]); }
  for (const b of [b0, b1]) if (Math.abs(b) <= r) { const h = Math.sqrt(r * r - b * b); for (const a of [h, -h]) if (inR(a, b)) pts.push([a, b]); }
  for (let i = 0; i < 360; i++) { const q = i / 360 * Math.PI * 2, a = r * Math.cos(q), b = r * Math.sin(q); if (inR(a, b)) pts.push([a, b]); }
  const ca = pts.reduce((s, p) => s + p[0], 0) / pts.length, cb = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  pts.sort((p, q) => Math.atan2(p[1] - cb, p[0] - ca) - Math.atan2(q[1] - cb, q[0] - ca));
  const sh = new THREE.Shape(); pts.forEach(([a, b], i) => i ? sh.lineTo(a, b) : sh.moveTo(a, b)); sh.closePath(); return sh; }
/* inside wall of a globe-pattern body (S-shaped partition and seat deck), every piece trimmed to the round body (inner radius RI) */
function globeWall(c, g, RI, SEATY, holeR) { const M = c.M, R = RI + .04, add = geo => c.add(g, geo, M.body, 'body', true);
  const flat = (x0, x1, y0, y1, hole) => { const ym = Math.min(Math.abs(y0), Math.abs(y1)), sh = fitShape(x0, x1, -1.3, 1.3, Math.sqrt(R * R - ym * ym));
    if (hole) sh.holes.push(new THREE.Path().absarc(0, 0, hole, 0, Math.PI * 2, true));
    add(new THREE.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false, curveSegments: 48}).rotateX(-Math.PI / 2).translate(0, y0, 0)); };
  const wall = (x0, x1, y0, y1) => { const xm = Math.min(Math.abs(x0), Math.abs(x1)), sh = fitShape(-1.3, 1.3, y0, y1, Math.sqrt(R * R - xm * xm));
    add(new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: false}).rotateY(Math.PI / 2).translate(x0, 0, 0)); };
  flat(-1.125, -.55, .78, .86); wall(-.59, -.51, SEATY - .04, .86); wall(.51, .59, -.86, SEATY + .04); flat(.55, 1.125, -.86, -.78); flat(-.55, .55, SEATY - .08, SEATY, holeR); }
/* spherical body (outer RS, inner RI) with a round neck of radius rn on top and round pipe openings on +x and -x */
function sphereShell(c, g, RS, RI, rn, part) { const M = c.M, add = geo => c.add(g, geo, M.body, part, true), top = Math.sqrt(RS * RS - rn * rn), ti = Math.sqrt(RI * RI - rn * rn);
  for (const [R, yt, out] of [[RS, top, 1], [RI, ti, -1]]) { const cx = Math.sqrt(R * R - OPEN * OPEN);
    const xs = [...new Set([...span(-cx, cx, 96), -rn, rn].map(x => +x.toFixed(5)))].sort((p, q) => p - q);
    const rows = xs.map(x => { const rho = Math.sqrt(Math.max(1e-9, R * R - x * x)), te = Math.acos(Math.min(1, yt / rho)); return span(te, 2 * Math.PI - te, 96).map(th => [x, rho * Math.cos(th), rho * Math.sin(th)]); });
    add(gridGeo(rows, m => [out * m[0], out * m[1], out * m[2]])); }
  /* rims: the neck and the two pipe openings */
  add(lathe([[rn, top], [rn, ti]], 96));
  for (const sx of [1, -1]) { const geo = alongX(lathe([[OPEN, Math.sqrt(RS * RS - OPEN * OPEN)], [OPEN, Math.sqrt(RI * RI - OPEN * OPEN)]], 96)); if (sx < 0) geo.rotateY(Math.PI); add(geo); }
  return top; }

/* ============================================================ engine */
export function mountValve(P, id, opts = {}) {
  const def = DEFS[id]; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const mode = def.mode; /* stem | quarter | check */
  const posCard = mode === 'check'
    ? `<div class="gv-card"><h3>Flow in the line</h3><div class="gv-seg" role="group" aria-label="Flow in the line"><button type="button" data-dir="1">Forward</button><button type="button" data-dir="0">Stopped</button><button type="button" data-dir="-1">Reverse</button></div>
       <div class="gv-read"><div><span>Flow area</span><b id="gvArea">0%</b></div><div><span>${def.read2Label}</span><b id="gvRise">0%</b></div></div><div class="gv-warn" id="gvWarn" hidden></div></div>`
    : `<div class="gv-card"><h3>${def.posTitle}</h3><input type="range" id="gvOpen" min="0" max="100" value="100" aria-label="${def.posTitle} in percent open">
       <div class="gv-rl"><span>Closed</span><span id="gvOpenV">100% open</span><span>Open</span></div>
       <div class="gv-row"><button type="button" class="gv-b" id="gvClose">Close</button><button type="button" class="gv-b" id="gvOpenB">Open</button><button type="button" class="gv-b pri" id="gvCycle"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Play</button></div>
       <div class="gv-read"><div><span>Flow area</span><b id="gvArea">100%</b></div><div><span>${def.read2Label}</span><b id="gvRise"></b></div></div><div class="gv-warn" id="gvWarn" hidden></div></div>`;
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher(id, opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">${posCard}
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a ${def.name.toLowerCase()} works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Materials shown are typical, not a specification.</p>`;
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above still explain how the valve works.</div>'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
  const HOME = {pos: new THREE.Vector3(...def.cam.home[0]), tgt: new THREE.Vector3(...def.cam.home[1])}, EXCAM = {pos: new THREE.Vector3(...def.cam.ex[0]), tgt: new THREE.Vector3(...def.cam.ex[1])};
  camera.position.copy(HOME.pos);
  let controls = null; const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true; stage.prepend(renderer.domElement);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 4, maxDistance: 34, autoRotateSpeed: .8}); controls.target.copy(HOME.tgt); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {body: mk(0x5B6B7F), bonnet: mk(0x5B6B7F), yoke: mk(0x4A5A6E), trim: mk(0xC9CED6, {m: .85, r: .22}), seat: mk(0xD9B44A, {m: .8, r: .25}),
    stem: mk(0xD5DAE1, {m: .9, r: .18}), bolt: mk(0x2E3440, {m: .6, r: .5}), gasket: mk(0x23272F, {m: .2, r: .7}), packing: mk(0x3B3F46, {m: .1, r: .9}), nut: mk(0xB8873B, {m: .8, r: .3}),
    wheel: mk(0xB4232A, {m: .35, r: .45}), thread: mk(0x9AA3AE, {m: .9, r: .3}), ptfe: mk(0xEDEBE4, {m: 0, r: .6}), liner: mk(0x1F2328, {m: 0, r: .85}), spring: mk(0x8C939D, {m: .9, r: .3}), dark: mk(0x2B2F36, {m: .3, r: .6}), trimCut: mk(0xB4BCC7, {m: .85, r: .25})};
  const CUTM = new Set([M.body, M.bonnet, M.gasket, M.packing, M.seat, M.ptfe, M.liner, M.trimCut]), XRM = new Set([...CUTM, M.yoke].filter(m => m !== M.trimCut));
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const reg = (m, part, mat) => { m.userData.part = part; m.userData.base = mat; meshes.push(m); return m; };
  const ctx = {THREE, M, BORE, ring, lathe, plate, alongX, flangedEnd,
    grp(pid) { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; },
    /* a solid part; cut = shows an orange cut face in the cut-away */
    add(g, geo, mat, part, cutable, pos) { const m = reg(new THREE.Mesh(geo, mat), part, mat); if (pos) m.position.set(...pos); g.add(m);
      if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; },
    holes(g, x, part, rb = 1.21, n = 8) { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; ctx.add(g, new THREE.CylinderGeometry(.07, .07, .3, 16).rotateZ(Math.PI / 2), M.bolt, part, false, [x, Math.sin(a) * rb, Math.cos(a) * rb]); } },
    studs(g, part, r, y0, y1, n = 8, rs = .045) { for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      ctx.add(g, new THREE.CylinderGeometry(rs, rs, y1 - y0, 12), M.bolt, part, false, [x, (y0 + y1) / 2, z]);
      for (const y of [y0 + .05, y1 - .05]) ctx.add(g, new THREE.CylinderGeometry(rs * 1.9, rs * 1.9, .09, 6), M.bolt, part, false, [x, y, z]); } }};
  const live = def.build(ctx); /* returns the moving pieces for def.update and the explode offsets */
  for (const [k, v] of Object.entries(live.ex || {})) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- flow along a path */
  const F = def.flow, PTS = F.path.map(([x, y]) => new THREE.Vector3(x, y, 0)), RAD = F.path.map((p, i) => Array.isArray(F.r) ? F.r[i] : F.r);
  const cum = [0]; for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + PTS[i].distanceTo(PTS[i - 1])); const L = cum[cum.length - 1];
  const stopS = (() => { let best = 0, bd = 1e9; for (let s = 0; s <= L; s += .01) { const p = at(s).p, d = Math.hypot(p.x - F.stop[0], p.y - F.stop[1]); if (d < bd) { bd = d; best = s; } } return best; })();
  function at(s) { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const s0 = cum[i - 1], s1 = cum[i], f = s1 > s0 ? Math.min(1, Math.max(0, (s - s0) / (s1 - s0))) : 0;
    const a = PTS[i - 1], b = PTS[i]; return {p: new THREE.Vector3().lerpVectors(a, b, f), tx: (b.x - a.x) / (s1 - s0 || 1), ty: (b.y - a.y) / (s1 - s0 || 1), r: RAD[i - 1] + (RAD[i] - RAD[i - 1]) * f}; }
  const NP = 1000, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3), ps = new Float32Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), pk = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const flow = new THREE.Points(flowGeo, new THREE.PointsMaterial({size: .1, map: dot, vertexColors: true, transparent: true, depthWrite: false})); scene.add(flow);
  const lat = i => { let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > .82); pu[i] = u; pv[i] = v; pk[i] = .8 + Math.random() * .4; };
  for (let i = 0; i < NP; i++) { lat(i); ps[i] = Math.random() * L; }
  /* see-through pipe either side */
  const stubs = new THREE.Group(); scene.add(stubs);
  for (const [x0, x1] of F.stubs) { const m = new THREE.Mesh(alongX(ring(BORE, BORE + .05, 0, x1 - x0, 48)), new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide})); m.geometry.translate(x0, 0, 0); stubs.add(m); }
  const AREA = Array.from({length: 101}, (_, i) => { let a = 0, n = 0; for (let u = -1; u <= 1; u += .05) for (let v = -1; v <= 1; v += .05) { if (u * u + v * v > 1) continue; n++; if (F.pass(i / 100, u, v)) a++; } return a / n; });

  /* ---------------- state */
  const S = {open: def.start ?? 1, openT: def.start ?? 1, ex: 0, exT: 0, view: 'cut', flow: true, lbl: false, spin: false, sel: null, step: 0, cycle: false, slow: false, dir: 1, goal: 'home'};
  let need = 3, camGo = false, visible = true, last = performance.now();
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = c && (CUTM.has(m) || m === M.bolt) ? [cut] : []; m.side = THREE.FrontSide; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : .16) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  const pct = v => Math.round(v * 100) + '%';
  function ui() { const o = Math.round(S.open * 100);
    if (mode !== 'check') { $('#gvOpen').value = Math.round(S.openT * 100); $('#gvOpenV').textContent = `${Math.round(S.openT * 100)}% open`; }
    else P.querySelectorAll('[data-dir]').forEach(b => b.classList.toggle('on', +b.dataset.dir === S.dir));
    $('#gvArea').textContent = pct(AREA[o]); $('#gvRise').textContent = def.read2(S.open);
    const n = def.note(S.open, S), w = $('#gvWarn'); w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); const lab = def.state ? def.state(S.open, S) : null;
    st.textContent = lab || (o <= 1 ? 'Closed: no flow' : o >= 99 ? 'Fully open' : `Part open (${o}%)`); st.className = 'gv-state ' + (o <= 1 ? 'c' : o >= 99 ? 'o' : 'm');
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const box = $('#gvInfo'); if (!k) { box.innerHTML = `<h3>Tap a part</h3><p>Tap the valve or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; box.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.cycle = false; S.slow = !!s.slow; if ('dir' in s) S.dir = s.dir; if ('open' in s) S.openT = s.open; if (mode === 'check') S.openT = S.dir === 1 ? 1 : 0;
    S.goal = s.ex ? 'ex' : 'home'; camGo = true; if ('sel' in s) info(s.sel); const cb = $('#gvCycle'); if (cb) cb.lastChild.textContent = 'Play'; applyView(); ui(); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } v3.set(...def.anchors[k]); parts[k].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  const ZMIN = 4, ZMAX = 34, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    if (mode === 'check') S.openT = S.dir === 1 ? 1 : 0;
    if (S.cycle && Math.abs(S.open - S.openT) < .001) S.openT = S.openT > .5 ? 0 : 1;
    const sp = mode === 'check' ? (S.openT > S.open ? .9 : 2.4) : (S.slow ? .22 : mode === 'quarter' ? .6 : .5), d = S.openT - S.open;
    if (Math.abs(d) > .0005) { S.open += Math.sign(d) * Math.min(Math.abs(d), sp * dt); ui(); need = 2; } else if (S.slow) S.slow = false;
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex);
    for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); }
    def.update(live, S.open, e);
    if (camGo && controls) { const goal = S.goal === 'ex' ? EXCAM : HOME; camera.position.lerp(goal.pos, Math.min(1, dt * 2.5)); controls.target.lerp(goal.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(goal.pos) < .05) camGo = false; need = 2; }
    flow.visible = S.flow && S.ex < .05; stubs.visible = flow.visible;
    if (flow.visible) moveFlow(dt);
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  function moveFlow(dt) { const o = S.open, A = AREA[Math.round(o * 100)], boost = 1 + (A > 0 ? Math.min(3, (1 - A) / Math.max(A, .08)) : 0);
    const dir = mode === 'check' ? S.dir : 1, gap = F.gap ?? .08;
    for (let i = 0; i < NP; i++) { let s = ps[i]; const ok = F.pass(o, pu[i], pv[i]); let held = false;
      if (dir !== 0) { let v = 1.3 * pk[i] * dt; if (ok && Math.abs(s - stopS) < .7) v *= boost;
        if (dir > 0) { const hold = stopS - gap - (pk[i] - .8) * .9;
          if (!ok && s <= stopS - gap + .001 && s + v >= hold) { s = Math.max(s, hold); held = true; if (A > 0 && Math.random() < dt * .6) { lat(i); s = Math.random() * .5; held = false; } }
          else { if (!ok && s > stopS - gap && s < stopS + .35) { lat(i); s = 0; } s += v; }
          if (s > L) { lat(i); s = A > 0 ? 0 : Math.random() * Math.max(.1, stopS - gap); } }
        else { const hold = stopS + gap + (pk[i] - .8) * .9;
          if (!ok && s >= stopS + gap - .001 && s - v <= hold) { s = Math.min(s, hold); held = true; if (A > 0 && Math.random() < dt * .6) { lat(i); s = L - Math.random() * .5; held = false; } }
          else { if (!ok && s < stopS + gap && s > stopS - .35) { lat(i); s = L; } s -= v; }
          if (s < 0) { lat(i); s = A > 0 ? L : stopS + gap + Math.random() * Math.max(.1, L - stopS - gap); } } }
      else held = !ok;
      ps[i] = s; const q = at(s), r = q.r * .95; pos[i * 3] = q.p.x - q.ty * r * pv[i]; pos[i * 3 + 1] = q.p.y + q.tx * r * pv[i]; pos[i * 3 + 2] = r * pu[i];
      if (held || dir === 0) { col[i * 3] = .1; col[i * 3 + 1] = .28; col[i * 3 + 2] = .62; } else { col[i * 3] = .2; col[i * 3 + 1] = .55; col[i * 3 + 2] = .98; } }
    flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true; need = Math.max(need, 1); }
  function resize() { if (!renderer) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 560 ? 48 : 38; camera.updateProjectionMatrix(); need = 3; }
  let ro = null, io = null;
  if (renderer) { renderer.setAnimationLoop(frame); ro = new ResizeObserver(resize); ro.observe(stage); resize();
    io = new IntersectionObserver(es => { visible = es[0].isIntersecting; need = 3; }); io.observe(stage);
    controls.addEventListener('start', () => { camGo = false; }); controls.addEventListener('change', () => { need = Math.max(need, 2); });
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
    on(renderer.domElement, 'pointerdown', e => { down = [e.clientX, e.clientY]; });
    on(renderer.domElement, 'pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = renderer.domElement.getBoundingClientRect();
      ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.userData.part && !h.object.userData.cap && h.object.visible && !(S.view === 'cut' && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt) && h.point.z > .001));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base) && h.object.userData.base !== M.bolt) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  const openIn = $('#gvOpen');
  if (openIn) on(openIn, 'input', e => { S.cycle = false; S.slow = false; S.openT = e.target.value / 100; S.open = S.openT; const cb = $('#gvCycle'); cb.lastChild.textContent = 'Play'; ui(); need = 3; });
  on($('#gvEx'), 'input', e => { S.exT = e.target.value / 100; S.goal = S.exT > .3 ? 'ex' : 'home'; camGo = true; need = 3; });
  on($('#gvZoom'), 'input', e => setZoom(+e.target.value)); on($('#gvZoom'), 'pointerdown', () => { zDrag = true; }); on(window, 'pointerup', () => { zDrag = false; }); on(window, 'pointercancel', () => { zDrag = false; });
  on(P, 'click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b || !P.contains(b)) return;
    if (b.dataset.sw && opts.onSwitch) { opts.onSwitch(b.dataset.sw); return; }
    if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
    else if (b.dataset.dir != null) { S.dir = +b.dataset.dir; if (S.dir && S.view === 'solid') { S.view = 'cut'; applyView(); } if (S.dir) S.flow = true; ui(); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'gvClose') { S.cycle = false; S.openT = 0; ui(); }
    else if (b.id === 'gvOpenB') { S.cycle = false; S.openT = 1; ui(); }
    else if (b.id === 'gvCycle') { S.cycle = !S.cycle; if (S.cycle) { S.openT = S.open > .5 ? 0 : 1; if (S.view === 'solid') { S.view = 'cut'; applyView(); } S.flow = true; } b.lastChild.textContent = S.cycle ? 'Stop' : 'Play'; ui(); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { S.goal = S.exT > .3 ? 'ex' : 'home'; camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; need = 3; });
  setStep(0); info(def.tour[0].s.sel || null); applyView(); ui();
  if (/v3debug/.test(location.search)) window.__v3 = {camera, controls, S, applyView, ui, M, scene, setNeed: () => { need = 3; }};
  return {
    redraw() { resize(); need = 3; },
    destroy() { if (renderer) { renderer.setAnimationLoop(null); ro && ro.disconnect(); io && io.disconnect(); controls.dispose();
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
        Object.values(M).forEach(m => m.dispose()); capMat.dispose(); if (scene.environment) scene.environment.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }
      for (const [t, ev, fn, o] of lst) t.removeEventListener(ev, fn, o); P.innerHTML = ''; } };
}

/* ============================================================ shared builders */
/* bolted bonnet with stuffing box, gland, yoke and handwheel on top of a body flange at height y0 */
function bonnetStack(c, o) {
  const {THREE, M} = c, {y0, hole, shellIn, shellOut, flangeR, h, boltR, armX, wheelR, bushR = .2} = o, T = y0 + .2 + h + .14;
  { const g = c.grp('gasket'); c.add(g, ring(o.gasketIn, flangeR - .06, y0, y0 + .03), M.gasket, 'gasket', true); }
  { const g = c.grp('bolts'); c.studs(g, 'bolts', boltR, y0 - .22, y0 + .38); }
  { const g = c.grp('bonnet');
    c.add(g, plate(['c', flangeR], hole, y0 + .03, y0 + .2), M.bonnet, 'bonnet', true);
    c.add(g, plate(shellOut, shellIn, y0 + .2, y0 + .2 + h), M.bonnet, 'bonnet', true);
    c.add(g, plate(shellOut, ['c', bushR], y0 + .2 + h, T), M.bonnet, 'bonnet', true);
    c.add(g, ring(bushR, .34, T, T + .42), M.bonnet, 'bonnet', true);
    c.add(g, ring(.11, bushR, T - .26, T - .14), M.trim, 'bonnet', true);
    for (const s of [-1, 1]) c.add(g, new THREE.BoxGeometry(.2, .1, .22), M.bonnet, 'bonnet', false, [0, T + .08, s * .44]); }
  { const g = c.grp('packing'); for (let i = 0; i < 4; i++) c.add(g, ring(.095, .195, T + .04 + i * .085, T + .11 + i * .085, 40), M.packing, 'packing', true); }
  { const g = c.grp('gland'); c.add(g, ring(.1, .19, T + .38, T + .6, 40), M.trim, 'gland', true); c.add(g, new THREE.BoxGeometry(.32, .08, 1.08), M.trim, 'gland', false, [0, T + .64, 0]);
    for (const s of [-1, 1]) { c.add(g, new THREE.CylinderGeometry(.035, .035, .74, 10), M.bolt, 'gland', false, [0, T + .42, s * .44]); c.add(g, new THREE.CylinderGeometry(.07, .07, .07, 6), M.bolt, 'gland', false, [0, T + .72, s * .44]); } }
  { const g = c.grp('yoke');
    for (const s of [-1, 1]) { c.add(g, new THREE.BoxGeometry(.14, 1.7, .3), M.yoke, 'yoke', false, [s * armX, T + .85, 0]); c.add(g, new THREE.BoxGeometry(.2, .1, .5), M.yoke, 'yoke', false, [s * armX, T + .05, 0]); }
    c.add(g, new THREE.BoxGeometry(armX * 2 + .2, .24, .44), M.yoke, 'yoke', false, [0, T + 1.8, 0]);
    c.add(g, ring(.095, .22, T + 1.92, T + 2.16, 32), M.nut, 'yoke', false); }
  const g = c.grp('wheel'), spin = new THREE.Group(); spin.position.y = T + 2.2; g.add(spin);
  c.add(spin, new THREE.TorusGeometry(wheelR, .055, 14, 80).rotateX(Math.PI / 2), M.wheel, 'wheel');
  for (let i = 0; i < 4; i++) { const hh = new THREE.Group(); hh.rotation.y = i * Math.PI / 2; spin.add(hh); c.add(hh, new THREE.CylinderGeometry(.03, .03, wheelR - .17, 10).rotateZ(Math.PI / 2), M.wheel, 'wheel', false, [(wheelR + .17) / 2, 0, 0]); }
  c.add(spin, ring(.1, .2, -.08, .08, 24), M.wheel, 'wheel'); c.add(spin, new THREE.SphereGeometry(.07, 12, 8), M.trim, 'wheel', false, [wheelR, .06, 0]);
  return {spin, T}; }
/* rising stem: smooth below, threaded above; bottom at y = base, collar (backseat) near the bottom */
function risingStem(c, g, base, len, collarY) { const {THREE, M} = c, sm = Math.min(2.2, len * .5);
  c.add(g, new THREE.CylinderGeometry(.09, .09, sm, 24), M.stem, 'stem', false, [0, base + sm / 2, 0]);
  c.add(g, new THREE.CylinderGeometry(.1, .1, len - sm, 24), M.thread, 'stem', false, [0, base + sm + (len - sm) / 2, 0]);
  for (let y = base + sm + .1; y < base + len - .05; y += .07) c.add(g, new THREE.TorusGeometry(.1, .012, 6, 24).rotateX(Math.PI / 2), M.stem, 'stem', false, [0, y, 0]);
  c.add(g, new THREE.CylinderGeometry(.16, .16, .08, 24), M.stem, 'stem', false, [0, collarY, 0]); }
const STACK_PARTS = {
  bonnet: {name: 'Bonnet', fn: 'The cover bolted on top of the body. It holds the stuffing box and guides the stem.', mat: 'Same as the body, usually A216 WCB', note: 'Bolted bonnet shown; pressure-seal bonnets are used for high-pressure classes.'},
  gasket: {name: 'Bonnet gasket', fn: 'Seals the joint between body and bonnet so fluid cannot leak out between the two flanges.', mat: 'Spiral wound stainless steel with graphite filler', note: ''},
  bolts: {name: 'Bonnet bolting', fn: 'Studs and nuts that clamp the bonnet to the body and squeeze the gasket.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''},
  packing: {name: 'Packing', fn: 'Soft rings packed around the stem inside the stuffing box. They stop fluid leaking along the stem while still letting it move.', mat: 'Flexible graphite rings', note: 'A slight stem leak is usually fixed by tightening the gland nuts evenly.'},
  gland: {name: 'Gland and gland flange', fn: 'Presses down on the packing. Tightening the two gland bolts squeezes the packing harder against the stem.', mat: 'Carbon steel or 13% chrome, eyebolts A193 B7', note: ''},
  yoke: {name: 'Yoke and stem nut', fn: 'The frame on top of the bonnet. It carries the stem nut (yoke sleeve), which the handwheel turns; the threaded stem passes through it, so turning the nut lifts or lowers the stem.', mat: 'Yoke in carbon steel, stem nut in bronze or ductile iron', note: 'OS&Y means outside screw and yoke: the threads are outside the fluid, away from corrosion.'},
  wheel: {name: 'Handwheel', fn: 'Turn it anticlockwise to open and clockwise to close. It turns the stem nut, not the stem, so the stem rises without spinning.', mat: 'Ductile iron or steel', note: 'Large or high-pressure valves often get a gearbox or an actuator instead.'}};
const stackEx = {gasket: [0, .8, 0], bolts: [0, 1.5, 0], bonnet: [0, 1.9, 0], packing: [0, 3.0, 0], gland: [0, 3.6, 0], yoke: [0, 4.3, 0], wheel: [0, 5.2, 0]};
const BODY_CS = 'Cast carbon steel ASTM A216 WCB, or forged A105 in small sizes';
/* lever for quarter-turn valves: flat bar on a hub, at height y, pointing along +x when open */
function lever(c, g, y, len = 2.4) { const {THREE, M} = c; const L = new THREE.Group(); L.position.y = y; g.add(L);
  c.add(L, new THREE.CylinderGeometry(.2, .2, .16, 24), M.wheel, 'lever'); c.add(L, new THREE.BoxGeometry(len, .07, .22), M.wheel, 'lever', false, [len / 2 - .1, 0, 0]);
  c.add(L, new THREE.CylinderGeometry(.13, .13, .34, 20).rotateZ(Math.PI / 2), M.dark, 'lever', false, [len - .2, 0, 0]); return L; }

/* ============================================================ the valves */
const DEFS = {};

/* ---------------- gate */
{ const CX = .5, CZ = .98, FTF = 2.67, TRAVEL = 1.66;
  DEFS.gate = {name: 'Gate valve', title: 'Gate valve in 3D', mode: 'stem', posTitle: 'Valve position', read2Label: 'Stem rise', read2: o => Math.round(o * 100) + '%',
    lead: 'See how a gate valve works: open and close it, cut it open, look through it and pull it apart. Tap any part to learn what it does.',
    note: o => o > .03 && o < .95 ? ['warn', '<b>Not for throttling.</b> Part-open, the flow jets under the wedge, wearing the seats and making the wedge vibrate. Open fully or close fully.'] : null,
    parts: {body: {name: 'Body', fn: 'The pressure-containing shell. Flow enters one flanged end and leaves the other in a straight line, so a fully open gate valve has very little pressure drop.', mat: BODY_CS, note: 'Face-to-face length and flange drilling follow ASME B16.10 and B16.5.'},
      seats: {name: 'Seat rings', fn: 'Two rings, one on each side of the wedge. When the valve closes, the wedge is pushed down between them and presses on both, which seals the bore.', mat: '13% chrome steel or Stellite hard-facing', note: 'Line pressure pushes the wedge onto the downstream seat, which helps it seal.'},
      wedge: {name: 'Wedge (gate)', fn: 'The gate that moves straight up and down across the flow. Its faces are slightly tapered so it jams tight between the seats when closed. Fully up, it leaves the full bore open.', mat: 'Carbon steel with 13% chrome facing (typical API 600 trim)', note: 'Types: solid, flexible or split wedge. Use fully open or fully closed only.'},
      stem: {name: 'Stem', fn: 'Connects the handwheel to the wedge. In this rising-stem (OS&Y) valve the stem screws up when opening, so you can see the valve position from how far it sticks out.', mat: '13% chrome steel (ASTM A182 F6a)', note: 'The collar near the bottom is the backseat: fully open, it seals against the bonnet.'},
      ...STACK_PARTS},
    order: ['body', 'seats', 'wedge', 'stem', 'gasket', 'bolts', 'bonnet', 'packing', 'gland', 'yoke', 'wheel'],
    anchors: {wheel: [.95, 4.9, .3], yoke: [-.6, 3.9, .15], gland: [.3, 3.36, .6], packing: [-.25, 2.95, .2], stem: [-.15, 2.6, 0], bonnet: [.62, 2.0, .6], bolts: [1.05, 1.55, .6], gasket: [-1.15, 1.26, .4], wedge: [-.1, 0, .5], seats: [.27, -.85, .4], body: [-1.3, -.7, .7]},
    cam: {home: [[8.2, 5.9, 11.4], [0, 2.5, 0]], ex: [[12.5, 16.5, 19], [0, 5.6, 1]]},
    tour: [{t: 'Meet the gate valve', p: 'A gate valve starts or stops flow in a pipe. Drag to turn it round, scroll or pinch to zoom, and tap any part to learn what it does.', s: {view: 'solid', open: 1, ex: 0, flow: false, sel: null}},
      {t: 'Inside, fully open', p: 'Cut open, you can see the wedge pulled up into the bonnet. Flow (blue) goes straight through the full bore, so there is almost no pressure drop.', s: {view: 'cut', open: 1, ex: 0, flow: true}},
      {t: 'Turn the handwheel to close', p: 'Turning the handwheel clockwise turns the stem nut. The stem screws down and pushes the wedge across the bore. Watch the flow shrink.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
      {t: 'Closed: the flow stops', p: 'The wedge is jammed between the two seat rings. Upstream fluid (left) is held back and nothing passes downstream. The stem is now low: you can see the valve is shut.', s: {view: 'cut', open: 0, ex: 0, flow: true, sel: 'seats'}},
      {t: 'Never leave it half open', p: 'Part-open, the flow squeezes under the wedge as a fast jet. It wears the seats and wedge and makes the wedge vibrate. Use a globe valve to throttle.', s: {view: 'xray', open: .25, ex: 0, flow: true, sel: 'wedge'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>On or off.</b> A gate valve is an isolation valve: fully open for flow with almost no pressure drop, fully closed to stop it. It is not made for throttling.', '<b>Rising stem (OS&amp;Y).</b> The handwheel turns a nut in the yoke; the stem screws up or down without turning. A high stem means open, a low stem means closed.', '<b>Wedge and seats.</b> The tapered wedge jams between two seat rings. Line pressure pushes it against the downstream seat, which helps it seal.', '<b>Packing and gland.</b> Packing rings in the stuffing box seal around the moving stem; the gland bolts squeeze them tighter if the stem leaks.'],
    foot: 'Generic OS&amp;Y bolted-bonnet gate valve with flanged ends (API 600 style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [FTF / 2 + 1.9, 0]], r: BORE - .05, stop: [0, 0], gap: .3, stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]],
      pass: (o, u, v) => { const y = v * (BORE - .05), z = u * (BORE - .05), yc = o * TRAVEL; return (y - yc) ** 2 + z * z >= .86 ** 2; }},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        for (const s of [-1, 1]) { const geo = flangedEnd(.3, FTF / 2); if (s < 0) geo.rotateY(Math.PI); c.add(g, geo, M.body, 'body', true); c.holes(g, s * (FTF / 2 - .17), 'body'); }
        cavity(c, g, CX, CZ, .12, -1.08, 1.1, 'body');
        c.add(g, plate(['e', CX + .12, CZ + .12], null, -1.22, -1.08), M.body, 'body', true);
        c.add(g, plate(['c', 1.24], ['e', CX, CZ], 1.08, 1.24), M.body, 'body', true); }
      { const g = c.grp('seats'); for (const s of [-1, 1]) { const geo = alongX(ring(BORE - .02, .93, -.05, .05)); geo.translate(s * .27, 0, 0); c.add(g, geo, M.seat, 'seats', true); } }
      const st = bonnetStack(c, {y0: 1.24, hole: ['e', CX, CZ], shellIn: ['e', CX, CZ], shellOut: ['e', CX + .1, CZ + .1], flangeR: 1.24, gasketIn: 1.0, h: 1.12, boltR: 1.13, armX: .52, wheelR: .95});
      const wedge = new THREE.Group(); c.grp('wedge').add(wedge);
      { const geo = new THREE.CylinderGeometry(.86, .86, .44, 64, 1).rotateZ(Math.PI / 2), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (.78 + .22 * (y + .86) / 1.72)); } geo.computeVertexNormals();
        c.add(wedge, geo, M.trim, 'wedge'); c.add(wedge, new THREE.BoxGeometry(.3, .34, .5), M.trim, 'wedge', false, [0, .96, 0]); }
      const stem = new THREE.Group(); c.grp('stem').add(stem); risingStem(c, stem, 1.0, 4.15, 1.46);
      return {wedge, stem, spin: st.spin, ex: {seats: [0, 0, 1.6], wedge: [0, 0, 3.0], stem: [0, 1.2, 3.0], ...stackEx}};
    },
    update(L, o, e) { L.wedge.position.y = o * TRAVEL; L.stem.position.y = o * TRAVEL; L.spin.rotation.y = -o * Math.PI * 6; }};
}

/* ---------------- globe */
{ const FTF = 4.06, RS = 1.25, RI = 1.13, TRAVEL = .42, SEATY = 0;
  DEFS.globe = {name: 'Globe valve', title: 'Globe valve in 3D', mode: 'stem', posTitle: 'Valve position', read2Label: 'Disc lift', read2: o => Math.round(o * 100) + '%',
    lead: 'See how a globe valve controls flow: the flow turns up through a seat and a disc lifts off it. Open it, cut it open and pull it apart.',
    note: o => o > .03 && o < .97 ? ['tip', '<b>Made for throttling.</b> The disc lifts straight off the seat, so the opening grows smoothly and the valve can hold a part-open position. The price is a higher pressure drop than a gate valve.'] : null,
    parts: {body: {name: 'Body', fn: 'A round (globe-shaped) body with an S-shaped wall inside. The wall turns the flow up through a horizontal seat opening and back out, which is why a globe valve has more pressure drop than a gate valve.', mat: BODY_CS, note: 'Face-to-face length follows ASME B16.10 (longer than a gate valve of the same size).'},
      seat: {name: 'Seat ring', fn: 'A ring around the opening in the inside wall. The disc presses down on it to shut off the flow.', mat: '13% chrome steel or Stellite hard-facing', note: 'Flow normally comes from under the seat, so the valve can be repacked under pressure when closed.'},
      disc: {name: 'Disc (plug)', fn: 'Moves straight up and down above the seat. A small lift gives a small opening, so the flow can be set accurately for throttling.', mat: '13% chrome steel, often hard-faced', note: 'Disc shapes: flat, plug (taper) or needle; plug discs throttle better.'},
      stem: {name: 'Stem', fn: 'Lifts and lowers the disc. Here a rising stem in an OS&Y yoke, like a gate valve, but with a much shorter travel.', mat: '13% chrome steel (ASTM A182 F6a)', note: 'Stroke is short, so a globe valve opens in fewer turns than a gate valve of the same size.'},
      ...STACK_PARTS},
    order: ['body', 'seat', 'disc', 'stem', 'gasket', 'bolts', 'bonnet', 'packing', 'gland', 'yoke', 'wheel'],
    anchors: {wheel: [.8, 4.65, .3], yoke: [-.85, 3.7, .15], gland: [.3, 3.1, .6], packing: [-.25, 2.7, .2], stem: [-.15, 1.9, 0], bonnet: [.72, 1.75, .3], bolts: [.9, 1.42, .5], gasket: [-1.0, 1.17, .3], disc: [-.2, .2, .5], seat: [.45, .07, .3], body: [-1.6, -.8, .7]},
    cam: {home: [[8.5, 5.6, 11.8], [0, 1.9, 0]], ex: [[12.5, 15.5, 19.5], [0, 5.0, 1]]},
    tour: [{t: 'Meet the globe valve', p: 'A globe valve starts, stops and regulates flow. From outside it looks like a gate valve on a round body. Drag to turn it, zoom, and tap any part.', s: {view: 'solid', open: 1, ex: 0, flow: false, sel: null}},
      {t: 'Inside: an S-shaped path', p: 'Cut open, you can see the inside wall. Flow (blue) enters low, turns up through the seat opening, then turns again to the outlet. Those turns cause the higher pressure drop.', s: {view: 'cut', open: 1, ex: 0, flow: true, sel: 'body'}},
      {t: 'Turn the handwheel to close', p: 'Turning the handwheel clockwise screws the stem down and lowers the disc onto the seat. The travel is short, about a quarter of the seat opening.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
      {t: 'Closed: disc on the seat', p: 'The disc presses on the seat ring and the flow stops below it. Because the flow comes from under the seat, the line pressure is held under the disc.', s: {view: 'cut', open: 0, ex: 0, flow: true, sel: 'seat'}},
      {t: 'Part open: throttling', p: 'A small lift gives a small, steady opening. This is what globe valves are for: bypass lines, control valve stations and flow regulation.', s: {view: 'xray', open: .3, ex: 0, flow: true, sel: 'disc'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>Start, stop and regulate.</b> The disc lifts straight off a seat, so the valve gives good shut-off and can throttle the flow.', '<b>S-shaped flow path.</b> An inside wall makes the flow turn up through the seat and back down, which costs more pressure drop than a gate valve.', '<b>Short travel.</b> The disc lifts only about a quarter of the seat opening to give full flow, so it opens and closes quickly.', '<b>Flow direction matters.</b> The arrow on the body usually means flow under the seat; install the valve the right way round.'],
    foot: 'Generic OS&amp;Y bolted-bonnet globe valve with flanged ends (API 623 / BS 1873 style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [-.9, 0], [-.3, -.5], [0, -.42], [0, .45], [.35, .55], [.9, 0], [FTF / 2 + 1.9, 0]], r: [BORE - .05, BORE - .1, .42, .36, .36, .42, BORE - .1, BORE - .05], stop: [0, -.05], gap: .1,
      stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]], pass: (o, u, v) => u * u + v * v < o * 1.02},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        for (const s of [-1, 1]) { const geo = flangedEnd(.85, FTF / 2); if (s < 0) geo.rotateY(Math.PI); c.add(g, geo, M.body, 'body', true); c.holes(g, s * (FTF / 2 - .17), 'body'); }
        /* round body with an opening on top */
        const top = sphereShell(c, g, RS, RI, .62, 'body');
        /* S-shaped inside wall: high on the inlet side, seat deck in the middle, low on the outlet side */
        globeWall(c, g, RI, SEATY, .42);
        c.add(g, plate(['c', 1.0], ['c', .62], top - .12, top + .02), M.body, 'body', true); }
      { const g = c.grp('seat'); c.add(g, ring(.36, .5, SEATY, SEATY + .07), M.seat, 'seat', true); }
      const y0 = Math.sqrt(RS * RS - .62 * .62) + .02;
      const st = bonnetStack(c, {y0, hole: ['c', .55], shellIn: ['c', .55], shellOut: ['c', .66], flangeR: 1.0, gasketIn: .7, h: .7, boltR: .86, armX: .7, wheelR: .8});
      const disc = new THREE.Group(); c.grp('disc').add(disc);
      c.add(disc, lathe([[0, SEATY + .07], [.3, SEATY + .07], [.47, SEATY + .2], [.47, SEATY + .34], [0, SEATY + .34]]), M.trim, 'disc');
      c.add(disc, ring(0, .16, SEATY + .34, SEATY + .48, 24), M.trim, 'disc');
      const stem = new THREE.Group(); c.grp('stem').add(stem); risingStem(c, stem, SEATY + .46, st.T + 2.5 - SEATY - .46 - TRAVEL + .2, st.T - .26 - TRAVEL - .06);
      return {disc, stem, spin: st.spin, ex: {seat: [0, 0, 1.8], disc: [0, .3, 3.2], stem: [0, 1.6, 3.2], ...stackEx}}; },
    update(L, o) { L.disc.position.y = o * TRAVEL; L.stem.position.y = o * TRAVEL; L.spin.rotation.y = -o * Math.PI * 3; }};
}

/* ---------------- swing check */
{ const FTF = 3.56, CX = 1.3, CZ = 1.15, PIV = [-.18, .97], DISCX = -.3, SWING = .95;
  DEFS.swing = {name: 'Swing check valve', title: 'Swing check valve in 3D', mode: 'check', read2Label: 'Disc opening', read2: o => Math.round(o * 100) + '%', start: 1,
    lead: 'See how a swing check valve lets flow go one way only: forward flow swings the disc open, reverse flow slams it shut. Switch the flow and watch.',
    state: (o, S) => S.dir === 1 ? (o > .97 ? 'Forward flow: open' : 'Opening') : o < .02 ? 'Closed: no back-flow' : 'Closing',
    note: (o, S) => S.dir === -1 ? ['tip', '<b>Reverse flow closes it.</b> The back-flow and the disc weight swing it onto the seat; the pressure behind it keeps it shut. A fast closure can cause a pressure surge (slam).'] : S.dir === 0 ? ['tip', '<b>No flow:</b> the disc hangs closed under its own weight.'] : null,
    parts: {body: {name: 'Body', fn: 'The pressure shell, with a large chamber so the disc has room to swing up out of the flow.', mat: BODY_CS, note: 'Install in horizontal lines, or vertical lines with flow upward; check the arrow on the body.'},
      seat: {name: 'Seat ring', fn: 'The ring on the inlet side that the disc closes against. It is set at a slight angle so the disc lies on it by its own weight.', mat: '13% chrome steel or Stellite hard-facing', note: ''},
      disc: {name: 'Disc', fn: 'A round plate that hangs over the seat. Forward flow pushes it up and open; when flow stops or reverses, it swings back down and seals.', mat: 'Carbon steel with 13% chrome facing', note: 'Disc nut and a small play in the hinge let the disc align itself on the seat.'},
      hinge: {name: 'Hinge arm', fn: 'Holds the disc and swings it about the hinge pin.', mat: 'Carbon steel (A216 WCB)', note: ''},
      pin: {name: 'Hinge pin', fn: 'The shaft the hinge arm turns on, held in bosses inside the body.', mat: '13% chrome or stainless steel', note: 'Some valves bring the pin out through the body for an outside lever and weight, to tune how fast the disc closes.'},
      cover: {name: 'Cover', fn: 'Bolted cover on top of the body. Remove it to reach the disc and seat; there is no stem, so nothing passes through it.', mat: 'Same as the body', note: ''},
      gasket: {name: 'Cover gasket', fn: 'Seals the joint between body and cover.', mat: 'Spiral wound stainless steel with graphite filler', note: ''},
      bolts: {name: 'Cover bolting', fn: 'Studs and nuts that clamp the cover to the body.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''}},
    order: ['body', 'seat', 'disc', 'hinge', 'pin', 'gasket', 'bolts', 'cover'],
    anchors: {body: [-1.5, -.7, .7], seat: [-.42, -.85, .4], disc: [-.36, -.2, .6], hinge: [.1, .55, .3], pin: [-.18, .97, .62], gasket: [-1.15, 1.26, .4], bolts: [1.05, 1.55, .6], cover: [.6, 1.42, .7]},
    cam: {home: [[7.4, 4.6, 10.4], [0, .5, 0]], ex: [[8.5, 8.5, 13], [0, 1.6, 1.4]]},
    tour: [{t: 'Meet the swing check valve', p: 'A check valve lets fluid flow one way and stops it flowing back, with no handwheel and no one to operate it. Drag to turn it and tap any part.', s: {view: 'solid', dir: 1, ex: 0, flow: false, sel: null}},
      {t: 'Forward flow pushes it open', p: 'Cut open: flow from the left lifts the disc and swings it up on its hinge into the body chamber. The flow then passes almost straight through.', s: {view: 'cut', dir: 1, ex: 0, flow: true, sel: 'disc'}},
      {t: 'Flow stops: the disc drops', p: 'With no flow, nothing holds the disc up. Its weight swings it back down onto the seat.', s: {view: 'cut', dir: 0, ex: 0, flow: true, sel: 'disc'}},
      {t: 'Reverse flow slams it shut', p: 'If flow tries to run backwards (right to left), it pushes the disc hard onto the seat. The back-flow is held on the outlet side (dark blue).', s: {view: 'cut', dir: -1, ex: 0, flow: true, sel: 'seat'}},
      {t: 'The hinge and pin', p: 'In X-ray you can see the hinge arm and pin the disc swings on. Pumps use a check valve on the discharge so the line cannot drain back through them.', s: {view: 'xray', dir: 1, ex: 0, flow: true, sel: 'hinge'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', dir: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>One-way valve.</b> Forward flow opens it; flow stopping or reversing closes it. No operator is needed.', '<b>Low pressure drop.</b> Fully open, the disc swings up out of the flow, so the path is nearly straight.', '<b>Where it goes.</b> Typical on pump discharge lines, to stop back-flow and reverse spinning of the pump.', '<b>Orientation.</b> Horizontal lines, or vertical lines with flow upward. Follow the arrow on the body.'],
    foot: 'Generic bolted-cover swing check valve with flanged ends (API 594 / BS 1868 style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [FTF / 2 + 1.9, 0]], r: BORE - .05, stop: [DISCX, 0], gap: .12, stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]], pass: (o, u, v) => v < -1 + 2.4 * o},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        for (const s of [-1, 1]) { const geo = flangedEnd(CX - .45, FTF / 2); if (s < 0) geo.rotateY(Math.PI); c.add(g, geo, M.body, 'body', true); c.holes(g, s * (FTF / 2 - .17), 'body'); }
        cavity(c, g, CX, CZ, .12, -1.0, 1.1, 'body');
        c.add(g, plate(['e', CX + .12, CZ + .12], null, -1.14, -1.0), M.body, 'body', true);
        c.add(g, plate(['e', CX + .26, CZ + .26], ['e', CX, CZ], 1.08, 1.24), M.body, 'body', true);
        /* inlet seat boss and pin bosses */
        const x0 = -CX + .02, boss = alongX(ring(BORE, .96, 0, DISCX - .14 - x0)); boss.translate(x0, 0, 0); c.add(g, boss, M.body, 'body', true);
        for (const s of [-1, 1]) c.add(g, new THREE.CylinderGeometry(.13, .13, .14, 20).rotateX(Math.PI / 2), M.body, 'body', true, [PIV[0], PIV[1], s * (CZ - .06)]); }
      { const g = c.grp('seat'); const geo = alongX(ring(BORE - .02, .93, 0, .07)); geo.rotateZ(.08); geo.translate(DISCX - .1, 0, 0); c.add(g, geo, M.seat, 'seat', true); }
      { const g = c.grp('gasket'); c.add(g, plate(['e', CX + .2, CZ + .2], ['e', CX + .04, CZ + .04], 1.24, 1.27), M.gasket, 'gasket', true); }
      { const g = c.grp('bolts'); for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI * 2, x = Math.cos(a) * (CX + .15), z = Math.sin(a) * (CZ + .15);
          c.add(g, new THREE.CylinderGeometry(.045, .045, .6, 12), M.bolt, 'bolts', false, [x, 1.25, z]); for (const y of [1.0, 1.5]) c.add(g, new THREE.CylinderGeometry(.085, .085, .09, 6), M.bolt, 'bolts', false, [x, y, z]); } }
      { const g = c.grp('cover'); c.add(g, plate(['e', CX + .26, CZ + .26], null, 1.27, 1.45), M.bonnet, 'cover', true); c.add(g, lathe([[0, 1.45], [.55, 1.45], [.4, 1.6], [0, 1.6]], 40), M.bonnet, 'cover', true); }
      const pivot = new THREE.Group(); pivot.position.set(PIV[0], PIV[1], 0); c.grp('disc').add(pivot);
      const pivH = new THREE.Group(); pivH.position.set(PIV[0], PIV[1], 0); c.grp('hinge').add(pivH);
      { const dx = DISCX - PIV[0] + .05, dy = -PIV[1];
        const d = new THREE.CylinderGeometry(.86, .86, .12, 64).rotateZ(Math.PI / 2); d.rotateZ(.08); c.add(pivot, d, M.trim, 'disc', false, [dx, dy, 0]);
        c.add(pivot, new THREE.CylinderGeometry(.2, .2, .22, 24).rotateZ(Math.PI / 2), M.trim, 'disc', false, [dx + .16, dy, 0]);
        c.add(pivot, new THREE.CylinderGeometry(.1, .1, .14, 6).rotateZ(Math.PI / 2), M.bolt, 'disc', false, [dx + .32, dy, 0]);
        c.add(pivH, new THREE.BoxGeometry(.14, .95, .3), M.body, 'hinge', false, [dx + .2, dy / 2 + .02, 0]);
        c.add(pivH, new THREE.BoxGeometry(.24, .14, .36), M.body, 'hinge', false, [.06, 0, 0]); }
      { const g = c.grp('pin'); c.add(g, new THREE.CylinderGeometry(.06, .06, CZ * 2, 16).rotateX(Math.PI / 2), M.stem, 'pin', false, [PIV[0], PIV[1], 0]); }
      return {pivot, pivH, ex: {seat: [0, -.2, 2.0], disc: [0, 1.0, 3.4], hinge: [0, 2.0, 3.0], pin: [0, 2.8, 2.4], gasket: [0, 1.0, 0], bolts: [0, 1.8, 0], cover: [0, 2.6, 0]}}; },
    update(L, o) { L.pivot.rotation.z = o * SWING; L.pivH.rotation.z = o * SWING; }};
}

/* ---------------- lift check (globe pattern) */
{ const FTF = 4.06, RS = 1.25, RI = 1.13, TRAVEL = .42, SEATY = 0;
  DEFS.lift = {name: 'Lift check valve', title: 'Lift check valve in 3D', mode: 'check', read2Label: 'Disc lift', read2: o => Math.round(o * 100) + '%', start: 1,
    lead: 'See how a lift check valve stops back-flow: forward flow lifts the disc off its seat, reverse flow pushes it back down. Switch the flow and watch.',
    state: (o, S) => S.dir === 1 ? (o > .97 ? 'Forward flow: open' : 'Opening') : o < .02 ? 'Closed: no back-flow' : 'Closing',
    note: (o, S) => S.dir === -1 ? ['tip', '<b>Reverse flow closes it.</b> The back-flow, the disc weight and the spring push the disc onto the seat.'] : S.dir === 0 ? ['tip', '<b>No flow:</b> the spring and the disc weight keep it on the seat.'] : null,
    parts: {body: {name: 'Body', fn: 'A globe-pattern body: the inside wall turns the flow up through a horizontal seat, like a globe valve.', mat: BODY_CS, note: 'Mostly used in small sizes; often forged (A105) with socket-weld or threaded ends.'},
      seat: {name: 'Seat ring', fn: 'The horizontal ring the disc sits on. Flow from below lifts the disc off it.', mat: '13% chrome steel or Stellite hard-facing', note: ''},
      disc: {name: 'Disc (piston)', fn: 'Moves straight up and down in a guide. Forward flow lifts it; back-flow and its own weight push it back onto the seat.', mat: '13% chrome steel', note: 'Piston and ball types exist; all lift vertically.'},
      spring: {name: 'Spring', fn: 'Helps push the disc down so it closes quickly and seals at low flow.', mat: 'Stainless steel or Inconel', note: 'Spring-assisted lift checks can also work in vertical lines.'},
      guide: {name: 'Disc guide', fn: 'A sleeve in the cover that keeps the disc moving straight up and down onto the seat.', mat: '13% chrome steel', note: ''},
      cover: {name: 'Cover', fn: 'Bolted cover on top of the body that holds the disc guide and spring. No stem passes through it.', mat: 'Same as the body', note: ''},
      gasket: {name: 'Cover gasket', fn: 'Seals the joint between body and cover.', mat: 'Spiral wound stainless steel with graphite filler', note: ''},
      bolts: {name: 'Cover bolting', fn: 'Studs and nuts that clamp the cover to the body.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''}},
    order: ['body', 'seat', 'disc', 'spring', 'guide', 'gasket', 'bolts', 'cover'],
    anchors: {body: [-1.6, -.8, .7], seat: [.45, .07, .3], disc: [-.4, .25, .4], spring: [.3, .9, .3], guide: [-.32, 1.25, .2], gasket: [-1.0, 1.17, .3], bolts: [.9, 1.42, .5], cover: [.55, 1.75, .5]},
    cam: {home: [[7.6, 4.4, 10.6], [0, .4, 0]], ex: [[8.5, 10, 13.5], [0, 2.6, 1.4]]},
    tour: [{t: 'Meet the lift check valve', p: 'A lift check valve lets fluid flow one way only. It looks like a globe valve, but with a plain cover instead of a stem and handwheel. Drag to turn it and tap any part.', s: {view: 'solid', dir: 1, ex: 0, flow: false, sel: null}},
      {t: 'Forward flow lifts the disc', p: 'Cut open: flow enters low, pushes up through the seat and lifts the disc against the spring. Then it turns and leaves on the right.', s: {view: 'cut', dir: 1, ex: 0, flow: true, sel: 'disc'}},
      {t: 'Flow stops: the disc drops', p: 'With no flow, the spring and the disc weight push the disc back onto the seat.', s: {view: 'cut', dir: 0, ex: 0, flow: true, sel: 'spring'}},
      {t: 'Reverse flow is held back', p: 'Flow trying to run backwards presses the disc onto the seat even harder. The back-flow is held above the seat (dark blue).', s: {view: 'cut', dir: -1, ex: 0, flow: true, sel: 'seat'}},
      {t: 'Guided straight up and down', p: 'In X-ray you can see the guide in the cover that keeps the disc square to the seat, so it seals tightly every time.', s: {view: 'xray', dir: 1, ex: 0, flow: true, sel: 'guide'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', dir: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>One-way valve.</b> Forward flow lifts the disc; no flow or back-flow lets it drop onto the seat.', '<b>Tight shut-off.</b> The guided disc lands square on the seat, so it seals well, especially with a spring.', '<b>Higher pressure drop</b> than a swing check, because the flow turns up through the seat like in a globe valve.', '<b>Where it goes.</b> Common in small-bore lines (steam, gas, water) and where a swing check would not fit.'],
    foot: 'Generic bolted-cover lift check valve with flanged ends (globe pattern).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [-.9, 0], [-.3, -.5], [0, -.42], [0, .45], [.35, .55], [.9, 0], [FTF / 2 + 1.9, 0]], r: [BORE - .05, BORE - .1, .42, .36, .36, .42, BORE - .1, BORE - .05], stop: [0, -.05], gap: .1,
      stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]], pass: (o, u, v) => u * u + v * v < o * 1.02},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        for (const s of [-1, 1]) { const geo = flangedEnd(.85, FTF / 2); if (s < 0) geo.rotateY(Math.PI); c.add(g, geo, M.body, 'body', true); c.holes(g, s * (FTF / 2 - .17), 'body'); }
        const top = sphereShell(c, g, RS, RI, .62, 'body');
        globeWall(c, g, RI, SEATY, .42);
        c.add(g, plate(['c', 1.0], ['c', .62], top - .12, top + .02), M.body, 'body', true); }
      const y0 = Math.sqrt(RS * RS - .62 * .62) + .02;
      { const g = c.grp('seat'); c.add(g, ring(.36, .5, SEATY, SEATY + .07), M.seat, 'seat', true); }
      { const g = c.grp('gasket'); c.add(g, ring(.7, .94, y0, y0 + .03), M.gasket, 'gasket', true); }
      { const g = c.grp('bolts'); c.studs(g, 'bolts', .86, y0 - .22, y0 + .38); }
      { const g = c.grp('cover'); c.add(g, plate(['c', 1.0], null, y0 + .03, y0 + .22), M.bonnet, 'cover', true); c.add(g, lathe([[0, y0 + .22], [.5, y0 + .22], [.36, y0 + .4], [0, y0 + .4]], 40), M.bonnet, 'cover', true); }
      { const g = c.grp('guide'); c.add(g, ring(.3, .38, y0 - .5, y0 + .03, 40), M.trim, 'guide', true); }
      const disc = new THREE.Group(); c.grp('disc').add(disc);
      c.add(disc, lathe([[0, SEATY + .07], [.3, SEATY + .07], [.47, SEATY + .2], [.47, SEATY + .3], [0, SEATY + .3]]), M.trim, 'disc');
      c.add(disc, ring(0, .28, SEATY + .3, SEATY + .62, 32), M.trim, 'disc');
      const spr = new THREE.Group(); c.grp('spring').add(spr);
      { const pts = []; for (let i = 0; i <= 260; i++) { const t = i / 260, a = t * Math.PI * 2 * 6; pts.push(new THREE.Vector3(Math.cos(a) * .2, t, Math.sin(a) * .2)); }
        c.add(spr, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, .025, 8, false), M.spring, 'spring'); }
      return {disc, spr, y0, ex: {seat: [0, 0, 2.2], disc: [0, 1.2, 3.0], spring: [0, 2.2, 3.0], guide: [0, 2.6, 1.8], gasket: [0, 1.1, 0], bolts: [0, 1.9, 0], cover: [0, 3.2, 0]}}; },
    update(L, o) { L.disc.position.y = o * TRAVEL; const b = SEATY + .62 + o * TRAVEL, t = L.y0 + .03; L.spr.position.y = b; L.spr.scale.y = Math.max(.05, t - b); }};
}

/* ---------------- ball */
{ const FTF = 2.67, RB = 1.0, BB = .74;
  DEFS.ball = {name: 'Ball valve', title: 'Ball valve in 3D', mode: 'quarter', posTitle: 'Lever position', read2Label: 'Lever turned', read2: o => Math.round((1 - o) * 90) + '°',
    lead: 'See how a ball valve works: a quarter turn of the lever rotates a ball with a hole through it. Turn it, cut it open and pull it apart.',
    note: o => o > .03 && o < .95 ? ['warn', '<b>Not for throttling.</b> Part-open, the flow rubs past the edge of the ball and the soft seats, which wears them quickly. Use it fully open or fully closed.'] : null,
    parts: {body: {name: 'Body', fn: 'Holds the ball and seats. This is a split body: the end piece on the right bolts on, which is how the ball and seats go in.', mat: BODY_CS, note: 'Other designs: three-piece and top-entry bodies, and fully welded bodies for pipelines.'},
      insert: {name: 'Body end piece', fn: 'The bolted end connector of the split body. It clamps the ball between the two seats.', mat: BODY_CS, note: ''},
      bodybolts: {name: 'Body bolting', fn: 'Studs and nuts that hold the end piece to the body.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''},
      ball: {name: 'Ball', fn: 'A ball with a hole (the bore) through it. Turned in line with the pipe, the bore lets flow through; turned 90°, the solid side blocks the pipe.', mat: 'Stainless steel, chrome or nickel plated', note: 'Full bore: the hole matches the pipe; reduced bore: one size smaller.'},
      seats: {name: 'Seats', fn: 'Soft rings either side of the ball. The ball presses on the downstream seat to seal.', mat: 'PTFE or reinforced PTFE; metal seats for high temperatures', note: 'Soft seats limit the temperature; check the seat rating, not just the body.'},
      stem: {name: 'Stem', fn: 'Its flat tang fits a slot on top of the ball, so turning the stem turns the ball. A shoulder inside the body stops it from blowing out under pressure.', mat: 'Stainless steel', note: 'Anti-blowout stem: it is fitted from inside the body.'},
      packing: {name: 'Stem seal and gland nut', fn: 'Seals around the stem where it leaves the body; the gland nut compresses the seal.', mat: 'PTFE or graphite seal, steel gland nut', note: ''},
      lever: {name: 'Lever', fn: 'Turn it a quarter turn (90°). Lever along the pipe = open; lever across the pipe = closed. You can see the position at a glance.', mat: 'Carbon steel with a vinyl grip', note: 'Larger valves use a gearbox or an actuator.'}},
    order: ['body', 'insert', 'bodybolts', 'seats', 'ball', 'stem', 'packing', 'lever'],
    anchors: {body: [-1.3, -.7, .7], insert: [1.0, -.85, .5], bodybolts: [.5, 1.2, .7], seats: [-.72, -.6, .3], ball: [0, .55, .6], stem: [-.12, 1.35, .1], packing: [.28, 1.72, .2], lever: [1.4, 2.0, .2]},
    cam: {home: [[7.2, 4.4, 10.2], [0, .6, 0]], ex: [[9.5, 9.5, 14], [0, 1.8, 1.2]]},
    tour: [{t: 'Meet the ball valve', p: 'A ball valve opens or closes with a quarter turn. The lever shows the position: along the pipe means open. Drag to turn it and tap any part.', s: {view: 'solid', open: 1, ex: 0, flow: false, sel: null}},
      {t: 'Inside: a ball with a hole', p: 'Cut open, you can see the ball. Its bore lines up with the pipe, so flow (blue) goes straight through with almost no pressure drop.', s: {view: 'cut', open: 1, ex: 0, flow: true, sel: 'ball'}},
      {t: 'A quarter turn closes it', p: 'Turning the lever 90° turns the stem and the ball with it. The bore turns across the pipe and the solid side of the ball blocks the flow.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
      {t: 'Closed: sealed on the seats', p: 'Line pressure pushes the ball against the downstream seat, which makes the seal. The flow is held back upstream.', s: {view: 'cut', open: 0, ex: 0, flow: true, sel: 'seats'}},
      {t: 'Not for throttling', p: 'Part-open, the flow squeezes past the edge of the ball. That fast flow wears the soft seats. Use a ball valve fully open or fully closed.', s: {view: 'xray', open: .35, ex: 0, flow: true, sel: 'seats'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>Quarter turn.</b> 90° of the lever takes it from fully open to fully closed, so it is quick to operate.', '<b>Tight shut-off.</b> Soft seats give a bubble-tight seal; line pressure pushes the ball onto the downstream seat (floating ball).', '<b>Low pressure drop.</b> A full-bore ball valve has a straight path the same size as the pipe.', '<b>Position at a glance.</b> Lever along the pipe = open, across the pipe = closed.'],
    foot: 'Generic floating-ball valve with a split body and flanged ends (API 608 style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [FTF / 2 + 1.9, 0]], r: BORE - .05, stop: [-RB + .25, 0], gap: .12, stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]],
      pass: (o, u, v) => { const a = (1 - o) * Math.PI / 2, c80 = Math.cos(80 * Math.PI / 180), w = Math.pow(Math.max(0, (Math.cos(a) - c80) / (1 - c80)), 1.5); return Math.abs(u) < w && u * u + v * v < (BB / (BORE - .05)) ** 2; }},
    build(c) { const {THREE, M} = c, SPLIT = .5;
      { const g = c.grp('body');
        const left = flangedEnd(.7, FTF / 2); left.rotateY(Math.PI); c.add(g, left, M.body, 'body', true); c.holes(g, -(FTF / 2 - .17), 'body');
        c.add(g, alongX(lathe([[1.0, -.75], [1.24, -.55], [1.24, SPLIT], [1.3, SPLIT], [1.3, SPLIT + .14], [1.08, SPLIT + .14], [1.08, -.5], [BORE, -.7], [1.0, -.75]])), M.body, 'body', true);
        c.add(g, ring(.17, .36, 1.05, 1.55, 32), M.body, 'body', true);
        c.add(g, plate(['r', .9, .9], ['c', .17], 1.5, 1.62), M.body, 'body', true);
        for (const s of [-1, 1]) c.add(g, new THREE.BoxGeometry(.08, .2, .12), M.dark, 'body', false, [s * .38, 1.72, .38]); }
      { const g = c.grp('insert'); c.add(g, alongX(lathe([[BORE, SPLIT + .14], [1.3, SPLIT + .14], [1.3, SPLIT + .26], [1.06, SPLIT + .34], [1.0, SPLIT + .42], [1.0, FTF / 2 - .36], [1.06, FTF / 2 - .3], [1.42, FTF / 2 - .3], [1.42, FTF / 2 - .04], [1.02, FTF / 2 - .04], [1.02, FTF / 2], [BORE, FTF / 2], [BORE, SPLIT + .14]])), M.body, 'insert', true);
        c.holes(g, FTF / 2 - .17, 'insert'); }
      { const g = c.grp('bodybolts'); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2, y = Math.cos(a) * 1.17, z = Math.sin(a) * 1.17;
          c.add(g, new THREE.CylinderGeometry(.04, .04, .5, 12).rotateZ(Math.PI / 2), M.bolt, 'bodybolts', false, [SPLIT + .1, y, z]); for (const x of [SPLIT - .1, SPLIT + .33]) c.add(g, new THREE.CylinderGeometry(.075, .075, .08, 6).rotateZ(Math.PI / 2), M.bolt, 'bodybolts', false, [x, y, z]); } }
      { const g = c.grp('seats'); for (const s of [-1, 1]) { const geo = alongX(ring(BB + .02, .98, -.07, .07)); geo.translate(s * .72, 0, 0); c.add(g, geo, M.ptfe, 'seats', true); } }
      const ball = new THREE.Group(); c.grp('ball').add(ball);
      { const h = Math.sqrt(RB * RB - BB * BB), pts = [[BB, -h]]; for (let a = -Math.asin(h / RB); a <= Math.asin(h / RB) + 1e-6; a += .04) pts.push([RB * Math.cos(a), RB * Math.sin(a)]); pts.push([BB, h], [BB, -h]);
        c.add(ball, alongX(lathe(pts)), M.trimCut, 'ball', true); c.add(ball, new THREE.BoxGeometry(.5, .14, .14), M.dark, 'ball', false, [0, RB - .04, 0]); }
      const stem = new THREE.Group(); c.grp('stem').add(stem);
      c.add(stem, new THREE.BoxGeometry(.42, .2, .1), M.stem, 'stem', false, [0, RB + .08, 0]); c.add(stem, new THREE.CylinderGeometry(.24, .24, .08, 24), M.stem, 'stem', false, [0, 1.12, 0]);
      c.add(stem, new THREE.CylinderGeometry(.14, .14, 1.0, 24), M.stem, 'stem', false, [0, 1.6, 0]); c.add(stem, new THREE.BoxGeometry(.2, .16, .2), M.stem, 'stem', false, [0, 2.12, 0]);
      { const g = c.grp('packing'); c.add(g, ring(.14, .17, 1.4, 1.52, 32), M.packing, 'packing', true); c.add(g, new THREE.CylinderGeometry(.3, .3, .16, 6), M.bolt, 'packing', false, [0, 1.72, 0]); }
      const lv = lever(c, c.grp('lever'), 2.04);
      return {ball, stem, lv, ex: {insert: [1.8, 0, 0], bodybolts: [1.2, 0, 1.6], seats: [0, -1.6, 1.2], ball: [0, 0, 3.2], stem: [0, 1.5, 2.4], packing: [0, 1.9, 0], lever: [0, 2.5, 0]}}; },
    update(L, o) { const a = (1 - o) * Math.PI / 2; L.ball.rotation.y = a; L.stem.rotation.y = a; L.lv.rotation.y = a; }};
}

/* ---------------- plug (sleeved, tapered) */
{ const FTF = 2.67, PH = .62, PW = .46;
  DEFS.plug = {name: 'Plug valve', title: 'Plug valve in 3D', mode: 'quarter', posTitle: 'Lever position', read2Label: 'Lever turned', read2: o => Math.round((1 - o) * 90) + '°',
    lead: 'See how a plug valve works: a quarter turn rotates a tapered plug with a slot through it. Turn it, cut it open and pull it apart.',
    note: o => o > .03 && o < .95 ? ['warn', '<b>Mostly on or off.</b> Part-open, the flow erodes the sleeve and plug edges. Some special plug valves are made for throttling; a standard one is used fully open or closed.'] : null,
    parts: {body: {name: 'Body', fn: 'Has a tapered (cone-shaped) cavity across the flow, where the plug sits.', mat: BODY_CS, note: 'Short-pattern plug valves match the face-to-face length of a gate valve.'},
      sleeve: {name: 'Sleeve', fn: 'A PTFE liner between the plug and the body. It seals all round the plug and lets it turn without grease.', mat: 'PTFE', note: 'Lubricated plug valves use grease injected through a fitting instead of a sleeve.'},
      plug: {name: 'Plug', fn: 'A tapered plug with a rectangular port (slot) through it. Port in line with the pipe = open; turned 90° = closed.', mat: 'Carbon or stainless steel', note: 'The taper wedges the plug into the sleeve for a tight seal.'},
      cover: {name: 'Top cover', fn: 'Bolted on top of the body; it holds the plug down in its sleeve. Adjusting it changes how tight the plug sits.', mat: 'Same as the body', note: ''},
      coverbolts: {name: 'Cover bolting', fn: 'Studs and nuts that clamp the top cover.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''},
      stem: {name: 'Stem (shank)', fn: 'The top of the plug that comes out through the cover; its square head takes the lever.', mat: 'Same as the plug', note: ''},
      lever: {name: 'Lever', fn: 'A quarter turn (90°) opens or closes the valve. Lever along the pipe = open.', mat: 'Carbon steel', note: 'Larger valves use a gearbox.'}},
    order: ['body', 'sleeve', 'plug', 'stem', 'cover', 'coverbolts', 'lever'],
    anchors: {body: [-1.3, -.7, .7], sleeve: [.62, -.5, .3], plug: [0, .2, .5], stem: [-.1, 1.75, .1], cover: [.7, 1.3, .5], coverbolts: [-.6, 1.5, .55], lever: [1.4, 2.25, .2]},
    cam: {home: [[7.2, 4.6, 10.2], [0, .6, 0]], ex: [[10, 11.5, 15.5], [0, 3.0, 1.2]]},
    tour: [{t: 'Meet the plug valve', p: 'A plug valve opens or closes with a quarter turn, like a ball valve, but the moving part is a tapered plug. Drag to turn it and tap any part.', s: {view: 'solid', open: 1, ex: 0, flow: false, sel: null}},
      {t: 'Inside: a plug with a slot', p: 'Cut open, you can see the plug in its sleeve. The rectangular port through the plug lines up with the pipe and the flow passes through.', s: {view: 'cut', open: 1, ex: 0, flow: true, sel: 'plug'}},
      {t: 'A quarter turn closes it', p: 'Turning the lever 90° turns the plug. The port swings across the pipe and the solid sides of the plug block the flow.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
      {t: 'Closed: sealed all round', p: 'The tapered plug is pressed into the PTFE sleeve, which seals all the way round. The flow is held back upstream.', s: {view: 'cut', open: 0, ex: 0, flow: true, sel: 'sleeve'}},
      {t: 'Part open', p: 'Part-open, only a corner of the port is open and the flow speeds up through it. Standard plug valves are used fully open or closed.', s: {view: 'xray', open: .35, ex: 0, flow: true, sel: 'plug'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>Quarter turn.</b> The plug turns 90° from open to closed.', '<b>Seals all round.</b> The taper presses the plug into a sleeve (or a grease film), so it seals well even with dirty or abrasive fluids.', '<b>Rectangular port.</b> The port is narrower than the pipe, so the pressure drop is higher than a full-bore ball valve.', '<b>Uses.</b> Fuel gas, slurries and services where a ball valve seat could be damaged.'],
    foot: 'Generic sleeved, tapered plug valve with flanged ends (API 599 style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [FTF / 2 + 1.9, 0]], r: BORE - .05, stop: [-.75, 0], gap: .12, stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]],
      pass: (o, u, v) => { const a = (1 - o) * Math.PI / 2, c75 = Math.cos(75 * Math.PI / 180), w = Math.pow(Math.max(0, (Math.cos(a) - c75) / (1 - c75)), 1.5) * (PW / (BORE - .05)); return Math.abs(u) < w && Math.abs(v) < PH / (BORE - .05); }},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        for (const s of [-1, 1]) { const geo = flangedEnd(.82, FTF / 2); if (s < 0) geo.rotateY(Math.PI); c.add(g, geo, M.body, 'body', true); c.holes(g, s * (FTF / 2 - .17), 'body'); }
        cavity(c, g, 1.02, 1.02, .16, -1.1, 1.1, 'body');
        c.add(g, ring(0, 1.12, -1.24, -1.1), M.body, 'body', true);
        c.add(g, plate(['c', 1.36], ['c', 1.02], 1.1, 1.24), M.body, 'body', true); }
      { const g = c.grp('sleeve'); c.add(g, lathe([[.9, -1.0], [.98, -1.0], [1.02, 1.08], [.94, 1.08], [.9, -1.0]]), M.ptfe, 'sleeve', true); }
      const plug = new THREE.Group(); c.grp('plug').add(plug);
      { const rr = y => .885 + (y + 1) * .02; /* taper, just inside the sleeve */
        c.add(plug, lathe([[0, PH], [rr(PH), PH], [rr(1.08), 1.08], [0, 1.08], [0, PH]]), M.trimCut, 'plug', true);
        c.add(plug, lathe([[0, -.95], [rr(-.95), -.95], [rr(-PH), -PH], [0, -PH], [0, -.95]]), M.trimCut, 'plug', true);
        for (const s of [-1, 1]) { const sh = new THREE.Shape(); const R = rr(0), x0 = PW; /* circular segment beyond the slot, in the x-z plane */
          sh.moveTo(-Math.sqrt(R * R - x0 * x0), s * x0); sh.absarc(0, 0, R, s > 0 ? Math.PI - Math.asin(x0 / R) : Math.PI + Math.asin(x0 / R), s > 0 ? Math.asin(x0 / R) : -Math.asin(x0 / R), s > 0); sh.lineTo(-Math.sqrt(R * R - x0 * x0), s * x0);
          c.add(plug, new THREE.ExtrudeGeometry(sh, {depth: PH * 2 - .004, bevelEnabled: false, curveSegments: 40}).rotateX(-Math.PI / 2).translate(0, -PH + .002, 0), M.trimCut, 'plug', true); }
      }
      const stem = new THREE.Group(); c.grp('stem').add(stem);
      c.add(stem, new THREE.CylinderGeometry(.22, .22, 1.0, 24), M.trim, 'stem', false, [0, 1.58, 0]); c.add(stem, new THREE.BoxGeometry(.3, .2, .3), M.trim, 'stem', false, [0, 2.15, 0]);
      { const g = c.grp('cover'); c.add(g, plate(['c', 1.36], ['c', .23], 1.26, 1.44), M.bonnet, 'cover', true); c.add(g, ring(.23, .42, 1.44, 1.8, 32), M.bonnet, 'cover', true); }
      { const g = c.grp('coverbolts'); c.studs(g, 'coverbolts', 1.22, 1.0, 1.58, 8, .04); }
      const lv = lever(c, c.grp('lever'), 2.27);
      return {plug, stem, lv, ex: {sleeve: [0, 1.2, 1.8], plug: [0, 2.2, 3.2], stem: [0, 2.2, 3.2], cover: [0, 3.4, 0], coverbolts: [0, 2.7, 0], lever: [0, 4.3, 0]}}; },
    update(L, o) { const a = (1 - o) * Math.PI / 2; L.plug.rotation.y = a; L.stem.rotation.y = a; L.lv.rotation.y = a; }};
}

/* ---------------- butterfly */
{ const FTF = 2.1, RD = .76;
  DEFS.bfy = {name: 'Butterfly valve', title: 'Butterfly valve in 3D', mode: 'quarter', posTitle: 'Lever position', read2Label: 'Disc angle', read2: o => Math.round(o * 90) + '° open',
    lead: 'See how a butterfly valve works: a disc in the middle of the pipe turns a quarter turn on its stem. Turn it, cut it open and pull it apart.',
    note: o => o > .03 && o < .97 ? (o >= .3 && o <= .8 ? ['tip', '<b>Throttling range.</b> Butterfly valves can regulate flow, usually between about 30% and 80% open. Below that the flow is hard to control and can erode the seat.'] : ['warn', '<b>Near shut:</b> the flow jets past the disc edge; hard to control and it can erode the seat.']) : null,
    parts: {body: {name: 'Body', fn: 'A short ring between two flanges, so the valve is light and takes little space in the line.', mat: 'Carbon steel A216 WCB or ductile iron', note: 'Body types: wafer, lug and double-flanged (shown). Face-to-face per API 609 or ISO 5752.'},
      liner: {name: 'Seat (liner)', fn: 'A soft lining inside the body. The edge of the disc presses into it when closed and seals.', mat: 'EPDM, NBR or PTFE; metal seats in high-performance valves', note: ''},
      disc: {name: 'Disc', fn: 'Stays in the flow even when open. A quarter turn takes it from edge-on (open) to across the pipe (closed).', mat: 'Ductile iron (coated), stainless steel or aluminium bronze', note: 'The disc reduces the bore a little even when fully open.'},
      stem: {name: 'Stem (shaft)', fn: 'Passes through the disc and turns it. It runs in bushings in the top and bottom of the body.', mat: 'Stainless steel', note: 'Offset (double or triple eccentric) designs move the stem behind the disc for metal seats.'},
      bush: {name: 'Bushings', fn: 'Bearing sleeves that guide the stem and take the load of the pressure on the disc.', mat: 'Bronze or PTFE-lined steel', note: ''},
      plate: {name: 'Notch plate', fn: 'A toothed plate under the lever. The lever latches into a notch, so the disc can be held at a set angle for throttling.', mat: 'Steel', note: 'Usually 10 positions between open and closed.'},
      lever: {name: 'Lever', fn: 'A quarter turn opens or closes the valve. The lever lies along the disc, so it shows the disc position.', mat: 'Carbon steel or ductile iron', note: 'Larger valves use a gearbox or an actuator.'}},
    order: ['body', 'liner', 'disc', 'stem', 'bush', 'plate', 'lever'],
    anchors: {body: [-1.1, -.75, .8], liner: [.3, -.62, .3], disc: [0, .3, .3], stem: [.1, 1.45, .1], bush: [-.3, -1.15, .2], plate: [.55, 2.05, .4], lever: [1.4, 2.32, .2]},
    cam: {home: [[6.6, 4.4, 9.6], [0, .5, 0]], ex: [[10, 10, 15], [0, 2.4, 1]]},
    tour: [{t: 'Meet the butterfly valve', p: 'A butterfly valve is short and light: a disc on a stem sits in the middle of the pipe. Drag to turn it, zoom, and tap any part.', s: {view: 'solid', open: 1, ex: 0, flow: false, sel: null}},
      {t: 'Open: disc edge-on', p: 'Cut open, the disc is edge-on to the flow. The flow (blue) passes either side of it; the disc stays in the stream even when fully open.', s: {view: 'cut', open: 1, ex: 0, flow: true, sel: 'disc'}},
      {t: 'A quarter turn closes it', p: 'Turning the lever 90° turns the stem and the disc. The disc swings across the pipe until its edge presses into the seat.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
      {t: 'Closed: disc in the liner', p: 'The disc edge squeezes into the soft liner all the way round, which seals. The flow is held back upstream.', s: {view: 'cut', open: 0, ex: 0, flow: true, sel: 'liner'}},
      {t: 'Part open: throttling', p: 'Between about 30% and 80% open, a butterfly valve can regulate flow. The notch plate holds the lever at the chosen angle.', s: {view: 'xray', open: .5, ex: 0, flow: true, sel: 'plate'}},
      {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false, sel: null}}],
    how: ['<b>Quarter turn.</b> The disc turns 90° from edge-on (open) to across the pipe (closed).', '<b>Short and light.</b> Much shorter than a gate valve, so it suits large lines, cooling water and utilities.', '<b>Disc stays in the flow.</b> Even fully open, the disc and stem cause some pressure drop and block pigging.', '<b>Can throttle.</b> Between about 30% and 80% open, with a notch plate, gearbox or actuator holding the position.'],
    foot: 'Generic concentric, rubber-lined butterfly valve with a double-flanged body (API 609 Category A style).',
    flow: {path: [[-FTF / 2 - 1.9, 0], [FTF / 2 + 1.9, 0]], r: BORE - .05, stop: [-.12, 0], gap: .14, stubs: [[-FTF / 2 - 1.9, -FTF / 2], [FTF / 2, FTF / 2 + 1.9]],
      pass: (o, u, v) => { const sn = Math.sin((1 - o) * Math.PI / 2), w = .08; if (Math.abs(u) < w) return false; if (sn < 1e-3) return true; return (u / sn) ** 2 + v * v >= 1; }},
    build(c) { const {THREE, M} = c;
      { const g = c.grp('body');
        c.add(g, alongX(lathe([[.82, -FTF / 2], [1.42, -FTF / 2], [1.42, -FTF / 2 + .24], [1.04, -FTF / 2 + .3], [1.04, FTF / 2 - .3], [1.42, FTF / 2 - .24], [1.42, FTF / 2], [.82, FTF / 2], [.82, -FTF / 2]])), M.body, 'body', true);
        for (const s of [-1, 1]) c.holes(g, s * (FTF / 2 - .12), 'body', 1.21, 8);
        c.add(g, ring(.13, .3, .98, 1.75, 32), M.body, 'body', true); c.add(g, plate(['c', .62], ['c', .13], 1.75, 1.87), M.body, 'body', true);
        c.add(g, ring(.13, .3, -1.6, -.98, 32), M.body, 'body', true); c.add(g, ring(0, .3, -1.72, -1.6, 32), M.body, 'body', true); }
      { const g = c.grp('liner'); c.add(g, alongX(lathe([[RD, -.75], [.82, -.75], [.82, .75], [RD, .75], [RD, -.75]])), M.liner, 'liner', true); }
      { const g = c.grp('bush'); for (const [a, b] of [[1.15, 1.55], [-1.5, -1.1]]) c.add(g, ring(.08, .13, a, b, 24), M.nut, 'bush', true); }
      const disc = new THREE.Group(); c.grp('disc').add(disc);
      { const geo = new THREE.CylinderGeometry(RD, RD, .16, 72).rotateZ(Math.PI / 2), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getY(i), p.getZ(i)); p.setX(i, p.getX(i) * (1 - .55 * (r / RD) ** 2)); } geo.computeVertexNormals();
        c.add(disc, geo, M.trim, 'disc'); c.add(disc, new THREE.CylinderGeometry(.13, .13, RD * 2, 24), M.trim, 'disc'); }
      const stem = new THREE.Group(); c.grp('stem').add(stem); c.add(stem, new THREE.CylinderGeometry(.075, .075, 3.85, 20), M.stem, 'stem', false, [0, .3, 0]); c.add(stem, new THREE.BoxGeometry(.16, .16, .16), M.stem, 'stem', false, [0, 2.2, 0]);
      { const g = c.grp('plate'); const pl = plate(['r', 1.4, .5], ['c', .1], 1.95, 2.02); pl.translate(.5, 0, 0); c.add(g, pl, M.yoke, 'plate');
        for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI / 2; c.add(g, new THREE.BoxGeometry(.05, .06, .04), M.dark, 'plate', false, [Math.cos(a) * 1.1 + .02, 2.05, -Math.sin(a) * 0 + .2]); } }
      const lv = lever(c, c.grp('lever'), 2.2);
      return {disc, stem, lv, ex: {liner: [1.8, 0, 0], disc: [0, 0, 3.0], stem: [0, 2.0, 3.0], bush: [-1.8, 0, 1.4], plate: [0, 2.8, 0], lever: [0, 3.6, 0]}}; },
    update(L, o) { const a = (1 - o) * Math.PI / 2; L.disc.rotation.y = Math.PI / 2 - a; L.stem.rotation.y = Math.PI / 2 - a; L.lv.rotation.y = a; }};
}

export {DEFS, css, switcher, lathe, ring, alongX, plate, orient, span};

/* site pages: one valve on screen at a time (each 3D view holds a WebGL context) */
const mounted = {};
export function show(key) { for (const k of Object.keys(mounted)) if (k !== key) { try { mounted[k].destroy(); } catch (e) {} delete mounted[k]; }
  if (mounted[key]) { mounted[key].redraw(); return; } const v = VALVES.find(x => x.key === key), P = document.getElementById('p-' + key); if (!v || !P) return; mounted[key] = mountValve(P, v.id); }
