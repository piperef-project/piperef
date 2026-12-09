/* Progressive cavity pump (single screw pump) in 3D: how it works.
   A single-helix steel rotor turns inside a double-helix rubber stator. The rotor's axis rolls round the stator axis,
   so sealed cavities form between them and travel from suction to discharge, carrying the liquid with them.
   Change the speed, pressure and liquid, block the discharge, run it dry, cut it open and pull it apart.
   Generic two-stage progressive cavity pump, simplified and not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {css, switcher, lathe, alongX, orient, span} from './valves3d.js?v=20261209h';

/* ============================================================ geometry helpers */
const TAU = Math.PI * 2;
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
function closed(g) { const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
const xLathe = pts => closed(alongX(lathe(shut(pts), 64)));
const yLathe = pts => closed(lathe(shut(pts), 48));
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/* one mesh from several grids of points, each grid's faces turned to point along its own ref(p) */
function mesh(parts) { const pos = [], idx = [];
  for (const [rows, ref] of parts) { const g = gridGeo(rows, ref), o = pos.length / 3; pos.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(i + o); g.dispose(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; }
function gridGeo(rows, ref) { const pos = [], idx = [], R = rows.length, C = rows[0].length;
  for (const r of rows) for (const q of r) pos.push(q[0], q[1], q[2]);
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, c, b, b, c, d); }
  return orient(pos, idx, ref); }
/* a tube round the x axis with a round hole of radius h on top at x = xc, for the suction branch (closed solid) */
function piercedTube(r0, r1, x0, x1, xc, h) { const out = [];
  for (const [r, s] of [[r0, -1], [r1, 1]]) { const e = Math.asin(Math.min(1, h / r));
    const phs = [...new Set([...span(0, TAU, 192), e, TAU - e].map(v => +v.toFixed(6)))].sort((a, b) => a - b);
    const dx = ph => { const y = r * Math.cos(ph), z = r * Math.sin(ph); return y > 0 && Math.abs(z) < h ? Math.sqrt(Math.max(0, h * h - z * z)) : 0; };
    for (const left of [true, false]) out.push(gridGeo(phs.map(ph => (left ? span(x0, xc - dx(ph), 24) : span(xc + dx(ph), x1, 24)).map(x => [x, r * Math.cos(ph), r * Math.sin(ph)])), m => [0, s * m[1], s * m[2]])); }
  out.push(gridGeo(span(0, TAU, 96).map(p => { const x = xc + h * Math.cos(p), z = h * Math.sin(p); return [[x, Math.sqrt(r0 * r0 - z * z), z], [x, Math.sqrt(r1 * r1 - z * z), z]]; }), m => [xc - m[0], 0, -m[2]]));
  for (const [x, d] of [[x0, -1], [x1, 1]]) out.push(gridGeo(span(0, TAU, 96).map(p => [[x, r0 * Math.cos(p), r0 * Math.sin(p)], [x, r1 * Math.cos(p), r1 * Math.sin(p)]]), () => [d, 0, 0]));
  return out; }

/* ============================================================ pump geometry and data
   Rotor: round section (radius RR) whose centre sits E off the rotor axis and turns along the rotor (pitch PR).
   Stator: slot-shaped section (two half circles of radius RS, 4E apart) that turns along the stator (pitch PS = 2 PR). */
const E = .12, RR = .275, RS = .28, PR = 1.2, PS = 2 * PR, X0 = .1, X1 = 4.9, RE = .645, BX = -.75;
const phiS = x => TAU * x / PS;
/* point on the slot outline, s from 0 to 1, in slot coordinates (p along the slot, q across) */
const SL = 4 * E, PERIM = 2 * SL + TAU * RS;
function slot(s) { let L = ((s % 1) + 1) % 1 * PERIM;
  if (L < Math.PI * RS) { const t = -Math.PI / 2 + L / RS; return [2 * E + RS * Math.cos(t), RS * Math.sin(t)]; } L -= Math.PI * RS;
  if (L < SL) return [2 * E - L, RS]; L -= SL;
  if (L < Math.PI * RS) { const t = Math.PI / 2 + L / RS; return [-2 * E + RS * Math.cos(t), RS * Math.sin(t)]; } L -= Math.PI * RS;
  return [-2 * E + L, -RS]; }
const toW = (x, p, q) => { const a = phiS(x), c = Math.cos(a), s = Math.sin(a); return [x, p * c - q * s, p * s + q * c]; };
/* half width of the slot at slot coordinate p */
const halfW = p => Math.abs(p) <= 2 * E ? RS : Math.sqrt(Math.max(0, RS * RS - (Math.abs(p) - 2 * E) ** 2));
/* real pump: e = 12 mm, rotor 55 mm, stator pitch 240 mm, two stages (12 bar) */
const VREV = 4 * .012 * .055 * .24, STAGES = 2, PMAX = 12, FL = {water: {mu: 1, name: 'Water', c: [.2, .5, 1]}, oil: {mu: 100, name: 'Oil (100 cP)', c: [.95, .62, .12]}, paste: {mu: 10000, name: 'Paste / sludge', c: [.5, .34, .2]}};
function perf(n, p, fl, blk, dry) {
  if (n < 1) return {on: false, q: 0, slip: 0, fill: 1, pw: 0, pr: 0};
  const mu = FL[fl].mu, slip = Math.min(.95, .012 * Math.pow(Math.max(0, p), 1.3) / Math.sqrt(mu)), fill = mu > 1000 ? Math.min(1, 220 / n) : 1, qth = VREV * n * 60;
  const q = dry || blk ? 0 : qth * fill * (1 - slip);
  const pw = (dry ? .2 : 0) + (blk ? qth * fill : q) / 3600 * p * 1e5 / 1000 / .8 + .004 * n * (1 + .25 * Math.log10(mu));
  return {on: true, q, qth, slip: dry || blk ? 0 : slip, fill, pw, pr: p}; }

const DEF = {
  name: 'Progressive cavity pump', title: 'Progressive cavity pump in 3D',
  lead: 'See how a progressive cavity (single screw) pump works: a corkscrew rotor rolls inside a rubber stator, and sealed cavities carry the liquid from end to end without churning it. Change the speed, pressure and liquid, cut it open and pull it apart.',
  cam: {home: [[-.4, 5.6, 16.4], [.4, 0, 0]], ex: [[0, 8.6, 21.5], [.6, .8, .8]]},
  order: ['rotor', 'stator', 'coupling', 'casing', 'discharge', 'seal', 'bearings', 'tierods', 'drive', 'base'],
  parts: {
    rotor: {name: 'Rotor', fn: 'A hard steel single helix, round in section but offset from its own axis. As it turns, its axis rolls round the stator axis, and its contact lines with the stator move along the pump.', mat: 'Hard-chromed tool steel or stainless; ceramic coated for abrasive slurries'},
    stator: {name: 'Stator', fn: 'A rubber lining moulded as a double helix (twice the rotor pitch) inside a steel tube. The rotor squeezes into it, so the cavities between them are sealed. Each full stator pitch is one stage, good for about 6 bar.', mat: 'Nitrile, EPDM or Viton rubber bonded in a steel tube', note: 'The rubber is the wearing part; it is chosen for the liquid and temperature'},
    coupling: {name: 'Coupling rod and joints', fn: 'The rotor head wobbles round the stator axis, but the drive shaft just turns. A coupling rod with a universal or pin joint at each end connects the two.', mat: 'Steel rod, pin or gear joints sealed in rubber sleeves'},
    casing: {name: 'Suction housing', fn: 'Where the liquid comes in, through the branch on top, and flows round the coupling rod into the first cavity.', mat: 'Cast iron, stainless or carbon steel'},
    discharge: {name: 'Discharge end', fn: 'Collects the liquid leaving the last cavity and leads it to the outlet flange.', mat: 'Same as the suction housing'},
    seal: {name: 'Mechanical seal', fn: 'Seals the drive shaft where it enters the suction housing. Only suction pressure is on it, because the stator holds the discharge pressure.', mat: 'Single mechanical seal or packing'},
    bearings: {name: 'Bearing housing and drive shaft', fn: 'Carries the drive shaft on rolling bearings and takes the axial push of the rotor.', mat: 'Cast iron housing, steel shaft'},
    tierods: {name: 'Tie rods', fn: 'Clamp the stator between the suction housing and the discharge end. Loosen them to slide the stator off for replacement.', mat: 'Steel rods and nuts'},
    drive: {name: 'Gear motor', fn: 'PC pumps run slowly (100–500 rpm, slower for thick or abrasive liquids), so a gear reducer sits between the motor and the pump. A VFD sets the flow.', mat: 'Helical gear reducer with TEFC motor'},
    base: {name: 'Baseplate', fn: 'Holds the long pump and its drive in line.', mat: 'Fabricated steel'}},
  anchors: {rotor: [2.4, .3, 0], stator: [3.2, .72, 0], coupling: [-.8, .1, 0], casing: [-1.2, .72, 0], discharge: [5.4, .8, 0], seal: [-1.82, .4, 0], bearings: [-2.4, .5, 0], tierods: [1.4, .88, .1], drive: [-4.8, .6, 0], base: [5.6, -1.25, 1.2]},
  tour: [
    {t: 'Meet the progressive cavity pump', p: 'A gear motor turns a long steel rotor inside a rubber stator. Liquid comes in at the top of the suction housing and leaves from the far end. It is a positive displacement pump with no valves.', s: {view: 'solid', run: true, n: 300, p: 6, fl: 'oil', blk: false, dry: false, ex: 0, flow: true, sel: null}},
    {t: 'One rotor, one stator', p: 'The rotor is a single helix; the stator is a double helix with twice the pitch. The rotor rolls round inside it, its axis circling the stator axis, always touching the rubber along sealing lines.', s: {view: 'cut', run: true, n: 300, p: 6, fl: 'oil', blk: false, dry: false, ex: 0, flow: true, sel: 'rotor', cam: [[1.6, 2.4, 6.0], [2.4, 0, 0]]}},
    {t: 'The cavities travel', p: 'Between the rotor and the stator are sealed pockets. As the rotor turns they move steadily from suction to discharge, one stator pitch per turn, carrying the liquid without squeezing or churning it.', s: {view: 'xray', run: true, n: 200, p: 6, fl: 'oil', blk: false, dry: false, ex: 0, flow: true, sel: null, cam: [[2.4, 3.2, 5.4], [2.4, 0, 0]]}},
    {t: 'Coupling rod and joints', p: 'The rotor head wobbles round the centre while the drive shaft only turns, so a coupling rod with a joint at each end links them.', s: {view: 'cut', run: true, n: 200, p: 6, fl: 'oil', blk: false, dry: false, ex: 0, flow: true, sel: 'coupling', cam: [[-1.4, 1.8, 4.4], [-.9, 0, 0]]}},
    {t: 'Slip', p: 'With thin liquid and high pressure, some liquid leaks back over the sealing lines, so the flow falls below the displacement. Thick liquids hardly slip. Compare the lines on the chart in the panel.', s: {view: 'solid', run: true, n: 300, p: 12, fl: 'water', blk: false, dry: false, ex: 0, flow: true, sel: null}},
    {t: 'Never run it dry', p: 'The liquid cools and lubricates the rubber. Running dry burns the stator in seconds, and a blocked discharge overloads the pump and tears the rubber: fit dry-run and pressure protection.', s: {view: 'xray', run: true, n: 300, p: 6, fl: 'oil', blk: false, dry: true, ex: 0, flow: true, sel: null}},
    {t: 'Pulled apart', p: 'Rotor, stator, coupling rod, housings, seal, bearings and drive. Tap a part, or a name in the Parts list. Tick Part labels to name them all.', s: {view: 'solid', run: false, n: 300, p: 6, fl: 'oil', blk: false, dry: false, ex: 1, flow: false, sel: null}}],
  how: ['<b>Moving cavities.</b> A single-helix rotor in a double-helix stator leaves sealed cavities between them. As the rotor turns, the cavities move from suction to discharge at a steady rate, so the flow is smooth, with almost no pulsation.',
    '<b>Flow follows speed.</b> Each turn moves a fixed volume (4 × eccentricity × rotor diameter × stator pitch). Double the speed, double the flow; pressure only adds a little slip.',
    '<b>Pressure by stages.</b> Each stator pitch is one stage of about 6 bar. Longer stators with more stages give more pressure.',
    '<b>Gentle and good at thick liquids.</b> It moves sludge, paste, slurries, polymers and shear-sensitive liquids that would choke or damage a centrifugal pump, and it can lift its own suction.',
    '<b>Protect the stator.</b> Never run dry, never against a closed valve: use dry-run protection (temperature or flow) and a pressure switch or relief valve on the discharge.',
    '<b>Where they are used.</b> Wastewater sludge, crude and oily water, drilling mud, chemical dosing, food, paper stock and polymer transfer.'],
  foot: 'Generic two-stage progressive cavity pump: 12 mm eccentricity, 55 mm rotor, 240 mm stator pitch, 0.63 L per turn, 12 bar maximum.'};

/* ============================================================ engine */
export function mountPCP(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('pcp', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · shown slowed down</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the pump</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      <div class="pp-sl"><label for="pN">Speed</label><b id="pNV"></b></div><input type="range" id="pN" min="50" max="500" step="10" value="300" aria-label="Speed in rpm">
      <div class="pp-sl"><label for="pP">Discharge pressure</label><b id="pPV"></b></div><input type="range" id="pP" min="0" max="12" step=".5" value="6" aria-label="Discharge pressure in bar">
      <div style="margin-top:10px;font-size:13px;font-weight:650;color:var(--ink-2)">Liquid</div><div class="gv-seg" role="group" aria-label="Liquid" style="margin-top:6px"><button type="button" data-fl="water">Water</button><button type="button" data-fl="oil">Oil</button><button type="button" data-fl="paste">Paste</button></div>
      <div class="gv-chk" style="margin-top:10px"><label><input type="checkbox" id="pBlk"> Discharge valve closed</label><label><input type="checkbox" id="pDry"> Suction tank empty (dry)</label></div>
      <div class="gv-read pp-read"><div><span>Flow</span><b id="pQ"></b></div><div><span>Pressure</span><b id="pPr"></b></div><div><span>Slip</span><b id="pS"></b></div><div><span>Power</span><b id="pW"></b></div><div><span>Per turn</span><b id="pV"></b></div><div><span>Stator</span><b id="pT"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 180" role="img" aria-label="Flow against pressure for three liquids"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a progressive cavity pump works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a pump datasheet.</p>`;
  if (!document.getElementById('pc-css')) { const st = document.createElement('style'); st.id = 'pc-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .c1{fill:none;stroke-width:1.6}.v3d .pp-curve .on{stroke-width:2.8}.v3d .pp-curve .mn{fill:none;stroke:var(--ink-2);stroke-width:1.2;stroke-dasharray:5 3}
.v3d .pp-curve .lb{fill:var(--ink-2)}.v3d .pp-curve .dp{fill:#fff;stroke:var(--accent);stroke-width:3}
.v3d .gv-state.cav{background:#FEE2E2;color:#991B1B}:root[data-theme=dark] .v3d .gv-state.cav{background:#3B1515;color:#FCA5A5}`; document.head.appendChild(st); }
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above and the chart still work.</div>'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), GOAL = {pos: new THREE.Vector3(), tgt: new THREE.Vector3()};
  camera.position.set(...def.cam.home[0]);
  const aim = c => { const t = new THREE.Vector3(...c[1]), p = new THREE.Vector3(...c[0]), w = stage.clientWidth || 800, h = stage.clientHeight || 600, k = w / h < .9 ? 1.5 : 1; GOAL.tgt.copy(t); GOAL.pos.copy(p.sub(t).multiplyScalar(k).add(t)); };
  let controls = null; const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true; stage.prepend(renderer.domElement);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 2, maxDistance: 34, autoRotateSpeed: .8}); controls.target.set(...def.cam.home[1]); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {body: mk(0x5B6B7F), tube: mk(0x4E5E72), rubber: mk(0x2A2D33, {m: 0, r: .75}), rotor: mk(0xD5DAE1, {m: .95, r: .15}), steel: mk(0xA9B2BD, {m: .9, r: .28}), boot: mk(0x1F2328, {m: 0, r: .8}),
    bolt: mk(0x2E3440, {m: .6, r: .5}), seal: mk(0xC08A3E, {m: .8, r: .3}), motor: mk(0x2F6DB5, {m: .35, r: .45}), base: mk(0x3A4350, {m: .4, r: .6})};
  const CUTM = new Set([M.body, M.tube, M.rubber, M.seal, M.boot]), XRM = new Set([M.body, M.tube, M.rubber]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = pid => { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const cylX = (r, len) => new THREE.CylinderGeometry(r, r, len, 24).rotateZ(Math.PI / 2);
  const xBolts = (g, part, x0, x1, r, n, rad = .045) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; add(g, cylX(rad, x1 - x0), M.bolt, part, false, [(x0 + x1) / 2, Math.cos(a) * r, Math.sin(a) * r]); } };

  /* ---------------- rotor: single helix, round section offset E from its axis */
  const rotor = new THREE.Group();
  { const g = grp('rotor'); g.add(rotor); const xa = -.02, xb = X1 - .01, NX = 160, NA = 40, c = x => [E * Math.cos(TAU * x / PR), E * Math.sin(TAU * x / PR)];
    const side = span(xa, xb, NX).map(x => { const [u, v] = c(x); return span(0, TAU, NA).map(a => [x, u + RR * Math.cos(a), v + RR * Math.sin(a)]); });
    const cap = x => { const [u, v] = c(x); return span(0, TAU, NA).map(a => [[x, u, v], [x, u + RR * Math.cos(a), v + RR * Math.sin(a)]]); };
    add(rotor, mesh([[side, m => { const [u, v] = c(m[0]); return [0, m[1] - u, m[2] - v]; }], [cap(xa), () => [-1, 0, 0]], [cap(xb), () => [1, 0, 0]]]), M.rotor, 'rotor', false);
    add(rotor, cylX(.17, .34).translate(xa - .17, E, 0), M.rotor, 'rotor', false); }
  /* ---------------- stator: rubber with a double-helix slot, bonded in a steel tube with flanges */
  { const g = grp('stator'), NX = 200, NS = 72;
    const inner = span(X0, X1, NX).map(x => span(0, 1, NS).map(s => { const [p, q] = slot(s); return toW(x, p, q); }));
    const RO = RE - .008, ring = x => span(0, 1, NS).map(s => { const [p, q] = slot(s), w = toW(x, p, q), a = Math.atan2(w[2], w[1]); return [w, [x, RO * Math.cos(a), RO * Math.sin(a)]]; });
    const outer = span(X0, X1, NX).map(x => span(0, 1, NS).map(s => { const [p, q] = slot(s), w = toW(x, p, q), a = Math.atan2(w[2], w[1]); return [x, RO * Math.cos(a), RO * Math.sin(a)]; }));
    add(g, mesh([[inner, m => [0, -m[1], -m[2]]], [outer, m => [0, m[1], m[2]]], [ring(X0), () => [-1, 0, 0]], [ring(X1), () => [1, 0, 0]]]), M.rubber, 'stator', true);
    add(g, xLathe([[RE, X0], [1.0, X0], [1.0, X0 + .15], [.72, X0 + .15], [.72, X1 - .15], [1.0, X1 - .15], [1.0, X1], [RE, X1]]), M.tube, 'stator', true); }
  /* ---------------- coupling rod with a joint at each end */
  const rodG = new THREE.Group(), shaftJ = new THREE.Group();
  { const g = grp('coupling'); g.add(rodG); add(rodG, cylX(.11, 1).translate(.5, 0, 0), M.steel, 'coupling', false);
    for (const x of [0, 1]) add(rodG, new THREE.SphereGeometry(.2, 24, 16).scale(1.25, 1, 1).translate(x, 0, 0), M.boot, 'coupling', false); }
  /* ---------------- suction housing with the branch on top */
  { const g = grp('casing');
    for (const geo of piercedTube(.62, .72, -1.55, -.05, BX, .3)) add(g, geo, M.body, 'casing', true);
    add(g, xLathe([[.62, -.06], [1.0, -.06], [1.0, X0], [.62, X0]]), M.body, 'casing', true);
    add(g, xLathe([[.17, -1.7], [.72, -1.7], [.72, -1.54], [.17, -1.54]]), M.body, 'casing', true);
    add(g, yLathe([[.29, .63], [.38, .63], [.38, 1.46], [.76, 1.5], [.76, 1.66], [.29, 1.66]]).translate(BX, 0, 0), M.body, 'casing', true);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; add(g, new THREE.CylinderGeometry(.045, .045, .24, 10), M.bolt, 'casing', false, [BX + Math.cos(a) * .6, 1.58, Math.sin(a) * .6]); }
    add(g, box(-1.4, -.3, -1.25, -.66, -.3, .3), M.body, 'casing', true); }
  /* ---------------- discharge end */
  { const g = grp('discharge');
    add(g, xLathe([[.35, X1], [1.0, X1], [1.0, X1 + .15], [.52, X1 + .22], [.44, X1 + .7], [.8, X1 + .7], [.8, X1 + .86], [.35, X1 + .86]]), M.body, 'discharge', true);
    xBolts(g, 'discharge', X1 + .66, X1 + .9, .64, 8); add(g, box(X1 + .25, X1 + .55, -1.25, -.4, -.25, .25), M.body, 'discharge', true); }
  /* ---------------- tie rods */
  { const g = grp('tierods'); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, y = Math.cos(a) * .88, z = Math.sin(a) * .88; add(g, cylX(.045, X1 + .25 - (-.25)).translate((X1 - .25 + .25) / 2 + 0, y, z), M.steel, 'tierods', false); for (const x of [-.12, X1 + .08]) add(g, cylX(.08, .1).translate(x, y, z), M.bolt, 'tierods', false); } }
  /* ---------------- seal, bearing housing, drive shaft */
  const dshaft = new THREE.Group();
  { const g = grp('seal'); add(g, xLathe([[.17, -1.98], [.4, -1.98], [.4, -1.7], [.17, -1.7]]), M.seal, 'seal', true); for (const s of [-1, 1]) add(g, cylX(.035, .3), M.bolt, 'seal', false, [-1.84, 0, s * .32]); }
  { const g = grp('bearings'); g.add(dshaft); add(dshaft, cylX(.15, 1.75).translate(-2.2, 0, 0), M.rotor, 'bearings', false); add(dshaft, box(-1.5, -1.4, .12, .2, -.04, .04), M.steel, 'bearings', false);
    add(g, xLathe([[.16, -3.0], [.52, -3.0], [.52, -2.0], [.16, -2.0]]), M.body, 'bearings', true); add(g, box(-2.9, -2.1, -1.25, -.45, -.2, .2), M.body, 'bearings', true); }
  { const g = grp('drive');
    add(g, box(-3.95, -3.0, -.65, .65, -.6, .6), M.tube, 'drive', false); add(g, box(-3.95, -3.0, -1.25, -.65, -.5, .5), M.tube, 'drive', false);
    add(g, xLathe([[0, -6.1], [.48, -6.1], [.6, -5.9], [.6, -3.95], [0, -3.95]]), M.motor, 'drive', false);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; if (Math.abs(Math.cos(a) + 1) < .4) continue; add(g, new THREE.BoxGeometry(1.8, .1, .04).translate(-4.95, .64, 0).rotateX(a), M.motor, 'drive', false); }
    add(g, box(-5.2, -4.7, .55, .95, -.25, .25), M.motor, 'drive', false); add(g, box(-5.8, -4.2, -1.25, -.5, -.3, .3), M.motor, 'drive', false); }
  { const g = grp('base'); add(g, box(-6.3, 6.0, -1.4, -1.25, -1.1, 1.1), M.base, 'base', false); }
  const EX = {rotor: [0, 0, 2.4], stator: [0, 1.9, 0], coupling: [-.4, 0, 2.6], casing: [-.3, 0, 0], discharge: [1.6, 0, 0], seal: [-1.0, 0, 1.8], bearings: [-1.6, 0, 0], tierods: [0, 3.2, 0], drive: [-2.4, 0, 0], base: [0, -1.0, 0]};
  for (const [k, v] of Object.entries(EX)) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipes and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  const tube = (r, a, b) => lathe([[r, a], [r + .04, a], [r + .04, b], [r, b], [r, a]], 40);
  stubs.add(new THREE.Mesh(tube(.29, 1.67, 2.9).translate(BX, 0, 0), pipeM), new THREE.Mesh(alongX(tube(.35, X1 + .87, 7.2)), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const NP = 900, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const ph = new Int8Array(NP), px = new Float32Array(NP), pt = new Float32Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), pf = new Float32Array(NP), pq = new Float32Array(NP), ps = new Int8Array(NP), psp = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .1, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  const lat = i => { let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > 1); pu[i] = u; pv[i] = v; pf[i] = .15 + .7 * Math.random(); pq[i] = (Math.random() * 2 - 1) * .7; psp[i] = .85 + Math.random() * .3; };
  /* rotor section centre along the slot at x for rotor angle T: d = 2E cos(phiS(x) - T) */
  const dOf = (x, T) => 2 * E * Math.cos(phiS(x) - T);
  const pickSide = (x, T) => { const d = dOf(x, T), rp = 2 * E - d, rn = 2 * E + d; return Math.random() * (rp + rn) < rp ? 1 : -1; };
  /* ph 0 = down the suction branch, 1 = through the suction housing, 2 = riding in a cavity, 3 = out of the discharge */

  /* ---------------- state */
  const S = {run: true, n: 300, nT: 300, k: 0, p: 6, pr: 6, fl: 'oil', blk: false, dry: false, heat: 0, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0, T: 0};
  for (let i = 0; i < NP; i++) { lat(i); const r = Math.random(); if (r < .12) { ph[i] = 0; pt[i] = Math.random(); } else if (r < .22) { ph[i] = 1; pt[i] = Math.random(); } else if (r < .85) { ph[i] = 2; px[i] = X0 + Math.random() * (X1 - X0); ps[i] = pickSide(px[i], 0); } else { ph[i] = 3; px[i] = X1 + Math.random() * 2.3; } }
  let D = perf(0, 6, 'oil', false, false), need = 3, camGo = false, visible = true, last = performance.now();
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  /* flow against pressure for the three liquids at the set speed */
  const GX = p => 34 + p / 12 * 256, GY = (q, top) => 148 - q / top * 130;
  function drawChart() { const svg = $('#pCurve'), n = S.nT, top = Math.max(1, VREV * 500 * 60 * 1.05); let h = '';
    for (const p of [0, 3, 6, 9, 12]) h += `<line class="gd" x1="${GX(p)}" y1="14" x2="${GX(p)}" y2="148"/><text x="${GX(p)}" y="160" text-anchor="middle">${p}</text>`;
    for (const q of [5, 10, 15, 20]) if (q < top) h += `<line class="gd" x1="34" y1="${GY(q, top)}" x2="290" y2="${GY(q, top)}"/><text x="30" y="${GY(q, top) + 3}" text-anchor="end">${q}</text>`;
    h += `<line class="ax" x1="34" y1="148" x2="290" y2="148"/><line class="ax" x1="34" y1="12" x2="34" y2="148"/><text x="290" y="175" text-anchor="end">Pressure, bar</text><text x="38" y="12">Flow, m³/h at ${n} rpm</text>`;
    const qth = VREV * n * 60; h += `<line class="mn" x1="34" y1="${GY(qth, top)}" x2="290" y2="${GY(qth, top)}"/><text x="288" y="${GY(qth, top) - 4}" text-anchor="end">Displacement</text>`;
    const cols = {water: '#2563EB', oil: '#D97706', paste: '#7C4A1E'};
    for (const k of ['paste', 'oil', 'water']) { const pts = []; for (let p = 0; p <= 12.01; p += .5) pts.push(`${GX(p).toFixed(1)},${GY(perf(n, p, k, false, false).q, top).toFixed(1)}`); h += `<polyline class="c1${k === S.fl ? ' on' : ''}" stroke="${cols[k]}" points="${pts.join(' ')}"/>`; }
    h += `<text x="${GX(12) - 2}" y="${GY(perf(n, 12, 'water', 0, 0).q, top) + 12}" text-anchor="end" style="fill:${cols.water}">Water</text>`;
    if (D.on && !S.dry && !S.blk) h += `<circle class="dp" cx="${GX(S.pr)}" cy="${GY(D.q, top)}" r="5"/>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now;
    D = perf(S.n * S.k, S.pr, S.fl, S.blk, S.dry);
    $('#pRun').lastChild.textContent = S.run ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.run ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    $('#pN').value = S.nT; $('#pNV').textContent = `${S.nT} rpm`; $('#pP').value = S.p; $('#pPV').textContent = `${f1(S.p)} bar g`; $('#pBlk').checked = S.blk; $('#pDry').checked = S.dry;
    P.querySelectorAll('[data-fl]').forEach(b => b.classList.toggle('on', b.dataset.fl === S.fl));
    $('#pQ').textContent = `${f1(D.q)} m³/h`; $('#pPr').textContent = `${f1(S.pr)} bar`; $('#pS').textContent = D.on && !S.dry && !S.blk ? `${Math.round(D.slip * 100)}%` : '–'; $('#pW').textContent = `${f1(D.pw)} kW`; $("#pV").textContent = `${(VREV * 1000).toFixed(2)} L`;
    const ht = S.heat; $('#pT').textContent = ht > .6 ? 'Burning' : ht > .15 ? 'Hot' : 'OK'; $('#pT').style.color = ht > .15 ? '#B91C1C' : ''; $('#pPr').style.color = S.pr > PMAX ? '#B91C1C' : '';
    const w = $('#gvWarn'); let n = null;
    if (!S.run) n = ['tip', '<b>Stopped.</b> Fill the pump with liquid before the first start; the rubber stator must never turn dry.'];
    else if (!D.on) n = ['tip', 'Starting up…'];
    else if (S.dry) n = ['warn', '<b>Running dry.</b> No liquid to cool and lubricate the rubber: the stator heats up and burns in seconds, then tears. Stop at once. Fit dry-run protection (stator temperature sensor or flow switch).'];
    else if (S.blk) n = ['warn', `<b>Discharge blocked.</b> A positive displacement pump keeps pushing, so the pressure climbs past the ${PMAX} bar the two stages can hold (now ${f1(S.pr)} bar). The rubber tears, the joints or the pipe fail. Use a pressure switch or relief valve.`];
    else if (D.fill < .98) n = ['warn', `<b>Too fast for this paste.</b> Thick liquid cannot flow into the cavities fast enough, so they only fill ${Math.round(D.fill * 100)}%. Slow down: thick and abrasive liquids need 50–200 rpm.`];
    else if (D.slip > .2) n = ['warn', `<b>High slip.</b> ${Math.round(D.slip * 100)}% of the displacement leaks back over the sealing lines (thin liquid at high pressure). Use more stages, or a tighter stator fit.`];
    else n = ['tip', `<b>Smooth, steady flow.</b> ${f1(D.q)} m³/h at ${S.nT} rpm, ${Math.round(D.slip * 100)}% slip. Change the speed and the flow follows it; the cavities keep the liquid in one piece.`];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (!D.on) { st.textContent = S.run ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; }
    else if (S.dry) { st.textContent = 'Running dry'; st.className = 'gv-state cav'; } else if (S.blk) { st.textContent = 'Discharge blocked'; st.className = 'gv-state cav'; }
    else { st.textContent = `Pumping ${f1(D.q)} m³/h`; st.className = 'gv-state o'; }
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawChart(); }
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = c && (CUTM.has(m) || m === M.bolt) ? [cut] : []; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : m === M.rubber ? .28 : .16) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    flowM.clippingPlanes = c ? [cut] : []; flowM.needsUpdate = true;
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const bx = $('#gvInfo'); if (!k) { bx.innerHTML = `<h3>Tap a part</h3><p>Tap the pump or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; bx.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.run = s.run; S.nT = s.n; S.p = s.p; S.fl = s.fl; S.blk = s.blk; S.dry = s.dry; if (!s.dry) S.heat = 0;
    aim(s.cam || (s.ex ? def.cam.ex : def.cam.home)); camGo = true;
    if ('sel' in s) info(s.sel); applyView(); ui(true); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } v3.set(...def.anchors[k]); parts[k].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  const ZMIN = 2, ZMAX = 34, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- kinematics: rotor turns by -T about its own axis while its axis circles the stator axis */
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function pose() { const T = S.T; rotor.rotation.x = -T; rotor.position.set(0, E * Math.cos(T), E * Math.sin(T)); dshaft.rotation.x = -T;
    tmpA.set(-1.35, 0, 0); tmpB.set(-.36, 2 * E * Math.cos(T), 0);
    rodG.position.copy(tmpA); const dir = tmpB.clone().sub(tmpA), L = dir.length(); rodG.scale.set(L, 1, 1); rodG.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize()); }
  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    const kG = S.run ? 1 : 0, dk = kG - S.k; let busy = false;
    if (Math.abs(dk) > .0005) { S.k += Math.sign(dk) * Math.min(Math.abs(dk), .7 * dt); busy = true; }
    if (Math.abs(S.n - S.nT) > .5) { S.n += Math.sign(S.nT - S.n) * Math.min(Math.abs(S.nT - S.n), 300 * dt); busy = true; }
    const pGoal = S.blk && S.k > .02 ? 18 : S.p; if (Math.abs(pGoal - S.pr) > .02) { S.pr += Math.sign(pGoal - S.pr) * Math.min(Math.abs(pGoal - S.pr), (S.blk ? 4 : 30) * dt); busy = true; }
    const hGoal = S.dry && S.k > .02 ? 1 : 0; if (Math.abs(hGoal - S.heat) > .002) { S.heat += Math.sign(hGoal - S.heat) * Math.min(Math.abs(hGoal - S.heat), (hGoal ? .12 : .3) * dt); busy = true;
      M.rubber.emissive = new THREE.Color(0xC2410C); M.rubber.emissiveIntensity = S.heat * .9; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    const om = 1.6 * (S.n / 300) * S.k; if (om > 0) { S.T += om * dt; pose(); need = Math.max(need, 1); }
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex); for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); }
    if (camGo && controls) { camera.position.lerp(GOAL.pos, Math.min(1, dt * 2.5)); controls.target.lerp(GOAL.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(GOAL.pos) < .05) camGo = false; need = 2; }
    flow.visible = stubs.visible = S.flow && S.ex < .05 && !S.dry; if (flow.visible) moveFlow(dt, om);
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  function moveFlow(dt, om) { if (om <= 0) return; const vc = PS * om / TAU, net = D.on && D.qth > 0 ? D.q / D.qth : 0, T = S.T, cc = FL[S.fl].c;
    for (let i = 0; i < NP; i++) { const sp = psp[i]; let x, y, z;
      if (ph[i] === 0) { pt[i] += .9 * net * sp * dt; if (pt[i] >= 1) { ph[i] = 1; pt[i] = 0; } const t = Math.min(1, pt[i]); x = BX + pu[i] * .22; y = 2.9 - 2.7 * t; z = pv[i] * .22; }
      else if (ph[i] === 1) { pt[i] += .7 * net * sp * dt; if (pt[i] >= 1) { ph[i] = 2; px[i] = X0; ps[i] = pickSide(X0, T); } const t = Math.min(1, pt[i]); x = BX + (X0 - BX) * t; const r = .25 + .3 * (1 - t); y = .2 * (1 - t) + pu[i] * r * t + pu[i] * .2 * (1 - t); z = pv[i] * r; }
      else if (ph[i] === 2) { px[i] += vc * net * dt; if (px[i] >= X1) { ph[i] = 3; px[i] = X1; }
        const xx = Math.min(px[i], X1), d = dOf(xx, T), s = ps[i], lo = s > 0 ? d + RR : -2 * E - RS, hi = s > 0 ? 2 * E + RS : d - RR, room = Math.max(0, hi - lo);
        const p = room > .02 ? lo + room * pf[i] : (s > 0 ? 2 * E + RS * .6 : -2 * E - RS * .6), q = pq[i] * halfW(p) * .85; [x, y, z] = toW(xx, p, q); }
      else { px[i] += 1.4 * net * sp * dt; if (px[i] >= 7.2) { lat(i); ph[i] = 0; pt[i] = 0; } x = px[i]; y = pu[i] * .3; z = pv[i] * .3; }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 3] = cc[0]; col[i * 3 + 1] = cc[1]; col[i * 3 + 2] = cc[2]; }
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
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.userData.part && !h.object.userData.cap && !(S.view === 'cut' && h.point.z > .001 && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt)));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base) && h.object.userData.base !== M.bolt) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  on($('#pN'), 'input', e => { S.nT = +e.target.value; ui(true); need = 3; });
  on($('#pP'), 'input', e => { S.p = +e.target.value; ui(true); need = 3; });
  on($('#gvEx'), 'input', e => { S.exT = e.target.value / 100; aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; need = 3; });
  on($('#gvZoom'), 'input', e => setZoom(+e.target.value)); on($('#gvZoom'), 'pointerdown', () => { zDrag = true; }); on(window, 'pointerup', () => { zDrag = false; }); on(window, 'pointercancel', () => { zDrag = false; });
  on(P, 'click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b || !P.contains(b)) return;
    if (b.dataset.sw && opts.onSwitch) { opts.onSwitch(b.dataset.sw); return; }
    if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
    else if (b.dataset.fl) { S.fl = b.dataset.fl; ui(true); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'pRun') { S.run = !S.run; if (S.run) S.flow = true; ui(true); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; else if (t.id === 'pBlk') { S.blk = t.checked; ui(true); } else if (t.id === 'pDry') { S.dry = t.checked; ui(true); } need = 3; });
  pose(); setStep(0); camera.position.copy(GOAL.pos); if (controls) { controls.target.copy(GOAL.tgt); controls.update(); } applyView(); ui(true);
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
export function show(key) { if (key !== 'pc3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-pc3d'); if (P) mounted = mountPCP(P); (window.__hiwHide = window.__hiwHide || {}).pc3d = hide; }
