/* Jet pump (liquid jet eductor) in 3D: how it works.
   High-pressure motive liquid goes through a nozzle and becomes a fast jet; the low pressure round the jet draws in the
   suction liquid; the two mix in the throat and the diffuser turns the speed back into pressure. No moving parts.
   Change the motive and discharge pressures and watch the suction flow, the pressure line, back-flow and cavitation.
   Generic flanged eductor, simplified and not to scale. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
import {css, switcher, lathe, alongX, orient, span} from './valves3d.js?v=20261209h';

/* ============================================================ geometry helpers */
const TAU = Math.PI * 2;
const shut = pts => { const f = pts[0], l = pts[pts.length - 1]; return f[0] === l[0] && f[1] === l[1] ? pts : [...pts, f]; };
function closed(g) { const pos = Array.from(g.attributes.position.array), idx = Array.from(g.index.array); g.dispose(); return orient(pos, idx, m => m); }
const xLathe = pts => closed(alongX(lathe(shut(pts), 72)));
const yLathe = pts => closed(lathe(shut(pts), 64));
/* triangles from a grid of points, faces turned to point along ref(p) */
function gridGeo(rows, ref) { const pos = [], idx = [], R = rows.length, C = rows[0].length;
  for (const r of rows) for (const q of r) pos.push(q[0], q[1], q[2]);
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; idx.push(a, c, b, b, c, d); }
  return orient(pos, idx, ref); }
/* a tube round the x axis (inner r0, outer r1, from x0 to x1) with a round hole of radius h underneath at x = xc,
   for the suction branch. Built as a closed solid: two skins, the rim of the hole and both end rings. */
function piercedTube(r0, r1, x0, x1, xc, h) { const out = [];
  for (const [r, s] of [[r0, -1], [r1, 1]]) { const e = Math.asin(Math.min(1, h / r));
    const phs = [...new Set([...span(0, TAU, 192), Math.PI - e, Math.PI + e].map(v => +v.toFixed(6)))].sort((a, b) => a - b);
    const dx = ph => { const y = r * Math.cos(ph), z = r * Math.sin(ph); return y < 0 && Math.abs(z) < h ? Math.sqrt(Math.max(0, h * h - z * z)) : 0; };
    for (const left of [true, false]) out.push(gridGeo(phs.map(ph => (left ? span(x0, xc - dx(ph), 24) : span(xc + dx(ph), x1, 24)).map(x => [x, r * Math.cos(ph), r * Math.sin(ph)])), m => [0, s * m[1], s * m[2]])); }
  out.push(gridGeo(span(0, TAU, 96).map(p => { const x = xc + h * Math.cos(p), z = h * Math.sin(p); return [[x, -Math.sqrt(r0 * r0 - z * z), z], [x, -Math.sqrt(r1 * r1 - z * z), z]]; }), m => [xc - m[0], 0, -m[2]]));
  for (const [x, d] of [[x0, -1], [x1, 1]]) out.push(gridGeo(span(0, TAU, 96).map(p => [[x, r0 * Math.cos(p), r0 * Math.sin(p)], [x, r1 * Math.cos(p), r1 * Math.sin(p)]]), () => [d, 0, 0]));
  return out; }

/* ============================================================ eductor data
   1 inch class eductor: nozzle tip 12 mm, throat 23 mm (area ratio R = 0.28). Water, suction tank at the nozzle level (0 bar g). */
const XS = -1.3, RT = .17, RN = .09, AR = (RN / RT) ** 2, N0 = .55, MMAX = 2.0, PV = .032, PATM = 1.013, KQ = 5.47;
function perf(on, pm, pd) {
  if (!on || pm < .05) return {on: false, Qm: 0, Qs: 0, Qd: 0, M: 0, Mf: 0, N: 0, eta: 0, pc: pd, pt: pd, cav: 0, back: false};
  const ps = 0, N = pm > pd ? (pd - ps) / (pm - pd) : 99;
  const Mc = (1 - AR) / AR * 1.35 * Math.sqrt((PATM + ps - PV) / Math.max(.2, pm - ps));
  const Mf = Math.max(-.4, MMAX * (1 - N / N0)), M = Math.min(Mf, Mc), cav = Mf > Mc ? Math.min(1, (Mf - Mc) / (.3 * Mc) + .25) : 0;
  const pcA = M >= 0 ? PV + (PATM - PV) * (1 - .95 * (M / Mc) ** 2) : PATM + Math.min(pd, .25 * (pd - ps) * -M / .4);
  const pc = pcA - PATM, Qm = KQ * Math.sqrt(Math.max(0, pm - pc)), Qs = M * Qm, Qd = Qm + Qs, pt = pc + .5 * (pd - pc);
  return {on: true, Qm, Qs, Qd, M, Mf, Mc, N, eta: M > 0 && N > 0 && N < 9 ? M * N : 0, pc, pt, cav, back: M < -.02}; }

const DEF = {
  name: 'Jet pump (eductor)', title: 'Jet pump (eductor) in 3D',
  lead: 'See how a liquid jet pump works: a fast jet from the nozzle drags in the suction liquid, the two mix in the throat and the diffuser turns their speed back into pressure. No moving parts. Change the pressures, cut it open and pull it apart.',
  cam: {home: [[.5, 3.8, 11.6], [.2, -.4, 0]], ex: [[0, 6.2, 17.8], [0, -.3, .5]]},
  order: ['nozzle', 'head', 'diffuser', 'gaskets'],
  parts: {
    nozzle: {name: 'Motive nozzle', fn: 'A converging nozzle on the motive inlet. It turns the pressure of the motive liquid into speed: the jet leaves the tip at 30 m/s or more. The tip size sets how much motive liquid the eductor uses.', mat: 'Stainless steel (316), hardened or stellited tip for dirty service', note: 'A worn or partly blocked nozzle is the most common reason an eductor stops pulling'},
    head: {name: 'Suction chamber (head)', fn: 'The body round the nozzle, with the suction branch on the side. The fast jet leaves low pressure round it, so the suction liquid is drawn in and dragged towards the throat.', mat: 'Carbon steel, stainless steel, PVDF, PP or PTFE-lined for chemicals'},
    diffuser: {name: 'Throat and diffuser', fn: 'In the straight throat the fast jet and the slow suction liquid mix and share their momentum. The diffuser then widens slowly (about 4–7°), slows the mixture down and turns its speed back into pressure at the outlet.', mat: 'Same as the head; hard-faced for slurries', note: 'Most of the losses happen here: eductors are only 20–35% efficient, but simple and reliable'},
    gaskets: {name: 'Gaskets', fn: 'Seal the flanged joints between the nozzle, the head and the diffuser, so the eductor can be taken apart to clean or change the nozzle.', mat: 'PTFE or spiral wound, to suit the liquid'}},
  anchors: {nozzle: [-2.12, .78, 0], head: [-1.0, .74, 0], diffuser: [2.4, .36, 0], gaskets: [.45, .58, 0]},
  tour: [
    {t: 'Meet the jet pump', p: 'An eductor (liquid jet pump) moves one liquid using another. High-pressure motive liquid (blue) comes in at the left; suction liquid (green) is drawn up from below; the mixture leaves at the right. Nothing in it moves.', s: {view: 'solid', on: true, pm: 6, pd: 1, ex: 0, flow: true, sel: null}},
    {t: 'Pressure becomes speed', p: 'The nozzle narrows, so the motive liquid speeds up into a fast jet. Its pressure falls as its speed rises: see the pressure line in the panel drop through the nozzle.', s: {view: 'cut', on: true, pm: 6, pd: 1, ex: 0, flow: true, sel: 'nozzle', cam: [[-1.7, 1.2, 4.6], [-1.1, -.1, 0]]}},
    {t: 'The jet drags in the suction liquid', p: 'Round the jet the pressure is below the suction tank pressure (a vacuum here), so the green suction liquid flows up the branch and is dragged along by the jet.', s: {view: 'cut', on: true, pm: 6, pd: 1, ex: 0, flow: true, sel: 'head', cam: [[-.9, .2, 4.8], [-.6, -.4, 0]]}},
    {t: 'Mix, then win back pressure', p: 'In the throat the two streams mix. The diffuser then widens, slowing the mixture so its pressure rises to the discharge pressure: the pressure line climbs again.', s: {view: 'cut', on: true, pm: 6, pd: 1, ex: 0, flow: true, sel: 'diffuser', cam: [[1.9, 1.3, 5.6], [1.7, 0, 0]]}},
    {t: 'Too much back pressure', p: 'Raise the discharge pressure too far for the motive pressure and the eductor stops pulling. Further still and the motive liquid spills back out of the suction line: back-flow.', s: {view: 'cut', on: true, pm: 6, pd: 3.6, ex: 0, flow: true, sel: null}},
    {t: 'Cavitation', p: 'With low back pressure the eductor tries to pull more than the suction can give. The pressure round the jet falls to the vapour pressure, the liquid boils and the suction flow cannot rise any more.', s: {view: 'cut', on: true, pm: 6, pd: .2, ex: 0, flow: true, sel: null, cam: [[.1, .9, 4.4], [.3, -.1, 0]]}},
    {t: 'Pulled apart', p: 'The nozzle, head and diffuser are bolted together so the nozzle can be cleaned or changed. Tap a part, or a name in the Parts list. Tick Part labels to name them all.', s: {view: 'solid', on: false, pm: 6, pd: 1, ex: 1, flow: false, sel: null}}],
  how: ['<b>Momentum transfer.</b> The fast motive jet shares its momentum with the slow suction liquid in the throat. The mixture leaves slower than the jet but faster than the suction liquid, and the diffuser turns that speed into pressure.',
    '<b>Entrainment ratio.</b> Suction flow divided by motive flow. It falls as the discharge (back) pressure rises and rises with the motive pressure. Typical liquid eductors move 0.5 to 2 times their motive flow.',
    '<b>Back pressure limit.</b> Each eductor has a maximum ratio of discharge to motive pressure. Above it the suction flow stops, and then the motive liquid flows backwards out of the suction line.',
    '<b>Cavitation limit.</b> The suction cannot be pulled below the vapour pressure of the liquid. When the chamber reaches it the suction flow is choked; more motive pressure only adds noise and wear.',
    '<b>Where they are used.</b> Tank mixing, emptying sumps and pits, priming centrifugal pumps, dosing and blending chemicals, and anywhere a pump with no moving parts and no seals is worth the low efficiency.',
    '<b>Steam jet ejectors</b> work the same way with steam as the motive fluid, pulling vacuum on columns and condensers.'],
  foot: 'Generic 1 inch flanged liquid jet eductor: 12 mm nozzle, 23 mm throat, water at 20 °C, suction tank at the nozzle level (0 bar g).'};

/* ============================================================ engine */
export function mountJet(P, opts = {}) {
  const def = DEF; css(); P.classList.add('v3d');
  const lst = []; const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); lst.push([t, ev, fn, o]); };
  P.innerHTML = `<div class="phead"><div><h1>${def.title}</h1><p>${def.lead}</p></div></div>
   ${switcher('jet', opts.onSwitch)}
   <div class="gv-wrap"><div class="gv-sw">
     <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
      <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
     <div class="gv-stage" id="gvStage"><div class="gv-lbls" id="gvLbls"></div><div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part · flow shown slowed down</div><div class="gv-state" id="gvState" aria-live="polite"></div>
      <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div></div></div>
    <div class="gv-side">
     <div class="gv-card"><h3>Run the eductor</h3>
      <div class="gv-row" style="margin-top:0"><button type="button" class="gv-b pri" id="pRun"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Start</button></div>
      <div class="pp-sl"><label for="pPm">Motive pressure</label><b id="pPmV"></b></div><input type="range" id="pPm" min="10" max="100" value="60" aria-label="Motive pressure in tenths of a bar">
      <div class="pp-sl"><label for="pPd">Discharge (back) pressure</label><b id="pPdV"></b></div><input type="range" id="pPd" min="0" max="45" value="10" aria-label="Discharge pressure in tenths of a bar">
      <div class="gv-read pp-read"><div><span>Motive flow</span><b id="pQm"></b></div><div><span>Suction flow</span><b id="pQs"></b></div><div><span>Discharge flow</span><b id="pQd"></b></div><div><span>Entrainment</span><b id="pM"></b></div><div><span>Efficiency</span><b id="pE"></b></div><div><span>Suction chamber</span><b id="pPc"></b></div></div>
      <svg class="pp-curve" id="pCurve" viewBox="0 0 300 200" role="img" aria-label="Pressure along the eductor"></svg>
      <div class="gv-warn" id="gvWarn" hidden></div></div>
     <div class="gv-card"><h3>View</h3><div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
      <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
      <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
      <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
     <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
     <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${def.order.map(k => `<button type="button" data-part="${k}">${def.parts[k].name}</button>`).join('')}</div></div></div></div>
   <h2 style="margin-top:28px;font-size:18px">How a jet pump works</h2>
   <ul class="note" style="padding-left:20px;line-height:1.6">${def.how.map(h => `<li>${h}</li>`).join('')}</ul>
   <p class="note" style="margin-top:10px">${def.foot} Simplified and not to scale. Figures are typical, not a vendor rating.</p>`;
  if (!document.getElementById('jp-css')) { const st = document.createElement('style'); st.id = 'jp-css'; st.textContent = `
.v3d .pp-sl{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px;font-size:13px}.v3d .pp-sl label{font-weight:650;color:var(--ink-2)}.v3d .pp-sl b{font-size:13px;color:var(--ink)}
.v3d .pp-read{grid-template-columns:1fr 1fr 1fr}.v3d .pp-read b{font-size:15px}
.v3d .pp-curve{display:block;width:100%;height:auto;margin-top:10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet)}
.v3d .pp-curve text{font:600 9.5px Inter,system-ui,sans-serif;fill:var(--muted)}.v3d .pp-curve .ax{stroke:var(--rule-strong);stroke-width:1}.v3d .pp-curve .gd{stroke:var(--rule);stroke-width:1}
.v3d .pp-curve .pc{fill:none;stroke:var(--accent);stroke-width:2.4;stroke-linejoin:round}.v3d .pp-curve .sc{fill:none;stroke:#16A34A;stroke-width:1.6;stroke-dasharray:4 3}.v3d .pp-curve .vp{fill:none;stroke:#DC2626;stroke-width:1;stroke-dasharray:2 3}
.v3d .pp-curve .ed{fill:var(--rule);stroke:var(--ink-2);stroke-width:.8}.v3d .pp-curve .lb{fill:var(--ink-2)}.v3d .pp-curve .dp{fill:var(--accent)}
.v3d .gv-state.cav{background:#FEE2E2;color:#991B1B}:root[data-theme=dark] .v3d .gv-state.cav{background:#3B1515;color:#FCA5A5}`; document.head.appendChild(st); }
  const $ = s => P.querySelector(s), stage = $('#gvStage'), lblBox = $('#gvLbls');

  /* ---------------- renderer, scene */
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
  catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above and the pressure line still work.</div>'); }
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
  const M = {body: mk(0x5B6B7F), diff: mk(0x52657A), noz: mk(0xB9C1CB, {m: .9, r: .22}), bolt: mk(0x2E3440, {m: .6, r: .5}), gasket: mk(0x2B2F36, {m: .1, r: .8})};
  const CUTM = new Set([M.body, M.diff, M.noz, M.gasket]), XRM = new Set([M.body, M.diff]);
  const capMat = new THREE.MeshBasicMaterial({color: 0xC2410C, side: THREE.BackSide, clippingPlanes: [cut]});
  const parts = {}, meshes = [];
  const grp = pid => { const g = new THREE.Group(); g.name = pid; parts[pid] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; };
  const add = (g, geo, mat, part, cutable, pos) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; m.userData.base = mat; meshes.push(m); if (pos) m.position.set(...pos); g.add(m);
    if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.cap = true; c.visible = false; m.add(c); } return m; };
  const xBolts = (g, part, x0, x1, r, n, rad = .045) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; add(g, new THREE.CylinderGeometry(rad, rad, x1 - x0, 12).rotateZ(Math.PI / 2), M.bolt, part, false, [(x0 + x1) / 2, Math.cos(a) * r, Math.sin(a) * r]); } };
  const yBolts = (g, part, x, y0, y1, r, n, rad = .045) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; add(g, new THREE.CylinderGeometry(rad, rad, y1 - y0, 12), M.bolt, part, false, [x + Math.cos(a) * r, (y0 + y1) / 2, Math.sin(a) * r]); } };

  /* ---------------- model (flow left to right along x; suction branch underneath) */
  { const g = grp('nozzle');
    add(g, xLathe([[.28, -2.2], [.78, -2.2], [.78, -2.05], [.36, -2.05], [.36, -1.2], [.13, -.55], [RN, -.55], [RN, -.6], [.28, -1.4]]), M.noz, 'nozzle', true);
    add(g, xLathe([[.28, -3.25], [.72, -3.25], [.72, -3.09], [.36, -3.0], [.36, -2.19], [.28, -2.19]]), M.body, 'nozzle', true);
    xBolts(g, 'nozzle', -3.27, -3.07, .56, 8); xBolts(g, 'nozzle', -2.27, -1.93, .6, 8);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; add(g, new THREE.CylinderGeometry(.08, .08, .07, 6).rotateZ(Math.PI / 2), M.bolt, 'nozzle', false, [-2.24, Math.cos(a) * .6, Math.sin(a) * .6]); } }
  { const g = grp('head');
    for (const geo of piercedTube(.62, .74, -1.92, -.38, XS, .3)) add(g, geo, M.body, 'head', true);
    add(g, xLathe([[.37, -2.05], [.78, -2.05], [.78, -1.9], [.37, -1.9]]), M.body, 'head', true);
    add(g, xLathe([[.62, -.4], [.74, -.4], [.31, .33], [.6, .33], [.6, .45], [RT, .45]]), M.body, 'head', true);
    add(g, yLathe([[.29, -1.72], [.72, -1.72], [.72, -1.56], [.38, -1.49], [.38, -.63], [.29, -.63]]).translate(XS, 0, 0), M.body, 'head', true);
    yBolts(g, 'head', XS, -1.74, -1.54, .56, 8); xBolts(g, 'head', .3, .6, .48, 6); }
  { const g = grp('diffuser');
    add(g, xLathe([[RT, .45], [.6, .45], [.6, .55], [.3, .55], [.3, 1.6], [.4, 3.4], [.72, 3.4], [.72, 3.56], [.3, 3.56], [RT, 1.6]]), M.diff, 'diffuser', true);
    xBolts(g, 'diffuser', 3.38, 3.58, .56, 8); }
  { const g = grp('gaskets'); add(g, xLathe([[.2, .44], [.58, .44], [.58, .46], [.2, .46]]), M.gasket, 'gaskets', true); add(g, xLathe([[.37, -2.06], [.76, -2.06], [.76, -2.04], [.37, -2.04]]), M.gasket, 'gaskets', true); }
  const EX = {nozzle: [-2.3, 0, 0], head: [0, 0, 0], diffuser: [2.0, 0, 0], gaskets: [0, 0, 1.6]};
  for (const [k, v] of Object.entries(EX)) parts[k].ex.set(...v);
  for (const k of def.order) { if (!parts[k]) throw new Error('Part not built: ' + k); parts[k].home.copy(parts[k].g.position); }

  /* ---------------- see-through pipes and the flow */
  const stubs = new THREE.Group(); scene.add(stubs); const pipeM = new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  const tube = (r, a, b) => lathe([[r, a], [r + .05, a], [r + .05, b], [r, b], [r, a]], 40);
  stubs.add(new THREE.Mesh(alongX(tube(.28, -4.7, -3.26)), pipeM), new THREE.Mesh(alongX(tube(.3, 3.57, 5.0)), pipeM), new THREE.Mesh(tube(.29, -3.1, -1.73).translate(XS, 0, 0), pipeM));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  /* bore radius along the motive / mixed path, and the jet radius */
  const RB = x => x < -1.4 ? .26 : x < -.6 ? .26 + (x + 1.4) / .8 * (.083 - .26) : x < -.55 ? .083 : x < .45 ? .155 : x < 1.6 ? .155 : x < 3.56 ? .155 + (x - 1.6) / 1.96 * .125 : .28;
  const RJ = x => x < -.55 ? RB(x) : x < .45 ? .083 + (x + .55) * .027 : x < 1.2 ? .11 + (x - .45) / .75 * .045 : RB(x);
  const NP = 950, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3);
  const ty = new Int8Array(NP), ph = new Int8Array(NP), px = new Float32Array(NP), pt = new Float32Array(NP), pr = new Float32Array(NP), pa = new Float32Array(NP), pr1 = new Float32Array(NP), pu = new Float32Array(NP), pv = new Float32Array(NP), psp = new Float32Array(NP), pe = new Float32Array(NP);
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flowM = new THREE.PointsMaterial({size: .1, map: dot, vertexColors: true, transparent: true, depthWrite: false}), flow = new THREE.Points(flowGeo, flowM); flow.frustumCulled = false; scene.add(flow);
  const lat = i => { pr[i] = Math.sqrt(Math.random()); pa[i] = Math.random() * TAU; pr1[i] = Math.sqrt(Math.random()); psp[i] = .8 + Math.random() * .4; pe[i] = Math.random() * TAU;
    let u, v; do { u = Math.random() * 2 - 1; v = Math.random() * 2 - 1; } while (u * u + v * v > 1); pu[i] = u; pv[i] = v; };
  /* ty 0 = motive (blue), 1 = suction (green). ph 0 = motive pipe and nozzle, 1 = suction branch, 2 = suction chamber, 3 = throat, diffuser and outlet */
  const spawnM = i => { lat(i); ty[i] = 0; ph[i] = 0; px[i] = -4.7; }, spawnS = i => { lat(i); ty[i] = 1; ph[i] = 1; pt[i] = 0; };
  for (let i = 0; i < NP; i++) { const r = Math.random(); if (r < .3) { spawnM(i); px[i] = -4.7 + Math.random() * 5.1; } else if (r < .42) { spawnS(i); pt[i] = Math.random(); } else if (r < .52) { spawnS(i); ph[i] = 2; pt[i] = Math.random(); } else { lat(i); ty[i] = Math.random() < .55 ? 1 : 0; ph[i] = 3; px[i] = .45 + Math.random() * 4.5; } }
  /* chamber path from the top of the branch round the nozzle to the throat entry */
  const chamber = (i, t) => { const ang = pa[i], a0 = Math.PI, d = ((ang - a0 + Math.PI) % TAU + TAU) % TAU - Math.PI, s = t * t * (3 - 2 * t), al = a0 + d * s;
    const re = RJ(.45) + (RB(.45) - RJ(.45)) * (.25 + .7 * pr[i]), r = .55 + (re - .55) * t * t, x = XS + (.45 - XS) * t, k = 1 - Math.min(1, t * 3);
    return [x + pu[i] * .24 * k, r * Math.cos(al), r * Math.sin(al) + pv[i] * .24 * k]; };
  const NB = 160, bpos = new Float32Array(NB * 3), bx = new Float32Array(NB), bxe = new Float32Array(NB), ba = new Float32Array(NB), brr = new Float32Array(NB), bon = new Uint8Array(NB);
  const bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubM = new THREE.PointsMaterial({size: .1, map: dot, color: 0xffffff, transparent: true, depthWrite: false}), bubbles = new THREE.Points(bubGeo, bubM); bubbles.frustumCulled = false; scene.add(bubbles);
  for (let i = 0; i < NB; i++) bpos[i * 3 + 1] = 999;

  /* ---------------- state */
  const S = {on: true, pm: 6, pd: 1, ex: 0, exT: 0, view: 'solid', flow: true, lbl: false, spin: false, sel: null, step: 0, k: 0};
  let D = perf(true, 6, 1), need = 3, camGo = false, visible = true, last = performance.now();
  function applyView() { const c = S.view === 'cut', x = S.view === 'xray';
    for (const m of new Set([...CUTM, ...XRM, M.bolt])) { const see = x && (XRM.has(m) || m === M.bolt); m.clippingPlanes = c && (CUTM.has(m) || m === M.bolt) ? [cut] : []; m.transparent = see; m.opacity = see ? (m === M.bolt ? .3 : .16) : 1; m.depthWrite = !see; m.needsUpdate = true; }
    flowM.clippingPlanes = bubM.clippingPlanes = c ? [cut] : []; flowM.needsUpdate = bubM.needsUpdate = true;
    scene.traverse(o => { if (o.userData.cap) o.visible = c; });
    P.querySelectorAll('.gv-seg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); highlight(); need = 3; }
  const f1 = v => (Math.round(v * 10) / 10).toFixed(1), sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + f1(Math.abs(v));
  /* pressure line: x along the eductor, pressure in bar g */
  const CX = x => 36 + (x + 3.3) / 6.86 * 254, CY = p => 132 - (p + 1.2) / 11.2 * 120;
  function drawLine() { const svg = $('#pCurve'); let h = '';
    for (const p of [0, 2, 4, 6, 8, 10]) h += `<line class="gd" x1="36" y1="${CY(p)}" x2="290" y2="${CY(p)}"/><text x="32" y="${CY(p) + 3}" text-anchor="end">${p}</text>`;
    h += `<line class="ax" x1="36" y1="12" x2="36" y2="${CY(-1.2)}"/><text x="40" y="20">Pressure, bar g</text>`;
    h += `<line class="vp" x1="36" y1="${CY(PV - PATM)}" x2="290" y2="${CY(PV - PATM)}"/><text x="288" y="${CY(PV - PATM) - 3}" text-anchor="end" style="fill:#DC2626">Vapour pressure</text>`;
    /* outline of the eductor under the chart */
    const yc = 168, sc = 15, path = q => q.map(([x, r]) => `${CX(x).toFixed(1)} ${(yc - r * sc).toFixed(1)}`).join('L'), back = q => q.slice().reverse().map(([x, r]) => `${CX(x).toFixed(1)} ${(yc + r * sc).toFixed(1)}`).join('L');
    const body = [[-3.3, .28], [-2.05, .28], [-2.05, .5], [-.4, .5], [.45, RT], [1.6, RT], [3.56, .3]], noz = [[-2.05, .28], [-1.4, .28], [-.6, .09], [-.55, .09]];
    h += `<path class="ed" d="M${path(body)}L${back(body)}Z"/><rect class="ed" x="${CX(XS) - 6}" y="${yc + .5 * sc}" width="12" height="9"/><path d="M${path(noz)}M${noz.map(([x, r]) => `${CX(x).toFixed(1)} ${(yc + r * sc).toFixed(1)}`).join('L')}" fill="none" stroke="var(--ink-2)" stroke-width=".9"/>`;
    for (const [x, t] of [[-2.7, 'Motive'], [-1.05, 'Nozzle'], [1.02, 'Throat'], [2.6, 'Diffuser']]) h += `<text x="${CX(x)}" y="194" text-anchor="middle">${t}</text>`;
    if (D.on) { const pts = [[-3.3, S.pm], [-1.4, S.pm], [-.55, D.pc], [.45, D.pc], [1.6, D.pt], [3.56, S.pd]];
      h += `<line class="sc" x1="${CX(XS)}" y1="${CY(0)}" x2="${CX(XS)}" y2="${CY(D.pc)}"/><text class="lb" x="${CX(XS) + 4}" y="${CY(0) - 4}" style="fill:#16A34A">Suction 0</text>`;
      h += `<polyline class="pc" points="${pts.map(([x, p]) => `${CX(x).toFixed(1)},${CY(p).toFixed(1)}`).join(' ')}"/>`;
      for (const [x, p] of [pts[0], pts[2], pts[5]]) h += `<circle class="dp" cx="${CX(x)}" cy="${CY(p)}" r="3"/>`;
      h += `<text class="lb" x="${CX(-.55) + 4}" y="${CY(D.pc) + 12}">${sg(D.pc)}</text><text class="lb" x="${CX(3.56) - 2}" y="${CY(S.pd) - 6}" text-anchor="end">${f1(S.pd)}</text>`; }
    else h += `<text class="lb" x="163" y="80" text-anchor="middle">Stopped: no motive flow</text>`;
    svg.innerHTML = h; }
  let lastUi = 0;
  function ui(force) { const now = performance.now(); if (!force && now - lastUi < 90) return; lastUi = now;
    D = perf(S.on && S.k > .02, S.pm * Math.max(S.k, 0), S.pd); if (D.on) { const f = Math.sqrt(S.k); D.Qm *= f; D.Qs *= f; D.Qd *= f; }
    $('#pRun').lastChild.textContent = S.on ? 'Stop' : 'Start'; $('#pRun').firstChild.innerHTML = S.on ? '<path d="M7 6h10v12H7z"/>' : '<path d="M8 5v14l11-7z"/>';
    $('#pPm').value = Math.round(S.pm * 10); $('#pPmV').textContent = `${f1(S.pm)} bar g`;
    $('#pPd').value = Math.round(S.pd * 10); $('#pPdV').textContent = `${f1(S.pd)} bar g`;
    $('#pQm').textContent = `${f1(D.Qm)} m³/h`; $('#pQs').textContent = D.back ? `${f1(-D.Qs)} out` : `${f1(D.Qs)} m³/h`; $('#pQd').textContent = `${f1(D.Qd)} m³/h`;
    $('#pM').textContent = D.on ? f1(D.M).replace('-', '−') : '–'; $('#pE').textContent = `${Math.round(D.eta * 100)}%`; $('#pPc').textContent = D.on ? `${sg(D.pc)} bar g` : '–';
    $('#pQs').style.color = D.back ? '#B91C1C' : ''; $('#pPc').style.color = D.cav > 0 ? '#B91C1C' : '';
    const w = $('#gvWarn'); let n = null;
    if (!S.on) n = ['tip', '<b>Stopped.</b> Open the motive supply (Start). The motive liquid does all the work: an eductor has no motor, no impeller and no seals.'];
    else if (!D.on) n = ['tip', 'Motive liquid starting to flow…'];
    else if (S.pm <= S.pd + .05) n = ['warn', '<b>Motive pressure too low.</b> It must be well above the discharge pressure. Here the motive liquid cannot push the mixture out, so it runs back out of the suction line.'];
    else if (D.back) n = ['warn', `<b>Back-flow.</b> The discharge pressure is too high for this motive pressure (ratio ${f1(S.pd / S.pm * 100)}%). The eductor no longer pulls; ${f1(-D.Qs)} m³/h of motive liquid spills out of the suction line. Lower the back pressure or raise the motive pressure.`];
    else if (D.cav > 0) n = ['warn', `<b>Cavitation: suction choked.</b> The chamber is down at the vapour pressure (${sg(D.pc)} bar g), so the liquid boils round the jet and the suction flow cannot rise further. Raise the suction tank level, or use less motive pressure.`];
    else if (D.M < .25) n = ['warn', '<b>Hardly pulling.</b> The back pressure is close to the limit for this motive pressure: only a trickle of suction liquid is entrained.'];
    else n = ['tip', `<b>Working.</b> Each m³ of motive liquid drags in ${f1(D.M)} m³ of suction liquid. Efficiency is only ${Math.round(D.eta * 100)}%, the price of having no moving parts.`];
    w.hidden = !n; if (n) { w.className = 'gv-warn ' + n[0]; w.innerHTML = n[1]; }
    const st = $('#gvState'); if (!D.on) { st.textContent = S.on ? 'Starting' : 'Stopped'; st.className = 'gv-state c'; }
    else if (D.back) { st.textContent = 'Back-flow'; st.className = 'gv-state cav'; }
    else if (D.cav > 0) { st.textContent = 'Cavitating'; st.className = 'gv-state cav'; }
    else if (D.M < .25) { st.textContent = 'Hardly pulling'; st.className = 'gv-state m'; }
    else { st.textContent = `Pulling ${f1(D.Qs)} m³/h`; st.className = 'gv-state o'; }
    $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; drawLine(); }
  function highlight() { for (const m of meshes) { const want = m.userData.part === S.sel, base = m.userData.base;
      if (m.material !== base) { m.material.dispose(); m.material = base; }
      if (want) { const g = base.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } } need = 3; }
  function info(k) { S.sel = k || null; P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel)); highlight();
    const box = $('#gvInfo'); if (!k) { box.innerHTML = `<h3>Tap a part</h3><p>Tap the eductor or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
    const p = def.parts[k]; box.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
  function setStep(i) { S.step = (i + def.tour.length) % def.tour.length; const t = def.tour[S.step], s = t.s;
    $('#gvN').textContent = `Step ${S.step + 1} of ${def.tour.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === def.tour.length - 1 ? 'Start again' : 'Next';
    S.view = s.view; S.exT = s.ex; S.flow = s.flow; S.on = s.on; S.pm = s.pm; S.pd = s.pd;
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
    if (Math.abs(dk) > .0005) { S.k += Math.sign(dk) * Math.min(Math.abs(dk), .8 * dt); busy = true; }
    if (busy) { ui(); need = 2; S.stale = true; } else if (S.stale) { S.stale = false; ui(true); need = 2; }
    const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
    const e = S.ex * S.ex * (3 - 2 * S.ex), jit = D.cav > .3 && S.ex < .05 ? .004 * D.cav : 0;
    for (const k of def.order) { const p = parts[k]; p.g.position.copy(p.home).addScaledVector(p.ex, e); if (jit) p.g.position.y += (Math.random() - .5) * jit; }
    if (camGo && controls) { camera.position.lerp(GOAL.pos, Math.min(1, dt * 2.5)); controls.target.lerp(GOAL.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(GOAL.pos) < .05) camGo = false; need = 2; }
    flow.visible = S.flow && S.ex < .05; stubs.visible = bubbles.visible = flow.visible;
    if (flow.visible) { moveFlow(dt); moveBubbles(dt); }
    if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
    if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; } }
  /* speed along the bore: flow (m³/h, scaled) over area, capped so the jet stays visible */
  const QREF = 14, vel = (q, r) => Math.min(4.2, .55 * (q / QREF) * (.26 / r) ** 2);
  function moveFlow(dt) { const qm = D.on ? D.Qm : 0, qs = D.on ? D.Qs : 0, qd = D.on ? D.Qd : 0, back = D.back, fs = D.on && D.M > 0 ? D.M / (1 + D.M) : 0;
    for (let i = 0; i < NP; i++) { const sp = psp[i]; let x, y, z;
      if (ph[i] === 0) { px[i] += vel(qm, RB(px[i])) * sp * dt;
        if (px[i] >= .45) { if (back && Math.random() < Math.min(.9, -D.M / (1 - D.M) * 2)) { ph[i] = 2; pt[i] = 1; ty[i] = 0; } else { ph[i] = 3; px[i] = .45; } }
        const r = (px[i] < -.55 ? RB(px[i]) : RJ(px[i])) * pr[i]; x = px[i]; y = r * Math.cos(pa[i]); z = r * Math.sin(pa[i]); }
      else if (ph[i] === 1) { const v = vel(Math.abs(qs), .29) * sp * (back ? -1 : 1); pt[i] += v * dt / 2.55;
        if (pt[i] >= 1) { ph[i] = 2; pt[i] = 0; } if (pt[i] < 0) { if (back) spawnM(i); else pt[i] = 0; }
        const t = Math.max(0, Math.min(1, pt[i])); x = XS + pu[i] * .24; y = -3.1 + 2.55 * t; z = pv[i] * .24; }
      else if (ph[i] === 2) { const v = (back ? -1 : 1) * (.35 + .9 * Math.min(2, Math.abs(qs) / QREF)) * sp * (D.on && (Math.abs(qs) > .05) ? 1 : 0); pt[i] += v * dt / 2.0;
        if (pt[i] >= 1) { ph[i] = 3; px[i] = .45; } if (pt[i] < 0) { ph[i] = 1; pt[i] = 1; }
        [x, y, z] = chamber(i, Math.max(0, Math.min(1, pt[i]))); }
      else { px[i] += vel(qd, RB(px[i])) * sp * dt;
        if (px[i] >= 5.0) { if (Math.random() < fs) spawnS(i); else spawnM(i); }
        const xx = px[i], m = Math.min(1, Math.max(0, (xx - .45) / .9)), rb = RB(xx), rj = RJ(xx);
        const r0 = ty[i] === 0 ? rj * pr[i] : rj + (rb - rj) * (.25 + .7 * pr[i]), r = r0 * (1 - m) + rb * .95 * pr1[i] * m, a = pa[i] + m * (pe[i] - pa[i]) * .3;
        x = xx; y = r * Math.cos(a); z = r * Math.sin(a); }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      const still = !D.on; if (ty[i] === 0) { col[i * 3] = still ? .25 : .05; col[i * 3 + 1] = still ? .35 : .35; col[i * 3 + 2] = still ? .6 : 1; } else { col[i * 3] = still ? .3 : .1; col[i * 3 + 1] = still ? .5 : .95; col[i * 3 + 2] = still ? .35 : .3; } }
    flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true; need = Math.max(need, 1); }
  function moveBubbles(dt) { const c = D.on ? D.cav : 0;
    for (let i = 0; i < NB; i++) {
      if (!bon[i]) { if (c > 0 && Math.random() < dt * 10 * c) { bon[i] = 1; bx[i] = -.4 + Math.random() * .5; bxe[i] = .7 + Math.random() * .9 * c; ba[i] = Math.random() * TAU; brr[i] = .85 + Math.random() * .3; } else { bpos[i * 3 + 1] = 999; continue; } }
      bx[i] += vel(D.Qd, RB(Math.max(.45, bx[i]))) * .7 * dt; if (bx[i] >= bxe[i]) { bon[i] = 0; bpos[i * 3 + 1] = 999; continue; }
      const r = Math.min(RB(bx[i] < .45 ? .45 : bx[i]) * .95, RJ(bx[i]) * brr[i]); bpos[i * 3] = bx[i]; bpos[i * 3 + 1] = r * Math.cos(ba[i]); bpos[i * 3 + 2] = r * Math.sin(ba[i]); }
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
      const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.userData.part && !h.object.userData.cap && h.object.visible && !(S.view === 'cut' && h.point.z > .001 && (CUTM.has(h.object.userData.base) || h.object.userData.base === M.bolt)));
      const hit = S.view === 'xray' ? hits.find(h => !XRM.has(h.object.userData.base) && h.object.userData.base !== M.bolt) || hits[0] : hits[0];
      info(hit ? hit.object.userData.part : null); }); }

  /* ---------------- controls */
  on($('#pPm'), 'input', e => { S.pm = e.target.value / 10; ui(true); need = 3; });
  on($('#pPd'), 'input', e => { S.pd = e.target.value / 10; ui(true); need = 3; });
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
export function show(key) { if (key !== 'jp3d') return; if (mounted) { mounted.redraw(); return; } const P = document.getElementById('p-jp3d'); if (P) mounted = mountJet(P); (window.__hiwHide = window.__hiwHide || {}).jp3d = hide; }
