/* Gate valve in 3D: how a gate valve works. Open and close it, cut it open, look through it (X-ray), watch the flow stop,
   and pull it apart into its parts. Generic OS&Y bolted-bonnet gate valve with flanged ends, not to scale.
   Loaded only on gate-valve-3d.html. */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
const P = document.getElementById('p-gv3d');
if (!document.getElementById('gv-css')) { const st = document.createElement('style'); st.id = 'gv-css'; st.textContent = `
#p-gv3d{--gv-stage:radial-gradient(120% 90% at 50% 12%,#FFFFFF 0%,#EEF2F7 62%,#DFE6EF 100%)}
:root[data-theme=dark] #p-gv3d{--gv-stage:radial-gradient(120% 90% at 50% 12%,#1E2633 0%,#121822 70%,#0B1018 100%)}
#p-gv3d [hidden]{display:none!important}
#p-gv3d .gv-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start;margin-top:12px}
#p-gv3d .gv-stage{position:relative;height:min(72vh,720px);min-height:420px;border:1px solid var(--rule);border-radius:16px;overflow:hidden;background:var(--gv-stage);touch-action:none}
#p-gv3d .gv-stage canvas{display:block;width:100%;height:100%}
#p-gv3d .gv-sw{position:relative;min-width:0}
#p-gv3d .gv-tour{position:absolute;left:12px;right:12px;top:12px;display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--rule);border-radius:12px;background:color-mix(in srgb,var(--sheet) 92%,transparent);backdrop-filter:blur(6px);z-index:3;box-shadow:0 4px 18px rgba(15,27,45,.08)}
#p-gv3d .gv-tour .t{flex:1;min-width:0}#p-gv3d .gv-tour b{display:block;font-size:15px;margin-bottom:2px}#p-gv3d .gv-tour p{margin:0;font-size:13.5px;line-height:1.45;color:var(--ink-2)}
#p-gv3d .gv-tour .n{font-size:12px;font-weight:700;color:var(--accent);white-space:nowrap;margin-top:2px}
#p-gv3d .gv-tour .nav{display:flex;gap:6px;flex:none}
#p-gv3d .gv-b{height:36px;padding:0 12px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
#p-gv3d .gv-b:hover{border-color:var(--accent)}#p-gv3d .gv-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
#p-gv3d .gv-b svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#p-gv3d button:focus-visible,#p-gv3d input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-gv3d .gv-hint{position:absolute;left:12px;bottom:10px;font-size:12px;color:var(--muted);z-index:2;pointer-events:none}
#p-gv3d .gv-state{position:absolute;right:12px;bottom:10px;z-index:2;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:99px;background:var(--sheet);border:1px solid var(--rule)}
#p-gv3d .gv-state.c{color:#B42318}#p-gv3d .gv-state.o{color:#147A4A}#p-gv3d .gv-state.m{color:#9A5B06}
#p-gv3d .gv-zoom{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px;border:1px solid var(--rule);border-radius:12px;background:color-mix(in srgb,var(--sheet) 92%,transparent)}
#p-gv3d .gv-zoom button{width:32px;height:32px;border:1px solid var(--rule-strong);border-radius:8px;background:var(--sheet);color:var(--ink);font:700 18px/1 system-ui,sans-serif;cursor:pointer}
#p-gv3d .gv-zt{width:32px;height:150px;position:relative}
#p-gv3d .gv-zt input[type=range]{position:absolute;left:50%;top:50%;width:150px;margin:0;transform:translate(-50%,-50%) rotate(-90deg)}
#p-gv3d .gv-zt input[type=range]{-webkit-appearance:none;appearance:none;height:6px;border-radius:99px;background:var(--rule-strong);cursor:pointer}
#p-gv3d .gv-zt input::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--accent);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)}
#p-gv3d .gv-zt input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:var(--accent);border:2px solid #fff}
@media (max-width:560px){#p-gv3d .gv-zt{height:110px}#p-gv3d .gv-zt input[type=range]{width:110px}}
#p-gv3d .gv-lbls{position:absolute;inset:0;pointer-events:none;z-index:2}
#p-gv3d .gv-lbl{position:absolute;transform:translate(-50%,-50%);font-size:12px;font-weight:700;white-space:nowrap;padding:3px 8px;border-radius:99px;background:var(--sheet);color:var(--ink);border:1px solid var(--rule-strong);box-shadow:0 2px 8px rgba(15,27,45,.12);pointer-events:auto;cursor:pointer}
#p-gv3d .gv-lbl.on{background:var(--accent);color:#fff;border-color:var(--accent)}
#p-gv3d .gv-side{display:flex;flex-direction:column;gap:12px;min-width:0}
#p-gv3d .gv-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:12px 14px}
#p-gv3d .gv-card h3{font-size:14px;margin:0 0 8px;color:var(--ink-2)}
#p-gv3d .gv-seg{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--rule-strong);border-radius:10px;overflow:hidden}
#p-gv3d .gv-seg button{height:36px;border:0;background:var(--sheet);font:inherit;font-size:13.5px;font-weight:650;color:var(--ink-2);cursor:pointer}
#p-gv3d .gv-seg button+button{border-left:1px solid var(--rule)}#p-gv3d .gv-seg button.on{background:var(--accent);color:#fff}
#p-gv3d input[type=range]{width:100%;accent-color:var(--accent)}
#p-gv3d .gv-rl{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-top:-2px}
#p-gv3d .gv-row{display:flex;gap:6px;margin-top:8px}#p-gv3d .gv-row .gv-b{flex:1}
#p-gv3d .gv-chk{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px}#p-gv3d .gv-chk label{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
#p-gv3d .gv-read{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#p-gv3d .gv-read div{border:1px solid var(--rule);border-radius:10px;padding:7px 10px}#p-gv3d .gv-read span{display:block;font-size:11.5px;color:var(--muted)}#p-gv3d .gv-read b{font-size:18px}
#p-gv3d .gv-warn{margin-top:10px;padding:8px 10px;border-radius:10px;background:#FFF7E6;border:1px solid #F3D9A8;color:#7A4B00;font-size:13px;line-height:1.45}
#p-gv3d .gv-info h3{color:var(--ink);font-size:16px;margin:0 0 6px}#p-gv3d .gv-info p{margin:0 0 8px;font-size:13.5px;line-height:1.5;color:var(--ink-2)}
#p-gv3d .gv-info dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:13px}#p-gv3d .gv-info dt{color:var(--muted)}#p-gv3d .gv-info dd{margin:0}
#p-gv3d .gv-parts{display:flex;flex-wrap:wrap;gap:6px}#p-gv3d .gv-parts button{height:30px;padding:0 10px;border:1px solid var(--rule-strong);border-radius:99px;background:var(--sheet);color:var(--ink);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
#p-gv3d .gv-parts button.on{background:var(--accent);border-color:var(--accent);color:#fff}
#p-gv3d .gv-fallback{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:30px;color:var(--ink-2)}
@media (max-width:980px){#p-gv3d .gv-wrap{grid-template-columns:minmax(0,1fr)}#p-gv3d .gv-stage{height:62vh;min-height:380px}}
@media (max-width:560px){#p-gv3d .gv-tour{position:static;margin-bottom:8px;box-shadow:none;background:var(--sheet);flex-wrap:wrap}#p-gv3d .gv-tour .nav{width:100%}#p-gv3d .gv-tour .nav .gv-b{flex:1}#p-gv3d .gv-tour p{font-size:13px}}
`; document.head.appendChild(st); }

/* ------------------------------------------------------------ parts: what each one does */
const PARTS = {
  body: {name: 'Body', fn: 'The pressure-containing shell. Flow enters one flanged end and leaves the other in a straight line, so a fully open gate valve has very little pressure drop.', mat: 'Cast carbon steel ASTM A216 WCB, or forged A105 in small sizes', note: 'Face-to-face length and flange drilling follow ASME B16.10 and B16.5.'},
  seats: {name: 'Seat rings', fn: 'Two rings, one on each side of the wedge. When the valve closes, the wedge is pushed down between them and presses on both, which seals the bore.', mat: '13% chrome steel or Stellite hard-facing', note: 'The upstream pressure pushes the wedge onto the downstream seat, which helps it seal.'},
  wedge: {name: 'Wedge (gate)', fn: 'The gate that moves straight up and down across the flow. Its faces are slightly tapered so it jams tight between the seats when closed. Fully up, it leaves the full bore open.', mat: 'Carbon steel with 13% chrome facing (typical API 600 trim)', note: 'Types: solid, flexible or split wedge. Use fully open or fully closed only, never part-open.'},
  stem: {name: 'Stem', fn: 'Connects the handwheel to the wedge. In this rising-stem (OS&Y) valve, the stem screws up when opening, so you can see the valve position from how far it sticks out.', mat: '13% chrome steel (ASTM A182 F6a)', note: 'The collar near the bottom is the backseat: fully open, it seals against the bonnet.'},
  bonnet: {name: 'Bonnet', fn: 'The cover bolted on top of the body. It holds the stuffing box and guides the stem. The wedge rises into it when the valve opens.', mat: 'Same as the body, usually A216 WCB', note: 'Bolted bonnet shown; pressure-seal bonnets are used for high-pressure classes.'},
  gasket: {name: 'Bonnet gasket', fn: 'Seals the joint between body and bonnet so fluid cannot leak out between the two flanges.', mat: 'Spiral wound stainless steel with graphite filler', note: ''},
  bolts: {name: 'Bonnet bolting', fn: 'Studs and nuts that clamp the bonnet to the body and squeeze the gasket.', mat: 'ASTM A193 B7 studs, A194 2H nuts', note: ''},
  packing: {name: 'Packing', fn: 'Soft rings packed around the stem inside the stuffing box. They stop fluid leaking along the stem while still letting it move.', mat: 'Flexible graphite rings', note: 'A slight stem leak is usually fixed by tightening the gland nuts evenly.'},
  gland: {name: 'Gland and gland flange', fn: 'Presses down on the packing. Tightening the two gland bolts squeezes the packing harder against the stem.', mat: 'Carbon steel or 13% chrome, eyebolts A193 B7', note: ''},
  yoke: {name: 'Yoke and stem nut', fn: 'The frame on top of the bonnet. It carries the stem nut (yoke sleeve), which the handwheel turns. The threaded stem passes through it, so turning the nut lifts or lowers the stem.', mat: 'Yoke in carbon steel, stem nut in bronze or ductile iron', note: 'OS&Y means outside screw and yoke: the threads are outside the fluid, away from corrosion.'},
  wheel: {name: 'Handwheel', fn: 'Turn it anticlockwise to open and clockwise to close. It turns the stem nut, not the stem, so the stem rises without spinning.', mat: 'Ductile iron or steel', note: 'Large or high-pressure valves often get a gearbox or an actuator instead.'}};
const ORDER = ['body', 'seats', 'wedge', 'stem', 'gasket', 'bolts', 'bonnet', 'packing', 'gland', 'yoke', 'wheel'];

/* ------------------------------------------------------------ tour */
const TOUR = [
  {t: 'Meet the gate valve', p: 'A gate valve starts or stops flow in a pipe. Drag to turn it round, scroll or pinch to zoom, and tap any part to learn what it does.', s: {view: 'solid', open: 1, ex: 0, flow: false}},
  {t: 'Inside, fully open', p: 'Cut open, you can see the wedge pulled up into the bonnet. Flow (blue) goes straight through the full bore, so there is almost no pressure drop.', s: {view: 'cut', open: 1, ex: 0, flow: true}},
  {t: 'Turn the handwheel to close', p: 'Turning the handwheel clockwise turns the stem nut. The stem screws down and pushes the wedge across the bore. Watch the flow shrink.', s: {view: 'cut', open: 0, ex: 0, flow: true, slow: true}},
  {t: 'Closed: the flow stops', p: 'The wedge is jammed between the two seat rings. Upstream fluid (left) is held back and nothing passes downstream. The stem is now low: you can see the valve is shut.', s: {view: 'cut', open: 0, ex: 0, flow: true}},
  {t: 'Never leave it half open', p: 'Part-open, the flow squeezes under the wedge as a fast jet. It wears the seats and wedge and makes the wedge vibrate. Use a globe valve to throttle.', s: {view: 'xray', open: .25, ex: 0, flow: true}},
  {t: 'Every part, pulled apart', p: 'The exploded view shows how the valve goes together. Tap a part, or a name in the Parts list, to see what it does. Tick Part labels to name every part.', s: {view: 'solid', open: 1, ex: 1, flow: false}}];

/* ------------------------------------------------------------ page */
P.innerHTML = `<div class="phead"><div><h1>Gate valve in 3D</h1><p>See how a gate valve works: open and close it, cut it open, look through it and pull it apart. Tap any part to learn what it does.</p></div></div>
 <div class="gv-wrap">
  <div class="gv-sw">
   <div class="gv-tour" role="region" aria-label="How it works, step by step"><div class="t"><span class="n" id="gvN"></span><b id="gvT"></b><p id="gvP"></p></div>
    <div class="nav"><button type="button" class="gv-b" id="gvPrev" aria-label="Previous step"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gv-b pri" id="gvNext">Next<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
  <div class="gv-stage" id="gvStage">
   <div class="gv-lbls" id="gvLbls"></div>
   <div class="gv-hint">Drag to turn · scroll or pinch to zoom · tap a part</div>
   <div class="gv-state" id="gvState" aria-live="polite"></div>
   <div class="gv-zoom" role="group" aria-label="Zoom"><button type="button" id="gvZin" aria-label="Zoom in">+</button><div class="gv-zt"><input type="range" id="gvZoom" min="0" max="100" value="40" aria-label="Zoom"></div><button type="button" id="gvZout" aria-label="Zoom out">−</button></div>
  </div></div>
  <div class="gv-side">
   <div class="gv-card"><h3>Valve position</h3>
    <input type="range" id="gvOpen" min="0" max="100" value="100" aria-label="Valve opening in percent">
    <div class="gv-rl"><span>Closed</span><span id="gvOpenV">100% open</span><span>Open</span></div>
    <div class="gv-row"><button type="button" class="gv-b" id="gvClose">Close</button><button type="button" class="gv-b" id="gvOpenB">Open</button><button type="button" class="gv-b pri" id="gvCycle"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Play</button></div>
    <div class="gv-read"><div><span>Flow area</span><b id="gvArea">100%</b></div><div><span>Stem rise</span><b id="gvRise">100%</b></div></div>
    <div class="gv-warn" id="gvWarn" hidden><b>Not for throttling.</b> Part-open, the flow jets under the wedge, wearing the seats and making the wedge vibrate. Open fully or close fully.</div></div>
   <div class="gv-card"><h3>View</h3>
    <div class="gv-seg" role="group" aria-label="View"><button type="button" data-v="solid">Solid</button><button type="button" data-v="cut" class="on">Cut-away</button><button type="button" data-v="xray">X-ray</button></div>
    <div style="margin-top:12px"><label for="gvEx" style="font-size:13px;font-weight:650;color:var(--ink-2)">Exploded view</label><input type="range" id="gvEx" min="0" max="100" value="0"><div class="gv-rl"><span>Assembled</span><span>Pulled apart</span></div></div>
    <div class="gv-chk" style="margin-top:8px"><label><input type="checkbox" id="gvFlow" checked> Show flow</label><label><input type="checkbox" id="gvLbl"> Part labels</label><label><input type="checkbox" id="gvSpin"> Turn slowly</label></div>
    <div class="gv-row"><button type="button" class="gv-b" id="gvReset">Reset view</button></div></div>
   <div class="gv-card gv-info" id="gvInfo" aria-live="polite"></div>
   <div class="gv-card"><h3>Parts</h3><div class="gv-parts" id="gvParts">${ORDER.map(k => `<button type="button" data-part="${k}">${PARTS[k].name}</button>`).join('')}</div></div>
  </div>
 </div>
 <h2 style="margin-top:28px;font-size:18px">How a gate valve works</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>On or off.</b> A gate valve is an isolation valve: fully open for flow with almost no pressure drop, fully closed to stop it. It is not made for throttling.</li>
 <li><b>Rising stem (OS&amp;Y).</b> The handwheel turns a nut in the yoke; the stem screws up or down without turning. A high stem means open, a low stem means closed.</li>
 <li><b>Wedge and seats.</b> The tapered wedge jams between two seat rings. Line pressure pushes it against the downstream seat, which helps it seal.</li>
 <li><b>Packing and gland.</b> Packing rings in the stuffing box seal around the moving stem; the gland bolts squeeze them tighter if the stem leaks.</li>
 <li>Compare with a globe valve on <a href="gate-vs-globe-valve.html">gate vs globe valve</a>, or see face-to-face sizes in <a href="valves.html">valve dimensions</a>.</li></ul>
 <p class="note" style="margin-top:10px">Generic model of an OS&amp;Y bolted-bonnet gate valve with flanged ends (API 600 style), simplified and not to scale. Materials shown are typical, not a specification.</p>`;
const $ = s => P.querySelector(s);
const stage = $('#gvStage'), lblBox = $('#gvLbls');

/* ------------------------------------------------------------ 3D */
let renderer = null;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { stage.insertAdjacentHTML('beforeend', '<div class="gv-fallback">The 3D view needs WebGL, which this browser has turned off. The steps above still explain how a gate valve works.</div>'); }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200);
const HOME = {pos: new THREE.Vector3(8.2, 5.9, 11.4), tgt: new THREE.Vector3(0, 2.5, 0)};
camera.position.copy(HOME.pos);
let controls = null;
const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0); /* keeps the back half (z < 0) */
if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.localClippingEnabled = true;
  stage.prepend(renderer.domElement);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  controls = new OrbitControls(camera, renderer.domElement); Object.assign(controls, {enableDamping: true, dampingFactor: .08, minDistance: 4, maxDistance: 30, autoRotateSpeed: .8});
  controls.target.copy(HOME.tgt); controls.update();
  const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(5, 10, 7); scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8899aa, .55));
}

/* materials: an outer (pressure) set that is cut or made see-through, and inner parts that stay whole */
const SEC = 0xC2410C; /* colour of cut faces */
const mk = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .55, roughness: o.r ?? .42, side: o.side ?? THREE.FrontSide, ...(o.x || {})});
const M = {body: mk(0x5B6B7F), bonnet: mk(0x5B6B7F), yoke: mk(0x4A5A6E), flangeFace: mk(0x8A97A6, {r: .3}), trim: mk(0xC9CED6, {m: .85, r: .22}), seat: mk(0xD9B44A, {m: .8, r: .25}),
  stem: mk(0xD5DAE1, {m: .9, r: .18}), bolt: mk(0x2E3440, {m: .6, r: .5}), gasket: mk(0x23272F, {m: .2, r: .7}), packing: mk(0x3B3F46, {m: .1, r: .9}), nut: mk(0xB8873B, {m: .8, r: .3}),
  wheel: mk(0xB4232A, {m: .35, r: .45}), thread: mk(0x9AA3AE, {m: .9, r: .3})};
const OUTER = ['body', 'bonnet', 'flangeFace', 'gasket', 'packing', 'seat', 'yoke'];
const capMat = new THREE.MeshBasicMaterial({color: SEC, side: THREE.BackSide, clippingPlanes: [cut]});
const parts = {}, meshPart = new Map();
function grp(id) { const g = new THREE.Group(); g.name = id; parts[id] = {g, home: new THREE.Vector3(), ex: new THREE.Vector3()}; scene.add(g); return g; }
function add(g, geo, mat, part, cutable) { const m = new THREE.Mesh(geo, mat); m.userData.part = part; meshPart.set(m, part); g.add(m);
  if (cutable) { const c = new THREE.Mesh(geo, capMat); c.userData.part = part; c.userData.cap = true; c.visible = false; m.add(c); m.userData.capMesh = c; } return m; }
/* hollow solid of revolution about Y from [r, y] profile points (closed outline) */
const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const ring = (ri, ro, y0, y1, seg = 64) => lathe([[ri, y0], [ro, y0], [ro, y1], [ri, y1], [ri, y0]], seg);
const alongX = g => g.rotateZ(-Math.PI / 2); /* lathe axis Y → X */
/* flat plate between y0 and y1 from an outline with an optional hole; outlines: ['e', rx, rz] ellipse or ['c', r] circle */
const outline = (o, path) => { const [t, a, b = a] = o; path.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0); return path; };
function plate(out, hole, y0, y1) { const sh = outline(out, new THREE.Shape()); if (hole) sh.holes.push(outline(hole, new THREE.Path()));
  return new THREE.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false, curveSegments: 48}).rotateX(-Math.PI / 2).translate(0, y0, 0); }
/* body cavity is flat: narrow along the flow (x), wide across it (z) */
const CX = .5, CZ = .98;
const BORE = .78, FTF = 2.67;

/* body: two flanged run halves, the wedge chamber, bottom and the bonnet flange */
{ const g = grp('body');
  const half = s => { const x0 = .3, x1 = FTF / 2; /* profile along the lathe axis (becomes X) */
    const pts = [[BORE, x0], [1.0, x0], [1.0, x1 - .42], [1.06, x1 - .3], [1.42, x1 - .3], [1.42, x1 - .04], [1.02, x1 - .04], [1.02, x1], [BORE, x1], [BORE, x0]];
    const geo = alongX(lathe(pts)); if (s < 0) geo.rotateY(Math.PI); return geo; };
  add(g, half(1), M.body, 'body', true); add(g, half(-1), M.body, 'body', true);
  add(g, plate(['e', CX + .12, CZ + .12], ['e', CX, CZ], -1.08, 1.1), M.body, 'body', true);   /* cavity walls */
  add(g, plate(['e', CX + .12, CZ + .12], null, -1.22, -1.08), M.body, 'body', true);            /* bottom */
  add(g, plate(['c', 1.24], ['e', CX, CZ], 1.08, 1.24), M.body, 'body', true);                    /* body flange to bonnet */
  /* bolt holes on the end flanges (dark studs to read as holes) */
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .3, 16).rotateZ(Math.PI / 2), M.bolt);
    h.position.set(s * (FTF / 2 - .17), Math.sin(a) * 1.21, Math.cos(a) * 1.21); h.userData.part = 'body'; meshPart.set(h, 'body'); g.add(h); } }
/* seat rings */
{ const g = grp('seats'); for (const s of [-1, 1]) { const geo = alongX(ring(BORE - .02, .93, -.05, .05)); geo.translate(s * .27, 0, 0); add(g, geo, M.seat, 'seats', true); } parts.seats.ex.set(0, 0, 1.6); }
/* gasket and bonnet bolting */
{ const g = grp('gasket'); add(g, ring(1.0, 1.18, 1.24, 1.27), M.gasket, 'gasket', true); parts.gasket.ex.set(0, .8, 0); }
{ const g = grp('bolts'); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, x = Math.cos(a) * 1.13, z = Math.sin(a) * 1.13;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .62, 12), M.bolt); st.position.set(x, 1.25, z); st.userData.part = 'bolts'; meshPart.set(st, 'bolts'); g.add(st);
    for (const y of [1.02, 1.5]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .09, 6), M.bolt); n.position.set(x, y, z); n.userData.part = 'bolts'; meshPart.set(n, 'bolts'); g.add(n); } }
  parts.bolts.ex.set(0, 1.5, 0); }
/* bonnet: flange, shell, top, stuffing box, backseat bushing */
{ const g = grp('bonnet');
  add(g, plate(['c', 1.24], ['e', CX, CZ], 1.27, 1.44), M.bonnet, 'bonnet', true);
  add(g, plate(['e', CX + .1, CZ + .1], ['e', CX, CZ], 1.44, 2.56), M.bonnet, 'bonnet', true);
  add(g, plate(['e', CX + .1, CZ + .1], ['c', .2], 2.56, 2.7), M.bonnet, 'bonnet', true);
  add(g, ring(.2, .34, 2.7, 3.12), M.bonnet, 'bonnet', true);                        /* stuffing box */
  add(g, ring(.11, .2, 2.44, 2.56), M.trim, 'bonnet', true);                         /* backseat bushing */
  for (const s of [-1, 1]) { const lug = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .22), M.bonnet); lug.position.set(0, 2.78, s * .44); lug.userData.part = 'bonnet'; meshPart.set(lug, 'bonnet'); g.add(lug); }
  parts.bonnet.ex.set(0, 1.9, 0); }
/* packing and gland */
{ const g = grp('packing'); for (let i = 0; i < 4; i++) add(g, ring(.095, .195, 2.74 + i * .085, 2.81 + i * .085, 40), M.packing, 'packing', true); parts.packing.ex.set(0, 3.0, 0); }
{ const g = grp('gland'); add(g, ring(.1, .19, 3.08, 3.3, 40), M.trim, 'gland', true);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(.32, .08, 1.08), M.trim); pl.position.set(0, 3.34, 0); pl.userData.part = 'gland'; meshPart.set(pl, 'gland'); g.add(pl);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .74, 10), M.bolt); b.position.set(0, 3.12, s * .44); b.userData.part = 'gland'; meshPart.set(b, 'gland'); g.add(b);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .07, 6), M.bolt); n.position.set(0, 3.42, s * .44); n.userData.part = 'gland'; meshPart.set(n, 'gland'); g.add(n); }
  parts.gland.ex.set(0, 3.6, 0); }
/* yoke with stem nut */
{ const g = grp('yoke');
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.7, .3), M.yoke); arm.position.set(s * .52, 3.55, 0); arm.userData.part = 'yoke'; meshPart.set(arm, 'yoke'); g.add(arm);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.2, .1, .5), M.yoke); foot.position.set(s * .52, 2.75, 0); foot.userData.part = 'yoke'; meshPart.set(foot, 'yoke'); g.add(foot); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.24, .24, .44), M.yoke); top.position.set(0, 4.5, 0); top.userData.part = 'yoke'; meshPart.set(top, 'yoke'); g.add(top);
  add(g, ring(.095, .22, 4.62, 4.86, 32), M.nut, 'yoke', false);
  parts.yoke.ex.set(0, 4.3, 0); }
/* handwheel (turns with opening) */
let wheelSpin;
{ const g = grp('wheel'); wheelSpin = new THREE.Group(); wheelSpin.position.y = 4.9; g.add(wheelSpin);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.95, .055, 14, 80).rotateX(Math.PI / 2), M.wheel); rim.userData.part = 'wheel'; meshPart.set(rim, 'wheel'); wheelSpin.add(rim);
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .78, 10).rotateZ(Math.PI / 2), M.wheel); sp.position.x = .54; const h = new THREE.Group(); h.rotation.y = i * Math.PI / 2; h.add(sp); sp.userData.part = 'wheel'; meshPart.set(sp, 'wheel'); wheelSpin.add(h); }
  const hub = new THREE.Mesh(ring(.1, .2, -.08, .08, 24), M.wheel); hub.userData.part = 'wheel'; meshPart.set(hub, 'wheel'); wheelSpin.add(hub);
  const mark = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), M.trim); mark.position.set(.95, .06, 0); mark.userData.part = 'wheel'; meshPart.set(mark, 'wheel'); wheelSpin.add(mark); /* shows the turning */
  parts.wheel.ex.set(0, 5.2, 0); }
/* wedge and stem move together with the opening */
const TRAVEL = 1.66;
{ const g = grp('wedge');
  const geo = new THREE.CylinderGeometry(.86, .86, .44, 64, 1).rotateZ(Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = .78 + .22 * (y + .86) / 1.72; p.setX(i, p.getX(i) * t); } /* tapered faces: thicker at the top */
  geo.computeVertexNormals(); add(g, geo, M.trim, 'wedge', false);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.3, .34, .5), M.trim); neck.position.y = .96; neck.userData.part = 'wedge'; meshPart.set(neck, 'wedge'); g.add(neck);
  parts.wedge.ex.set(0, 0, 3.0); }
{ const g = grp('stem'); const L = 4.15;
  const smooth = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 2.2, 24), M.stem); smooth.position.y = 1.0 + 1.1; smooth.userData.part = 'stem'; meshPart.set(smooth, 'stem'); g.add(smooth);
  const thr = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, L - 2.2, 24), M.thread); thr.position.y = 1.0 + 2.2 + (L - 2.2) / 2; thr.userData.part = 'stem'; meshPart.set(thr, 'stem'); g.add(thr);
  for (let y = 3.3; y < 1.0 + L - .05; y += .07) { const t = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 6, 24).rotateX(Math.PI / 2), M.stem); t.position.y = y; t.userData.part = 'stem'; meshPart.set(t, 'stem'); g.add(t); }
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .08, 24), M.stem); collar.position.y = 1.46; collar.userData.part = 'stem'; meshPart.set(collar, 'stem'); g.add(collar); /* backseat */
  parts.stem.ex.set(0, 1.2, 3.0); }

/* see-through pipe stubs either side, so the flow can be seen entering and leaving */
const stubs = new THREE.Group(); scene.add(stubs);
for (const s of [-1, 1]) { const m = new THREE.Mesh(alongX(ring(BORE, BORE + .05, 0, 1.9, 48)), new THREE.MeshStandardMaterial({color: 0x9FB3C8, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide})); m.geometry.translate(s > 0 ? FTF / 2 : -FTF / 2 - 1.9, 0, 0); stubs.add(m); }

/* flow particles: blue going through, darker when held back by the wedge */
const NP = 1100, X0 = -FTF / 2 - 1.9, X1 = FTF / 2 + 1.9, pos = new Float32Array(NP * 3), col = new Float32Array(NP * 3), pv = new Float32Array(NP);
const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flowGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const flow = new THREE.Points(flowGeo, new THREE.PointsMaterial({size: .1, map: dot, vertexColors: true, transparent: true, depthWrite: false})); scene.add(flow);
const spawn = (i, x) => { let y, z; do { y = (Math.random() * 2 - 1) * (BORE - .07); z = (Math.random() * 2 - 1) * (BORE - .07); } while (y * y + z * z > (BORE - .07) ** 2); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; pv[i] = .8 + Math.random() * .4; };
for (let i = 0; i < NP; i++) spawn(i, X0 + Math.random() * (X1 - X0));

/* ------------------------------------------------------------ state */
const S = {open: 1, openT: 1, ex: 0, exT: 0, view: 'cut', flow: true, spin: false, sel: null, step: 0, cycle: false};
let need = 3;
for (const k of ORDER) parts[k].home.copy(parts[k].g.position);
const blocked = (y, z, yc) => (y - yc) ** 2 + z * z < .86 ** 2;
function areaFrac(open) { const yc = open * TRAVEL; let a = 0, n = 0; for (let y = -BORE; y <= BORE; y += .02) for (let z = -BORE; z <= BORE; z += .02) { if (y * y + z * z > BORE * BORE) continue; n++; if (!blocked(y, z, yc)) a++; } return a / n; }
const AREA = Array.from({length: 101}, (_, i) => areaFrac(i / 100));
function applyView() {
  const cutOn = S.view === 'cut', x = S.view === 'xray';
  for (const k of OUTER) { const m = M[k]; m.clippingPlanes = cutOn ? [cut] : []; m.side = cutOn ? THREE.DoubleSide : THREE.FrontSide; m.transparent = x; m.opacity = x ? .16 : 1; m.depthWrite = !x; m.needsUpdate = true; }
  for (const m of [M.bolt]) { m.clippingPlanes = cutOn ? [cut] : []; m.transparent = x; m.opacity = x ? .3 : 1; m.depthWrite = !x; m.needsUpdate = true; }
  scene.traverse(o => { if (o.userData.cap) o.visible = cutOn; });
  P.querySelectorAll('.gv-seg button').forEach(b => b.classList.toggle('on', b.dataset.v === S.view)); need = 3; }
function ui() {
  const o = Math.round(S.open * 100); $('#gvOpen').value = Math.round(S.openT * 100); $('#gvOpenV').textContent = `${Math.round(S.openT * 100)}% open`;
  $('#gvArea').textContent = Math.round(AREA[o] * 100) + '%'; $('#gvRise').textContent = o + '%';
  $('#gvWarn').hidden = !(o > 3 && o < 95);
  const st = $('#gvState'); st.textContent = o <= 1 ? 'Closed: no flow' : o >= 99 ? 'Fully open' : `Part open (${o}%)`; st.className = 'gv-state ' + (o <= 1 ? 'c' : o >= 99 ? 'o' : 'm');
  $('#gvEx').value = Math.round(S.exT * 100); $('#gvFlow').checked = S.flow; $('#gvLbl').checked = S.lbl; $('#gvSpin').checked = S.spin; }
function info(k) { const box = $('#gvInfo'); S.sel = k || null;
  P.querySelectorAll('.gv-parts button').forEach(b => b.classList.toggle('on', b.dataset.part === S.sel));
  highlight();
  if (!k) { box.innerHTML = `<h3>Tap a part</h3><p>Tap the valve or a part name to see what it does. Use the steps at the top for a guided tour.</p>`; return; }
  const p = PARTS[k]; box.innerHTML = `<h3>${p.name}</h3><p>${p.fn}</p><dl><dt>Usually</dt><dd>${p.mat}</dd>${p.note ? `<dt>Note</dt><dd>${p.note}</dd>` : ''}</dl>`; }
/* highlight the selected part with a glow */
const glowMats = new Map();
function highlight() { for (const [m, pk] of meshPart) { if (!m.isMesh) continue;
    if (pk === S.sel) { if (!glowMats.has(m)) { glowMats.set(m, m.material); const g = m.material.clone(); g.emissive = new THREE.Color(0x1849A9); g.emissiveIntensity = .55; m.material = g; } }
    else if (glowMats.has(m)) { m.material.dispose(); m.material = glowMats.get(m); glowMats.delete(m); } } need = 3; }
function setStep(i) { S.step = (i + TOUR.length) % TOUR.length; const t = TOUR[S.step], s = t.s;
  $('#gvN').textContent = `Step ${S.step + 1} of ${TOUR.length}`; $('#gvT').textContent = t.t; $('#gvP').textContent = t.p; $('#gvNext').firstChild.textContent = S.step === TOUR.length - 1 ? 'Start again' : 'Next';
  S.view = s.view; S.openT = s.open; S.exT = s.ex; S.flow = s.flow; S.cycle = false; S.slow = !!s.slow; S.goal = s.ex ? 'ex' : 'home'; camGo = true;
  if (S.step === 3) info('seats'); else if (S.step === 4) info('wedge'); else if (S.step === 0) info(null);
  applyView(); ui(); need = 3; }

/* ------------------------------------------------------------ labels */
const LBL = {}; for (const k of ORDER) { const d = document.createElement('div'); d.className = 'gv-lbl'; d.textContent = PARTS[k].name; d.dataset.part = k; d.hidden = true; lblBox.appendChild(d); LBL[k] = d; }
const ANCH = {wheel: [.95, 4.9, .3], yoke: [-.6, 3.9, .15], gland: [.3, 3.36, .6], packing: [-.25, 2.95, .2], stem: [-.15, 2.6, 0], bonnet: [.62, 2.0, .6], bolts: [1.05, 1.55, .6], gasket: [-1.15, 1.26, .4], wedge: [-.1, 0, .5], seats: [.27, -.85, .4], body: [-1.3, -.7, .7]};
const v3 = new THREE.Vector3();
function placeLabels() { const w = stage.clientWidth, h = stage.clientHeight;
  for (const k of ORDER) { const d = LBL[k]; if (!S.lbl || !renderer) { d.hidden = true; continue; }
    v3.set(...ANCH[k]); parts[k].g.localToWorld(v3); v3.project(camera);
    if (v3.z > 1) { d.hidden = true; continue; } d.hidden = false; d.style.left = ((v3.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v3.y) / 2 * h) + 'px'; d.classList.toggle('on', S.sel === k); } }

/* ------------------------------------------------------------ loop */
let camGo = false, last = performance.now(), visible = true;
const EXCAM = {pos: new THREE.Vector3(12.5, 16.5, 19), tgt: new THREE.Vector3(0, 5.6, 1)};
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!renderer || !visible || document.hidden) return;
  /* opening: steady speed when moving to a target, like turning a handwheel */
  if (S.cycle && Math.abs(S.open - S.openT) < .001) { S.openT = S.openT > .5 ? 0 : 1; }
  const sp = S.slow ? .22 : .5, d = S.openT - S.open; if (Math.abs(d) > .0005) { S.open += Math.sign(d) * Math.min(Math.abs(d), sp * dt); ui(); need = 2; } else if (S.slow) S.slow = false;
  const de = S.exT - S.ex; if (Math.abs(de) > .001) { S.ex += de * Math.min(1, dt * 4); need = 2; }
  const yc = S.open * TRAVEL, e = S.ex * S.ex * (3 - 2 * S.ex);
  parts.wedge.g.position.set(0, yc, 0); parts.stem.g.position.set(0, yc, 0);
  wheelSpin.rotation.y = -S.open * Math.PI * 2 * 3;                      /* anticlockwise from above to open */
  for (const k of ORDER) { const p = parts[k]; const base = k === 'wedge' || k === 'stem' ? new THREE.Vector3(0, yc, 0) : p.home; p.g.position.copy(base).addScaledVector(p.ex, e); }
  /* the two seat rings move apart in the exploded view */
  parts.seats.g.children.forEach((m, i) => { m.position.x = (i ? 1 : -1) * e * .9; });
  /* camera moves for the tour and for the exploded view */
  if (camGo && controls) { const goal = S.goal === 'ex' ? EXCAM : HOME; camera.position.lerp(goal.pos, Math.min(1, dt * 2.5)); controls.target.lerp(goal.tgt, Math.min(1, dt * 2.5)); if (camera.position.distanceTo(goal.pos) < .05) camGo = false; need = 2; }
  /* flow */
  flow.visible = S.flow && S.ex < .05; stubs.visible = flow.visible;
  if (flow.visible) { const A = AREA[Math.round(S.open * 100)], boost = 1 + (A > 0 ? Math.min(3, (1 - A) / Math.max(A, .08)) : 0);
    for (let i = 0; i < NP; i++) { let x = pos[i * 3]; const y = pos[i * 3 + 1], z = pos[i * 3 + 2], blk = blocked(y, z, yc);
      let v = 1.3 * pv[i] * dt; if (Math.abs(x) < .7 && !blk) v *= boost;
      if (blk && x < -.3 && x + v >= -.36) { x = Math.max(x, -.36 + Math.random() * .05); col[i * 3] = .1; col[i * 3 + 1] = .28; col[i * 3 + 2] = .62;
        if (A > 0 && Math.random() < dt * .6) { spawn(i, X0 + Math.random() * 1.5); continue; } }
      else { if (blk && x > -.3 && x < .3) { spawn(i, X0); x = X0; } x += v; col[i * 3] = .2; col[i * 3 + 1] = .55; col[i * 3 + 2] = .98; }
      if (x > X1) { spawn(i, X0); x = X0; if (A === 0) { pos[i * 3] = X0 + Math.random() * (-.3 - X0); continue; } }
      pos[i * 3] = x; }
    flowGeo.attributes.position.needsUpdate = true; flowGeo.attributes.color.needsUpdate = true; need = 1; }
  if (controls) { controls.autoRotate = S.spin; if (controls.update() || S.spin) need = Math.max(need, 1); }
  if (need > 0) { renderer.render(scene, camera); placeLabels(); syncZoom(); need--; }
}
function resize() { if (!renderer) return; const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 560 ? 48 : 38; camera.updateProjectionMatrix(); need = 3; }
if (renderer) { renderer.setAnimationLoop(frame); new ResizeObserver(resize).observe(stage); resize();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; need = 3; }).observe(stage);
  controls.addEventListener('start', () => { camGo = false; });
  controls.addEventListener('change', () => { need = Math.max(need, 2); });
  /* tap a part */
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = renderer.domElement.getBoundingClientRect();
    ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
    const CUTP = new Set(['body', 'seats', 'gasket', 'bonnet', 'packing', 'yoke']);
    const hits = ray.intersectObjects(Object.values(parts).map(p => p.g), true).filter(h => h.object.visible && !h.object.userData.cap && !(S.view === 'cut' && CUTP.has(h.object.userData.part) && h.point.z > .001));
    const hit = S.view === 'xray' ? hits.find(h => !['body', 'bonnet', 'yoke', 'gasket', 'bolts'].includes(h.object.userData.part)) || hits[0] : hits[0];
    info(hit ? hit.object.userData.part : null); }); }

/* ------------------------------------------------------------ zoom slider: 100 = closest */
const ZMIN = 4, ZMAX = 30, zToD = v => ZMIN * Math.pow(ZMAX / ZMIN, 1 - v / 100), dToZ = d => Math.round(100 * (1 - Math.log(d / ZMIN) / Math.log(ZMAX / ZMIN)));
function setZoom(v) { if (!controls) return; v = Math.max(0, Math.min(100, v)); const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).addScaledVector(dir, zToD(v)); camGo = false; controls.update(); $('#gvZoom').value = v; zSync = v; need = 3; }
let zSync = 0, zDrag = false; function syncZoom() { if (!controls || zDrag) return; const v = dToZ(camera.position.distanceTo(controls.target)); if (v !== zSync) { zSync = v; $('#gvZoom').value = v; } }
$('#gvZoom').addEventListener('input', e => setZoom(+e.target.value));
$('#gvZoom').addEventListener('pointerdown', () => { zDrag = true; }); addEventListener('pointerup', () => { zDrag = false; }); addEventListener('pointercancel', () => { zDrag = false; });
$('#gvZoom').addEventListener('pointerdown', () => { zDrag = true; }); addEventListener('pointerup', () => { zDrag = false; });

/* ------------------------------------------------------------ controls */
$('#gvOpen').addEventListener('input', e => { S.cycle = false; S.slow = false; S.openT = e.target.value / 100; S.open = S.openT; ui(); need = 3; });
$('#gvEx').addEventListener('input', e => { S.exT = e.target.value / 100; S.goal = S.exT > .3 ? 'ex' : 'home'; camGo = true; need = 3; });
P.addEventListener('click', e => { const b = e.target.closest('button,.gv-lbl'); if (!b) return;
  if (b.dataset.v) { S.view = b.dataset.v; applyView(); }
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
P.addEventListener('change', e => { const t = e.target;
  if (t.id === 'gvFlow') S.flow = t.checked; else if (t.id === 'gvLbl') S.lbl = t.checked; else if (t.id === 'gvSpin') S.spin = t.checked; need = 3; });
if (matchMedia('(prefers-reduced-motion: reduce)').matches) S.spin = false;
setStep(0); info(null); applyView(); ui();
window.renderGV3D = () => { resize(); need = 3; };
