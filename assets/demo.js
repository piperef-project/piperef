/* Pipe Ref sample project: fictional Unit 100, crude charge and preheat. Stage 1: overview, P&ID, line list, equipment, piping classes. */
const P = document.getElementById('p-demo');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- project data (all fictional) ---------- */
const EQ = [
  { tag: 'TK-001', name: 'Crude storage tank', type: 'Atmospheric tank (offsites, outside this area)', op: '0 barg · 40 °C', des: '—', moc: '—', note: 'Shown only as the battery-limit source and min-flow return.' },
  { tag: 'P-101A/B', name: 'Crude charge pumps', type: 'Centrifugal, API 610 OH2, one running and one spare', op: '120 m³/h · 0.6 → 18.0 barg · 40 °C', des: '24 barg · 65 °C (casing)', moc: 'Carbon steel casing', note: 'Differential head about 205 m at SG 0.87; absorbed power about 83 kW, 110 kW motor. Nozzles: 6" suction, 4" discharge.' },
  { tag: 'E-101', name: 'Crude / product preheat exchanger', type: 'Shell and tube, TEMA AES, 2 tube passes', op: 'Tubes (crude) 40 → 120 °C · Shell (product) 260 → 150 °C', des: 'Tubes 24 barg · 150 °C / Shell 12 barg · 290 °C', moc: 'Carbon steel', note: 'Duty about 4.9 MW. Crude on the tube side because it is the higher-pressure, dirtier fluid; tubes are easier to clean.' },
  { tag: 'D-101', name: 'Heater feed surge drum', type: 'Horizontal drum, 2.4 m ID × 7.2 m T/T', op: '12 barg · 120 °C', des: '24 barg · 150 °C', moc: 'Carbon steel, 3 mm CA', note: 'Gives the fired heater a steady feed. Level held by LIC-101 / LV-101; protected by PSV-101 set at 24 barg.' },
];
const CLS = [
  { c: 'A1', r: 'ASME B16.5 Class 150, RF', m: 'Carbon steel: pipe A106 Gr B, fittings A234 WPB, flanges A105', ca: '3 mm', lim: 'About 18.8 barg at 65 °C, 15.8 barg at 150 °C', use: 'Tank suction, flare and other low-pressure lines' },
  { c: 'B1', r: 'ASME B16.5 Class 300, RF', m: 'Carbon steel: pipe A106 Gr B, fittings A234 WPB, flanges A105', ca: '3 mm', lim: 'About 49 barg at 65 °C, 40 barg at 290 °C', use: 'Pump discharge and everything downstream; hot product' },
];
// d: SVG path on the P&ID. lbl: [x, y, rotate?]
const LINES = [
  { id: 1, no: '10"-P-100-001-A1-N', sz: 10, fl: 'Crude', from: 'TK-001 (battery limit)', to: 'P-101A/B suction header', cls: 'A1', ins: 'None', op: '0.6 barg · 40 °C', des: '3.5 barg · 65 °C', test: '5.3 barg', d: 'M40 730 H470', lbl: [120, 722],
    why: 'Sized large for low velocity (about 0.7 m/s with one pump running) to keep friction loss small and NPSH margin high. It only sees tank head, so the 150# class A1 is enough. No high points where vapour could collect: it falls steadily toward the pumps.' },
  { id: 2, no: '8"-P-100-002-A1-N', sz: 8, fl: 'Crude', from: 'Suction header', to: 'P-101A suction (6" nozzle)', cls: 'A1', ins: 'None', op: '0.6 barg · 40 °C', des: '3.5 barg · 65 °C', test: '5.3 barg', d: 'M270 730 V650 H304', lbl: [246, 690, -90],
    why: 'Each pump has its own suction with a gate valve (isolation for maintenance) and a temporary T-strainer for start-up debris. The line is one size larger than the 6" nozzle; the eccentric reducer at the nozzle is flat side up so no vapour pocket forms (shown on the iso in stage 2).' },
  { id: 3, no: '8"-P-100-003-A1-N', sz: 8, fl: 'Crude', from: 'Suction header', to: 'P-101B suction (6" nozzle)', cls: 'A1', ins: 'None', op: '0.6 barg · 40 °C', des: '3.5 barg · 65 °C', test: '5.3 barg', d: 'M470 730 V650 H504', lbl: [446, 690, -90],
    why: 'Mirror of line 002 for the spare pump. Keep both suctions the same shape so both pumps see the same inlet flow.' },
  { id: 4, no: '6"-P-100-004-B1-N', sz: 6, fl: 'Crude', from: 'P-101A discharge (4" nozzle)', to: 'Discharge header', cls: 'B1', ins: 'None', op: '18.0 barg · 40 °C', des: '24 barg · 65 °C', test: '36 barg', d: 'M330 624 V470', lbl: [314, 612, -90],
    why: 'Check valve then gate valve: the check valve stops the spare pump spinning backwards, the gate isolates it. Design pressure is the pump shut-off pressure plus maximum suction pressure, rounded up to 24 barg. That is above the 150# rating at 65 °C (about 18.8 barg), so the class changes to 300# B1 at the discharge nozzle.' },
  { id: 5, no: '6"-P-100-005-B1-N', sz: 6, fl: 'Crude', from: 'P-101B discharge (4" nozzle)', to: 'Discharge header', cls: 'B1', ins: 'None', op: '18.0 barg · 40 °C', des: '24 barg · 65 °C', test: '36 barg', d: 'M530 624 V470', lbl: [514, 612, -90],
    why: 'Mirror of line 004 for the spare pump.' },
  { id: 6, no: '8"-P-100-006-B1-N', sz: 8, fl: 'Crude', from: 'Discharge header', to: 'E-101 tube inlet', cls: 'B1', ins: 'None', op: '17.5 barg · 40 °C', des: '24 barg · 65 °C', test: '36 barg', d: 'M330 470 H775 V452', lbl: [660, 462],
    why: 'FE-101 measures the total pump flow for the minimum-flow control, so it sits after both pumps join and before the min-flow branch. The header runs low, under E-101, and rises into the bottom tube-inlet nozzle.' },
  { id: 7, no: '8"-P-100-007-B1-H', sz: 8, fl: 'Crude', from: 'E-101 tube outlet', to: 'D-101 inlet', cls: 'B1', ins: 'Hot (heat conservation)', op: '15.5 barg · 120 °C', des: '24 barg · 150 °C', test: '36 barg', d: 'M775 398 V70 H1090 V250', lbl: [850, 62],
    why: 'Now at 120 °C, so it is insulated to keep the heat. It rises over E-101 and drops into the top of D-101. The route\'s own bends give it flexibility for thermal growth between the exchanger and the drum; the stress check is in stage 2.' },
  { id: 8, no: '10"-P-100-008-B1-H', sz: 10, fl: 'Hot product', from: 'Unit 300 (battery limit)', to: 'E-101 shell inlet', cls: 'B1', ins: 'Hot (heat conservation)', op: '8.0 barg · 260 °C', des: '12 barg · 290 °C', test: '19.8 barg', d: 'M910 130 V400', lbl: [922, 270, -90],
    why: 'The hottest line in the area, so it is the most stress-critical. 12 barg at 290 °C is above the 150# rating (about 10.6 barg at that temperature), so B1. Test pressure is 1.5 × design × the stress ratio of A106 Gr B at 290 °C (about 1.1).' },
  { id: 9, no: '10"-P-100-009-B1-H', sz: 10, fl: 'Hot product', from: 'E-101 shell outlet', to: 'Product storage (battery limit)', cls: 'B1', ins: 'Hot (heat conservation)', op: '7.0 barg · 150 °C', des: '12 barg · 290 °C', test: '19.8 barg', d: 'M840 450 V560 H1370', lbl: [1100, 552],
    why: 'Takes the same design conditions as the shell, because if the crude stops the product leaves at full inlet temperature.' },
  { id: 10, no: '8"-P-100-010-B1-H', sz: 8, fl: 'Crude', from: 'D-101 outlet', to: 'Fired heater H-201, Unit 200 (battery limit)', cls: 'B1', ins: 'Hot (heat conservation)', op: '12.0 barg · 120 °C', des: '24 barg · 150 °C', test: '36 barg', d: 'M1230 330 V420 H1370', lbl: [1238, 442],
    why: 'LV-101 holds the drum level. In the full design the control valve has block valves and a bypass; this simplified P&ID shows the control valve only.' },
  { id: 11, no: '3"-P-100-011-B1-N', sz: 3, fl: 'Crude', from: 'Discharge header (after FE-101)', to: 'TK-001 (battery limit)', cls: 'B1', ins: 'None', op: '17.5 barg · 40 °C', des: '24 barg · 65 °C', test: '36 barg', d: 'M610 470 V360 H40', lbl: [470, 352],
    why: 'Protects the running pump. When forward flow drops below the pump\'s minimum continuous flow, FIC-101 opens FV-101 and sends crude back to the tank. It returns to the tank, not into the suction line, so the recycled energy does not heat up the pump inlet.' },
  { id: 12, no: '3"-P-100-012-B1-H', sz: 3, fl: 'Crude', from: 'D-101 top', to: 'PSV-101 inlet', cls: 'B1', ins: 'Hot (personnel protection)', op: '12.0 barg · 120 °C', des: '24 barg · 150 °C', test: '36 barg', d: 'M1220 250 V205', lbl: [1150, 228],
    why: 'Kept as short as possible: the inlet pressure loss of a relief valve is usually limited to 3% of set pressure (API 520 Part II) to stop the valve chattering.' },
  { id: 13, no: '4"-FL-100-013-A1-N', sz: 4, fl: 'Flare', from: 'PSV-101 outlet', to: 'Flare header (battery limit)', cls: 'A1', ins: 'None', op: '0.2 barg · 40 °C', des: '3.5 barg · 150 °C', test: '5.3 barg', d: 'M1236 190 H1370', lbl: [1250, 212],
    why: 'Self-draining: no pockets, sloped toward the flare header and entering it from the top, so liquid cannot collect behind the valve. Low pressure, so 150# A1.' },
];

/* ---------- P&ID drawing ---------- */
const g = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
const gate = (x, y, v) => g(x, y, `<path class="sy" d="${v ? 'M-7 -9 L7 -9 L-7 9 L7 9 Z' : 'M-9 -7 L-9 7 L9 -7 L9 7 Z'}"/>`);
const check = (x, y) => g(x, y, `<path class="sy" d="M-7 -9 L7 -9 L-7 9 L7 9 Z"/><path class="sy" d="M-9 0 L9 0" /><circle class="dot" cx="0" cy="9" r="2.5"/>`);
const strainer = (x, y) => g(x, y, `<path class="sy" d="M-8 -8 L8 -8 L8 8 L-8 8 Z M-8 8 L8 -8"/>`);
const bubble = (x, y, a, b) => g(x, y, `<circle class="bub" r="17"/><text class="bt" y="-2">${a}</text><text class="bt" y="9">${b}</text>`);
const ctrlv = (x, y, v) => g(x, y, `${v ? '<path class="sy" d="M-7 -9 L7 -9 L-7 9 L7 9 Z"/>' : '<path class="sy" d="M-9 -7 L-9 7 L9 -7 L9 7 Z"/>'}<path class="sy" d="M0 0 V-18 M-9 -18 A9 9 0 0 1 9 -18 Z"/>`);
const bl = (x, y, dir, t1, t2) => { const w = 118, xx = dir === 'in' ? x - w : x; return `<g class="blk"><path class="bl" d="M${xx} ${y - 13} H${xx + w - 12} L${xx + w} ${y} L${xx + w - 12} ${y + 13} H${xx} Z"/><text class="blt" x="${xx + 6}" y="${y - 2}">${t1}</text><text class="blt s" x="${xx + 6}" y="${y + 9}">${t2}</text></g>`; };
const arrow = (x, y, r) => `<path class="arw" transform="translate(${x} ${y}) rotate(${r})" d="M-6 -4 L2 0 L-6 4 Z"/>`;
function pidSVG() {
  const lines = LINES.map(L => `<g class="ln" data-l="${L.id}" tabindex="0" role="button" aria-label="Line ${esc(L.no)}"><path class="hit" d="${L.d}"/><path class="lp${L.fl === 'Flare' ? ' fl' : ''}${L.ins.startsWith('Hot') ? ' hot' : ''}" d="${L.d}"/>
   <text class="ll" x="${L.lbl[0]}" y="${L.lbl[1]}"${L.lbl[2] ? ` transform="rotate(${L.lbl[2]} ${L.lbl[0]} ${L.lbl[1]})"` : ''}>${esc(L.no)}</text></g>`).join('');
  return `<svg viewBox="0 0 1500 800" class="pid" role="img" aria-label="Unit 100 P&ID: crude charge pumps, preheat exchanger and heater feed drum. Select a line for its details.">
  <defs><pattern id="pg" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" class="grd"/></pattern></defs>
  <rect width="1500" height="800" fill="url(#pg)" class="paper"/>
  ${lines}
  ${arrow(200, 730, 0)}${arrow(270, 685, -90)}${arrow(470, 685, -90)}${arrow(330, 500, -90)}${arrow(530, 500, -90)}${arrow(700, 470, 0)}${arrow(1000, 70, 0)}${arrow(910, 340, 90)}${arrow(1200, 560, 0)}${arrow(1340, 420, 0)}${arrow(160, 360, 180)}${arrow(1330, 190, 0)}
  <!-- equipment -->
  <g class="eq">
   ${g(330, 650, '<circle r="26"/><path d="M0 -26 H26"/><path d="M-30 30 H30 M-22 30 L-14 18 M22 30 L14 18"/>')}<text class="tag" x="330" y="700">P-101A</text>
   ${g(530, 650, '<circle r="26"/><path d="M0 -26 H26"/><path d="M-30 30 H30 M-22 30 L-14 18 M22 30 L14 18"/>')}<text class="tag" x="530" y="700">P-101B</text>
   <path d="M790 400 H930 A25 25 0 0 1 930 450 H790 Z"/><path d="M760 400 H790 V450 H760 Z"/><path d="M760 425 H790"/><path d="M795 412 H925 M795 425 H925 M795 438 H925" class="thin"/>
   <text class="tag" x="890" y="484">E-101</text>
   <path d="M1090 250 H1230 A40 40 0 0 1 1230 330 H1090 A40 40 0 0 1 1090 250 Z"/>
   <text class="tag" x="1160" y="296">D-101</text>
  </g>
  <!-- valves and instruments -->
  ${gate(270, 705, 1)}${strainer(287, 650)}${gate(470, 705, 1)}${strainer(487, 650)}
  ${check(330, 575)}${gate(330, 525, 1)}${check(530, 575)}${gate(530, 525, 1)}
  ${g(565, 470, '<path class="sy" d="M0 -10 V10 M-4 -10 V10"/>')}${bubble(565, 425, 'FT', '101')}<path class="sig" d="M565 442 V452"/>
  ${ctrlv(300, 360, 0)}${bubble(300, 310, 'FIC', '101')}<path class="sig" d="M300 327 V342 M548 425 H460 V310 H317"/>
  ${ctrlv(1300, 420, 0)}${bubble(1030, 290, 'LT', '101')}<path class="sig" d="M1047 290 H1050"/>${bubble(1030, 370, 'LIC', '101')}<path class="sig" d="M1030 307 V353 M1047 370 H1300 V402"/>
  ${g(1220, 190, '<path class="sy" d="M-10 15 L0 -3 L10 15 Z M0 -3 L16 -11 L16 7 Z"/><path class="sy" d="M0 -3 V-18 M-6 -18 H6"/>')}<text class="itag" x="1135" y="180">PSV-101</text><text class="itag s" x="1135" y="192">set 24 barg</text>
  ${bubble(380, 600, 'PI', '101A')}<path class="sig" d="M363 600 H330"/>${bubble(580, 600, 'PI', '101B')}<path class="sig" d="M563 600 H530"/>
  ${bubble(735, 250, 'TI', '102')}<path class="sig" d="M752 250 H775"/>${bubble(1000, 600, 'TI', '103')}<path class="sig" d="M1000 583 V560"/>
  <!-- battery limits -->
  ${bl(40, 730, 'in', 'From TK-001', 'offsites')}${bl(40, 360, 'in', 'To TK-001', 'min-flow return')}
  <g class="blk"><path class="bl" d="M852 92 H968 V118 L910 130 L852 118 Z"/><text class="blt" x="860" y="104">From Unit 300</text><text class="blt s" x="860" y="114">hot product</text></g>
  ${bl(1370, 560, 'out', 'To storage', 'product rundown')}${bl(1370, 420, 'out', 'To H-201', 'Unit 200 heater')}${bl(1370, 190, 'out', 'To flare', 'flare header')}
  <g class="tb"><rect x="1010" y="640" width="370" height="140"/><path d="M1010 672 H1380 M1010 704 H1380 M1200 704 V780"/>
   <text x="1022" y="662" class="tbh">PIPE REF DEMO PROJECT · UNIT 100</text><text x="1022" y="693">Crude charge and preheat · P&amp;ID</text>
   <text x="1022" y="726">Drawing 100-PID-001</text><text x="1022" y="746">Rev A · for training</text><text x="1022" y="766" class="s">Fictional: not for construction</text>
   <text x="1212" y="726">Lines: 13</text><text x="1212" y="746">Classes: A1, B1</text><text x="1212" y="766" class="s">Select a line</text></g>
  </svg>`;
}

/* ---------- views ---------- */
const VIEWS = [['overview', 'Overview'], ['pid', 'P&ID'], ['lines', 'Line list'], ['equipment', 'Equipment'], ['classes', 'Piping classes'], ['next', 'Coming next']];
let V = 'overview', SEL = null;
if (!document.getElementById('demo-css')) { const st = document.createElement('style'); st.id = 'demo-css'; st.textContent = `
#p-demo .dm{display:grid;gap:18px;margin-bottom:30px}#p-demo .dm *{min-width:0}
#p-demo .dm-head h1{margin:0 0 6px}#p-demo .dm-head p{margin:0;max-width:74ch;color:var(--ink-2)}
#p-demo .dm-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--rule);padding-bottom:10px;position:sticky;top:0;background:var(--paper);z-index:4;padding-top:6px}
#p-demo .dm-tabs button{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-size:14.5px;cursor:pointer}
#p-demo .dm-tabs button[aria-selected=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:600}
#p-demo .dm-card{background:var(--sheet);border:1px solid var(--rule);border-radius:14px;padding:18px}
#p-demo .dm-card h2{margin:0 0 8px;font-size:18px}#p-demo .dm-card p{margin:0 0 10px}#p-demo .dm-card p:last-child{margin-bottom:0}
#p-demo .dm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
#p-demo .dm-step{background:var(--sheet);border:1px solid var(--rule);border-radius:12px;padding:14px;display:grid;gap:4px;text-align:left;font:inherit;color:inherit;cursor:pointer}
#p-demo .dm-step b{font-size:15.5px}#p-demo .dm-step span{font-size:13.5px;color:var(--muted)}#p-demo .dm-step:hover{border-color:var(--accent)}
#p-demo .dm-step.soon{cursor:default;opacity:.7}#p-demo .dm-step.soon:hover{border-color:var(--rule)}
#p-demo .dm-pidw{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}@media(min-width:1600px){#p-demo .dm-pidw{grid-template-columns:minmax(0,1fr) 340px}#p-demo .dm-side{position:sticky}}
#p-demo .dm-pidbox{background:#fff;border:1px solid var(--rule);border-radius:12px;overflow:auto}
#p-demo .pid{display:block;width:100%;min-width:900px;height:auto;font-family:Geist,system-ui,sans-serif}
#p-demo .pid .paper{fill:#fff}#p-demo .pid .grd{stroke:#EEF2F7;stroke-width:1}
#p-demo .pid .lp{fill:none;stroke:#0F172A;stroke-width:2.2}#p-demo .pid .lp.hot{stroke:#B45309}#p-demo .pid .lp.fl{stroke:#7C3AED;stroke-dasharray:10 5}
#p-demo .pid .hit{fill:none;stroke:transparent;stroke-width:18;cursor:pointer}
#p-demo .pid .ln{cursor:pointer;outline:none}#p-demo .pid .ln:hover .lp,#p-demo .pid .ln:focus-visible .lp{stroke-width:4}
#p-demo .pid .ln.on .lp{stroke:#1849A9;stroke-width:5}#p-demo .pid .ln.on .ll{fill:#1849A9;font-weight:700}
#p-demo .pid .ln:focus-visible .hit{stroke:rgba(24,73,169,.18)}
#p-demo .pid .ll{font-size:13px;fill:#334155;paint-order:stroke;stroke:#fff;stroke-width:4px}
#p-demo .pid .eq path,#p-demo .pid .eq circle{fill:#fff;stroke:#0F172A;stroke-width:2.2}#p-demo .pid .eq .thin{stroke-width:1;fill:none}
#p-demo .pid .tag{font-size:14px;font-weight:700;text-anchor:middle;fill:#0F172A}
#p-demo .pid .sy{fill:#fff;stroke:#0F172A;stroke-width:1.6}#p-demo .pid .dot{fill:#0F172A}
#p-demo .pid .bub{fill:#fff;stroke:#0F172A;stroke-width:1.4}#p-demo .pid .bt{font-size:9.5px;text-anchor:middle;fill:#0F172A;font-weight:600}
#p-demo .pid .sig{fill:none;stroke:#64748B;stroke-width:1.2;stroke-dasharray:4 3}
#p-demo .pid .arw{fill:#0F172A}#p-demo .pid .itag{font-size:11px;fill:#0F172A;font-weight:600}#p-demo .pid .itag.s{font-weight:400;fill:#475569}
#p-demo .pid .bl{fill:#F8FAFC;stroke:#0F172A;stroke-width:1.4}#p-demo .pid .blt{font-size:11px;font-weight:700;fill:#0F172A}#p-demo .pid .blt.s{font-size:9.5px;font-weight:400;fill:#475569}
#p-demo .pid .tb rect{fill:#fff;stroke:#0F172A;stroke-width:1.4}#p-demo .pid .tb path{stroke:#0F172A;stroke-width:1}#p-demo .pid .tb text{font-size:12px;fill:#0F172A}#p-demo .pid .tb .tbh{font-weight:700;font-size:12.5px}#p-demo .pid .tb .s{fill:#64748B}
#p-demo .dm-side{position:static;top:64px;background:var(--sheet);border:1px solid var(--rule);border-radius:12px;padding:16px;display:grid;gap:10px}
#p-demo .dm-side h3{margin:0;font-size:16px;word-break:break-word}#p-demo .dm-side .muted{color:var(--muted);font-size:13.5px;margin:0}
#p-demo .dm-kv{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;font-size:13.5px;margin:0}#p-demo .dm-kv dt{color:var(--muted)}#p-demo .dm-kv dd{margin:0;font-weight:600}
#p-demo .dm-why{font-size:14px;line-height:1.5;background:var(--paper-2);border-radius:10px;padding:10px 12px;margin:0}
#p-demo .dm-btn{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
#p-demo .dm-key{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--muted)}#p-demo .dm-key i{display:inline-block;width:26px;height:0;border-top:3px solid #0F172A;vertical-align:middle;margin-right:6px}
#p-demo .dm-tw{overflow-x:auto;border:1px solid var(--rule);border-radius:12px;background:var(--sheet)}
#p-demo table.dm-t{border-collapse:collapse;width:100%;font-size:14px}#p-demo .dm-t th,#p-demo .dm-t td{padding:9px 12px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}
#p-demo .dm-t th{font-size:12.5px;color:var(--muted);font-weight:600;background:var(--paper-2);white-space:nowrap}
#p-demo .dm-t tr:last-child td{border-bottom:0}#p-demo .dm-t td.nw{white-space:nowrap}
#p-demo .dm-t tbody tr[data-l]{cursor:pointer}#p-demo .dm-t tbody tr[data-l]:hover{background:var(--paper-2)}#p-demo .dm-t tr.on{background:var(--accent-soft)}
#p-demo .dm-t .ln-no{font-weight:700;white-space:nowrap}
#p-demo .dm-small{font-size:13px;color:var(--muted);margin:0}
#p-demo .dm-tabs button:focus-visible,#p-demo .dm-step:focus-visible,#p-demo .dm-btn:focus-visible{outline:3px solid var(--accent);outline-offset:2px}

@media(max-width:600px){#p-demo .dm-tabs{position:static}}`; document.head.appendChild(st); }

const lineById = id => LINES.find(l => l.id === +id);
const sideHTML = L => L ? `<p class="muted">Line ${L.id} of ${LINES.length}</p><h3>${esc(L.no)}</h3>
 <dl class="dm-kv"><dt>From</dt><dd>${esc(L.from)}</dd><dt>To</dt><dd>${esc(L.to)}</dd><dt>Fluid</dt><dd>${esc(L.fl)}</dd><dt>Class</dt><dd>${esc(L.cls)}</dd>
 <dt>Operating</dt><dd>${esc(L.op)}</dd><dt>Design</dt><dd>${esc(L.des)}</dd><dt>Hydrotest</dt><dd>${esc(L.test)}</dd><dt>Insulation</dt><dd>${esc(L.ins)}</dd></dl>
 <p class="dm-why"><b>Why it is like this:</b> ${esc(L.why)}</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="dm-btn" data-prev>← Previous line</button><button type="button" class="dm-btn" data-next>Next line →</button><button type="button" class="dm-btn" data-go="lines">Line list</button></div>`
 : `<h3>Select a line</h3><p class="muted">Click or tap any line on the drawing, or press Tab to move between lines and Enter to open one. You will see its line number, design conditions and why it is designed that way.</p><p class="muted">Start with <button type="button" class="dm-btn" data-sel="1" style="min-height:34px;margin-top:6px">line 001, the pump suction header</button></p>`;

function view() {
  const b = P.querySelector('#dmBody');
  if (V === 'overview') b.innerHTML = `<div class="dm-card"><h2>What this project is</h2>
   <p>A small, complete and entirely fictional piece of a crude unit, designed the way an EPC piping team would do it. Real project documents are confidential, so this one is built from scratch for learning: you can follow a single line from the P&amp;ID to its line-list entry, its piping class and, in the next stages, its isometric, supports and material take-off.</p>
   <p><b>The process:</b> crude from tank TK-001 is pumped by P-101A/B (one running, one spare) through preheat exchanger E-101, where hot product from Unit 300 warms it from 40 to 120 °C, into surge drum D-101, which feeds fired heater H-201 in Unit 200. A minimum-flow line protects the pumps and PSV-101 protects the drum.</p></div>
   <div class="dm-grid">${[['pid', 'P&ID', '13 lines, selectable. Click any line to see its data and design reasons.'], ['lines', 'Line list', 'Size, class, operating, design and test conditions for every line.'], ['equipment', 'Equipment list', 'Pumps, exchanger and drum with their duties and design conditions.'], ['classes', 'Piping classes', 'Why there are two classes and where the class changes.']].map(([k, t, d]) => `<button type="button" class="dm-step" data-go="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}
   ${[['Isometrics, supports and MTO', 'Stage 2: one iso per line with welds, BOM and supports.'], ['Find the mistakes', 'Stage 3: unchecked isos with planted errors, scored.']].map(([t, d]) => `<div class="dm-step soon"><b>${t}</b><span>${d}</span></div>`).join('')}</div>
   <p class="dm-small">All names, conditions and drawings are invented for training. Not for construction. Values are typical and simplified; real projects follow the client's specifications and the code edition in force.</p>`;
  else if (V === 'pid') { b.innerHTML = `<div class="dm-key"><span><i></i>Process</span><span><i style="border-color:#B45309"></i>Hot, insulated</span><span><i style="border-top-style:dashed;border-color:#7C3AED"></i>Flare</span><span><i style="border-top:1.5px dashed #64748B"></i>Instrument signal</span></div>
   <div class="dm-pidw"><div class="dm-pidbox">${pidSVG()}</div><aside class="dm-side" id="dmSide" aria-live="polite">${sideHTML(lineById(SEL))}</aside></div>
   <p class="dm-small">On a phone, scroll the drawing sideways. Simplified P&amp;ID: drains, vents, sample points and control valve block valves are left out for clarity.</p>`; mark(); }
  else if (V === 'lines') b.innerHTML = `<div class="dm-tw"><table class="dm-t"><thead><tr><th>Line number</th><th>From</th><th>To</th><th>Fluid</th><th>Class</th><th>Operating</th><th>Design</th><th>Test (hydro)</th><th>Insulation</th></tr></thead><tbody>
   ${LINES.map(L => `<tr data-l="${L.id}" class="${SEL === L.id ? 'on' : ''}" tabindex="0"><td class="ln-no">${esc(L.no)}</td><td>${esc(L.from)}</td><td>${esc(L.to)}</td><td>${esc(L.fl)}</td><td>${esc(L.cls)}</td><td class="nw">${esc(L.op)}</td><td class="nw">${esc(L.des)}</td><td class="nw">${esc(L.test)}</td><td>${esc(L.ins)}</td></tr>`).join('')}</tbody></table></div>
   <p class="dm-small">Line number format: size – fluid code – unit and sequence – piping class – insulation (N none, H hot). Select a row to see it on the P&amp;ID. Hydrotest is 1.5 × design pressure × the stress ratio (ASME B31.3); the ratio is 1.0 except for the 290 °C lines.</p>`;
  else if (V === 'equipment') b.innerHTML = `<div class="dm-tw"><table class="dm-t"><thead><tr><th>Tag</th><th>Description</th><th>Type</th><th>Operating</th><th>Design</th><th>Material</th><th>Notes</th></tr></thead><tbody>
   ${EQ.map(e => `<tr><td class="ln-no">${esc(e.tag)}</td><td>${esc(e.name)}</td><td>${esc(e.type)}</td><td>${esc(e.op)}</td><td>${esc(e.des)}</td><td>${esc(e.moc)}</td><td>${esc(e.note)}</td></tr>`).join('')}</tbody></table></div>`;
  else if (V === 'classes') b.innerHTML = `<div class="dm-tw"><table class="dm-t"><thead><tr><th>Class</th><th>Rating</th><th>Materials</th><th>Corrosion allowance</th><th>Pressure limit (approx.)</th><th>Used for</th></tr></thead><tbody>
   ${CLS.map(c => `<tr><td class="ln-no">${c.c}</td><td>${esc(c.r)}</td><td>${esc(c.m)}</td><td>${c.ca}</td><td>${esc(c.lim)}</td><td>${esc(c.use)}</td></tr>`).join('')}</tbody></table></div>
   <div class="dm-card"><h2>Where the class changes, and why</h2>
   <p>The suction side only sees the tank's static head, so 150# (A1) is plenty. At the pump discharge the design pressure becomes the pump's shut-off pressure plus the maximum suction pressure: 24 barg. At 65 °C a Class 150 flange is good for about 18.8 barg, so the line must step up to Class 300 (B1). The <b>spec break</b> is at the pump discharge nozzle, and everything that can see that pressure stays B1, including the min-flow line, E-101's tube side and D-101.</p>
   <p>The hot product lines are only 12 barg, but at 290 °C a Class 150 flange drops to about 10.6 barg, so they are B1 too. Temperature, not just pressure, decides the class. The flare line is low pressure and moderate temperature, so it goes back to A1.</p>
   <p class="dm-small">Ratings are rounded from ASME B16.5 Group 1.1 for illustration. The full piping class sheets with valves, gaskets and bolting come with the isometrics in stage 2.</p></div>`;
  else b.innerHTML = `<div class="dm-card"><h2>Coming next</h2><p><b>Stage 2:</b> plot plan and 3D views of the pump area, one isometric per line with weld numbers, bill of materials and supports, the MTO, and a pump nozzle load check.</p><p><b>Stage 3:</b> “Find the mistakes”: unchecked isometrics with planted errors to mark, a score and a card to share.</p><p>Want to be told when it is ready? Follow Pipe Ref on <a href="https://www.linkedin.com/company/pipe-ref" target="_blank" rel="noopener">LinkedIn</a>.</p></div>`;
}
function mark() {
  P.querySelectorAll('.pid .ln').forEach(n => n.classList.toggle('on', +n.dataset.l === SEL));
  P.querySelectorAll('.dm-t tr[data-l]').forEach(n => n.classList.toggle('on', +n.dataset.l === SEL));
  const s = P.querySelector('#dmSide'); if (s) s.innerHTML = sideHTML(lineById(SEL));
}
function go(v, push) {
  if (!VIEWS.some(x => x[0] === v)) v = 'overview';
  V = v; P.querySelectorAll('.dm-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === V));
  view(); if (push !== false) { try { history.replaceState(null, '', V === 'overview' ? location.pathname : '#' + V); } catch {} }
}
function select(id, toPid) { SEL = +id; if (toPid && V !== 'pid') go('pid'); else mark(); if (V === 'pid' && innerWidth < 1600) { const sd = P.querySelector('#dmSide'); if (sd) { const r = sd.getBoundingClientRect(); if (r.top > innerHeight - 120 || r.bottom < 0) sd.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } } }

P.innerHTML = `<div class="dm"><div class="dm-head"><h1>Sample piping project: Unit 100</h1>
 <p>A complete, fictional crude charge and preheat area with real-style deliverables. Follow one line from the P&amp;ID through the line list and piping class, and see why each design choice was made.</p></div>
 <div class="dm-tabs" role="tablist" aria-label="Project documents">${VIEWS.map(([k, t]) => `<button type="button" role="tab" data-v="${k}" aria-selected="false">${t}</button>`).join('')}</div>
 <div id="dmBody"></div></div>`;
P.addEventListener('click', e => {
  const t = e.target.closest('[data-v]'), gv = e.target.closest('[data-go]'), ln = e.target.closest('.pid .ln, tr[data-l]'), sl = e.target.closest('[data-sel]');
  if (t) return go(t.dataset.v);
  if (gv) return go(gv.dataset.go);
  if (sl) return select(sl.dataset.sel);
  if (e.target.closest('[data-next]')) return select(SEL % LINES.length + 1);
  if (e.target.closest('[data-prev]')) return select((SEL + LINES.length - 2) % LINES.length + 1);
  if (ln) select(ln.dataset.l, !!ln.closest('tr'));
});
P.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const ln = e.target.closest('.pid .ln, tr[data-l]'); if (ln) { e.preventDefault(); select(ln.dataset.l, !!ln.closest('tr')); } });
go((location.hash || '').slice(1) || 'overview', false);
addEventListener('hashchange', () => go((location.hash || '').slice(1) || 'overview', false));
