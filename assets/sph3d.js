/* Spherical tank (LPG sphere) in 3D: a typical 16 m sphere on 10 legs with tie-rod bracing and leg fireproofing,
   a spiral stair with landings up to the top platform (safety valves, level instruments, top manhole),
   the bottom nozzle platform with the remote shut-off valve and bottom manhole, piping, lights, cable trays and lightning masts.
   Cut-away, layers, tap-to-label, fill-level and safety-valve animations.
   Built light: repeated parts are instanced and the scene is drawn only when something changes.
   Typical arrangement for learning, not to scale for any project. Model is free; part notes need Pipe Ref Pro.
   three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const P = document.getElementById('p-sph3d');
const V = '20261218a';
let PRO = null;
const FREE_PREVIEW = /[?&]free=1/.test(location.search) || location.hash === '#free';
const isPro = () => !FREE_PREVIEW && (!!window.__sphPreviewPro || !!(PRO && PRO.active()));
import('./procore.js?v=' + V).then(m => { PRO = m; }).catch(() => {}).finally(() => boot());
document.addEventListener('pro-change', () => boot());
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ------------------------------------------------------------------ parts */
const PARTS = {
  shell: ['Sphere shell', 'Pressure vessel, about 16 m diameter', 'A sphere holds pressure with the thinnest wall for its volume, which is why LPG is stored this way. The shell is made from curved plates welded together ("orange-peel" petals) and designed to a pressure-vessel code such as ASME VIII.'],
  leg: ['Support leg (column)', '10 legs, welded to the shell at the equator', 'The legs meet the sphere at its widest point (the equator) so the load goes straight down. They are sized for the hydrotest, when the sphere is full of water, which is far heavier than LPG.'],
  fp: ['Leg fireproofing', 'Concrete or cementitious coating', 'In a fire under the sphere, bare steel legs would lose strength in minutes and the sphere could fall. Fireproofing keeps them standing long enough for the fire to be fought. LPG codes such as API 2510 and OISD-STD-144 call for it.'],
  rod: ['Cross-bracing tie rods', 'Between every pair of legs', 'Diagonal rods with turnbuckles brace the legs against wind and earthquake loads and stop the sphere swaying.'],
  ped: ['Leg foundation pedestal', 'Concrete pedestal with base plate', 'Each leg is bolted to its own pedestal on a common foundation. The sphere also grows and shrinks with temperature, so the legs must be able to flex slightly.'],
  stair: ['Spiral stair', 'Wraps around the shell to the top', 'The stair follows the curve of the sphere from grade to the top platform. Landings break the climb and give a resting place and a second way to stand clear.'],
  landing: ['Stair landing', 'Intermediate rest platform', 'Landings at regular heights break up long flights and give a place to stop, rest or turn.'],
  rail: ['Handrails', 'Both sides of the stair and around platforms', 'Handrails with knee rails and toe plates protect people from falls on every stair and platform edge.'],
  deck: ['Top platform', 'Square platform over the sphere top', 'Gives safe access to the safety valves, level instruments and the top manhole. It stands on posts that bear on the shell.'],
  post: ['Platform support posts', 'Posts from the platform down to the shell', 'Carry the platform on the sphere. They are spread out so no single point of the shell takes a large local load.'],
  psv: ['Safety valves (PSVs)', 'Two valves on the top of the sphere', 'If the pressure rises too high, for example in a fire, the safety valve opens and relieves vapour so the sphere cannot burst. It closes again once the pressure falls. Two are fitted so one can be removed for testing while the other stays in service.'],
  psvblk: ['Safety valve isolation valves', 'Interlocked gate valves', 'Each safety valve has isolation valves so it can be taken out for testing. They are interlocked so that at least one safety valve is always open to the sphere.'],
  tail: ['Safety valve tail pipes', 'Vent to atmosphere, with bird screens', 'Each safety valve discharges straight up through its own tail pipe, well above the platform and the people on it, so released gas disperses safely. A bird screen keeps birds from nesting in the open end, and a small drain hole lets rain water out. Some plants route safety valves to a flare instead.'],
  psvnoz: ['Safety valve nozzle', 'Flanged nozzle on the top of the shell', 'The safety valves connect to the sphere through their own nozzle in the vapour space at the very top, so they always relieve vapour, never liquid.'],
  lt: ['Level transmitters', 'Two independent level measurements', 'Two independent level measurements and a separate high-level alarm protect against overfilling, the most common cause of serious LPG sphere incidents.'],
  tmh: ['Top manhole with hinged cover', 'Inspection access at the top', 'Lets inspectors enter the sphere for internal inspection. The heavy cover swings open on a hinge, so it never has to be lifted off by hand. Use "Open manholes" to see it.'],
  jb: ['Junction box', 'Electrical / instrument junction box', 'Where instrument and power cables from the platform meet the main cables coming up the cable tray. Rated for the hazardous area.'],
  bnoz: ['Bottom nozzle', 'Single bottom outlet', 'The only connection at the bottom of the sphere. Keeping bottom connections to a minimum keeps the number of possible leak points below the liquid to a minimum.'],
  rov: ['Remote shut-off valve (ROV)', 'Fire-safe valve on the bottom outlet', 'An actuated valve close to the shell that the operators can shut from the control room, or that shuts by itself, if there is a leak or fire. It stops the sphere draining its contents into a fire.'],
  bplat: ['Bottom nozzle platform', 'Platform under the sphere with ladder', 'Gives access to the bottom nozzle, its valves and the bottom manhole for operation and maintenance.'],
  bmh: ['Bottom manhole with hinged cover', 'Inspection access at the bottom', 'A second manhole for inspection, cleaning and ventilation during entry. It sits right above the bottom platform so it can be opened from there, and its cover swings down on a hinge.'],
  outlet: ['Outlet line and manifold', 'To the LPG pumps', 'Takes liquid from the bottom nozzle to the pumps. The manifold valves are kept outside the area under the sphere.'],
  fill: ['Fill line', 'Riser to the top of the sphere', 'LPG is filled from the top here, so a leak in the fill line does not drain the liquid already in the sphere.'],
  light: ['Lighting', 'Explosion-proof light fittings', 'Light the stairs, platforms and the area under the sphere for night work and escape. Fittings are rated for the hazardous area.'],
  tray: ['Cable trays', 'Instrument and power cables', 'Carry the cables for instruments and lights up the stair and around the top platform.'],
  mast: ['Lightning masts', 'At the corners of the plot', 'Tall earthed masts protect the sphere and its platform from direct lightning strikes.'],
  slab: ['Foundation and plot', 'Concrete paving under the sphere', 'The paved area slopes away from under the sphere so any spill does not collect beneath it.'],
  liquid: ['Liquid LPG', 'Stored as a liquid under pressure', 'LPG is kept liquid by its own vapour pressure. The vapour space above the liquid must never disappear: the sphere is only filled to about 85% so the liquid has room to expand when it warms up.'],
};

/* ------------------------------------------------------------------ html + css */
if (!document.getElementById('sph-css')) { const st = document.createElement('style'); st.id = 'sph-css'; st.textContent = `
#p-sph3d .sp-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0}
#p-sph3d .sp-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
@media(max-width:980px){#p-sph3d .sp-wrap{grid-template-columns:1fr}}
#p-sph3d .sp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
#p-sph3d .sp-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--rule-strong,#cbd5e1);background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-sph3d .sp-chip[aria-pressed=true]{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:var(--on-accent,#fff)}
#p-sph3d .sp-chip i{width:10px;height:10px;border-radius:3px;display:inline-block}
#p-sph3d .sp-act{background:#0B1F4D;color:#fff;border-color:#0B1F4D}
#p-sph3d .sp-seg{display:inline-flex;border:1px solid var(--rule-strong,#cbd5e1);border-radius:999px;overflow-x:auto;max-width:100%;scrollbar-width:none}
#p-sph3d .sp-seg button{flex:none;white-space:nowrap;min-height:34px;padding:0 12px;border:0;background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer}
#p-sph3d .sp-seg button[aria-pressed=true]{background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9);font-weight:650}
#p-sph3d .sp-sep{flex:1}
#p-sph3d .sp-view{position:relative;border:1px solid var(--rule,#dce3ee);border-radius:14px;overflow:hidden;background:linear-gradient(#e9f0f9,#cfdbea);height:min(74vh,640px);min-height:380px;touch-action:none}
html[data-theme=dark] #p-sph3d .sp-view{background:linear-gradient(#1b2433,#0f1622)}
#p-sph3d .sp-view canvas{display:block;width:100%;height:100%;cursor:grab}
#p-sph3d .sp-view:fullscreen{border-radius:0;height:100vh}
#p-sph3d .sp-tags{position:absolute;inset:0;pointer-events:none}
#p-sph3d .sp-tag{position:absolute;transform:translate(-50%,-100%);background:#0B1F4D;color:#fff;font-size:12.5px;font-weight:600;padding:4px 8px;border-radius:7px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25)}
#p-sph3d .sp-tag.warn{background:#B42318}#p-sph3d .sp-tag.ok{background:#1F8A4C}
#p-sph3d .sp-hint{position:absolute;left:12px;bottom:10px;font-size:12.5px;color:#334155;background:rgba(255,255,255,.85);padding:4px 9px;border-radius:8px;pointer-events:none}
html[data-theme=dark] #p-sph3d .sp-hint{background:rgba(15,23,42,.8);color:#cbd5e1}
#p-sph3d .sp-gauge{position:absolute;right:12px;top:12px;background:rgba(255,255,255,.92);color:#0F1B2D;border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.4;pointer-events:none;min-width:150px}
html[data-theme=dark] #p-sph3d .sp-gauge{background:rgba(15,23,42,.9);color:#e2e8f0}
#p-sph3d .sp-gauge b{font-size:18px}#p-sph3d .sp-gauge .bar{height:7px;border-radius:4px;background:#dbe4f0;margin-top:5px;overflow:hidden}#p-sph3d .sp-gauge .bar i{display:block;height:100%;background:#1849A9}
#p-sph3d .sp-side{border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;max-height:min(74vh,640px);overflow:auto}
#p-sph3d .sp-side h3{margin:0 0 2px;font-size:18px}#p-sph3d .sp-side .tg{color:var(--muted,#5b6b80);font-size:13.5px;margin-bottom:10px}
#p-sph3d .sp-side p{margin:0 0 10px;line-height:1.5;font-size:14.5px}
#p-sph3d .sp-lock{border:1px dashed var(--rule-strong,#cbd5e1);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--muted,#5b6b80)}
#p-sph3d .sp-lock button{margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--accent,#1849A9);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
#p-sph3d .sp-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
#p-sph3d .sp-list button{border:1px solid var(--rule,#dce3ee);background:var(--paper,#f4f7fc);color:var(--ink,#0f1b2d);border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}
#p-sph3d .sp-list button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9)}
#p-sph3d .sp-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;cursor:pointer}
#p-sph3d .sp-lockbox{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(11,31,77,.92);color:#fff;border-radius:14px;padding:14px 18px;display:grid;gap:6px;text-align:center;max-width:min(420px,90%);font-size:14px}
#p-sph3d .sp-lockbox b{font-size:16px}#p-sph3d .sp-lockbox button{justify-self:center;min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#FACC15;color:#0B1F4D;font:inherit;font-weight:700;cursor:pointer}
#p-sph3d.sp-locked .sp-chip,#p-sph3d.sp-locked .sp-seg button,#p-sph3d.sp-locked .sp-list button{opacity:.75}
#p-sph3d.sp-locked .sp-chip::after,#p-sph3d.sp-locked .sp-seg button::after{content:'';width:11px;height:11px;margin-left:4px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zm2 0h8V8a4 4 0 0 0-8 0z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zm2 0h8V8a4 4 0 0 0-8 0z'/%3E%3C/svg%3E") center/contain no-repeat;display:inline-block}
#p-sph3d.sp-locked .sp-hint{display:none}
#p-sph3d .sp-fail{padding:30px;text-align:center;color:var(--muted,#5b6b80)}
@media(max-width:600px){#p-sph3d .sp-view{height:62vh}#p-sph3d .sp-gauge{font-size:12px;min-width:120px}}
`; document.head.appendChild(st); }

const LAYERS = [['stairs', 'Stairs & platforms', '#cfd6df'], ['piping', 'Piping & valves', '#E07B24'], ['supports', 'Legs & bracing', '#7FA7CF'], ['fp', 'Fireproofing', '#9aa0a6'], ['elec', 'Lights, trays & masts', '#E0C026']];
const LIST = ['shell', 'leg', 'fp', 'rod', 'stair', 'deck', 'psvnoz', 'psv', 'psvblk', 'tail', 'lt', 'tmh', 'bnoz', 'rov', 'bplat', 'bmh', 'outlet', 'fill', 'light', 'tray', 'mast'];
P.innerHTML = `<div class="phead"><div><h1>Spherical tank (LPG sphere) in 3D</h1><p>A typical LPG storage sphere: legs with bracing and fireproofing, a spiral stair to the top platform, safety valves, level instruments, the bottom nozzle with its remote shut-off valve, lights and lightning protection. Tap any part to see what it is.</p></div></div>
<div class="sp-note"><b>For learning only.</b> A conceptual overview of how a typical LPG sphere looks (about 16 m diameter on 10 legs). It is not a design reference: actual design, sizes, nozzles and layout change with each project specification and client requirements.</div>
<div class="sp-bar">${LAYERS.map(([k, n, c]) => `<button class="sp-chip" data-layer="${k}" aria-pressed="true"><i style="background:${c}"></i>${n}</button>`).join('')}</div>
<div class="sp-bar"><button class="sp-chip" data-cut aria-pressed="false">Cut-away</button><button class="sp-chip sp-act" data-anim="fill">▶ Fill the sphere</button><button class="sp-chip sp-act" data-anim="psv">▶ Safety valve lifts</button><button class="sp-chip" data-mh aria-pressed="false">Open manholes</button>
<span class="sp-sep"></span><button class="sp-chip" data-fs aria-pressed="false">Full screen</button></div>
<div class="sp-bar"><span class="sp-seg" role="group" aria-label="View">${[['iso', '3D view'], ['front', 'Front'], ['top', 'Plan'], ['plat', 'Top platform'], ['stop', 'Stair top'], ['under', 'Under the sphere'], ['stair', 'Stairs']].map(([k, n], i) => `<button data-view="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span></div>
<div class="sp-wrap"><div class="sp-view" id="spView"><div class="sp-tags" id="spTags"></div>
<div class="sp-gauge" id="spGauge" hidden></div>
<div class="sp-hint">Drag to turn · scroll or pinch to zoom · tap a part</div></div>
<aside class="sp-side" id="spSide" aria-live="polite"></aside></div>`;

const view = P.querySelector('#spView'), tagsEl = P.querySelector('#spTags'), side = P.querySelector('#spSide'), gauge = P.querySelector('#spGauge');
let selPart = null;
function unlock() { if (PRO) PRO.gate('The 3D spherical tank', 'The interactive 3D model, cut-away, animations and part notes are part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Spherical tank in 3D'}); else alert('Part of Pipe Ref Pro'); }
function info() {
  const list = `<ul class="sp-list">${LIST.map(k => `<li><button type="button" data-part="${k}" aria-pressed="${k === selPart}">${esc(PARTS[k][0])}</button></li>`).join('')}</ul>`;
  if (!started) { side.innerHTML = `<h3>Parts of an LPG sphere</h3><p class="tg">Open the 3D model with Pipe Ref Pro to turn it, cut it open, tap any part and read what it does.</p><div class="sp-lock">The interactive model is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>${list}`; return; }
  if (!selPart) { side.innerHTML = `<h3>Tap a part</h3><p class="tg">Or pick one from the list. The part lights up in the model.</p>${list}`; return; }
  const [n, t, w] = PARTS[selPart];
  side.innerHTML = `<h3>${esc(n)}</h3><div class="tg">${esc(t)}</div>` + (isPro() ? `<p>${esc(w)}</p>` : `<div class="sp-lock">What it does and why it is there is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>`) + list;
}
/* ------------------------------------------------------------------ free view: picture only, every control asks for Pro */
let started = false;
const lockedHTML = `<img class="sp-pic" src="assets/img/sph3d-preview.jpg" alt="3D model of a typical LPG storage sphere with legs, spiral stair and top platform" width="1160" height="641"><div class="sp-lockbox"><b>Interactive 3D is part of Pipe Ref Pro</b><span>Turn the model, cut it open, play the animations and read every part.</span><button type="button" data-unlock>Unlock with Pro</button></div>`;
P.classList.add('sp-locked'); view.insertAdjacentHTML('beforeend', lockedHTML);
P.addEventListener('click', e => { if (started) return; const b = e.target.closest('button, .sp-pic'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); unlock(); }, true);
info();
function boot() { if (started) { info(); return; } if (!isPro()) { info(); return; }
  started = true; P.classList.remove('sp-locked'); view.querySelectorAll('.sp-pic,.sp-lockbox').forEach(e => e.remove()); info(); init3d(); }

function init3d() {
/* ------------------------------------------------------------------ scene */
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { view.innerHTML = '<div class="sp-fail">3D needs WebGL, which this browser has turned off.</div>'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.localClippingEnabled = true;
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(20, 40, 25); scene.add(sun);
scene.add(new THREE.HemisphereLight(0xffffff, 0x7a7466, .5));
const camera = new THREE.PerspectiveCamera(38, 1, .2, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 4; controls.maxDistance = 120;

const G = {}; for (const k of ['base', 'shell', 'stairs', 'piping', 'supports', 'fp', 'elec', 'fx']) { G[k] = new THREE.Group(); scene.add(G[k]); }
const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .3, roughness: o.r ?? .5, ...(o.t ? {transparent: true, opacity: o.t, depthWrite: false} : {}), ...(o.side ? {side: o.side} : {})});
const MAT = {
  shell: M(0x9fc0dd, {m: .35, r: .35, side: THREE.DoubleSide}), leg: M(0x8fb3d4, {m: .4, r: .35}), fp: M(0xa9a9a4, {m: 0, r: .9}),
  steel: M(0xd9dee5, {m: .4, r: .45}), grate: M(0xbfc6cf, {m: .3, r: .6}), rod: M(0x6b7684, {m: .6, r: .4}), conc: M(0x9a9a96, {m: 0, r: .95}),
  slab: M(0x3a4a5e, {m: 0, r: .95}), pipe: M(0xd98b3a, {m: .45, r: .4}), valve: M(0x2f5fa8, {m: .45, r: .45}), wheel: M(0xe0702a, {m: .2}),
  psv: M(0xe8882f, {m: .45, r: .4}), ylw: M(0xe6c229, {m: .2, r: .5}), mag: M(0xc93dc4, {m: .2, r: .5}), red: M(0xd8262f, {m: .2, r: .45}),
  green: M(0x2fbf4a, {m: .2, r: .45}), mast: M(0x7fc2ec, {m: .4, r: .35}), dark: M(0x3c4250, {m: .3, r: .5}), frame: M(0x9a3b2a, {m: .3, r: .5}),
  inst: M(0xb8bec7, {m: .5, r: .35}), flange: M(0x9aa3ad, {m: .6, r: .35}), grateD: M(0xbfc6cf, {m: .3, r: .6, side: THREE.DoubleSide}),
  screen: new THREE.MeshStandardMaterial({color: 0x333a44, wireframe: true}), seam: M(0x7f9fbd, {m: .3}), liquid: M(0x2a9d8f, {m: 0, r: .2, t: .75}), inner: M(0x60788f, {m: .2, r: .6, side: THREE.BackSide}),
};
const HI = new THREE.MeshStandardMaterial({color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: .6, metalness: .2, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4});
const UP = new THREE.Vector3(0, 1, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const add = (geo, mat, part, grp) => { const m = new THREE.Mesh(geo, mat); m.userData.part = part; G[grp].add(m); return m; };
function cyl(a, b, r, mat, part, grp, seg = 16) { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return null;
  const m = add(new THREE.CylinderGeometry(r, r, L, seg), mat, part, grp); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }
function box(c, sx, sy, sz, mat, part, grp, ry = 0) { const m = add(new THREE.BoxGeometry(sx, sy, sz), mat, part, grp); m.position.copy(c); m.rotation.y = ry; return m; }
function tube(pts, r, mat, part, grp, seg = 64) { return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1), seg, r, 8, false), mat, part, grp); }
/* pipe run with long-radius elbows at each corner */
function pipe(pts, od, mat, part, grp = 'piping') {
  const r = od / 2, R = od * 1.5;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i].clone(), b = pts[i + 1].clone(), d = b.clone().sub(a).normalize();
    if (i > 0) a.addScaledVector(d, R); if (i < pts.length - 2) b.addScaledVector(d, -R);
    cyl(a, b, r, mat, part, grp, 14);
    if (i < pts.length - 2) { const e = pts[i + 2].clone().sub(pts[i + 1]).normalize(), C = pts[i + 1].clone().addScaledVector(d, -R).addScaledVector(e, R);
      const X = e.clone().negate(), Y = d.clone(), Z = X.clone().cross(Y); const t = add(new THREE.TorusGeometry(R, r, 10, 12, Math.PI / 2), mat, part, grp); t.matrixAutoUpdate = false; t.matrix.makeBasis(X, Y, Z).setPosition(C); }
  }
}
/* instanced boxes/cylinders from a list of matrices */
function inst(geo, mat, mats, part, grp) { const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => m.setMatrixAt(i, x)); m.userData.part = part; G[grp].add(m); return m; }
const mtx = (p, q, s) => new THREE.Matrix4().compose(p, q || new THREE.Quaternion(), s || v3(1, 1, 1));
const qY = a => new THREE.Quaternion().setFromAxisAngle(UP, a);
const qBetween = d => new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());

/* ------------------------------------------------------------------ model */
const R = 8, CY = 10.5, TOP = CY + R, DECK = TOP + 1.2, NL = 10;
const cutPlanes = [new THREE.Plane(v3(-1, 0, 0), 0), new THREE.Plane(v3(0, 0, -1), 0)];
const levelPlane = new THREE.Plane(v3(0, -1, 0), CY);

// plot
box(v3(0, -.1, 0), 32, .2, 32, MAT.slab, 'slab', 'base');
for (const [x, z, sx, sz] of [[0, 16, 32, .3], [0, -16, 32, .3], [16, 0, .3, 32], [-16, 0, .3, 32]]) box(v3(x, .05, z), sx, .3, sz, MAT.red, 'slab', 'base');

// shell (+ inner face for the cut-away) and liquid
const shell = add(new THREE.SphereGeometry(R, 72, 48), MAT.shell, 'shell', 'shell'); shell.position.y = CY;
const innerM = MAT.inner; const inner = add(new THREE.SphereGeometry(R - .06, 64, 40), innerM, 'shell', 'shell'); inner.position.y = CY; inner.visible = false; inner.userData.keep = true;
for (let i = 0; i < 12; i++) { const ring = add(new THREE.TorusGeometry(R + .005, .015, 4, 96, Math.PI), MAT.dark, 'shell', 'shell'); ring.position.y = CY; ring.rotation.y = i / 12 * Math.PI; ring.rotation.z = Math.PI / 2; ring.material = MAT.seam; }
for (const y of [-.55, 0, .55]) { const r0 = Math.sqrt(R * R - (y * R) ** 2); const ring = add(new THREE.TorusGeometry(r0 + .005, .015, 4, 96), MAT.seam, 'shell', 'shell'); ring.rotation.x = Math.PI / 2; ring.position.y = CY + y * R; }
const liquid = add(new THREE.SphereGeometry(R - .12, 64, 40), MAT.liquid, 'liquid', 'fx'); liquid.position.y = CY; liquid.visible = false;
const surf = add(new THREE.CircleGeometry(1, 64), M(0x3cb3a3, {m: 0, r: .15, t: .9, side: THREE.DoubleSide}), 'liquid', 'fx'); surf.rotation.x = -Math.PI / 2; surf.visible = false;
MAT.liquid.clippingPlanes = [levelPlane];

// legs, fireproofing, pedestals, tie rods
const legPos = []; for (let i = 0; i < NL; i++) { const a = i / NL * Math.PI * 2 + Math.PI / NL; legPos.push([Math.cos(a) * R, Math.sin(a) * R, a]); }
for (const [x, z] of legPos) {
  cyl(v3(x, .6, z), v3(x, CY + .3, z), .42, MAT.leg, 'leg', 'supports', 20);
  cyl(v3(x, .6, z), v3(x, CY - 1.2, z), .58, MAT.fp, 'fp', 'fp', 20);
  box(v3(x, .3, z), 1.6, .6, 1.6, MAT.conc, 'ped', 'supports');
  box(v3(x, .63, z), 1.1, .06, 1.1, MAT.rod, 'ped', 'supports');
}
for (let i = 0; i < NL; i++) { const [x1, z1] = legPos[i], [x2, z2] = legPos[(i + 1) % NL];
  cyl(v3(x1, 2.4, z1), v3(x2, 8.4, z2), .045, MAT.rod, 'rod', 'supports', 6); cyl(v3(x2, 2.4, z2), v3(x1, 8.4, z1), .045, MAT.rod, 'rod', 'supports', 6);
  const mid = v3((x1 + x2) / 2, 5.4, (z1 + z2) / 2); add(new THREE.SphereGeometry(.12, 10, 8), MAT.rod, 'rod', 'supports').position.copy(mid); }

/* ---- spiral stair ---- */
const rs = y => y <= CY ? 9.7 : Math.max(5.3, Math.sqrt(Math.max(0, R * R - (y - CY) ** 2)) + 1.7);
const RISE = .2, GO = .28, W = 1.0, LANDS = [6.6, 13.2];
const treads = [], path = []; let th = .32, y = 0;
const ptAt = (a, yy, off = 0) => { const r = rs(yy) + off; return v3(Math.cos(a) * r, yy, Math.sin(a) * r); };
const landings = [];
while (y < DECK - .01) {
  const ny = Math.min(DECK, y + RISE); const r = rs(ny);
  th += GO / r; y = ny;
  treads.push([th, y]); path.push([th, y]);
  if (LANDS.some(l => Math.abs(l - y) < .001)) { const a0 = th, a1 = th + 1.6 / rs(y); landings.push([a0, a1, y]); for (let k = 1; k <= 6; k++) path.push([a0 + (a1 - a0) * k / 6, y]); th = a1; }
}
const STAIR_END = th;
const tmats = treads.map(([a, yy]) => mtx(ptAt(a, yy - .025), qY(-a), v3(1, 1, 1)));
inst(new THREE.BoxGeometry(W, .05, .3), MAT.grate, tmats, 'stair', 'stairs');
for (const [a0, a1, yy] of landings) { const r0 = rs(yy), g = new THREE.RingGeometry(r0 - W / 2, r0 + W / 2, 24, 1, -a1, a1 - a0 + GO / r0); g.rotateX(-Math.PI / 2); const m = add(g, MAT.grateD, 'landing', 'stairs'); m.position.y = yy - .005; }
const strPts = off => path.map(([a, yy]) => ptAt(a, yy - .12, off));
tube([v3(Math.cos(.32) * 9.2, 0, Math.sin(.32) * 9.2), ...strPts(-W / 2)], .05, MAT.steel, 'stair', 'stairs', 400);
tube([v3(Math.cos(.32) * 10.2, 0, Math.sin(.32) * 10.2), ...strPts(W / 2)], .05, MAT.steel, 'stair', 'stairs', 400);
const railPts = off => path.map(([a, yy]) => ptAt(a, yy + 1.0, off));
tube(railPts(-W / 2), .03, MAT.steel, 'rail', 'stairs', 400); tube(railPts(W / 2), .03, MAT.steel, 'rail', 'stairs', 400);
tube(path.map(([a, yy]) => ptAt(a, yy + .5, W / 2)), .02, MAT.steel, 'rail', 'stairs', 400); tube(path.map(([a, yy]) => ptAt(a, yy + .5, -W / 2)), .02, MAT.steel, 'rail', 'stairs', 400);
const pmats = []; path.forEach(([a, yy], i) => { if (i % 5) return; for (const o of [-W / 2, W / 2]) pmats.push(mtx(ptAt(a, yy + .5, o), null, v3(1, 1, 1))); });
inst(new THREE.CylinderGeometry(.025, .025, 1.0, 6), MAT.steel, pmats, 'rail', 'stairs');
// stair supports: brackets from the shell / legs to the stringers
path.forEach(([a, yy], i) => { if (i % 14 || yy < 2) return; const o = ptAt(a, yy - .15, -W / 2); const inr = yy <= CY ? 8.1 : Math.sqrt(Math.max(0, R * R - (yy - CY) ** 2)) + .05; cyl(o, v3(Math.cos(a) * inr, yy - .9, Math.sin(a) * inr), .05, MAT.steel, 'stair', 'stairs', 6); });
/* ---- nozzles: reinforcing pad on the shell, neck, and a bolted flange pair ---- */
const flg = od => od * .78 + .06;
function nozzle(base, dir, od, len, part) {
  const pad = add(new THREE.CylinderGeometry(od * 1.05, od * 1.05, .03, 24), MAT.inst, part, 'piping'); pad.position.copy(base); pad.quaternion.copy(qBetween(dir));
  const end = base.clone().addScaledVector(dir, len);
  cyl(base.clone().addScaledVector(dir, -.15), end, od / 2 + .01, MAT.inst, part, 'piping', 18);
  cyl(end.clone().addScaledVector(dir, -.05), end, flg(od), MAT.flange, part, 'piping', 24);
  cyl(end.clone().addScaledVector(dir, .005), end.clone().addScaledVector(dir, .055), flg(od), MAT.flange, part, 'piping', 24);
  return end.clone().addScaledVector(dir, .055);
}
const onShell = (x, z) => v3(x, CY + Math.sqrt(Math.max(0, R * R - x * x - z * z)), z);

/* ---- manholes with a hinged cover that can swing open ---- */
const MANHOLES = [];
function manhole(base, dir, part, hingeSide, len = .5) {
  const rN = .32, rF = .5;
  const pad = add(new THREE.CylinderGeometry(.62, .62, .03, 28), MAT.inst, part, 'piping'); pad.position.copy(base); pad.quaternion.copy(qBetween(dir));
  const end = base.clone().addScaledVector(dir, len);
  cyl(base.clone().addScaledVector(dir, -.15), end, rN, MAT.inst, part, 'piping', 28);
  cyl(end.clone().addScaledVector(dir, -.06), end, rF, MAT.flange, part, 'piping', 28);
  const u = hingeSide.clone().normalize(), w = u.clone().cross(dir).normalize(); // right-handed basis (u, dir, w)
  const pivot = end.clone().addScaledVector(u, rF + .06).addScaledVector(dir, .04);
  // hinge lug welded to the neck flange
  const lug = box(end.clone().addScaledVector(u, rF + .03).addScaledVector(dir, -.03), .1, .1, .1, MAT.flange, part, 'piping'); lug.quaternion.copy(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, dir, w)));
  const grp = new THREE.Group(); grp.position.copy(pivot); grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, dir, w)); G.piping.add(grp);
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(rF, rF, .07, 28), MAT.flange); cover.position.set(-(rF + .06), -.005, 0); cover.userData.part = part; grp.add(cover);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.12, .02, 6, 16, Math.PI), MAT.dark); handle.position.set(-(rF + .06) * 1.6, .04, 0); handle.rotation.set(Math.PI / 2, 0, Math.PI / 2); handle.userData.part = part; grp.add(handle);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.18, .05, .08), MAT.flange); arm.position.set(-.05, .02, 0); arm.userData.part = part; grp.add(arm);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .22, 10), MAT.dark); pin.rotation.x = Math.PI / 2; pin.userData.part = part; grp.add(pin);
  for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .06, 12), MAT.flange); k.rotation.x = Math.PI / 2; k.position.z = s * .08; k.userData.part = part; grp.add(k); }
  grp.userData.q0 = grp.quaternion.clone(); MANHOLES.push(grp); return end;
}

/* ---- top platform, turned so one side faces the top of the stair ---- */
const HALF = 4.3, ROT = STAIR_END, uA = v3(Math.cos(ROT), 0, Math.sin(ROT)), uB = v3(-Math.sin(ROT), 0, Math.cos(ROT));
const L2W = (a, b, yy) => uA.clone().multiplyScalar(a).addScaledVector(uB, b).setY(yy);
const deck = box(v3(0, DECK - .06, 0), HALF * 2, .12, HALF * 2, MAT.grate, 'deck', 'stairs', -ROT);
// top landing: the stair ends on a flat landing that runs straight onto the platform
const rTop = rs(DECK), la0 = HALF - .05, la1 = rTop + W / 2 + .2;
const lt = box(L2W((la0 + la1) / 2, 0, DECK - .03), la1 - la0, .06, W + .3, MAT.grateD, 'landing', 'stairs', -ROT);
for (const s of [-1, 1]) { const b = s * (W / 2 + .15); cyl(L2W(la0, b, DECK + 1), L2W(la1, b, DECK + 1), .03, MAT.steel, 'rail', 'stairs', 6); cyl(L2W(la0, b, DECK + .5), L2W(la1, b, DECK + .5), .02, MAT.steel, 'rail', 'stairs', 6);
  for (const a of [la0 + .05, la1 - .05]) cyl(L2W(a, b, DECK), L2W(a, b, DECK + 1), .03, MAT.steel, 'rail', 'stairs', 6); }
const posts = []; for (let a = -HALF + .4; a <= HALF; a += 1.15) for (let b = -HALF + .4; b <= HALF; b += 1.15) { const q = L2W(a, b, 0), rr = q.x * q.x + q.z * q.z; if (rr > R * R - 1) continue; const ys = CY + Math.sqrt(R * R - rr); const Lp = DECK - .12 - ys; if (Lp < .1) continue; posts.push(mtx(v3(q.x, ys + Lp / 2, q.z), null, v3(1, Lp, 1))); }
inst(new THREE.CylinderGeometry(.07, .07, 1, 8), MAT.steel, posts, 'post', 'stairs');
// handrail around the deck with an opening where the stair landing joins
const GAP = W / 2 + .15, prm = [], sides = [[[HALF, -HALF], [HALF, HALF]], [[HALF, HALF], [-HALF, HALF]], [[-HALF, HALF], [-HALF, -HALF]], [[-HALF, -HALF], [HALF, -HALF]]];
for (let k = -HALF; k <= HALF + .01; k += 1.075) for (const [a, b] of [[k, -HALF], [k, HALF], [-HALF, k], [HALF, k]]) { if (a === HALF && Math.abs(b) < GAP) continue; prm.push(mtx(L2W(a, b, DECK + .5), null, v3(1, 1, 1))); }
for (const s of [-1, 1]) prm.push(mtx(L2W(HALF, s * GAP, DECK + .5), null, v3(1, 1, 1)));
inst(new THREE.CylinderGeometry(.03, .03, 1.0, 6), MAT.steel, prm, 'rail', 'stairs');
for (const h of [1.0, .5]) sides.forEach(([a, b], i) => { if (i === 0) { cyl(L2W(HALF, -HALF, DECK + h), L2W(HALF, -GAP, DECK + h), .035, MAT.steel, 'rail', 'stairs', 6); cyl(L2W(HALF, GAP, DECK + h), L2W(HALF, HALF, DECK + h), .035, MAT.steel, 'rail', 'stairs', 6); return; }
  cyl(L2W(a[0], a[1], DECK + h), L2W(b[0], b[1], DECK + h), .035, MAT.steel, 'rail', 'stairs', 6); });

// top manhole with hinged cover (no davit)
manhole(onShell(0, 0).add(v3(0, -.1, 0)), UP, 'tmh', uB.clone(), DECK - TOP + .55);
// PSV nozzle -> inlet header -> two branches with interlocked isolation valves -> PSVs -> tail pipes to atmosphere with bird screens
const PX = 1.4, PZ = -2.0;
const pTop = nozzle(onShell(PX, PZ).add(v3(0, -.05, 0)), UP, .32, .4, 'psvnoz');
pipe([pTop, v3(PX, DECK + .6, PZ)], .32, MAT.pipe, 'psv');
cyl(v3(PX - 1.2, DECK + .6, PZ), v3(PX + 1.2, DECK + .6, PZ), .16, MAT.pipe, 'psv', 'piping');
const psvStem = [], tails = []; let psvBody = null;
for (const s of [-1, 1]) { const x = PX + s * 1.2;
  cyl(v3(x, DECK + .6, PZ), v3(x, DECK + 1.0, PZ), .13, MAT.pipe, 'psv', 'piping');
  cyl(v3(x, DECK + 1.0, PZ), v3(x, DECK + 1.4, PZ), .19, MAT.valve, 'psvblk', 'piping'); cyl(v3(x, DECK + 1.2, PZ), v3(x, DECK + 1.2, PZ + .5), .03, MAT.dark, 'psvblk', 'piping', 6);
  const hw = add(new THREE.TorusGeometry(.18, .025, 6, 18), MAT.wheel, 'psvblk', 'piping'); hw.position.set(x, DECK + 1.2, PZ + .52);
  const pb = cyl(v3(x, DECK + 1.4, PZ), v3(x, DECK + 1.9, PZ), .2, MAT.psv, 'psv', 'piping'); pb.userData.keep = true; if (!psvBody) psvBody = pb;
  const bon = add(new THREE.CylinderGeometry(.08, .16, .6, 14), MAT.psv, 'psv', 'piping'); bon.position.set(x, DECK + 2.2, PZ);
  const cap = add(new THREE.CylinderGeometry(.07, .07, .15, 10), MAT.red, 'psv', 'piping'); cap.userData.keep = true; cap.position.set(x, DECK + 2.55, PZ); psvStem.push(cap);
  const tail = [v3(x, DECK + 1.7, PZ), v3(x, DECK + 1.7, PZ + .7), v3(x, DECK + 4.6, PZ + .7)];
  pipe(tail, .22, MAT.pipe, 'tail'); tails.push(tail);
  // bird screen over the open end, and a small drain (weep) hole at the low point
  const scr = add(new THREE.CylinderGeometry(.14, .14, .02, 16, 1, true), MAT.screen, 'tail', 'piping'); scr.position.set(x, DECK + 4.62, PZ + .7);
  const scr2 = add(new THREE.CircleGeometry(.13, 16), MAT.screen, 'tail', 'piping'); scr2.rotation.x = -Math.PI / 2; scr2.position.set(x, DECK + 4.63, PZ + .7);
  cyl(v3(x, DECK + 4.4, PZ + .7), v3(x, DECK + 4.4, PZ + .7).add(v3(0, 0, -.02)), .02, MAT.dark, 'tail', 'piping', 6);
  for (const yy of [DECK + 2.6, DECK + 3.8]) { cyl(v3(x, yy, PZ + .7), v3(x, yy, PZ + .7 + .45), .03, MAT.steel, 'tail', 'piping', 6); }
}
// level transmitters (two radars) and the independent high-level switch, each on its own nozzle
for (const [a, b] of [[-2.2, 1.4], [-1.0, 2.4]]) { const q = L2W(0, 0, 0).add(v3(a, 0, b)); const top = nozzle(onShell(q.x, q.z).add(v3(0, -.05, 0)), UP, .15, .35, 'lt');
  cyl(top, v3(q.x, DECK + .7, q.z), .07, MAT.inst, 'lt', 'piping', 12); const d = add(new THREE.SphereGeometry(.32, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.inst, 'lt', 'piping'); d.position.set(q.x, DECK + .7, q.z); }
{ const top = nozzle(onShell(-2.5, -1.2).add(v3(0, -.05, 0)), UP, .1, .3, 'lt'); cyl(top, v3(-2.5, DECK + .9, -1.2), .05, MAT.inst, 'lt', 'piping', 8); box(v3(-2.5, DECK + 1.0, -1.2), .3, .25, .25, MAT.inst, 'lt', 'piping'); }
box(L2W(-HALF + .5, -HALF + .6, DECK + .75), .7, 1.5, .45, MAT.dark, 'jb', 'elec', -ROT);
function lamp(x, z, y0, h, mat) { cyl(v3(x, y0, z), v3(x, y0 + h, z), .05, mat, 'light', 'elec', 8);
  const b = box(v3(x, y0 + h, z), .8, .14, .22, mat, 'light', 'elec'); b.rotation.y = Math.atan2(z, -x); b.rotation.z = -.35; }
for (const [a, b] of [[-HALF, -HALF], [-HALF, HALF], [HALF, -HALF], [HALF, HALF]]) { const q = L2W(a * .97, b * .97, 0); lamp(q.x, q.z, DECK, 2.6, MAT.green); }
// stair lights and the yellow cable tray along the outer stringer
path.forEach(([a, yy], i) => { if (i % 34 !== 20) return; const p = ptAt(a, yy, W / 2 + .15); lamp(p.x, p.z, yy, 2.6, MAT.red); });
tube(path.map(([a, yy]) => ptAt(a, yy - .35, W / 2 + .2)), .07, MAT.ylw, 'tray', 'elec', 400);
// magenta cable tray ring under the platform edge
tube([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -.8]].map(([a, b]) => L2W(a * (HALF + .3), b * (HALF + .3), DECK - .4)), .08, MAT.mag, 'tray', 'elec', 200);
// lightning masts at the plot corners, grade lights
for (const [x, z] of [[-14.5, -14.5], [14.5, 14.5], [-14.5, 14.5], [14.5, -14.5]]) { cyl(v3(x, 0, z), v3(x, 27, z), .14, MAT.mast, 'mast', 'elec', 10); box(v3(x, .25, z), .8, .5, .8, MAT.conc, 'mast', 'elec'); }
for (const [x, z] of [[11.5, 5], [-4, -11.8], [-11.8, 3]]) lamp(x, z, 0, 4.5, MAT.red);

/* ---- under the sphere: bottom nozzle with flange, ROV, bottom manhole and the platform that serves both ---- */
const OA = Math.PI / NL * 2, od = v3(Math.cos(OA), 0, Math.sin(OA));
const bEnd = nozzle(v3(0, CY - R + .05, 0), v3(0, -1, 0), .3, .35, 'bnoz');
cyl(bEnd, v3(0, 2.2, 0), .15, MAT.pipe, 'outlet', 'piping', 14);
cyl(v3(0, 1.75, 0), v3(0, 2.2, 0), .26, MAT.valve, 'rov', 'piping'); box(v3(.45, 1.97, 0), .6, .45, .4, MAT.ylw, 'rov', 'piping');
pipe([v3(0, 1.75, 0), v3(0, .7, 0), od.clone().multiplyScalar(15.4).setY(.7)], .3, MAT.pipe, 'outlet');
for (const k of [11.5, 13]) { const p = od.clone().multiplyScalar(k).setY(.7); cyl(p.clone().addScaledVector(od, -.25), p.clone().addScaledVector(od, .25), .25, MAT.valve, 'outlet', 'piping');
  cyl(p, p.clone().setY(1.3), .03, MAT.dark, 'outlet', 'piping', 6); const w = add(new THREE.TorusGeometry(.22, .03, 6, 18), MAT.wheel, 'outlet', 'piping'); w.position.copy(p).setY(1.32); w.rotation.x = Math.PI / 2; }
// bottom manhole, straight above the platform
const BMA = .3, bmBase = v3(0, CY - Math.cos(BMA) * R, -Math.sin(BMA) * R), bmDir = v3(0, -Math.cos(BMA), -Math.sin(BMA));
const bmEnd = manhole(bmBase.clone().addScaledVector(bmDir, -.05), bmDir, 'bmh', v3(1, 0, 0));
const BPY = 1.25, z0 = bmEnd.z - 1.4, z1 = .9, zc = (z0 + z1) / 2, zl = z1 - z0;
const bpc = v3(0, BPY, zc);
box(bpc, 3.2, .08, zl, MAT.grate, 'bplat', 'stairs');
const crn = [[-1.6, z0], [1.6, z0], [1.6, z1], [-1.6, z1]];
for (const [x, z] of crn) { cyl(v3(x, 0, z), v3(x, BPY, z), .07, MAT.frame, 'bplat', 'stairs', 8); cyl(v3(x, BPY, z), v3(x, BPY + 1.0, z), .03, MAT.ylw, 'bplat', 'stairs', 6); }
for (const h of [.5, 1.0]) for (let i = 0; i < 4; i++) { const a = crn[i], b = crn[(i + 1) % 4];
  if (i === 3) { cyl(v3(a[0], BPY + h, a[1]), v3(a[0], BPY + h, a[1] - zl + 1.0), .03, MAT.ylw, 'bplat', 'stairs', 6); continue; }
  cyl(v3(a[0], BPY + h, a[1]), v3(b[0], BPY + h, b[1]), .03, MAT.ylw, 'bplat', 'stairs', 6); }
for (const s of [-.25, .25]) cyl(v3(-1.8, 0, z1 - .5 + s), v3(-1.8, BPY + 1.0, z1 - .5 + s), .03, MAT.frame, 'bplat', 'stairs', 6);
const rungs = []; for (let yy = .3; yy < BPY + .9; yy += .3) rungs.push(mtx(v3(-1.8, yy, z1 - .5), new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2), v3(1, 1, 1)));
inst(new THREE.CylinderGeometry(.02, .02, .5, 6), MAT.frame, rungs, 'bplat', 'stairs');

// fill line: grade -> riser beside the shell -> over the platform -> down onto its own nozzle at the top
const FA = 5.93, fr = R + 1.0, fx = Math.cos(FA) * fr, fz = Math.sin(FA) * fr;
const fTop = nozzle(onShell(3.0, 1.6).add(v3(0, -.05, 0)), UP, .25, .4, 'fill');
pipe([v3(Math.cos(FA) * 15.4, .8, Math.sin(FA) * 15.4), v3(fx, .8, fz), v3(fx, DECK - .7, fz), v3(fx, DECK - .7, 1.6), v3(3.0, DECK - .7, 1.6), fTop], .25, MAT.pipe, 'fill');
for (let k = 0; k < 4; k++) { const yy = CY + 1 + k * 2; const inr = Math.sqrt(Math.max(1, R * R - (yy - CY) ** 2)) + .05; cyl(v3(fx, yy, fz), v3(Math.cos(FA) * inr, yy, Math.sin(FA) * inr), .05, MAT.steel, 'fill', 'piping', 6); }
/* ------------------------------------------------------------------ tags, state, views, picking */
const TAGS = []; function tag(p, text, cls, key) { const el = document.createElement('div'); el.className = 'sp-tag' + (cls ? ' ' + cls : ''); el.textContent = text; el.style.display = 'none'; tagsEl.appendChild(el); TAGS.push({p, el, key}); return el; }
const tLevel = tag(v3(5, CY, 5), '', 'ok', 'fill'), tPsv = tag(v3(PX, DECK + 3, PZ), 'Set pressure reached: safety valve lifts', 'warn', 'psv'), tFlare = tag(v3(PX - 1.2, DECK + 6.2, PZ + .7), 'Vapour vents to atmosphere', 'warn', 'psv');
const st = {cut: false, anim: null, t0: 0, level: .45, mh: false, mhT: 0, mhA: 0};
const _s1 = L2W(rTop + 7, 4, DECK + 3.5), _s2 = L2W(HALF - .5, 0, DECK + .3);
const VIEWS = {stop: [[_s1.x, _s1.y, _s1.z], [_s2.x, _s2.y, _s2.z]], iso: [[37, 21, -5], [0, 10, 0]], front: [[0, 11, 44], [0, 10, 0]], top: [[0, 60, .5], [0, 0, 0]], plat: [[10, DECK + 7, 10], [1, DECK + .5, -.5]], under: [[5, 2.6, -13], [-.5, 1.8, -1.5]], stair: [[24, 10, 18], [2, 9, 4]]};
let tween = null;
function go(k, now) { const [p, t] = VIEWS[k]; P.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  if (now) { camera.position.set(...p); controls.target.set(...t); controls.update(); return wake(); }
  tween = {t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v3(...p), q1: v3(...t)}; wake(); }
const HIS = HI.clone();
const isHit = (key, part) => key && (part === key || (key === 'stair' && (part === 'landing' || part === 'rail')) || (key === 'deck' && part === 'post') || (key === 'leg' && part === 'ped'));
function highlight(key) { scene.traverse(o => { if (!o.isMesh || !o.userData.part || o.userData.merged) return; const hit = isHit(key, o.userData.part);
  if (o.userData.orig) { o.visible = !!hit; o.material = HI; return; }
  if (o.userData.m0 === undefined) o.userData.m0 = o.material; o.material = hit ? (o.userData.m0 === MAT.shell ? HIS : HI) : o.userData.m0; }); wake(); }
function setCut(on) { st.cut = on; HIS.clippingPlanes = on ? cutPlanes : null; HIS.clipIntersection = true; HIS.side = THREE.DoubleSide; HIS.needsUpdate = true; MAT.shell.clippingPlanes = on ? cutPlanes : null; MAT.shell.clipIntersection = true; MAT.shell.needsUpdate = true;
  innerM.clippingPlanes = on ? cutPlanes : null; innerM.clipIntersection = true; innerM.needsUpdate = true; inner.visible = on;
  liquid.visible = surf.visible = on || st.anim === 'fill'; setLevel(st.level); P.querySelector('[data-cut]').setAttribute('aria-pressed', on); wake(); }
function setLevel(f) { st.level = f; const y = CY - R + .12 + f * (2 * R - .24); levelPlane.constant = y; const rr = Math.sqrt(Math.max(0, (R - .12) ** 2 - (y - CY) ** 2)); surf.position.set(0, y, 0); surf.scale.setScalar(Math.max(.001, rr));
  tLevel.textContent = `Liquid level ${Math.round(f * 100)}%`; tLevel.className = 'sp-tag ' + (f > .86 ? 'warn' : 'ok'); tLevel._p = v3(rr * .7, y + .3, rr * .7);
  gauge.hidden = !(st.cut || st.anim === 'fill'); gauge.innerHTML = `Liquid level<br><b>${Math.round(f * 100)}%</b> <small>of the sphere's height</small><div class="bar"><i style="width:${Math.round(f * 100)}%"></i></div>${f >= .84 ? '<small>Maximum fill: about 85%, so the liquid has room to expand.</small>' : ''}`; }
setLevel(.45);
function applyLayers() { for (const b of P.querySelectorAll('[data-layer]')) G[b.dataset.layer].visible = b.getAttribute('aria-pressed') === 'true'; wake(); }
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const partOf = h => { const o = h.object; if (!o.userData.merged) return o.userData.part; const rg = o.userData.ranges; let lo = 0; for (let i = 0; i < rg.length; i++) if (rg[i][0] <= h.faceIndex) lo = i; else break; return rg[lo][1]; };
  const hits = ray.intersectObjects(Object.values(G).filter(g => g.visible), true).map(h => (h.part = partOf(h), h)).filter(h => h.part && h.object.visible && (!st.cut || h.part !== 'shell' || !(h.point.x > 0 && h.point.z > 0)));
  let k = hits[0] ? hits[0].part : null; if (k === 'landing' || k === 'rail') k = 'stair'; if (k === 'ped') k = 'leg'; if (k === 'slab') k = null; if (k === 'post') k = 'deck';
  selPart = k; highlight(k); info();
});
P.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-unlock')) return unlock();
  if (b.dataset.layer) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); applyLayers(); }
  else if (b.hasAttribute('data-cut')) setCut(!st.cut);
  else if (b.hasAttribute('data-mh')) { st.mh = !st.mh; b.setAttribute('aria-pressed', st.mh); st.mhT = performance.now(); wake(); }
  else if (b.dataset.view) go(b.dataset.view);
  else if (b.dataset.part) { selPart = selPart === b.dataset.part ? null : b.dataset.part; highlight(selPart); info(); }
  else if (b.dataset.anim === 'fill') { if (!st.cut) setCut(true); st.anim = 'fill'; st.t0 = performance.now(); setLevel(.1); go('iso'); }
  else if (b.dataset.anim === 'psv') { st.anim = 'psv'; st.t0 = performance.now(); go('plat'); }
  else if (b.hasAttribute('data-fs')) { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen().catch(() => {}); }
});

/* flow dots for the safety-valve animation */
const dotM = new THREE.MeshBasicMaterial({color: 0xff4d2e, depthTest: false}), dotG = new THREE.SphereGeometry(.16, 8, 6);
const relief = [v3(PX - 1.2, DECK + 1.7, PZ), ...tails[0].slice(1), v3(PX - 1.2, DECK + 7, PZ + .7)];
const dots = Array.from({length: 40}, () => { const m = new THREE.Mesh(dotG, dotM); m.renderOrder = 9; m.visible = false; G.fx.add(m); return m; });
const polyLen = pts => pts.reduce((s, p, i) => i ? s + p.distanceTo(pts[i - 1]) : 0, 0), RL = polyLen(relief);
const at = (pts, d) => { for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]); if (d <= l) return pts[i - 1].clone().lerp(pts[i], d / l); d -= l; } return pts[pts.length - 1].clone(); };

/* ------------------------------------------------------------------ loop: draws only when something changes */
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(view);
let raf = 0; const tmp = new THREE.Vector3();
function frame(now) {
  raf = 0; let again = false;
  if (tween) { const k = Math.min(1, (now - tween.t0) / 800), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); if (k >= 1) tween = null; else again = true; }
  if (controls.update()) again = true;
  const t = (now - st.t0) / 1000;
  { const goal = st.mh ? 1 : 0; if (Math.abs(st.mhA - goal) > .001) { st.mhA += Math.sign(goal - st.mhA) * Math.min(Math.abs(goal - st.mhA), .03); again = true; } MANHOLES.forEach((g, i) => { g.quaternion.copy(g.userData.q0); g.rotateZ(-st.mhA * 1.9); }); }
  if (st.anim === 'fill') { setLevel(Math.min(.85, .1 + t * .15)); if (t < 6) again = true; else st.anim = null; }
  if (st.anim === 'psv') psvBody.material = t < 9 ? HI : (selPart === 'psv' ? HI : MAT.psv);
  psvStem.forEach((c, i) => { c.position.y = DECK + 2.55 + (st.anim === 'psv' && i === 0 ? Math.min(.25, t * .8) * (t < 9 ? 1 : 0) : 0); });
  if (st.anim === 'psv') { if (t < 9) { again = true; dots.forEach((d, i) => { d.visible = true; d.position.copy(at(relief, ((t * 6 + i / dots.length * RL) % RL))); }); } else { st.anim = null; dots.forEach(d => d.visible = false); } }
  renderer.render(scene, camera);
  const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
  for (const tg of TAGS) { const show = (tg.key === 'fill' && (st.cut || st.anim === 'fill')) || (tg.key === 'psv' && st.anim === 'psv'); const p = tg.el._p || tg.p;
    tmp.copy(p).project(camera); if (!show || tmp.z > 1) { tg.el.style.display = 'none'; continue; }
    tg.el.style.display = ''; tg.el.style.left = ((tmp.x + 1) / 2 * w) + 'px'; tg.el.style.top = ((1 - tmp.y) / 2 * h) + 'px'; }
  if (again) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
controls.addEventListener('change', wake);
/* join static parts that share a material into one mesh per layer, so each frame draws a few dozen pieces, not hundreds.
   The originals stay (hidden) and only show, in yellow, when their part is selected. */
function mergeGroup(grp) {
  grp.updateMatrixWorld(true); const by = new Map();
  for (const o of grp.children) { if (!o.isMesh || o.isInstancedMesh || o.userData.keep || !o.userData.part) continue; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); }
  for (const [mat, list] of by) { if (list.length < 2) continue;
    const parts = [], ranges = []; let tri = 0, n = 0;
    for (const o of list) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld); ranges.push([tri, o.userData.part]); tri += g.attributes.position.count / 3; n += g.attributes.position.count; parts.push(g); o.visible = false; o.userData.orig = true; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const g of parts) { pos.set(g.attributes.position.array, off); nor.set(g.attributes.normal.array, off); off += g.attributes.position.array.length; g.dispose(); }
    const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); mg.computeBoundingSphere();
    const m = new THREE.Mesh(mg, mat); m.userData.merged = true; m.userData.ranges = ranges; m.userData.part = 'merged'; grp.add(m); }
}
for (const k of ['base', 'shell', 'stairs', 'piping', 'supports', 'fp', 'elec']) mergeGroup(G[k]);
go('iso', true); applyLayers(); size(); wake();
}
