/* Piston pump (triplex plunger pump) in 3D: how a reciprocating positive displacement pump works.
   A crankshaft drives three plungers through connecting rods and crossheads; check valves in the fluid end let liquid
   in on the suction stroke and out on the discharge stroke. Change the speed and the pressure, block the discharge
   and watch the relief valve lift, and switch between one and three cylinders to see the flow pulsation.
   Generic API 674 style triplex, simplified and not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {css, switcher, lathe, alongX, orient, span} from './valves3d.js?v=20261209e';

/* ============================================================ geometry helpers */
const TAU = Math.PI * 2;
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
function closed(g) { const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
const xLathe = pts => closed(alongX(lathe(shut(pts), 64)));
const yLathe = pts => closed(lathe(shut(pts), 48));
const zLathe = pts => closed(lathe(shut(pts), 64).rotateX(Math.PI / 2));
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/* one closed mesh from a union of grid cells: solid(x, y, z) is tested at each cell centre. Faces are made only
   where a solid cell meets an empty one, so blocks with drilled channels come out as one watertight solid. */
function voxels(xs, ys, zs, solid) { const pos = [], S = (i, j, k) => i >= 0 && j >= 0 && k >= 0 && i < xs.length - 1 && j < ys.length - 1 && k < zs.length - 1 && solid((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, (zs[k] + zs[k + 1]) / 2);
  const quad = (a, b, c, d, n) => { const tri = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) pos.push(...p, ...r, ...q); else pos.push(...p, ...q, ...r); }; tri(a, b, c); tri(a, c, d); };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) for (let k = 0; k < zs.length - 1; k++) { if (!S(i, j, k)) continue;
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], z0 = zs[k], z1 = zs[k + 1];
    if (!S(i - 1, j, k)) quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0]); if (!S(i + 1, j, k)) quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
    if (!S(i, j - 1, k)) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]); if (!S(i, j + 1, k)) quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]);
    if (!S(i, j, k - 1)) quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]); if (!S(i, j, k + 1)) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
const inR = (v, a, b) => v > a && v < b;
/* a square plate across a channel (in x-z) with a round port, from y0 to y1: the valve seat */
function seatPlate(xc, zc, w, r, y0, y1) { const s = new THREE.Shape([new THREE.Vector2(-w, -w), new THREE.Vector2(w, -w), new THREE.Vector2(w, w), new THREE.Vector2(-w, w)]); s.holes.push(new THREE.Path().absarc(0, 0, r, 0, TAU, true));
  return new THREE.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false, curveSegments: 36}).rotateX(-Math.PI / 2).translate(xc, y0, zc); }

/* ============================================================ pump layout and data */
const CX = 4.4, RC = .35, LR = 1.6, ZK = [-1.1, 0, 1.1], CH = .22, XV = -1.1, SY = -1.25, DY = 1.25;
/* crosshead position for crank angle t (0 = plunger fully in) */
const xch = t => CX - RC * Math.cos(t) - Math.sqrt(LR * LR - (RC * Math.sin(t)) ** 2);
const dxdt = t => RC * Math.sin(t) - RC * RC * Math.sin(t) * Math.cos(t) / Math.sqrt(LR * LR - (RC * Math.sin(t)) ** 2);
/* real pump: 50 mm plungers, 75 mm stroke, 300 rpm nominal, relief set 200 bar, rated rod load 45 kN */
const AP = Math.PI / 4 * .05 ** 2, STROKE = .075, NNOM = 300, PSET = 200, RODMAX = 45;
const veff = p => .97 - .0002 * p;
/* instantaneous discharge of one cylinder as a fraction of A·r·ω (model units), and of the whole pump */
const qOne = t => Math.max(0, -dxdt(t)) / RC;
const qSuc = t => Math.max(0, dxdt(t)) / RC;
const phase = k => k * TAU / 3;

const DEF = {
  name: 'Piston pump (triplex)', title: 'Piston pump (triplex) in 3D',
  lead: 'See how a reciprocating plunger pump works: a crankshaft pushes three plungers in and out, and check valves let the liquid in and out. Change the speed and pressure, block the discharge, compare one cylinder with three, cut it open and pull it apart.',
  cam: {home: [[-8.2, 7.4, 15.8], [1.8, -.2, 1.0]], ex: [[-4.0, 10.8, 21.5], [2.6, 1.0, 1.0]]},
  order: ['fluidend', 'valves', 'relief', 'packing', 'plungers', 'crossheads', 'conrods', 'crank', 'frame', 'drive', 'base'],
  parts: {
    fluidend: {name: 'Fluid end', fn: 'A forged block with a chamber for each plunger, drilled for the suction and discharge valves, with the suction manifold underneath and the discharge manifold on top. It holds the full discharge pressure.', mat: 'Forged carbon steel, stainless or duplex (A182 F51)', note: 'Cracks from pressure cycling (fatigue) are the main fluid-end failure'},
    valves: {name: 'Suction and discharge valves', fn: 'Spring-loaded check valves. On the suction stroke the falling chamber pressure lifts the suction valve; on the discharge stroke the rising pressure shuts it and lifts the discharge valve. The liquid itself opens and closes them.', mat: 'Hardened stainless discs and seats, or ball/plate valves', note: 'Leaking valves show as low flow and a rough, knocking pump'},
    relief: {name: 'Relief valve', fn: 'A positive displacement pump keeps pushing the same volume whatever the pressure, so a relief valve on the discharge is mandatory. It lifts above its setting and sends the flow back to suction.', mat: 'Spring-loaded relief valve, set at or below the design pressure', note: 'API 674: relief valve set no higher than the pump and piping can take'},
    packing: {name: 'Stuffing box and packing', fn: 'Seals the plunger where it leaves the fluid end. Rings of packing are squeezed by the gland; a little leakage lubricates them.', mat: 'Braided PTFE or graphite packing, or chevron V-rings'},
    plungers: {name: 'Plungers', fn: 'Smooth hard rods that push into the chamber and displace liquid. Each stroke moves the same volume: plunger area times stroke. A clamp joins each plunger to its pony rod in the open distance piece, so the plunger can be changed without opening the power end.', mat: 'Ceramic or tungsten carbide coated steel'},
    crossheads: {name: 'Crossheads', fn: 'Slide in straight guides so the plungers move in a straight line while the connecting rods swing. They take the side load off the plungers and packing.', mat: 'Cast iron or bronze shoes in steel guides'},
    conrods: {name: 'Connecting rods', fn: 'Link each crank throw to its crosshead and turn the rotation into the back-and-forth stroke.', mat: 'Forged steel with plain bearings'},
    crank: {name: 'Crankshaft', fn: 'Three throws 120° apart, so the three plungers discharge one after another and the flow overlaps. Stroke is twice the crank throw.', mat: 'Forged alloy steel, on rolling or plain bearings'},
    frame: {name: 'Power end frame', fn: 'The crankcase and crosshead guides. It carries the rod load (pressure × plunger area) and holds the lubricating oil.', mat: 'Cast iron or fabricated steel', note: 'Rated rod load limits the pressure for a given plunger size'},
    drive: {name: 'Gear reducer and motor', fn: 'Plunger pumps run slowly (100–500 rpm), so a gear reducer (or belts) brings the motor speed down. A VFD changes the speed and so the flow.', mat: 'Helical gear reducer, TEFC induction motor'},
    base: {name: 'Baseplate', fn: 'Holds the power end, fluid end and drive in line. Reciprocating pumps shake, so it needs a heavy, well grouted foundation.', mat: 'Fabricated steel skid'}},
  anchors: {fluidend: [-1.6, 1.0, -1.0], valves: [XV, .6, 0], relief: [XV, 2.9, -1.0], packing: [.7, .34, 0], plungers: [1.55, .2, 0], crossheads: [2.85, -.25, 0], conrods: [3.8, .3, 0], crank: [CX, .45, 0], frame: [4.6, .95, -1.2], drive: [CX, .6, 4.0], base: [6.0, -2.0, -1.8]},
  tour: [
    {t: 'Meet the piston pump', p: 'A triplex plunger pump: the motor and gearbox turn a crankshaft, which pushes three plungers in and out of a block called the fluid end. Liquid comes into the bottom manifold and leaves from the top one.', s: {view: 'solid', run: true, n: 300, p: 120, blk: false, cyl: 3, ex: 0, flow: true, sel: null}},
    {t: 'Crank, rod, crosshead, plunger', p: 'Each crank throw swings a connecting rod; the crosshead slides in a straight guide inside the frame, so the pony rod and plunger move straight in and out. One turn of the crank is one suction stroke and one discharge stroke.', s: {view: 'cut', run: true, n: 300, p: 120, blk: false, cyl: 3, ex: 0, flow: true, sel: 'crank', cam: [[2.0, 2.6, 7.8], [3.3, 0, 0]]}},
    {t: 'The check valves', p: 'As the plunger pulls out, the chamber pressure falls and the bottom (suction) valve lifts. As it pushes in, the pressure rises, the suction valve shuts and the top (discharge) valve opens. The liquid works the valves.', s: {view: 'cut', run: true, n: 150, p: 120, blk: false, cyl: 3, ex: 0, flow: true, sel: 'valves', cam: [[-2.4, .5, 7.2], [-.75, 0, 0]]}},
    {t: 'One cylinder pulses', p: 'With one cylinder the flow comes in bursts: half the turn it pushes, half the turn nothing. See the flow chart in the panel. The pressure pulsates with it and shakes the piping.', s: {view: 'solid', run: true, n: 300, p: 120, blk: false, cyl: 1, ex: 0, flow: true, sel: null}},
    {t: 'Three cylinders overlap', p: 'With three throws 120° apart, each plunger starts pushing before the last one stops. The total flow only ripples (about ±13%). Pulsation dampeners smooth it further.', s: {view: 'solid', run: true, n: 300, p: 120, blk: false, cyl: 3, ex: 0, flow: true, sel: null}},
    {t: 'Never block the discharge', p: 'A positive displacement pump pushes the same volume each turn whatever the pressure. Close the discharge and the pressure climbs until the relief valve lifts. Without one, a gasket, pipe or the pump itself breaks.', s: {view: 'solid', run: true, n: 300, p: 120, blk: true, cyl: 3, ex: 0, flow: true, sel: 'relief'}},
    {t: 'Pulled apart', p: 'Fluid end, valves, packing, plungers, crossheads, rods, crankshaft and frame. Tap a part, or a name in the Parts list. Tick Part labels to name them all.', s: {view: 'solid', run: false, n: 300, p: 120, blk: false, cyl: 3, ex: 1, flow: false, sel: null}}],
  how: ['<b>Positive displacement.</b> Every stroke moves a fixed volume (plunger area × stroke). Flow is set by the speed, not by the pressure: double the speed and the flow doubles; double the pressure and the flow hardly changes.',
    '<b>Check valves do the switching.</b> The suction valve opens when the plunger pulls out and the discharge valve opens when it pushes in. Leaking or broken valves are the most common fault.',
    '<b>Pulsation.</b> Flow from one plunger rises and falls like a sine wave. Three plungers 120° apart (triplex) or five (quintuplex) overlap and smooth it. Dampeners and careful piping keep the pressure pulses down.',
    '<b>Relief valve, always.</b> Never control a plunger pump by throttling its discharge, and never start it against a closed valve. Control the flow with speed, a stroke adjuster or a bypass back to suction.',
    '<b>Rod load.</b> Discharge pressure × plunger area pushes back on the crank. The frame rating sets the highest pressure for each plunger size: small plungers for high pressure, large ones for high flow.',
    '<b>Where they are used.</b> High pressure and low flow: chemical injection, glycol and amine circulation, water injection, hydrotest and jetting units, and boiler feed on small plants.'],
  foot: 'Generic API 674 style triplex plunger pump: 50 mm plungers, 75 mm stroke, 300 rpm nominal, relief valve set at 200 bar, rated rod load 45 kN. Water.'};

/* ============================================================ engine */
export function mountPiston(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('piston', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · shown slowed down</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the pump</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      <div class="pp-sl"><label for="pN">Speed</label><b id="pNV"></b></div><input type="range" id="pN" min="50" max="400" step="10" value="300" aria-label="Speed in rpm">
      <div class="pp-sl"><label for="pP">System pressure</label><b id="pPV"></b></div><input type="range" id="pP" min="10" max="250" step="5" value="120" aria-label="System pressure in bar">
      <div class="gv-chk" style="margin-top:10px"><label><input type="checkbox" id="pBlk"> Discharge valve closed</label></div>
      <div style="margin-top:10px;font-size:13px;font-weight:650;color:var(--ink-2)">Cylinders working</div><div class="gv-seg" role="group" aria-label="Cylinders" style="margin-top:6px"><button type="button" data-cyl="1">One</button><button type="button" data-cyl="3">Three</button></div>
      <div class="gv-read pp-read"><div><span>Flow</span><b id="pQ"></b></div><div><span>Pressure</span><b id="pPr"></b></div><div><span>Power</span><b id="pW"></b></div><div><span>Rod load</span><b id="pR"></b></div><div><span>Pulsation</span><b id="pPu"></b></div><div><span>Relief valve</span><b id="pRv"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 180" role="img" aria-label="Flow against crank angle"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a piston pump works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a pump datasheet.</p>`;
  if (!document.getElementById('rp-css')) { const st = document.createElement('style'); st.id = 'rp-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .pc{fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linejoin:round}.v3d .pp-curve .c1{fill:none;stroke-width:1.2;stroke-dasharray:3 2}.v3d .pp-curve .mn{fill:none;stroke:#15803D;stroke-width:1.2;stroke-dasharray:5 3}
.v3d .pp-curve .mk{stroke:var(--ink);stroke-width:1}.v3d .pp-curve .lb{fill:var(--ink-2)}.v3d .pp-curve .dp{fill:var(--accent)}
.v3d .gv-state.cav{background:#FEE2E2;color:#991B1B}:root[data-theme=dark] .v3d .gv-state.cav{background:#3B1515;color:#FCA5A5}`; document.head.appendChild(st); }
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above and the flow chart still work.</div>'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), GOAL = {pos: new THREE.Vector3(), tgt: new THREE.Vector3()};
  camera.position.set(...def.cam.home[0]);
  const aim = c => { const t = new THREE.Vector3(...c[1]), p = new THREE.Vector3(...c[0]), w = stage.clientWidth || 800, h = stage.clientHeight || 600, k = w / h < .9 ? 1.4 : 1; GOAL.tgt.copy(t); GOAL.pos.copy(p.sub(t).multiplyScalar(k).add(t)); };
  let controls = null; const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true; stage.prepend(renderer.domElement);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 2, maxDistance: 34, autoRotateSpeed: .8}); controls.target.set(...def.cam.home[1]); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {body: mk(0x5B6B7F), frame: mk(0x4E5E72), plunger: mk(0xE3E7EC, {m: .3, r: .12}), steel: mk(0xA9B2BD, {m: .9, r: .28}), shaft: mk(0xD5DAE1, {m: .9, r: .18}), bronze: mk(0xC08A3E, {m: .8, r: .3}),
    bolt: mk(0x2E3440, {m: .6, r: .5}), pack: mk(0x2B2F36, {m: .1, r: .85}), spring: mk(0x8C939D, {m: .9, r: .3}), seat: mk(0xD9B44A, {m: .8, r: .25}), red: mk(0xB4232A, {m: .35, r: .45}), motor: mk(0x2F6DB5, {m: .35, r: .45}), base: mk(0x3A4350, {m: .4, r: .6})};
  const CUTM = new Set([M.body, M.frame, M.pack, M.seat, M.bronze, M.red, M.motor]), XRM = new Set([M.body, M.frame]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = pid => { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const cylX = (r, len) => new THREE.CylinderGeometry(r, r, len, 24).rotateZ(Math.PI / 2), cylZ = (r, len) => new THREE.CylinderGeometry(r, r, len, 24).rotateX(Math.PI / 2);

  /* ---------------- fluid end: one forged block with three plunger chambers, valve bores and both manifolds */
  const chK = z => ZK.some(c => inR(z, c - CH, c + CH));
  { const g = grp('fluidend');
    const xs = [-1.6, -1.42, -1.32, -.88, -.78, .3], ys = [-1.5, -1.42, -1.08, -1.0, -CH, CH, 1.0, 1.08, 1.42, 1.5], zs = [-1.75, -1.55, -1.32, -.88, -.22, .22, .88, 1.32, 1.55, 1.75];
    add(g, voxels(xs, ys, zs, (x, y, z) => {
      const block = inR(x, -1.6, .3) && inR(y, -1, 1) && inR(z, -1.55, 1.55), man = inR(x, -1.42, -.78) && (inR(y, -1.5, -1) && inR(z, -1.75, 1.55) || inR(y, 1, 1.5) && inR(z, -1.55, 1.75));
      if (!block && !man) return false;
      if (chK(z) && (inR(x, -1.32, .3) && inR(y, -CH, CH) || inR(x, -1.32, -.88) && inR(y, -1.08, 1.08))) return false;
      if (inR(x, -1.32, -.88) && (inR(y, -1.42, -1.08) && inR(z, -1.75, 1.32) || inR(y, 1.08, 1.42) && inR(z, -1.32, 1.75))) return false;
      return true; }), M.body, 'fluidend', true);
    /* manifold end flanges (square bore), inlet at -z below, outlet at +z on top */
    const fl = (y, z0, z1) => { const s = new THREE.Shape([new THREE.Vector2(-1.62, y - .45), new THREE.Vector2(-.58, y - .45), new THREE.Vector2(-.58, y + .45), new THREE.Vector2(-1.62, y + .45)]);
      s.holes.push(new THREE.Path([new THREE.Vector2(-1.32, y - .17), new THREE.Vector2(-1.32, y + .17), new THREE.Vector2(-.88, y + .17), new THREE.Vector2(-.88, y - .17)]));
      return new THREE.ExtrudeGeometry(s, {depth: z1 - z0, bevelEnabled: false}).translate(0, 0, z0); };
    add(g, fl(SY, -1.87, -1.75), M.body, 'fluidend', true); add(g, fl(DY, 1.75, 1.87), M.body, 'fluidend', true);
    for (const [y, z] of [[SY, -1.81], [DY, 1.81]]) for (const [dx, dy] of [[-.4, -.36], [.4, -.36], [-.4, .36], [.4, .36]]) add(g, cylZ(.04, .2), M.bolt, 'fluidend', false, [XV + dx, y + dy, z]);
    /* valve covers on top of each discharge bore are part of the block; cover bolts for show */
    for (const z of ZK) for (const dx of [-.5, .5]) add(g, new THREE.CylinderGeometry(.05, .05, .08, 6), M.bolt, 'fluidend', false, [XV + dx * .7 + .35, 1.04, z + .3]); }
  /* ---------------- valves (seat, disc and spring in each bore) */
  const vS = [], vD = [];
  { const g = grp('valves');
    for (const z of ZK) {
      add(g, seatPlate(XV, z, .215, .12, -.66, -.58), M.seat, 'valves', true); add(g, seatPlate(XV, z, .215, .12, .5, .58), M.seat, 'valves', true);
      for (const [arr, y] of [[vS, -.58], [vD, .58]]) { const d = new THREE.Group(); g.add(d); d.position.set(XV, y, z); arr.push(d);
        add(d, new THREE.CylinderGeometry(.17, .17, .05, 32).translate(0, .025, 0), M.steel, 'valves', true);
        add(d, new THREE.CylinderGeometry(.03, .03, .22, 10).translate(0, .14, 0), M.steel, 'valves', false);
        const hel = new THREE.Curve(); hel.getPoint = (t, o = new THREE.Vector3()) => o.set(.09 * Math.cos(t * 4 * TAU), .06 + .2 * t, .09 * Math.sin(t * 4 * TAU));
        add(d, new THREE.TubeGeometry(hel, 80, .014, 6, false), M.spring, 'valves', false); } } }
  /* ---------------- relief valve on the discharge manifold */
  const rvStem = new THREE.Group();
  { const g = grp('relief'), z = -1.0;
    add(g, yLathe([[.1, 1.48], [.18, 1.48], [.18, 1.7], [.32, 1.72], [.32, 1.8], [.1, 1.8]]).translate(XV, 0, z), M.red, 'relief', true);
    add(g, new THREE.SphereGeometry(.3, 32, 20).translate(XV, 2.05, z), M.red, 'relief', false);
    add(g, cylX(.12, .55).translate(XV - .45, 2.05, z), M.red, 'relief', false);
    add(g, yLathe([[.06, 2.25], [.16, 2.25], [.13, 2.85], [.06, 2.85]]).translate(XV, 0, z), M.red, 'relief', false);
    g.add(rvStem); rvStem.position.set(XV, 2.85, z); add(rvStem, new THREE.CylinderGeometry(.05, .05, .2, 12).translate(0, .1, 0), M.steel, 'relief', false); add(rvStem, new THREE.CylinderGeometry(.09, .09, .06, 16).translate(0, .2, 0), M.red, 'relief', false); }
  /* ---------------- stuffing boxes, packing and glands */
  { const g = grp('packing');
    for (const z of ZK) { const pz = p => p.translate(0, 0, z);
      add(g, pz(xLathe([[.24, .3], [.42, .3], [.42, .4], [.34, .4], [.34, .95], [.24, .95]])), M.body, 'packing', true);
      for (let i = 0; i < 4; i++) add(g, pz(xLathe([[.162, .41 + i * .125], [.238, .41 + i * .125], [.238, .525 + i * .125], [.162, .525 + i * .125]])), M.pack, 'packing', true);
      add(g, pz(xLathe([[.165, .95], [.36, .95], [.36, 1.05], [.165, 1.05]])), M.bronze, 'packing', true);
      for (const s of [-1, 1]) add(g, cylX(.03, .3), M.bolt, 'packing', false, [.95, s * .29, z]); } }
  /* ---------------- moving parts: plungers, crossheads, connecting rods, crankshaft */
  const PL = [], XH = [], RD = [];
  { const gp = grp('plungers'), gx = grp('crossheads'), gr = grp('conrods');
    for (const z of ZK) {
      const p = new THREE.Group(); gp.add(p); PL.push(p); add(p, cylX(.16, 1.95).translate(-1.935, 0, 0), M.plunger, 'plungers', false); add(p, cylX(.2, .16).translate(-.88, 0, 0), M.steel, 'plungers', false); add(p, cylX(.09, .82).translate(-.39, 0, 0), M.shaft, 'plungers', false); p.position.z = z;
      const x = new THREE.Group(); gx.add(x); XH.push(x); add(x, box(-.2, .2, -.24, .24, -.24, .24), M.bronze, 'crossheads', true); add(x, cylZ(.07, .5), M.steel, 'crossheads', false); x.position.z = z;
      const r = new THREE.Group(); gr.add(r); RD.push(r); add(r, box(.1, LR - .14, -.07, .07, -.06, .06), M.steel, 'conrods', false); add(r, cylZ(.11, .14), M.steel, 'conrods', false); add(r, cylZ(.18, .14).translate(LR, 0, 0), M.steel, 'conrods', false); r.position.z = z; } }
  const crank = new THREE.Group();
  { const g = grp('crank'); g.add(crank); crank.position.set(CX, 0, 0);
    add(crank, zLathe([[0, -1.62], [.14, -1.62], [.14, 2.35], [0, 2.35]]), M.shaft, 'crank', false);
    ZK.forEach((z, k) => { const a = Math.PI - phase(k), c = Math.cos(a), s = Math.sin(a);
      for (const dz of [-.16, .16]) { const w = new THREE.Mesh(box(-.16, RC + .16, -.2, .2, -.05, .05), M.steel); w.userData.part = 'crank'; w.userData.base = M.steel; meshes.push(w); w.rotation.z = a; w.position.z = z + dz; crank.add(w); }
      add(crank, cylZ(.12, .28), M.shaft, 'crank', false, [RC * c, RC * s, z]); }); }
  /* ---------------- power end frame: crankcase with the crosshead guides inside it (one hollow casting), stay rods to the fluid end */
  { const g = grp('frame'), F0 = 2.1, F1 = 5.3;
    const cx = [F0, F0 + .1, 3.6, CX - .15, CX + .15, F1 - .1, F1], cy = [-.95, -.85, -.34, -.26, -.15, -.13, .13, .15, .26, .34, .85, .95];
    const cz = [...new Set([-1.75, -1.65, 1.65, 1.75, ...ZK.flatMap(c => [c - .34, c - .26, c - .13, c + .13, c + .26, c + .34])].map(v => +v.toFixed(4)))].sort((a, b) => a - b);
    add(g, voxels(cx, cy, cz, (x, y, z) => {
      if (!(inR(x, F0, F1) && inR(y, -.95, .95) && inR(z, -1.75, 1.75))) return false;
      const near = d => ZK.some(c => inR(z, c - d, c + d));
      if (inR(x, F0, F0 + .1) && inR(y, -.13, .13) && near(.13)) return false;
      if (inR(x, CX - .15, CX + .15) && inR(y, -.15, .15) && inR(z, 1.65, 1.75)) return false;
      if (inR(x, F0 + .1, F1 - .1) && inR(y, -.85, .85) && inR(z, -1.65, 1.65)) return inR(x, F0 + .1, 3.6) && inR(y, -.34, .34) && near(.34) && !(inR(y, -.26, .26) && near(.26));
      return true; }), M.frame, 'frame', true);
    add(g, zLathe([[.15, 1.7], [.34, 1.7], [.34, 1.95], [.15, 1.95]]).translate(CX, 0, 0), M.frame, 'frame', true);
    add(g, zLathe([[0, -1.95], [.34, -1.95], [.34, -1.72], [0, -1.72]]).translate(CX, 0, 0), M.frame, 'frame', true);
    add(g, box(CX - .5, CX + .5, .95, 1.02, -1.2, 1.2), M.frame, 'frame', false); add(g, new THREE.CylinderGeometry(.08, .08, .2, 16).translate(CX + .3, 1.1, -.9), M.bolt, 'frame', false);
    for (const y of [-.8, .8]) for (const z of [-1.45, 1.45]) add(g, cylX(.055, F0 - .28).translate((.3 + F0) / 2, y, z), M.steel, 'frame', false); }
  /* ---------------- gear reducer and motor (in line with the crankshaft) */
  { const g = grp('drive'), r = new THREE.Group(); g.add(r);
    add(g, box(CX - .5, CX + .5, -.75, .75, 2.35, 3.15), M.frame, 'drive', false); add(g, zLathe([[0, 3.15], [.2, 3.15], [.2, 3.35], [0, 3.35]]).translate(CX, 0, 0), M.frame, 'drive', false);
    add(g, zLathe([[0, 3.35], [.66, 3.35], [.66, 5.0], [.5, 5.25], [0, 5.25]]).translate(CX, 0, 0), M.motor, 'drive', false);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; if (Math.abs(Math.cos(a) + 1) < .4) continue; add(g, new THREE.BoxGeometry(.1, .045, 1.55).translate(0, .7, 4.2).rotateZ(a).translate(CX, 0, 0), M.motor, 'drive', false); }
    add(g, box(CX - .25, CX + .25, .6, 1.0, 3.9, 4.4), M.motor, 'drive', false); add(g, box(CX - .4, CX + .4, -1.95, -.6, 3.6, 4.9), M.motor, 'drive', false); add(g, box(CX - .4, CX + .4, -1.95, -.75, 2.45, 3.05), M.frame, 'drive', false); }
  { const g = grp('base'); add(g, box(-1.9, 5.6, -2.12, -1.95, -2.1, 5.3), M.base, 'base', false);
    add(g, box(-1.55, -.65, -1.95, -1.5, -1.45, 1.45), M.base, 'base', false); add(g, box(2.2, 5.2, -1.95, -.95, -1.6, 1.6), M.base, 'base', false); }
  const EX = {fluidend: [-2.4, 0, 0], valves: [-2.4, 2.5, 0], relief: [-3.3, 1.6, .2], packing: [-1.0, 1.5, 0], plungers: [-.2, 2.7, 0], crossheads: [.7, 2.7, 0], conrods: [1.5, 3.5, 0], crank: [3.0, 2.7, 0], frame: [1.3, 0, 0], drive: [2.8, 0, 1.2], base: [0, -1.4, 0]};
  for (const [k, v] of Object.entries(EX)) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipes and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  const tube = (r, a, b) => lathe([[r, a], [r + .04, a], [r + .04, b], [r, b], [r, a]], 40);
  stubs.add(new THREE.Mesh(tube(.2, -3.4, -1.88).rotateX(Math.PI / 2).translate(XV, SY, 0), pipeM), new THREE.Mesh(tube(.2, 1.88, 3.4).rotateX(Math.PI / 2).translate(XV, DY, 0), pipeM), new THREE.Mesh(alongX(tube(.1, -2.5, -1.35)).translate(0, 2.05, -1.0), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const NP = 800, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const ph = new Int8Array(NP), cy = new Int8Array(NP), pz = new Float32Array(NP), pt = new Float32Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), psp = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .1, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  /* ph 0 = suction manifold, 1 = up through the suction valve, 2 = in the chamber, 3 = up through the discharge valve, 4 = discharge manifold out, 5 = out through the relief valve */
  const pickCyl = () => S.cyl === 1 ? 1 : Math.floor(Math.random() * 3);
  const lat = i => { let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > 1); pu[i] = u; pv[i] = v; psp[i] = .8 + Math.random() * .4; };
  const S = {run: true, n: 300, nT: 300, k: 0, p: 120, pr: 120, blk: false, cyl: 3, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0, th: 0, lift: 0};
  for (let i = 0; i < NP; i++) { lat(i); cy[i] = pickCyl(); const r = Math.random(); ph[i] = r < .3 ? 0 : r < .4 ? 1 : r < .55 ? 2 : r < .65 ? 3 : 4; pt[i] = Math.random(); pz[i] = ph[i] === 0 ? -3.4 + Math.random() * (3.4 + ZK[cy[i]]) : ph[i] === 4 ? ZK[cy[i]] + Math.random() * (3.4 - ZK[cy[i]]) : 0; }

  /* ---------------- performance */
  let D = {};
  function calc() { const n = S.n * S.k, on = n > 1, ve = veff(S.pr), q = on ? 3 * AP * STROKE * n * ve * 60 * (S.cyl === 1 ? 1 / 3 : 1) : 0;
    const relief = S.pr >= PSET ? Math.min(1, (S.pr - PSET) / (.03 * PSET) + .3) : 0, toSys = S.blk || S.p >= PSET ? 0 : q;
    let mx = 0, mn = 1e9, sum = 0; for (let i = 0; i < 360; i++) { const t = i / 360 * TAU; let f = 0; for (let k = 0; k < 3; k++) if (S.cyl === 3 || k === 1) f += qOne(t + phase(k)); mx = Math.max(mx, f); mn = Math.min(mn, f); sum += f; }
    const mean = sum / 360;
    D = {on, q, toSys, rel: q - toSys, relief, pw: on ? q / 3600 * S.pr * 1e5 / 1000 / .88 + .4 * n / NNOM : 0, rod: on ? S.pr * 1e5 * AP / 1000 : 0, puls: mean > 0 ? (mx - mn) / mean / 2 * 100 : 0, mean, mx}; }
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  /* flow against crank angle */
  const GX = a => 34 + a / 360 * 256, GY = (f, top) => 148 - f / top * 132;
  function drawChart() { const svg = $("#pCurve"), top = 3.7; let h = '';
    for (const a of [0, 90, 180, 270, 360]) h += `<line class="gd" x1="${GX(a)}" y1="16" x2="${GX(a)}" y2="148"/><text x="${GX(a)}" y="160" text-anchor="middle">${a}°</text>`;
    h += `<line class="ax" x1="34" y1="148" x2="290" y2="148"/><line class="ax" x1="34" y1="12" x2="34" y2="148"/><text x="290" y="175" text-anchor="end">Crank angle</text><text x="38" y="12">Discharge flow</text>`;
    const cols = ['#7C3AED', '#0891B2', '#D97706'], qn = q => q / Math.max(D.mean || 1, 1e-6);
    const ks = S.cyl === 3 ? [0, 1, 2] : [1];
    if (S.cyl === 3) ks.forEach(k => { const pts = []; for (let a = 0; a <= 360; a += 4) pts.push(`${GX(a).toFixed(1)},${GY(qn(qOne(a / 360 * TAU + phase(k))) * (S.cyl === 3 ? 1 : 1), top * (D.mean ? 1 : 1)).toFixed(1)}`); h += `<polyline class="c1" stroke="${cols[k]}" points="${pts.join(' ')}"/>`; });
    const tot = []; for (let a = 0; a <= 360; a += 3) { const t = a / 360 * TAU; let f = 0; for (const k of ks) f += qOne(t + phase(k)); tot.push(`${GX(a).toFixed(1)},${GY(qn(f), top).toFixed(1)}`); }
    h += `<polyline class="pc" points="${tot.join(' ')}"/><line class="mn" x1="34" y1="${GY(1, top)}" x2="290" y2="${GY(1, top)}"/><text x="288" y="${GY(1, top) - 4}" text-anchor="end" style="fill:#15803D">Average</text>`;
    const a = ((S.th % TAU) + TAU) % TAU / TAU * 360; let f = 0; for (const k of ks) f += qOne(S.th + phase(k));
    h += `<line class="mk" x1="${GX(a)}" y1="16" x2="${GX(a)}" y2="148"/><circle class="dp" cx="${GX(a)}" cy="${GY(qn(f), top)}" r="3.5"/>`;
    h += `<text class="lb" x="40" y="26">${S.cyl === 3 ? 'Total of 3 plungers (thin: each plunger)' : 'One plunger only'}</text>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now; calc();
    $('#pRun').lastChild.textContent = S.run ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.run ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    $('#pN').value = S.nT; $('#pNV').textContent = `${S.nT} rpm`; $('#pP').value = S.p; $('#pPV').textContent = `${S.p} bar g`; $('#pBlk').checked = S.blk;
    P.querySelectorAll('[data-cyl]').forEach(b => b.classList.toggle('on', +b.dataset.cyl === S.cyl));
    $('#pQ').textContent = `${f1(D.toSys)} m³/h`; $('#pPr').textContent = `${Math.round(S.pr)} bar`; $('#pW').textContent = `${f1(D.pw)} kW`;
    $('#pR').textContent = `${f1(D.rod)} kN`; $('#pPu').textContent = D.on ? `±${Math.round(D.puls)}%` : '–'; $('#pRv').textContent = D.relief > 0 && D.on ? `Lifting` : 'Shut';
    $('#pRv').style.color = D.relief > 0 && D.on ? '#B91C1C' : ''; $('#pPr').style.color = S.pr >= PSET ? '#B91C1C' : '';
    const w = $('#gvWarn'); let n = null;
    if (!S.run) n = ['tip', '<b>Stopped.</b> Before starting a plunger pump, check the suction and discharge valves are open: it must always have somewhere to push the liquid.'];
    else if (!D.on) n = ['tip', 'Starting up…'];
    else if (S.blk) n = ['warn', `<b>Discharge blocked.</b> The pump still pushes ${f1(D.q)} m³/h, so the pressure has climbed to the relief setting (${PSET} bar) and the relief valve is passing all the flow. Without it, a gasket, the pipe or the pump would burst. Never throttle or block a plunger pump.`];
    else if (S.p >= PSET) n = ['warn', `<b>System pressure above the relief setting.</b> The relief valve lifts at ${PSET} bar and returns all the flow, so nothing reaches the system. Lower the system pressure or fit a pump rated for more.`];
    else if (D.rod > .9 * RODMAX) n = ['warn', `<b>Rod load near the limit.</b> ${f1(D.rod)} kN of a ${RODMAX} kN rating. For more pressure use smaller plungers.`];
    else if (S.cyl === 1) n = ['tip', `<b>One cylinder:</b> flow comes in bursts with gaps between them (pulsation ±${Math.round(D.puls)}%). Switch to three cylinders to see the strokes overlap.`];
    else n = ['tip', `<b>Flow is set by speed.</b> ${f1(D.toSys)} m³/h at ${S.nT} rpm. Change the pressure and the flow hardly moves (only valve and packing slip); change the speed and the flow follows it.`];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (!D.on) { st.textContent = S.run ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; }
    else if (D.relief > 0) { st.textContent = 'Relief valve lifting'; st.className = 'gv-state cav'; }
    else { st.textContent = `Pumping ${f1(D.toSys)} m³/h at ${Math.round(S.pr)} bar`; st.className = 'gv-state o'; }
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawChart(); }
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = c && (CUTM.has(m) || m === M.bolt) ? [cut] : []; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : .16) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    flowM.clippingPlanes = c ? [cut] : []; flowM.needsUpdate = true;
    nearVis();
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const bx = $('#gvInfo'); if (!k) { bx.innerHTML = `<h3>Tap a part</h3><p>Tap the pump or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; bx.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  /* the near cylinder (z > 0) is cut away in Cut-away view, so its moving parts and valve discs are hidden there */
  function nearVis() { const c = S.view === 'cut'; for (const k of [0, 1, 2]) { const show = (S.cyl === 3 || k === 1) && !(c && ZK[k] > 0); PL[k].visible = XH[k].visible = RD[k].visible = show; vS[k].visible = vD[k].visible = !(c && ZK[k] > 0); } need = 3; }
  function setCyl(c) { S.cyl = c; nearVis();
    for (let i = 0; i < NP; i++) if (c === 1 && cy[i] !== 1) { cy[i] = 1; } }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.run = s.run; S.nT = s.n; S.p = s.p; S.blk = s.blk; setCyl(s.cyl);
    aim(s.cam || (s.ex ? def.cam.ex : def.cam.home)); camGo = true;
    if ('sel' in s) info(s.sel); applyView(); ui(true); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } v3.set(...def.anchors[k]); parts[k].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  let need = 3, camGo = false, visible = true, last = performance.now();
  const ZMIN = 2, ZMAX = 34, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- kinematics */
  function pose() { crank.rotation.z = -S.th;
    ZK.forEach((z, k) => { const t = S.th + phase(k), x = xch(t), px = CX - RC * Math.cos(t), py = RC * Math.sin(t);
      PL[k].position.x = x - .2; XH[k].position.x = x; RD[k].position.x = x; RD[k].rotation.z = Math.atan2(py, px - x);
      const working = S.cyl === 3 || k === 1, v = dxdt(t), dl = working && S.k > .02 ? Math.min(1, Math.max(0, -v / RC)) : 0, sl = working && S.k > .02 ? Math.min(1, Math.max(0, v / RC)) : 0;
      vS[k].position.y = -.58 + .1 * sl; vD[k].position.y = .58 + .1 * (S.blk || S.p >= PSET ? dl : dl); }); }
  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    const kG = S.run ? 1 : 0, dk = kG - S.k; let busy = false;
    if (Math.abs(dk) > .0005) { S.k += Math.sign(dk) * Math.min(Math.abs(dk), .7 * dt); busy = true; }
    if (Math.abs(S.n - S.nT) > .5) { S.n += Math.sign(S.nT - S.n) * Math.min(Math.abs(S.nT - S.n), 300 * dt); busy = true; }
    const pGoal = S.run && S.k > .02 ? (S.blk || S.p >= PSET ? PSET * 1.03 : S.p) : S.p; if (Math.abs(pGoal - S.pr) > .3) { S.pr += Math.sign(pGoal - S.pr) * Math.min(Math.abs(pGoal - S.pr), 90 * dt); busy = true; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    const om = 1.9 * (S.n / NNOM) * S.k; if (om > 0) { S.th += om * dt; pose(); need = Math.max(need, 1); if (now - lastUi > 120) { drawChart(); lastUi = now; } }
    S.lift += ((D.relief > 0 && D.on ? 1 : 0) - S.lift) * Math.min(1, dt * 5); rvStem.position.y = 2.85 + .12 * S.lift;
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex); for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); }
    if (camGo && controls) { camera.position.lerp(GOAL.pos, Math.min(1, dt * 2.5)); controls.target.lerp(GOAL.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(GOAL.pos) < .05) camGo = false; need = 2; }
    flow.visible = stubs.visible = S.flow && S.ex < .05; if (flow.visible) moveFlow(dt, om);
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  function moveFlow(dt, om) { if (om <= 0) return; const relief = D.relief > 0 && D.toSys <= 0;
    let tot = 0; for (let k = 0; k < 3; k++) if (S.cyl === 3 || k === 1) tot += qSuc(S.th + phase(k));
    for (let i = 0; i < NP; i++) { const k = cy[i], z0 = ZK[k], t = S.th + phase(k), sp = psp[i] * om; let x, y, z;
      if (ph[i] === 0) { pz[i] += .55 * tot * sp * dt; if (pz[i] >= z0) { ph[i] = 1; pt[i] = 0; } x = XV + pu[i] * .17; y = SY + pv[i] * .13; z = Math.min(pz[i], z0); }
      else if (ph[i] === 1) { pt[i] += 1.3 * qSuc(t) * sp * dt; if (pt[i] >= 1) { ph[i] = 2; pt[i] = Math.random(); } x = XV + pu[i] * .15; y = SY + (-.05 - SY) * Math.min(1, pt[i]); z = z0 + pv[i] * .15; }
      else if (ph[i] === 2) { pt[i] -= 0; if (qOne(t) > .05 && Math.random() < 2.2 * qOne(t) * dt * om) { ph[i] = 3; pt[i] = 0; } x = XV + .1 + pu[i] * .3; y = pv[i] * .18; z = z0 + pu[i] * .12; }
      else if (ph[i] === 3) { pt[i] += 1.3 * qOne(t) * sp * dt; if (pt[i] >= 1) { ph[i] = 4; pz[i] = z0; } x = XV + pu[i] * .15; y = .05 + (DY - .05) * Math.min(1, pt[i]); z = z0 + pv[i] * .15; }
      else if (ph[i] === 4) { const dir = relief ? -1 : 1; pz[i] += dir * .55 * Math.max(.4, tot) * sp * dt;
        if (relief && pz[i] <= -1.0) { ph[i] = 5; pt[i] = 0; } if (!relief && pz[i] >= 3.4) { lat(i); cy[i] = pickCyl(); ph[i] = 0; pz[i] = -3.4; }
        x = XV + pu[i] * .17; y = DY + pv[i] * .13; z = pz[i]; }
      else { pt[i] += 1.1 * sp * dt; if (pt[i] >= 1) { lat(i); cy[i] = pickCyl(); ph[i] = 0; pz[i] = -3.4; }
        const tt = Math.min(1, pt[i]); if (tt < .4) { x = XV + pu[i] * .07; y = DY + (2.05 - DY) * tt / .4; z = -1.0 + pv[i] * .07; } else { x = XV - (tt - .4) / .6 * 1.4; y = 2.05 + pv[i] * .07; z = -1.0 + pu[i] * .07; } }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const hp = ph[i] >= 3; col[i * 3] = hp ? .1 : .35; col[i * 3 + 1] = hp ? .35 : .65; col[i * 3 + 2] = hp ? .95 : 1; }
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
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => { let o = h.object, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } return vis && h.object.userData.part && !h.object.userData.cap && !(S.view === 'cut' && h.point.z > .001 && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt)); });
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
    else if (b.dataset.cyl) { setCyl(+b.dataset.cyl); pose(); ui(true); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'pRun') { S.run = !S.run; if (S.run) S.flow = true; ui(true); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; else if (t.id === 'pBlk') { S.blk = t.checked; ui(true); } need = 3; });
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
export function show(key) { if (key !== 'rp3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-rp3d'); if (P) mounted = mountPiston(P); (window.__hiwHide = window.__hiwHide || {}).rp3d = hide; }
