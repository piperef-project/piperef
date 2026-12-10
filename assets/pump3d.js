/* Centrifugal pump in 3D: how an end-suction centrifugal pump works.
   Start it, change the speed, throttle the discharge valve and watch the duty point move on the pump curve,
   lower the suction head until it cavitates, cut it open, look through it and pull it apart.
   Generic end-suction process pump (API 610 OH1 style) with coupling and motor. Simplified, not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {VALVES, css, switcher, lathe, ring, alongX, plate, orient, span} from './valves3d.js?v=20261210c';

export const PUMPS = [{key: 'cp3d', id: 'pump', name: 'Centrifugal pump', page: 'centrifugal-pump-3d.html'}];

/* ============================================================ geometry */
const TAU = Math.PI * 2;
/* volute, drawn in the impeller plane: a = across (world -z), b = up (world y) */
const RI0 = 1.08, GROW = .55, WT = .14, YT = 1.95, AL = .94, AR = RI0 + GROW + WT, IR = RI0 + GROW, NOZA = 1.385, NOZR = .24;
const rin = t => RI0 + GROW * t / TAU, rout = t => rin(t) + WT;
const leftWall = b => b < .2 ? RI0 + .06 * Math.sqrt(Math.max(0, b) / .2) : 1.14 + 0 * b;
const thA = (() => { let lo = .01, hi = Math.PI / 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (rout(m) * Math.cos(m) > AL) lo = m; else hi = m; } return (lo + hi) / 2; })();
function dedupe(pts) { const out = []; for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) out.push(p); }
  const f = out[0], l = out[out.length - 1]; if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-4) out.pop(); return out; }
function outerPts() { const p = [[AL, YT], [AL, rout(thA) * Math.sin(thA)]];
  for (const t of span(thA, TAU, 140)) p.push([rout(t) * Math.cos(t), rout(t) * Math.sin(t)]);
  p.push([AR, 0], [AR, YT]); return dedupe(p); }
function innerPts() { const p = [[IR, YT], [IR, 0]];
  for (const t of span(TAU, 0, 160)) p.push([rin(t) * Math.cos(t), rin(t) * Math.sin(t)]);
  for (const b of span(.005, .2, 12)) p.push([leftWall(b), b]); p.push([1.14, YT]); return p; }
const shapeOf = pts => new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
/* a flat shape in the (a, b) plane, made solid along x from x0 to x1 */
const xSolid = (sh, x0, x1) => new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: false, curveSegments: 40}).rotateY(Math.PI / 2).translate(x0, 0, 0);
/* closed mesh turned so every face points out (signed volume test) */
function closed(geo) { const g = geo.index ? geo : geo; const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
/* a box bent into any shape: fn(u, v, w) with u, v, w from 0 to 1 gives the point */
function bent(nu, nv, nw, fn) { const g = new THREE.BoxGeometry(1, 1, 1, nu, nv, nw), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i) + .5, p.getY(i) + .5, p.getZ(i) + .5); p.setXYZ(i, q[0], q[1], q[2]); } return closed(g); }
/* part of a ring round the x axis: angle from +y, radii can change along x */
const sector = (rIn, rOut, x0, x1, p0, p1, n = 32) => bent(n, 1, 6, (u, v, w) => { const ph = p0 + (p1 - p0) * u, x = x0 + (x1 - x0) * w, r = rIn(w) + (rOut(w) - rIn(w)) * v; return [x, r * Math.cos(ph), r * Math.sin(ph)]; });
/* lathe of a closed outline (the first point is repeated at the end so the outline is shut) */
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
const xLathe = pts => closed(alongX(lathe(shut(pts), 72)));
const yLathe = (pts, n = 64) => closed(lathe(shut(pts), n));
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/* impeller: front shroud inner face x at radius r */
const xf = r => r <= .45 ? -.30 : -.09 - .21 * (1 - (r - .45) / .55) ** 2;
const VANES = 6, R1 = .36, R2 = 1.0, BETA = 30 * Math.PI / 180;
const vaneAng = r => -Math.log(r / R1) / Math.tan(BETA);

/* ============================================================ pump data (a typical 100 m³/h, 50 m pump at 2950 rpm) */
const QB = 100, HB = 50, H0 = 60, KP = (H0 - HB) / (QB * QB), HS = 15, K0 = .001663, N0 = 2950;
function duty(s, v, npsha) {
  if (s < .02) return {Q: 0, H: 0, P: 0, eta: 0, npshr: 0, m: 9, c: 0, f: 1, lift: true};
  let Q = 0, f = 1, m = 9; const K = v > .01 ? K0 / (v * v) : Infinity;
  for (let i = 0; i < 14; i++) { const npshr = 2 * s * s + 3 * (Q / QB) ** 2; m = npsha / npshr; f = 1 - .45 * Math.min(1, Math.max(0, (1 - m) / .5));
    const top = H0 * s * s * f - HS; Q = K === Infinity || top <= 0 ? 0 : Math.sqrt(top / (KP * f + K)); }
  const npshr = 2 * s * s + 3 * (Q / QB) ** 2; m = npsha / npshr; const H = Math.max(0, (H0 * s * s - KP * Q * Q) * f);
  const P = 8 * s ** 3 + .095 * Q * s * s, eta = P > 0 ? 9.81 * Q / 3600 * H / P : 0, c = Math.min(1, Math.max(0, (1.1 - m) / .5));
  return {Q, H, P, eta, npshr, m, c, f, lift: H0 * s * s * f > HS}; }

const DEF = {
  name: 'Centrifugal pump', title: 'Centrifugal pump in 3D',
  lead: 'See how a centrifugal pump works: the spinning impeller flings liquid outward and the volute turns that speed into pressure. Start it, throttle it, make it cavitate, cut it open and pull it apart.',
  cam: {home: [[-3.2, 5.2, 14.2], [2.1, 1.0, 0]], ex: [[3.6, 9.6, 21], [3.6, 1.5, 1.2]]},
  order: ['casing', 'impeller', 'wear', 'cover', 'seal', 'adapter', 'shaft', 'bearings', 'frame', 'coupling', 'guard', 'motor', 'valve', 'base'],
  parts: {
    casing: {name: 'Casing (volute)', fn: 'The spiral casing round the impeller. Its passage gets wider all the way round, so the liquid slows down and its speed turns into pressure. The tongue (cutwater) splits the flow off to the discharge.', mat: 'Cast iron, cast carbon steel (A216 WCB) or stainless (A351 CF8M)', note: 'Suction nozzle at the end, discharge nozzle on top'},
    impeller: {name: 'Impeller', fn: 'The heart of the pump. Liquid enters at the eye in the middle; the curved vanes spin it and fling it outward at high speed. Bigger diameter or faster speed means more head.', mat: 'Bronze, cast iron, CA6NM or duplex stainless', note: 'Closed impeller: vanes between two shrouds; backward-curved vanes'},
    wear: {name: 'Wear ring', fn: 'A close running clearance between the impeller eye and the casing. It stops liquid that has been pressurised leaking straight back to the suction.', mat: 'Bronze, hardened 400-series stainless', note: 'Replace when the clearance is about twice the new value'},
    cover: {name: 'Casing cover', fn: 'Closes the back of the casing and carries the seal chamber. With the back pull-out design the cover, impeller, frame and shaft come out together without touching the piping.', mat: 'Same as the casing'},
    seal: {name: 'Mechanical seal', fn: 'Stops the liquid leaking out along the shaft. A rotating face is pressed by a spring against a stationary seat; a very thin liquid film between them lubricates it.', mat: 'Carbon against silicon carbide faces, elastomer O-rings', note: 'API 682 seals and flush plans for refinery service'},
    adapter: {name: 'Adapter', fn: 'Joins the casing cover to the bearing frame. The open windows give access to the seal and gland.', mat: 'Cast iron or carbon steel'},
    shaft: {name: 'Shaft', fn: 'Carries the impeller and is turned by the motor through the coupling. It must be stiff so it does not bend and rub the wear rings.', mat: 'Carbon or stainless steel (AISI 4140, 410, 316)'},
    bearings: {name: 'Bearings', fn: 'Two rolling bearings carry the shaft: a radial bearing near the impeller and a thrust bearing near the coupling that takes the axial push of the impeller.', mat: 'Steel ball bearings, oil-bath or oil-mist lubricated'},
    frame: {name: 'Bearing frame', fn: 'Holds the bearings and their oil. The sight glass shows the oil level; the foot carries the weight to the baseplate.', mat: 'Cast iron or ductile iron'},
    coupling: {name: 'Coupling', fn: 'Joins the pump shaft to the motor shaft. The flexible element takes small misalignment and the spacer lets the seal be changed without moving the motor.', mat: 'Steel hubs, flexible disc pack or elastomer'},
    guard: {name: 'Coupling guard', fn: 'Covers the turning coupling so nobody can touch it. Never run the pump without it.', mat: 'Steel or non-sparking sheet, painted safety yellow'},
    motor: {name: 'Electric motor', fn: 'Drives the pump. A 2-pole motor runs at about 2950 rpm on 50 Hz (3550 rpm on 60 Hz). A variable speed drive (VFD) lets the speed change.', mat: 'TEFC induction motor, IE3 or better', note: 'Sized for the power at end of curve, not just at the duty point'},
    valve: {name: 'Discharge valve', fn: 'Sets the flow. Closing it adds resistance, so the flow falls and the pump head rises along its curve. Use the slider to throttle it.', mat: 'Globe or gate valve, with a check valve before it in a real line'},
    base: {name: 'Baseplate', fn: 'A stiff common base that keeps the pump and motor in line. It is grouted to a concrete foundation.', mat: 'Fabricated steel, grouted with epoxy or cement grout'}},
  anchors: {casing: [0, 1.62, -.9], impeller: [-.05, 1.0, 0], wear: [-.44, -.56, 0], cover: [.45, 1.25, -.4], seal: [.86, .3, 0], adapter: [.95, .72, 0], shaft: [2.3, .15, 0], bearings: [1.6, .5, 0], frame: [2.5, .62, -.3], coupling: [3.8, .34, 0], guard: [3.8, .5, 0], motor: [5.6, .97, 0], valve: [0, 3.3, -.85], base: [6.9, -1.9, 1.0]},
  tour: [
    {t: 'Meet the centrifugal pump', p: 'The most common pump in a plant. A motor turns an impeller inside a spiral casing; liquid comes in at the end and leaves from the top. Drag to turn it, and tap any part.', s: {view: 'solid', run: true, sp: 1, v: .75, npsh: 10, ex: 0, flow: true, sel: null}},
    {t: 'In at the eye', p: 'Liquid flows in through the suction nozzle to the eye, the middle of the impeller. Pressure is lowest here. The impeller spins (shown slowed down) and the vanes pick the liquid up.', s: {view: 'cut', run: true, sp: 1, v: .75, npsh: 10, ex: 0, flow: true, sel: 'impeller', cam: [[-2.6, 1.6, 6.2], [-.2, .3, 0]]}},
    {t: 'Flung outward, then slowed', p: 'A section through the impeller, looking along the shaft: the curved vanes throw the liquid outward fast. The volute round the impeller gets wider and wider, so the liquid slows and its speed becomes pressure before the discharge.', s: {view: 'sec', run: true, sp: 1, v: .75, npsh: 10, ex: 0, flow: true, sel: null, cam: [[-6.4, .75, .02], [0, .75, 0]]}},
    {t: 'Throttle it: the pump curve', p: 'Close the discharge valve and the flow falls while the head rises along the pump curve. Fully shut is shut-off: maximum head, no flow, and all the power turns into heat. Best running is near the BEP.', s: {view: 'solid', run: true, sp: 1, v: .3, npsh: 10, ex: 0, flow: true, sel: 'valve'}},
    {t: 'Cavitation', p: 'If the suction pressure is too low (NPSH available below NPSH required), the liquid boils at the eye. The vapour bubbles collapse on the vanes: gravel noise, falling head and a pitted impeller.', s: {view: 'sec', run: true, sp: 1, v: .75, npsh: 3.5, ex: 0, flow: true, sel: null, cam: [[-4.3, .3, .02], [0, .3, 0]]}},
    {t: 'Seal, bearings and drive', p: 'Pulled apart: the seal stops leaks along the shaft, two bearings carry it, and the coupling joins it to the motor. Tap a part, or a name in the Parts list. Tick Part labels to name them all.', s: {view: 'solid', run: false, sp: 1, v: .75, npsh: 10, ex: 1, flow: false, sel: null}}],
  how: ['<b>Speed into pressure.</b> The impeller gives the liquid speed; the volute (or a diffuser) slows it down and turns that speed into pressure. Head depends on impeller tip speed, so it goes up with diameter and speed.',
    '<b>The pump curve.</b> A centrifugal pump gives a lot of flow at low head or a little flow at high head. Where it runs (the duty point) is where its curve crosses the system curve of the piping. Throttling the discharge valve moves that point left.',
    '<b>Affinity laws.</b> Change the speed and the flow changes with speed, the head with speed squared and the power with speed cubed. That is why a variable speed drive saves so much energy compared with throttling.',
    '<b>Best efficiency point (BEP).</b> Run between about 70% and 120% of BEP flow. Far left means recirculation, heat and vibration; far right means high power, high NPSH required and cavitation.',
    '<b>NPSH.</b> NPSH available (from the suction system) must stay above NPSH required (from the pump curve), with a margin. Otherwise the liquid flashes to vapour at the eye and the pump cavitates.',
    '<b>Prime it first.</b> A centrifugal pump cannot pump air. It must be full of liquid before it starts, and the suction line must not let vapour or air collect.'],
  foot: 'Generic end-suction process pump (API 610 OH1 style) on a baseplate with a spacer coupling and a 2-pole motor. Pump curve: 100 m³/h at 50 m (BEP) at 2950 rpm, into a system with 15 m static head.'};

/* ============================================================ engine */
export function mountPump(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('pump', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · shown slowed down</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the pump</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      <div class="pp-sl"><label for="pSp">Speed</label><b id="pSpV"></b></div><input type="range" id="pSp" min="40" max="100" value="100" aria-label="Speed in percent">
      <div class="pp-sl"><label for="pV">Discharge valve</label><b id="pVV"></b></div><input type="range" id="pV" min="0" max="100" value="75" aria-label="Discharge valve opening in percent">
      <div class="pp-sl"><label for="pN">Suction head (NPSH available)</label><b id="pNV"></b></div><input type="range" id="pN" min="10" max="150" value="100" aria-label="NPSH available in tenths of a metre">
      <div class="gv-read pp-read"><div><span>Flow</span><b id="pQ"></b></div><div><span>Head</span><b id="pH"></b></div><div><span>Power</span><b id="pP"></b></div><div><span>Efficiency</span><b id="pE"></b></div><div><span>NPSH avail.</span><b id="pNa"></b></div><div><span>NPSH req.</span><b id="pNr"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 190" role="img" aria-label="Pump curve with the system curve and the duty point"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg pp4" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="sec">Section</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a centrifugal pump works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a pump datasheet.</p>`;
  if (!document.getElementById('pp-css')) { const st = document.createElement('style'); st.id = 'pp-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .gv-seg.pp4{grid-template-columns:repeat(4,1fr)}.v3d .gv-seg.pp4 button{font-size:12.5px;padding:0 2px}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .pc{fill:none;stroke:var(--accent);stroke-width:2.2}.v3d .pp-curve .pr{fill:none;stroke:#15803D;stroke-width:7;stroke-linecap:round;opacity:.3}.v3d .pp-curve .sc{fill:none;stroke:var(--ink-2);stroke-width:1.4;stroke-dasharray:4 3}
.v3d .pp-curve .dp{fill:#fff;stroke:var(--accent);stroke-width:3}.v3d .pp-curve .bep{fill:#15803D}.v3d .pp-curve .lb{fill:var(--ink-2)}
.v3d .gv-state.cav{background:#FEE2E2;color:#991B1B}:root[data-theme=dark] .v3d .gv-state.cav{background:#3B1515;color:#FCA5A5}`; document.head.appendChild(st); }
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above and the pump curve still work.</div>'); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
  const V3 = a => new THREE.Vector3(...a);
  const HOME = {pos: V3(def.cam.home[0]), tgt: V3(def.cam.home[1])}, EXCAM = {pos: V3(def.cam.ex[0]), tgt: V3(def.cam.ex[1])}, GOAL = {pos: new THREE.Vector3(), tgt: new THREE.Vector3()};
  camera.position.copy(HOME.pos);
  /* camera goal; pulled back on narrow (portrait) screens so the whole pump fits */
  const aim = c => { const t = new THREE.Vector3(...c[1]), p = new THREE.Vector3(...c[0]), w = stage.clientWidth || 800, h = stage.clientHeight || 600, k = w / h < .9 ? 1.35 : 1; GOAL.tgt.copy(t); GOAL.pos.copy(p.sub(t).multiplyScalar(k).add(t)); };
  let controls = null; const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), sec = new THREE.Plane(new THREE.Vector3(1, 0, 0), .015), secFlow = new THREE.Plane(new THREE.Vector3(1, 0, 0), .4);
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true; stage.prepend(renderer.domElement);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 3, maxDistance: 34, autoRotateSpeed: .8}); controls.target.copy(HOME.tgt); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {body: mk(0x5B6B7F), frame: mk(0x4E5E72), imp: mk(0xC08A3E, {m: .8, r: .3}), shroud: mk(0xC08A3E, {m: .8, r: .3}), wear: mk(0xD9B44A, {m: .8, r: .25}), shaft: mk(0xD5DAE1, {m: .9, r: .18}), steel: mk(0xA9B2BD, {m: .9, r: .28}),
    bolt: mk(0x2E3440, {m: .6, r: .5}), carbon: mk(0x23272F, {m: .2, r: .6}), seat: mk(0xEDEBE4, {m: 0, r: .5}), spring: mk(0x8C939D, {m: .9, r: .3}), elem: mk(0x1F2328, {m: 0, r: .85}),
    guard: mk(0xE0A526, {m: .3, r: .5}), motor: mk(0x2F6DB5, {m: .35, r: .45}), dark: mk(0x2B2F36, {m: .3, r: .6}), base: mk(0x3A4350, {m: .4, r: .6}), wheel: mk(0xB4232A, {m: .35, r: .45}), glass: mk(0x9FD3F0, {m: .1, r: .1})};
  const CUTM = new Set([M.body, M.frame, M.imp, M.shroud, M.wear, M.guard, M.seat, M.carbon]), XRM = new Set([M.body, M.frame, M.guard, M.shroud]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = pid => { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const xBolts = (g, part, x0, x1, r, n, rad = .055, a0 = .5) => { for (let i = 0; i < n; i++) { const a = (i + a0) / n * TAU; add(g, new THREE.CylinderGeometry(rad, rad, x1 - x0, 12).rotateZ(Math.PI / 2), M.bolt, part, false, [(x0 + x1) / 2, Math.cos(a) * r, Math.sin(a) * r]); } };
  const spinners = [];

  /* ---------------- model */
  const OUT = outerPts(), CSH = shapeOf([...OUT, ...innerPts()]);
  { const g = grp('casing');
    add(g, xSolid(CSH, -.39, .39), M.body, 'casing', true);
    const front = shapeOf(OUT); front.holes.push(new THREE.Path().absarc(0, 0, .56, 0, TAU, true)); add(g, xSolid(front, -.52, -.38), M.body, 'casing', true);
    /* top of the discharge duct, round nozzle and flange */
    const cap = new THREE.Shape([new THREE.Vector2(-.52, AL), new THREE.Vector2(.52, AL), new THREE.Vector2(.52, AR), new THREE.Vector2(-.52, AR)]); cap.holes.push(new THREE.Path().absarc(0, NOZA, NOZR, 0, TAU, true));
    add(g, new THREE.ExtrudeGeometry(cap, {depth: .12, bevelEnabled: false, curveSegments: 40}).rotateX(-Math.PI / 2).translate(0, YT - .01, 0), M.body, 'casing', true);
    add(g, yLathe([[NOZR, YT + .1], [.33, YT + .1], [.33, 2.56], [.62, 2.6], [.62, 2.76], [NOZR, 2.76]]).translate(0, 0, -NOZA), M.body, 'casing', true);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; add(g, new THREE.CylinderGeometry(.05, .05, .2, 10), M.bolt, 'casing', false, [Math.cos(a) * .5, 2.68, -NOZA + Math.sin(a) * .5]); }
    /* suction nozzle along -x with flange */
    add(g, xLathe([[.42, -1.95], [.95, -1.95], [.95, -1.77], [.62, -1.7], [.62, -.5], [.42, -.5]]), M.body, 'casing', true);
    xBolts(g, 'casing', -1.97, -1.75, .8, 8);
    /* foot */
    add(g, box(-.3, .3, -1.9, -1.52, -.35, .35), M.body, 'casing', true); }
  const imp = new THREE.Group(); grp('impeller').add(imp); spinners.push([imp, 1]);
  { const sh = []; for (const r of span(.5, 1, 20)) sh.push([r, xf(r) - .04]); const back = []; for (const r of span(1, .45, 24)) back.push([r, xf(r)]);
    add(imp, xLathe([[.45, -.42], [.495, -.42], ...sh, [1, -.09], ...back, [.45, -.30]]), M.shroud, 'impeller', true);
    add(imp, xLathe([[.12, .34], [.30, .34], [.30, .10], [R2, .10], [R2, .06], [.12, .06]]), M.imp, 'impeller', true);
    add(imp, xLathe([[0, -.13], [.1, -.12], [.16, -.07], [.17, .061], [0, .061]]), M.steel, 'impeller', false);
    for (let k = 0; k < VANES; k++) { const t0 = k / VANES * TAU;
      add(imp, bent(28, 1, 3, (u, v, w) => { const r = R1 + (R2 - .005 - R1) * u, t = t0 + vaneAng(r), dt = -1 / (r * Math.tan(BETA));
        const ta = Math.cos(t) - r * Math.sin(t) * dt, tb = Math.sin(t) + r * Math.cos(t) * dt, L = Math.hypot(ta, tb), na = -tb / L, nb = ta / L, th = (v - .5) * .06;
        const a = r * Math.cos(t) + na * th, b = r * Math.sin(t) + nb * th, x = (xf(r) - .015) + (.075 - xf(r) + .015) * w; return [x, b, -a]; }), M.imp, 'impeller', true); } }
  { const g = grp('wear'); add(g, xLathe([[.5, -.52], [.565, -.52], [.565, -.36], [.5, -.36]]), M.wear, 'wear', true); }
  { const g = grp('cover'); const sh = shapeOf(OUT); sh.holes.push(new THREE.Path().absarc(0, 0, .24, 0, TAU, true)); add(g, xSolid(sh, .38, .52), M.body, 'cover', true);
    for (const t of span(thA + .25, TAU - .12, 9)) { const r = rout(t) - .075; add(g, new THREE.CylinderGeometry(.045, .045, .36, 10).rotateZ(Math.PI / 2), M.bolt, 'cover', false, [.42, r * Math.sin(t), -r * Math.cos(t)]); add(g, new THREE.CylinderGeometry(.08, .08, .07, 6).rotateZ(Math.PI / 2), M.bolt, 'cover', false, [.56, r * Math.sin(t), -r * Math.cos(t)]); }
    for (const [a, b] of [[AR - .07, 1.2], [AL + .07, 1.6], [AR - .07, 1.75]]) { add(g, new THREE.CylinderGeometry(.08, .08, .07, 6).rotateZ(Math.PI / 2), M.bolt, 'cover', false, [.56, b, -a]); }
    add(g, xLathe([[.24, .51], [.44, .51], [.44, .965], [.24, .965]]), M.body, 'cover', true); }
  { const g = grp('seal'); add(g, xLathe([[.16, .96], [.44, .96], [.44, 1.05], [.16, 1.05]]), M.steel, 'seal', true);
    for (const s of [-1, 1]) { add(g, new THREE.CylinderGeometry(.035, .035, .22, 10).rotateZ(Math.PI / 2), M.bolt, 'seal', false, [1.0, 0, s * .34]); add(g, new THREE.CylinderGeometry(.065, .065, .06, 6).rotateZ(Math.PI / 2), M.bolt, 'seal', false, [1.08, 0, s * .34]); }
    add(g, xLathe([[.16, .86], [.30, .86], [.30, .93], [.16, .93]]), M.seat, 'seal', true);
    const rot = new THREE.Group(); g.add(rot); spinners.push([rot, 1]);
    add(rot, xLathe([[.14, .79], [.26, .79], [.26, .862], [.14, .862]]), M.carbon, 'seal', true);
    add(rot, xLathe([[.14, .56], [.25, .56], [.25, .6], [.14, .6]]), M.steel, 'seal', false);
    const hel = new THREE.Curve(); hel.getPoint = (t, o = new THREE.Vector3()) => o.set(.6 + .19 * t, .2 * Math.cos(t * 5 * TAU), .2 * Math.sin(t * 5 * TAU));
    add(rot, new THREE.TubeGeometry(hel, 120, .018, 8, false), M.spring, 'seal', false); }
  { const g = grp('adapter');
    add(g, xLathe([[.46, .51], [.92, .51], [.92, .6], [.46, .6]]), M.frame, 'adapter', true);
    add(g, xLathe([[.3, 1.22], [.66, 1.22], [.66, 1.3], [.3, 1.3]]), M.frame, 'adapter', true);
    for (const c0 of [0, Math.PI]) add(g, sector(w => .84 - .26 * w, w => .91 - .26 * w, .58, 1.24, c0 - .85, c0 + .85), M.frame, 'adapter', true); }
  const shaftG = new THREE.Group(); grp('shaft').add(shaftG); spinners.push([shaftG, 1]);
  add(shaftG, xLathe([[0, -.1], [.12, -.1], [.12, .52], [.14, .52], [.14, 3.4], [.12, 3.4], [.12, 3.8], [0, 3.8]]), M.shaft, 'shaft', false);
  add(shaftG, box(3.42, 3.7, .1, .15, -.04, .04), M.steel, 'shaft', false);
  { const g = grp('bearings');
    for (const x of [1.6, 3.0]) { add(g, xLathe([[.4, x - .09], [.515, x - .09], [.515, x + .09], [.4, x + .09]]), M.steel, 'bearings', true);
      const r = new THREE.Group(); g.add(r); spinners.push([r, 1]); add(r, xLathe([[.14, x - .09], [.24, x - .09], [.24, x + .09], [.14, x + .09]]), M.steel, 'bearings', false);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(r, new THREE.SphereGeometry(.085, 16, 12), M.shaft, 'bearings', false, [x, Math.cos(a) * .32, Math.sin(a) * .32]); } } }
  { const g = grp('frame');
    add(g, xLathe([[.14, 1.3], [.6, 1.3], [.6, 3.3], [.14, 3.3], [.14, 3.22], [.52, 3.22], [.52, 1.38], [.14, 1.38]]), M.frame, 'frame', true);
    add(g, box(2.4, 3.0, -1.9, -.53, -.22, .22), M.frame, 'frame', true); add(g, box(2.3, 3.1, -1.9, -1.78, -.45, .45), M.frame, 'frame', true);
    add(g, new THREE.CylinderGeometry(.11, .11, .1, 24).rotateX(Math.PI / 2), M.glass, 'frame', false, [2.2, -.28, -.6]);
    add(g, new THREE.CylinderGeometry(.06, .06, .12, 12), M.bolt, 'frame', false, [2.0, .64, 0]); }
  { const g = grp('coupling'); const r = new THREE.Group(); g.add(r); spinners.push([r, 1]);
    add(r, xLathe([[.12, 3.42], [.34, 3.42], [.34, 3.72], [.12, 3.72]]), M.steel, 'coupling', false);
    add(r, xLathe([[.18, 3.72], [.34, 3.72], [.34, 3.88], [.18, 3.88]]), M.elem, 'coupling', false);
    add(r, xLathe([[.12, 3.88], [.34, 3.88], [.34, 4.18], [.12, 4.18]]), M.steel, 'coupling', false);
    add(r, xLathe([[0, 3.88], [.12, 3.88], [.12, 4.6], [0, 4.6]]), M.shaft, 'coupling', false);
    xBolts(r, 'coupling', 3.45, 4.15, .26, 6, .03); for (const x of [3.42, 4.18]) xBolts(r, 'coupling', x - .03, x + .03, .26, 6, .06); }
  { const g = grp('guard');
    add(g, sector(() => .46, () => .5, 3.3, 4.3, -1.95, 1.95), M.guard, 'guard', true);
    for (const x of [3.26, 4.3]) add(g, sector(() => .15, () => .5, x, x + .04, -1.95, 1.95), M.guard, 'guard', true);
    for (const s of [-1, 1]) add(g, box(3.7, 3.9, -1.9, -.17, s * .47 - .02, s * .47 + .02), M.guard, 'guard', false); }
  { const g = grp('motor');
    add(g, xLathe([[0, 4.55], [.95, 4.55], [.95, 6.75], [0, 6.75]]), M.motor, 'motor', false);
    add(g, xLathe([[0, 4.36], [.4, 4.36], [.7, 4.42], [.9, 4.5], [.95, 4.56], [0, 4.56]]), M.motor, 'motor', false);
    add(g, xLathe([[0, 6.74], [.99, 6.74], [.99, 6.95], [.93, 7.2], [.62, 7.34], [0, 7.34]]), M.motor, 'motor', false);
    for (const r of [.2, .34, .48]) add(g, xLathe([[r, 7.335], [r + .05, 7.335], [r + .05, 7.345], [r, 7.345]]), M.dark, 'motor', false);
    for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; if (Math.abs(Math.cos(a) + 1) < .35) continue; add(g, new THREE.BoxGeometry(2.05, .12, .045).translate(5.66, 1.0, 0).rotateX(a), M.motor, 'motor', false); }
    add(g, box(5.3, 5.95, .8, 1.36, -.32, .32), M.motor, 'motor', false); add(g, new THREE.CylinderGeometry(.08, .08, .16, 16).rotateX(Math.PI / 2), M.dark, 'motor', false, [5.62, 1.05, -.38]);
    for (const x0 of [4.75, 6.15]) for (const sd of [-1, 1]) add(g, box(x0, x0 + .4, -1.12, -.7, sd > 0 ? .35 : -.65, sd > 0 ? .65 : -.35), M.motor, 'motor', false);
    const eye = new THREE.TorusGeometry(.12, .03, 10, 24); add(g, eye, M.steel, 'motor', false, [5.0, 1.07, 0]); }
  const wheel = new THREE.Group();
  { const g = grp('valve'), z = -NOZA;
    add(g, ring(NOZR, .62, 2.76, 2.92, 48).translate(0, 0, z), M.body, 'valve', true);
    add(g, yLathe([[NOZR, 2.92], [.4, 2.92], [.56, 3.1], [.56, 3.5], [.4, 3.68], [NOZR, 3.68]]).translate(0, 0, z), M.body, 'valve', true);
    add(g, ring(NOZR, .62, 3.68, 3.84, 48).translate(0, 0, z), M.body, 'valve', true);
    for (const y of [2.84, 3.76]) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; add(g, new THREE.CylinderGeometry(.045, .045, .36, 10), M.bolt, 'valve', false, [Math.cos(a) * .5, y, z + Math.sin(a) * .5]); }
    add(g, new THREE.CylinderGeometry(.17, .2, .5, 24).rotateX(Math.PI / 2), M.body, 'valve', false, [0, 3.3, z + .72]);
    add(g, new THREE.CylinderGeometry(.045, .045, .5, 12).rotateX(Math.PI / 2), M.shaft, 'valve', false, [0, 3.3, z + 1.1]);
    g.add(wheel); wheel.position.set(0, 3.3, z + 1.3);
    add(wheel, new THREE.TorusGeometry(.32, .035, 10, 40), M.wheel, 'valve', false); for (let i = 0; i < 3; i++) add(wheel, new THREE.BoxGeometry(.64, .04, .03).rotateZ(i * Math.PI / 3), M.wheel, 'valve', false);
    add(wheel, new THREE.CylinderGeometry(.06, .06, .08, 16).rotateX(Math.PI / 2), M.wheel, 'valve', false); }
  { const g = grp('base'); add(g, box(-1.0, 7.5, -2.08, -1.9, -1.3, 1.3), M.base, 'base', false); add(g, box(4.6, 6.7, -1.9, -1.12, -.8, .8), M.base, 'base', false); add(g, box(4.55, 6.75, -1.3, -1.12, -.86, .86), M.base, 'base', false); add(g, box(-1.0, 7.5, -2.3, -2.08, -1.3, -1.12), M.base, 'base', false); add(g, box(-1.0, 7.5, -2.3, -2.08, 1.12, 1.3), M.base, 'base', false);
    for (const x of [-.6, 2.7, 5.5, 7.1]) for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(.06, .06, .14, 6), M.bolt, 'base', false, [x, -1.85, s * 1.18]); }
  const EX = {casing: [-1.8, 0, 0], valve: [-1.8, .8, 0], wear: [-1.0, 0, 1.9], impeller: [-.4, 0, 3.3], cover: [.3, 0, 1.4], seal: [1.0, 0, 3.0], adapter: [1.3, 0, .9], shaft: [1.7, 0, 4.6],
    bearings: [1.9, 0, 2.5], frame: [2.1, 0, 0], coupling: [2.7, 0, 2.4], guard: [2.7, 2.4, 0], motor: [3.0, 0, 0], base: [0, -1.0, 0]};
  for (const [k, v] of Object.entries(EX)) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipe and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  stubs.add(new THREE.Mesh(alongX(ring(.42, .47, -3.8, -1.96, 48)), pipeM), new THREE.Mesh(ring(NOZR, NOZR + .05, 3.85, 5.0, 40).translate(0, 0, -NOZA), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const NP = 900, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const ph = new Int8Array(NP), pt = new Float32Array(NP), prr = new Float32Array(NP), pphi = new Float32Array(NP), pw = new Float32Array(NP), pk = new Float32Array(NP), psp = new Float32Array(NP), pth = new Float32Array(NP), pal = new Float32Array(NP), pnx = new Float32Array(NP), pny = new Float32Array(NP), pa0 = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .09, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  const lat = i => { prr[i] = Math.sqrt(Math.random()); pphi[i] = Math.random() * TAU; pw[i] = Math.random() * 2 - 1; pk[i] = Math.random(); psp[i] = .8 + Math.random() * .4;
    let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > 1); pnx[i] = u; pny[i] = v; };
  const vol = (t, k) => 1.03 + (rin(((t % TAU) + TAU) % TAU) - 1.03) * (.22 + .66 * k);
  for (let i = 0; i < NP; i++) { lat(i); const r = Math.random();
    if (r < .3) { ph[i] = 0; pt[i] = Math.random(); } else if (r < .45) { ph[i] = 1; pt[i] = Math.random(); pal[i] = Math.random() * 1.2; }
    else if (r < .72) { ph[i] = 2; pth[i] = Math.random() * TAU; } else { ph[i] = 3; pt[i] = Math.random(); pa0[i] = Math.min(1.58, Math.max(1.2, vol(TAU - 1e-4, pk[i]))); } }
  /* cavitation bubbles at the eye */
  const NB = 170, bpos = new Float32Array(NB * 3), br = new Float32Array(NB), brc = new Float32Array(NB), bth = new Float32Array(NB), bw = new Float32Array(NB), bon = new Uint8Array(NB);
  const bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubM = new THREE.PointsMaterial({size: .14, map: dot, color: 0xffffff, transparent: true, depthWrite: false, opacity: 1}), bubbles = new THREE.Points(bubGeo, bubM); bubbles.frustumCulled = false; scene.add(bubbles);
  for (let i = 0; i < NB; i++) bpos[i * 3 + 1] = 999;

  /* ---------------- state */
  const S = {run: true, sp: 1, spT: 1, s: 0, v: .75, vT: .75, npsh: 10, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0, goal: 'home', rot: 0};
  let D = duty(0, .75, 10), need = 3, camGo = false, visible = true, last = performance.now();
  function applyView() { const c = S.view === 'cut', sc = S.view === 'sec', x = S.view === 'xray', pl = sc ? sec : cut;
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = (c || sc) && (CUTM.has(m) || m === M.bolt) ? [pl] : []; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : m === M.shroud ? .3 : .16) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    capMat.clippingPlanes = [pl]; capMat.needsUpdate = true;
    flowM.clippingPlanes = c ? [cut] : sc ? [secFlow] : []; bubM.clippingPlanes = c ? [cut] : []; flowM.needsUpdate = bubM.needsUpdate = true;
    scene.traverse(o => { if (o.userData.cap) o.visible = c || sc; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  const CX = q => 34 + q / 200 * 256, CY = h => 160 - h / 70 * 150;
  function drawCurve() { const s = S.s, sT = Math.max(s, .001), svg = $('#pCurve'); let h = '';
    for (const q of [50, 100, 150, 200]) h += `<line class="gd" x1="${CX(q)}" y1="10" x2="${CX(q)}" y2="160"/><text x="${CX(q)}" y="172" text-anchor="middle">${q}</text>`;
    for (const y of [20, 40, 60]) h += `<line class="gd" x1="34" y1="${CY(y)}" x2="290" y2="${CY(y)}"/><text x="30" y="${CY(y) + 3}" text-anchor="end">${y}</text>`;
    h += `<line class="ax" x1="34" y1="160" x2="290" y2="160"/><line class="ax" x1="34" y1="10" x2="34" y2="160"/><text x="290" y="185" text-anchor="end">Flow, m³/h</text><text x="38" y="20">Head, m</text>`;
    if (s > .02) { const pts = [], pr = []; for (let q = 0; q <= 200; q += 4) { const hh = H0 * s * s - KP * q * q; if (hh < 0) break; pts.push(`${CX(q).toFixed(1)},${CY(hh).toFixed(1)}`); if (q >= 70 * s && q <= 120 * s) pr.push(`${CX(q).toFixed(1)},${CY(hh).toFixed(1)}`); }
      h += `<polyline class="pr" points="${pr.join(' ')}"/><polyline class="pc" points="${pts.join(' ')}"/><text class="lb" x="${CX(Math.min(150, 150 * s))}" y="${CY(H0 * s * s - KP * (150 * s) ** 2) - 8}">Pump</text>`;
      h += `<circle class="bep" cx="${CX(QB * s)}" cy="${CY(HB * s * s)}" r="3.5"/><text class="lb" x="${CX(QB * s) + 6}" y="${CY(HB * s * s) - 6}">BEP</text>`; }
    const K = S.v > .01 ? K0 / (S.v * S.v) : 0, sp = []; if (S.v > .01) for (let q = 0; q <= 200; q += 4) { const hh = HS + K * q * q; if (hh > 70) break; sp.push(`${CX(q).toFixed(1)},${CY(hh).toFixed(1)}`); }
    else sp.push(`${CX(0)},${CY(HS)}`, `${CX(0)},${CY(70)}`);
    h += `<polyline class="sc" points="${sp.join(' ')}"/><text class="lb" x="${CX(8)}" y="${CY(HS) + 12}">System</text>`;
    if (s > .02) h += `<circle class="dp" cx="${CX(D.Q)}" cy="${CY(D.H)}" r="5"/>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now;
    D = duty(S.s, S.v, S.npsh);
    $('#pRun').lastChild.textContent = S.run ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.run ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    $('#pSp').value = Math.round(S.spT * 100); $('#pSpV').textContent = `${Math.round(N0 * S.spT)} rpm (${Math.round(S.spT * 100)}%)`;
    $('#pV').value = Math.round(S.vT * 100); $('#pVV').textContent = `${Math.round(S.vT * 100)}% open`;
    $('#pN').value = Math.round(S.npsh * 10); $('#pNV').textContent = `${f1(S.npsh)} m`;
    $('#pQ').textContent = `${Math.round(D.Q)} m³/h`; $('#pH').textContent = `${Math.round(D.H)} m`; $('#pP').textContent = `${f1(D.P)} kW`; $('#pE').textContent = `${Math.round(D.eta * 100)}%`;
    $('#pNa').textContent = `${f1(S.npsh)} m`; $('#pNr').textContent = S.s > .02 ? `${f1(D.npshr)} m` : '–';
    $('#pNr').style.color = S.s > .02 && D.m < 1 ? '#B91C1C' : '';
    const qb = QB * Math.max(S.s, .01), w = $('#gvWarn'); let n = null;
    if (S.s < .02 && !S.run) n = ['tip', '<b>Stopped.</b> Press Start. A centrifugal pump must be full of liquid (primed) before it starts: it cannot pump air.'];
    else if (S.s < .02) n = ['tip', 'Starting up…'];
    else if (D.c >= .2) n = ['warn', `<b>Cavitation.</b> NPSH available (${f1(S.npsh)} m) is below what the pump needs (${f1(D.npshr)} m). Vapour bubbles form at the eye and collapse on the vanes: gravel noise, falling head, pitted impeller. Raise the suction level or cut suction losses.`];
    else if (!D.lift) n = ['warn', '<b>Too slow to reach the tank.</b> At this speed the pump cannot lift the liquid the 15 m static head, so nothing flows. Speed up.'];
    else if (D.Q < 3) n = ['warn', '<b>Running at shut-off.</b> Valve closed: no flow, maximum head. All the motor power heats the liquid. Never run like this for long; use a minimum-flow bypass.'];
    else if (D.Q < .4 * qb) n = ['warn', '<b>Low flow.</b> Far left of the best efficiency point: recirculation at the eye, vibration and heating. Most pumps need at least 30–40% of BEP flow.'];
    else if (D.Q > 1.25 * qb) n = ['warn', '<b>Run-out.</b> Far right of the best efficiency point: power and NPSH required climb, the motor can overload and the pump can cavitate. Throttle the valve.'];
    else if (D.Q >= .7 * qb) n = ['tip', '<b>Near the best efficiency point.</b> Smooth running, lowest vibration and the longest seal and bearing life.'];
    else n = ['tip', '<b>Throttled.</b> The valve burns off head to cut the flow. A variable speed drive would do the same with less power: try lowering the speed instead.'];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (S.s < .02) { st.textContent = S.run ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; }
    else if (D.c >= .35) { st.textContent = 'Cavitating'; st.className = 'gv-state cav'; }
    else if (!D.lift) { st.textContent = 'No flow: too slow'; st.className = 'gv-state m'; }
    else if (D.Q < 3) { st.textContent = 'Shut-off: no flow'; st.className = 'gv-state m'; }
    else { st.textContent = `Running · ${Math.round(D.Q)} m³/h`; st.className = 'gv-state o'; }
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawCurve(); }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const box = $('#gvInfo'); if (!k) { box.innerHTML = `<h3>Tap a part</h3><p>Tap the pump or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; box.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.run = s.run; S.spT = s.sp; S.vT = s.v; S.npsh = s.npsh;
    aim(s.cam || (s.ex ? def.cam.ex : def.cam.home)); camGo = true;
    if ('sel' in s) info(s.sel); applyView(); ui(true); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } v3.set(...def.anchors[k]); parts[k].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  const ZMIN = 3, ZMAX = 34, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    const sGoal = S.run ? S.spT : 0, ds = sGoal - S.s; let busy = false;
    if (Math.abs(ds) > .0005) { S.s += Math.sign(ds) * Math.min(Math.abs(ds), (ds > 0 ? .55 : .35) * dt); busy = true; }
    const dv = S.vT - S.v; if (Math.abs(dv) > .0005) { S.v += Math.sign(dv) * Math.min(Math.abs(dv), .7 * dt); busy = true; wheel.rotation.z = S.v * 7; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex), cav = S.s > .02 ? D.c : 0, jit = cav > .3 && S.ex < .05 ? .006 * cav : 0;
    for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); if (jit && k !== 'base') p.g.position.y += (Math.random() - .5) * jit; }
    const om = 3.2 * S.s; S.rot += om * dt; if (om > 0) need = Math.max(need, 1); for (const [g] of spinners) g.rotation.x = S.rot;
    if (camGo && controls) { const goal = S.goal === 'free' ? GOAL : GOAL; camera.position.lerp(goal.pos, Math.min(1, dt * 2.5)); controls.target.lerp(goal.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(goal.pos) < .05) camGo = false; need = 2; }
    flow.visible = S.flow && S.ex < .05; stubs.visible = flow.visible && S.view !== 'sec'; bubbles.visible = flow.visible;
    if (flow.visible) { moveFlow(dt, om); moveBubbles(dt, om, cav); }
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  const put = (i, x, a, b) => { pos[i * 3] = x; pos[i * 3 + 1] = b; pos[i * 3 + 2] = -a; };
  function moveFlow(dt, om) { const q = D.Q / QB, sw = 1.7 * S.s;
    for (let i = 0; i < NP; i++) { const sp = psp[i]; let held = q < .02;
      if (ph[i] === 0) { pt[i] += 1.15 * q * sp * dt / 3.34; if (pt[i] >= 1) { ph[i] = 1; pt[i] = 0; pal[i] = 0; } const r = .38 * prr[i]; put(i, -3.7 + 3.34 * Math.min(1, pt[i]), r * Math.cos(pphi[i]), r * Math.sin(pphi[i])); }
      else if (ph[i] === 1) { pt[i] += .95 * q * sp * dt; pal[i] += om * .72 * dt; held = false;
        if (pt[i] >= 1) { ph[i] = 2; pth[i] = pphi[i] + pal[i]; }
        const t = Math.min(1, pt[i]), r = (.2 + .18 * prr[i]) + (R2 + .02 - .2 - .18 * prr[i]) * t, x1 = xf(r) + .03 + (.035 - xf(r) - .03) * (pw[i] + 1) / 2, sm = Math.min(1, t * 4), x = -.36 + (x1 + .36) * sm, th = pphi[i] + pal[i];
        put(i, x, r * Math.cos(th), r * Math.sin(th)); }
      else if (ph[i] === 2) { held = false; const r0 = vol(pth[i], pk[i]), before = Math.floor(pth[i] / TAU); pth[i] += sw * sp * dt / r0;
        if (Math.floor(pth[i] / TAU) > before && q > .02) { ph[i] = 3; pt[i] = 0; pa0[i] = Math.min(1.58, Math.max(1.2, vol(TAU - 1e-4, pk[i]))); put(i, pw[i] * .3, pa0[i], 0); }
        else { const r = vol(pth[i], pk[i]); put(i, pw[i] * .3, r * Math.cos(pth[i]), r * Math.sin(pth[i])); } }
      else { pt[i] += 1.5 * q * sp * dt / 5.0; const b = 5.0 * pt[i];
        if (pt[i] >= 1) { lat(i); ph[i] = 0; pt[i] = 0; put(i, -3.7, 0, 0); }
        else { const m = Math.min(1, Math.max(0, (b - 1.45) / .5)), x = pw[i] * .3 * (1 - m) + pnx[i] * .21 * m, a = pa0[i] * (1 - m) + (NOZA + pny[i] * .21) * m; put(i, x, a, b); } }
      const k = ph[i] === 0 ? 0 : ph[i] === 1 ? .35 : ph[i] === 2 ? .7 : 1;
      if (held && (ph[i] === 0 || ph[i] === 3)) { col[i * 3] = .1; col[i * 3 + 1] = .28; col[i * 3 + 2] = .62; }
      else { col[i * 3] = .3 - .22 * k; col[i * 3 + 1] = .6 - .3 * k; col[i * 3 + 2] = 1 - .12 * k; } }
    flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true; need = Math.max(need, 1); }
  function moveBubbles(dt, om, cav) { const q = D.Q / QB;
    for (let i = 0; i < NB; i++) {
      if (!bon[i]) { if (cav > 0 && Math.random() < dt * 9 * cav) { bon[i] = 1; br[i] = .3 + Math.random() * .14; brc[i] = .55 + Math.random() * .3 * cav; bth[i] = Math.random() * TAU; bw[i] = Math.random(); } else { bpos[i * 3 + 1] = 999; continue; } }
      br[i] += (.35 * q + .15) * dt; bth[i] += om * .9 * dt; if (br[i] >= brc[i]) { bon[i] = 0; bpos[i * 3 + 1] = 999; continue; }
      const r = br[i], x = xf(r) + .03 + .08 * bw[i]; bpos[i * 3] = x; bpos[i * 3 + 1] = r * Math.sin(bth[i]); bpos[i * 3 + 2] = -r * Math.cos(bth[i]); }
    bubGeo.attributes.position.needsUpdate = true; }
  function resize() { if (!renderer) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 560 ? 50 : 38; camera.updateProjectionMatrix(); need = 3; }
  let ro = null, io = null;
  if (renderer) { renderer.setAnimationLoop(frame); ro = new ResizeObserver(resize); ro.observe(stage); resize();
    io = new IntersectionObserver(es => { visible = es[0].isIntersecting; need = 3; }); io.observe(stage);
    controls.addEventListener('start', () => { camGo = false; }); controls.addEventListener('change', () => { need = Math.max(need, 2); });
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
    on(renderer.domElement, 'pointerdown', e => { down = [e.clientX, e.clientY]; });
    on(renderer.domElement, 'pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = renderer.domElement.getBoundingClientRect();
      ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.userData.part && !h.object.userData.cap && h.object.visible && !((S.view === 'cut' && h.point.z > .001 || S.view === 'sec' && h.point.x < -.016) && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt)));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base) && h.object.userData.base !== M.bolt) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  on($('#pSp'), 'input', e => { S.spT = e.target.value / 100; ui(true); need = 3; });
  on($('#pV'), 'input', e => { S.vT = e.target.value / 100; ui(true); need = 3; });
  on($('#pN'), 'input', e => { S.npsh = e.target.value / 10; ui(true); need = 3; });
  on($('#gvEx'), 'input', e => { S.exT = e.target.value / 100; aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; need = 3; });
  on($('#gvZoom'), 'input', e => setZoom(+e.target.value)); on($('#gvZoom'), 'pointerdown', () => { zDrag = true; }); on(window, 'pointerup', () => { zDrag = false; }); on(window, 'pointercancel', () => { zDrag = false; });
  on(P, 'click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b || !P.contains(b)) return;
    if (b.dataset.sw && opts.onSwitch) { opts.onSwitch(b.dataset.sw); return; }
    if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'pRun') { S.run = !S.run; if (S.run) S.flow = true; ui(true); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; need = 3; });
  wheel.rotation.z = S.v * 7; setStep(0); camera.position.copy(GOAL.pos); if (controls) { controls.target.copy(GOAL.tgt); controls.update(); } applyView(); ui(true);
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
export function show(key) { if (key !== 'cp3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-cp3d'); if (P) mounted = mountPump(P); (window.__hiwHide = window.__hiwHide || {}).cp3d = hide; }
export function hide() { if (mounted) { try { mounted.destroy(); } catch (e) {} mounted = null; } }
