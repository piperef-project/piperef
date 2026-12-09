/* Shell and tube heat exchanger (TEMA BEM) in 3D: how it works.
   Cooling water flows through 37 straight tubes; hot oil flows round them in the shell, zig-zagging across segmental
   baffles. Both fluids are coloured by temperature. Change the inlet temperatures, the flows, the fouling and the flow
   arrangement, and watch the duty, outlet temperatures and temperature profile.
   Generic fixed tubesheet exchanger, simplified and not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {css, switcher, lathe, alongX, orient, span} from './valves3d.js?v=20261209f';

/* ============================================================ geometry helpers */
const TAU = Math.PI * 2;
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
function closed(g) { const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
const xLathe = (pts, n = 72) => closed(alongX(lathe(shut(pts), n)));
const yLathe = pts => closed(lathe(shut(pts), 48));
function gridGeo(rows, ref) { const pos = [], idx = [], R = rows.length, C = rows[0].length;
  for (const r of rows) for (const q of r) pos.push(q[0], q[1], q[2]);
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, c, b, b, c, d); }
  return orient(pos, idx, ref); }
/* a flat shape in the (a = -z, b = y) plane made solid along x */
const xSolid = (sh, x0, x1, seg = 24) => new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: false, curveSegments: seg}).rotateY(Math.PI / 2).translate(x0, 0, 0);
/* a tube round the x axis (r0 to r1, x0 to x1) with one round hole of radius h at x = xc, on top (up = 1) or underneath (up = -1).
   Closed solid: two skins split at the hole, the hole rim and both end rings. */
function pierced(r0, r1, x0, x1, xc, h, up) { const out = [];
  for (const [r, s] of [[r0, -1], [r1, 1]]) { const e = Math.asin(Math.min(1, h / r)), c0 = up > 0 ? 0 : Math.PI;
    const phs = [...new Set([...span(0, TAU, 192), (c0 - e + TAU) % TAU, (c0 + e) % TAU].map(v => +v.toFixed(6)))].sort((a, b) => a - b);
    const dx = ph => { const y = r * Math.cos(ph), z = r * Math.sin(ph); return y * up > 0 && Math.abs(z) < h ? Math.sqrt(Math.max(0, h * h - z * z)) : 0; };
    for (const left of [true, false]) out.push(gridGeo(phs.map(ph => (left ? span(x0, xc - dx(ph), 24) : span(xc + dx(ph), x1, 24)).map(x => [x, r * Math.cos(ph), r * Math.sin(ph)])), m => [0, s * m[1], s * m[2]])); }
  out.push(gridGeo(span(0, TAU, 96).map(p => { const x = xc + h * Math.cos(p), z = h * Math.sin(p); return [[x, up * Math.sqrt(r0 * r0 - z * z), z], [x, up * Math.sqrt(r1 * r1 - z * z), z]]; }), m => [xc - m[0], 0, -m[2]]));
  for (const [x, d] of [[x0, -1], [x1, 1]]) out.push(gridGeo(span(0, TAU, 96).map(p => [[x, r0 * Math.cos(p), r0 * Math.sin(p)], [x, r1 * Math.cos(p), r1 * Math.sin(p)]]), () => [d, 0, 0]));
  return out; }

/* ============================================================ layout */
const RI = .9, RO = 1.0, XT = 3.0, TT = .15, RTS = 1.15, RT = .1, RTI = .082, PITCH = .25, CHORD = .54, XN = 2.2, XC = 3.5, HN = .3;
const BAF = [1.7, .85, 0, -.85, -1.7], WIN = [-1, 1, -1, 1, -1];   /* window of each baffle: -1 at the bottom, 1 at the top */
const TUBES = []; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (Math.abs(q + r) <= 3) TUBES.push([PITCH * r * Math.sqrt(3) / 2, PITCH * (q + r / 2)]);   /* [y, z] */

/* ============================================================ thermal model (NTU), real sizes:
   37 tubes 19.05 mm OD × 1.65 mm wall × 6 m, one tube pass; hot oil (shell) and cooling water (tubes) */
const NT = 37, LEN = 6, DO = .01905, DI = .01575, AREA = NT * Math.PI * DO * LEN, AFLOW = NT * Math.PI / 4 * DI * DI;
const OIL = {rho: 850, cp: 2100}, WAT = {rho: 1000, cp: 4180};
function thermal(on, Th1, ms, Tc1, mt, foul, counter) {
  const vt = mt / 3600 / AFLOW;
  if (!on || ms < .1 || mt < .1) return {on: false, Q: 0, Th2: Th1, Tc2: Tc1, lmtd: 0, U: 0, eff: 0, vt: on ? vt : 0, prof: null};
  const hs = 700 * Math.pow(ms / 25, .6), ht = 3200 * Math.pow(Math.max(.05, vt) / 1.16, .8), Rf = .0012 * foul, U = 1 / (1 / hs + 1 / ht + Rf + .00005), UA = U * AREA;
  const Ch = OIL.rho * ms / 3600 * OIL.cp, Cc = WAT.rho * mt / 3600 * WAT.cp, Cmin = Math.min(Ch, Cc), Cmax = Math.max(Ch, Cc), Cr = Cmin / Cmax, N = UA / Cmin;
  const eff = counter ? (Math.abs(1 - Cr) < 1e-6 ? N / (1 + N) : (1 - Math.exp(-N * (1 - Cr))) / (1 - Cr * Math.exp(-N * (1 - Cr)))) : (1 - Math.exp(-N * (1 + Cr))) / (1 + Cr);
  const Q = eff * Cmin * (Th1 - Tc1), Th2 = Th1 - Q / Ch, Tc2 = Tc1 + Q / Cc;
  const d1 = counter ? Th1 - Tc2 : Th1 - Tc1, d2 = counter ? Th2 - Tc1 : Th2 - Tc2, lmtd = Math.abs(d1 - d2) < .01 ? d1 : (d1 - d2) / Math.log(d1 / d2);
  /* temperature along the exchanger, z = 0 at the tube inlet (left) to 1 (right) */
  const prof = []; let th = counter ? Th2 : Th1, tc = Tc1; const n = 60, a = UA / Ch, b = UA / Cc;
  for (let i = 0; i <= n; i++) { prof.push([th, tc]); const dz = 1 / n, f = (h, c) => [(counter ? 1 : -1) * a * (h - c), b * (h - c)]; const k1 = f(th, tc), k2 = f(th + k1[0] * dz / 2, tc + k1[1] * dz / 2); th += k2[0] * dz; tc += k2[1] * dz; }
  return {on: true, Q: Q / 1000, Th2, Tc2, lmtd, U, eff, vt, prof, Ch, Cc}; }
const profAt = (D, z, k) => { if (!D.prof) return null; const f = Math.max(0, Math.min(1, z)) * 60, i = Math.min(59, Math.floor(f)), t = f - i; return D.prof[i][k] * (1 - t) + D.prof[i + 1][k] * t; };

const DEF = {
  name: 'Shell and tube heat exchanger', title: 'Shell and tube heat exchanger in 3D',
  lead: 'See how a shell and tube heat exchanger works: cooling water flows through the tubes, hot oil flows round them in the shell, and heat passes through the tube walls without the fluids ever mixing. Change the temperatures, flows and fouling, cut it open and pull it apart.',
  cam: {home: [[-6.6, 5.4, 12.8], [0, -.2, 0]], ex: [[-5.5, 8.5, 18.5], [0, .9, .6]]},
  order: ['shell', 'tubes', 'tubesheets', 'baffles', 'channel', 'bonnet', 'gaskets', 'saddles'],
  parts: {
    shell: {name: 'Shell and shell nozzles', fn: 'The outer pressure vessel. The shell-side fluid (here hot oil) enters at one nozzle, flows round the outside of the tubes and leaves at the other.', mat: 'Carbon steel (SA-516-70 plate or SA-106 pipe)', note: 'TEMA type E: one shell pass'},
    tubes: {name: 'Tubes', fn: 'Thin-walled tubes carry the tube-side fluid (here cooling water). Heat passes through their walls. More tubes, longer tubes or finned tubes give more area.', mat: 'Carbon steel, stainless, admiralty brass, copper-nickel or titanium', note: 'Here 37 tubes, 19.05 mm OD, 6 m long: about 13 m² of area'},
    tubesheets: {name: 'Tubesheets', fn: 'Thick plates drilled for the tubes, which are expanded or welded into the holes. They keep the two fluids apart. In a fixed tubesheet design they are welded to the shell.', mat: 'Forged carbon steel (SA-105 / SA-266), clad if needed'},
    baffles: {name: 'Baffles and tie rods', fn: 'Segmental plates that make the shell fluid zig-zag across the tubes instead of running straight along them: faster flow and better heat transfer. They also hold the tubes against vibration.', mat: 'Carbon steel plate', note: 'Baffle cut about 25% of the diameter; spacing 0.2 to 1 shell diameter'},
    channel: {name: 'Front head (channel)', fn: 'TEMA type B bonnet at the inlet end. It spreads the tube-side fluid across all the tubes. Removing it gives access to clean the inside of the tubes.', mat: 'Carbon steel'},
    bonnet: {name: 'Rear head (bonnet)', fn: 'TEMA type M bonnet at the other end. It collects the tube-side fluid leaving the tubes and leads it to the outlet nozzle.', mat: 'Carbon steel'},
    gaskets: {name: 'Gaskets', fn: 'Seal the bolted joints between the heads and the tubesheets.', mat: 'Spiral wound or double-jacketed gaskets'},
    saddles: {name: 'Saddles', fn: 'Carry the exchanger on its foundation. One saddle is usually slotted so the shell can grow with temperature.', mat: 'Carbon steel plate'}},
  anchors: {shell: [-.6, RO, -.2], tubes: [-.6, .65, 0], tubesheets: [-2.92, RTS, 0], baffles: [.85, .5, -.4], channel: [-4.1, .8, 0], bonnet: [4.1, .8, 0], gaskets: [-3.0, 1.12, .2], saddles: [1.3, -1.4, .8]},
  tour: [
    {t: 'Meet the shell and tube exchanger', p: 'The most common heat exchanger in a plant. One fluid flows inside a bundle of tubes, the other flows round them inside the shell. Heat goes from the hot fluid to the cold one through the tube walls.', s: {view: 'solid', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 0, flow: true, sel: null}},
    {t: 'Two fluids that never mix', p: 'See-through view: cooling water (left, bottom nozzle) flows along the tubes and leaves top right; hot oil enters top right and leaves bottom left. Colour shows temperature: red is the hottest (oil in), blue the coldest (water in).', s: {view: 'xray', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 0, flow: true, sel: null}},
    {t: 'Tube side', p: 'The front head spreads the water across all 37 tubes. The tubes are fixed in the tubesheets, which seal the tube side from the shell side.', s: {view: 'cut', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 0, flow: true, sel: 'tubesheets', cam: [[-6.4, 2.4, 6.6], [-2.9, -.1, 0]]}},
    {t: 'Shell side and baffles', p: 'Baffles turn the oil back and forth across the tube bundle, through the cut-out windows at the top and bottom. Crossflow at a good speed transfers far more heat than flow along the tubes.', s: {view: 'cut', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 0, flow: true, sel: 'baffles', cam: [[.6, 1.6, 10.8], [0, -.1, 0]]}},
    {t: 'Counterflow', p: 'The fluids run in opposite directions, so the coldest water meets the coldest oil and the hottest oil meets the warmest water. The temperature difference stays even along the length: see the chart in the panel.', s: {view: 'xray', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 0, flow: true, sel: null}},
    {t: 'Fouling', p: 'Scale, silt and sludge build up on the tubes and act as insulation. The overall U falls, the duty drops and the oil leaves hotter. That is why exchangers are cleaned at turnarounds.', s: {view: 'xray', on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: .8, counter: true, ex: 0, flow: true, sel: 'tubes'}},
    {t: 'Pulled apart', p: 'Heads, gaskets, shell, tubesheets, tubes and baffles. In a fixed tubesheet exchanger the shell is welded to the tubesheets, so the bundle cannot come out: shown apart only to see inside.', s: {view: 'solid', on: false, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, ex: 1, flow: false, sel: null}}],
  how: ['<b>Heat duty.</b> Q = U × A × LMTD: the overall heat transfer coefficient, the tube area and the log mean temperature difference. Each fluid then changes temperature by Q ÷ (flow × specific heat).',
    '<b>Counterflow is best.</b> With the fluids in opposite directions the cold outlet can even end up hotter than the hot outlet (a temperature cross). In co-current flow both outlets head towards the same temperature.',
    '<b>Which fluid goes where.</b> Cooling water, dirty, corrosive or high-pressure fluids usually go in the tubes (easier to clean and cheaper to make strong). Viscous fluids and those needing low pressure drop go in the shell.',
    '<b>Velocity matters.</b> Keep cooling water at about 1 to 2.5 m/s in the tubes: slower and it fouls, faster and it erodes the tubes.',
    '<b>Fixed tubesheet (TEMA BEM).</b> Cheapest and leak-tight, but the shell side cannot be cleaned mechanically and the tubes and shell must expand together. For large temperature differences use an expansion joint, U-tubes (BEU) or a floating head (AES).',
    '<b>TEMA codes.</b> Three letters: front head (B = bonnet), shell (E = one pass), rear head (M = fixed tubesheet bonnet).'],
  foot: 'Generic TEMA BEM exchanger: 37 tubes 19.05 mm × 6 m (13.3 m²), 25% cut segmental baffles. Shell side: oil (cp 2.1 kJ/kg K); tube side: cooling water.'};

/* ============================================================ engine */
export function mountHX(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  const sl = (id, label, min, max, step, val) => `<div class="pp-sl"><label for="${id}">${label}</label><b id="${id}V"></b></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`;
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('stx', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · colour shows temperature</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="hx-key" aria-hidden="true"><span id="hxK0"></span><i></i><span id="hxK1"></span></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the exchanger</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      ${sl('pTh', 'Hot oil in (shell)', 60, 200, 5, 120)}${sl('pMs', 'Oil flow', 5, 60, 1, 25)}${sl('pTc', 'Cooling water in (tubes)', 15, 40, 1, 30)}${sl('pMt', 'Water flow', 5, 70, 1, 30)}${sl('pF', 'Fouling', 0, 100, 5, 0)}
      <div style="margin-top:10px;font-size:13px;font-weight:650;color:var(--ink-2)">Flow arrangement</div><div class="gv-seg" role="group" aria-label="Flow arrangement" style="margin-top:6px"><button type="button" data-arr="1">Counterflow</button><button type="button" data-arr="0">Co-current</button></div>
      <div class="gv-read pp-read"><div><span>Duty</span><b id="pQ"></b></div><div><span>Oil out</span><b id="pTh2"></b></div><div><span>Water out</span><b id="pTc2"></b></div><div><span>LMTD</span><b id="pL"></b></div><div><span>U, W/m²K</span><b id="pU"></b></div><div><span>Tube velocity</span><b id="pVt"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 180" role="img" aria-label="Temperature along the exchanger"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a shell and tube heat exchanger works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a thermal design.</p>`;
  if (!document.getElementById('hx-css')) { const st = document.createElement('style'); st.id = 'hx-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .hot{fill:none;stroke:#DC2626;stroke-width:2.4}.v3d .pp-curve .cold{fill:none;stroke:#2563EB;stroke-width:2.4}.v3d .pp-curve .lb{fill:var(--ink-2)}
.v3d .hx-key{position:absolute;left:12px;bottom:34px;display:flex;align-items:center;gap:6px;font:600 11px Inter,system-ui,sans-serif;color:var(--ink-2);background:color-mix(in srgb,var(--sheet) 85%,transparent);padding:4px 8px;border-radius:8px;pointer-events:none}
.v3d .hx-key i{display:block;width:90px;height:8px;border-radius:4px;background:linear-gradient(90deg,hsl(238,90%,55%),hsl(190,90%,48%),hsl(120,70%,45%),hsl(55,95%,50%),hsl(0,90%,52%))}
.v3d .gv-state.cav{background:#FEE2E2;color:#991B1B}:root[data-theme=dark] .v3d .gv-state.cav{background:#3B1515;color:#FCA5A5}`; document.head.appendChild(st); }
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above and the chart still work.</div>'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), GOAL = {pos: new THREE.Vector3(), tgt: new THREE.Vector3()};
  camera.position.set(...def.cam.home[0]);
  const aim = c => { const t = new THREE.Vector3(...c[1]), p = new THREE.Vector3(...c[0]), w = stage.clientWidth || 800, h = stage.clientHeight || 600, k = w / h < .9 ? 1.45 : 1; GOAL.tgt.copy(t); GOAL.pos.copy(p.sub(t).multiplyScalar(k).add(t)); };
  let controls = null; const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true; stage.prepend(renderer.domElement);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 2, maxDistance: 30, autoRotateSpeed: .8}); controls.target.set(...def.cam.home[1]); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {body: mk(0x5B6B7F), head: mk(0x52657A), ts: mk(0x8E99A8, {m: .7, r: .35}), tube: mk(0xC7CDD5, {m: .85, r: .25}), baffle: mk(0x9AA5B3, {m: .6, r: .4}), gasket: mk(0x2B2F36, {m: .1, r: .8}), bolt: mk(0x2E3440, {m: .6, r: .5}), frame: mk(0x3A4350, {m: .4, r: .6})};
  const CUTM = new Set([M.body, M.head, M.ts, M.baffle, M.gasket]), XRM = new Set([M.body, M.head]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = pid => { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const cylX = (r, len) => new THREE.CylinderGeometry(r, r, len, 16).rotateZ(Math.PI / 2);
  const xBolts = (g, part, x0, x1, r, n, rad = .04) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; add(g, cylX(rad, x1 - x0), M.bolt, part, false, [(x0 + x1) / 2, Math.cos(a) * r, Math.sin(a) * r]); } };
  const yBolts = (g, part, x, y0, y1, r, n) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; add(g, new THREE.CylinderGeometry(.035, .035, y1 - y0, 8), M.bolt, part, false, [x + Math.cos(a) * r, (y0 + y1) / 2, Math.sin(a) * r]); } };
  const nozzle = up => yLathe(up > 0 ? [[.29, RI - .02], [.38, RI - .02], [.38, 1.5], [.55, 1.54], [.55, 1.66], [.29, 1.66]] : [[.29, -1.66], [.55, -1.66], [.55, -1.54], [.38, -1.5], [.38, -RI + .02], [.29, -RI + .02]]);
  const circ = (r, holes, hr) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false); for (const [y, z] of holes) s.holes.push(new THREE.Path().absarc(-z, y, hr, 0, TAU, true)); return s; };

  /* ---------------- shell with nozzles (oil in top right, out bottom left) */
  { const g = grp('shell');
    /* shell split at x = 0 into two pierced halves, each with its own nozzle hole */
    for (const geo of pierced(RI, RO, -XT + TT, 0, -XN, HN, -1)) add(g, geo, M.body, 'shell', true);
    for (const geo of pierced(RI, RO, 0, XT - TT, XN, HN, 1)) add(g, geo, M.body, 'shell', true);
    add(g, nozzle(1).translate(XN, 0, 0), M.body, 'shell', true); add(g, nozzle(-1).translate(-XN, 0, 0), M.body, 'shell', true);
    yBolts(g, 'shell', XN, 1.5, 1.7, .47, 8); yBolts(g, 'shell', -XN, -1.7, -1.5, .47, 8); }
  /* ---------------- tubes: one closed mesh of 37 thin-walled tubes */
  /* two closed meshes: the near tubes (z > 0) are hidden in the cut-away instead of being sliced */
  let nearTubes = null;
  { const g = grp('tubes'), one = xLathe([[RTI, -XT], [RT, -XT], [RT, XT], [RTI, XT]], 20), pa = one.attributes.position.array, ia = one.index.array;
    for (const near of [false, true]) { const pos = [], idx = [];
      for (const [y, z] of TUBES) { if ((z > .01) !== near) continue; const o = pos.length / 3; for (let i = 0; i < pa.length; i += 3) pos.push(pa[i], pa[i + 1] + y, pa[i + 2] + z); for (const i of ia) idx.push(i + o); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = add(g, geo, M.tube, 'tubes', false); if (near) nearTubes = m; } }
  /* ---------------- tubesheets */
  { const g = grp('tubesheets'); for (const x0 of [-XT, XT - TT]) add(g, xSolid(circ(RTS, TUBES, RT), x0, x0 + TT, 32), M.ts, 'tubesheets', true); }
  /* ---------------- segmental baffles with tube holes, and tie rods */
  { const g = grp('baffles'), R = RI - .02;
    BAF.forEach((x, k) => { const w = WIN[k], s = new THREE.Shape(), a0 = Math.asin(CHORD / R);
      /* plate is the circle less the window segment on side w (b = y) */
      const st = w > 0 ? Math.PI - a0 : -a0, en = w > 0 ? 2 * Math.PI + a0 : Math.PI + a0;
      for (const t of span(st, en, 80)) { const p = new THREE.Vector2(R * Math.cos(t), R * Math.sin(t)); if (t === st) s.moveTo(p.x, p.y); else s.lineTo(p.x, p.y); } s.closePath();
      for (const [y, z] of TUBES) if (w > 0 ? y + RT < CHORD : y - RT > -CHORD) s.holes.push(new THREE.Path().absarc(-z, y, RT + .004, 0, TAU, true));
      add(g, xSolid(s, x - .025, x + .025, 20), M.baffle, 'baffles', true); });
    for (const [y, z] of [[.32, .76], [-.32, -.76]]) add(g, cylX(.03, 2 * XT - 2 * TT).translate(0, y, z), M.baffle, 'baffles', false); }
  /* ---------------- heads: pierced cylinder, flange and dished end; water in at the bottom of the front head, out at the top of the rear */
  for (const [part, sg] of [['channel', -1], ['bonnet', 1]]) { const g = grp(part), up = sg > 0 ? 1 : -1, xa = sg * XT, xb = sg * (XT + 1.0);
    for (const geo of pierced(RI, RO, Math.min(xa, xb) + (sg < 0 ? 0 : .12), Math.max(xa, xb) - (sg < 0 ? .12 : 0), sg * XC, HN, up)) add(g, geo, M.head, part, true);
    add(g, xLathe(sg < 0 ? [[RI, -XT - .13], [RTS, -XT - .13], [RTS, -XT - .02], [RI, -XT - .02]] : [[RI, XT + .02], [RTS, XT + .02], [RTS, XT + .13], [RI, XT + .13]]), M.head, part, true);
    const dome = []; for (const t of span(0, Math.PI / 2, 16)) dome.push([RO * Math.cos(t), xb + sg * .5 * Math.sin(t)]); const din = []; for (const t of span(Math.PI / 2, 0, 16)) din.push([RI * Math.cos(t), xb + sg * .42 * Math.sin(t)]);
    add(g, xLathe(sg < 0 ? [...din.map(([r, x]) => [r, x]).reverse(), ...dome.reverse()] : [...dome, ...din]), M.head, part, true);
    add(g, nozzle(up).translate(sg * XC, 0, 0), M.head, part, true); yBolts(g, part, sg * XC, up > 0 ? 1.5 : -1.7, up > 0 ? 1.7 : -1.5, .47, 8);
    xBolts(g, part, sg < 0 ? -XT - .18 : XT - TT - .03, sg < 0 ? -XT + TT + .03 : XT + .18, 1.07, 16); }
  { const g = grp('gaskets'); for (const x of [-XT - .01, XT + .01]) add(g, xLathe([[RI, x - .01], [1.12, x - .01], [1.12, x + .01], [RI, x + .01]]), M.gasket, 'gaskets', true); }
  { const g = grp('saddles');
    for (const x of [-1.3, 1.3]) { const s = new THREE.Shape(); s.moveTo(-.8, -1.85); s.lineTo(.8, -1.85); for (const t of span(-.8, .8, 24).reverse()) s.lineTo(t, -Math.sqrt(.99 * .99 - Math.min(.98, t * t))); s.closePath();
      add(g, xSolid(s, x - .12, x + .12), M.frame, 'saddles', false); add(g, new THREE.BoxGeometry(.5, .08, 1.9).translate(x, -1.89, 0), M.frame, 'saddles', false); } }
  const EX = {shell: [0, 2.9, 0], tubes: [0, 0, 0], tubesheets: [0, 0, 0], baffles: [0, 0, 0], channel: [-2.0, 0, 0], bonnet: [2.0, 0, 0], gaskets: [0, 0, 2.2], saddles: [0, -1.2, 0]};
  for (const [k, v] of Object.entries(EX)) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipes and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  const tube = (r, a, b) => lathe([[r, a], [r + .04, a], [r + .04, b], [r, b], [r, a]], 32);
  for (const [x, up] of [[XN, 1], [-XN, -1], [-XC, -1], [XC, 1]]) stubs.add(new THREE.Mesh(tube(.29, up > 0 ? 1.67 : -2.6, up > 0 ? 2.6 : -1.67).translate(x, 0, 0), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  /* shell-side path: down from the top right nozzle, across each baffle window, out at the bottom left */
  const wp = [[XN, 2.6], [XN, .7], [XN - .1, -.55]];
  BAF.forEach((x, k) => { const w = WIN[k]; wp.push([x, w * .72]); if (k < BAF.length - 1) { const nx = (x + BAF[k + 1]) / 2; wp.push([nx, w * .55], [nx, -w * .55]); } });
  wp.push([-XN + .1, -.6], [-XN, -1.0], [-XN, -2.6]);
  const shellPath = new THREE.CatmullRomCurve3(wp.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal', .5), SPL = shellPath.getLength();
  const NS = 900, NTB = 520, NP = NS + NTB, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const pt = new Float32Array(NP), pz = new Float32Array(NP), pk = new Int16Array(NP), ph = new Int8Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), psp = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .12, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  const lat = i => { let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > 1); pu[i] = u; pv[i] = v; pz[i] = Math.random() * 2 - 1; psp[i] = .85 + Math.random() * .3; pk[i] = Math.floor(Math.random() * TUBES.length); };
  for (let i = 0; i < NP; i++) { lat(i); pt[i] = Math.random(); ph[i] = i < NS ? 0 : [1, 2, 2, 2, 2, 3][Math.floor(Math.random() * 6)]; }
  const tcol = new THREE.Color(), setT = (i, T) => { const u = Math.max(0, Math.min(1, (T - S.tc) / Math.max(1, S.th - S.tc))); tcol.setHSL((1 - u) * .66, .9, .5); col[i * 3] = tcol.r; col[i * 3 + 1] = tcol.g; col[i * 3 + 2] = tcol.b; };

  /* ---------------- state */
  const S = {on: true, th: 120, ms: 25, tc: 30, mt: 30, foul: 0, counter: true, k: 0, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0};
  let D = thermal(false, 120, 25, 30, 30, 0, true), need = 3, camGo = false, visible = true, last = performance.now();
  const f0 = v => Math.round(v), f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  /* temperature along the exchanger */
  const GX = z => 34 + z * 252, GY = (T, top) => 146 - T / top * 128;
  function drawChart() { const svg = $('#pCurve'), top = Math.max(60, Math.ceil((S.th + 15) / 20) * 20); let h = '';
    for (const z of [0, .25, .5, .75, 1]) h += `<line class="gd" x1="${GX(z)}" y1="16" x2="${GX(z)}" y2="146"/><text x="${GX(z)}" y="158" text-anchor="middle">${z * LEN} m</text>`;
    for (let T = 40; T < top; T += 40) h += `<line class="gd" x1="34" y1="${GY(T, top)}" x2="286" y2="${GY(T, top)}"/><text x="30" y="${GY(T, top) + 3}" text-anchor="end">${T}</text>`;
    h += `<line class="ax" x1="34" y1="146" x2="286" y2="146"/><line class="ax" x1="34" y1="12" x2="34" y2="146"/><text x="286" y="174" text-anchor="end">Along the tubes (water inlet left)</text><text x="38" y="12">Temperature, °C</text>`;
    if (D.on) { const hp = [], cp = []; for (let i = 0; i <= 60; i++) { hp.push(`${GX(i / 60).toFixed(1)},${GY(D.prof[i][0], top).toFixed(1)}`); cp.push(`${GX(i / 60).toFixed(1)},${GY(D.prof[i][1], top).toFixed(1)}`); }
      h += `<polyline class="hot" points="${hp.join(' ')}"/><polyline class="cold" points="${cp.join(' ')}"/>`;
      const arr = (z, T, dir, c) => { const x = GX(z), y = GY(T, top) - 7; return `<path d="M${x - 5 * dir} ${y - 3}L${x + 5 * dir} ${y}L${x - 5 * dir} ${y + 3}" fill="none" stroke="${c}" stroke-width="1.6"/>`; };
      h += arr(.5, profAt(D, .5, 0), S.counter ? -1 : 1, '#DC2626') + arr(.5, profAt(D, .5, 1), 1, '#2563EB');
      const tl = (z, T, txt, c, anc) => `<text x="${GX(z) + (anc === 'start' ? 3 : -3)}" y="${GY(T, top) - 4}" text-anchor="${anc}" style="fill:${c}">${txt}</text>`;
      h += tl(1, D.prof[60][0], `${f0(D.prof[60][0])}`, '#DC2626', 'end') + tl(0, D.prof[0][0], `${f0(D.prof[0][0])}`, '#DC2626', 'start') + tl(0, D.prof[0][1], `${f0(D.prof[0][1])}`, '#2563EB', 'start') + tl(1, D.prof[60][1], `${f0(D.prof[60][1])}`, '#2563EB', 'end'); }
    else h += `<text class="lb" x="160" y="80" text-anchor="middle">Stopped: no flow</text>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now;
    D = thermal(S.k > .05, S.th, S.ms * S.k, S.tc, S.mt * S.k, S.foul, S.counter);
    $('#pRun').lastChild.textContent = S.on ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.on ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    for (const [id, v, t] of [['pTh', S.th, `${S.th} °C`], ['pMs', S.ms, `${S.ms} m³/h`], ['pTc', S.tc, `${S.tc} °C`], ['pMt', S.mt, `${S.mt} m³/h`], ['pF', Math.round(S.foul * 100), S.foul > 0 ? `${Math.round(S.foul * 100)}%` : 'Clean']]) { $('#' + id).value = v; $('#' + id + 'V').textContent = t; }
    P.querySelectorAll('[data-arr]').forEach(b => b.classList.toggle('on', +b.dataset.arr === (S.counter ? 1 : 0)));
    $('#pQ').textContent = `${f0(D.Q)} kW`; $('#pTh2').textContent = D.on ? `${f0(D.Th2)} °C` : '–'; $('#pTc2').textContent = D.on ? `${f0(D.Tc2)} °C` : '–';
    $('#pL').textContent = D.on ? `${f1(D.lmtd)} °C` : '–'; $('#pU').textContent = D.on ? `${f0(D.U)}` : '–'; $('#pVt').textContent = D.on ? `${f1(D.vt)} m/s` : '–';
    $('#pVt').style.color = D.on && (D.vt < .9 || D.vt > 2.5) ? '#B91C1C' : ''; $('#pTc2').style.color = D.on && D.Tc2 > 50 ? '#B91C1C' : '';
    const clean = D.on && S.foul > 0 ? thermal(true, S.th, S.ms, S.tc, S.mt, 0, S.counter) : null, shellM = D.on ? (S.th + D.Th2) / 2 : 0, tubeM = D.on ? ((S.th + D.Th2) / 2 + (S.tc + D.Tc2) / 2) / 2 : 0;
    const w = $('#gvWarn'); let n = null;
    if (!S.on) n = ['tip', '<b>Stopped.</b> Start the cooling water first, then the hot fluid; stop in the reverse order, so the tubes never see the hot fluid without coolant.'];
    else if (!D.on || S.k < .98) n = ['tip', 'Flows starting: cooling water first, then the hot oil…'];
    else if (D.vt < .9) n = ['warn', `<b>Low tube velocity</b> (${f1(D.vt)} m/s). Cooling water below about 1 m/s lets silt settle and scale grow, and the heat transfer falls. Raise the water flow.`];
    else if (D.vt > 2.5) n = ['warn', `<b>High tube velocity</b> (${f1(D.vt)} m/s). Above about 2.5 m/s the water erodes the tube ends and the pressure drop climbs.`];
    else if (S.foul >= .3) n = ['warn', `<b>Fouled.</b> The deposits cut U from ${f0(clean.U)} to ${f0(D.U)} W/m²K and the duty from ${f0(clean.Q)} to ${f0(D.Q)} kW, so the oil leaves at ${f0(D.Th2)} °C instead of ${f0(clean.Th2)} °C. Time to clean the tubes.`];
    else if (D.Tc2 > 50) n = ['warn', `<b>Cooling water outlet ${f0(D.Tc2)} °C.</b> Above about 50 °C the hardness in cooling water comes out as scale on the tubes. Raise the water flow.`];
    else if (shellM - tubeM > 50) n = ['warn', `<b>Differential expansion.</b> The shell runs at about ${f0(shellM)} °C but the tubes at about ${f0(tubeM)} °C. A fixed tubesheet cannot take that: fit a shell expansion joint, or use a U-tube or floating head exchanger.`];
    else if (!S.counter) n = ['tip', `<b>Co-current.</b> Both fluids flow the same way, so the water can never leave hotter than the oil leaves. Duty ${f0(D.Q)} kW${clean ? '' : ''}; switch to counterflow to compare.`];
    else if (D.Tc2 > D.Th2) n = ['tip', `<b>Temperature cross.</b> The water leaves (${f0(D.Tc2)} °C) hotter than the oil leaves (${f0(D.Th2)} °C), possible only in counterflow.`];
    else n = ['tip', `<b>Counterflow.</b> ${f0(D.Q)} kW from the oil to the water: Q = U × A × LMTD = ${f0(D.U)} × ${f1(AREA)} m² × ${f1(D.lmtd)} °C. The oil drops ${f0(S.th - D.Th2)} °C, the water rises ${f0(D.Tc2 - S.tc)} °C.`];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (!D.on) { st.textContent = S.on ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; } else { st.textContent = `${f0(D.Q)} kW · oil ${f0(S.th)} → ${f0(D.Th2)} °C`; st.className = 'gv-state o'; }
    $('#hxK0').textContent = `${S.tc} °C`; $('#hxK1').textContent = `${S.th} °C`; $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawChart(); }
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = c && (CUTM.has(m) || m === M.bolt) ? [cut] : []; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : .14) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    nearTubes.visible = !c; flowM.clippingPlanes = c ? [cut] : []; flowM.depthTest = S.view === 'solid'; flowM.size = S.view === 'solid' ? .12 : .1; flowM.needsUpdate = true;
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const bx = $('#gvInfo'); if (!k) { bx.innerHTML = `<h3>Tap a part</h3><p>Tap the exchanger or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; bx.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.on = s.on; S.th = s.th; S.ms = s.ms; S.tc = s.tc; S.mt = s.mt; S.foul = s.foul; S.counter = s.counter;
    aim(s.cam || (s.ex ? def.cam.ex : def.cam.home)); camGo = true;
    if ('sel' in s) info(s.sel); applyView(); ui(true); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } v3.set(...def.anchors[k]); parts[k].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  const ZMIN = 2, ZMAX = 30, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    const kG = S.on ? 1 : 0, dk = kG - S.k; let busy = false;
    if (Math.abs(dk) > .0005) { S.k += Math.sign(dk) * Math.min(Math.abs(dk), .7 * dt); busy = true; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex); for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); }
    if (camGo && controls) { camera.position.lerp(GOAL.pos, Math.min(1, dt * 2.5)); controls.target.lerp(GOAL.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(GOAL.pos) < .05) camGo = false; need = 2; }
    flow.visible = stubs.visible = S.flow && S.ex < .05; if (flow.visible && D.on) moveFlow(dt);
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  const v = new THREE.Vector3();
  function moveFlow(dt) { const vs = .85 * (D.on ? S.ms * S.k / 25 : 0), vt = 1.3 * (D.on ? S.mt * S.k / 30 : 0);
    for (let i = 0; i < NP; i++) { const sp = psp[i]; let x, y, z, T;
      if (i < NS) { pt[i] += vs * sp * dt / SPL; if (pt[i] >= 1) { lat(i); pt[i] = 0; }
        const t = S.counter ? pt[i] : 1 - pt[i]; shellPath.getPointAt(Math.min(1, t), v); x = v.x; y = v.y;
        const inside = Math.abs(y) < RI, zr = inside ? Math.sqrt(Math.max(0, (RI - .08) ** 2 - y * y)) : .22; z = pz[i] * zr; if (!inside) x += pu[i] * .2;
        T = Math.abs(y) >= RI && x > 0 ? (S.counter ? S.th : D.Th2) : Math.abs(y) >= RI ? (S.counter ? D.Th2 : S.th) : profAt(D, (x + XT) / (2 * XT), 0); }
      else { const [ty, tz] = TUBES[pk[i]];
        if (ph[i] === 0) { ph[i] = 1; pt[i] = 0; }
        if (ph[i] === 1) { pt[i] += vt * sp * dt / 2.0; if (pt[i] >= 1) { ph[i] = 2; pt[i] = 0; } const t = pt[i]; x = -XC + (-XT + XC) * Math.max(0, (t - .6) / .4) + pu[i] * .15 * (t < .6 ? 1 : 0); y = t < .6 ? -2.6 + (2.6 + ty * .3) * t / .6 : ty * .3 + (ty - ty * .3) * (t - .6) / .4; z = t < .6 ? pv[i] * .2 : tz * (t - .6) / .4 + pv[i] * .2 * (1 - (t - .6) / .4); T = S.tc; }
        else if (ph[i] === 2) { pt[i] += vt * sp * dt / (2 * XT); if (pt[i] >= 1) { ph[i] = 3; pt[i] = 0; } x = -XT + 2 * XT * pt[i]; y = ty + pu[i] * .05; z = tz + pv[i] * .05; T = profAt(D, pt[i], 1); }
        else { pt[i] += vt * sp * dt / 2.0; if (pt[i] >= 1) { lat(i); ph[i] = 1; pt[i] = 0; } const t = pt[i]; x = XT + (XC - XT) * Math.min(1, t / .4) + pu[i] * .15 * (t > .4 ? 1 : 0); y = t < .4 ? ty + (ty * .3 - ty) * t / .4 : ty * .3 + (2.6 - ty * .3) * (t - .4) / .6; z = t < .4 ? tz * (1 - t / .4) + pv[i] * .2 * t / .4 : pv[i] * .2; T = D.Tc2; } }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; setT(i, T); }
    flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true; need = Math.max(need, 1); }
  function resize() { if (!renderer) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 560 ? 50 : 38; camera.updateProjectionMatrix(); need = 3; }
  let ro = null, io = null;
  if (renderer) { renderer.setAnimationLoop(frame); ro = new ResizeObserver(resize); ro.observe(stage); resize();
    io = new IntersectionObserver(es => { visible = es[0].isIntersecting; need = 3; }); io.observe(stage);
    controls.addEventListener('start', () => { camGo = false; }); controls.addEventListener('change', () => { need = Math.max(need, 2); });
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
    on(renderer.domElement, 'pointerdown', e => { down = [e.clientX, e.clientY]; });
    on(renderer.domElement, 'pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = renderer.domElement.getBoundingClientRect();
      ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.visible && h.object.userData.part && !h.object.userData.cap && !(S.view === 'cut' && h.point.z > .001 && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt)));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base) && h.object.userData.base !== M.bolt) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  for (const [id, key, f] of [['pTh', 'th', 1], ['pMs', 'ms', 1], ['pTc', 'tc', 1], ['pMt', 'mt', 1], ['pF', 'foul', .01]]) on($('#' + id), 'input', e => { S[key] = +e.target.value * f; ui(true); need = 3; });
  on($('#gvEx'), 'input', e => { S.exT = e.target.value / 100; aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; need = 3; });
  on($('#gvZoom'), 'input', e => setZoom(+e.target.value)); on($('#gvZoom'), 'pointerdown', () => { zDrag = true; }); on(window, 'pointerup', () => { zDrag = false; }); on(window, 'pointercancel', () => { zDrag = false; });
  on(P, 'click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b || !P.contains(b)) return;
    if (b.dataset.sw && opts.onSwitch) { opts.onSwitch(b.dataset.sw); return; }
    if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
    else if (b.dataset.arr) { S.counter = b.dataset.arr === '1'; ui(true); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'pRun') { S.on = !S.on; if (S.on) S.flow = true; ui(true); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; need = 3; });
  setStep(0); camera.position.copy(GOAL.pos); if (controls) { controls.target.copy(GOAL.tgt); controls.update(); } applyView(); ui(true);
  if (/v3debug/.test(location.search)) window.__v3 = {camera, controls, S, applyView, ui, M, scene, D: () => D, setNeed: () => { need = 3; }};
  return {
    redraw() { resize(); need = 3; },
    destroy() { if (renderer) { renderer.setAnimationLoop(null); ro && ro.disconnect(); io && io.disconnect(); controls.dispose();
        scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
        Object.values(M).forEach(m => m.dispose()); capMat.dispose(); if (scene.environment) scene.environment.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); }
      for (const [t, ev, fn, o] of lst) t.removeEventListener(ev, fn, o); P.innerHTML = ''; } };
}

/* site page */
let mounted = null;
export function hide() { if (mounted) { try { mounted.destroy(); } catch (e) {} mounted = null; } }
export function show(key) { if (key !== 'hx3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-hx3d'); if (P) mounted = mountHX(P); (window.__hiwHide = window.__hiwHide || {}).hx3d = hide; }
