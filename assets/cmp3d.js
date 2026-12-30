/* Centrifugal compressor in 3D: one barrel (radially split) compressor package in full detail. Inside: casing, end covers,
   inner bundle with five closed impellers and diaphragms, balance piston, dry gas seals, journal and thrust bearings, coupling
   and motor. Around it: suction knock-out drum, temporary strainer, flow element, suction and discharge isolation valves,
   check valve, relief valve, aftercooler and the anti-surge recycle loop; seal gas panel and lube oil console; table-top
   layout with maintenance zones and crane. Run it, watch a surge and the anti-surge valve, pull the bundle out, take the tour.
   Conceptual, for learning: sizes and routing are simplified. The model is Pro; free users see a picture.
   Drawn only when something changes (or while running). three.js (MIT). */
import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const P = document.getElementById('p-cmp3d');
const VER = '20261230c';
let PRO = null;
const FREE_PREVIEW = /[?&]free=1/.test(location.search) || location.hash === '#free';
const isPro = () => !FREE_PREVIEW && (!!window.__cmpPreviewPro || !!(PRO && PRO.active()));
import('./procore.js?v=' + VER).then(m => { PRO = m; }).catch(() => {}).finally(() => boot());
document.addEventListener('pro-change', () => boot());
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* part notes: [name, one line, detail] */
const PARTS = {
  barrel: ['Barrel casing', 'Radially split (vertically split) casing', 'A forged cylinder that holds the full pressure. Barrel casings are used for high pressures and light, hydrogen-rich gases, where a horizontally split casing would leak at its joint. The whole inner bundle slides out of one end for maintenance.'],
  head: ['End covers (heads)', 'Close each end of the barrel', 'Held by a ring of studs (or a shear ring on larger machines) and sealed with O-rings. The cover at the non-drive end is removed to pull the bundle.'],
  noz: ['Suction and discharge nozzles', 'Facing down through the table-top', 'Down-facing nozzles let the piping run below the operating deck, so the casing top, bearings and bundle can be removed without taking the main piping apart. Nozzle loads are limited by API 617 and the vendor.'],
  imp: ['Impellers', 'Five closed impellers on one shaft; the cover is see-through in the cut-away', 'Each closed impeller has a hub disc, a cover (shroud) with the eye where gas enters, and backward-curved blades between them. It throws the gas outward at high speed. Impellers are shrink-fitted on the shaft with spacer sleeves between them. Every stage adds pressure and heat; the number of stages per casing is limited by temperature, rotor length and rotor dynamics.'],
  diaph: ['Diaphragms', 'Diffusers and return channels', 'Stationary walls between the impellers. The diffuser slows the gas down and turns its speed into pressure; the return channel guides it back inward to the eye of the next impeller. Labyrinth seals at each impeller eye and on the shaft stop gas leaking back.'],
  shaft: ['Shaft (rotor)', 'Carries impellers, balance piston and thrust collar', 'The rotor runs at several thousand rpm. It is balanced at high speed in the shop; its critical speeds are checked against the operating range in the rotor dynamic study.'],
  bal: ['Balance piston', 'At the discharge end', 'Discharge pressure acts on one face, suction pressure on the other through the balance line. This cancels most of the axial thrust from the impellers; the thrust bearing carries the rest.'],
  dgs: ['Dry gas seals', 'Where the shaft leaves the casing', 'Tandem dry gas seals let a tiny, controlled amount of seal gas leak to the primary vent (usually to flare). Separation gas (nitrogen or air) between the seal and the bearing keeps lube oil out of the seal.'],
  jbrg: ['Journal bearings', 'Carry the rotor weight', 'Tilting-pad, oil-lubricated bearings in the bearing housings at each end. Vibration probes watch the shaft at each bearing.'],
  tbrg: ['Thrust bearing', 'Holds the rotor axially', 'Tilting pads on each side of a thrust collar on the shaft, at the non-drive end. Axial position probes trip the machine if the rotor moves too far.'],
  bh: ['Bearing housings', 'Hold the bearings and oil', 'Bolted to the casing ends. Lube oil enters at the top and drains from the bottom back to the oil tank.'],
  cpl: ['Coupling and guard', 'Connects motor and compressor', 'A flexible diaphragm coupling with a spacer, so the coupling can be removed without moving the machines. The guard is a non-sparking cover.'],
  motor: ['Electric motor', 'The driver', 'Often with a gearbox or variable-speed drive; steam or gas turbines are used too. Its rotor also needs removal space.'],
  ivol: ['Inlet and guide vanes', 'Where the gas enters the bundle', 'The suction nozzle opens into an annular inlet chamber. Guide vanes straighten the gas and turn it into the eye of the first impeller.'],
  dif: ['Diffuser and return vanes', 'Stationary vanes in each diaphragm', 'Diffuser vanes around each impeller tip slow the gas and turn its speed into pressure. Return vanes in the return channel take the swirl out before the gas reaches the next impeller eye.'],
  lab: ['Labyrinth seals', 'At each impeller eye and between stages', 'Rows of thin teeth close to the rotor. They limit gas leaking back from high to low pressure without touching the shaft.'],
  dvol: ['Discharge volute', 'Collects the gas after the last stage', 'An annular collector around the last diffuser that leads the gas into the discharge nozzle.'],
  feet: ['Centreline supports', 'Casing feet at shaft height', 'The barrel rests on feet at the height of the shaft centreline, so heat growth does not lift the shaft out of line with the motor. A key under the casing guides the growth.'],
  balline: ['Balance line', 'Balance chamber back to suction', 'Connects the chamber behind the balance piston to the suction, so that side of the piston sees suction pressure. Sized by the vendor; its flow or pressure is sometimes watched to spot labyrinth wear.'],
  drain: ['Casing drains', 'At the casing low points', 'Drain connections with valves, piped to a closed drain header. Used before start-up and after a shutdown to remove any liquid from the casing.'],
  sup: ['Pipe supports near the machine', 'Spring hanger, spring support, guides, line stops', 'Springs carry the pipe weight while letting it grow with heat, so the weight does not land on the nozzles. Guides and line stops direct the thermal movement away from the compressor. Their positions come from the stress analysis.'],
  plat: ['Platforms, stairs and ladders', 'Access for operation and maintenance', 'Handrails round the table-top, a stair from grade with an intermediate landing, and access platforms with ladders at the motor-operated valves under the deck.'],
  base: ['Pedestals and soleplates', 'Support the machines', 'The casing and motor sit on soleplates grouted to the concrete table-top, kept apart from the piping supports.'],
  deck: ['Table-top foundation', 'Elevated concrete deck', 'Raises the machine so the nozzles and piping sit below the operating floor. The deck is separated from the building and pipe rack so vibration is not passed on.'],
  ko: ['Suction knock-out drum', 'Removes liquid before the compressor', 'Compressors cannot handle liquid: droplets damage impellers. The drum has a demister at the top and a level control on the liquid at the bottom.'],
  sline: ['Suction line', 'From the knock-out drum', 'Short, with no low pockets where liquid can collect: it slopes back towards the drum. Heat tracing and insulation where gas may condense. It is chemically cleaned or blown clean before start-up.'],
  str: ['Temporary strainer', 'Cone strainer in a removable spool', 'Catches weld spatter and debris during commissioning. A differential pressure gauge shows when it is blocking. The spool is sized so it can be lifted out without moving the compressor.'],
  fe: ['Flow element', 'Measures suction flow for anti-surge control', 'Venturi or orifice with the straight lengths upstream and downstream that its specification asks for.'],
  sv: ['Suction isolation valve', 'Motor-operated', 'Closes on a trip to isolate the machine. The suction side is designed for the settle-out pressure reached when the compressor stops.'],
  cv: ['Discharge check valve', 'Close to the discharge nozzle', 'Stops gas flowing back and spinning the compressor backwards after a trip. A non-slam (nozzle) type is common.'],
  psv: ['Discharge relief valve', 'Protects against blocked discharge', 'Upstream of the discharge isolation valve, so it always protects the casing and piping.'],
  dv: ['Discharge isolation valve', 'Motor-operated', 'Isolates the compressor from the process together with the suction valve.'],
  cool: ['Aftercooler', 'Removes the compression heat', 'Cools the discharge gas. The anti-surge recycle is taken after the cooler (cold recycle) so the recycled gas does not heat up the suction.'],
  asv: ['Anti-surge valve', 'Fast-opening recycle control valve', 'Opens when the anti-surge controller sees the flow getting close to the surge line, sending cooled gas back to suction. It must stroke fully open in about 1 to 2 seconds and fails open. Keep the recycle loop short so it reacts fast.'],
  rec: ['Recycle line', 'Discharge back to suction', 'Runs from after the aftercooler back to the suction, upstream of the knock-out drum, so any liquid is caught again.'],
  lube: ['Lube oil console', 'Tank, pumps, coolers, filters', 'Main and standby pumps, twin coolers and twin filters to API 614. Oil supply lines feed each bearing; drain lines slope continuously back to the tank with no pockets.'],
  seal: ['Seal gas panel', 'Feeds the dry gas seals', 'Filters and controls seal gas and separation gas to each seal and monitors the vents. Tubing to the seals is short and stainless.'],
  crane: ['Overhead crane', 'For maintenance lifts', 'Sized for the heaviest lift, usually the bundle or the motor, and covering the full bundle withdrawal path and the laydown area.'],
  zone: ['Maintenance zones', 'Keep these clear', 'Bundle withdrawal space at the non-drive end, motor rotor removal space, laydown area and walkways. No piping, cable trays or steel may enter them.'],
};
const LIST = [['Inside', ['barrel', 'head', 'noz', 'feet', 'ivol', 'imp', 'diaph', 'dif', 'lab', 'dvol', 'shaft', 'bal', 'dgs', 'jbrg', 'tbrg', 'bh', 'cpl', 'motor', 'base']],
  ['Piping', ['ko', 'sline', 'str', 'fe', 'sv', 'cv', 'psv', 'dv', 'cool', 'asv', 'rec', 'balline', 'drain', 'sup']], ['Systems and layout', ['lube', 'seal', 'deck', 'plat', 'crane', 'zone']]];

const TOUR = [
  {t: 'Meet the compressor package', p: 'A centrifugal barrel compressor driven by an electric motor, on an elevated table-top. Gas comes from the knock-out drum, is compressed, cooled and sent on. Drag to turn the model and tap any part.', s: {view: 'iso'}},
  {t: 'Inside: the gas path', p: 'Cut open and running: gas enters at the suction, passes five impellers and leaves at the discharge. Blue is cool, low-pressure gas; orange is hot, high-pressure gas.', s: {view: 'in', run: true}},
  {t: 'Impellers and diaphragms', p: 'Each impeller throws the gas outward. The diaphragm after it turns that speed into pressure and guides the gas back inward to the next impeller.', s: {view: 'in', run: true, sel: 'imp'}},
  {t: 'Balancing the thrust', p: 'Every impeller pushes the rotor towards the suction. The balance piston at the discharge end cancels most of that force; the thrust bearing holds the rest.', s: {view: 'in', sel: 'bal'}},
  {t: 'Keeping the gas in', p: 'Dry gas seals at each shaft end, fed by the seal gas panel. Separation gas keeps the bearing oil away from the seals.', s: {view: 'in', sel: 'dgs', sys: true}},
  {t: 'Pulling the bundle', p: 'For an overhaul the end cover and bearings come off and the whole inner bundle (rotor and diaphragms) slides out of the barrel. That is why the space at this end must stay clear.', s: {view: 'ex'}},
  {t: 'Suction piping', p: 'From the knock-out drum: no low pockets, a temporary cone strainer in a removable spool, the flow element and a motor-operated isolation valve.', s: {view: 'pp', sel: 'str'}},
  {t: 'Discharge and anti-surge loop', p: 'Check valve close to the nozzle, relief valve, isolation valve and aftercooler. The anti-surge valve recycles cooled gas back to the suction drum.', s: {view: 'pp', sel: 'asv'}},
  {t: 'What is surge?', p: 'Watch: the flow drops until the compressor cannot hold the pressure, the flow reverses and the machine shakes. The anti-surge valve opens, recycles gas and brings the flow back to the safe side.', s: {view: 'pp', surge: true}},
  {t: 'Layout and access', p: 'Green spaces must stay clear: bundle withdrawal, motor rotor removal and the laydown area under the crane. Lube oil console and seal gas panel sit close to the machine.', s: {view: 'lay', zones: true, sys: true}},
];

const TYPES = ['Centrifugal', 'Reciprocating', 'Screw', 'Axial'];
const ROWS = [
  ['How it compresses', ['Impellers throw the gas outward; diffusers turn the speed into pressure', 'A piston in a cylinder with suction and discharge valves', 'Two meshing helical rotors trap the gas and squeeze it', 'Rows of rotating and fixed blades along the shaft']],
  ['Flow', ['Medium to large', 'Small to medium', 'Small to medium', 'Very large']],
  ['Pressure', ['Moderate ratio per casing; high pressures with barrel casings', 'Highest pressures and ratios', 'Moderate', 'Low ratio per stage, many stages']],
  ['Flow pattern', ['Smooth; unstable at low flow (surge)', 'Strong pulsation from each stroke', 'Mild pulsation', 'Smooth; surge and stall at low flow']],
  ['Handles liquid', ['No', 'No', 'Some (oil-flooded types)', 'No']],
  ['Typical services', ['Refinery recycle gas, wet gas, gas export, refrigeration, process air', 'Hydrogen make-up, small high-pressure gas, CNG', 'Plant and instrument air, fuel gas boosting, vapour recovery, refrigeration', 'Gas turbines, air separation, FCC main air blowers']],
  ['Standard (typical)', ['API 617', 'API 618', 'API 619', 'API 617']],
  ['Piping watch-points', ['Nozzle loads, anti-surge loop, suction strainer, straight runs at the flow element', 'Pulsation study, pulsation dampeners, close clamping, mechanical vibration', 'Pulsation and noise, oil separator piping on oil-flooded machines', 'Very large ducts and their loads, inlet filtration']],
];
const CHECK = [
  ['Nozzle loads', 'Check forces and moments at each nozzle against API 617 and the vendor allowables, for operating, start-up, settle-out and trip cases. Support the piping so it does not hang on the casing.'],
  ['Removal without dismantling', 'With down-facing nozzles, route piping so the casing top, bearings, bundle and motor can come out with only spools removed.'],
  ['Suction line', 'Short, sloping back to the knock-out drum with no pockets; heat traced where condensate can form; cleaned before start-up.'],
  ['Temporary strainer', 'In a removable spool near the suction nozzle, with a differential pressure gauge and room to lift it out.'],
  ['Discharge', 'Check valve close to the nozzle; relief valve upstream of the isolation valve; isolation valves reachable from a platform or grade.'],
  ['Anti-surge loop', 'Recycle taken after the aftercooler, back upstream of the knock-out drum; short loop volume; anti-surge valve with good access and noise checked.'],
  ['Flow element', 'Straight runs upstream and downstream as its specification asks; transmitters accessible.'],
  ['Lube oil', 'Drains slope continuously back to the tank with no pockets; supply lines after the filters in stainless steel; rundown tank where the vendor needs it.'],
  ['Seal gas', 'Short stainless tubing from the panel to the seals; primary vents routed to flare or a safe place.'],
  ['Access and lifting', 'Keep the bundle withdrawal and motor rotor spaces, laydown area and crane coverage free of piping, cable trays and steel.'],
  ['Drains and vents', 'Casing and low-point drains piped to a closed drain where the gas is hazardous; vents at high points.'],
];

if (!document.getElementById('cmp-css')) { const st = document.createElement('style'); st.id = 'cmp-css'; st.textContent = `
#p-cmp3d .sp-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0}
#p-cmp3d .sp-wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}
@media(max-width:980px){#p-cmp3d .sp-wrap{grid-template-columns:1fr}}
#p-cmp3d .sp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
#p-cmp3d .sp-chip{min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--rule-strong,#cbd5e1);background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-cmp3d .sp-chip[aria-pressed=true]{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}
#p-cmp3d .sp-seg{display:inline-flex;border:1px solid var(--rule-strong,#cbd5e1);border-radius:999px;overflow-x:auto;max-width:100%;scrollbar-width:none}
#p-cmp3d .sp-seg button{flex:none;white-space:nowrap;min-height:34px;padding:0 12px;border:0;background:var(--sheet,#fff);color:var(--ink,#0f1b2d);font:inherit;font-size:13.5px;cursor:pointer}
#p-cmp3d .sp-seg button[aria-pressed=true]{background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9);font-weight:650}
#p-cmp3d .sp-sep{flex:1}
#p-cmp3d .cm-types{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 10px}
#p-cmp3d .cm-types button{font:inherit;text-align:left;border:1px solid var(--rule,#dce3ee);background:var(--sheet,#fff);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink,#0f1b2d)}
#p-cmp3d .cm-types button b{display:block;font-size:14.5px}#p-cmp3d .cm-types button span{font-size:12.5px;color:var(--muted,#5b6b80)}
#p-cmp3d .cm-types button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff)}
#p-cmp3d .cm-tnav{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}#p-cmp3d .cm-tnav button:disabled{opacity:.45}
#p-cmp3d .cm-ang{display:inline-flex;align-items:center;gap:8px;font-size:13.5px}#p-cmp3d .cm-ang input{width:170px;accent-color:var(--accent,#1849A9)}#p-cmp3d .cm-ang b{min-width:44px;font-variant-numeric:tabular-nums}
#p-cmp3d .sp-view{position:relative;border:1px solid var(--rule,#dce3ee);border-radius:14px;overflow:hidden;background:linear-gradient(#e9eef5,#cfd6df);height:min(68vh,580px);min-height:360px;touch-action:none}
html[data-theme=dark] #p-cmp3d .sp-view{background:linear-gradient(#1b2433,#0f1622)}
#p-cmp3d .sp-view canvas{display:block;width:100%;height:100%;cursor:grab}#p-cmp3d .sp-view:fullscreen{border-radius:0;height:100vh}
#p-cmp3d .cm-tags{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#p-cmp3d .cm-tag{position:absolute;transform:translate(-50%,-100%);background:#0B1F4D;color:#fff;font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:7px;white-space:nowrap}
#p-cmp3d .cm-tag small{display:block;font-weight:500;font-size:11px;opacity:.85}
#p-cmp3d .cm-tag.c{background:#FEF2F2;color:#991B1B;border:1px solid #FCA5A5}#p-cmp3d .cm-tag.k{background:#F0FDF4;color:#166534;border:1px solid #86EFAC}#p-cmp3d .cm-tag.s{background:#EFF6FF;color:#1E3A8A;border:1px solid #93C5FD}
#p-cmp3d .cm-tag.o{background:#FACC15;color:#0B1F4D;font-size:11.5px;padding:2px 7px;transform:translate(-50%,-50%)}
#p-cmp3d .sp-hint{position:absolute;left:12px;bottom:10px;font-size:12.5px;color:#334155;background:rgba(255,255,255,.85);padding:4px 9px;border-radius:8px;pointer-events:none}
html[data-theme=dark] #p-cmp3d .sp-hint{background:rgba(15,23,42,.8);color:#cbd5e1}
#p-cmp3d .sp-side{border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;max-height:min(68vh,580px);overflow:auto}
#p-cmp3d .sp-side h3{margin:0 0 2px;font-size:18px}#p-cmp3d .sp-side .tg{color:var(--muted,#5b6b80);font-size:13.5px;margin-bottom:10px}
#p-cmp3d .sp-side p{margin:0 0 10px;line-height:1.5;font-size:14.5px}
#p-cmp3d .sp-lock{border:1px dashed var(--rule-strong,#cbd5e1);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--muted,#5b6b80)}
#p-cmp3d .sp-lock button{margin-top:8px;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--accent,#1849A9);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
#p-cmp3d .sp-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
#p-cmp3d .sp-list button{border:1px solid var(--rule,#dce3ee);background:var(--paper,#f4f7fc);color:var(--ink,#0f1b2d);border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}
#p-cmp3d .sp-list button[aria-pressed=true]{border-color:var(--accent,#1849A9);background:var(--accent-soft,#e8efff);color:var(--accent,#1849A9)}
#p-cmp3d .sp-pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;cursor:pointer}
#p-cmp3d .sp-lockbox{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(11,31,77,.92);color:#fff;border-radius:14px;padding:14px 18px;display:grid;gap:6px;text-align:center;max-width:min(420px,90%);font-size:14px}
#p-cmp3d .sp-lockbox b{font-size:16px}#p-cmp3d .sp-lockbox button{justify-self:center;min-height:40px;padding:0 18px;border-radius:999px;border:0;background:#FACC15;color:#0B1F4D;font:inherit;font-weight:700;cursor:pointer}
#p-cmp3d.sp-locked .sp-chip,#p-cmp3d.sp-locked .sp-seg button,#p-cmp3d.sp-locked .sp-list button,#p-cmp3d.sp-locked .cm-ang,#p-cmp3d.sp-locked .cm-types button{opacity:.75}
#p-cmp3d.sp-locked .sp-hint{display:none}
#p-cmp3d .cm-tbl{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;overflow-x:auto}
#p-cmp3d .cm-tbl h2{font-size:18px;margin:0 0 4px}#p-cmp3d .cm-tbl>p{margin:0 0 10px;font-size:13.5px;color:var(--muted)}
#p-cmp3d .cm-tbl table{border-collapse:collapse;width:100%;min-width:760px;font-size:13.5px;line-height:1.45}
#p-cmp3d .cm-tbl th,#p-cmp3d .cm-tbl td{border-bottom:1px solid var(--rule,#dce3ee);padding:8px 10px;text-align:left!important;vertical-align:top}
#p-cmp3d .cm-tbl thead th{font-size:14px;background:var(--paper,#f4f7fc)}#p-cmp3d .cm-tbl tbody th{font-weight:650;color:var(--ink-2);width:150px}
#p-cmp3d .cm-pick{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 18px}
#p-cmp3d .cm-pick h2{font-size:18px;margin:0 0 8px}#p-cmp3d .cm-pick ul{margin:0;padding-left:20px;display:grid;gap:6px;line-height:1.5;font-size:14.5px}
#p-cmp3d .sp-fail{padding:30px;text-align:center;color:var(--muted,#5b6b80)}
#p-cmp3d .cm-map{margin:6px 0 10px;border:1px solid var(--rule,#dce3ee);border-radius:10px;background:var(--paper,#f4f7fc);padding:6px}
#p-cmp3d .cm-map svg{display:block;width:100%;height:auto}
#p-cmp3d .cm-ph{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 10px;margin-bottom:6px}
#p-cmp3d .cm-ph.n{background:#E0E9FF;color:#1E40AF}#p-cmp3d .cm-ph.w{background:#FEF3C7;color:#92400E}#p-cmp3d .cm-ph.s{background:#FEE2E2;color:#991B1B}#p-cmp3d .cm-ph.g{background:#DCFCE7;color:#166534}
#p-cmp3d .cm-tag.z{background:rgba(22,101,52,.9)}#p-cmp3d .cm-tag.p{background:#1E3A8A}
#p-cmp3d .cm-chk{margin:16px 0 0;border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 18px}
#p-cmp3d .cm-chk h2{font-size:18px;margin:0 0 8px}#p-cmp3d .cm-chk ol{margin:0;padding-left:22px;display:grid;gap:7px;line-height:1.5;font-size:14.5px}
#p-cmp3d .cm-chk li b{color:var(--ink)}
#p-cmp3d .cm-sw{display:inline-flex;flex-wrap:wrap;gap:6px}
@media(max-width:600px){#p-cmp3d .sp-view{height:58vh}}
`; document.head.appendChild(st); }


P.innerHTML = `<div class="phead"><div><h1>Centrifugal compressor in 3D: inside, piping and surge</h1><p>One barrel compressor in full detail: casing, impellers, diaphragms, balance piston, dry gas seals and bearings, plus the suction and discharge piping, anti-surge loop, seal gas and lube oil systems and the table-top layout. Run it, watch a surge, pull the bundle out.</p></div></div>
<div class="sp-note"><b>For learning only.</b> A conceptual model: sizes, number of stages and routing are simplified, and machines differ by vendor. Always follow the vendor's drawings, API 617 / API 614 and the project specification.</div>
<div class="sp-bar"><span class="sp-seg" role="group" aria-label="View">${[['iso', 'Package'], ['in', 'Inside'], ['ex', 'Bundle out'], ['pp', 'Piping'], ['sp', 'Supports'], ['lay', 'Layout']].map(([k, n], i) => `<button data-view="${k}" aria-pressed="${i ? 'false' : 'true'}">${n}</button>`).join('')}</span></div>
<div class="sp-bar"><button class="sp-chip" data-a="run" aria-pressed="false">▶ Run</button><button class="sp-chip" data-a="surge" aria-pressed="false">Surge demo</button><button class="sp-chip" data-a="cut" aria-pressed="false">Cut-away</button><button class="sp-chip" data-a="sys" aria-pressed="true">Seal gas and lube oil</button><button class="sp-chip" data-a="zones" aria-pressed="false">Access zones</button><button class="sp-chip" data-a="lab" aria-pressed="true">Labels</button><button class="sp-chip" data-a="tour" aria-pressed="false">Guided tour</button><span class="sp-sep"></span><button class="sp-chip" data-fs aria-pressed="false">Full screen</button></div>
<div class="sp-wrap"><div class="sp-view" id="cmView"><div class="cm-tags" id="cmTags"></div><div class="sp-hint">Drag to turn · scroll or pinch to zoom · tap a part</div></div><aside class="sp-side" id="cmSide" aria-live="polite"></aside></div>
<section class="cm-tbl"><h2>Compressor types compared</h2><p>Typical values; the right choice comes from the process data and the vendor.</p><table><thead><tr><th></th>${TYPES.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${ROWS.map(([h, c]) => `<tr><th>${esc(h)}</th>${c.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
<section class="cm-chk"><h2>Piping designer's checklist for a centrifugal compressor</h2><ol>${CHECK.map(([h, t]) => `<li><b>${esc(h)}:</b> ${esc(t)}</li>`).join('')}</ol></section>`;

const view = P.querySelector('#cmView'), side = P.querySelector('#cmSide');
let selPart = null, started = false, tourI = -1;
function unlock() { if (PRO) PRO.gate('Centrifugal compressor in 3D', 'The interactive compressor, surge demo, bundle pull, tour and part notes are part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Centrifugal compressor in 3D'}); }
function listHtml() { return LIST.map(([h, ks]) => `<p class="tg" style="margin:12px 0 4px">${h}</p><ul class="sp-list" style="margin:0">${ks.map(k => `<li><button type="button" data-part="${k}" aria-pressed="${k === selPart}">${esc(PARTS[k][0])}</button></li>`).join('')}</ul>`).join(''); }
const PHASES = [[0, 'n', 'Normal running', 'The compressor runs at its design point, well to the right of the surge line. The anti-surge valve is closed.'],
  [3, 'w', 'Flow falling', 'Something downstream closes in: the flow through the compressor drops and the operating point moves left towards the surge line.'],
  [6, 's', 'Surge', 'At too low a flow the impellers can no longer hold the discharge pressure. Gas flows backwards through the machine, then forwards again, many times a second: loud, violent and damaging to seals, bearings and impellers.'],
  [9, 'w', 'Anti-surge valve opens', 'The controller sees the flow at its control line and opens the anti-surge valve fast, recycling cooled gas from after the aftercooler back to the suction drum.'],
  [11, 'g', 'Back to safe running', 'With the recycle added, the flow through the compressor is high again and the operating point sits right of the control line. The plant gets less gas, but the machine is safe.']];
let mapEl = null;
function mapSvg() { const X = q => 26 + q * 150, Y = h => 128 - h * 95, curve = []; for (let q = .3; q <= 1.25; q += .05) curve.push(`${X(q).toFixed(1)},${Y(H(q)).toFixed(1)}`);
  return `<svg viewBox="0 0 210 150" role="img" aria-label="Compressor map: head against flow with the surge line"><rect x="26" y="8" width="178" height="120" fill="none" stroke="#94a3b8"/>
<line x1="${X(.3)}" y1="${Y(.75)}" x2="${X(.55)}" y2="${Y(1.42)}" stroke="#dc2626" stroke-width="2.2"/><line x1="${X(.4)}" y1="${Y(.75)}" x2="${X(.65)}" y2="${Y(1.42)}" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="4 3"/>
<polyline points="${curve.join(' ')}" fill="none" stroke="#1E40AF" stroke-width="2"/><text x="${X(.31)}" y="${Y(1.38)}" font-size="9" fill="#dc2626">Surge line</text><text x="${X(.66)}" y="${Y(1.38)}" font-size="9" fill="#b45309">Control line</text>
<text x="115" y="144" font-size="9.5" fill="#475569" text-anchor="middle">Flow →</text><text x="12" y="70" font-size="9.5" fill="#475569" transform="rotate(-90 12 70)" text-anchor="middle">Head →</text><circle id="cmPt" r="5.5" fill="#0B1F4D" stroke="#fff" stroke-width="2" cx="${X(1)}" cy="${Y(H(1))}"/></svg>`; }
function H(q) { return 1.15 - .5 * (q - .45) ** 2; }
function info() {
  mapEl = null;
  if (st.surge) { const ph = phase(); side.innerHTML = `<p class="tg">Surge demo${tourI >= 0 ? ` · tour step ${tourI + 1} of ${TOUR.length}` : ''}</p><span class="cm-ph ${ph[1]}">${esc(ph[2])}</span><p>${esc(ph[3])}</p><div class="cm-map">${mapSvg()}</div><div class="cm-tnav"><button type="button" class="sp-chip" data-a="replay">↺ Replay</button>${tourI >= 0 ? navHtml() : '<button type="button" class="sp-chip" data-a="surge">End demo</button>'}</div>`; mapEl = side.querySelector('#cmPt'); st.phShown = ph[0]; return; }
  if (tourI >= 0) { const s = TOUR[tourI]; side.innerHTML = `<p class="tg">Guided tour · step ${tourI + 1} of ${TOUR.length}</p><h3>${esc(s.t)}</h3><p>${esc(s.p)}</p><div class="cm-tnav">${navHtml()}</div>${listHtml()}`; return; }
  const head = `<h3>Centrifugal compressor package</h3><p class="tg">Barrel (radially split) casing, five stages, motor driven</p><p>Gas from the knock-out drum enters the suction nozzle, is compressed stage by stage through five impellers, leaves at the discharge and is cooled in the aftercooler. The anti-surge loop recycles gas when the flow gets too low.</p>`;
  if (!started) { side.innerHTML = `${head}<div class="sp-lock">The interactive model is part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>${listHtml()}`; return; }
  if (!selPart) { side.innerHTML = head + listHtml(); return; }
  const [n, g, w] = PARTS[selPart]; side.innerHTML = `<h3>${esc(n)}</h3><div class="tg">${esc(g)}</div><p>${esc(w)}</p>${listHtml()}`;
}
function navHtml() { return `<button type="button" class="sp-chip" data-tr="-1" ${tourI ? '' : 'disabled'}>Back</button><button type="button" class="sp-chip" data-tr="1" aria-pressed="true">${tourI < TOUR.length - 1 ? 'Next' : 'Finish'}</button><button type="button" class="sp-chip" data-tr="0">End tour</button>`; }
const st = {view: 'iso', cut: false, ex: 0, exT: 0, run: false, surge: false, ts: 0, zones: false, sys: true, lab: true, phShown: -1};
function phase() { let p = PHASES[0]; for (const x of PHASES) if (st.ts >= x[0]) p = x; return p; }
P.classList.add('sp-locked');
view.insertAdjacentHTML('beforeend', `<img class="sp-pic" src="assets/img/cmp3d-preview.jpg" alt="Centrifugal barrel compressor in 3D, cut open, with suction and discharge piping, aftercooler and anti-surge loop" width="1160" height="660"><div class="sp-lockbox"><b>Interactive 3D is part of Pipe Ref Pro</b><span>Look inside, run it, watch a surge and pull the bundle out.</span><button type="button" data-unlock>Unlock with Pro</button></div>`);
P.addEventListener('click', e => { if (started) return; const b = e.target.closest('button, .sp-pic'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); unlock(); }, true);
info();
function boot() { if (started) { info(); return; } if (!isPro()) { info(); return; }
  started = true; P.classList.remove('sp-locked'); view.querySelectorAll('.sp-pic,.sp-lockbox').forEach(e => e.remove()); info(); init3d(); }

function init3d() {
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true}); }
catch (e) { view.innerHTML = '<div class="sp-fail">3D needs WebGL, which this browser has turned off.</div>'; return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.toneMapping = THREE.ACESFilmicToneMapping; view.prepend(renderer.domElement);
const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(6, 14, 9); scene.add(sun); scene.add(new THREE.HemisphereLight(0xffffff, 0x7a7466, .55));
const camera = new THREE.PerspectiveCamera(34, 1, .05, 200), controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.minDistance = 1.2; controls.maxDistance = 45;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: o.m ?? .45, roughness: o.r ?? .42, side: THREE.DoubleSide, ...(o.t ? {transparent: true, opacity: o.t, depthWrite: false} : {})});
const MAT = {casing: M(0x4f6b8f, {m: .5, r: .45}), head: M(0x637d9e, {m: .55, r: .4}), stud: M(0x3f3f46, {m: .7, r: .35}), imp: M(0xd1d9e3, {m: .85, r: .2}), diaph: M(0x8a99ad, {m: .55, r: .4}),
  shaft: M(0xb8c2cc, {m: .9, r: .2}), bal: M(0xc2410c, {m: .6, r: .35}), dgs: M(0x7c3aed, {m: .4, r: .4}), jbrg: M(0xb45309, {m: .6, r: .35}), tbrg: M(0xd97706, {m: .6, r: .3}), bh: M(0x52637a, {m: .5, r: .45}),
  cpl: M(0xFACC15, {m: .3, r: .45}), motor: M(0x1849A9, {m: .35, r: .45}), base: M(0x6b7280, {m: .3, r: .6}), deck: M(0xb9b4aa, {m: 0, r: .9, t: .55}), conc: M(0xb9b4aa, {m: 0, r: .9}), grade: M(0xd6d3cc, {m: 0, r: 1}),
  pipe: M(0xa9bacb, {m: .5, r: .4}), hot: M(0xc9a27e, {m: .45, r: .45}), flg: M(0x8592a1, {m: .6, r: .35}), valve: M(0x2563eb, {m: .4, r: .4}), wheel: M(0x22c55e, {m: .2, r: .45}), act: M(0x334155, {m: .4, r: .45}),
  vessel: M(0xe2e8f0, {m: .35, r: .5}), cool: M(0x94a3b8, {m: .5, r: .4}), asv: M(0xf97316, {m: .35, r: .45}), psv: M(0xdc2626, {m: .35, r: .45}), lube: M(0x0f766e, {m: .35, r: .45}), oil: M(0xca8a04, {m: .4, r: .4}),
  seal: M(0x6d28d9, {m: .3, r: .5}), tube: M(0xe5e7eb, {m: .8, r: .25}), steel: M(0xf59e0b, {m: .4, r: .5}), str: M(0x10b981, {m: .5, r: .4}), shroud: M(0xc7d0db, {m: .85, r: .22}), blade: M(0xe8edf3, {m: .9, r: .18}), dif: M(0x64748b, {m: .55, r: .4}), spring: M(0x0ea5e9, {m: .3, r: .45}),
  seat: M(0xe2e8f0, {m: .9, r: .15}), carbon: M(0x18181b, {m: .1, r: .7}), pad: M(0xb45309, {m: .6, r: .35}), grate: M(0x8b94a3, {m: .4, r: .6}), rail: M(0xFACC15, {m: .3, r: .5})};
const ZM = new THREE.MeshBasicMaterial({color: 0x22c55e, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide});
const ZE = new THREE.LineBasicMaterial({color: 0x15803d});
const HI = new THREE.MeshStandardMaterial({color: 0xFACC15, emissive: 0xF59E0B, emissiveIntensity: .55, side: THREE.DoubleSide});
const UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function tagM(m, part, front) { m.userData.part = part; if (front) m.userData.front = true; return m; }
function cylG(a, b, r, seg = 24, r2) { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r2 ?? r, r, l, seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); g.translate(...a.clone().addScaledVector(d, .5).toArray()); return g; }
function cyl(grp, a, b, r, mat, part, seg, r2) { const m = tagM(new THREE.Mesh(cylG(a, b, r, seg, r2), mat), part); grp.add(m); return m; }
function box(grp, c, s, mat, part) { const m = tagM(new THREE.Mesh(new THREE.BoxGeometry(...s), mat), part); m.position.set(...c); grp.add(m); return m; }
function sph(grp, c, r, mat, part, sc) { const m = tagM(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat), part); m.position.copy(c); if (sc) m.scale.set(...sc); grp.add(m); return m; }
/* ring about the x axis from x0 to x1, front (z>0) and back halves so the cut-away can hide the front */
function ring(grp, x0, x1, ri, ro, mat, part, prof) { const pts = prof || [new THREE.Vector2(ri, x0), new THREE.Vector2(ro, x0), new THREE.Vector2(ro, x1), new THREE.Vector2(ri, x1), new THREE.Vector2(ri, x0)];
  for (const [a0, f] of [[-Math.PI / 2, true], [Math.PI / 2, false]]) { const g = new THREE.LatheGeometry(pts, 44, a0, Math.PI); g.rotateZ(-Math.PI / 2); grp.add(tagM(new THREE.Mesh(g, mat), part, f)); } }
function pipe(grp, pts, r, mat, part) { for (let i = 0; i < pts.length - 1; i++) cyl(grp, pts[i], pts[i + 1], r, mat, part, 18); for (let i = 1; i < pts.length - 1; i++) sph(grp, pts[i], r, mat, part); }
function flg(grp, p, d, r, part = 'sline', gap = .025) { const n = d.clone().normalize(); for (const s of [-1, 1]) cyl(grp, p.clone().addScaledVector(n, s * gap - (s < 0 ? .06 : 0)), p.clone().addScaledVector(n, s * gap + (s > 0 ? .06 : 0)), r * 1.75, MAT.flg, part, 24); }
function gate(grp, p, d, r, part, mov) { const n = d.clone().normalize(); cyl(grp, p.clone().addScaledVector(n, -r * 1.6), p.clone().addScaledVector(n, r * 1.6), r * 1.25, MAT.valve, part); flg(grp, p.clone().addScaledVector(n, -r * 1.6), n, r, part); flg(grp, p.clone().addScaledVector(n, r * 1.6), n, r, part);
  cyl(grp, p, p.clone().add(v3(0, r * 3.2, 0)), r * .55, MAT.valve, part); if (mov) box(grp, p.clone().add(v3(0, r * 3.7, 0)).toArray(), [r * 2.4, r * 1.4, r * 1.6], MAT.act, part); else { const t = tagM(new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * .09, 8, 28), MAT.wheel), part); t.rotation.x = Math.PI / 2; t.position.copy(p).add(v3(0, r * 3.4, 0)); grp.add(t); } }
function zoneBox(grp, a, b) { const s = b.clone().sub(a), c = a.clone().addScaledVector(s, .5), g = new THREE.BoxGeometry(s.x, s.y, s.z), m = tagM(new THREE.Mesh(g, ZM), 'zone'); m.position.copy(c); grp.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), ZE); e.position.copy(c); grp.add(e); }
function part(dv, parent) { const g = new THREE.Group(); g.userData.dv = dv; parent.add(g); return g; }

/* ------------------------------------------------------------------ the model (built once) */
const root = new THREE.Group(); scene.add(root);
const C = 1.0, XS = [-.68, -.36, -.04, .28, .6], RIN = .7, RO = .86, HX = 1.38, SX = 1.56, BX = 1.88, XD = .85;  // shaft height, stage x, bore, outside radius, head, seal, bearing, discharge nozzle
const EXP = [], ANCH = {};
const anchor = (k, obj, off = v3(0, 0, 0)) => { ANCH[k] = {obj, off}; };
const V2 = (r, x) => new THREE.Vector2(r, x);
/* full solid of revolution about x (rotating parts) */
function rev(grp, prof, mat, part, seg = 48) { const g = new THREE.LatheGeometry(prof, seg); g.rotateZ(-Math.PI / 2); return grp.add(tagM(new THREE.Mesh(g, mat), part)), grp.children[grp.children.length - 1]; }
/* thin ribbons (blades, vanes) from pairs of edge points; split front/back for the cut-away when stationary */
function strips(list) { const pos = [], idx = []; let o = 0; for (const s of list) { for (const [a, b] of s) pos.push(a.x, a.y, a.z, b.x, b.y, b.z); for (let i = 0; i < s.length - 1; i++) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } o += s.length * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const PR3 = (x, r, t) => v3(x, r * Math.cos(t), r * Math.sin(t));
function vanes(grp, n, mk, mat, part, split) { const fr = [], bk = []; for (let i = 0; i < n; i++) { const t0 = i / n * Math.PI * 2, s = mk(t0); (split && Math.sin(t0 + .15) > 0 ? fr : bk).push(s); }
  if (fr.length) grp.add(tagM(new THREE.Mesh(strips(fr), mat), part, true)); if (bk.length) grp.add(tagM(new THREE.Mesh(strips(bk), mat), part)); }
/* studs around a circle on the x axis (front/back halves) */
function studRing(grp, x, r, n, len, rad, part, ang0 = 0) { const sg = new THREE.CylinderGeometry(rad, rad, len, 8); sg.rotateZ(Math.PI / 2); const ng = new THREE.CylinderGeometry(rad * 1.8, rad * 1.8, rad * 2.2, 6); ng.rotateZ(Math.PI / 2);
  for (const f of [true, false]) { const ms = []; for (let i = 0; i < n; i++) { const a = ang0 + i / n * Math.PI * 2; if ((Math.sin(a) > .001) !== f) continue; ms.push(new THREE.Matrix4().makeTranslation(x, Math.cos(a) * r, Math.sin(a) * r)); } if (!ms.length) continue;
    const im = new THREE.InstancedMesh(sg, MAT.stud, ms.length); ms.forEach((m, i) => im.setMatrixAt(i, m)); grp.add(tagM(im, part, f));
    for (const dx of [-len / 2 + rad, len / 2 - rad]) { const nm = new THREE.InstancedMesh(ng, MAT.stud, ms.length); ms.forEach((m, i) => nm.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(dx, 0, 0)))); grp.add(tagM(nm, part, f)); } } }
/* vertical studs on a flange whose axis is y */
function studRingY(grp, c, r, n, len, rad, part) { const sg = new THREE.CylinderGeometry(rad, rad, len, 8), ms = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; ms.push(new THREE.Matrix4().makeTranslation(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)); }
  const im = new THREE.InstancedMesh(sg, MAT.stud, n); ms.forEach((m, i) => im.setMatrixAt(i, m)); grp.add(tagM(im, part)); }

/* site */
const site = new THREE.Group(); root.add(site);
box(site, [0, -5.03, -.5], [20, .06, 14], MAT.grade, 'deck');
box(site, [-1.1, -.3, 0], [13.2, .6, 4.8], MAT.deck, 'deck');
for (const x of [-7.2, -2.4, 2.4, 5.0]) for (const z of [-2.0, 2.0]) box(site, [x, -2.8, z], [.55, 4.4, .55], MAT.conc, 'deck');

/* ------------------------------------------------------------------ compressor: barrel casing */
const cmp = new THREE.Group(); cmp.position.y = C; root.add(cmp);
const shake = cmp;
ring(cmp, -1.3, 1.3, RIN, RO, MAT.casing, 'barrel');
for (const s of [-1, 1]) ring(cmp, s > 0 ? 1.16 : -1.3, s > 0 ? 1.3 : -1.16, RO, .98, MAT.casing, 'barrel');          // end flanges of the barrel
for (const x of [-.75, .75]) { box(cmp, [x, RO + .06, 0], [.22, .16, .05], MAT.casing, 'barrel'); }                       // lifting lugs
for (const x of [-.75, .75]) { const t = tagM(new THREE.Mesh(new THREE.TorusGeometry(.045, .015, 8, 16), MAT.stud), 'barrel'); t.position.set(x, RO + .1, 0); cmp.add(t); }
/* nozzle necks with reinforcement, weld-neck flanges and studs (flange face at local y = -1.98) */
for (const [x, r] of [[-1.0, .22], [XD, .17]]) { cyl(cmp, v3(x, -RO + .14, 0), v3(x, -RO - .05, 0), r * 1.45, MAT.casing, 'noz', 28); cyl(cmp, v3(x, -RO + .1, 0), v3(x, -1.84, 0), r, MAT.casing, 'noz', 28);
  cyl(cmp, v3(x, -1.84, 0), v3(x, -1.91, 0), r * 1.75, MAT.casing, 'noz', 28, r * 1.15); cyl(cmp, v3(x, -1.91, 0), v3(x, -1.98, 0), r * 1.85, MAT.flg, 'noz', 28); studRingY(cmp, v3(x, -1.98, 0), r * 1.55, 12, .2, .018, 'noz'); }
anchor('noz', cmp, v3(-1.0, -1.45, .45));
/* casing drain connections at the low points */
for (const x of [-.42, .42]) cyl(cmp, v3(x, -RO + .05, 0), v3(x, -RO - .18, 0), .04, MAT.casing, 'drain', 12);
/* centreline supports: feet at shaft height on pedestals, with keys */
for (const x of [-1.05, 1.05]) for (const s of [-1, 1]) { const a = box(cmp, [x, 0, s * (RO + .14)], [.3, .14, .3], MAT.casing, 'feet'), b = box(cmp, [x, -.535, s * (RO + .14)], [.32, .93, .3], MAT.base, 'feet'); if (s > 0) a.userData.front = b.userData.front = true; }
box(cmp, [1.05, -.94, 0], [.36, .12, 2.3], MAT.base, 'feet'); box(cmp, [-1.05, -.94, 0], [.36, .12, 2.3], MAT.base, 'feet');
box(cmp, [0, -RO - .03, 0], [.12, .1, .3], MAT.stud, 'feet');
anchor('feet', cmp, v3(1.05, .25, RO + .3));

/* end covers (heads) with central boss and studs through the barrel flange */
const headD = part(v3(0, 0, 0), cmp), headN = part(v3(1.6, 0, 2.4), cmp); EXP.push(headN);
for (const [g, s] of [[headD, -1], [headN, 1]]) { const a = s * (HX - .1), b = s * (HX + .1), bo = s * (HX + .2), pr = s > 0 ? [V2(.13, a), V2(.97, a), V2(.97, b), V2(.36, b), V2(.36, bo), V2(.13, bo), V2(.13, a)] : [V2(.13, bo), V2(.36, bo), V2(.36, b), V2(.97, b), V2(.97, a), V2(.13, a), V2(.13, bo)];
  ring(g, 0, 0, 0, 0, MAT.head, 'head', pr); studRing(g, s * (HX - .02), .91, 20, .42, .022, 'head'); }
anchor('head', headN, v3(HX + .1, 1.05, 0));

/* ------------------------------------------------------------------ inner bundle: diaphragms, vanes, labyrinths, volutes */
const bundle = part(v3(3.6, 0, 0), cmp); EXP.push(bundle);
const diaG = part(v3(0, 1.15, 0), bundle); EXP.push(diaG);
const hubX = (x0, r) => { const t = Math.min(1, Math.max(0, (r - .13) / .39)); return x0 + .012 - .087 * (1 - t) ** 2; };
const shrX = (x0, r) => { const t = Math.min(1, Math.max(0, (r - .22) / .3)); return x0 - .025 - .085 * (1 - t) ** 1.6; };
/* inlet: end wall, guide vanes */
ring(diaG, -1.2, -1.12, .14, RIN, MAT.diaph, 'ivol');
vanes(diaG, 10, t0 => { const s = []; for (let k = 0; k <= 4; k++) { const r = .62 - k * .08, t = t0 + k * .05; s.push([PR3(-1.1, r, t), PR3(-.88, r, t)]); } return s; }, MAT.diaph, 'ivol', true);
anchor('ivol', bundle, v3(-1.0, .78, 0));
XS.forEach((x0, i) => {
  /* stationary wall in front of the impeller (return channel back wall + shroud side of the diffuser), with eye labyrinth */
  const front = [V2(.64, x0 - .16), V2(.25, x0 - .16), V2(.25, x0 - .125)]; for (let r = .25; r <= .531; r += .035) front.push(V2(r, shrX(x0, r) - .018)); front.push(V2(.53, x0 - .035), V2(.64, x0 - .035), V2(.64, x0 - .16));
  ring(diaG, 0, 0, 0, 0, MAT.diaph, 'diaph', front);
  for (let k = 0; k < 3; k++) ring(diaG, x0 - .155 + k * .012, x0 - .15 + k * .012, .235, .25, MAT.stud, 'lab');            // eye labyrinth teeth
  /* diffuser vanes between the walls around the impeller tip */
  vanes(diaG, 17, t0 => { const s = []; for (let k = 0; k <= 5; k++) { const r = .555 + k * .016, t = t0 + k * .09; s.push([PR3(x0 - .033, r, t), PR3(x0 + .033, r, t)]); } return s; }, MAT.dif, 'dif', true);
  if (i < XS.length - 1) {
    /* diaphragm behind the impeller (diffuser rear wall + return channel front wall), interstage shaft labyrinth */
    ring(diaG, x0 + .035, x0 + .085, .14, .64, MAT.diaph, 'diaph');
    for (let k = 0; k < 4; k++) ring(diaG, x0 + .04 + k * .012, x0 + .045 + k * .012, .115, .14, MAT.stud, 'lab');
    /* return channel vanes (take the swirl out) */
    vanes(diaG, 12, t0 => { const s = []; for (let k = 0; k <= 6; k++) { const r = .62 - k * .058, t = t0 - .9 * (k / 6) ** 1.4; s.push([PR3(x0 + .088, r, t), PR3(x0 + .157, r, t)]); } return s; }, MAT.dif, 'dif', true);
    ring(diaG, x0 - .035, x0 + .16, .685, RIN - .002, MAT.diaph, 'diaph');                                                    // outer ring: return bend wall
  }
});
/* discharge volute (collector) and the end wall with the balance-piston labyrinth */
ring(diaG, .64, 1.0, .14, .42, MAT.diaph, 'dvol', [V2(.14, .64), V2(.42, .64), V2(.46, .78), V2(.42, 1.0), V2(.33, 1.0), V2(.33, 1.02), V2(.14, 1.02), V2(.14, .64)]);
ring(diaG, 1.0, 1.06, .33, RIN - .002, MAT.diaph, 'dvol');
ring(diaG, 1.02, 1.22, .265, .33, MAT.diaph, 'bal');
anchor('dvol', bundle, v3(.82, .78, 0)); anchor('dif', bundle, v3(XS[1], .78, 0)); anchor('lab', bundle, v3(XS[2] - .15, .4, 0));

/* ------------------------------------------------------------------ rotor: stepped shaft, closed impellers, sleeves, balance piston, thrust collar */
const rotor = new THREE.Group(); bundle.add(rotor);
rev(rotor, [V2(0, -2.42), V2(.05, -2.42), V2(.05, -2.0), V2(.06, -2.0), V2(.06, -1.66), V2(.068, -1.66), V2(.068, -1.4), V2(.075, -1.4), V2(.075, 1.4), V2(.068, 1.4), V2(.068, 1.66), V2(.06, 1.66), V2(.06, 2.36), V2(0, 2.36)], MAT.shaft, 'shaft', 28);
const shrouds = [];
for (const x0 of XS) {
  const hub = [V2(.075, x0 + .03), V2(.52, x0 + .03), V2(.52, hubX(x0, .52))]; for (let r = .49; r >= .13; r -= .04) hub.push(V2(r, hubX(x0, r))); hub.push(V2(.13, x0 - .095), V2(.075, x0 - .095), V2(.075, x0 + .03));
  rev(rotor, hub, MAT.imp, 'imp');
  const sh = []; for (let r = .22; r <= .521; r += .03) sh.push(V2(r, shrX(x0, r))); sh.push(V2(.52, shrX(x0, .52) - .014)); for (let r = .52; r >= .219; r -= .03) sh.push(V2(r, shrX(x0, r) - .014)); sh.push(V2(.22, x0 - .14), V2(.235, x0 - .14), V2(.235, shrX(x0, .235) - .01));
  shrouds.push(rev(rotor, sh, MAT.shroud, 'imp'));
  const bl = []; for (let i = 0; i < 15; i++) { const t0 = i / 15 * Math.PI * 2, s = []; for (let k = 0; k <= 9; k++) { const r = .2 + k * .035, t = t0 - 1.05 * (k / 9) ** 1.3; s.push([PR3(hubX(x0, r) - .002, r, t), PR3(shrX(x0, r) + .002, r, t)]); } bl.push(s); }
  rotor.add(tagM(new THREE.Mesh(strips(bl), MAT.blade), 'imp'));
}
for (let i = 0; i < XS.length - 1; i++) cyl(rotor, v3(XS[i] + .03, 0, 0), v3(XS[i + 1] - .095, 0, 0), .1, MAT.shaft, 'shaft', 24);    // shaft sleeves between impellers
rev(rotor, [V2(.075, 1.03), V2(.25, 1.03), ...[0, 1, 2, 3, 4, 5, 6].flatMap(k => [V2(.25, 1.04 + k * .025), V2(.262, 1.045 + k * .025), V2(.25, 1.05 + k * .025)]), V2(.25, 1.21), V2(.075, 1.21)], MAT.bal, 'bal');
anchor('bal', bundle, v3(1.12, .42, 0)); anchor('imp1', bundle, v3(XS[0], .6, 0)); anchor('imp5', bundle, v3(XS[4], .6, 0));

/* ------------------------------------------------------------------ dry gas seals (tandem), bearings, thrust bearing, housings */
const deS = part(v3(-.5, .55, 0), cmp), ndS = part(v3(2.1, .6, 0), cmp), deB = part(v3(-.8, 1.0, 0), cmp), ndB = part(v3(2.7, 1.1, 0), cmp); EXP.push(deS, ndS, deB, ndB);
const springG = new THREE.CylinderGeometry(.008, .008, .035, 6); springG.rotateZ(Math.PI / 2);
for (const [g, s] of [[deS, -1], [ndS, 1]]) { const x = s * SX;
  ring(g, x - .1, x + .1, .2, .3, MAT.dgs, 'dgs');                                                                         // cartridge sleeve and housing
  for (const d of [-.05, .045]) { ring(g, x + s * d - .008, x + s * d + .008, .07, .17, MAT.seat, 'dgs'); ring(g, x + s * (d + .02) - .008, x + s * (d + .02) + .008, .1, .17, MAT.carbon, 'dgs');   // mating ring + carbon primary ring
    const im = new THREE.InstancedMesh(springG, MAT.stud, 10); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x + s * (d + .045), Math.cos(a) * .185, Math.sin(a) * .185)); } g.add(tagM(im, 'dgs')); }
  ring(g, x + s * .085 - .01, x + s * .085 + .01, .07, .13, MAT.carbon, 'dgs');                                           // separation (barrier) seal
  for (const [dx, a] of [[-.05, .5], [0, 0], [.05, -.5]]) cyl(g, v3(x + s * dx, .28 * Math.cos(a), .28 * Math.sin(a)), v3(x + s * dx, .42 * Math.cos(a), .42 * Math.sin(a)), .016, MAT.tube, 'dgs', 8); }
anchor('dgs', deS, v3(-SX, .5, 0));
const padG = new THREE.BoxGeometry(.13, .02, .07);
for (const [g, s] of [[deB, -1], [ndB, 1]]) { const x = s * BX;
  ring(g, x - .18, x + .18, .19, .34, MAT.bh, 'bh'); box(g, [x, -.4, 0], [.36, .2, .78], MAT.bh, 'bh'); ring(g, x - .2, x - .18, .19, .36, MAT.bh, 'bh'); ring(g, x + .18, x + .2, .19, .36, MAT.bh, 'bh');
  cyl(g, v3(x, .34, 0), v3(x, .44, 0), .04, MAT.bh, 'bh', 12);                                                              // oil inlet boss
  ring(g, x - .08, x + .08, .12, .19, MAT.jbrg, 'jbrg');
  const im = new THREE.InstancedMesh(padG, MAT.pad, 5); for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * Math.PI * 2, q = new THREE.Quaternion().setFromAxisAngle(XA, a); im.setMatrixAt(i, new THREE.Matrix4().compose(v3(x, Math.cos(a) * .072, Math.sin(a) * .072), q, v3(1, 1, 1))); } g.add(tagM(im, 'jbrg'));
  cyl(g, v3(x - .03, .34, .2), v3(x - .03, .5, .2), .012, MAT.tube, 'bh', 8); sph(g, v3(x - .03, .52, .2), .03, MAT.act, 'bh'); }           // vibration probe connection
/* thrust bearing: collar on the shaft, pad carriers each side, its own housing */
rev(rotor, [V2(.06, 2.18), V2(.27, 2.18), V2(.27, 2.22), V2(.06, 2.22)], MAT.tbrg, 'tbrg');
ring(ndB, 2.1, 2.3, .29, .4, MAT.bh, 'bh'); ring(ndB, 2.3, 2.36, .065, .4, MAT.bh, 'bh');
const tpG = new THREE.BoxGeometry(.03, .09, .07);
for (const x of [2.155, 2.245]) { ring(ndB, x - .012, x + .012, .07, .29, MAT.tbrg, 'tbrg');
  const im = new THREE.InstancedMesh(tpG, MAT.pad, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; im.setMatrixAt(i, new THREE.Matrix4().compose(v3(x + (x < 2.2 ? .02 : -.02), Math.cos(a) * .2, Math.sin(a) * .2), new THREE.Quaternion().setFromAxisAngle(XA, a), v3(1, 1, 1))); } ndB.add(tagM(im, 'tbrg')); }
anchor('jbrg', deB, v3(-BX, .62, 0)); anchor('tbrg', ndB, v3(2.22, .6, 0));

/* ------------------------------------------------------------------ diaphragm coupling with spacer, guard, motor */
const cplG = new THREE.Group(); cmp.add(cplG);
for (const [x, s] of [[-2.42, 1], [-2.98, -1]]) { rev(cplG, [V2(.05, x), V2(.1, x), V2(.1, x + s * .06), V2(.17, x + s * .07), V2(.17, x + s * .1), V2(.05, x + s * .1)], MAT.cpl, 'cpl', 28);
  rev(cplG, [V2(.09, x + s * .1), V2(.17, x + s * .1), V2(.17, x + s * .115), V2(.09, x + s * .115)], MAT.pack, 'cpl', 28); studRing(cplG, x + s * .09, .14, 8, .06, .01, 'cpl'); }
rev(cplG, [V2(.05, -2.53), V2(.065, -2.53), V2(.065, -2.87), V2(.05, -2.87)], MAT.shaft, 'cpl', 20);
const guard = part(v3(0, .9, 0), cmp); EXP.push(guard);
{ const g = new THREE.CylinderGeometry(.27, .27, .62, 24, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); const m = tagM(new THREE.Mesh(g, MAT.cpl), 'cpl'); m.position.set(-2.7, 0, 0); guard.add(m); box(guard, [-2.7, -.02, -.28], [.62, .04, .02], MAT.cpl, 'cpl'); box(guard, [-2.7, -.02, .28], [.62, .04, .02], MAT.cpl, 'cpl'); }
anchor('cpl', guard, v3(-2.7, .4, 0));
cyl(cmp, v3(-3.05, 0, 0), v3(-4.85, 0, 0), .62, MAT.motor, 'motor', 36); rev(cmp, [V2(.05, -3.05), V2(.5, -3.05), V2(.5, -2.98), V2(.05, -2.98)], MAT.motor, 'motor'); cyl(cmp, v3(-4.85, 0, 0), v3(-5.1, 0, 0), .52, MAT.motor, 'motor', 32);
box(cmp, [-3.75, .78, 0], [.55, .3, .45], MAT.motor, 'motor'); cyl(cmp, v3(-3.75, .93, .12), v3(-3.75, 1.1, .12), .05, MAT.act, 'motor', 10);
for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + .17; box(cmp, [-3.95, Math.cos(a) * .64, Math.sin(a) * .64], [1.75, .05, .025], MAT.motor, 'motor').rotation.x = -a; }
box(cmp, [-3.95, -.72, -.48], [1.7, .3, .22], MAT.base, 'base'); box(cmp, [-3.95, -.72, .48], [1.7, .3, .22], MAT.base, 'base'); box(cmp, [-3.95, -.93, 0], [2.2, .12, 1.5], MAT.base, 'base');
anchor('motor', cmp, v3(-3.95, 1.05, 0)); anchor('cmp', cmp, v3(0, 1.15, 0));

/* ------------------------------------------------------------------ piping (world) */
const pp = new THREE.Group(); root.add(pp);
const YS = -1.6, KO = v3(-5.5, 0, 3.4), YR = -4.2, XCO = [4.4, 6.8], YC = -3.2;
/* knock-out drum */
cyl(pp, v3(KO.x, -4.5, KO.z), v3(KO.x, -2.25, KO.z), .75, MAT.vessel, 'ko', 32); sph(pp, v3(KO.x, -2.25, KO.z), .75, MAT.vessel, 'ko', [1, .5, 1]); sph(pp, v3(KO.x, -4.5, KO.z), .75, MAT.vessel, 'ko', [1, .5, 1]);
cyl(pp, v3(KO.x, -4.6, KO.z), v3(KO.x, -5.0, KO.z), .6, MAT.vessel, 'ko', 24); cyl(pp, v3(KO.x, -4.9, KO.z), v3(KO.x + .9, -4.9, KO.z), .05, MAT.pipe, 'ko', 10);
anchor('ko', pp, v3(KO.x, -1.85, KO.z));
/* feed into the drum */
pipe(pp, [v3(-9.4, -3.6, KO.z), v3(KO.x - .75, -3.6, KO.z)], .2, MAT.pipe, 'sline'); anchor('feed', pp, v3(-9.0, -3.25, KO.z));
/* suction line: drum top -> along z -> along x (strainer, FE, MOV) -> up to nozzle */
pipe(pp, [v3(KO.x, -1.85, KO.z), v3(KO.x, YS, KO.z), v3(KO.x, YS, 0), v3(-1.0, YS, 0), v3(-1.0, -.98, 0)], .2, MAT.pipe, 'sline');
flg(pp, v3(-1.0, -.98, 0), UP, .2, 'sline');
gate(pp, v3(-3.25, YS, 0), XA, .2, 'sv', true); anchor('sv', pp, v3(-3.35, YS + .8, 0));
cyl(pp, v3(-2.45, YS, 0), v3(-2.15, YS, 0), .22, MAT.flg, 'fe', 24); cyl(pp, v3(-2.33, YS, 0), v3(-2.27, YS, 0), .36, MAT.flg, 'fe', 24); cyl(pp, v3(-2.3, YS + .3, 0), v3(-2.3, YS + .6, 0), .03, MAT.tube, 'fe', 8); box(pp, [-2.3, YS + .68, 0], [.14, .14, .1], MAT.act, 'fe'); anchor('fe', pp, v3(-2.3, YS + 1.6, 0));
flg(pp, v3(-1.85, YS, 0), XA, .2, 'str'); flg(pp, v3(-1.25, YS, 0), XA, .2, 'str'); cyl(pp, v3(-1.82, YS, 0), v3(-1.28, YS, 0), .215, MAT.str, 'str', 24);
cyl(pp, v3(-1.55, YS + .21, 0), v3(-1.55, YS + .5, 0), .025, MAT.tube, 'str', 8); sph(pp, v3(-1.55, YS + .55, 0), .07, MAT.act, 'str'); anchor('str', pp, v3(-1.4, YS + .5, 0));
anchor('sline', pp, v3(KO.x, YS + .3, 1.6));
/* discharge: nozzle -> down -> check, PSV, MOV -> down to cooler */
pipe(pp, [v3(XD, -.98, 0), v3(XD, YS, 0), v3(4.1, YS, 0), v3(4.1, YC, 0), v3(XCO[0] - .35, YC, 0)], .16, MAT.hot, 'cool');
flg(pp, v3(XD, -.98, 0), UP, .16, 'cv');
cyl(pp, v3(1.45, YS, 0), v3(2.05, YS, 0), .22, MAT.valve, 'cv', 24); flg(pp, v3(1.45, YS, 0), XA, .16, 'cv'); flg(pp, v3(2.05, YS, 0), XA, .16, 'cv'); cyl(pp, v3(1.75, YS + .2, 0), v3(1.75, YS + .32, 0), .14, MAT.valve, 'cv', 20); anchor('cv', pp, v3(1.75, YS + .65, 0));
cyl(pp, v3(2.55, YS + .16, 0), v3(2.55, YS + .5, 0), .08, MAT.hot, 'psv', 14); cyl(pp, v3(2.55, YS + .5, 0), v3(2.55, YS + .92, 0), .1, MAT.psv, 'psv', 18, .06); cyl(pp, v3(2.55, YS + .62, 0), v3(2.55, YS + .62, -.45), .07, MAT.psv, 'psv', 14); pipe(pp, [v3(2.55, YS + .62, -.45), v3(2.55, YS + 1.1, -.45)], .07, MAT.pipe, 'psv'); anchor('psv', pp, v3(2.55, YS + 1.5, 0));
gate(pp, v3(3.3, YS, 0), XA, .16, 'dv', true); anchor('dv', pp, v3(3.45, YS + .85, 0));
/* aftercooler */
cyl(pp, v3(XCO[0], YC, 0), v3(XCO[1], YC, 0), .5, MAT.cool, 'cool', 32); cyl(pp, v3(XCO[0] - .35, YC, 0), v3(XCO[0], YC, 0), .5, MAT.cool, 'cool', 32); cyl(pp, v3(XCO[0] - .42, YC, 0), v3(XCO[0] - .35, YC, 0), .62, MAT.flg, 'cool', 32);
for (const x of [4.9, 6.3]) box(pp, [x, (YC - .5 - 5) / 2, 0], [.25, (YC - .5) + 5, 1.0], MAT.conc, 'cool');
for (const [x, s] of [[4.7, 1], [6.5, -1]]) pipe(pp, [v3(x, YC + .5, 0), v3(x, YC + .85, 0), v3(x, YC + .85, s * .01 + .7)], .1, MAT.pipe, 'cool');
anchor('cool', pp, v3(5.6, YC + .9, 0));
pipe(pp, [v3(XCO[1], YC, 0), v3(7.6, YC, 0), v3(9.6, YC, 0)], .16, MAT.pipe, 'sline'); anchor('out', pp, v3(9.0, YC + .4, 0));
/* recycle (anti-surge) loop */
pipe(pp, [v3(7.6, YC, 0), v3(7.6, YR, 0), v3(7.6, YR, -4.8), v3(-8.2, YR, -4.8), v3(-8.2, YR, KO.z), v3(-8.2, -3.6, KO.z)], .11, MAT.pipe, 'rec'); anchor('rec', pp, v3(-2.0, YR + .35, -4.8));
const asvP = v3(1.6, YR, -4.8); cyl(pp, asvP.clone().add(v3(-.3, 0, 0)), asvP.clone().add(v3(.3, 0, 0)), .19, MAT.asv, 'asv', 24); flg(pp, asvP.clone().add(v3(-.3, 0, 0)), XA, .11, 'asv'); flg(pp, asvP.clone().add(v3(.3, 0, 0)), XA, .11, 'asv');
cyl(pp, asvP, asvP.clone().add(v3(0, .55, 0)), .05, MAT.act, 'asv', 12); for (const z of [-.1, .1]) cyl(pp, asvP.clone().add(v3(0, .25, z)), asvP.clone().add(v3(0, .62, z)), .02, MAT.act, 'asv', 8);
const asvDome = sph(pp, asvP.clone().add(v3(0, .78, 0)), .3, MAT.asv, 'asv', [1, .45, 1]); box(pp, asvP.clone().add(v3(.22, .45, .12)).toArray(), [.12, .16, .08], MAT.act, 'asv');
const asvInd = sph(pp, asvP.clone().add(v3(0, .98, 0)), .06, new THREE.MeshStandardMaterial({color: 0x64748b}), 'asv'); anchor('asv', pp, asvP.clone().add(v3(0, 1.25, 0)));
/* balance line: chamber behind the balance piston back to the suction nozzle spool */
cyl(cmp, v3(1.22, -RO - .1, 0), v3(1.22, -1.0, 0), .045, MAT.casing, 'balline', 12);
pipe(pp, [v3(1.22, 0, 0), v3(1.22, -1.0, 0), v3(1.22, -1.0, .55), v3(-.75, -1.0, .55), v3(-.75, -1.3, .55), v3(-.75, -1.3, 0), v3(-.8, -1.3, 0)], .045, MAT.pipe, 'balline');
sph(pp, v3(.2, -1.0, .55), .07, MAT.valve, 'balline'); anchor('balline', pp, v3(.2, -.75, .55));
/* casing drains with valves to a closed drain header */
for (const x of [-.42, .42]) { pipe(pp, [v3(x, C - 1.04, 0), v3(x, -2.3, 0), v3(x, -2.3, -1.4)], .03, MAT.pipe, 'drain'); sph(pp, v3(x, -.5, 0), .055, MAT.valve, 'drain'); }
pipe(pp, [v3(.42, -2.3, -1.4), v3(-6.8, -2.3, -1.4), v3(-6.8, -4.9, -1.4)], .05, MAT.pipe, 'drain'); anchor('drain', pp, v3(-.42, -2.05, -1.4));
/* ------------------------------------------------------------------ pipe supports: springs, guides, line stops, shoes */
function post(grp, x, z, ytop, w = .2) { box(grp, [x, (ytop - 5) / 2, z], [w, ytop + 5, w], MAT.steel, 'sup'); box(grp, [x, ytop - .05, z], [.25, .1, .75], MAT.steel, 'sup'); }
function shoe(grp, x, y, z, r, dir = 'x') { const L = .34; box(grp, [x, y - r - .06, z], dir === 'x' ? [L, .12, .2] : [.2, .12, L], MAT.steel, 'sup'); }
function guide(grp, x, y, z, r) { for (const s of [-1, 1]) box(grp, [x, y - r - .07, z + s * .17], [.22, .14, .04], MAT.steel, 'sup'); }
function stop(grp, x, y, z, r) { for (const s of [-1, 1]) box(grp, [x + s * .22, y - r - .07, z], [.04, .14, .3], MAT.steel, 'sup'); }
function spring(grp, a, b, r = .12) { cyl(grp, a, b, r, MAT.spring, 'sup', 16); const n = 5; for (let i = 1; i < n; i++) { const t = tagM(new THREE.Mesh(new THREE.TorusGeometry(r * .85, .012, 6, 18), MAT.stud), 'sup'); t.rotation.x = Math.PI / 2; t.position.copy(a.clone().lerp(b, i / n)); grp.add(t); } }
const sp = new THREE.Group(); root.add(sp);
/* suction: variable spring hanger from the deck between flow element and valve */
{ const x = -2.68, r = .2; cyl(sp, v3(x, -.6, 0), v3(x, -.7, 0), .02, MAT.stud, 'sup', 8); spring(sp, v3(x, -.7, 0), v3(x, -1.05, 0)); cyl(sp, v3(x, -1.05, 0), v3(x, YS + r + .03, 0), .02, MAT.stud, 'sup', 8);
  const c = tagM(new THREE.Mesh(new THREE.TorusGeometry(r + .02, .02, 8, 28), MAT.steel), 'sup'); c.rotation.y = Math.PI / 2; c.position.set(x, YS, 0); sp.add(c); anchor('sup1', sp, v3(x, -.85, .35)); }
/* suction: guide and line stop on a post near the drum, shoe and line stop on the z run */
post(sp, -4.65, 0, YS - .32); shoe(sp, -4.65, YS, 0, .2); guide(sp, -4.65, YS, 0, .2);
shoe(sp, KO.x, YS, 1.6, .2, 'z'); for (const s of [-1, 1]) box(sp, [KO.x, YS - .27, 1.6 + s * .22], [.3, .14, .04], MAT.steel, 'sup');
/* discharge: base-mounted spring support near the nozzle, then guide + line stop under the relief valve */
{ const x = 1.18, r = .16; post(sp, x, 0, YS - r - .62); spring(sp, v3(x, YS - r - .58, 0), v3(x, YS - r - .2, 0)); cyl(sp, v3(x, YS - r - .2, 0), v3(x, YS - r - .1, 0), .05, MAT.steel, 'sup', 10); shoe(sp, x, YS, 0, r); anchor('sup2', sp, v3(x, YS - .9, .4)); }
post(sp, 2.45, 0, YS - .28); shoe(sp, 2.45, YS, 0, .16); guide(sp, 2.45, YS, 0, .16); stop(sp, 2.45, YS, 0, .16); anchor('sup3', sp, v3(2.45, YS - .65, .4));
/* recycle and drain lines on sleepers / supports */
for (const x of [-6.0, -3.0, 0, 3.0, 6.0]) { box(sp, [x, -4.85, -4.8], [.3, .3, .9], MAT.conc, 'sup'); shoe(sp, x, YR, -4.8, .11); }
for (const x of [-5.0, -1.5]) { post(sp, x, -1.4, -2.3 - .14); }
/* ------------------------------------------------------------------ platforms, stairs, handrails, ladders */
const acc = new THREE.Group(); root.add(acc);
function rail(grp, a, b, h = 1.1) { const L = a.distanceTo(b), n = Math.max(1, Math.round(L / 1.6));
  for (const y of [h, h / 2]) cyl(grp, a.clone().add(v3(0, y, 0)), b.clone().add(v3(0, y, 0)), .022, MAT.rail, 'plat', 6);
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); cyl(grp, p, p.clone().add(v3(0, h, 0)), .025, MAT.rail, 'plat', 6); }
  const d = b.clone().sub(a); box(grp, a.clone().lerp(b, .5).add(v3(0, .05, 0)).toArray(), [Math.abs(d.x) + .02, .1, Math.abs(d.z) + .02], MAT.rail, 'plat'); }
const DZ = 2.4, DX0 = -7.7, DX1 = 5.5, SG0 = -3.6, SG1 = -2.6;                 // deck edges; stair gap on the back edge
rail(acc, v3(DX0, 0, DZ), v3(DX1, 0, DZ)); rail(acc, v3(DX0, 0, -DZ), v3(SG0, 0, -DZ)); rail(acc, v3(SG1, 0, -DZ), v3(DX1, 0, -DZ)); rail(acc, v3(DX0, 0, -DZ), v3(DX0, 0, DZ)); rail(acc, v3(DX1, 0, -DZ), v3(DX1, 0, DZ));
/* stair: top landing off the deck, two flights with a landing, down to grade */
const SZ0 = -2.95, SZ1 = -3.85, SZM = (SZ0 + SZ1) / 2;
box(acc, [(SG0 + SG1) / 2, -.03, (-DZ + SZ1) / 2], [SG1 - SG0, .06, -SZ1 - DZ], MAT.grate, 'plat');
rail(acc, v3(SG0, 0, -DZ), v3(SG0, 0, SZ1)); rail(acc, v3(SG0, 0, SZ1), v3(SG1, 0, SZ1));
function flight(x0, y0, x1, y1) { const n = Math.round((y0 - y1) / .2), tg = new THREE.BoxGeometry(.24, .04, .9), im = new THREE.InstancedMesh(tg, MAT.grate, n);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - .03, SZM)); } acc.add(tagM(im, 'plat'));
  for (const z of [SZ0, SZ1]) { cyl(acc, v3(x0, y0 - .08, z), v3(x1, y1 - .08, z), .05, MAT.rail, 'plat', 6); cyl(acc, v3(x0, y0 + .95, z), v3(x1, y1 + .95, z), .022, MAT.rail, 'plat', 6);
    for (let i = 0; i <= 3; i++) { const t = i / 3, p = v3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z); cyl(acc, p, p.clone().add(v3(0, .95, 0)), .022, MAT.rail, 'plat', 6); } } }
flight(SG1, 0, .7, -2.5); box(acc, [1.3, -2.53, SZM], [1.2, .06, .95], MAT.grate, 'plat'); for (const [x, z] of [[.75, SZ0], [.75, SZ1], [1.85, SZ0], [1.85, SZ1]]) box(acc, [x, -3.78, z], [.1, 2.5, .1], MAT.steel, 'plat');
rail(acc, v3(1.9, -2.5, SZ1), v3(.7, -2.5, SZ1)); rail(acc, v3(1.9, -2.5, SZ0), v3(1.9, -2.5, SZ1)); flight(1.9, -2.5, 5.2, -5.0);
anchor('stair', acc, v3(1.3, -1.9, SZM));
/* valve access platforms under the deck, with ladders */
function vplat(x0, x1, y, ladX) { const z0 = -.85, z1 = .85; box(acc, [(x0 + x1) / 2, y - .03, 0], [x1 - x0, .06, z1 - z0], MAT.grate, 'plat');
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) box(acc, [x, (y - 5) / 2, z], [.1, y + 5, .1], MAT.steel, 'plat');
  rail(acc, v3(x0, y, z0), v3(x1, y, z0)); rail(acc, v3(x0, y, z1), v3(x1, y, z1)); rail(acc, v3(ladX === x0 ? x1 : x0, y, z0), v3(ladX === x0 ? x1 : x0, y, z1));
  for (const z of [-.25, .25]) cyl(acc, v3(ladX, -5, z), v3(ladX, y + 1.1, z), .025, MAT.rail, 'plat', 6);
  const rg = new THREE.CylinderGeometry(.015, .015, .5, 6); rg.rotateX(Math.PI / 2); const n = Math.floor((y + 5) / .3), im = new THREE.InstancedMesh(rg, MAT.rail, n); for (let i = 0; i < n; i++) im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(ladX, -5 + (i + 1) * .3, 0)); acc.add(tagM(im, 'plat')); }
vplat(-4.0, -2.75, -3.0, -4.0); vplat(2.75, 3.95, -3.0, 3.95);
anchor('vp', acc, v3(-3.4, -2.75, .9));

/* ------------------------------------------------------------------ seal gas panel and lube oil console */
const sys = new THREE.Group(); root.add(sys);
box(sys, [.3, .65, -1.95], [1.1, 1.3, .3], MAT.seal, 'seal'); box(sys, [.3, .65, -1.79], [.9, 1.0, .02], MAT.tube, 'seal'); anchor('seal', sys, v3(.3, 1.55, -1.95));
for (const s of [-1, 1]) pipe(sys, [v3(.3 + s * .3, .3, -1.8), v3(.3 + s * .3, .14, -1.8), v3(s * SX, .14, -1.8), v3(s * SX, C + .62, -1.8), v3(s * SX, C + .62, 0), v3(s * SX, C + .42, 0)], .018, MAT.tube, 'seal');
const LO = v3(-1.2, -4.75, 3.7);
box(sys, [LO.x, LO.y, LO.z], [3.0, .2, 1.8], MAT.base, 'lube'); box(sys, [LO.x - .7, LO.y + .55, LO.z], [1.4, .9, 1.4], MAT.lube, 'lube');
for (const dz of [-.45, .45]) { cyl(sys, v3(LO.x + .4, LO.y + .25, LO.z + dz), v3(LO.x + .9, LO.y + .25, LO.z + dz), .14, MAT.motor, 'lube', 16); cyl(sys, v3(LO.x + .9, LO.y + .25, LO.z + dz), v3(LO.x + 1.15, LO.y + .25, LO.z + dz), .11, MAT.lube, 'lube', 16); }
for (const dx of [.55, .95]) { cyl(sys, v3(LO.x + dx, LO.y + .4, LO.z - .05), v3(LO.x + dx, LO.y + 1.1, LO.z - .05), .12, MAT.lube, 'lube', 16); }
anchor('lube', sys, v3(LO.x, LO.y + 1.6, LO.z));
for (const s of [-1, 1]) { const xb = s * BX; pipe(sys, [v3(LO.x + .75, LO.y + 1.1, LO.z), v3(LO.x + .75, -1.0, LO.z), v3(LO.x + .75, -1.0, 1.0), v3(xb, -1.0, 1.0), v3(xb, -1.0, -.6), v3(xb, C + .6, -.6), v3(xb, C + .6, 0), v3(xb, C + .44, 0)], .02, MAT.oil, 'lube');
  pipe(sys, [v3(xb + s * .12, C - .5, 0), v3(xb + s * .12, -.95, 0), v3(xb + s * .12, -.95 - .05, 1.3), v3(LO.x - .3, -1.3, 1.3), v3(LO.x - .3, -1.3, LO.z - .4), v3(LO.x - .3, LO.y + 1.0, LO.z - .4)], .035, MAT.oil, 'lube'); }
/* ------------------------------------------------------------------ crane and maintenance zones */
const zones = new THREE.Group(); root.add(zones);
zoneBox(zones, v3(1.75, 0, -.9), v3(5.4, 1.9, .9)); zoneBox(zones, v3(-7.5, 0, -.8), v3(-5.15, 1.5, .8)); zoneBox(zones, v3(-1.2, 0, 1.15), v3(1.8, .05, 2.35));
anchor('zb', zones, v3(3.6, 2.1, 0)); anchor('zm', zones, v3(-6.3, 1.7, 0)); anchor('zl', zones, v3(.3, .3, 1.75));
for (const x of [-7.4, 5.2]) for (const z of [-2.2, 2.2]) box(zones, [x, 2.6, z], [.22, 5.2, .22], MAT.steel, 'crane');
for (const z of [-2.2, 2.2]) box(zones, [-1.1, 5.25, z], [12.8, .3, .25], MAT.steel, 'crane');
box(zones, [1.2, 5.45, 0], [.35, .3, 4.6], MAT.steel, 'crane'); box(zones, [1.2, 5.15, 0], [.5, .3, .5], MAT.act, 'crane'); cyl(zones, v3(1.2, 5.0, 0), v3(1.2, 3.3, 0), .015, MAT.stud, 'crane', 6); box(zones, [1.2, 3.2, 0], [.2, .22, .14], MAT.wheel, 'crane');
anchor('crane', zones, v3(1.2, 5.9, 0));
zones.visible = false;
root.traverse(o => { if (o.isMesh && o.userData.part) o.userData.h0 = o.material; });

/* ------------------------------------------------------------------ gas particles along the flow paths */
function poly(pts) { const seg = [], L = [0]; for (let i = 0; i < pts.length - 1; i++) { seg.push([pts[i], pts[i + 1]]); L.push(L[i] + pts[i].distanceTo(pts[i + 1])); } return {pts, L, len: L[L.length - 1],
  at(u, out) { const d = ((u % 1) + 1) % 1 * this.len; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const a = pts[i - 1], b = pts[i], t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return out.copy(a).lerp(b, t); }}; }
const inner = [v3(-1.0, C - .95, -.05), v3(-1.0, C - .62, -.05), v3(-.96, C - .42, -.05), v3(-.88, C - .25, -.05)];
const midX = (x0, r) => (hubX(x0, r) + shrX(x0, r)) / 2;
XS.forEach((x0, i) => { inner.push(v3(x0 - .16, C - .18, -.05), v3(x0 - .1, C - .21, -.05), v3(midX(x0, .3), C - .3, -.05), v3(midX(x0, .4), C - .4, -.05), v3(midX(x0, .5), C - .5, -.05), v3(x0 - .006, C - .53, -.05), v3(x0, C - .6, -.05));
  if (i < XS.length - 1) inner.push(v3(x0 + .03, C - .665, -.05), v3(x0 + .12, C - .665, -.05), v3(x0 + .122, C - .5, -.05), v3(x0 + .122, C - .3, -.05), v3(x0 + .14, C - .2, -.05)); });
inner.push(v3(.7, C - .62, -.05), v3(.8, C - .55, -.05), v3(XD, C - .7, -.05), v3(XD, C - .95, -.05));
const MAIN = poly([v3(-9.4, -3.6, KO.z), v3(KO.x, -3.6, KO.z), v3(KO.x, -1.85, KO.z), v3(KO.x, YS, KO.z), v3(KO.x, YS, 0), v3(-1.0, YS, 0), ...inner, v3(XD, YS, 0), v3(4.1, YS, 0), v3(4.1, YC, 0), v3(7.6, YC, 0), v3(9.6, YC, 0)]);
const REC = poly([v3(7.6, YC, 0), v3(7.6, YR, 0), v3(7.6, YR, -4.8), v3(-8.2, YR, -4.8), v3(-8.2, YR, KO.z), v3(-8.2, -3.6, KO.z), v3(KO.x, -3.6, KO.z)]);
const uIn0 = MAIN.L[6] / MAIN.len, uIn1 = MAIN.L[6 + inner.length - 1] / MAIN.len, uCool = MAIN.L[MAIN.pts.length - 2] / MAIN.len;
const NM = 150, NR = 50, pg = new THREE.SphereGeometry(.06, 8, 6), pmat = new THREE.MeshBasicMaterial({color: 0xffffff, depthTest: false, transparent: true, opacity: .9});  /* drawn through the pipe walls, like an x-ray of the flow */
const PM = new THREE.InstancedMesh(pg, pmat, NM), PR = new THREE.InstancedMesh(pg, pmat, NR); scene.add(PM, PR); PM.frustumCulled = PR.frustumCulled = false; PM.renderOrder = PR.renderOrder = 5; PM.visible = PR.visible = false;
const cA = new THREE.Color(0x2563eb), cB = new THREE.Color(0xf97316), cc = new THREE.Color(), tv = new THREE.Vector3(), mx = new THREE.Matrix4();
const uM = Array.from({length: NM}, (_, i) => i / NM), uR = Array.from({length: NR}, (_, i) => i / NR);
function colorAt(u) { if (u < uIn0) return cc.copy(cA); if (u < uIn1) return cc.copy(cA).lerp(cB, (u - uIn0) / (uIn1 - uIn0)); if (u < uCool - .02) return cc.copy(cB); return cc.copy(cB).lerp(cA, Math.min(1, (u - uCool + .02) / .04)); }
function drawParticles() { const ps = st.view === 'in' ? .55 : 1; for (let i = 0; i < NM; i++) { MAIN.at(uM[i], tv); mx.makeScale(ps, ps, ps).setPosition(tv); PM.setMatrixAt(i, mx); PM.setColorAt(i, colorAt(uM[i])); } PM.instanceMatrix.needsUpdate = true; PM.instanceColor.needsUpdate = true;
  for (let i = 0; i < NR; i++) { REC.at(uR[i], tv); mx.makeTranslation(tv.x, tv.y, tv.z); PR.setMatrixAt(i, mx); PR.setColorAt(i, cA); } PR.instanceMatrix.needsUpdate = true; PR.instanceColor.needsUpdate = true; }
drawParticles();

/* ------------------------------------------------------------------ state appliers */
function setEx(e) { st.ex = e; for (const g of EXP) g.position.copy(g.userData.dv).multiplyScalar(e); wake(); }
function applyCut() { root.traverse(o => { if (o.userData.front) o.visible = !st.cut; }); MAT.shroud.transparent = st.cut; MAT.shroud.opacity = st.cut ? .3 : 1; MAT.shroud.depthWrite = !st.cut; MAT.shroud.needsUpdate = true; wake(); }
function applySys() { sys.visible = st.sys; zones.visible = st.zones; wake(); }
function highlight(key) { root.traverse(o => { if (!o.isMesh || !o.userData.part) return; o.material = key && o.userData.part === key ? HI : o.userData.h0; }); wake(); }
let asvOpen = 0, flow = 1, qPt = 1;
function setAsv(a) { asvOpen = a; asvInd.material.color.set(a > .05 ? 0x22c55e : 0x64748b); asvDome.scale.y = .45 + a * .08; }

/* ------------------------------------------------------------------ labels */
const tagsEl = P.querySelector('#cmTags'), tmp = new THREE.Vector3();
const LAB = {iso: [['cmp', 'Compressor'], ['motor', 'Motor'], ['ko', 'Knock-out drum'], ['cool', 'Aftercooler'], ['asv', 'Anti-surge valve'], ['lube', 'Lube oil console', 's']],
  in: [['ivol', 'Inlet guide vanes'], ['imp1', 'Stage 1 impeller'], ['dif', 'Diffuser and return vanes'], ['lab', 'Labyrinths'], ['imp5', 'Stage 5'], ['dvol', 'Discharge volute'], ['bal', 'Balance piston'], ['dgs', 'Dry gas seal'], ['jbrg', 'Journal bearing'], ['tbrg', 'Thrust bearing'], ['cpl', 'Diaphragm coupling']],
  ex: [['head', 'End cover'], ['cmp', 'Barrel casing'], ['bal', 'Inner bundle']],
  pp: [['ko', 'Knock-out drum'], ['feed', 'From process'], ['str', 'Temporary strainer'], ['fe', 'Flow element'], ['sv', 'Suction valve (MOV)'], ['cv', 'Check valve'], ['psv', 'Relief valve'], ['dv', 'Discharge valve (MOV)'], ['cool', 'Aftercooler'], ['out', 'To process'], ['asv', 'Anti-surge valve'], ['rec', 'Recycle line']],
  sp: [['sup1', 'Spring hanger', 'p'], ['sup2', 'Spring support', 'p'], ['sup3', 'Guide + line stop', 'p'], ['balline', 'Balance line', 'p'], ['drain', 'Casing drains', 'p'], ['vp', 'Valve platform', 'p'], ['feet', 'Centreline support'], ['noz', 'Down-facing nozzle']],
  lay: [['zb', 'Bundle withdrawal space', 'z'], ['zm', 'Motor rotor removal', 'z'], ['zl', 'Laydown', 'z'], ['crane', 'Overhead crane'], ['seal', 'Seal gas panel', 's'], ['lube', 'Lube oil console', 's'], ['stair', 'Stair with landing'], ['vp', 'Valve platform']]};
function labels() { const w = view.clientWidth, h = view.clientHeight, out = [];
  const put = (p, html, cls = '') => { tmp.copy(p).project(camera); if (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05) return; out.push(`<div class="cm-tag ${cls}" style="left:${(tmp.x + 1) / 2 * w}px;top:${(1 - tmp.y) / 2 * h}px">${html}</div>`); };
  if (st.lab) for (const [k, t, c] of LAB[st.view] || []) { if ((c === 's' && !st.sys) || (c === 'z' && !st.zones)) continue; const a = ANCH[k]; if (!a) continue; a.obj.updateWorldMatrix(true, false); put(a.off.clone().applyMatrix4(a.obj.matrixWorld), esc(t), c === 'z' ? 'z' : c === 'p' ? 'p' : ''); }
  if (st.surge) { const ph = phase(); if (ph[1] === 's') put(v3(1.6, C + .3, 1.0), 'SURGE<small>flow reversing</small>', 'c'); else if (ph[0] >= 9) put(asvP.clone().add(v3(0, 1.7, 0)), `Anti-surge valve ${Math.round(asvOpen * 100)}% open`, 'k'); }
  tagsEl.innerHTML = out.join(''); }

/* ------------------------------------------------------------------ views */
const VIEWS = {iso: [[11, 6.5, 15], [-1, -1.4, .3]], in: [[-1.35, 1.75, 3.6], [.05, .95, 0]], ex: [[4.2, 4.6, 9.2], [1.9, 1.3, .6]], pp: [[5.5, 2.0, 15.5], [-1.2, -2.2, .4]], sp: [[3.6, -.6, 7.2], [-.4, -1.5, 0]], lay: [[-1, 15, 12], [-.8, 0, 0]]};
let tween = null;
function go(k, now) { st.view = k; P.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === k));
  st.cut = k === 'in' ? true : k === 'ex' || k === 'lay' || k === 'pp' || k === 'sp' ? false : st.cut; acc.visible = k !== 'in'; st.exT = k === 'ex' ? 1 : 0; st.zones = k === 'lay';
  syncBtns(); applyCut(); applySys();
  const [p, t] = VIEWS[k]; if (now) { camera.position.set(...p); controls.target.set(...t); controls.update(); return wake(); }
  tween = {t0: performance.now(), p0: camera.position.clone(), q0: controls.target.clone(), p1: v3(...p), q1: v3(...t)}; wake(); }
function syncBtns() { const s = (a, v) => { const b = P.querySelector(`[data-a="${a}"]`); if (b) b.setAttribute('aria-pressed', v); }; s('cut', st.cut); s('sys', st.sys); s('zones', st.zones); s('lab', st.lab); s('tour', tourI >= 0); s('surge', st.surge);
  const rb = P.querySelector('[data-a=run]'); rb.setAttribute('aria-pressed', st.run); rb.textContent = st.run ? '❚❚ Stop' : '▶ Run'; }
function setRun(on) { st.run = on; PM.visible = on; PR.visible = on && asvOpen > .02; if (!on) { st.surge = false; setAsv(0); flow = 1; shake.position.set(0, C, 0); } syncBtns(); wake(); }
function setSurge(on) { st.surge = on; st.ts = 0; setAsv(0); flow = 1; if (on) setRun(true); else { shake.position.set(0, C, 0); PR.visible = false; } syncBtns(); info(); wake(); }
function tourGo(i) { tourI = i; if (i < 0) { if (st.surge) setSurge(false); syncBtns(); info(); return; } const s = TOUR[i].s;
  if (st.surge && !s.surge) setSurge(false); st.sys = s.sys ?? true; st.zones = !!s.zones; setRun(!!(s.run || s.surge)); selPart = s.sel || null; highlight(selPart); go(s.view); if (s.surge) setSurge(true); syncBtns(); info(); }

/* ------------------------------------------------------------------ picking and controls */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
  const vis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const hit = ray.intersectObject(root, true).find(h => h.object.userData.part && vis(h.object) && !(h.object.userData.part === 'deck' && h.object.material.transparent));
  selPart = hit ? hit.object.userData.part : null; highlight(selPart); if (!st.surge) info(); });
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !started) return;
  if (b.hasAttribute('data-unlock')) return unlock();
  if (b.dataset.view) go(b.dataset.view);
  else if (b.dataset.a === 'run') { setRun(!st.run); if (!st.run) info(); }
  else if (b.dataset.a === 'surge') { setSurge(!st.surge); if (st.surge && st.view !== 'pp' && st.view !== 'in') go('pp'); }
  else if (b.dataset.a === 'replay') { st.ts = 0; setAsv(0); flow = 1; info(); wake(); }
  else if (b.dataset.a === 'cut') { st.cut = !st.cut; syncBtns(); applyCut(); }
  else if (b.dataset.a === 'sys') { st.sys = !st.sys; syncBtns(); applySys(); }
  else if (b.dataset.a === 'zones') { st.zones = !st.zones; syncBtns(); applySys(); }
  else if (b.dataset.a === 'lab') { st.lab = !st.lab; syncBtns(); wake(); }
  else if (b.dataset.a === 'tour') tourGo(tourI >= 0 ? -1 : 0);
  else if (b.dataset.tr) { const d = +b.dataset.tr; if (!d || tourI + d >= TOUR.length) tourGo(-1); else tourGo(tourI + d); }
  else if (b.dataset.part) { selPart = selPart === b.dataset.part ? null : b.dataset.part; highlight(selPart); if (st.surge) setSurge(false); info(); }
  else if (b.hasAttribute('data-fs')) { if (document.fullscreenElement) document.exitFullscreen(); else if (view.requestFullscreen) view.requestFullscreen().catch(() => {}); } });

/* ------------------------------------------------------------------ loop: draws only when something changes or runs */
function size() { const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); wake(); }
new ResizeObserver(size).observe(view);
let raf = 0, visible = true, last = 0;
const mapXY = q => [26 + q * 150, 128 - H(q) * 95];
function surgeStep(dt) { st.ts = Math.min(st.ts + dt, 16); const t = st.ts; let q;
  if (t < 3) { flow = 1; q = 1; setAsv(0); }
  else if (t < 6) { const k = (t - 3) / 3; flow = 1 - .7 * k; q = 1 - .55 * k; setAsv(0); }
  else if (t < 9) { flow = Math.sin((t - 6) * 9) * .9; q = .4 + Math.sin((t - 6) * 9) * .06; setAsv(0); }
  else if (t < 11) { const k = (t - 9) / 2; flow = .3 + .5 * k; q = .45 + .3 * k; setAsv(Math.min(1, k * 1.6)); }
  else { flow = .8; q = .75; setAsv(.75); }
  qPt = q; shake.position.set(0, C + (t > 6 && t < 9 ? Math.sin(t * 70) * .012 : 0), t > 6 && t < 9 ? Math.cos(t * 53) * .01 : 0);
  if (mapEl) { const [x, y] = mapXY(q); mapEl.setAttribute('cx', x.toFixed(1)); mapEl.setAttribute('cy', y.toFixed(1)); mapEl.setAttribute('fill', t > 6 && t < 9 ? '#dc2626' : '#0B1F4D'); }
  if (phase()[0] !== st.phShown) info(); }
function frame(now) { raf = 0; let again = false; const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
  if (tween) { const k = Math.min(1, (now - tween.t0) / 900), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); if (k >= 1) tween = null; else again = true; }
  if (controls.update()) again = true;
  if (Math.abs(st.ex - st.exT) > .001) { const d = st.exT - st.ex; setEx(Math.abs(d) < dt * .9 ? st.exT : st.ex + Math.sign(d) * dt * .9); again = true; }
  if (st.run) { if (st.surge) surgeStep(dt); rotor.rotation.x += dt * 14 * (st.surge && st.ts > 6 && st.ts < 9 ? .8 : 1);
    const sp = .05 * flow; for (let i = 0; i < NM; i++) uM[i] = (uM[i] + dt * sp + 1) % 1; PR.visible = asvOpen > .02; for (let i = 0; i < NR; i++) uR[i] = (uR[i] + dt * .12 * asvOpen) % 1; drawParticles(); again = true; }
  renderer.render(scene, camera); labels(); if (again && visible && !document.hidden) wake(); else last = 0; }
function wake() { if (!raf) raf = requestAnimationFrame(frame); }
controls.addEventListener('change', wake);
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(view);
document.addEventListener('visibilitychange', wake);
setAsv(0); applySys(); go('iso', true); size(); wake();
window.__cmp = {go, setRun, setSurge, tourGo, st};
}
