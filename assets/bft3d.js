/* Butterfly valves in 3D: one valve in full detail (body, disc, stem, taper pins, bearings, thrust bearing, bottom cover,
   packing, gland, seat and retainer, flanges, gaskets, bolts, bracket and operator). Switch type (concentric, single, double,
   triple offset) and body style (double flanged, lug, wafer); pull it apart, cut it open, turn the disc, take the tour.
   Conceptual, for learning: offsets are drawn larger than real. The model is Pro; free users see a picture.
   Drawn only when something changes. three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const P = document.getElementById('p-bft3d');
const VER = '20261228a';
let PRO = null;
const FREE_PREVIEW = /[?&]free=1/.test(location.search) || location.hash === '#free';
const isPro = () => !FREE_PREVIEW && (!!window.__bftPreviewPro || !!(PRO && PRO.active()));
import('./procore.js?v=' + VER).then(m => { PRO = m; }).catch(() => {}).finally(() => boot());
document.addEventListener('pro-change', () => boot());
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const T = {
  con: {name: 'Concentric', alt: 'Zero offset, resilient seated', off: 0, rub: 25,
    how: 'The stem passes through the middle of the disc and the middle of the pipe. The disc edge squeezes into a rubber liner all the way round, so it rubs the liner near the stem at every angle and around the edge through the first 20 to 30 degrees of opening.',
    use: 'Water, cooling water, fire water, HVAC and other low-pressure utilities.'},
  so: {name: 'Single offset', alt: 'Stem behind the seat', off: 1, rub: 15,
    how: 'The stem is moved behind the sealing face (offset 1), so the seal ring runs unbroken all the way round the disc. The disc still rubs the seat over the last part of closing. This design is now uncommon: most makers moved on to double offset.',
    use: 'Low-pressure general service; seen in older plants.'},
  do: {name: 'Double offset', alt: 'High-performance butterfly valve', off: 2, rub: 4,
    how: 'The stem is behind the seat (offset 1) and also moved to one side of the pipe centreline (offset 2). This gives a cam action: after a few degrees of opening the disc swings clear of the seat, so it only touches the seat at the very end of closing. Wear is low and torque is lower.',
    use: 'Process isolation and control: hydrocarbons, chemicals, moderate-temperature steam.'},
  to: {name: 'Triple offset', alt: 'Metal-seated, torque-seated', off: 3, rub: .5,
    how: 'Offsets 1 and 2, plus a conical seat whose axis is tilted from the pipe axis (offset 3). The disc rolls into the cone and touches the metal seat only at the closed position, with no rubbing at all. The valve is closed by torque, giving tight metal-to-metal shut-off.',
    use: 'Critical tight shut-off: high-temperature steam, hydrocarbons, fire-safe isolation, cryogenic service.'},
};

if (!document.getElementById('bft-css')) { const st = document.createElement('style'); st.id = 'bft-css'; st.textContent = `
#p-bft3d .sp-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0}
#p-bft3d .sp-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
@media(max-width:980px){#p-bft3d .sp-wrap{grid-template-columns:1fr}}
#p-bft3d .sp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
#p-bft3d .sp-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--rule-strong,#cbd5e1);background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-bft3d .sp-chip[aria-pressed=true]{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}
#p-bft3d .sp-seg{display:inline-flex;border:1px solid var(--rule-strong,#cbd5e1);border-radius:999px;overflow-x:auto;max-width:100%;scrollbar-width:none}
#p-bft3d .sp-seg button{flex:none;white-space:nowrap;min-height:34px;padding:0 12px;border:0;background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer}
#p-bft3d .sp-seg button[aria-pressed=true]{background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9);font-weight:650}
#p-bft3d .sp-sep{flex:1}
#p-bft3d .bf-types{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 10px}
#p-bft3d .bf-types button{font:inherit;text-align:left;border:1px solid var(--rule,#dce3ee);background:var(--sheet,#fff);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink,#0f1b2d)}
#p-bft3d .bf-types button b{display:block;font-size:14.5px}#p-bft3d .bf-types button span{font-size:12.5px;color:var(--muted,#5b6b80)}
#p-bft3d .bf-types button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff)}
#p-bft3d .bf-tnav{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}#p-bft3d .bf-tnav button:disabled{opacity:.45}
#p-bft3d .bf-ang{display:inline-flex;align-items:center;gap:8px;font-size:13.5px}#p-bft3d .bf-ang input{width:170px;accent-color:var(--accent,#1849A9)}#p-bft3d .bf-ang b{min-width:44px;font-variant-numeric:tabular-nums}
#p-bft3d .sp-view{position:relative;border:1px solid var(--rule,#dce3ee);border-radius:14px;overflow:hidden;background:linear-gradient(#e9eef5,#cfd6df);height:min(68vh,580px);min-height:360px;touch-action:none}
html[data-theme=dark] #p-bft3d .sp-view{background:linear-gradient(#1b2433,#0f1622)}
#p-bft3d .sp-view canvas{display:block;width:100%;height:100%;cursor:grab}#p-bft3d .sp-view:fullscreen{border-radius:0;height:100vh}
#p-bft3d .bf-tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#p-bft3d .bf-tag{position:absolute;transform:translate(-50%,-100%);background:#0B1F4D;color:#fff;font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:7px;white-space:nowrap}
#p-bft3d .bf-tag small{display:block;font-weight:500;font-size:11px;opacity:.85}
#p-bft3d .bf-tag.c{background:#FEF2F2;color:#991B1B;border:1px solid #FCA5A5}#p-bft3d .bf-tag.k{background:#F0FDF4;color:#166534;border:1px solid #86EFAC}#p-bft3d .bf-tag.s{background:#EFF6FF;color:#1E3A8A;border:1px solid #93C5FD}
#p-bft3d .bf-tag.o{background:#FACC15;color:#0B1F4D;font-size:11.5px;padding:2px 7px;transform:translate(-50%,-50%)}
#p-bft3d .sp-hint{position:absolute;left:12px;bottom:10px;font-size:12.5px;color:#334155;background:rgba(255,255,255,.85);padding:4px 9px;border-radius:8px;pointer-events:none}
html[data-theme=dark] #p-bft3d .sp-hint{background:rgba(15,23,42,.8);color:#cbd5e1}
#p-bft3d .sp-side{border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;max-height:min(68vh,580px);overflow:auto}
#p-bft3d .sp-side h3{margin:0 0 2px;font-size:18px}#p-bft3d .sp-side .tg{color:var(--muted,#5b6b80);font-size:13.5px;margin-bottom:10px}
#p-bft3d .sp-side p{margin:0 0 10px;line-height:1.5;font-size:14.5px}
#p-bft3d .sp-lock{border:1px dashed var(--rule-strong,#cbd5e1);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--muted,#5b6b80)}
#p-bft3d .sp-lock button{margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--accent,#1849A9);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
#p-bft3d .sp-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
#p-bft3d .sp-list button{border:1px solid var(--rule,#dce3ee);background:var(--paper,#f4f7fc);color:var(--ink,#0f1b2d);border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}
#p-bft3d .sp-list button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9)}
#p-bft3d .sp-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;cursor:pointer}
#p-bft3d .sp-lockbox{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(11,31,77,.92);color:#fff;border-radius:14px;padding:14px 18px;display:grid;gap:6px;text-align:center;max-width:min(420px,90%);font-size:14px}
#p-bft3d .sp-lockbox b{font-size:16px}#p-bft3d .sp-lockbox button{justify-self:center;min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#FACC15;color:#0B1F4D;font:inherit;font-weight:700;cursor:pointer}
#p-bft3d.sp-locked .sp-chip,#p-bft3d.sp-locked .sp-seg button,#p-bft3d.sp-locked .sp-list button,#p-bft3d.sp-locked .bf-ang,#p-bft3d.sp-locked .bf-types button{opacity:.75}
#p-bft3d.sp-locked .sp-hint{display:none}
#p-bft3d .bf-tbl{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;overflow-x:auto}
#p-bft3d .bf-tbl h2{font-size:18px;margin:0 0 4px}#p-bft3d .bf-tbl>p{margin:0 0 10px;font-size:13.5px;color:var(--muted)}
#p-bft3d .bf-tbl table{border-collapse:collapse;width:100%;min-width:760px;font-size:13.5px;line-height:1.45}
#p-bft3d .bf-tbl th,#p-bft3d .bf-tbl td{border-bottom:1px solid var(--rule,#dce3ee);padding:8px 10px;text-align:left!important;vertical-align:top}
#p-bft3d .bf-tbl thead th{font-size:14px;background:var(--paper,#f4f7fc)}#p-bft3d .bf-tbl tbody th{font-weight:650;color:var(--ink-2);width:150px}
#p-bft3d .bf-pick{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 18px}
#p-bft3d .bf-pick h2{font-size:18px;margin:0 0 8px}#p-bft3d .bf-pick ul{margin:0;padding-left:20px;display:grid;gap:6px;line-height:1.5;font-size:14.5px}
#p-bft3d .sp-fail{padding:30px;text-align:center;color:var(--muted,#5b6b80)}
@media(max-width:600px){#p-bft3d .sp-view{height:58vh}}
`; document.head.appendChild(st); }

const ROWS = [
  ['Offsets', ['None', '1', '2', '3']],
  ['Stem position', ['Through the middle of the disc and the pipe', 'Behind the sealing face, on the pipe centreline', 'Behind the sealing face and to one side of the centreline', 'As double offset, plus the seat cone tilted from the pipe axis']],
  ['How it seals', ['Disc edge squeezes into a rubber liner', 'Unbroken seal ring all round the disc; rubs near closing', 'Cam action: disc swings clear, touches only at the end of closing', 'Disc rolls into a conical metal seat; touches only when closed']],
  ['Seat', ['Resilient liner (EPDM, NBR, PTFE-lined)', 'Soft seat (rubber or PTFE)', 'Soft (RPTFE) or metal; fire-safe versions have a metal back-up', 'Metal seat, solid or laminated seal ring']],
  ['Rubbing on the seat', ['Yes: near the stem always, and the first 20–30° of opening', 'Yes: the last part of closing', 'Only the last few degrees', 'None'], 'rub'],
  ['Shut-off', ['Bubble-tight when new, wears with use', 'Bubble-tight (soft seat)', 'Bubble-tight (soft seat); metal seats to the maker\'s class', 'Tight metal-to-metal shut-off; zero visible leakage to API 598 is common']],
  ['Typical pressure class', ['Up to Class 150 (often PN 10–16)', 'Class 150', 'Class 150–600', 'Class 150–600, some makers to Class 900 and above']],
  ['Typical temperature', ['About −20 to 120 °C, set by the liner', 'Set by the soft seat', 'About −45 to 230 °C with RPTFE; higher with metal seats', 'Cryogenic to about 550 °C and above, by material']],
  ['Flow direction', ['Either way', 'Preferred direction', 'Preferred direction (seat side)', 'Preferred direction (seat side)']],
  ['Torque', ['Moderate; rises as the liner wears or swells', 'Moderate', 'Lower, seat wear is low', 'Highest closing torque: torque-seated']],
  ['Cost', ['Lowest', 'Low', 'Medium', 'Highest']],
  ['Typical services', ['Water, cooling water, fire water, HVAC, utilities', 'Low-pressure general service (older plants)', 'Hydrocarbons, chemicals, steam, isolation and control', 'High-temperature steam, hydrocarbons, fire-safe and cryogenic isolation']],
  ['Standard (typical)', ['API 609 Category A, MSS SP-67', 'Maker\'s standard', 'API 609 Category B, MSS SP-68', 'API 609 Category B; fire tested to API 607 / API 6FA']],
];
const KEYS = Object.keys(T);
const STYLES = {fl: ['Double flanged', 'Flanged ends on the body, bolted to each pipe flange with its own studs and nuts.'], lug: ['Lug', 'Threaded lugs all round the body; each pipe flange is bolted into the lugs, so either side can be removed while the other stays under pressure (if the maker allows dead-end service).'], waf: ['Wafer', 'A short body clamped between the two pipe flanges by long studs that pass outside it. Lightest and cheapest, but the line must be opened on both sides to remove it.']};
const PARTS = {
  body: ['Body', 'The pressure-holding shell', 'Cast or forged. Its face-to-face length follows API 609 or ISO 5752, so valves from different makers fit the same gap.'],
  bend: ['Body ends', 'Flanges, lugs or wafer face', 'How the valve connects to the pipe: double-flanged ends, threaded lugs or a plain wafer body centred by the bolts.'],
  pflg: ['Pipe flanges', 'Weld neck flanges on the pipe', 'Rating and facing come from the piping class and must match the valve.'],
  gsk: ['Gaskets', 'Between valve and pipe flanges', 'Spiral-wound or sheet gaskets as the piping class says. A rubber-lined concentric valve uses its liner as the gasket instead.'],
  bolt: ['Stud bolts and nuts', 'Hold the joint together', 'Double flanged: a short stud set on each side. Lug: studs or cap screws from each pipe flange into the threaded lugs. Wafer: long studs right across both flanges.'],
  disc: ['Disc', 'Turns a quarter turn to open and close', 'Fully open, the disc sits edge-on in the flow. Offset discs have ears at the back where the stem passes, so the sealing edge is unbroken.'],
  stem: ['Stem (shaft)', 'Turns the disc', 'A one-piece through shaft here. Its position relative to the seat and the pipe centreline is what "offset" means. Stems are blow-out proof: a shoulder or retaining ring stops them being pushed out by pressure.'],
  pin: ['Taper pins', 'Lock the disc to the stem', 'Pins (or keys or splines) transmit the torque from the stem to the disc without play.'],
  brg: ['Stem bearings', 'Upper and lower bushes', 'Carry the side load of pressure on the disc and keep the stem centred so the disc meets the seat in the right place.'],
  thr: ['Thrust bearing', 'At the bottom of the stem', 'Holds the disc in its exact vertical position in the seat.'],
  cov: ['Bottom cover', 'Closes the lower stem bore', 'Bolted cover plate with a gasket; removed when the lower bearing or stem is serviced.'],
  pack: ['Packing', 'Stem seal rings', 'Braided or die-formed graphite (or PTFE) rings in the stuffing box seal the stem to the outside. Low-emission packing is tested to ISO 15848 or API 641.'],
  gland: ['Gland and follower', 'Compresses the packing', 'Two gland studs and nuts push the follower and gland down on the packing; re-tightened in service to stop stem leaks.'],
  liner: ['Rubber liner', 'Concentric valves', 'The liner is the seat and keeps the fluid off the body. Its lip covers the faces, so it also works as the flange gasket.'],
  seat: ['Seat ring', 'Soft seat', 'A rubber or RPTFE ring the disc presses into. It is clamped in the body by the retainer ring and can be replaced.'],
  ret: ['Seat retainer ring and screws', 'Holds the seat ring', 'Screwed to the body face inside the gasket area; removing it releases the seat for replacement.'],
  cone: ['Metal seat (cone)', 'Triple offset', 'A hard-faced conical seat (often Stellite overlay) in the body. Its cone axis is tilted from the pipe axis, so the disc touches it only when fully closed.'],
  lam: ['Laminated seal ring', 'Triple offset', 'Layers of stainless steel and graphite on the disc edge. The metal gives strength, the graphite helps the seal and fire safety.'],
  dret: ['Disc retainer ring and screws', 'Triple offset', 'Clamps the laminated seal ring to the disc so it can be replaced.'],
  brk: ['Mounting bracket and coupling', 'Top flange to ISO 5211', 'Connects the operator to the valve top flange; the coupling transmits torque from the gearbox to the stem.'],
  op: ['Operator', 'Gearbox and handwheel, or lever', 'A worm gearbox multiplies the handwheel effort; small concentric valves often use a lever with a notch plate. Actuators mount on the same top flange.'],
  ind: ['Position indicator', 'Shows open or closed', 'Turns with the stem so the operator can see the disc position from outside.'],
  o1: ['Offset 1', 'Stem behind the seat', 'The stem sits downstream of the sealing face, so the seal runs unbroken all the way round the disc.'],
  o2: ['Offset 2', 'Stem to one side of the centreline', 'Moving the stem off the pipe centreline makes the disc swing away from the seat (cam action) instead of rubbing.'],
  o3: ['Offset 3', 'Tilted cone axis', 'The seat cone axis is tilted from the pipe axis, so disc and seat touch only when fully closed.'],
};
const LIST_BASE = ['body', 'bend', 'disc', 'stem', 'pin', 'brg', 'thr', 'cov', 'pack', 'gland', 'brk', 'op', 'ind', 'pflg', 'gsk', 'bolt'];
const LIST_T = {con: ['liner'], so: ['seat', 'ret', 'o1'], do: ['seat', 'ret', 'o1', 'o2'], to: ['cone', 'lam', 'dret', 'o1', 'o2', 'o3']};
const TOUR = [
  {t: 'Meet the butterfly valve', p: 'One disc on a stem in the middle of the pipe. Pick the type and body style at the top; drag to turn the model and tap any part.', s: {ex: 0, cut: false, a: 0, view: 'iso'}},
  {t: 'Body and flange joint', p: 'The valve sits between two pipe flanges with gaskets and stud bolts. Switch body style to see flanged, lug and wafer connections.', s: {ex: 0, cut: false, a: 0, view: 'iso', sel: 'bolt'}},
  {t: 'Disc, stem and pins', p: 'The stem passes through the disc and taper pins lock them together, so turning the stem turns the disc.', s: {ex: 0, cut: true, a: 30, view: 'iso', sel: 'pin'}},
  {t: 'Pulled apart', p: 'Here is every part: bearings, thrust bearing, bottom cover, packing, gland and follower, bracket, coupling and operator.', s: {ex: 1, cut: false, a: 0, view: 'ex'}},
  {t: 'Stem seal', p: 'Packing rings in the stuffing box seal the stem. The gland follower is tightened with two studs to squeeze them.', s: {ex: 1, cut: false, a: 0, view: 'ex', sel: 'pack'}},
  {t: 'How it seals', p: 'Cut away and closed: see where the disc meets its seat. Concentric valves press into a rubber liner, offset valves into a seat ring, triple offset metal to metal.', s: {ex: 0, cut: true, a: 0, view: 'cut'}},
  {t: 'The offsets', p: 'From above: white lines are the pipe centreline and the sealing plane. Yellow shows how far the stem is moved, orange the tilted seat cone of a triple offset valve.', s: {ex: 0, cut: true, a: 0, view: 'top'}},
  {t: 'Opening', p: 'Watch the seat: it turns red while the disc rubs on it. Try each type and compare how soon the disc comes clear.', s: {ex: 0, cut: true, a: 0, view: 'cut', play: true}},
];

P.innerHTML = `<div class="phead"><div><h1>Butterfly valves in 3D: concentric to triple offset</h1><p>One butterfly valve in full detail: body, disc, stem, pins, bearings, packing, seat, flanges, gaskets and bolts. Switch between concentric, single, double and triple offset and between flanged, lug and wafer bodies, pull it apart, cut it open and turn the disc.</p></div></div>
<div class="sp-note"><b>For learning only.</b> A conceptual model. Offsets are drawn larger than real so you can see them, and part shapes vary by maker. Ratings and standards in the table are typical values: always follow the maker's data, the piping class and the project specification.</div>
<div class="bf-types" role="group" aria-label="Valve type">${KEYS.map((k, i) => `<button type="button" data-t="${k}" aria-pressed="${i ? 'false' : 'true'}"><b>${T[k].name}</b><span>${T[k].alt}</span></button>`).join('')}</div>
<div class="sp-bar"><span class="sp-seg" role="group" aria-label="Body style">${Object.entries(STYLES).map(([k, [n]], i) => `<button data-s="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span><span class="sp-sep"></span>
<span class="sp-seg" role="group" aria-label="View">${[['iso', '3D view'], ['front', 'Face'], ['cut', 'Section'], ['top', 'Top (offsets)'], ['ex', 'Pulled apart']].map(([k, n], i) => `<button data-view="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span></div>
<div class="sp-bar"><label class="bf-ang">Disc angle <input type="range" id="bfA" min="0" max="90" step="1" value="0" aria-label="Disc opening angle"><b id="bfAv">0°</b></label>
<button class="sp-chip" data-a="play" aria-pressed="false">▶ Open and close</button><button class="sp-chip" data-a="ex" aria-pressed="false">Pull apart</button><button class="sp-chip" data-a="cut" aria-pressed="false">Cut-away</button><button class="sp-chip" data-a="tour" aria-pressed="false">Guided tour</button><span class="sp-sep"></span><button class="sp-chip" data-fs aria-pressed="false">Full screen</button></div>
<div class="sp-wrap"><div class="sp-view" id="bfView"><div class="bf-tags" id="bfTags"></div><div class="sp-hint">Drag to turn · scroll or pinch to zoom · tap a part</div></div><aside class="sp-side" id="bfSide" aria-live="polite"></aside></div>
<section class="bf-tbl"><h2>The four types compared</h2><p>Typical values; check the maker's data for the valve you buy.</p><table><thead><tr><th></th>${KEYS.map(k => `<th>${T[k].name}</th>`).join('')}</tr></thead><tbody>${ROWS.map(([h, c]) => `<tr><th>${esc(h)}</th>${c.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
<section class="bf-pick"><h2>Which one to choose</h2><ul>
<li><b>Concentric</b> for water and utilities at low pressure, where cost matters and a soft liner suits the fluid.</li>
<li><b>Double offset</b> for most process isolation and control duties up to Class 600 and moderate temperatures.</li>
<li><b>Triple offset</b> where you need tight shut-off at high temperature or pressure, fire-safe isolation, cryogenic service or long life with little seat wear; it often replaces large gate valves to save weight and space.</li>
<li><b>Single offset</b> mainly when matching existing valves; new projects normally choose concentric or double offset instead.</li>
<li><b>Body style:</b> wafer is lightest and cheapest; lug allows one side to be disconnected; double flanged suits large sizes and higher classes.</li>
<li>Whatever the type, check the disc clears the pipe and any lining when open, especially next to wafer check valves, reducers or thick-walled pipe.</li></ul></section>`;

const view = P.querySelector('#bfView'), side = P.querySelector('#bfSide');
let selPart = null, started = false, type = 'con', style = 'fl', tourI = -1;
function unlock() { if (PRO) PRO.gate('Butterfly valves in 3D', 'The interactive 3D valve, pulled-apart view, tour and part notes are part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Butterfly valves in 3D'}); }
function listHtml() { return `<ul class="sp-list">${[...LIST_BASE.slice(0, 3), ...LIST_T[type], ...LIST_BASE.slice(3)].map(k => `<li><button type="button" data-part="${k}" aria-pressed="${k === selPart}">${esc(PARTS[k][0])}</button></li>`).join('')}</ul>`; }
function info() {
  const t = T[type];
  if (tourI >= 0) { const s = TOUR[tourI]; side.innerHTML = `<p class="tg">Guided tour · step ${tourI + 1} of ${TOUR.length}</p><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p><div class="bf-tnav"><button type="button" class="sp-chip" data-tr="-1" ${tourI ? '' : 'disabled'}>Back</button><button type="button" class="sp-chip" data-tr="1" aria-pressed="true">${tourI < TOUR.length - 1 ? 'Next' : 'Finish'}</button><button type="button" class="sp-chip" data-tr="0">End tour</button></div>${listHtml()}`; return; }
  const head = `<h3>${esc(t.name)} · ${esc(STYLES[style][0])}</h3><p class="tg">${esc(t.alt)}</p><p>${esc(t.how)}</p><p><b>Used for:</b> ${esc(t.use)}</p><p style="font-size:13.5px;color:var(--muted)">${esc(STYLES[style][1])}</p>`;
  if (!started) { side.innerHTML = `${head}<div class="sp-lock">The interactive model is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>${listHtml()}`; return; }
  if (!selPart) { side.innerHTML = head + listHtml(); return; }
  const [n, g, w] = PARTS[selPart]; side.innerHTML = `<h3>${esc(n)}</h3><div class="tg">${esc(g)}</div><p>${esc(w)}</p><p style="font-size:13px;color:var(--muted)">${esc(t.name)} · ${esc(STYLES[style][0])}</p>${listHtml()}`;
}
P.classList.add('sp-locked');
view.insertAdjacentHTML('beforeend', `<img class="sp-pic" src="assets/img/bft3d-preview.jpg" alt="Butterfly valve pulled apart in 3D: body, disc, stem, bearings, packing, gland, flanges, gaskets and bolts" width="1160" height="660"><div class="sp-lockbox"><b>Interactive 3D is part of Pipe Ref Pro</b><span>Pull the valve apart, cut it open, switch types and body styles.</span><button type="button" data-unlock>Unlock with Pro</button></div>`);
P.addEventListener('click', e => { if (started) return; const b = e.target.closest('button, .sp-pic'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); unlock(); }, true);
P.addEventListener('input', e => { if (!started && e.target.id === 'bfA') { e.target.value = 0; unlock(); } }, true);
info();
function boot() { if (started) { info(); return; } if (!isPro()) { info(); return; }
  started = true; P.classList.remove('sp-locked'); view.querySelectorAll('.sp-pic,.sp-lockbox').forEach(e => e.remove()); info(); init3d(); }

function init3d() {
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { view.innerHTML = '<div class="sp-fail">3D needs WebGL, which this browser has turned off.</div>'; return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.toneMapping = THREE.ACESFilmicToneMapping; view.prepend(renderer.domElement);
const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(3, 8, 6); scene.add(sun); scene.add(new THREE.HemisphereLight(0xffffff, 0x7a7466, .55));
const camera = new THREE.PerspectiveCamera(34, 1, .02, 60), controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = .6; controls.maxDistance = 14;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .45, roughness: o.r ?? .42, side: THREE.DoubleSide});
const MAT = {body: M(0x5d7290, {m: .5, r: .45}), pipe: M(0xa9bacb, {m: .5, r: .4}), pflg: M(0x8592a1, {m: .6, r: .35}), gsk: M(0x374151, {m: .3, r: .7}), stud: M(0x3f3f46, {m: .7, r: .35}), nut: M(0x52525b, {m: .7, r: .35}),
  disc: M(0xc9d3de, {m: .8, r: .22}), stem: M(0x9ca3af, {m: .85, r: .25}), pin: M(0xF59E0B, {m: .7, r: .3}), brg: M(0xb45309, {m: .6, r: .35}), thr: M(0xd97706, {m: .6, r: .3}), cov: M(0x64748b, {m: .5, r: .4}),
  pack: M(0x1f2937, {m: .1, r: .8}), gland: M(0xa1a1aa, {m: .7, r: .3}), liner: M(0x111827, {m: 0, r: .85}), seatS: M(0x111827, {m: 0, r: .8}), seatR: M(0xf8fafc, {m: 0, r: .6}), ret: M(0x94a3b8, {m: .7, r: .3}),
  cone: M(0xd4af37, {m: .85, r: .25}), lamS: M(0xe5e7eb, {m: .85, r: .2}), lamG: M(0x27272a, {m: .1, r: .8}), brk: M(0x475569, {m: .5, r: .4}), op: M(0x1849A9, {m: .3, r: .45}), wheel: M(0x22c55e, {m: .2, r: .45}), ind: M(0xFACC15, {m: .2, r: .4}),
  off: new THREE.MeshBasicMaterial({color: 0xFACC15}), axis: new THREE.MeshBasicMaterial({color: 0xF97316}), ref: new THREE.MeshBasicMaterial({color: 0xffffff})};
const HI = new THREE.MeshStandardMaterial({color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: .55, side: THREE.DoubleSide});
const RUB = new THREE.MeshStandardMaterial({color: 0xDC2626, emissive: 0x7f1d1d, emissiveIntensity: .5, side: THREE.DoubleSide});
const UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const R = .5, RB = .64, BC = .79, NB = 16, FR = .88, CA = THREE.MathUtils.degToRad(9), E1 = .12, E2 = .06;

let root = null, X = null; // current model and its handles
const st = {a: 0, cut: false, ex: 0, exT: 0, play: false, dir: 1, view: 'iso', top: false};
function tagM(m, part, front) { m.userData.part = part; if (front) m.userData.front = true; return m; }
function cylG(a, b, r, seg = 24, r2) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2 ?? r, r, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); g.translate(...a.clone().addScaledVector(d, .5).toArray()); return g; }
function cyl(grp, a, b, r, mat, part, seg, r2) { const m = tagM(new THREE.Mesh(cylG(a, b, r, seg, r2), mat), part); grp.add(m); return m; }
/* ring along x from x0 to x1 (radii ri..ro), as a front half (z>0) and a back half, so the cut-away can hide the front */
function ring(grp, x0, x1, ri, ro, mat, part, prof) { const pts = prof || [new THREE.Vector2(ri, x0), new THREE.Vector2(ro, x0), new THREE.Vector2(ro, x1), new THREE.Vector2(ri, x1), new THREE.Vector2(ri, x0)];
  for (const [a0, f] of [[-Math.PI / 2, true], [Math.PI / 2, false]]) { const g = new THREE.LatheGeometry(pts, 40, a0, Math.PI); g.rotateZ(-Math.PI / 2); grp.add(tagM(new THREE.Mesh(g, mat), part, f)); } }
/* repeated small parts as instanced meshes, split front/back for the cut-away */
function inst(grp, geo, mat, part, mats) { const fr = mats.filter(m => m.z > .001 || m.front), bk = mats.filter(m => !(m.z > .001 || m.front));
  for (const [list, f] of [[fr, true], [bk, false]]) { if (!list.length) continue; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m.m)); tagM(im, part, f); grp.add(im); } }
const Mx = (p, q, s = 1) => new THREE.Matrix4().compose(p, q || new THREE.Quaternion(), new THREE.Vector3(s, s, s));
const qX = new THREE.Quaternion().setFromUnitVectors(UP, XA);
/* explodable part group: position = dv * explode */
function part(dv, parent) { const g = new THREE.Group(); g.userData.dv = dv; (parent || root).add(g); return g; }

function build() {
  if (root) { scene.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  root = new THREE.Group(); scene.add(root);
  const t = T[type], L = style === 'fl' ? .34 : style === 'lug' ? .26 : .2, e1 = t.off >= 1 ? E1 : 0, e2 = t.off >= 2 ? E2 : 0, SP = t.off ? -L / 2 + .07 : 0, sx = SP + e1;
  X = {L, e1, e2, SP, sx, seats: [], parts: []};
  const hexG = new THREE.CylinderGeometry(.028, .028, .036, 6), studG = new THREE.CylinderGeometry(.013, .013, 1, 8);
  /* ---------- pipe side: pipes, pipe flanges, gaskets, bolts (move out along x when pulled apart) */
  for (const s of [-1, 1]) { const G = part(v3(s * .55, 0, 0)), xf = s * (L / 2);
    const gk = type !== 'con'; if (gk) ring(G, xf, xf + s * .006, R + .02, BC - .055, MAT.gsk, 'gsk');
    const x1 = xf + s * (gk ? .006 : .004), x2 = x1 + s * .065; ring(G, x1, x2, R, FR, MAT.pflg, 'pflg');
    ring(G, x2, x2 + s * .1, R, R + .02, MAT.pflg, 'pflg', [new THREE.Vector2(R, x2), new THREE.Vector2(R + .075, x2), new THREE.Vector2(R + .02, x2 + s * .1), new THREE.Vector2(R, x2 + s * .1), new THREE.Vector2(R, x2)]);
    ring(G, x2 + s * .1, s * 1.15, R, R + .02, MAT.pipe, 'pflg');
    X['xo' + s] = x2; }
  /* bolts */
  const bolts = (G, xa, xb, nutA, nutB) => { const sm = [], nm = []; for (let i = 0; i < NB; i++) { const a = (i + .5) / NB * Math.PI * 2, y = Math.cos(a) * BC, z = Math.sin(a) * BC, c = v3((xa + xb) / 2, y, z);
      sm.push({m: new THREE.Matrix4().compose(c, qX, v3(1, Math.abs(xb - xa), 1)), z}); if (nutA) nm.push({m: Mx(v3(xa + Math.sign(xa - xb) * -.0 , y, z), qX), z}); if (nutB) nm.push({m: Mx(v3(xb, y, z), qX), z}); }
    inst(G, studG, MAT.stud, 'bolt', sm); if (nm.length) inst(G, hexG, MAT.nut, 'bolt', nm); };
  if (style === 'fl') for (const s of [-1, 1]) { const G = part(v3(s * .95, 0, 0)); bolts(G, s * (L / 2 - .1), X['xo' + s] + s * .05, true, true); }
  if (style === 'lug') for (const s of [-1, 1]) { const G = part(v3(s * .95, 0, 0)); bolts(G, s * (L / 2 - .09), X['xo' + s] + s * .05, false, true); }
  if (style === 'waf') { const G = part(v3(0, 0, 0)); const sm = [], nm = []; const xa = X['xo-1'] - .05, xb = X.xo1 + .05;
    for (let i = 0; i < NB; i++) { const a = (i + .5) / NB * Math.PI * 2, y = Math.cos(a) * BC, z = Math.sin(a) * BC; sm.push({m: new THREE.Matrix4().compose(v3(0, y, z), qX, v3(1, xb - xa, 1)), z}); nm.push({m: Mx(v3(xa, y, z), qX), z}, {m: Mx(v3(xb, y, z), qX), z}); }
    const S = part(v3(1.7, 0, 0), G); inst(S, studG, MAT.stud, 'bolt', sm); const N1 = part(v3(-1.0, 0, 0), G); inst(N1, hexG, MAT.nut, 'bolt', nm.filter((_, i) => i % 2 === 0)); const N2 = part(v3(2.4, 0, 0), G); inst(N2, hexG, MAT.nut, 'bolt', nm.filter((_, i) => i % 2 === 1)); }

  /* ---------- body (stays in place) */
  const B = part(v3(0, 0, 0));
  ring(B, -L / 2, L / 2, R, RB, MAT.body, 'body');
  if (style === 'fl') for (const s of [-1, 1]) ring(B, s * L / 2 - (s > 0 ? .065 : 0), s * L / 2 + (s < 0 ? .065 : 0), RB - .02, FR, MAT.body, 'bend');
  if (style === 'lug') { const lm = []; for (let i = 0; i < NB; i++) { const a = (i + .5) / NB * Math.PI * 2, y = Math.cos(a) * (BC - .02), z = Math.sin(a) * (BC - .02); lm.push({m: new THREE.Matrix4().compose(v3(0, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0)), v3(1, 1, 1)), z}); }
    inst(B, new THREE.BoxGeometry(L, .2, .08), MAT.body, 'bend', lm); }
  if (style === 'waf') for (const s of [-1, 1]) ring(B, s * L / 2 - (s > 0 ? .02 : 0), s * L / 2 + (s < 0 ? .02 : 0), RB - .01, RB + .03, MAT.body, 'bend');
  /* stem bosses */
  cyl(B, v3(sx, RB - .03, e2), v3(sx, .84, e2), .1, MAT.body, 'body', 28); cyl(B, v3(sx, -RB + .03, e2), v3(sx, -.78, e2), .1, MAT.body, 'body', 28);
  cyl(B, v3(sx, .84, e2), v3(sx, .87, e2), .165, MAT.body, 'body', 28); // top flange (ISO 5211)

  /* ---------- seat */
  if (type === 'con') { const S = part(v3(0, 0, 0)); ring(S, -L / 2, L / 2, R - .03, R, MAT.liner, 'liner'); for (const s of [-1, 1]) ring(S, s * L / 2, s * (L / 2 + .004), R - .03, R + .14, MAT.liner, 'liner'); X.seats.push(MAT.liner); }
  else if (type === 'so' || type === 'do') { const mat = type === 'so' ? MAT.seatS : MAT.seatR, S = part(v3(-.38, 0, 0)); ring(S, SP - .022, SP + .012, R - .045, R + .012, mat, 'seat'); X.seats.push(mat);
    const RT = part(v3(-.62, 0, 0)); ring(RT, -L / 2, SP - .022, R - .02, R + .07, MAT.ret, 'ret'); const sm = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, y = Math.cos(a) * (R + .045), z = Math.sin(a) * (R + .045); sm.push({m: Mx(v3(-L / 2 - .004, y, z), qX), z}); }
    inst(RT, new THREE.CylinderGeometry(.012, .012, .01, 10), MAT.stud, 'ret', sm); }
  else { const S = part(v3(0, 0, 0)), cg = new THREE.Group(); cg.position.x = SP; cg.rotation.y = CA; S.add(cg);
    ring(cg, -.03, .03, 0, 0, MAT.cone, 'cone', [new THREE.Vector2(R - .062, -.03), new THREE.Vector2(R + .005, -.03), new THREE.Vector2(R + .005, .03), new THREE.Vector2(R - .03, .03), new THREE.Vector2(R - .062, -.03)]); X.seats.push(MAT.cone); }

  /* ---------- disc assembly: pulled out to the front; turns about the stem axis */
  const D = part(v3(0, 0, 1.05)), piv = new THREE.Group(); piv.position.set(sx, 0, e2); D.add(piv); const dg = new THREE.Group(); dg.position.set(-sx, 0, -e2); piv.add(dg); X.piv = piv;
  const one = (g, m) => { g.add(tagM(m, m.userData.part)); return m; };
  if (type === 'con') { const d = new THREE.Mesh(new THREE.CylinderGeometry(R - .028, R - .028, .07, 56), MAT.disc); d.rotation.z = Math.PI / 2; one(dg, tagM(d, 'disc')); cyl(dg, v3(0, -(R - .03), 0), v3(0, R - .03, 0), .068, MAT.disc, 'disc', 28); }
  else if (type === 'to') { const w = new THREE.Group(); w.position.x = SP; w.rotation.y = CA; dg.add(w); const rd = R - .05;
    const d = new THREE.Mesh(new THREE.CylinderGeometry(rd - .03, rd - .01, .05, 56), MAT.disc); d.rotation.z = Math.PI / 2; d.position.x = .012; one(w, tagM(d, 'disc'));
    const LM = part(v3(-.3, 0, 0), w); for (let i = 0; i < 7; i++) { const x = -.024 + i * .007, r = rd + .004 + i * .0011, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r - .006, .0065, 56, 1, true), i % 2 ? MAT.lamG : MAT.lamS); m.rotation.z = Math.PI / 2; m.position.x = x; LM.add(tagM(m, 'lam')); }
    const DR = part(v3(-.5, 0, 0), w); ring(DR, -.05, -.028, .18, rd - .01, MAT.ret, 'dret'); const sm = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; sm.push({m: Mx(v3(-.052, Math.cos(a) * (rd - .06), Math.sin(a) * (rd - .06)), qX), front: true}); } inst(DR, new THREE.CylinderGeometry(.012, .012, .01, 10), MAT.stud, 'dret', sm);
    for (const y of [-.3, .3]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(e1 + .02, .12, .1), MAT.disc); ear.position.set(SP + e1 / 2 + .02, y, e2 / 2); one(dg, tagM(ear, 'disc')); cyl(dg, v3(sx, y - .06, e2), v3(sx, y + .06, e2), .07, MAT.disc, 'disc', 24); } }
  else { const rd = R - .045, d = new THREE.Mesh(new THREE.CylinderGeometry(rd, rd, .05, 56), MAT.disc); d.rotation.z = Math.PI / 2; d.position.x = SP; one(dg, tagM(d, 'disc'));
    for (const y of [-.3, .3]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(e1 + .02, .12, Math.max(.1, e2 + .1)), MAT.disc); ear.position.set(SP + e1 / 2 + .01, y, e2 / 2); one(dg, tagM(ear, 'disc')); cyl(dg, v3(sx, y - .06, e2), v3(sx, y + .06, e2), .07, MAT.disc, 'disc', 24); }
    const rib = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .05), MAT.disc); rib.position.set(SP + .035, 0, e2 / 2); one(dg, tagM(rib, 'disc')); }
  /* taper pins through the disc hub/ears and the stem (pulled further out) */
  const PN = part(v3(0, 0, .32), dg); for (const y of [-.3, .3]) cyl(PN, v3(sx, y, e2 - .09), v3(sx, y, e2 + .09), .011, MAT.pin, 'pin', 10, .014);

  /* ---------- stem and everything on the stem axis */
  const SG = part(v3(0, .3, 0)); X.stem = cyl(SG, v3(sx, -.74, e2), v3(sx, 1.02, e2), .033, MAT.stem, 'stem', 20);
  const ax = (dv, y0, y1, ri, ro, mat, pt) => { const G = part(dv); const pts = [new THREE.Vector2(ri, y0), new THREE.Vector2(ro, y0), new THREE.Vector2(ro, y1), new THREE.Vector2(ri, y1), new THREE.Vector2(ri, y0)];
    for (const [a0, f] of [[-Math.PI / 2, true], [Math.PI / 2, false]]) { const g = new THREE.LatheGeometry(pts, 28, a0, Math.PI); g.translate(sx, 0, e2); G.add(tagM(new THREE.Mesh(g, mat), pt, f)); } return G; };
  ax(v3(0, .45, 0), .56, .68, .034, .052, MAT.brg, 'brg'); ax(v3(0, -.38, 0), -.7, -.58, .034, .052, MAT.brg, 'brg'); ax(v3(0, -.55, 0), -.755, -.735, .02, .055, MAT.thr, 'thr');
  { const C = part(v3(0, -.7, 0)); cyl(C, v3(sx, -.78, e2), v3(sx, -.81, e2), .13, MAT.cov, 'cov', 28); const sm = []; for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * Math.PI * 2, z = e2 + Math.sin(a) * .1; sm.push({m: Mx(v3(sx + Math.cos(a) * .1, -.818, z)), z: Math.sin(a)}); } inst(C, new THREE.CylinderGeometry(.016, .016, .02, 6), MAT.nut, 'cov', sm); }
  for (let i = 0; i < 4; i++) { const G = part(v3(0, .62 + i * .07, 0)); const tg = new THREE.TorusGeometry(.043, .009, 8, 24); tg.rotateX(Math.PI / 2); tg.translate(sx, .72 + i * .028, e2); G.add(tagM(new THREE.Mesh(tg, MAT.pack), 'pack')); }
  ax(v3(0, 1.0, 0), .82, .885, .034, .05, MAT.gland, 'gland');
  { const F = part(v3(0, 1.15, 0)); const fp = new THREE.Mesh(new THREE.BoxGeometry(.3, .025, .11), MAT.gland); fp.position.set(sx, .9, e2); F.add(tagM(fp, 'gland'));
    for (const dx of [-.115, .115]) { cyl(F, v3(sx + dx, .82, e2), v3(sx + dx, .96, e2), .009, MAT.stud, 'gland', 8); const n = new THREE.Mesh(hexG, MAT.nut); n.scale.setScalar(.6); n.position.set(sx + dx, .925, e2); F.add(tagM(n, 'gland')); } }
  /* bracket, coupling, operator, indicator */
  { const K = part(v3(0, 1.32, 0)); for (const dz of [-.12, .12]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(.06, .2, .05), MAT.brk); lg.position.set(sx, .97, e2 + dz); K.add(tagM(lg, 'brk')); }
    cyl(K, v3(sx, 1.07, e2), v3(sx, 1.1, e2), .16, MAT.brk, 'brk', 28); cyl(K, v3(sx, .96, e2), v3(sx, 1.07, e2), .048, MAT.brk, 'brk', 20);
    const O = part(v3(0, .28, 0), K); X.op = O;
    if (type === 'con') { const np = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .012, 32, 1, false, 0, Math.PI / 2), MAT.brk); np.position.set(sx, 1.11, e2); O.add(tagM(np, 'op'));
      const lv = new THREE.Group(); lv.position.set(sx, 1.15, e2); O.add(lv); X.lever = lv; const bar = new THREE.Mesh(new THREE.BoxGeometry(.6, .035, .06), MAT.op); bar.position.x = .26; lv.add(tagM(bar, 'op')); const hb = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .06, 20), MAT.op); lv.add(tagM(hb, 'op')); }
    else { const gb = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .3), MAT.op); gb.position.set(sx, 1.21, e2); O.add(tagM(gb, 'op')); cyl(O, v3(sx, 1.21, e2 + .15), v3(sx, 1.21, e2 + .32), .016, MAT.stem, 'op', 8);
      const w = new THREE.Mesh(new THREE.TorusGeometry(.17, .014, 8, 30), MAT.wheel); w.position.set(sx, 1.21, e2 + .32); O.add(tagM(w, 'op')); for (const r of [0, Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .34, 6), MAT.wheel); sp.position.copy(w.position); sp.rotation.z = r; O.add(tagM(sp, 'op')); } }
    const ig = new THREE.Group(); ig.position.set(sx, type === 'con' ? 1.19 : 1.335, e2); O.add(ig); X.ind = ig; const ar = new THREE.Mesh(new THREE.ConeGeometry(.04, .14, 3), MAT.ind); ar.rotation.z = -Math.PI / 2; ar.position.x = .05; ig.add(tagM(ar, 'ind')); }

  /* ---------- offset markers for the top view */
  const OF = new THREE.Group(); root.add(OF); X.offs = OF; const yo = 1.0;
  cyl(OF, v3(-.62, yo, 0), v3(.62, yo, 0), .004, MAT.ref, 'body', 6); cyl(OF, v3(SP, yo, -.62), v3(SP, yo, .62), .004, MAT.ref, 'body', 6);
  if (t.off >= 1) cyl(OF, v3(SP, yo + .004, e2), v3(sx, yo + .004, e2), .01, MAT.off, 'o1', 6);
  if (t.off >= 2) cyl(OF, v3(sx, yo + .004, 0), v3(sx, yo + .004, e2), .01, MAT.off, 'o2', 6);
  if (t.off >= 3) { const ag = new THREE.Group(); ag.position.set(SP, yo + .008, 0); ag.rotation.y = CA * 2.2; cyl(ag, v3(-.6, 0, 0), v3(.6, 0, 0), .007, MAT.axis, 'o3', 6); OF.add(ag); }
  OF.visible = false;
  root.traverse(o => { if (o.userData.dv) X.parts.push(o); });
  applyAll(); }

/* ------------------------------------------------------------------ state appliers */
function applyAll() { setAngle(st.a); setEx(st.ex); applyCut(); applyTop(); if (selPart) highlight(selPart); }
function setEx(e) { st.ex = e; for (const g of X.parts) g.position.copy(g.userData.dv).multiplyScalar(e); wake(); }
function applyCut() { root.traverse(o => { if (o.userData.front) o.visible = !st.cut; }); wake(); }
function applyTop() { X.offs.visible = st.top; for (const g of X.parts) if (g === X.op || g.parent === root && g.children.some(c => c.userData.part === 'gland' || c.userData.part === 'pack' || c.userData.part === 'brk')) g.visible = !st.top; wake(); }
function setAngle(a) { st.a = Math.max(0, Math.min(90, a)); const r = THREE.MathUtils.degToRad(st.a), t = T[type];
  X.piv.rotation.y = -r; X.stem.rotation.y = -r; if (X.lever) X.lever.rotation.y = -r; if (X.ind) X.ind.rotation.y = -r;
  const rub = st.a > 0 && st.a < t.rub; root.traverse(o => { if (!o.isMesh || !['liner', 'seat', 'cone'].includes(o.userData.part)) return; if (o.material === HI) return; if (o.userData.m0 === undefined) o.userData.m0 = o.material; o.material = rub ? RUB : o.userData.m0; });
  const A = P.querySelector('#bfA'); A.value = Math.round(st.a); P.querySelector('#bfAv').textContent = Math.round(st.a) + '°'; wake(); }
function highlight(key) { root.traverse(o => { if (!o.isMesh || !o.userData.part) return; if (o.userData.h0 === undefined && o.material !== HI) o.userData.h0 = o.material;
  if (key && o.userData.part === key) o.material = HI; else if (o.material === HI) o.material = o.userData.h0; }); setAngle(st.a); }

/* ------------------------------------------------------------------ labels */
const tagsEl = P.querySelector('#bfTags'), tmp = new THREE.Vector3();
function labels() { const w = view.clientWidth, h = view.clientHeight, out = [], t = T[type];
  const put = (p, html, cls = '') => { tmp.copy(p).project(camera); if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) return; out.push(`<div class="bf-tag ${cls}" style="left:${(tmp.x + 1) / 2 * w}px;top:${(1 - tmp.y) / 2 * h}px">${html}</div>`); };
  if (st.ex < .05) { const rub = st.a > 0 && st.a < t.rub, s = st.a === 0 ? ['Closed: sealed', 's'] : rub ? ['Rubbing on seat', 'c'] : ['Clear of seat', 'k']; put(v3(0, st.top ? 1.0 : -1.0, st.top ? -.7 : .1), `${esc(t.name)}<small>${s[0]}</small>`, s[1]); }
  if (st.top) { const yo = 1.0; if (t.off >= 1) put(v3((X.SP + X.sx) / 2, yo, X.e2 + .1), 'Offset 1', 'o'); if (t.off >= 2) put(v3(X.sx + .13, yo, X.e2 / 2), 'Offset 2', 'o'); if (t.off >= 3) put(v3(X.SP + .48, yo, -Math.sin(CA * 2.2) * .48 - .07), 'Offset 3: tilted cone axis', 'o'); }
  tagsEl.innerHTML = out.join(''); }

/* ------------------------------------------------------------------ views */
const VIEWS = {iso: [[3.0, 1.9, 3.5], [0, .3, 0]], front: [[-3.8, .35, .01], [0, .25, 0]], cut: [[1.0, .8, 3.6], [0, .2, 0]], top: [[.001, 3.4, .01], [0, 0, 0]], ex: [[3.9, 2.3, 5.3], [0, .85, .4]]};
let tween = null;
function go(k, now) { st.view = k; P.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  const wasTop = st.top; st.top = k === 'top'; if (k === 'top' || k === 'cut') { st.cut = k === 'cut' ? true : st.cut; } if (k === 'ex') st.exT = 1; else if (k !== 'iso' && k !== 'front') st.exT = 0;
  if (k === 'top') st.exT = 0; syncBtns(); applyCut(); if (wasTop !== st.top) applyTop();
  const [p, t] = VIEWS[k]; if (now) { camera.position.set(...p); controls.target.set(...t); controls.update(); return wake(); }
  tween = {t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v3(...p), q1: v3(...t)}; wake(); }
function syncBtns() { const s = (a, v) => { const b = P.querySelector(`[data-a="${a}"]`); if (b) b.setAttribute('aria-pressed', v); }; s('cut', st.cut); s('ex', st.exT > .5); s('tour', tourI >= 0);
  const pb = P.querySelector('[data-a=play]'); pb.setAttribute('aria-pressed', st.play); pb.textContent = st.play ? '❚❚ Pause' : '▶ Open and close'; }
function tourGo(i) { tourI = i; if (i < 0) { syncBtns(); info(); return; } const s = TOUR[i].s; st.play = !!s.play; st.exT = s.ex; st.cut = s.cut; setAngle(s.a); selPart = s.sel || null; highlight(selPart); go(s.view); info(); }

/* ------------------------------------------------------------------ picking and controls */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  const vis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const hit = ray.intersectObject(root, true).find(h => h.object.userData.part && vis(h.object));
  selPart = hit ? hit.object.userData.part : null; highlight(selPart); info(); });
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !started) return;
  if (b.hasAttribute('data-unlock')) return unlock();
  if (b.dataset.t) { type = b.dataset.t; P.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); selPart = null; build(); info(); }
  else if (b.dataset.s) { style = b.dataset.s; P.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); build(); info(); }
  else if (b.dataset.view) go(b.dataset.view);
  else if (b.dataset.a === 'play') { st.play = !st.play; if (st.play) st.exT = 0; syncBtns(); wake(); }
  else if (b.dataset.a === 'ex') { st.exT = st.exT > .5 ? 0 : 1; if (st.exT) { st.play = false; if (st.top) go('iso'); } syncBtns(); wake(); }
  else if (b.dataset.a === 'cut') { st.cut = !st.cut; syncBtns(); applyCut(); }
  else if (b.dataset.a === 'tour') tourGo(tourI >= 0 ? -1 : 0);
  else if (b.dataset.tr) { const d = +b.dataset.tr; if (!d || tourI + d >= TOUR.length) tourGo(-1); else tourGo(tourI + d); }
  else if (b.dataset.part) { selPart = selPart === b.dataset.part ? null : b.dataset.part; highlight(selPart); info(); }
  else if (b.hasAttribute('data-fs')) { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen().catch(() => {}); } });
P.querySelector('#bfA').addEventListener('input', e => { if (!started) return; st.play = false; syncBtns(); setAngle(+e.target.value); });

/* ------------------------------------------------------------------ loop: draws only when something changes */
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(view);
let raf = 0, visible = true, last = 0, hold = 0;
function frame(now) { raf = 0; let again = false; const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
  if (tween) { const k = Math.min(1, (now - tween.t0) / 800), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); if (k >= 1) tween = null; else again = true; }
  if (controls.update()) again = true;
  if (Math.abs(st.ex - st.exT) > .001) { const d = st.exT - st.ex; setEx(Math.abs(d) < dt * 1.4 ? st.exT : st.ex + Math.sign(d) * dt * 1.4); again = true; }
  if (st.play) { if (hold > 0) hold -= dt; else { let a = st.a + st.dir * dt * 22; if (a >= 90) { a = 90; st.dir = -1; hold = .8; } if (a <= 0) { a = 0; st.dir = 1; hold = 1.2; } setAngle(a); } again = true; }
  renderer.render(scene, camera); labels(); if (again && visible && !document.hidden) wake(); else last = 0; }
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
controls.addEventListener('change', wake);
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(view);
document.addEventListener('visibilitychange', wake);
build(); go('iso', true); size(); wake();
}
