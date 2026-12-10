/* Air cooled heat exchanger (forced draft fin fan) in 3D: how it works.
   A hot process liquid flows along finned tubes in two passes; fans under the bundle push air up through the fins.
   Process fluid and air are coloured by temperature. Change the process flow and temperature, the air temperature,
   the fan speed, trip a fan or foul the fins, and watch the duty and outlet temperature.
   Generic API 661 style air cooler, simplified and not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {css, switcher, lathe, alongX, orient, span} from './valves3d.js?v=20261210d';

/* ============================================================ geometry helpers */
const TAU = Math.PI * 2;
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
function closed(g) { const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
const xLathe = (pts, n = 72) => closed(alongX(lathe(shut(pts), n)));
const yLathe = (pts, n = 48) => closed(lathe(shut(pts), n));
const box = (x0, x1, y0, y1, z0, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/* a flat shape in the (a = -z, b = y) plane made solid along x */
const xSolid = (sh, x0, x1, seg = 16) => new THREE.ExtrudeGeometry(sh, {depth: x1 - x0, bevelEnabled: false, curveSegments: seg}).rotateY(Math.PI / 2).translate(x0, 0, 0);
/* a flat shape in the (x, -z) plane made solid along y */
const ySolid = (sh, y0, y1, seg = 32) => new THREE.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false, curveSegments: seg}).rotateX(-Math.PI / 2).translate(0, y0, 0);
const rect = (a0, a1, b0, b1) => { const s = new THREE.Shape(); s.moveTo(a0, b0); s.lineTo(a1, b0); s.lineTo(a1, b1); s.lineTo(a0, b1); s.closePath(); return s; };
function merge(geos) { const P = [], N = []; for (let g of geos) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return m; }

/* ============================================================ layout */
const YG = -5.0, XL = 3.0, RT = .045, RTI = .036, RF = .095, ZB = 1.03, YB = .45, FX = [-1.5, 1.5], RR = .92;
const ROWS = [.3, .1, -.1, -.3];   /* rows 0, 1 are pass 1 (top), rows 2, 3 pass 2 (bottom) */
const TUBES = []; ROWS.forEach((y, r) => { for (let i = 0; i < 8; i++) TUBES.push([y, -.77 + .22 * i + (r % 2 ? .11 : 0), r < 2 ? 1 : 2]); });
for (const t of TUBES) if (t[1] > .9) t[1] -= 1.76;   /* keep the staggered rows inside the frame */
const P1 = TUBES.filter(t => t[2] === 1), P2 = TUBES.filter(t => t[2] === 2);

/* ============================================================ thermal model: real unit
   1 bay, 2 fans, 4 rows × 30 tubes 25.4 mm OD × 9 m, 2 passes (about 86 m² bare, fins about 20 times that).
   Process: hydrocarbon liquid, 750 kg/m³, cp 2.4 kJ/kg K. Design air flow 95 kg/s with both fans at full speed. */
const ABARE = 86, LEN = 9, NC = 40, AIR = 95, RHO = 750, CP = 2400;
function thermal(o) {
  const {on, tin, q, tamb, spd, trip, foul} = o;
  const Cp = RHO * q / 3600 * CP;
  if (!on || q < .5) return {on: false, Q: 0, tout: tin, aout: tamb, air: 0, U: 0, p1: null, p2: null, am: null, ao: null, Cp};
  const half = [0, 1].map(h => AIR / 2 * (spd / 100) * (trip && h === 1 ? 0 : 1) * (1 - .25 * foul) + AIR / 2 * .07);
  const ht = 1500 * Math.pow(q / 40, .8), Ucell = half.map(m => 1 / (1 / (700 * Math.pow(m / (AIR / 2), .6) * (1 - .45 * foul)) + 1 / ht + .0002));
  const Ca = half.map(m => m * 1006 / (NC / 2)), UA = Ucell.map(U => U * ABARE / 2 / NC);
  const p1 = new Float64Array(NC + 1), p2 = new Float64Array(NC + 1), am = new Float64Array(NC).fill(tamb), ao = new Float64Array(NC).fill(tamb);
  let t1o = tin, tout = tin;
  for (let it = 0; it < 40; it++) {
    let T = tin; for (let i = 0; i < NC; i++) { const h = i < NC / 2 ? 0 : 1, ain = am[i]; p1[i] = T; let a = T - (T - ain) * Math.exp(-UA[h] / Ca[h]); let dq = Math.min(Ca[h] * (a - ain), Cp * (T - ain)); a = ain + dq / Ca[h]; ao[i] = a; T -= dq / Cp; } p1[NC] = T; t1o = T;
    T = t1o; for (let i = NC - 1; i >= 0; i--) { const h = i < NC / 2 ? 0 : 1; p2[i + 1] = T; let a = T - (T - tamb) * Math.exp(-UA[h] / Ca[h]); const dq = Math.min(Ca[h] * (a - tamb), Cp * (T - tamb)); am[i] = tamb + dq / Ca[h]; T -= dq / Cp; } p2[0] = T; tout = T; }
  let s = 0, w = 0; for (let i = 0; i < NC; i++) { const c = Ca[i < NC / 2 ? 0 : 1]; s += c * ao[i]; w += c; }
  return {on: true, Q: Cp * (tin - tout) / 1000, tout, t1o, aout: s / w, air: half[0] + half[1], half, U: (Ucell[0] + Ucell[1]) / 2, p1, p2, am, ao, Cp}; }
const cellOf = x => Math.max(0, Math.min(NC - 1, Math.floor((x + XL) / (2 * XL) * NC)));
const along = (arr, x) => { const f = Math.max(0, Math.min(1, (x + XL) / (2 * XL))) * NC, i = Math.min(NC - 1, Math.floor(f)), t = f - i; return arr[i] * (1 - t) + arr[i + 1] * t; };

const DEF = {
  name: 'Air cooled heat exchanger', title: 'Air cooled heat exchanger in 3D',
  lead: 'See how a forced draft air cooler (fin fan) works: fans under the bundle push air up through finned tubes, and the hot process fluid inside cools in two passes. Change the flows, the air temperature and the fan speed, trip a fan, cut it open and pull it apart.',
  cam: {home: [[-10.2, 5.2, 12.4], [0, -1.6, 0]], ex: [[-11, 5.8, 15.5], [0, -1.0, 0]]},
  order: ['tubes', 'fins', 'headers', 'plugs', 'frame', 'plenum', 'fans', 'drive', 'structure'],
  parts: {
    tubes: {name: 'Tubes', fn: 'The process fluid flows inside the tubes. Here it goes along the top two rows (pass 1), turns round in the return header and comes back along the bottom two rows (pass 2).', mat: 'Carbon steel (SA-214 / SA-179), stainless or duplex for corrosive service', note: 'Usually 25.4 mm OD, 3 to 12 m long, 3 to 8 rows'},
    fins: {name: 'Fins', fn: 'Air is a poor heat transfer fluid, so thin aluminium fins wrapped on the tubes add 15 to 25 times the area on the air side. Keep them clean: dust, insects and fluff block the air.', mat: 'Aluminium: L-footed, embedded (G) or extruded fins', note: 'About 400 fins per metre, 57 mm fin diameter'},
    headers: {name: 'Plug headers and nozzles', fn: 'Box headers at each end. The inlet header has a pass partition plate: hot fluid enters the top half and leaves the bottom half. The return header turns the flow round.', mat: 'Carbon steel plate, welded box', note: 'Plug headers suit high pressure; cover plate headers suit low pressure and easy cleaning'},
    plugs: {name: 'Plugs', fn: 'One threaded plug opposite each tube. Taking a plug out gives access to roll the tube into the tubesheet, plug a leaking tube or clean it with a lance.', mat: 'Carbon steel or brass, shoulder plugs with gaskets'},
    frame: {name: 'Side frames and tube supports', fn: 'Channels along each side of the bundle and cross supports under the tubes hold the bundle together and let it grow with temperature.', mat: 'Galvanised carbon steel'},
    plenum: {name: 'Plenum and fan rings', fn: 'The box between the fans and the bundle spreads the air evenly over the whole bundle. The fan rings with bell-mouth inlets keep the blade tip gap small.', mat: 'Galvanised steel sheet', note: 'Blade tip gap typically under 0.5% of the fan diameter'},
    fans: {name: 'Fans', fn: 'Axial fans push air up through the bundle (forced draft). Two fans per bay so the cooler keeps working at part load if one fan fails.', mat: 'Aluminium or FRP blades, adjustable or auto-variable pitch', note: 'Typically 3 to 4.3 m diameter, tip speed under 60 m/s for noise'},
    drive: {name: 'Motors and drive', fn: 'Each fan has its own motor, here driving the fan shaft directly. Larger fans use a belt or gearbox to slow the fan down. Speed control by variable speed drive saves power.', mat: 'TEFC electric motor, 15 to 45 kW', note: 'Fan power rises with speed cubed'},
    structure: {name: 'Structure', fn: 'Columns and beams hold the cooler above the pipe rack or grade, with room underneath for the air to come in.', mat: 'Galvanised carbon steel'}},
  anchors: {tubes: ['tubes', [-1.2, .32, 1.0]], fins: ['tubes', [.6, .4, .9]], headers: ['hdrIn', [-3.2, .45, -.6]], plugs: ['plugRet', [3.43, .2, .6]], frame: ['frameB', [1.6, .45, 1.05]], plenum: ['plenum', [-.6, -1.0, 1.08]], fans: ['fans', [1.5, -1.68, .5]], drive: ['drive', [-1.5, -2.6, .22]], structure: ['structure', [2.9, -4.2, 1.1]]},
  tour: [
    {t: 'Meet the air cooler', p: 'An air cooled heat exchanger, or fin fan, cools a hot process fluid with outside air instead of cooling water. You find banks of them on top of pipe racks in refineries and gas plants.', s: {view: 'solid', on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, ex: 0, flow: true, sel: null}},
    {t: 'Forced draft', p: 'See-through view: two fans under the bundle push air up through the plenum and the finned tubes, and it leaves warmer from the top. Colour shows temperature, from blue (air in) to red (hot fluid in).', s: {view: 'xray', on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, ex: 0, flow: true, sel: 'fans'}},
    {t: 'Two passes', p: 'The hot fluid enters the top half of the inlet header, flows along the top two rows, turns in the return header and comes back along the bottom rows to the outlet. The pass partition plate keeps the two halves apart.', s: {view: 'cut', on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, ex: 0, flow: true, sel: 'headers', cam: [[-6.6, 2.2, 5.4], [-2.6, -.1, 0]]}},
    {t: 'Why fins', p: 'Air carries little heat and transfers it slowly, so the tubes wear fins: 15 to 25 times more area on the air side. The fluid cools as it goes: the air above the hot end leaves warmest.', s: {view: 'xray', on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, ex: 0, flow: true, sel: 'fins'}},
    {t: 'A hot day', p: 'An air cooler can never cool below the air temperature. On a hot afternoon the outlet temperature rises, which is why coolers are sized for the hottest design day, often with a water cooler after them.', s: {view: 'xray', on: true, tin: 120, q: 40, tamb: 46, spd: 100, trip: false, foul: 0, ex: 0, flow: true, sel: null}},
    {t: 'A fan trips', p: 'One fan stops: its half of the bundle gets only a little natural draft and the outlet temperature climbs. Two fans per bay means the cooler limps on instead of failing.', s: {view: 'xray', on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: true, foul: 0, ex: 0, flow: true, sel: 'fans'}},
    {t: 'Pulled apart', p: 'Tube bundle with headers and plugs, side frames, plenum, fans, motors and structure. The bundle lifts off the plenum as one piece for maintenance.', s: {view: 'solid', on: false, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, ex: 1, flow: false, sel: null}}],
  how: ['<b>Heat duty.</b> The heat the process fluid loses (flow × specific heat × temperature drop) is the heat the air picks up (air flow × 1.0 kJ/kg K × temperature rise).',
    '<b>Forced or induced draft.</b> Forced draft (fans below) is easy to maintain and the fans handle cool air. Induced draft (fans above) spreads the air better and shields the bundle from sun and rain, but the fans sit in the hot air.',
    '<b>Approach.</b> The outlet can only get close to the air temperature. Coolers are usually designed for an outlet 10 to 20 °C above the hottest design air temperature; to go lower, a water trim cooler follows.',
    '<b>Control.</b> Fan speed (variable speed drive), auto-variable pitch blades, louvres over the bundle or switching fans on and off. In cold weather the same controls stop waxy or viscous fluids gelling and water freezing.',
    '<b>Why air.</b> No cooling water to treat, pump or lose, and no scaling inside on the air side. The price is a big footprint, fan power and noise, and a higher outlet temperature than water could give.',
    '<b>Standard.</b> API 661 (ISO 13706) covers the design, materials, fans and inspection of air cooled heat exchangers.'],
  foot: 'Generic forced draft air cooler: 1 bay, 2 fans, 4 rows and 2 passes of 25.4 mm finned tubes 9 m long, about 86 m² bare tube area (drawn with fewer tubes). Process: hydrocarbon liquid (cp 2.4 kJ/kg K). Design air flow 95 kg/s.'};

/* ============================================================ engine */
export function mountAC(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  const sl = (id, label, min, max, step, val) => `<div class="pp-sl"><label for="${id}">${label}</label><b id="${id}V"></b></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`;
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('acx', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · colour shows temperature</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="hx-key" aria-hidden="true"><span id="hxK0"></span><i></i><span id="hxK1"></span></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the cooler</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      ${sl('pTi', 'Hot fluid in', 60, 180, 5, 120)}${sl('pQ', 'Process flow', 10, 80, 1, 40)}${sl('pTa', 'Air temperature', 0, 50, 1, 35)}${sl('pSp', 'Fan speed', 0, 100, 5, 100)}${sl('pF', 'Fin fouling', 0, 100, 5, 0)}
      <div class="gv-chk" style="margin-top:10px"><label><input type="checkbox" id="pTrip"> Trip fan 2</label></div>
      <div class="gv-read pp-read"><div><span>Duty</span><b id="rQ"></b></div><div><span>Fluid out</span><b id="rTo"></b></div><div><span>Air out</span><b id="rAo"></b></div><div><span>Approach</span><b id="rAp"></b></div><div><span>Air flow</span><b id="rAir"></b></div><div><span>Fan power</span><b id="rKw"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 190" role="img" aria-label="Temperature along the tubes"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How an air cooled heat exchanger works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a thermal design.</p>`;
  if (!document.getElementById('ac-css')) { const st = document.createElement('style'); st.id = 'ac-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .p1{fill:none;stroke:#DC2626;stroke-width:2.4}.v3d .pp-curve .p2{fill:none;stroke:#EA580C;stroke-width:2.4;stroke-dasharray:6 3}.v3d .pp-curve .air{fill:none;stroke:#2563EB;stroke-width:2.2}.v3d .pp-curve .lb{fill:var(--ink-2)}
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
    controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 2, maxDistance: 40, autoRotateSpeed: .8}); controls.target.set(...def.cam.home[1]); controls.update();
    const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55)); }

  /* ---------------- materials */
  const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42});
  const M = {head: mk(0x52657A), tube: mk(0x8C97A5, {m: .7, r: .35}), fin: mk(0xD5DBE2, {m: .75, r: .3}), frame: mk(0x7D8894, {m: .5, r: .5}), plen: mk(0xA3ADB8, {m: .5, r: .45}), fan: mk(0x9AA7B6, {m: .7, r: .3}), motor: mk(0x2F5D8A, {m: .35, r: .5}), steel: mk(0x3A4350, {m: .4, r: .6}), bolt: mk(0x2E3440, {m: .6, r: .5})};
  const CUTM = new Set([M.head, M.frame, M.plen, M.bolt]), XRM = new Set([M.head, M.frame, M.plen, M.fin]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = name => { const g = new THREE.Group(); g.name = name; parts[name] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const NEAR = [];   /* meshes hidden in the cut-away instead of being sliced */

  /* ---------------- tube bundle: tubes (near and far halves) and instanced fins */
  { const g = grp('tubes'), one = xLathe([[RTI, -XL - .05], [RT, -XL - .05], [RT, XL + .05], [RTI, XL + .05]], 16), pa = one.attributes.position.array, ia = one.index.array;
    const fin = new THREE.CylinderGeometry(RF, RF, .008, 18).rotateZ(Math.PI / 2), FXS = span(-XL + .06, XL - .06, 56), mtx = new THREE.Matrix4();
    for (const near of [false, true]) { const pos = [], idx = [], list = TUBES.filter(t => (t[1] > .01) === near);
      for (const [y, z] of list) { const o = pos.length / 3; for (let i = 0; i < pa.length; i += 3) pos.push(pa[i], pa[i + 1] + y, pa[i + 2] + z); for (const i of ia) idx.push(i + o); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = add(g, geo, M.tube, 'tubes', false);
      const im = new THREE.InstancedMesh(fin, M.fin, list.length * FXS.length); let n = 0; for (const [y, z] of list) for (const x of FXS) { mtx.makeTranslation(x, y, z); im.setMatrixAt(n++, mtx); }
      im.userData.part = 'fins'; im.userData.base = M.fin; meshes.push(im); g.add(im); if (near) NEAR.push(m, im); }
    for (const x of [-1.5, 0, 1.5]) add(g, box(x - .05, x + .05, -.44, -.4, -ZB, ZB), M.frame, 'frame', true); }
  /* ---------------- headers: tubesheet, plug sheet, top, bottom, sides; partition plate and nozzles on the inlet header */
  const holes = (sh, r) => { for (const [y, z] of TUBES) sh.holes.push(new THREE.Path().absarc(-z, y, r, 0, TAU, true)); return sh; };
  const nozzle = up => yLathe(up > 0 ? [[.1, .42], [.14, .42], [.14, .75], [.22, .78], [.22, .85], [.1, .85]] : [[.1, -.85], [.22, -.85], [.22, -.78], [.14, -.75], [.14, -.42], [.1, -.42]], 40);
  for (const [name, plugName, sg] of [['hdrIn', 'plugIn', -1], ['hdrRet', 'plugRet', 1]]) { const g = grp(name), gp = grp(plugName), X = v => sg * (XL + v), xs = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
    add(g, xSolid(holes(rect(-ZB, ZB, -.4, .4), RT), ...xs(0, .05)), M.head, 'headers', true);
    add(g, xSolid(holes(rect(-ZB, ZB, -.4, .4), .03), ...xs(.35, .4)), M.head, 'headers', true);
    for (const yy of [[.4, YB], [-YB, -.4]]) { const top = yy[0] > 0, sh = rect(...xs(0, .4), -ZB, ZB);
      if (sg < 0) sh.holes.push(new THREE.Path().absarc(X(.2), 0, .1, 0, TAU, true)); add(g, ySolid(sh, ...yy), M.head, 'headers', true); }
    for (const zz of [[ZB, ZB + .05], [-ZB - .05, -ZB]]) add(g, box(...xs(0, .4), -YB, YB, ...zz), M.head, 'headers', true);
    if (sg < 0) { add(g, box(...xs(.05, .35), -.02, .02, -ZB, ZB), M.head, 'headers', true); add(g, nozzle(1).translate(X(.2), 0, 0), M.head, 'headers', true); add(g, nozzle(-1).translate(X(.2), 0, 0), M.head, 'headers', true); }
    const hex = new THREE.CylinderGeometry(.05, .05, .045, 6).rotateZ(Math.PI / 2); add(gp, merge(TUBES.map(([y, z]) => hex.clone().translate(X(.42), y, z))), M.bolt, 'plugs', false); }
  /* ---------------- side frames */
  for (const [name, s] of [['frameA', -1], ['frameB', 1]]) { const g = grp(name), z0 = s > 0 ? ZB : -ZB - .05, z1 = s > 0 ? ZB + .05 : -ZB;
    add(g, box(-XL, XL, -YB, YB, z0, z1), M.frame, 'frame', true);
    for (const yy of [[YB - .05, YB], [-YB, -YB + .05]]) add(g, box(-XL, XL, ...yy, s > 0 ? ZB - .08 : -ZB, s > 0 ? ZB : -ZB + .08), M.frame, 'frame', true); }
  /* ---------------- plenum: side and end walls, fan deck with two holes, fan rings with bell mouths */
  { const g = grp('plenum');
    for (const s of [-1, 1]) { add(g, box(-XL, XL, -1.5, -YB, ...(s > 0 ? [ZB, ZB + .05] : [-ZB - .05, -ZB])), M.plen, 'plenum', true); add(g, box(...(s > 0 ? [XL - .05, XL] : [-XL, -XL + .05]), -1.5, -YB, -ZB, ZB), M.plen, 'plenum', true); }
    const deck = rect(-XL, XL, -ZB - .05, ZB + .05); for (const x of FX) deck.holes.push(new THREE.Path().absarc(x, 0, RR, 0, TAU, true)); add(g, ySolid(deck, -1.55, -1.5, 48), M.plen, 'plenum', true);
    for (const x of FX) add(g, yLathe([[RR, -1.5], [RR + .05, -1.5], [RR + .05, -1.84], [1.13, -2.0], [1.1, -2.03], [RR, -1.88]], 72).translate(x, 0, 0), M.plen, 'plenum', true); }
  /* ---------------- fans: hub and four pitched blades each, turning about y */
  const FAN = [];
  { const g = grp('fans');
    for (const x of FX) { const f = new THREE.Group(); f.position.set(x, -1.7, 0); g.add(f); FAN.push({g: f, w: 0});
      add(f, yLathe([[0, -.07], [.15, -.07], [.15, .05], [.1, .09], [0, .09]], 32), M.fan, 'fans', false);
      for (let b = 0; b < 4; b++) { const bl = new THREE.Group(); bl.rotation.y = b * Math.PI / 2; f.add(bl); const m = add(bl, new THREE.BoxGeometry(.74, .022, .17), M.fan, 'fans', false, [.52, 0, 0]); m.rotation.x = .38; } } }
  /* ---------------- drive: shafts and motors under each fan */
  { const g = grp('drive'); for (const x of FX) { add(g, new THREE.CylinderGeometry(.035, .035, .6, 16).translate(x, -2.06, 0), M.steel, 'drive', false); add(g, yLathe([[0, -2.88], [.2, -2.88], [.22, -2.84], [.22, -2.4], [.12, -2.33], [0, -2.33]], 40).translate(x, 0, 0), M.motor, 'drive', false); } }
  /* ---------------- structure: columns, deck beams, motor beams */
  { const g = grp('structure'), C = .07;
    for (const x of [-XL + .1, XL - .1]) for (const z of [-1.12, 1.12]) add(g, box(x - C, x + C, YG, -1.55, z - C, z + C), M.steel, 'structure', false);
    for (const z of [-1.12, 1.12]) { add(g, box(-XL, XL, -1.7, -1.55, z - C, z + C), M.steel, 'structure', false); add(g, box(-XL + .17, XL - .17, -2.33, -2.2, z - .05, z + .05), M.steel, 'structure', false); }
    for (const x of FX) add(g, box(x - .06, x + .06, -2.33, -2.25, -1.07, 1.07), M.steel, 'structure', false);
    for (const z of [-1.12, 1.12]) add(g, box(-XL + .17, XL - .17, -3.72, -3.6, z - .05, z + .05), M.steel, 'structure', false);
    for (const x of [-XL + .1, XL - .1]) add(g, box(x - .05, x + .05, -3.72, -3.6, -1.05, 1.05), M.steel, 'structure', false);
    for (const x of [-XL + .1, XL - .1]) for (const z of [-1.12, 1.12]) add(g, box(x - .2, x + .2, YG - .04, YG, z - .2, z + .2), M.steel, 'structure', false); }
  const EX = {tubes: [0, 2.2, 0], hdrIn: [-1.1, 2.2, 0], hdrRet: [1.1, 2.2, 0], plugIn: [-1.8, 2.2, 0], plugRet: [1.8, 2.2, 0], frameA: [0, 2.2, -1.6], frameB: [0, 2.2, 1.6], plenum: [0, 0, 0], fans: [0, -.95, 0], drive: [0, -1.7, 0], structure: [0, 0, 0]};
  for (const [k, v] of Object.entries(EX)) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].ex.set(...v); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipes and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  const xIn = -(XL + .2);
  stubs.add(new THREE.Mesh(lathe([[.1, .86], [.14, .86], [.14, 1.9], [.1, 1.9], [.1, .86]], 32).translate(xIn, 0, 0), pipeM), new THREE.Mesh(lathe([[.1, -1.9], [.14, -1.9], [.14, -.86], [.1, -.86], [.1, -1.9]], 32).translate(xIn, 0, 0), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const NA = 1100, NPR = 560, NP = NA + NPR, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const pt = new Float32Array(NP), ph = new Int8Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), pa = new Float32Array(NP), pb = new Float32Array(NP), psp = new Float32Array(NP), pf = new Int8Array(NP), k1 = new Int16Array(NP), k2 = new Int16Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .12, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  const seedAir = i => { pf[i] = Math.random() < .5 ? 0 : 1; const a = Math.random() * TAU, r = Math.sqrt(Math.random()); pu[i] = r * Math.cos(a); pv[i] = r * Math.sin(a);
    pa[i] = pf[i] ? .05 + Math.random() * (XL - .15) : -.05 - Math.random() * (XL - .15);
    pb[i] = (Math.random() * 2 - 1) * (ZB - .08); psp[i] = .8 + Math.random() * .4; };
  const seedPro = i => { k1[i] = Math.floor(Math.random() * P1.length); k2[i] = Math.floor(Math.random() * P2.length); pu[i] = Math.random() * 2 - 1; pv[i] = Math.random() * 2 - 1; psp[i] = .85 + Math.random() * .3; };
  for (let i = 0; i < NA; i++) { seedAir(i); pt[i] = YG + .3 + Math.random() * (2.1 - YG); }
  for (let i = NA; i < NP; i++) { seedPro(i); ph[i] = [1, 2, 2, 2, 3, 4, 4, 4, 5][Math.floor(Math.random() * 9)]; pt[i] = Math.random(); }
  const tcol = new THREE.Color(), setT = (i, T) => { const u = Math.max(0, Math.min(1, (T - S.tamb) / Math.max(1, S.tin - S.tamb))); tcol.setHSL((1 - u) * .66, .9, .5); col[i * 3] = tcol.r; col[i * 3 + 1] = tcol.g; col[i * 3 + 2] = tcol.b; };

  /* ---------------- state */
  const S = {on: true, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0, k: 0, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0};
  const run = (o = {}) => thermal({on: S.k > .05, tin: S.tin, q: S.q * S.k, tamb: S.tamb, spd: S.spd, trip: S.trip, foul: S.foul, ...o});
  let D = thermal({on: false, tin: 120, q: 40, tamb: 35, spd: 100, trip: false, foul: 0}), need = 3, camGo = false, visible = true, last = performance.now();
  const f0 = v => Math.round(v), f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  const fanKW = () => 2 * 22 * Math.pow(S.spd / 100, 3) * (S.trip ? .5 : 1);
  /* temperature along the tubes */
  const GX = x => 34 + x / LEN * 252;
  function drawChart() { const svg = $('#pCurve'), top = Math.max(60, Math.ceil((S.tin + 10) / 20) * 20), bot = Math.min(0, Math.floor((S.tamb - 5) / 20) * 20), GY = T => 150 - (T - bot) / (top - bot) * 134; let h = '';
    for (const x of [0, 3, 6, 9]) h += `<line class="gd" x1="${GX(x)}" y1="16" x2="${GX(x)}" y2="150"/><text x="${GX(x)}" y="162" text-anchor="middle">${x} m</text>`;
    for (let T = bot + 20; T < top; T += 20) h += `<line class="gd" x1="34" y1="${GY(T)}" x2="286" y2="${GY(T)}"/><text x="30" y="${GY(T) + 3}" text-anchor="end">${T}</text>`;
    h += `<line class="ax" x1="34" y1="150" x2="286" y2="150"/><line class="ax" x1="34" y1="12" x2="34" y2="150"/><text x="286" y="184" text-anchor="end">Along the tubes (inlet header left)</text><text x="38" y="12">Temperature, °C</text>`;
    if (D.on) { const l1 = [], l2 = [], la = []; for (let i = 0; i <= NC; i++) { const x = GX(i / NC * LEN); l1.push(`${x.toFixed(1)},${GY(D.p1[i]).toFixed(1)}`); l2.push(`${x.toFixed(1)},${GY(D.p2[i]).toFixed(1)}`); }
      for (let i = 0; i < NC; i++) la.push(`${GX((i + .5) / NC * LEN).toFixed(1)},${GY(D.ao[i]).toFixed(1)}`);
      h += `<polyline class="air" points="${la.join(' ')}"/><polyline class="p2" points="${l2.join(' ')}"/><polyline class="p1" points="${l1.join(' ')}"/>`;
      const ar = (xm, T, dir, c) => { const x = GX(xm), y = GY(T) - 7; return `<path d="M${x - 5 * dir} ${y - 3}L${x + 5 * dir} ${y}L${x - 5 * dir} ${y + 3}" fill="none" stroke="${c}" stroke-width="1.6"/>`; };
      h += ar(4.5, along(D.p1, 0), 1, '#DC2626') + ar(4.5, along(D.p2, 0), -1, '#EA580C');
      h += `<text x="${GX(0) + 3}" y="${GY(D.p1[0]) - 4}" style="fill:#DC2626">${f0(D.p1[0])}</text><text x="${GX(0) + 3}" y="${GY(D.p2[0]) + 11}" style="fill:#EA580C">${f0(D.p2[0])} out</text>`;
      h += `<text x="${GX(LEN) - 3}" y="${GY(D.ao[NC - 1]) - 4}" text-anchor="end" style="fill:#2563EB">air out</text><text x="${GX(LEN) - 3}" y="${GY(S.tamb) + 11}" text-anchor="end" style="fill:#2563EB">air in ${S.tamb}</text>`;
      h += `<line x1="34" y1="${GY(S.tamb)}" x2="286" y2="${GY(S.tamb)}" stroke="#2563EB" stroke-width="1" stroke-dasharray="2 3"/>`;
      h += `<g transform="translate(150 28)"><line x1="0" y1="0" x2="14" y2="0" class="p1"/><text x="18" y="3">Pass 1</text><line x1="62" y1="0" x2="76" y2="0" class="p2"/><text x="80" y="3">Pass 2</text></g>`; }
    else h += `<text class="lb" x="160" y="80" text-anchor="middle">Stopped: no flow</text>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now;
    D = run();
    $('#pRun').lastChild.textContent = S.on ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.on ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    for (const [id, v, t] of [['pTi', S.tin, `${S.tin} °C`], ['pQ', S.q, `${S.q} m³/h`], ['pTa', S.tamb, `${S.tamb} °C`], ['pSp', S.spd, S.spd ? `${S.spd}%` : 'Off'], ['pF', Math.round(S.foul * 100), S.foul > 0 ? `${Math.round(S.foul * 100)}%` : 'Clean']]) { $('#' + id).value = v; $('#' + id + 'V').textContent = t; }
    $('#pTrip').checked = S.trip;
    $('#rQ').textContent = `${f0(D.Q)} kW`; $('#rTo').textContent = D.on ? `${f0(D.tout)} °C` : '–'; $('#rAo').textContent = D.on ? `${f0(D.aout)} °C` : '–';
    $('#rAp').textContent = D.on ? `${f0(D.tout - S.tamb)} °C` : '–'; $('#rAir').textContent = D.on ? `${f0(D.air)} kg/s` : '–'; $('#rKw').textContent = S.on ? `${f1(fanKW())} kW` : '–';
    $('#rAp').style.color = D.on && D.tout - S.tamb < 8 ? '#B91C1C' : ''; $('#rTo').style.color = D.on && D.tout < 20 ? '#B91C1C' : '';
    const ok = D.on && S.k > .98, w = $('#gvWarn'); let n = null;
    if (!S.on) n = ['tip', '<b>Stopped.</b> Press Start. Fans are usually started once the process flow is established, and speed is trimmed to hold the outlet temperature.'];
    else if (!ok) n = ['tip', 'Starting the flow and the fans…'];
    else if (S.spd === 0) n = ['warn', `<b>Fans off.</b> Only natural draft moves air through the bundle, about ${f0(D.air)} kg/s. The duty falls to ${f0(D.Q)} kW and the fluid leaves at ${f0(D.tout)} °C.`];
    else if (S.trip) { const b = run({trip: false}); n = ['warn', `<b>Fan 2 tripped.</b> Its half of the bundle gets only natural draft: the duty drops from ${f0(b.Q)} to ${f0(D.Q)} kW and the outlet rises from ${f0(b.tout)} to ${f0(D.tout)} °C. Restart the fan, and check the vibration switch and motor.`]; }
    else if (S.foul >= .3) { const c = run({foul: 0}); n = ['warn', `<b>Dirty fins.</b> Dust and debris block the air and insulate the fins: the duty drops from ${f0(c.Q)} to ${f0(D.Q)} kW and the outlet rises from ${f0(c.tout)} to ${f0(D.tout)} °C. Wash the fins with low-pressure water.`]; }
    else if (D.tout < 20) n = ['warn', `<b>Over-cooling.</b> The fluid leaves at ${f0(D.tout)} °C. In cold weather waxy or viscous fluids can gel in the tubes and water can freeze. Slow the fans, close the louvres or recirculate warm air.`];
    else if (D.tout - S.tamb < 8) n = ['warn', `<b>Close approach.</b> The fluid leaves at ${f0(D.tout)} °C, only ${f0(D.tout - S.tamb)} °C above the ${S.tamb} °C air. An air cooler cannot cool below the air temperature: for a lower outlet, follow it with a water trim cooler.`];
    else if (S.tamb >= 42) n = ['warn', `<b>Hot day.</b> With ${S.tamb} °C air the fluid leaves at ${f0(D.tout)} °C. Air coolers are sized for the hottest design air temperature, so on cooler days they have spare capacity.`];
    else n = ['tip', `<b>Cooling.</b> ${f0(D.Q)} kW from the fluid to the air: the fluid drops ${f0(S.tin - D.tout)} °C (${S.tin} → ${f0(D.tout)} °C) while ${f0(D.air)} kg/s of air rises ${f0(D.aout - S.tamb)} °C. Fan power ${f1(fanKW())} kW.`];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (!D.on) { st.textContent = S.on ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; } else { st.textContent = `${f0(D.Q)} kW · ${S.tin} → ${f0(D.tout)} °C`; st.className = 'gv-state ' + (ok && (S.trip || S.spd === 0) ? 'cav' : 'o'); }
    $('#hxK0').textContent = `${S.tamb} °C`; $('#hxK1').textContent = `${S.tin} °C`;
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawChart(); }
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.fan, M.tube])) { const see = x && XRM.has(m); m.clippingPlanes = c && (CUTM.has(m) || m === M.fin) ? [cut] : []; m.transparent = see; m.opacity = see ? (m === M.fin ? .22 : .14) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    M.fin.clippingPlanes = c ? [cut] : []; M.fin.needsUpdate = true;
    for (const m of NEAR) m.visible = !c;
    flowM.clippingPlanes = c ? [cut] : []; flowM.depthTest = S.view === 'solid'; flowM.size = S.view === 'solid' ? .12 : .1; flowM.needsUpdate = true;
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const bx = $('#gvInfo'); if (!k) { bx.innerHTML = `<h3>Tap a part</h3><p>Tap the cooler or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; bx.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    for (const k of ['view', 'on', 'tin', 'q', 'tamb', 'spd', 'trip', 'foul', 'flow']) S[k] = s[k]; S.exT = s.ex;
    aim(s.cam || (s.ex ? def.cam.ex : def.cam.home)); camGo = true;
    if ('sel' in s) info(s.sel); applyView(); ui(true); }

  /* ---------------- labels */
  const LBL = {}; for (const k of def.order) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = def.parts[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
  const v3 = new THREE.Vector3();
  function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
    for (const k of def.order) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; } const [gn, a] = def.anchors[k]; v3.set(...a); parts[gn].g.localToWorld(v3); v3.project(camera);
      if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

  /* ---------------- zoom slider: 100 = closest */
  const ZMIN = 2, ZMAX = 40, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.max(0, Math.min(100, Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)))));
  let zSync = -1, zDrag = false;
  function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
  function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }

  /* ---------------- loop */
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!renderer || !visible || document.hidden) return;
    const kG = S.on ? 1 : 0, dk = kG - S.k; let busy = false;
    if (Math.abs(dk) > .0005) { S.k += Math.sign(dk) * Math.min(Math.abs(dk), .7 * dt); busy = true; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    FAN.forEach((f, i) => { const wG = S.on ? 7 * S.spd / 100 * (S.trip && i === 1 ? 0 : 1) : 0; if (Math.abs(wG - f.w) > .001) { f.w += (wG - f.w) * Math.min(1, dt * .9); need = Math.max(need, 1); } if (f.w > .002) { f.g.rotation.y -= f.w * dt; need = Math.max(need, 1); } });
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex); for (const k in parts) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); }
    if (camGo && controls) { camera.position.lerp(GOAL.pos, Math.min(1, dt * 2.5)); controls.target.lerp(GOAL.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(GOAL.pos) < .05) camGo = false; need = 2; }
    flow.visible = stubs.visible = S.flow && S.ex < .05; if (flow.visible && D.on) moveFlow(dt);
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  function moveFlow(dt) { const vp = 1.4 * S.q * S.k / 40, va = [0, 1].map(h => (2.2 * (D.half ? D.half[h] / (AIR / 2) : 0)) * S.k);
    for (let i = 0; i < NA; i++) { const f = pf[i]; let y = pt[i] + Math.max(.12, va[f]) * psp[i] * dt; if (y > 2.4) { seedAir(i); y = YG + .3; } pt[i] = y; let x, z, T;
      const fx = FX[f];
      if (y < -1.6) { const r = .85 + Math.min(1, (-1.6 - y) / 1.7) * .55; x = fx + pu[i] * r; z = pv[i] * r; }
      else if (y < -.5) { const t = (y + 1.6) / 1.1, s = t * t * (3 - 2 * t); x = fx + pu[i] * .85 + (pa[i] - fx - pu[i] * .85) * s; z = pv[i] * .85 + (pb[i] - pv[i] * .85) * s; }
      else { x = pa[i]; z = pb[i]; }
      const c = cellOf(x);
      T = y < -.4 ? S.tamb : y < 0 ? S.tamb + (D.am[c] - S.tamb) * (y + .4) / .4 : y < .4 ? D.am[c] + (D.ao[c] - D.am[c]) * y / .4 : D.ao[c];
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; setT(i, T); }
    for (let i = NA; i < NP; i++) { const [y1, z1] = P1[k1[i]], [y2, z2] = P2[k2[i]], sp = psp[i]; let x, y, z, T;
      const L = [0, 1.7, 2 * XL + .1, .8, 2 * XL + .1, 1.6][ph[i]]; pt[i] += vp * sp * dt / L; if (pt[i] >= 1) { pt[i] = 0; ph[i]++; if (ph[i] > 5) { ph[i] = 1; seedPro(i); } }
      const t = pt[i];
      if (ph[i] === 1) { if (t < .7) { x = xIn + pu[i] * .07; y = 1.9 - (1.9 - .25) * t / .7; z = pv[i] * .07; } else { const s = (t - .7) / .3; x = xIn + (-XL - .05 - xIn) * s; y = .25 + (y1 - .25) * s; z = pv[i] * .07 * (1 - s) + z1 * s; } T = S.tin; }
      else if (ph[i] === 2) { x = -XL - .05 + (2 * XL + .1) * t; y = y1; z = z1; T = along(D.p1, x); }
      else if (ph[i] === 3) { const xr = XL + .2; if (t < .25) { x = XL + .05 + (xr - XL - .05) * t / .25; y = y1; z = z1; } else if (t < .75) { const s = (t - .25) / .5; x = xr + pu[i] * .05; y = y1 + (y2 - y1) * s; z = z1 + (z2 - z1) * s; } else { x = xr - (xr - XL - .05) * (t - .75) / .25; y = y2; z = z2; } T = D.t1o; }
      else if (ph[i] === 4) { x = XL + .05 - (2 * XL + .1) * t; y = y2; z = z2; T = along(D.p2, x); }
      else { if (t < .3) { const s = t / .3; x = -XL - .05 + (xIn + XL + .05) * s; y = y2 + (-.25 - y2) * s; z = z2 * (1 - s) + pv[i] * .07 * s; } else { x = xIn + pu[i] * .07; y = -.25 - (1.9 - .25) * (t - .3) / .7; z = pv[i] * .07; } T = D.tout; }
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
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.visible && h.object.userData.part && !h.object.userData.cap && !(S.view === 'cut' && h.point.z > .001 && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.fin)));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base)) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  for (const [id, key, f] of [['pTi', 'tin', 1], ['pQ', 'q', 1], ['pTa', 'tamb', 1], ['pSp', 'spd', 1], ['pF', 'foul', .01]]) on($('#' + id), 'input', e => { S[key] = +e.target.value * f; ui(true); need = 3; });
  on($('#gvEx'), 'input', e => { S.exT = e.target.value / 100; aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; need = 3; });
  on($('#gvZoom'), 'input', e => setZoom(+e.target.value)); on($('#gvZoom'), 'pointerdown', () => { zDrag = true; }); on(window, 'pointerup', () => { zDrag = false; }); on(window, 'pointercancel', () => { zDrag = false; });
  on(P, 'click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b || !P.contains(b)) return;
    if (b.dataset.sw && opts.onSwitch) { opts.onSwitch(b.dataset.sw); return; }
    if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
    else if (b.dataset.part) info(b.dataset.part === S.sel ? null : b.dataset.part);
    else if (b.id === 'pRun') { S.on = !S.on; if (S.on) S.flow = true; ui(true); }
    else if (b.id === 'gvZin') setZoom(+$('#gvZoom').value + 10);
    else if (b.id === 'gvZout') setZoom(+$('#gvZoom').value - 10);
    else if (b.id === 'gvReset') { aim(S.exT > .3 ? def.cam.ex : def.cam.home); camGo = true; }
    else if (b.id === 'gvNext') setStep(S.step + 1);
    else if (b.id === 'gvPrev') setStep(S.step - 1);
    need = 3; });
  on(P, 'change', e => { const t = e.target; if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; else if (t.id === 'pTrip') { S.trip = t.checked; ui(true); } need = 3; });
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
export function show(key) { if (key !== 'ac3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-ac3d'); if (P) mounted = mountAC(P); (window.__hiwHide = window.__hiwHide || {}).ac3d = hide; }
