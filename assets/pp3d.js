/* Pump piping in 3D: a typical A/B (duty + standby) centrifugal pump arrangement.
   Suction from a drum through isolation valves, temporary strainers and eccentric reducers;
   discharge through concentric expanders, check valves and gate valves into a common header that rises to the pipe rack.
   Each pump has an API 682 Plan 53A pressurised barrier pot. Supports, layer toggles, flow animation and layout rules.
   Typical arrangement, simplified and not to scale for any project. Model is free; part notes and rules 4+ need Pipe Ref Pro.
   three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const P = document.getElementById('p-pp3d');
const V = '20261217a';
let PRO = null;
const isPro = () => !!(PRO && PRO.active());
import('./procore.js?v=' + V).then(m => { PRO = m; info(); rulesList(); }).catch(() => {});
document.addEventListener('pro-change', () => { info(); rulesList(); });
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ------------------------------------------------------------------ parts */
const PARTS = {
  drum: ['Suction drum', 'Source vessel', 'The pumps draw liquid from this drum. Its height above the pumps is the static head that gives NPSH available.'],
  nozzle: ['Drum outlet nozzle with vortex breaker', '8" bottom nozzle', 'A vortex breaker inside the nozzle stops a whirlpool forming at low level, which would pull gas into the pump.'],
  smain: ['Suction line', '8" from drum to header', 'Short and direct, falling continuously from the drum to the pumps with no high points where vapour could collect.'],
  stee: ['Suction tee', '8" header tee', 'Splits the suction equally to pump A and pump B. The layout either side is a mirror image so both pumps see the same resistance.'],
  sbr: ['Suction branch', '8" to each pump', 'Runs at pump centreline height so there is no pocket between the header and the pump.'],
  sv: ['Suction isolation valve', '8" gate valve', 'Isolates the pump for maintenance. Full-bore gate valve so it adds almost no pressure drop. Handwheel reachable from grade.'],
  str: ['Temporary strainer', '8" T-type strainer', 'Catches weld slag and debris during commissioning. Placed after the isolation valve so the basket can be removed with the pump isolated.'],
  ecc: ['Eccentric reducer, flat side up', '8" × 6"', 'Flat on top so no vapour pocket can form at the reducer. A concentric reducer here would trap gas and starve the pump.'],
  srun: ['Straight run before the suction nozzle', '6", about 6D', 'Gives an even velocity profile into the impeller eye. At least 5D is a common rule; follow the pump vendor and project specification.'],
  spg: ['Suction pressure gauge', '½" gauge', 'Between the strainer and the pump: a falling reading shows the strainer is blocking.'],
  pump: ['Centrifugal pump', 'API 610 OH2, end suction, top discharge', 'Pump A and pump B are identical. One runs (duty), the other is ready to start (standby).'],
  motor: ['Electric motor', 'Driver', 'Needs clear space behind it for removal and a crane or hoist path from above.'],
  cpl: ['Coupling guard', 'Coupling between pump and motor', 'The coupling must be reachable for alignment checks: keep piping and supports away from it.'],
  base: ['Baseplate and plinth', 'Common baseplate on concrete', 'Pump and motor sit on one baseplate grouted to the plinth so alignment holds.'],
  dexp: ['Concentric expander', '4" × 6"', 'Increases the line from the pump nozzle size to the discharge line size. Concentric is fine on the discharge side.'],
  dpg: ['Discharge pressure gauge', '½" gauge', 'Between the pump and the check valve, so it reads the pump\'s own pressure even when the check valve is shut.'],
  chk: ['Discharge check valve', '6" swing check', 'Stops reverse flow from the header spinning the standby pump backwards. Upstream of the gate valve so it can be isolated for repair.'],
  dv: ['Discharge isolation valve', '6" gate valve', 'Isolates the pump from the common header. Handwheel at about 1.8 m, operable from grade.'],
  dbr: ['Discharge branch', '6" from each pump', 'Rises from the pump and turns into the common header, mirror image for pump A and B.'],
  dhdr: ['Discharge header', '6" common header', 'Joins both pumps and carries the flow to the pipe rack. Routed between the pumps, not over the motors.'],
  riser: ['Riser to pipe rack', '6"', 'Rises beside the rack and turns onto it. Guided part way up so wind and thermal movement do not load the pump.'],
  rack: ['Pipe rack', 'Steel portal frames', 'The discharge line joins the rack here and runs to the unit.'],
  others: ['Other lines on the rack', 'Not part of this system', 'Shown for context.'],
  dleg: ['Dummy leg support', 'At the bottom elbow of the drop', 'Carries the weight of the vertical suction drop on the elbow so it does not hang from the drum nozzle.'],
  guide: ['Guide on the vertical drop', 'From the drum structure', 'Holds the drop in line sideways while letting it move up and down with temperature.'],
  bsup: ['Base support', 'Under the suction header', 'Rests the suction header on the ground pedestal near the tee.'],
  asup: ['Adjustable support', 'Near the pump suction', 'Screw-adjusted so the pipe weight sits on the support, not on the pump nozzle. Set after the pump is aligned.'],
  tpost: ['T-post support', 'Under discharge branch / header', 'Takes the pipe weight close to the pump so the discharge nozzle load stays within API 610 limits.'],
  rguide: ['Riser guide', 'From the rack column', 'Guides the riser sideways and lets it grow vertically.'],
  shoe: ['Pipe shoe on rack beam', 'Rest support', 'The line rests on the rack beam on a shoe so it can slide with thermal movement.'],
  vstr: ['Drum support structure', 'Steel table', 'Lifts the drum to give the pumps enough static head.'],
  pot: ['Seal plan 53A barrier pot', 'API 682 Plan 53A', 'Holds clean barrier fluid pressurised by nitrogen above seal chamber pressure, so process liquid cannot leak out across the seal faces.'],
  sup53: ['Barrier supply tubing', 'Pot bottom to seal', 'Cool barrier fluid flows down from the bottom of the pot into the seal.'],
  ret53: ['Barrier return tubing', 'Seal to pot', 'Warm fluid rises back to the pot by thermosiphon, so the tubing must rise all the way with no pockets.'],
  n2: ['Nitrogen supply', 'To pot top', 'Pressurises the pot above the seal chamber pressure.'],
  lg: ['Level gauge', 'On the barrier pot', 'Shows barrier fluid level. A falling level means the seal is leaking.'],
  ppg: ['Pot pressure gauge', 'On the barrier pot', 'Confirms the barrier pressure stays above the seal chamber pressure.'],
  seal: ['Mechanical seal (dual, pressurised)', 'In the seal chamber', 'Two seals with barrier fluid between them, served by Plan 53A.'],
};

/* ------------------------------------------------------------------ rules */
const RULES = [
  ['Suction line short, direct and without high points', 'Vapour collects at high points and starves the pump; every metre of suction pipe uses up NPSH.', ['smain', 'sbr', 'stee'], 'iso', null],
  ['Eccentric reducer at the suction, flat side up', 'A concentric reducer leaves a pocket at the top where vapour collects and reaches the impeller.', ['ecc'], 'suc', 'ecc'],
  ['At least 5D straight run before the suction nozzle', 'An elbow right at the nozzle feeds the impeller unevenly: noise, vibration and early cavitation. Follow the vendor\'s figure.', ['srun'], 'suc', 'srun'],
  ['A and B pumps piped as a mirror image', 'Equal resistance to each pump, so either can run as duty with the same flow and head.', ['stee', 'sbr', 'dbr', 'dhdr'], 'plan', null],
  ['Temporary strainer between suction valve and pump', 'Catches construction debris before it reaches the impeller, and can be removed with the pump isolated.', ['str'], 'suc', null],
  ['Check valve between the pump and the discharge isolation valve', 'Stops reverse flow; the gate valve isolates the check valve for maintenance.', ['chk', 'dv'], 'dis', 'chk'],
  ['Valves operable from grade', 'Handwheels within about 2 m of grade or a platform; higher needs a platform or chain wheel.', ['sv', 'dv'], 'front', 'hw'],
  ['Support the piping close to the pump', 'API 610 nozzle load limits are tight: pipe weight goes on supports, with an adjustable support at the suction.', ['asup', 'tpost', 'dleg', 'bsup'], 'iso', null],
  ['Keep the space over and around the pump clear', 'Motor and rotor removal and crane access need clear space; no piping over the pump or motor.', ['pump', 'motor', 'cpl'], 'front', null],
  ['Seal pot about 1 m above the seal, close to the pump', 'Plan 53A circulates by thermosiphon: return tubing rises all the way to the pot with no pockets.', ['pot', 'sup53', 'ret53'], 'seal', 'pot'],
  ['Pressure gauges where they tell you something', 'Suction gauge after the strainer shows blocking; discharge gauge before the check valve reads the pump itself.', ['spg', 'dpg'], 'dis', null],
  ['Drum elevation gives the NPSH margin', 'Static head from drum level to pump centreline must keep NPSH available above NPSH required with margin.', ['drum', 'smain'], 'side', 'npsh'],
];
const FREE_RULES = 3;

/* ------------------------------------------------------------------ html + css */
if (!document.getElementById('pp3d-css')) { const st = document.createElement('style'); st.id = 'pp3d-css'; st.textContent = `
#p-pp3d .pp-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0}
#p-pp3d .pp-wrap{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:14px;align-items:start}
@media(max-width:980px){#p-pp3d .pp-wrap{grid-template-columns:1fr}}
#p-pp3d .pp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
#p-pp3d .pp-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-pp3d .pp-chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
#p-pp3d .pp-chip i{width:10px;height:10px;border-radius:3px;display:inline-block}
#p-pp3d .pp-seg{display:inline-flex;max-width:100%;overflow-x:auto;scrollbar-width:none;border:1px solid var(--rule-strong);border-radius:999px;overflow:hidden}
#p-pp3d .pp-seg button{flex:none;white-space:nowrap;min-height:34px;padding:0 12px;border:0;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer}
#p-pp3d .pp-seg button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);font-weight:650}
#p-pp3d .pp-sep{flex:1}
#p-pp3d .pp-view{position:relative;border:1px solid var(--rule);border-radius:14px;overflow:hidden;background:linear-gradient(#eef3fa,#dfe6ef);height:min(72vh,620px);min-height:380px;touch-action:none}
html[data-theme=dark] #p-pp3d .pp-view{background:linear-gradient(#1b2433,#121926)}
#p-pp3d .pp-view canvas{display:block;width:100%;height:100%;cursor:grab}
#p-pp3d .pp-view:fullscreen{border-radius:0;height:100vh}
#p-pp3d .pp-tags{position:absolute;inset:0;pointer-events:none}
#p-pp3d .pp-tag{position:absolute;transform:translate(-50%,-100%);background:#0B1F4D;color:#fff;font-size:12.5px;font-weight:600;padding:4px 8px;border-radius:7px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25)}
#p-pp3d .pp-tag.ok{background:#1F8A4C}
#p-pp3d .pp-tag::after{content:"";position:absolute;left:50%;bottom:-5px;margin-left:-5px;border:5px solid transparent;border-bottom:0;border-top-color:inherit}
#p-pp3d .pp-tag.ok::after{border-top-color:#1F8A4C}#p-pp3d .pp-tag::after{border-top-color:#0B1F4D}
#p-pp3d .pp-hint{position:absolute;left:12px;bottom:10px;font-size:12.5px;color:#334155;background:rgba(255,255,255,.85);padding:4px 9px;border-radius:8px;pointer-events:none}
html[data-theme=dark] #p-pp3d .pp-hint{background:rgba(15,23,42,.8);color:#cbd5e1}
@media(max-width:600px){#p-pp3d .pp-legend{display:none!important}#p-pp3d .pp-view{height:62vh}}
#p-pp3d .pp-legend{position:absolute;right:10px;top:10px;display:grid;gap:4px;font-size:12px;background:rgba(255,255,255,.88);padding:7px 10px;border-radius:9px;pointer-events:none;color:#0F1B2D}
html[data-theme=dark] #p-pp3d .pp-legend{background:rgba(15,23,42,.85);color:#e2e8f0}
#p-pp3d .pp-legend span{display:flex;align-items:center;gap:7px}#p-pp3d .pp-legend i{width:16px;height:5px;border-radius:3px}
#p-pp3d .pp-side{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);overflow:hidden}
#p-pp3d .pp-tabs{display:flex;border-bottom:1px solid var(--rule)}
#p-pp3d .pp-tabs button{flex:1;min-height:44px;border:0;background:none;color:var(--muted);font:inherit;font-size:14.5px;font-weight:600;cursor:pointer;border-bottom:2px solid transparent}
#p-pp3d .pp-tabs button[aria-selected=true]{color:var(--accent);border-bottom-color:var(--accent)}
#p-pp3d .pp-pane{padding:14px 16px;max-height:min(66vh,570px);overflow:auto}
#p-pp3d .pp-pane h3{margin:0 0 2px;font-size:18px}#p-pp3d .pp-pane .tg{color:var(--muted);font-size:13.5px;margin-bottom:10px}
#p-pp3d .pp-pane p{margin:0 0 10px;line-height:1.5;font-size:14.5px}
#p-pp3d .pp-lock{border:1px dashed var(--rule-strong);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--muted)}
#p-pp3d .pp-lock button,#p-pp3d .pp-btn{margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--accent);color:var(--on-accent);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
#p-pp3d .pp-rl{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#p-pp3d .pp-rl button{width:100%;text-align:left;border:1px solid var(--rule);background:var(--paper);border-radius:10px;padding:9px 11px;font:inherit;color:var(--ink);cursor:pointer;display:grid;grid-template-columns:24px 1fr;gap:4px 8px}
#p-pp3d .pp-rl button[aria-pressed=true]{border-color:var(--accent);background:var(--accent-soft)}
#p-pp3d .pp-rl b{font-size:14px;line-height:1.35}#p-pp3d .pp-rl .n{font-weight:700;color:var(--accent);font-size:14px}
#p-pp3d .pp-rl small{grid-column:2;color:var(--muted);font-size:13px;line-height:1.45}
#p-pp3d .pp-rl .lk{color:var(--muted)}
#p-pp3d .pp-fail{padding:30px;text-align:center;color:var(--muted)}
`; document.head.appendChild(st); }

const LAYERS = [['sup', 'Supports', '#E0A526'], ['seal', 'Seal plan 53A', '#16A34A'], ['str', 'Drum & rack', '#7B8794'], ['marks', 'Rule marks', '#0B1F4D'], ['flow', 'Flow', '#3B82C4']];
P.innerHTML = `<div class="phead"><div><h1>Pump piping in 3D</h1><p>A typical duty and standby (A/B) pump arrangement: suction from a drum, discharge to the pipe rack, supports and an API 682 Plan 53A seal system. Tap any part to see what it is and why it is there.</p></div></div>
<div class="pp-note">Typical arrangement for learning. Sizes, distances and seal plans change with the pump vendor, project specification and code edition.</div>
<div class="pp-bar">${LAYERS.map(([k, n, c]) => `<button class="pp-chip" data-layer="${k}" aria-pressed="${k !== 'marks'}"><i style="background:${c}"></i>${n}</button>`).join('')}
<span class="pp-sep"></span><span class="pp-seg" role="group" aria-label="Duty pump"><button data-duty="A" aria-pressed="true">Pump A runs</button><button data-duty="B" aria-pressed="false">Pump B runs</button></span></div>
<div class="pp-bar"><span class="pp-seg" role="group" aria-label="View">${[['iso', '3D view'], ['plan', 'Plan'], ['front', 'Front'], ['side', 'Side'], ['suc', 'Suction'], ['dis', 'Discharge'], ['seal', 'Seal plan']].map(([k, n], i) => `<button data-view="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span>
<span class="pp-sep"></span><button class="pp-chip" data-fs aria-pressed="false">Full screen</button></div>
<div class="pp-wrap"><div class="pp-view" id="ppView"><div class="pp-tags" id="ppTags"></div>
<div class="pp-legend"><span><i style="background:#3B82C4"></i>Suction</span><span><i style="background:#E07B24"></i>Discharge</span><span><i style="background:#16A34A"></i>Seal plan 53A</span><span><i style="background:#E0A526"></i>Supports</span></div>
<div class="pp-hint">Drag to turn · scroll or pinch to zoom · tap a part</div></div>
<div class="pp-side"><div class="pp-tabs" role="tablist"><button role="tab" data-tab="part" aria-selected="true">Part</button><button role="tab" data-tab="rules" aria-selected="false">Layout rules</button></div>
<div class="pp-pane" id="ppPart"></div><div class="pp-pane" id="ppRules" hidden></div></div></div>`;

const view = P.querySelector('#ppView'), tagsEl = P.querySelector('#ppTags'), partEl = P.querySelector('#ppPart'), rulesEl = P.querySelector('#ppRules');
let selPart = null, selRule = -1;

function unlock() { if (PRO) PRO.gate('Pump piping in 3D'); else if (window.openProSheet) window.openProSheet({title: 'Pump piping in 3D'}); }
function info() {
  if (!selPart) { partEl.innerHTML = `<h3>Tap a part</h3><p class="tg">Valves, strainers, reducers, supports and the seal plan are all clickable.</p><p>Use <b>Layout rules</b> to see the rules this arrangement follows. Each rule highlights the parts it applies to.</p>`; return; }
  const [n, t, w] = PARTS[selPart];
  partEl.innerHTML = `<h3>${esc(n)}</h3><div class="tg">${esc(t)}</div>` + (isPro() ? `<p>${esc(w)}</p>` : `<div class="pp-lock">Why it is there, and how it is laid out, is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>`);
}
function rulesList() {
  const pro = isPro();
  rulesEl.innerHTML = `<p class="tg" style="color:var(--muted);font-size:13.5px;margin:0 0 10px">Tap a rule to highlight it in the model.${pro ? '' : ` First ${FREE_RULES} are free.`}</p><ol class="pp-rl">` + RULES.map((r, i) => {
    const open = pro || i < FREE_RULES;
    return `<li><button type="button" data-rule="${i}" aria-pressed="${i === selRule}"><span class="n">${i + 1}</span><b>${esc(r[0])}</b>${open ? `<small>${esc(r[1])}</small>` : `<small class="lk">Pipe Ref Pro</small>`}</button></li>`;
  }).join('') + '</ol>' + (pro ? '' : `<button class="pp-btn" type="button" data-unlock>Unlock all ${RULES.length} rules</button>`);
}
info(); rulesList();

/* ------------------------------------------------------------------ scene */
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { view.innerHTML = '<div class="pp-fail">3D needs WebGL, which this browser has turned off.</div>'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(8, 14, 10); scene.add(sun);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, .5));
const camera = new THREE.PerspectiveCamera(40, 1, .1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 2.5; controls.maxDistance = 60;

const G = {pipe: new THREE.Group(), sup: new THREE.Group(), seal: new THREE.Group(), str: new THREE.Group(), marks: new THREE.Group(), flow: new THREE.Group()};
Object.values(G).forEach(g => scene.add(g));

const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .35, roughness: o.r ?? .5, ...(o.t ? {transparent: true, opacity: o.t} : {})});
const MAT = {
  suc: M(0x3B82C4), dis: M(0xE07B24), valve: M(0x2F3B4C, {m: .5}), wheel: M(0xC0392B, {m: .2}), flange: M(0x56677d, {m: .5}),
  pump: M(0x2D6A9F, {m: .4}), motor: M(0x5B7189, {m: .4}), guard: M(0xF2C230, {m: .1}), steel: M(0x7B8794, {m: .5, r: .45}),
  sup: M(0xE0A526, {m: .2}), conc: M(0xB9B4AA, {m: 0, r: .9}), drum: M(0xC9D1DB, {m: .3, r: .4}), seal: M(0x16A34A, {m: .3}),
  pot: M(0xE8EEF3, {m: .4, r: .3}), other: M(0x9AA5B1, {m: .3}), dial: M(0xFFFFFF, {m: 0, r: .3}), glass: M(0x7dd3fc, {m: 0, r: .1, t: .7}),
};
const HI = new THREE.MeshStandardMaterial({color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: .55, metalness: .2, roughness: .4});

const UP = new THREE.Vector3(0, 1, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function add(geo, mat, part, grp = 'pipe') { const m = new THREE.Mesh(geo, mat); m.userData.part = part; G[grp].add(m); return m; }
/* cylinder between two points */
function cyl(a, b, r, mat, part, grp, seg = 20) {
  const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return;
  const m = add(new THREE.CylinderGeometry(r, r, L, seg), mat, part, grp);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
}
function cone(a, b, r0, r1, mat, part, grp) { const d = b.clone().sub(a), L = d.length();
  const m = add(new THREE.CylinderGeometry(r1, r0, L, 24), mat, part, grp); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
function box(c, sx, sy, sz, mat, part, grp) { const m = add(new THREE.BoxGeometry(sx, sy, sz), mat, part, grp); m.position.copy(c); return m; }
/* 90° long-radius elbow at corner p, coming in along a and leaving along b */
function elbow(p, a, b, R, r, mat, part, grp) {
  const C = p.clone().addScaledVector(a, -R).addScaledVector(b, R);
  const X = b.clone().negate(), Y = a.clone(), Z = X.clone().cross(Y);
  const m = add(new THREE.TorusGeometry(R, r, 14, 18, Math.PI / 2), mat, part, grp);
  m.matrixAutoUpdate = false; m.matrix.makeBasis(X, Y, Z).setPosition(C); return m;
}
/* pipe run through points with an elbow at every corner */
function run(pts, od, mat, part, grp = 'pipe', Rf = 1.5) {
  const r = od / 2, R = Rf * od * 1.4;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i].clone(), b = pts[i + 1].clone(), d = b.clone().sub(a).normalize();
    if (i > 0) a.addScaledVector(d, R);
    if (i < pts.length - 2) b.addScaledVector(d, -R);
    cyl(a, b, r, mat, part, grp);
    if (i < pts.length - 2) elbow(pts[i + 1], d, pts[i + 2].clone().sub(pts[i + 1]).normalize(), R, r, mat, part, grp);
  }
}
function flange(p, dir, od, part, grp) { const fr = od * .78 + .05; cyl(p.clone().addScaledVector(dir, -.022), p.clone().addScaledVector(dir, .022), fr, MAT.flange, part, grp, 24); }
/* gate valve centred at c along dir, stem along s */
function gate(c, dir, od, s, L, part, mat = MAT.valve) {
  const a = c.clone().addScaledVector(dir, -L / 2), b = c.clone().addScaledVector(dir, L / 2);
  cyl(a, b, od * .62, mat, part); flange(a, dir, od, part); flange(b, dir, od, part);
  const bonnetTop = c.clone().addScaledVector(s, od * 2.2 + .12);
  cone(c, c.clone().addScaledVector(s, od * 1.3), od * .7, od * .38, mat, part);
  cyl(c.clone().addScaledVector(s, od * 1.3), bonnetTop, od * .36, mat, part);
  cyl(bonnetTop, bonnetTop.clone().addScaledVector(s, .18), .015, MAT.flange, part);
  const hw = add(new THREE.TorusGeometry(od * .9 + .05, .014, 8, 28), MAT.wheel, part); hw.position.copy(bonnetTop).addScaledVector(s, .14); hw.quaternion.setFromUnitVectors(v3(0, 0, 1), s);
  return bonnetTop.clone().addScaledVector(s, .14);
}
function check(c, dir, od, L, part) { const a = c.clone().addScaledVector(dir, -L / 2), b = c.clone().addScaledVector(dir, L / 2);
  cyl(a, b, od * .66, MAT.valve, part); flange(a, dir, od, part); flange(b, dir, od, part);
  const side = dir.y ? v3(0, 0, 1) : UP; const bb = box(c.clone().addScaledVector(side, od * .55), dir.y ? od * 1.1 : od * 1.2, dir.y ? L * .55 : od * .5, dir.y ? od * .5 : L * .55, MAT.valve, part);
  if (!dir.y) bb.rotation.y = Math.atan2(dir.x, dir.z); }
function gauge(p, dir, part, grp = 'pipe') { const e = p.clone().addScaledVector(dir, .16); cyl(p, e, .012, MAT.flange, part, grp, 10);
  const d = add(new THREE.CylinderGeometry(.06, .06, .035, 24), MAT.dial, part, grp); d.position.copy(e).addScaledVector(dir, .05);
  d.quaternion.setFromUnitVectors(UP, dir.y ? v3(0, 0, 1) : v3(dir.x, 0, dir.z).normalize()); }
/* eccentric reducer along +z from z0 to z1, big radius R0 to small r1, flat on top */
function eccRed(x, y, z0, z1, R0, r1, part) {
  const g = new THREE.CylinderGeometry(r1, R0, z1 - z0, 28, 1).rotateX(Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setY(i, p.getY(i) + (R0 - r1));
  g.computeVertexNormals(); const m = add(g, MAT.suc, part); m.position.set(x, y, (z0 + z1) / 2);
}
/* small tubing along a path with rounded corners */
function tube(pts, r, mat, part, grp = 'seal') {
  const path = new THREE.CurvePath(), rc = .06;
  let prev = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (i < pts.length - 1) { const a = p.clone().sub(prev).normalize(), b = pts[i + 1].clone().sub(p).normalize();
      const p1 = p.clone().addScaledVector(a, -rc), p2 = p.clone().addScaledVector(b, rc);
      path.add(new THREE.LineCurve3(prev, p1)); path.add(new THREE.QuadraticBezierCurve3(p1, p, p2)); prev = p2; }
    else path.add(new THREE.LineCurve3(prev, p));
  }
  add(new THREE.TubeGeometry(path, Math.max(24, pts.length * 20), r, 8, false), mat, part, grp);
}
function shoe(p, w = .35) { box(v3(p.x, p.y, p.z), .12, .1, .12, MAT.sup, 'shoe', 'sup'); }

/* ------------------------------------------------------------------ model */
const OD8 = .219, OD6 = .168, OD4 = .114, YC = .75, XA = -2, XB = 2, ZT = -4.5;
const SUCTION = [], DISCH = {}, SEAL = {}, MARK = {};

// ground
const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({color: 0xcfcabf, roughness: 1, metalness: 0}));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.002; scene.add(ground);
const grid = new THREE.GridHelper(60, 60, 0xb5afa3, 0xbfb9ad); grid.position.y = .001; scene.add(grid);

// drum and its table
const DZ = -8, DY = 6.2, DR = 1.0;
const drum = add(new THREE.CylinderGeometry(DR, DR, 5, 40), MAT.drum, 'drum', 'str'); drum.rotation.z = Math.PI / 2; drum.position.set(0, DY, DZ);
for (const s of [-1, 1]) { const h = add(new THREE.SphereGeometry(DR, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT.drum, 'drum', 'str'); h.scale.set(1, .5, 1); h.rotation.z = -s * Math.PI / 2; h.position.set(s * 2.5, DY, DZ); }
for (const x of [-1.5, 1.5]) box(v3(x, 5.13, DZ), .25, .26, 1.6, MAT.steel, 'vstr', 'str');
for (const x of [-2.1, 2.1]) for (const z of [DZ - 1.2, DZ + 1.2]) box(v3(x, 2.5, z), .2, 5, .2, MAT.steel, 'vstr', 'str');
for (const z of [DZ - 1.2, DZ + 1.2]) box(v3(0, 4.93, z), 4.4, .14, .18, MAT.steel, 'vstr', 'str');
for (const x of [-1.5, 1.5]) box(v3(x, 4.93, DZ), .18, .14, 2.6, MAT.steel, 'vstr', 'str');
box(v3(0, 3.0, DZ + 1.2), 4.2, .14, .16, MAT.steel, 'vstr', 'str');
for (const x of [-2.1, 2.1]) for (const z of [DZ - 1.2, DZ + 1.2]) box(v3(x, .1, z), .5, .2, .5, MAT.conc, 'vstr', 'str');

// drum outlet nozzle and suction main
cyl(v3(0, DY - DR + .05, DZ), v3(0, 4.97, DZ), OD8 / 2, MAT.suc, 'nozzle'); flange(v3(0, 4.97, DZ), UP, OD8, 'nozzle');
flange(v3(0, 4.92, DZ), UP, OD8, 'smain');
const sMain = [v3(0, 4.92, DZ), v3(0, YC, DZ), v3(0, YC, ZT)];
run(sMain, OD8, MAT.suc, 'smain'); SUCTION.push(sMain);
// suction tee
cyl(v3(-.2, YC, ZT), v3(.2, YC, ZT), OD8 / 2 + .008, MAT.suc, 'stee');
// guide on drop + dummy leg + base support
box(v3(0, 3.0, DZ + .63), .14, .14, 1.0, MAT.sup, 'guide', 'sup');
for (const s of [-1, 1]) box(v3(s * .15, 3.0, DZ + .02), .04, .16, .2, MAT.sup, 'guide', 'sup');
cyl(v3(0, YC - .2, DZ - .02), v3(0, .06, DZ - .02), OD6 / 2, MAT.sup, 'dleg', 'sup'); box(v3(0, .03, DZ - .02), .35, .06, .35, MAT.sup, 'dleg', 'sup');
box(v3(0, .3, ZT - 1.4), .5, .6, .5, MAT.conc, 'bsup', 'sup'); box(v3(0, (YC - OD8 / 2 + .6) / 2, ZT - 1.4), .14, YC - OD8 / 2 - .6, .2, MAT.sup, 'bsup', 'sup');

// two pumps, mirror image
for (const [X, tag] of [[XA, 'A'], [XB, 'B']]) {
  const s = Math.sign(X); // outboard direction
  // suction branch from tee to pump
  const br = [v3(0, YC, ZT), v3(X, YC, ZT), v3(X, YC, -3.95)];
  run(br, OD8, MAT.suc, 'sbr');
  const svTop = gate(v3(X, YC, -3.78), v3(0, 0, 1), OD8, UP, .32, 'sv');
  cyl(v3(X, YC, -3.62), v3(X, YC, -3.05), OD8 / 2, MAT.suc, 'sbr');
  // T-type strainer
  cyl(v3(X, YC, -3.05), v3(X, YC, -2.55), OD8 / 2 + .03, MAT.valve, 'str'); flange(v3(X, YC, -3.05), v3(0, 0, 1), OD8, 'str'); flange(v3(X, YC, -2.55), v3(0, 0, 1), OD8, 'str');
  cyl(v3(X, YC, -2.8), v3(X, YC - .42, -2.8), OD8 / 2 + .02, MAT.valve, 'str'); cyl(v3(X, YC - .42, -2.8), v3(X, YC - .46, -2.8), OD8 * .78 + .05, MAT.flange, 'str');
  cyl(v3(X, YC, -2.55), v3(X, YC, -1.78), OD8 / 2, MAT.suc, 'sbr');
  gauge(v3(X, YC + OD8 / 2, -2.2), UP, 'spg');
  // adjustable support
  box(v3(X, .28, -2.05), .4, .56 - .0, .4, MAT.conc, 'asup', 'sup'); cyl(v3(X, .56, -2.05), v3(X, YC - OD8 / 2, -2.05), .03, MAT.sup, 'asup', 'sup'); box(v3(X, YC - OD8 / 2 - .015, -2.05), .2, .03, .2, MAT.sup, 'asup', 'sup');
  // eccentric reducer 8x6 (flat top), straight run
  const yS = YC + OD8 / 2 - OD6 / 2; // flat on top: small bore centre is lower
  eccRed(X, YC, -1.78, -1.5, OD8 / 2, OD6 / 2, 'ecc');
  cyl(v3(X, yS, -1.5), v3(X, yS, -.47), OD6 / 2, MAT.suc, 'srun'); flange(v3(X, yS, -.47), v3(0, 0, 1), OD6, 'srun');
  SUCTION.push([v3(0, YC, ZT), v3(X, YC, ZT), v3(X, YC, -1.6), v3(X, yS, -1.4), v3(X, yS, -.45)]);
  // pump (shaft along z, suction faces -z, top discharge)
  const pc = v3(X, yS, 0);
  box(v3(X, .1, .85), 1.5, .2, 3.2, MAT.conc, 'base'); box(v3(X, .27, .85), 1.2, .14, 3.0, MAT.steel, 'base');
  const vol = add(new THREE.CylinderGeometry(.42, .42, .36, 36), MAT.pump, 'pump'); vol.rotation.x = Math.PI / 2; vol.position.copy(pc);
  cyl(v3(X, yS, -.18), v3(X, yS, -.45), OD6 / 2 + .01, MAT.pump, 'pump'); flange(v3(X, yS, -.45), v3(0, 0, 1), OD6, 'pump');
  for (const sx of [-.42, .42]) box(v3(X + sx, (yS + .34) / 2, 0), .14, yS - .34, .22, MAT.pump, 'pump');
  cyl(v3(X, yS + .3, 0), v3(X, 1.2, 0), OD4 / 2 + .01, MAT.pump, 'pump'); flange(v3(X, 1.2, 0), UP, OD4, 'pump');
  cyl(v3(X, yS, .18), v3(X, yS, .38), .2, MAT.seal, 'seal');
  cyl(v3(X, yS, .38), v3(X, yS, .95), .16, MAT.pump, 'pump'); box(v3(X, (yS + .34) / 2, .7), .3, yS - .34, .3, MAT.pump, 'pump');
  const cg = box(v3(X, yS, 1.1), .32, .3, .3, MAT.guard, 'cpl'); cg.userData.spin = tag;
  const mot = add(new THREE.CylinderGeometry(.33, .33, .95, 32), MAT.motor, 'motor'); mot.rotation.x = Math.PI / 2; mot.position.set(X, yS, 1.73);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; box(v3(X + Math.cos(a) * .34, yS + Math.sin(a) * .34, 1.73), .03, .03, .85, MAT.motor, 'motor'); }
  box(v3(X, (yS + .34) / 2 - .05, 1.73), .5, yS - .44, .7, MAT.motor, 'motor');
  // discharge stack: expander 4x6, check, gate (stem outboard), up to 2.6 then to header
  cone(v3(X, 1.2, 0), v3(X, 1.34, 0), OD4 / 2, OD6 / 2, MAT.dis, 'dexp'); flange(v3(X, 1.34, 0), UP, OD6, 'dexp');
  gauge(v3(X, 1.26, OD4 / 2 + .01), v3(0, 0, 1), 'dpg');
  check(v3(X, 1.5, 0), UP, OD6, .32, 'chk');
  const dvTop = gate(v3(X, 1.82, 0), UP, OD6, v3(s, 0, 0), .3, 'dv');
  const dbr = [v3(X, 1.97, 0), v3(X, 2.6, 0), v3(0, 2.6, 0)]; run(dbr, OD6, MAT.dis, 'dbr');
  DISCH[tag] = [v3(X, 1.2, 0), v3(X, 2.6, 0), v3(0, 2.6, 0)];
  // T-post near the pump under the branch
  const xp = X * .55; cyl(v3(xp, 0, 0), v3(xp, 2.6 - OD6 / 2 - .1, 0), .07, MAT.sup, 'tpost', 'sup'); box(v3(xp, 2.6 - OD6 / 2 - .1, 0), .25, .04, .5, MAT.sup, 'tpost', 'sup'); box(v3(xp, 2.6 - OD6 / 2 - .05, 0), .12, .1, .14, MAT.sup, 'tpost', 'sup'); box(v3(xp, .03, 0), .35, .06, .35, MAT.sup, 'tpost', 'sup');
  // seal plan 53A
  const xpot = X + s * .95, zs = .28;
  cyl(v3(xpot, 0, zs), v3(xpot, 1.55, zs), .03, MAT.steel, 'pot', 'seal'); box(v3(xpot, .02, zs), .3, .04, .3, MAT.steel, 'pot', 'seal');
  const pot = add(new THREE.CylinderGeometry(.12, .12, .7, 28), MAT.pot, 'pot', 'seal'); pot.position.set(xpot, 1.95, zs);
  for (const y of [1.6, 2.3]) { const c = add(new THREE.SphereGeometry(.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.pot, 'pot', 'seal'); c.scale.y = .4; c.position.set(xpot, y, zs); if (y < 2) c.rotation.x = Math.PI; }
  box(v3(xpot + s * .14, 1.95, zs), .03, .5, .05, MAT.glass, 'lg', 'seal'); box(v3(xpot + s * .14, 1.95, zs), .045, .56, .02, MAT.flange, 'lg', 'seal');
  gauge(v3(xpot, 2.2, zs + .12), v3(0, 0, 1), 'ppg', 'seal');
  tube([v3(xpot, 1.56, zs), v3(xpot, .52, zs), v3(X + s * .17, .52, zs), v3(X + s * .12, yS - .12, zs)], .013, MAT.seal, 'sup53');
  tube([v3(X + s * .1, yS + .15, zs), v3(X + s * .1, yS + .3, zs), v3(xpot - s * .12, 2.1, zs)], .013, MAT.seal, 'ret53');
  tube([v3(xpot, 2.34, zs), v3(xpot, 2.75, zs), v3(xpot, 2.75, zs + .8)], .011, MAT.seal, 'n2');
  box(v3(xpot, 2.75, zs + .5), .09, .09, .12, MAT.valve, 'n2', 'seal');
  SEAL[tag] = [[v3(xpot, 1.56, zs), v3(xpot, .52, zs), v3(X + s * .17, .52, zs), v3(X + s * .12, yS - .12, zs)], [v3(X + s * .1, yS + .15, zs), v3(X + s * .1, yS + .3, zs), v3(xpot - s * .12, 2.1, zs)]];
  MARK['hw' + tag] = svTop; MARK['dv' + tag] = dvTop; MARK['pot' + tag] = v3(xpot, 2.45, zs); MARK['chk' + tag] = v3(X, 1.5, .18);
  MARK['ecc' + tag] = v3(X, YC + OD8 / 2 + .05, -1.64); MARK['srun' + tag] = [v3(X, yS + OD6 / 2 + .04, -1.5), v3(X, yS + OD6 / 2 + .04, -.47)];
}
// discharge header, riser, rack
cyl(v3(0, 2.6, -.16), v3(0, 2.6, .16), OD6 / 2 + .006, MAT.dis, 'dhdr');
const hdr = [v3(0, 2.6, 0), v3(0, 2.6, 3.4), v3(0, 7.25, 3.4), v3(0, 7.25, 6), v3(12, 7.25, 6)];
run(hdr, OD6, MAT.dis, 'dhdr');
cyl(v3(0, 2.6 - OD6 / 2 - .1, 1.7), v3(0, 0, 1.7), .07, MAT.sup, 'tpost', 'sup'); box(v3(0, 2.6 - OD6 / 2 - .1, 1.7), .5, .04, .25, MAT.sup, 'tpost', 'sup'); box(v3(0, 2.6 - OD6 / 2 - .05, 1.7), .14, .1, .12, MAT.sup, 'tpost', 'sup'); box(v3(0, .03, 1.7), .35, .06, .35, MAT.sup, 'tpost', 'sup');
// rack: portals at x = 0, 6, 12; columns at z = 4 and 8
for (const x of [0, 6, 12]) { for (const z of [4, 8]) { box(v3(x, 3.6, z), .22, 7.2, .22, MAT.steel, 'rack', 'str'); box(v3(x, .1, z), .6, .2, .6, MAT.conc, 'rack', 'str'); }
  box(v3(x, 7.0, 6), .2, .16, 4.3, MAT.steel, 'rack', 'str'); box(v3(x, 4.6, 6), .2, .16, 4.3, MAT.steel, 'rack', 'str'); }
for (const z of [4, 8]) box(v3(6, 7.0, z), 12.2, .14, .14, MAT.steel, 'rack', 'str');
for (const z of [4.6, 5.3, 6.8, 7.4]) cyl(v3(-3, 7.08 + .1 + .08, z), v3(14, 7.08 + .1 + .08, z), z > 7 ? .1 : .07, MAT.other, 'others', 'str');
for (const x of [6, 12]) shoe(v3(x, 7.25 - OD6 / 2 - .05, 6));
shoe(v3(0, 7.25 - OD6 / 2 - .05, 5.0));
box(v3(0, 5.2, 3.75), .14, .14, .55, MAT.sup, 'rguide', 'sup'); for (const s of [-1, 1]) box(v3(s * .13, 5.2, 3.4), .04, .16, .22, MAT.sup, 'rguide', 'sup');
MARK.npsh = [v3(-3.4, DY - DR, DZ), v3(-3.4, YC, DZ)];

/* ------------------------------------------------------------------ flow */
const dots = [];
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L; }
function at(pts, d) { for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); if (d <= l) return pts[i - 1].clone().lerp(pts[i], d / l); d -= l; } return pts[pts.length - 1].clone(); }
const dotGeo = new THREE.SphereGeometry(1, 10, 8);
const DMk = c => new THREE.MeshBasicMaterial({color: c, depthTest: false, transparent: true, opacity: .95});
const DM = {suc: DMk(0xffffff), dis: DMk(0xfff7ed), seal: DMk(0xdcfce7)};
function stream(pts, r, mat, gap, key) { const L = polyLen(pts), n = Math.max(2, Math.floor(L / gap));
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(dotGeo, mat); m.scale.setScalar(r); m.renderOrder = 5; G.flow.add(m); dots.push({m, pts, L, o: i / n, key}); } }
function buildFlow(duty) {
  dots.splice(0).forEach(d => G.flow.remove(d.m));
  stream(SUCTION[0], .055, DM.suc, .45, 'main');
  stream(SUCTION[duty === 'A' ? 1 : 2], .05, DM.suc, .42, 'br');
  stream(DISCH[duty], .045, DM.dis, .38, 'd');
  stream(hdr, .045, DM.dis, .5, 'h');
  for (const t of ['A', 'B']) { if (t !== duty) continue; stream(SEAL[t][0], .022, DM.seal, .18, 's'); stream(SEAL[t][1], .022, DM.seal, .18, 's'); }
}

/* ------------------------------------------------------------------ marks (HTML tags) */
const TAGS = [];
function tag(p, text, ok, key) { const el = document.createElement('div'); el.className = 'pp-tag' + (ok ? ' ok' : ''); el.textContent = text; tagsEl.appendChild(el); TAGS.push({p, el, key}); }
function dimLine(a, b, key) { const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({color: 0x0B1F4D})); l.userData.key = key; G.marks.add(l);
  for (const p of [a, b]) { const t = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), new THREE.MeshBasicMaterial({color: 0x0B1F4D})); t.position.copy(p); t.userData.key = key; G.marks.add(t); } }
for (const t of ['A', 'B']) {
  tag(MARK['ecc' + t], 'Flat side up', true, 'ecc'); dimLine(...MARK['srun' + t], 'srun');
  tag(MARK['srun' + t][0].clone().lerp(MARK['srun' + t][1], .5).add(v3(0, .08, 0)), 'Straight run ≈ 6D', true, 'srun');
  tag(MARK['dv' + t], 'Handwheel ≈ 1.8 m', true, 'hw'); tag(MARK['hw' + t], 'Handwheel ≈ 1.3 m', true, 'hw');
  tag(MARK['chk' + t], 'Check before gate', true, 'chk'); tag(MARK['pot' + t], 'Pot ≈ 1.2 m above seal', true, 'pot');
}
dimLine(...MARK.npsh, 'npsh'); tag(MARK.npsh[0].clone().lerp(MARK.npsh[1], .5), 'Static head ≈ 4.5 m', true, 'npsh');
tag(v3(12, 7.6, 6), 'To unit', false, 'always'); tag(v3(0, 7.55, DZ), 'Suction drum', false, 'always');
tag(v3(XA, 2.0, .9), 'Pump A', false, 'always'); tag(v3(XB, 2.0, .9), 'Pump B', false, 'always');

/* ------------------------------------------------------------------ state, views, picking */
const st = {layers: {sup: true, seal: true, str: true, marks: false, flow: true}, duty: 'A', markKey: null};
const VIEWS = {iso: [[12.5, 7.5, -4.5], [0, 1.9, -1.8]], plan: [[0, 30, .2], [1.5, 0, -.5]], front: [[0, 2.3, -6.3], [0, 1.3, 0]], side: [[20, 4.2, -1], [0, 3.4, -1]],
  suc: [[5.5, 3.2, -6.5], [-1, .8, -2.2]], dis: [[-6.8, 2.8, -3.2], [-2, 1.6, 0]], seal: [[-5.6, 2.1, -2.2], [-2.6, 1.25, .3]]};
let tween = null;
function go(k, now) { const [p, t] = VIEWS[k]; P.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  if (now) { camera.position.set(...p); controls.target.set(...t); controls.update(); return; }
  tween = {t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v3(...p), q1: v3(...t)}; wake(); }
function highlight(keys) {
  const set = new Set(keys || []);
  scene.traverse(o => { if (!o.isMesh || !o.userData.part) return; if (o.userData.m0 === undefined) o.userData.m0 = o.material; o.material = set.has(o.userData.part) ? HI : o.userData.m0; });
  wake();
}
function applyLayers() { for (const k of ['sup', 'seal', 'str', 'flow']) G[k].visible = st.layers[k]; G.marks.visible = st.layers.marks || !!st.markKey; wake(); }
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const hit = ray.intersectObjects([G.pipe, G.sup, G.seal, G.str].filter(g => g.visible), true).find(h => h.object.userData.part);
  selPart = hit ? hit.object.userData.part : null; selRule = -1; st.markKey = null; rulesList();
  highlight(selPart ? [selPart] : []); info(); setTab('part'); applyLayers();
});
function setTab(t) { P.querySelectorAll('.pp-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t)); partEl.hidden = t !== 'part'; rulesEl.hidden = t !== 'rules'; }
P.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-unlock')) return unlock();
  if (b.dataset.layer) { const k = b.dataset.layer; st.layers[k] = !st.layers[k]; b.setAttribute('aria-pressed', st.layers[k]); applyLayers(); }
  else if (b.dataset.duty) { st.duty = b.dataset.duty; P.querySelectorAll('[data-duty]').forEach(x => x.setAttribute('aria-pressed', x === b)); buildFlow(st.duty); wake(); }
  else if (b.dataset.view) go(b.dataset.view);
  else if (b.dataset.tab) setTab(b.dataset.tab);
  else if (b.dataset.rule !== undefined) { const i = +b.dataset.rule; if (!isPro() && i >= FREE_RULES) return unlock();
    selRule = selRule === i ? -1 : i; const r = RULES[i]; selPart = null; info();
    st.markKey = selRule < 0 ? null : r[4]; highlight(selRule < 0 ? [] : r[2]); if (selRule >= 0) go(r[3]); rulesList(); applyLayers(); }
  else if (b.hasAttribute('data-fs')) { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen().catch(() => {}); }
});

/* ------------------------------------------------------------------ loop */
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(view);
let raf = 0, visible = true, last = performance.now(), T = 0;
const spinners = []; G.pipe.traverse(o => { if (o.userData.spin) spinners.push(o); });
const tmp = new THREE.Vector3();
function frame(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
  if (tween) { const k = Math.min(1, (now - tween.t0) / 700), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); if (k >= 1) tween = null; }
  controls.update();
  if (st.layers.flow) for (const d of dots) { const sp = d.key === 's' ? .25 : .9; d.m.position.copy(at(d.pts, ((T * sp / d.L + d.o) % 1) * d.L)); }
  for (const s of spinners) if (s.userData.spin === st.duty) s.rotation.z += dt * 12;
  renderer.render(scene, camera);
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  for (const t of TAGS) {
    const show = t.key === 'always' || (st.markKey ? t.key === st.markKey : st.layers.marks);
    tmp.copy(t.p).project(camera);
    if (!show || tmp.z > 1) { t.el.style.display = 'none'; continue; }
    t.el.style.display = ''; t.el.style.left = ((tmp.x + 1) / 2 * w) + 'px'; t.el.style.top = ((1 - tmp.y) / 2 * h) + 'px';
  }
  G.marks.children.forEach(o => { o.visible = st.markKey ? o.userData.key === st.markKey : true; });
  if (visible && !document.hidden) raf = requestAnimationFrame(frame);
}
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
controls.addEventListener('change', wake);
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(view);
document.addEventListener('visibilitychange', wake);
buildFlow('A'); applyLayers(); go('iso', true); size(); wake();
