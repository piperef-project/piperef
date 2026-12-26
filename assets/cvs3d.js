/* Control valve stations in 3D: four typical arrangements of a control valve with its block valves, drains,
   reducers, bypass and supports, plus the access and removal space around it.
   Conceptual, for learning: sizes and distances are typical, not from any project. The model is Pro; free users see a picture.
   Built light: static parts are merged per material and the scene is drawn only when something changes. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const P = document.getElementById('p-cvs3d');
const V = '20261226a';
let PRO = null;
const FREE_PREVIEW = /[?&]free=1/.test(location.search) || location.hash === '#free';
const isPro = () => !FREE_PREVIEW && (!!window.__cvsPreviewPro || !!(PRO && PRO.active()));
import('./procore.js?v=' + V).then(m => { PRO = m; }).catch(() => {}).finally(() => boot());
document.addEventListener('pro-change', () => boot());
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ------------------------------------------------------------------ the four arrangements */
const ST = {
  side: ['Bypass beside', 'The most used layout: the bypass leaves the tees sideways, takes two bends each side and runs parallel to the control valve in the same horizontal plane. The bypass globe valve is at operating height and nothing passes over the actuator, so the control valve can be lifted straight out.'],
  vert: ['U-type with risers', 'The line drops down a riser, the control valve sits low in the horizontal leg and the line rises again; block valves are in the risers and the bypass runs across the top. Compact where lines come from a rack above. Keep the bypass clear of the space above the actuator and the bypass valve within reach.'],
  over: ['Bypass above', 'Used where plan space is tight: the bypass loops up over the station. The bypass globe valve sits in the riser at operating height, the overhead run stays above the removal space so the control valve can still be lifted out, and the high point is vented.'],
  none: ['No bypass', 'Block valves and drains only. Used where the process cannot be controlled by hand, where a spare control valve is installed, or where the client spec does not allow a bypass (for example some toxic or high-pressure services).'],
  twin: ['Two valves in parallel', 'Two control valves side by side, each with its own block valves and drains: for wide flow ranges (split range or large and small valve) or 2 × 100% duty and spare, so one can be maintained while the other runs.'],
};
const PARTS = {
  cv: ['Control valve', 'Usually a globe-style body, smaller than the line', 'Changes the flow in response to the control signal. It is often one or two sizes smaller than the line, so reducers sit on both sides. Install with the stem vertical and the flow arrow the right way.'],
  act: ['Actuator and positioner', 'Diaphragm or piston on top of the valve', 'Moves the valve stem. Keep space above for removal and on one side for the positioner, handwheel (if fitted) and air supply.'],
  blk: ['Block valves', 'Line-size gate or ball valves, upstream and downstream', 'Close both to isolate the control valve for maintenance while the plant keeps running on the bypass. Handwheels must be reachable from grade or the platform.'],
  drn: ['Drain (bleed) valves', 'Small bore, between each block valve and the control valve', 'Let you drain and depressurise the trapped section before the control valve is removed. On hazardous fluids they route to a closed drain.'],
  flg: ['Connecting flanges', 'Weld neck flanges on the pipe, bolted to the valve flanges', 'Every flanged valve is bolted between a pair of pipe flanges with a gasket. Their rating and facing come from the piping class and must match the valve. They let the valve be taken out without cutting the pipe.'],
  red: ['Reducers', 'Concentric, line size to valve size', 'Used when the control valve is smaller than the line. They sit right next to the valve flanges, inside the block valves.'],
  byp: ['Bypass line', 'Around the control valve', 'Lets the operator control flow by hand while the control valve is out of service. It is normally line size or the control valve size, as the P&ID says.'],
  bpv: ['Bypass globe valve', 'Globe valve for hand throttling', 'A globe valve because the operator throttles with it. It should be sized so it can pass about the same flow as the control valve.'],
  tee: ['Bypass tees', 'Branch points for the bypass', 'Placed close to the block valves so the dead legs on the bypass side stay short.'],
  sup: ['Supports', 'Either side of the control valve', 'Carry the pipe so the control valve can be unbolted and lifted out without the line dropping, and so the valve weight does not hang on the flanges. Adjustable supports help alignment.'],
  vent: ['High-point vent', 'At the top of the bypass loop', 'An overhead bypass makes a high point: a vent lets trapped gas out.'],
  acc: ['Operating and access space', 'Kept clear in front of the station', 'Operators need to reach the block valves, bypass valve and valve handwheel, read the position indicator and work on the positioner.'],
  rem: ['Removal space', 'Above the control valve', 'Kept clear so the actuator and valve can be lifted out, by hand or with a davit or crane.'],
  straight: ['Straight pipe', 'Before and after the station', 'Some valves and nearby flow meters need straight runs; follow the instrument and vendor data. Avoid placing the station right after an elbow where flow is disturbed.'],
  pipe: ['Process line', 'The line the control valve sits in', 'The station is usually at grade or on a platform near the equipment it serves, so it can be operated and maintained safely.'],
};

/* ------------------------------------------------------------------ html + css */
if (!document.getElementById('cvs-css')) { const st = document.createElement('style'); st.id = 'cvs-css'; st.textContent = `
#p-cvs3d .sp-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0}
#p-cvs3d .sp-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
@media(max-width:980px){#p-cvs3d .sp-wrap{grid-template-columns:1fr}}
#p-cvs3d .sp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
#p-cvs3d .sp-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--rule-strong,#cbd5e1);background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-cvs3d .sp-chip[aria-pressed=true]{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:var(--on-accent,#fff)}
#p-cvs3d .sp-chip i{width:10px;height:10px;border-radius:3px;display:inline-block}
#p-cvs3d .sp-seg{display:inline-flex;border:1px solid var(--rule-strong,#cbd5e1);border-radius:999px;overflow-x:auto;max-width:100%;scrollbar-width:none}
#p-cvs3d .sp-seg button{flex:none;white-space:nowrap;min-height:34px;padding:0 12px;border:0;background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer}
#p-cvs3d .sp-seg button[aria-pressed=true]{background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9);font-weight:650}
#p-cvs3d .sp-sep{flex:1}
#p-cvs3d .cv-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 10px}
#p-cvs3d .cv-st button{font:inherit;text-align:left;border:1px solid var(--rule,#dce3ee);background:var(--sheet,#fff);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink,#0f1b2d)}
#p-cvs3d .cv-st button b{display:block;font-size:14.5px}#p-cvs3d .cv-st button span{font-size:12.5px;color:var(--muted,#5b6b80)}
#p-cvs3d .cv-st button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff)}
#p-cvs3d .sp-view{position:relative;border:1px solid var(--rule,#dce3ee);border-radius:14px;overflow:hidden;background:linear-gradient(#e9eef5,#cfd6df);height:min(70vh,600px);min-height:360px;touch-action:none}
html[data-theme=dark] #p-cvs3d .sp-view{background:linear-gradient(#1b2433,#0f1622)}
#p-cvs3d .sp-view canvas{display:block;width:100%;height:100%;cursor:grab}
#p-cvs3d .sp-view:fullscreen{border-radius:0;height:100vh}
#p-cvs3d .sp-hint{position:absolute;left:12px;bottom:10px;font-size:12.5px;color:#334155;background:rgba(255,255,255,.85);padding:4px 9px;border-radius:8px;pointer-events:none}
html[data-theme=dark] #p-cvs3d .sp-hint{background:rgba(15,23,42,.8);color:#cbd5e1}
#p-cvs3d .sp-legend{position:absolute;right:10px;top:10px;display:grid;gap:4px;font-size:12px;background:rgba(255,255,255,.9);padding:7px 10px;border-radius:9px;pointer-events:none;color:#0F1B2D}
html[data-theme=dark] #p-cvs3d .sp-legend{background:rgba(15,23,42,.85);color:#e2e8f0}
#p-cvs3d .sp-legend span{display:flex;align-items:center;gap:7px}#p-cvs3d .sp-legend i{width:16px;height:8px;border-radius:3px}
#p-cvs3d .sp-side{border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;max-height:min(70vh,600px);overflow:auto}
#p-cvs3d .sp-side h3{margin:0 0 2px;font-size:18px}#p-cvs3d .sp-side .tg{color:var(--muted,#5b6b80);font-size:13.5px;margin-bottom:10px}
#p-cvs3d .sp-side p{margin:0 0 10px;line-height:1.5;font-size:14.5px}
#p-cvs3d .sp-lock{border:1px dashed var(--rule-strong,#cbd5e1);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--muted,#5b6b80)}
#p-cvs3d .sp-lock button{margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--accent,#1849A9);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
#p-cvs3d .sp-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
#p-cvs3d .sp-list button{border:1px solid var(--rule,#dce3ee);background:var(--paper,#f4f7fc);color:var(--ink,#0f1b2d);border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}
#p-cvs3d .sp-list button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9)}
#p-cvs3d .sp-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;cursor:pointer}
#p-cvs3d .sp-lockbox{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(11,31,77,.92);color:#fff;border-radius:14px;padding:14px 18px;display:grid;gap:6px;text-align:center;max-width:min(420px,90%);font-size:14px}
#p-cvs3d .sp-lockbox b{font-size:16px}#p-cvs3d .sp-lockbox button{justify-self:center;min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#FACC15;color:#0B1F4D;font:inherit;font-weight:700;cursor:pointer}
#p-cvs3d.sp-locked .sp-chip,#p-cvs3d.sp-locked .sp-seg button,#p-cvs3d.sp-locked .sp-list button,#p-cvs3d.sp-locked .cv-st button{opacity:.75}
#p-cvs3d.sp-locked .sp-hint,#p-cvs3d.sp-locked .sp-legend{display:none}
#p-cvs3d .cv-rules{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 18px}
#p-cvs3d .cv-rules h2{font-size:18px;margin:0 0 8px}#p-cvs3d .cv-rules ul{margin:0;padding-left:20px;display:grid;gap:6px;line-height:1.5;font-size:14.5px}
#p-cvs3d .sp-fail{padding:30px;text-align:center;color:var(--muted,#5b6b80)}
@media(max-width:600px){#p-cvs3d .sp-view{height:60vh}#p-cvs3d .sp-legend{display:none}}
`; document.head.appendChild(st); }

const LAYERS = [['piping', 'Piping', '#3B82C4'], ['valves', 'Valves', '#4b5563'], ['supports', 'Supports', '#2b4a7a'], ['zones', 'Access & removal space', '#22c55e'], ['flow', 'Show flow', '#f59e0b']];
const LIST = ['cv', 'act', 'blk', 'flg', 'drn', 'red', 'byp', 'bpv', 'tee', 'vent', 'sup', 'acc', 'rem', 'straight'];
P.innerHTML = `<div class="phead"><div><h1>Control valve stations in 3D</h1><p>Five typical ways to lay out a control valve station: bypass beside, U-type with risers, bypass above, no bypass, and two valves in parallel. See the block valves, drains, reducers, bypass, supports and the space needed to operate and remove the valve. Tap any part.</p></div></div>
<div class="sp-note"><b>For learning only.</b> A conceptual overview of typical control valve station layouts. It is not a design reference: the actual arrangement, sizes and clearances follow the P&amp;ID, the instrument and valve data, the project specification and client requirements.</div>
<div class="cv-st" role="group" aria-label="Station layout">${Object.entries(ST).map(([k, [n]], i) => `<button type="button" data-st="${k}" aria-pressed="${i ? 'false' : 'true'}"><b>${n}</b><span>${['Most used', 'Line from a rack above', 'Saves plan space', 'Isolation only', 'Wide range or spare'][i]}</span></button>`).join('')}</div>
<div class="sp-bar">${LAYERS.map(([k, n, c]) => `<button class="sp-chip" data-layer="${k}" aria-pressed="${k !== 'flow'}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
<div class="sp-bar"><span class="sp-seg" role="group" aria-label="View">${[['iso', '3D view'], ['front', 'Front'], ['plan', 'Plan'], ['end', 'End'], ['cv', 'Control valve']].map(([k, n], i) => `<button data-view="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span>
<span class="sp-sep"></span><button class="sp-chip" data-fs aria-pressed="false">Full screen</button></div>
<div class="sp-wrap"><div class="sp-view" id="cvView">
<div class="sp-legend"><span><i style="background:#3B82C4"></i>Process line</span><span><i style="background:#8b5cf6"></i>Bypass</span><span><i style="background:rgba(34,197,94,.45)"></i>Access space</span><span><i style="background:rgba(245,158,11,.45)"></i>Removal space</span></div>
<div class="sp-hint">Drag to turn · scroll or pinch to zoom · tap a part</div></div>
<aside class="sp-side" id="cvSide" aria-live="polite"></aside></div>
<section class="cv-rules"><h2>Layout rules of thumb</h2><ul>
<li>Follow the P&amp;ID exactly: the order is block valve, drain, reducer, control valve, reducer, drain, block valve, with the bypass tees outside the block valves.</li>
<li>Put the station at grade or on a platform near the equipment it controls, with the stem vertical and the flow arrow the right way.</li>
<li>Keep the block valves, bypass valve and any handwheel within reach of the operator, and leave space in front to work on the positioner.</li>
<li>Leave clear space above the actuator (or to one side) to lift the control valve out, and support the pipe on both sides so nothing drops when it is unbolted.</li>
<li>Drains go between each block valve and the control valve; on hazardous fluids they go to a closed drain.</li>
<li>Avoid pockets: a bypass above makes a high point (vent it); a bypass below makes a low point (drain it), which is why it is used least.</li>
<li>Check straight-run needs for the valve and any nearby flow meter, and keep the station out of walkways and escape routes.</li></ul></section>`;

const view = P.querySelector('#cvView'), side = P.querySelector('#cvSide');
let selPart = null, started = false, station = 'side';
function unlock() { if (PRO) PRO.gate('Control valve stations in 3D', 'The interactive 3D stations and part notes are part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Control valve stations in 3D'}); }
function info() {
  const list = `<ul class="sp-list">${LIST.filter(k => station !== 'none' || !['byp', 'bpv', 'tee', 'vent'].includes(k)).filter(k => station === 'over' || k !== 'vent').map(k => `<li><button type="button" data-part="${k}" aria-pressed="${k === selPart}">${esc(PARTS[k][0])}</button></li>`).join('')}</ul>`;
  const stx = `<h3>${esc(ST[station][0])}</h3><p class="tg">${esc(ST[station][1])}</p>`;
  if (!started) { side.innerHTML = `${stx}<div class="sp-lock">The interactive model is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>${list}`; return; }
  if (!selPart) { side.innerHTML = `${stx}<p style="font-size:13.5px;color:var(--muted)">Tap a part in the model, or pick one below.</p>${list}`; return; }
  const [n, t, w] = PARTS[selPart];
  side.innerHTML = `<h3>${esc(n)}</h3><div class="tg">${esc(t)}</div><p>${esc(w)}</p><p style="font-size:13px;color:var(--muted)">Layout: ${esc(ST[station][0])}</p>${list}`;
}
P.classList.add('sp-locked');
view.insertAdjacentHTML('beforeend', `<img class="sp-pic" src="assets/img/cvs3d-preview.jpg" alt="3D model of a control valve station with block valves, drains, reducers and a bypass" width="1160" height="681"><div class="sp-lockbox"><b>Interactive 3D is part of Pipe Ref Pro</b><span>Switch between four station layouts, turn the model and read every part.</span><button type="button" data-unlock>Unlock with Pro</button></div>`);
P.addEventListener('click', e => { if (started) return; const b = e.target.closest('button, .sp-pic'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); unlock(); }, true);
info();
function boot() { if (started) { info(); return; } if (!isPro()) { info(); return; }
  started = true; P.classList.remove('sp-locked'); view.querySelectorAll('.sp-pic,.sp-lockbox').forEach(e => e.remove()); info(); init3d(); }

function init3d() {
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { view.innerHTML = '<div class="sp-fail">3D needs WebGL, which this browser has turned off.</div>'; return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(8, 16, 12); scene.add(sun);
scene.add(new THREE.HemisphereLight(0xffffff, 0x7a7466, .5));
const camera = new THREE.PerspectiveCamera(38, 1, .05, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 1.5; controls.maxDistance = 40;

const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .3, roughness: o.r ?? .5, transparent: !!o.t, opacity: o.t || 1, depthWrite: !o.t, side: o.t ? THREE.DoubleSide : THREE.FrontSide});
const MAT = {pipe: M(0x3B82C4, {m: .4, r: .4}), byp: M(0x8b5cf6, {m: .35, r: .4}), valve: M(0x4b5563, {m: .5, r: .45}), cv: M(0x334155, {m: .5, r: .4}), act: M(0xE5E7EB, {m: .2, r: .45}), yoke: M(0x9aa3ad, {m: .6, r: .35}),
  wheel: M(0x22c55e, {m: .2, r: .45}), flange: M(0x9aa3ad, {m: .6, r: .35}), pflg: M(0x7f8a96, {m: .6, r: .35}), gsk: M(0x111827, {m: .1, r: .8}), bolt: M(0x52525b, {m: .7, r: .35}), sup: M(0x2b4a7a, {m: .4, r: .5}), conc: M(0x9a9a96, {m: 0, r: .95}), floor: M(0xb9b6ae, {m: 0, r: .95}), pos: M(0x2563EB, {m: .2, r: .45}),
  acc: M(0x22c55e, {t: .16, m: 0, r: 1}), rem: M(0xf59e0b, {t: .18, m: 0, r: 1})};
const HI = new THREE.MeshStandardMaterial({color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: .6, metalness: .2, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4});
const UP = new THREE.Vector3(0, 1, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ROOT = {}; for (const s of Object.keys(ST)) { ROOT[s] = {}; for (const k of ['piping', 'valves', 'supports', 'zones', 'flow']) { const g = new THREE.Group(); scene.add(g); ROOT[s][k] = g; } }
let G = null; // layer groups of the station being built
const add = (geo, mat, part, grp) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; G[grp].add(m); return m; };
function cyl(a, b, r, mat, part, grp = 'piping', seg = 18) { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return null;
  const m = add(new THREE.CylinderGeometry(r, r, L, seg), mat, part, grp); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
function cone(a, b, r0, r1, mat, part, grp = 'piping') { const d = b.clone().sub(a), L = d.length();
  const m = add(new THREE.CylinderGeometry(r1, r0, L, 20), mat, part, grp); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
function box(c, sx, sy, sz, mat, part, grp) { const m = add(new THREE.BoxGeometry(sx, sy, sz), mat, part, grp); m.position.copy(c); return m; }
function pipe(pts, od, mat, part, grp = 'piping') { const r = od / 2, R = od * 1.5;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i].clone(), b = pts[i + 1].clone(), d = b.clone().sub(a).normalize();
    if (i > 0) a.addScaledVector(d, R); if (i < pts.length - 2) b.addScaledVector(d, -R); cyl(a, b, r, mat, part, grp, 16);
    if (i < pts.length - 2) { const e = pts[i + 2].clone().sub(pts[i + 1]).normalize(), C = pts[i + 1].clone().addScaledVector(d, -R).addScaledVector(e, R);
      const X = e.clone().negate(), Y = d.clone(), Z = X.clone().cross(Y); const t = add(new THREE.TorusGeometry(R, r, 12, 14, Math.PI / 2), mat, part, grp); t.matrixAutoUpdate = false; t.matrix.makeBasis(X, Y, Z).setPosition(C); } } }
const flg = od => od * .82 + .05;
/* valve flange at p, then a gasket and the mating weld neck flange on the pipe side (out = direction away from the valve) */
function flange(p, out, od, part, grp = 'valves') { const F = flg(od);
  cyl(p.clone().addScaledVector(out, -.04), p, F, MAT.flange, part, grp, 22);
  cyl(p, p.clone().addScaledVector(out, .006), F * .78, MAT.gsk, 'flg', grp, 22);
  const q = p.clone().addScaledVector(out, .006); cyl(q, q.clone().addScaledVector(out, .04), F, MAT.pflg, 'flg', grp, 22);
  cone(q.clone().addScaledVector(out, .04), q.clone().addScaledVector(out, .04 + od * .55), od * .68, od / 2 + .002, MAT.pflg, 'flg', grp);
  for (let k = 0; k < 8; k++) { const a = (k + .5) * Math.PI / 4, u = Math.abs(out.y) > .5 ? v3(1, 0, 0) : v3(0, 1, 0), w = out.clone().cross(u).normalize(), r = F * .86, c = p.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r);
    cyl(c.clone().addScaledVector(out, -.055), c.clone().addScaledVector(out, .06), .008, MAT.bolt, 'flg', grp, 6); } }
function wheel(at, s, r, part) { const w = add(new THREE.TorusGeometry(r, .014, 8, 26), MAT.wheel, part, 'valves'); w.position.copy(at); w.quaternion.setFromUnitVectors(v3(0, 0, 1), s);
  const u = Math.abs(s.y) > .5 ? v3(1, 0, 0) : v3(0, 1, 0), w2 = s.clone().cross(u); cyl(at.clone().addScaledVector(u, -r), at.clone().addScaledVector(u, r), .008, MAT.wheel, part, 'valves', 6); cyl(at.clone().addScaledVector(w2, -r), at.clone().addScaledVector(w2, r), .008, MAT.wheel, part, 'valves', 6); }
/* gate (or globe) valve along dir with its stem along s */
function valve(c, dir, od, s, L, part, globe = false) { const a = c.clone().addScaledVector(dir, -L / 2), b = c.clone().addScaledVector(dir, L / 2);
  cyl(a, b, od * .6, MAT.valve, part, 'valves'); flange(a, dir.clone().negate(), od, part); flange(b, dir, od, part);
  if (globe) { const g = add(new THREE.SphereGeometry(od * .95, 18, 12), MAT.valve, part, 'valves'); g.position.copy(c); }
  const top = c.clone().addScaledVector(s, od * 1.9 + .12); cone(c, c.clone().addScaledVector(s, od * 1.1), od * .7, od * .35, MAT.valve, part, 'valves'); cyl(c.clone().addScaledVector(s, od * 1.1), top, od * .3, MAT.valve, part, 'valves');
  cyl(top, top.clone().addScaledVector(s, .12), .014, MAT.flange, part, 'valves', 8); wheel(top.clone().addScaledVector(s, .12), s, od * .9 + .06, part); }
/* control valve: globe body, bonnet, yoke, diaphragm actuator and positioner, stem vertical */
function ctrl(c, dir, od) { const L = od * 3.4 + .12, a = c.clone().addScaledVector(dir, -L / 2), b = c.clone().addScaledVector(dir, L / 2);
  cyl(a, b, od * .62, MAT.cv, 'cv', 'valves'); flange(a, dir.clone().negate(), od, 'cv'); flange(b, dir, od, 'cv'); const g = add(new THREE.SphereGeometry(od * 1.05, 20, 14), MAT.cv, 'cv', 'valves'); g.position.copy(c);
  const t0 = c.clone().add(v3(0, od * .9, 0)); cyl(t0, t0.clone().add(v3(0, .1, 0)), od * .7, MAT.cv, 'cv', 'valves'); const y0 = t0.clone().add(v3(0, .1, 0)), y1 = y0.clone().add(v3(0, .34, 0));
  const w = dir.clone().cross(UP).normalize(); for (const k of [-1, 1]) cyl(y0.clone().addScaledVector(w, k * od * .55), y1.clone().addScaledVector(w, k * od * .55), .018, MAT.yoke, 'act', 'valves', 8); cyl(y0, y1, .012, MAT.flange, 'act', 'valves', 8);
  const d = add(new THREE.CylinderGeometry(.26, .2, .18, 32), MAT.act, 'act', 'valves'); d.position.copy(y1).add(v3(0, .09, 0)); const d2 = add(new THREE.CylinderGeometry(.2, .26, .1, 32), MAT.act, 'act', 'valves'); d2.position.copy(y1).add(v3(0, .23, 0));
  box(y0.clone().add(v3(0, .17, 0)).addScaledVector(w, od * .55 + .09), .12, .16, .1, MAT.pos, 'act', 'valves'); return y1.clone().add(v3(0, .3, 0)); }
function drain(p, part = 'drn') { const e = p.clone().add(v3(0, -.22, 0)); cyl(p, e, .018, MAT.pipe, part, 'valves', 8); const b = add(new THREE.BoxGeometry(.06, .06, .06), MAT.valve, part, 'valves'); b.position.copy(p).add(v3(0, -.12, 0));
  box(p.clone().add(v3(0, -.12, .06)), .02, .02, .08, MAT.wheel, part, 'valves'); cyl(e, e.clone().add(v3(0, -.02, 0)), .04, MAT.flange, part, 'valves', 10); }
function vent(p) { const e = p.clone().add(v3(0, .2, 0)); cyl(p, e, .018, MAT.byp, 'vent', 'valves', 8); const b = add(new THREE.BoxGeometry(.06, .06, .06), MAT.valve, 'vent', 'valves'); b.position.copy(p).add(v3(0, .11, 0)); cyl(e, e.clone().add(v3(0, .02, 0)), .04, MAT.flange, 'vent', 'valves', 10); }
function tee(p, od, part = 'tee') { const s = add(new THREE.SphereGeometry(od * .62, 14, 10), MAT.pipe, part, 'piping'); s.position.copy(p); }
/* pipe support: concrete pedestal + steel post + shoe under a horizontal line at y */
function support(x, z, y, od) { const top = y - od / 2 - .03; box(v3(x, .1, z), .4, .2, .4, MAT.conc, 'sup', 'supports'); box(v3(x, (.2 + top) / 2, z), .1, top - .2, .1, MAT.sup, 'sup', 'supports');
  box(v3(x, top - .015, z), .28, .03, .22, MAT.sup, 'sup', 'supports'); box(v3(x, top + .02, z), .06, .05, .14, MAT.sup, 'sup', 'supports'); }

/* ------------------------------------------------------------------ model: line 6", control valve 4" */
const LOD = .168, COD = .114, Y = .9, X = new THREE.Vector3(1, 0, 0);
const FLOW = {};
/* one control valve leg along x at (z, y): block, drain, reducer, CV, reducer, drain, block. Returns removal space top. */
function leg(z, y, xa = -2.1, xb = 2.1) {
  valve(v3(xa, y, z), X, LOD, UP, .34, 'blk'); valve(v3(xb, y, z), X, LOD, UP, .34, 'blk');
  cyl(v3(xa + .17, y, z), v3(-1.2, y, z), LOD / 2, MAT.pipe, 'pipe'); cyl(v3(1.2, y, z), v3(xb - .17, y, z), LOD / 2, MAT.pipe, 'pipe');
  drain(v3(-1.55, y - LOD / 2, z)); drain(v3(1.55, y - LOD / 2, z));
  cone(v3(-1.2, y, z), v3(-.95, y, z), LOD / 2, COD / 2, MAT.pipe, 'red'); cone(v3(.95, y, z), v3(1.2, y, z), COD / 2, LOD / 2, MAT.pipe, 'red');
  cyl(v3(-.95, y, z), v3(-.33, y, z), COD / 2, MAT.pipe, 'red'); cyl(v3(.33, y, z), v3(.95, y, z), COD / 2, MAT.pipe, 'red');
  const top = ctrl(v3(0, y, z), X, COD);
  support(-1.35, z, y, LOD); support(1.35, z, y, LOD);
  /* removal space above the actuator, access space in front */
  box(v3(0, (top.y + 2.6) / 2 + .05, z), .8, 2.6 - top.y, .8, MAT.rem, 'rem', 'zones');
  return top; }
function build(k) { G = ROOT[k]; const z0 = 0;
  // floor
  box(v3(0, -.03, -.6), 11, .06, 6, MAT.floor, 'floor', 'piping');
  if (k === 'side' || k === 'over' || k === 'none') { leg(z0, Y);
    cyl(v3(-5, Y, 0), v3(-2.27, Y, 0), LOD / 2, MAT.pipe, 'straight'); cyl(v3(2.27, Y, 0), v3(5, Y, 0), LOD / 2, MAT.pipe, 'straight'); support(-4.2, 0, Y, LOD); support(4.2, 0, Y, LOD);
    box(v3(0, 1.05, .95), 5.2, 2.1, .9, MAT.acc, 'acc', 'zones'); }
  if (k === 'side') { const zb = -1.05, xt = 2.95;
    tee(v3(-xt, Y, 0), LOD); tee(v3(xt, Y, 0), LOD);
    pipe([v3(-xt, Y, 0), v3(-xt, Y, zb), v3(-.3, Y, zb)], LOD, MAT.byp, 'byp'); pipe([v3(.3, Y, zb), v3(xt, Y, zb), v3(xt, Y, 0)], LOD, MAT.byp, 'byp');
    valve(v3(0, Y, zb), X, LOD, UP, .5, 'bpv', true); support(-1.6, zb, Y, LOD); support(1.6, zb, Y, LOD);
    FLOW.side = {main: [v3(-5, Y, 0), v3(5, Y, 0)], byp: [v3(-xt, Y, 0), v3(-xt, Y, zb), v3(xt, Y, zb), v3(xt, Y, 0)]}; }
  if (k === 'over') { const yb = 2.95, xt = 2.95, yv = 1.55;
    tee(v3(-xt, Y, 0), LOD); tee(v3(xt, Y, 0), LOD);
    /* the bypass globe valve sits in the riser at operating height, not up in the overhead run */
    cyl(v3(-xt, Y, 0), v3(-xt, yv - .25, 0), LOD / 2, MAT.byp, 'byp'); valve(v3(-xt, yv, 0), UP, LOD, v3(0, 0, 1), .5, 'bpv', true);
    pipe([v3(-xt, yv + .25, 0), v3(-xt, yb, 0), v3(xt, yb, 0), v3(xt, Y, 0)], LOD, MAT.byp, 'byp'); vent(v3(0, yb + LOD / 2, 0));
    /* the overhead run is carried on two small frames clear of the removal space */
    for (const x of [-xt + .4, xt - .4]) { box(v3(x, .1, -.35), .35, .2, .35, MAT.conc, 'sup', 'supports'); box(v3(x, (yb - LOD / 2) / 2 + .05, -.35), .1, yb - LOD / 2 - .1, .1, MAT.sup, 'sup', 'supports'); box(v3(x, yb - LOD / 2 - .03, -.2), .1, .06, .45, MAT.sup, 'sup', 'supports'); }
    FLOW.over = {main: [v3(-5, Y, 0), v3(5, Y, 0)], byp: [v3(-xt, Y, 0), v3(-xt, yb, 0), v3(xt, yb, 0), v3(xt, Y, 0)]}; }
  if (k === 'vert') { const XR = 1.9, Yb = .55, yb = 2.1, yt = 3.4;
    /* risers down from the rack, block valves in the risers with handwheels facing the operator */
    cyl(v3(-XR, yt, 0), v3(-XR, yb, 0), LOD / 2, MAT.pipe, 'straight'); cyl(v3(XR, yb, 0), v3(XR, yt, 0), LOD / 2, MAT.pipe, 'straight');
    tee(v3(-XR, yb, 0), LOD); tee(v3(XR, yb, 0), LOD);
    cyl(v3(-XR, yb, 0), v3(-XR, 1.47, 0), LOD / 2, MAT.pipe, 'pipe'); cyl(v3(XR, 1.47, 0), v3(XR, yb, 0), LOD / 2, MAT.pipe, 'pipe');
    valve(v3(-XR, 1.3, 0), UP, LOD, v3(0, 0, 1), .34, 'blk'); valve(v3(XR, 1.3, 0), UP, LOD, v3(0, 0, 1), .34, 'blk');
    /* low horizontal leg with the control valve */
    pipe([v3(-XR, 1.13, 0), v3(-XR, Yb, 0), v3(-1.0, Yb, 0)], LOD, MAT.pipe, 'pipe'); pipe([v3(1.0, Yb, 0), v3(XR, Yb, 0), v3(XR, 1.13, 0)], LOD, MAT.pipe, 'pipe');
    cone(v3(-1.0, Yb, 0), v3(-.75, Yb, 0), LOD / 2, COD / 2, MAT.pipe, 'red'); cone(v3(.75, Yb, 0), v3(1.0, Yb, 0), COD / 2, LOD / 2, MAT.pipe, 'red');
    cyl(v3(-.75, Yb, 0), v3(-.3, Yb, 0), COD / 2, MAT.pipe, 'red'); cyl(v3(.3, Yb, 0), v3(.75, Yb, 0), COD / 2, MAT.pipe, 'red');
    const top = ctrl(v3(0, Yb, 0), X, COD); drain(v3(-1.3, Yb - LOD / 2, 0)); drain(v3(1.3, Yb - LOD / 2, 0));
    /* elbow supports on concrete blocks, like the sketch */
    for (const x of [-XR, XR]) { box(v3(x, (Yb - LOD / 2) / 2, 0), .45, Yb - LOD / 2, .45, MAT.conc, 'sup', 'supports'); }
    /* bypass across the top, globe valve near the inlet riser, clear above the removal space */
    pipe([v3(-XR, yb, 0), v3(-1.35, yb, 0)], LOD, MAT.byp, 'byp'); valve(v3(-1.1, yb, 0), X, LOD, v3(0, 0, 1), .5, 'bpv', true); cyl(v3(-.85, yb, 0), v3(XR, yb, 0), LOD / 2, MAT.byp, 'byp');
    box(v3(0, (top.y + yb - .2) / 2, 0), .8, yb - .2 - top.y, .8, MAT.rem, 'rem', 'zones');
    box(v3(0, 1.05, .95), 4.4, 2.1, .9, MAT.acc, 'acc', 'zones');
    FLOW.vert = {main: [v3(-XR, yt, 0), v3(-XR, Yb, 0), v3(XR, Yb, 0), v3(XR, yt, 0)], byp: [v3(-XR, yb, 0), v3(XR, yb, 0)]}; }
  if (k === 'none') FLOW.none = {main: [v3(-5, Y, 0), v3(5, Y, 0)]};
  if (k === 'twin') { const za = .55, zb = -.55, xt = 2.95;
    leg(za, Y); leg(zb, Y);
    for (const sx of [-1, 1]) { const x = sx * xt; tee(v3(x, Y, za), LOD); pipe([v3(x, Y, za), v3(x, Y, zb), v3(sx * 2.27, Y, zb)], LOD, MAT.pipe, 'pipe'); cyl(v3(x, Y, za), v3(sx * 2.27, Y, za), LOD / 2, MAT.pipe, 'pipe'); }
    cyl(v3(-5, Y, za), v3(-xt, Y, za), LOD / 2, MAT.pipe, 'straight'); cyl(v3(xt, Y, za), v3(5, Y, za), LOD / 2, MAT.pipe, 'straight'); support(-4.2, za, Y, LOD); support(4.2, za, Y, LOD);
    box(v3(0, 1.05, 1.4), 5.2, 2.1, .8, MAT.acc, 'acc', 'zones');
    FLOW.twin = {main: [v3(-5, Y, za), v3(-xt, Y, za), v3(xt, Y, za), v3(5, Y, za)], b2: [v3(-xt, Y, za), v3(-xt, Y, zb), v3(xt, Y, zb), v3(xt, Y, za)]}; }
}
for (const k of Object.keys(ST)) build(k);

/* ------------------------------------------------------------------ flow dots */
const dotG = new THREE.SphereGeometry(.035, 8, 6), dotM = new THREE.MeshBasicMaterial({color: 0xfbbf24, depthTest: false}), dotB = new THREE.MeshBasicMaterial({color: 0xc4b5fd, depthTest: false});
const polyLen = pts => pts.reduce((a, p, i) => i ? a + p.distanceTo(pts[i - 1]) : 0, 0);
const at = (pts, d) => { for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); if (d <= l) return pts[i - 1].clone().lerp(pts[i], d / l); d -= l; } return pts[pts.length - 1].clone(); };
const streams = {};
for (const [k, f] of Object.entries(FLOW)) { streams[k] = []; for (const [nm, pts] of Object.entries(f)) { const L = polyLen(pts), dots = []; for (let i = 0; i < Math.floor(L / .3); i++) { const m = new THREE.Mesh(dotG, nm === 'byp' ? dotB : dotM); m.renderOrder = 9; ROOT[k].flow.add(m); dots.push(m); } streams[k].push({pts, L, dots}); } }

/* ------------------------------------------------------------------ merge static parts per material, per layer, per station */
function mergeGroup(grp) { grp.updateMatrixWorld(true); const by = new Map();
  for (const o of grp.children) { if (!o.isMesh || !o.userData.part) continue; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
  for (const [mat, list] of by) { if (list.length < 2) continue; const parts = [], ranges = []; let tri = 0, n = 0;
    for (const o of list) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); ranges.push([tri, o.userData.part]); tri += g.attributes.position.count / 3; n += g.attributes.position.count; parts.push(g); o.visible = false; o.userData.orig = true; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, off); nor.set(g.attributes.normal.array, off); off += g.attributes.position.array.length; g.dispose(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); mg.computeBoundingSphere();
    const m = new THREE.Mesh(mg, mat); m.userData.merged = true; m.userData.ranges = ranges; m.userData.part = 'merged'; if (mat.transparent) m.renderOrder = 5; grp.add(m); } }
for (const k of Object.keys(ST)) for (const l of ['piping', 'valves', 'supports', 'zones']) mergeGroup(ROOT[k][l]);

/* ------------------------------------------------------------------ state, views, picking */
const VIEWS = {iso: [[6.5, 4.6, 7.5], [0, 1.1, -.3]], front: [[0, 1.6, 9], [0, 1.3, 0]], plan: [[0, 10, .01], [0, 0, -.3]], end: [[9, 1.8, 0], [0, 1.2, -.3]], cv: [[1.6, 1.7, 2.4], [0, 1.15, 0]]};
let tween = null;
function go(k, now) { const [p, t] = VIEWS[k]; P.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  if (now) { camera.position.set(...p); controls.target.set(...t); controls.update(); return wake(); }
  tween = {t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v3(...p), q1: v3(...t)}; wake(); }
function highlight(key) { const R = ROOT[station]; for (const l of Object.values(R)) l.traverse(o => { if (!o.isMesh || !o.userData.part || o.userData.merged) return; const hit = key && o.userData.part === key;
  if (o.userData.orig) { o.visible = !!hit; o.material = HI; return; } if (o.userData.m0 === undefined) o.userData.m0 = o.material; o.material = hit ? HI : o.userData.m0; }); wake(); }
function apply() { const on = k => P.querySelector(`[data-layer="${k}"]`).getAttribute('aria-pressed') === 'true';
  for (const [s, R] of Object.entries(ROOT)) for (const [l, g] of Object.entries(R)) g.visible = s === station && on(l); wake(); }
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  const partOf = h => { const o = h.object; if (!o.userData.merged) return o.userData.part; const rg = o.userData.ranges; let lo = 0; for (let i = 0; i < rg.length; i++) if (rg[i][0] <= h.faceIndex) lo = i; else break; return rg[lo][1]; };
  const R = ROOT[station], order = [R.valves, R.piping, R.supports, R.zones].filter(g => g.visible);
  let hit = null; for (const g of order) { hit = ray.intersectObject(g, true).map(h => (h.part = partOf(h), h)).find(h => h.part && h.object.visible); if (hit) break; }
  selPart = hit && hit.part !== 'floor' ? hit.part : null; highlight(selPart); info(); });
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !started) return;
  if (b.hasAttribute('data-unlock')) return unlock();
  if (b.dataset.st) { highlight(null); station = b.dataset.st; selPart = null; P.querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); info(); }
  else if (b.dataset.layer) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); apply(); }
  else if (b.dataset.view) go(b.dataset.view);
  else if (b.dataset.part) { selPart = selPart === b.dataset.part ? null : b.dataset.part; highlight(selPart); info(); }
  else if (b.hasAttribute('data-fs')) { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen().catch(() => {}); } });

/* ------------------------------------------------------------------ loop: draws only when something changes */
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(view);
let raf = 0, visible = true, T = 0, last = 0;
function frame(now) { raf = 0; let again = false; const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now; T += dt;
  if (tween) { const k = Math.min(1, (now - tween.t0) / 800), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); if (k >= 1) tween = null; else again = true; }
  if (controls.update()) again = true;
  if (ROOT[station].flow.visible) { for (const s of streams[station] || []) s.dots.forEach((d, i) => d.position.copy(at(s.pts, (T * 1.1 + i * .3) % s.L))); again = true; }
  renderer.render(scene, camera); if (again && visible && !document.hidden) wake(); else last = 0; }
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
controls.addEventListener('change', wake);
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(view);
document.addEventListener('visibilitychange', wake);
apply(); go('iso', true); size(); wake();
}
