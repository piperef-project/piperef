/* Standards compared: ASME vs EN vs IS vs JIS, size by size.
   Pipe OD and wall, flange drilling, 90° LR elbow, flanged gate valve face-to-face, material equivalents.
   Free: size comparison and materials. Pro: flange mating checker with a to-scale overlay of the two bolt patterns.
   Key dimensions only, compiled from public manufacturer and reference tables; always confirm against
   the current edition of each standard. */
const P = document.getElementById('p-stdc');
const VER = '20261230a';
let PRO = null;
const FREE_PREVIEW = /[?&]free=1/.test(location.search) || location.hash === '#free';
const isPro = () => !FREE_PREVIEW && (!!window.__stdcPreviewPro || !!(PRO && PRO.active()));
import('./procore.js?v=' + VER).then(m => { PRO = m; }).catch(() => {}).finally(() => render());
document.addEventListener('pro-change', () => render());
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const f1 = v => v == null ? '—' : (Math.round(v * 10) / 10).toFixed(1);

/* ------------------------------------------------------------------ data (index-aligned to SIZES) */
const SIZES = [['1/2', 15], ['3/4', 20], ['1', 25], ['1-1/4', 32], ['1-1/2', 40], ['2', 50], ['2-1/2', 65], ['3', 80], ['4', 100], ['5', 125], ['6', 150], ['8', 200], ['10', 250], ['12', 300], ['14', 350], ['16', 400], ['18', 450], ['20', 500], ['24', 600]];
/* ASME B36.10M (carbon steel) */
const A_OD = [21.3, 26.7, 33.4, 42.2, 48.3, 60.3, 73.0, 88.9, 114.3, 141.3, 168.3, 219.1, 273.0, 323.8, 355.6, 406.4, 457.0, 508.0, 610.0];
const A_40 = [2.77, 2.87, 3.38, 3.56, 3.68, 3.91, 5.16, 5.49, 6.02, 6.55, 7.11, 8.18, 9.27, 10.31, 11.13, 12.70, 14.27, 15.09, 17.48];
const A_80 = [3.73, 3.91, 4.55, 4.85, 5.08, 5.54, 7.01, 7.62, 8.56, 9.53, 10.97, 12.70, 15.09, 17.48, 19.05, 21.44, 23.83, 26.19, 30.96];
/* EN 10220 series 1 outside diameters (wall chosen by design, e.g. EN 10216-2 / 10217) */
const E_OD = [21.3, 26.9, 33.7, 42.4, 48.3, 60.3, 76.1, 88.9, 114.3, 139.7, 168.3, 219.1, 273.0, 323.9, 355.6, 406.4, 457.0, 508.0, 610.0];
/* JIS G3454 (STPG) and G3452 (SGP) */
const J_OD = [21.7, 27.2, 34.0, 42.7, 48.6, 60.5, 76.3, 89.1, 114.3, 139.8, 165.2, 216.3, 267.4, 318.5, 355.6, 406.4, 457.2, 508.0, 609.6];
const J_40 = [2.8, 2.9, 3.4, 3.6, 3.7, 3.9, 5.2, 5.5, 6.0, 6.6, 7.1, 8.2, 9.3, 10.3, 11.1, 12.7, 14.3, 15.1, null];
const J_80 = [3.7, 3.9, 4.5, 4.9, 5.1, 5.5, 7.0, 7.6, 8.6, 9.5, 11.0, 12.7, 15.1, 17.4, 19.0, 21.4, 23.8, 26.2, null];
const J_SGP = [2.8, 2.8, 3.2, 3.5, 3.5, 3.8, 4.2, 4.2, 4.5, 4.5, 5.0, 5.8, 6.6, 6.9, 7.9, 7.9, 7.9, 7.9, null];
/* IS 1239 Part 1 (15–150 NB, medium and heavy) and IS 3589 (larger sizes) */
const I_OD = [21.3, 26.9, 33.7, 42.4, 48.3, 60.3, 76.1, 88.9, 114.3, 139.7, 165.1, 219.1, 273.0, 323.9, 355.6, 406.4, 457.0, 508.0, 610.0];
const I_M = [2.6, 2.6, 3.2, 3.2, 3.2, 3.6, 3.6, 4.0, 4.5, 4.8, 4.8];
const I_H = [3.2, 3.2, 4.0, 4.0, 4.0, 4.5, 4.5, 4.8, 5.4, 5.4, 5.4];
/* flange drilling: [outside dia, bolt circle, number of bolts, bolt, hole dia] */
const BH = {'1/2"': 15.9, '5/8"': 19.0, '3/4"': 22.2, '7/8"': 25.4, '1"': 28.6, '1-1/8"': 31.8, '1-1/4"': 34.9};
const F150 = [[90, 60.3, 4, '1/2"'], [100, 69.9, 4, '1/2"'], [110, 79.4, 4, '1/2"'], [115, 88.9, 4, '1/2"'], [125, 98.4, 4, '1/2"'], [150, 120.7, 4, '5/8"'], [180, 139.7, 4, '5/8"'], [190, 152.4, 4, '5/8"'], [230, 190.5, 8, '5/8"'], [255, 215.9, 8, '3/4"'], [280, 241.3, 8, '3/4"'], [345, 298.5, 8, '3/4"'], [405, 362.0, 12, '7/8"'], [485, 431.8, 12, '7/8"'], [535, 476.3, 12, '1"'], [595, 539.8, 16, '1"'], [635, 577.9, 16, '1-1/8"'], [700, 635.0, 20, '1-1/8"'], [815, 749.3, 20, '1-1/4"']].map(([d, k, n, b]) => [d, k, n, b, BH[b]]);
const FPN16 = [[95, 65, 4, 'M12', 14], [105, 75, 4, 'M12', 14], [115, 85, 4, 'M12', 14], [140, 100, 4, 'M16', 18], [150, 110, 4, 'M16', 18], [165, 125, 4, 'M16', 18], [185, 145, 8, 'M16', 18], [200, 160, 8, 'M16', 18], [220, 180, 8, 'M16', 18], [250, 210, 8, 'M16', 18], [285, 240, 8, 'M20', 22], [340, 295, 12, 'M20', 22], [405, 355, 12, 'M24', 26], [460, 410, 12, 'M24', 26], [520, 470, 16, 'M24', 26], [580, 525, 16, 'M27', 30], [640, 585, 20, 'M27', 30], [715, 650, 20, 'M30', 33], [840, 770, 20, 'M33', 36]];
const JB = {15: 'M12', 19: 'M16', 23: 'M20', 25: 'M22', 27: 'M24', 33: 'M30'};
const F10K = [[95, 70, 4, 15], [100, 75, 4, 15], [125, 90, 4, 19], [135, 100, 4, 19], [140, 105, 4, 19], [155, 120, 4, 19], [175, 140, 4, 19], [185, 150, 8, 19], [210, 175, 8, 19], [250, 210, 8, 23], [280, 240, 8, 23], [330, 290, 12, 23], [400, 355, 12, 25], [445, 400, 16, 25], [490, 445, 16, 25], [560, 510, 16, 27], [620, 565, 20, 27], [675, 620, 20, 27], [795, 730, 24, 33]].map(([d, k, n, h]) => [d, k, n, JB[h], h]);
const FLG = {a150: ['ASME B16.5 Class 150', F150], pn16: ['EN 1092-1 PN16', FPN16], k10: ['JIS B2220 10K', F10K]};
/* 90° long-radius elbow centre-to-end; flanged gate valve face-to-face */
const ELB_A = [38, 38, 38, 48, 57, 76, 95, 114, 152, 190, 229, 305, 381, 457, 533, 610, 686, 762, 914];
const ELB_J = [38.1, 38.1, 38.1, 47.6, 57.2, 76.2, 95.3, 114.3, 152.4, 190.5, 228.6, 304.8, 381.0, 457.2, 533.4, 609.6, 685.8, 762.0, 914.4];
const GV_A = [108, 117, 127, 140, 165, 178, 190, 203, 229, 254, 267, 292, 330, 356, 381, 406, 432, 457, 508];
const GV_14 = [115, 120, 125, 130, 140, 150, 170, 180, 190, 200, 210, 230, 250, 270, 290, 310, 330, 350, 390];
const GV_15 = [null, null, 120, 140, 240, 250, 270, 280, 300, 325, 350, 400, 450, 500, 550, 600, 650, 700, 800];
/* materials: nearest equivalents, not identical */
const MAT = [
  ['Pipe', 'Carbon steel, high temperature', 'A106 Gr B', 'P265GH (EN 10216-2)', 'IS 3589 Fe 410 (nearest)', 'STPT410 (G3456)'],
  ['Pipe', 'Carbon steel, high temperature', 'A106 Gr A', 'P235GH (EN 10216-2)', '—', 'STPT370 (G3456)'],
  ['Pipe', 'Carbon steel, general', 'A53 Gr B', 'P235TR2 / P265TR2 (EN 10216-1, 10217-1)', 'IS 1239-1 / IS 3589 Fe 410', 'STPG410 (G3454)'],
  ['Pipe', 'Carbon steel, low temperature', 'A333 Gr 6', 'P265NL (EN 10216-4)', '—', 'STPL380 (G3460)'],
  ['Pipe', '1¼Cr–½Mo', 'A335 P11', '13CrMo4-5 (EN 10216-2)', '—', 'STPA23 (G3458)'],
  ['Pipe', '2¼Cr–1Mo', 'A335 P22', '10CrMo9-10 (EN 10216-2)', '—', 'STPA24 (G3458)'],
  ['Pipe', '9Cr–1Mo–V', 'A335 P91', 'X10CrMoVNb9-1 (EN 10216-2)', '—', 'STPA28 (G3458)'],
  ['Pipe', 'Stainless 304', 'A312 TP304', '1.4301 X5CrNi18-10 (EN 10216-5)', '—', 'SUS304TP (G3459)'],
  ['Pipe', 'Stainless 304L', 'A312 TP304L', '1.4307 X2CrNi18-9 (EN 10216-5)', '—', 'SUS304LTP (G3459)'],
  ['Pipe', 'Stainless 316L', 'A312 TP316L', '1.4404 X2CrNiMo17-12-2 (EN 10216-5)', '—', 'SUS316LTP (G3459)'],
  ['Forging', 'Carbon steel flanges', 'A105', 'P250GH 1.0460 (EN 10222-2)', '—', 'SFVC2A (G3202)'],
  ['Forging', 'Stainless 316L flanges', 'A182 F316L', '1.4404 (EN 10222-5)', '—', 'SUSF316L (G3214)'],
  ['Fitting', 'Carbon steel butt-weld', 'A234 WPB', 'P265GH (EN 10253-2)', '—', 'PT410 (B2312)'],
  ['Bolting', 'Alloy stud bolts', 'A193 B7', '42CrMo4 (EN 10269)', '—', 'SNB7 (G4107)'],
  ['Plate', 'Structural', 'A36', 'S275JR (EN 10025-2)', 'IS 2062 E250', 'SS400 (G3101)'],
  ['Plate', 'Pressure vessel', 'A516 Gr 70', 'P295GH / P355GH (EN 10028-2)', '—', 'SGV480 (G3118)'],
];

/* ------------------------------------------------------------------ UI */
const css = document.createElement('style'); css.textContent = `
#p-stdc .sc-pick{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 6px}#p-stdc .sc-pick button{font:inherit;font-size:13.5px;padding:6px 10px;border:1px solid var(--rule,#dce3ee);border-radius:8px;background:var(--sheet,#fff);color:var(--ink);cursor:pointer;min-width:52px}
#p-stdc .sc-pick button[aria-pressed=true]{background:var(--accent,#1E40AF);border-color:var(--accent,#1E40AF);color:#fff}
#p-stdc .sc-names{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}#p-stdc .sc-names div{border:1px solid var(--rule,#dce3ee);border-radius:10px;padding:8px 10px;background:var(--sheet,#fff)}#p-stdc .sc-names b{display:block;font-size:18px}#p-stdc .sc-names span{font-size:12px;color:var(--muted)}
#p-stdc .sc-card{border:1px solid var(--rule,#dce3ee);border-radius:14px;background:var(--sheet,#fff);padding:14px 16px;margin:12px 0;overflow-x:auto}
#p-stdc .sc-card h2{font-size:17px;margin:0 0 4px}#p-stdc .sc-card>p{margin:0 0 10px;color:var(--muted);font-size:13.5px}
#p-stdc table{border-collapse:collapse;width:100%;font-size:14px;min-width:560px}#p-stdc th,#p-stdc td{text-align:left;padding:7px 9px;border-bottom:1px solid var(--rule,#e5eaf1);vertical-align:top}#p-stdc thead th{font-size:12.5px;color:var(--muted);font-weight:600}
#p-stdc td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
#p-stdc .d0{color:#15803d;font-weight:600}#p-stdc .d1{color:#b45309;font-weight:600}#p-stdc .d2{color:#b91c1c;font-weight:700}
#p-stdc .sc-tag{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 8px;margin-left:6px;font-weight:600}#p-stdc .t0{background:#dcfce7;color:#166534}#p-stdc .t1{background:#fef3c7;color:#92400e}#p-stdc .t2{background:#fee2e2;color:#991b1b}
#p-stdc .sc-key{display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--muted);margin:4px 0 0}
#p-stdc .sc-lock{border:1px dashed var(--accent,#1E40AF);border-radius:12px;padding:14px;background:var(--paper,#f4f7fc);text-align:center}#p-stdc .sc-lock button,#p-stdc .sc-btn{font:inherit;font-weight:700;border:0;border-radius:9px;padding:9px 16px;background:var(--accent,#1E40AF);color:#fff;cursor:pointer;margin-top:8px}
#p-stdc .sc-mate{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}#p-stdc select{font:inherit;padding:7px 9px;border:1px solid var(--rule,#dce3ee);border-radius:8px;width:100%;background:var(--sheet,#fff);color:var(--ink)}
#p-stdc .sc-verdict{border-radius:12px;padding:12px 14px;margin:10px 0;font-size:14.5px;line-height:1.5}#p-stdc .v0{background:#dcfce7;color:#14532d}#p-stdc .v1{background:#fef3c7;color:#78350f}#p-stdc .v2{background:#fee2e2;color:#7f1d1d}
#p-stdc .sc-ov{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}#p-stdc .sc-ov svg{width:100%;height:auto;max-width:420px;display:block;margin:auto}
#p-stdc .sc-filter{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#p-stdc .sc-note{font-size:13px;color:var(--muted);line-height:1.55}
@media(max-width:720px){#p-stdc .sc-names{grid-template-columns:repeat(2,1fr)}#p-stdc .sc-ov,#p-stdc .sc-mate{grid-template-columns:1fr}}`;
document.head.appendChild(css);

let si = 8, mA = 'a150', mB = 'pn16', matF = 'All';
const diff = (v, ref) => { if (v == null || ref == null) return ['', '']; const d = Math.round((v - ref) * 10) / 10; if (Math.abs(d) < .05) return ['d0', 'same']; const k = Math.abs(d) <= .5 ? 'd1' : 'd2'; return [k, (d > 0 ? '+' : '') + d.toFixed(1)]; };
function odVerdict(i) { const a = A_OD[i], e = E_OD[i], j = J_OD[i], s = I_OD[i];
  const out = []; const ej = Math.abs(e - a), jj = Math.abs(j - a), ij = Math.abs(s - a);
  if (ej >= 1) out.push(`EN ${f1(e)} vs ASME ${f1(a)} mm: different pipe. ASME fittings and flange bores will not fit EN pipe of this size.`);
  else if (ej > .05) out.push(`EN and ASME differ by ${f1(ej)} mm, inside normal OD tolerance; butt-welding is usually possible but check the bevel and wall.`);
  else out.push('EN and ASME outside diameters are the same.');
  if (jj >= 1) out.push(`JIS ${f1(j)} mm differs from ASME by ${f1(jj)} mm: JIS fittings and slip-on flange bores do not suit ASME pipe of this size, and the reverse.`);
  else if (jj > .05) out.push(`JIS differs from ASME by ${f1(jj)} mm: small, but JIS fittings are made to the JIS OD.`);
  else out.push('JIS and ASME outside diameters are the same.');
  if (ij >= 1) out.push(`IS ${f1(s)} mm differs from ASME by ${f1(ij)} mm.`);
  return out; }
function pipeCard(i) { const nb = i <= 10;
  const rows = [['ASME B36.10M', A_OD[i], `Sch 40: ${A_40[i].toFixed(2)} · Sch 80: ${A_80[i].toFixed(2)}`],
    ['EN 10220 (series 1)', E_OD[i], 'Wall chosen by design (EN 10216 / 10217 list preferred walls)'],
    ['IS ' + (nb ? '1239-1' : '3589'), I_OD[i], nb ? `Medium: ${I_M[i].toFixed(1)} · Heavy: ${I_H[i].toFixed(1)}` : 'Wall chosen by design'],
    ['JIS G3454 / G3452', J_OD[i], `Sch 40: ${f1(J_40[i])} · Sch 80: ${f1(J_80[i])} · SGP: ${f1(J_SGP[i])}`]];
  return `<section class="sc-card"><h2>Pipe: outside diameter and wall</h2><p>Same nominal size, but not always the same pipe. Differences are shown against ASME.</p>
<table><thead><tr><th>Standard</th><th>OD (mm)</th><th>vs ASME</th><th>Wall (mm)</th></tr></thead><tbody>${rows.map(([n, od, w]) => { const [c, t] = diff(od, A_OD[i]); return `<tr><th>${n}</th><td class="n">${f1(od)}</td><td class="n ${c}">${n.startsWith('ASME') ? '—' : t}</td><td>${w}</td></tr>`; }).join('')}</tbody></table>
<ul class="sc-note">${odVerdict(i).map(t => `<li>${esc(t)}</li>`).join('')}${i === 10 ? '<li>150 NB: IS 1239 tube is 165.1 mm OD, while IS 3589 pipe is 168.3 mm (same as ASME and EN).</li>' : ''}</ul></section>`; }
function flgRow(k, i) { const [n, T] = FLG[k], [d, bc, nb, bt, h] = T[i]; return [n, d, bc, nb, bt, h]; }
function flangeCard(i) { const r = ['a150', 'pn16', 'k10'].map(k => flgRow(k, i)), ref = r[0];
  return `<section class="sc-card"><h2>Flange drilling (most common class of each)</h2><p>Bolt circle and bolt count decide whether two flanges bolt together. Pressure ratings are not equal: Class 150 ≈ 20 bar, PN16 = 16 bar, 10K ≈ 14 bar at ambient for carbon steel.</p>
<table><thead><tr><th>Standard</th><th>Flange OD</th><th>Bolt circle</th><th>vs ASME</th><th>Bolts</th><th>Hole</th></tr></thead><tbody>${r.map((x, j) => { const [c, t] = diff(x[2], ref[2]); return `<tr><th>${x[0]}</th><td class="n">${x[1]}</td><td class="n">${f1(x[2])}</td><td class="n ${j ? c : ''}">${j ? t : '—'}</td><td class="n">${x[3]} × ${x[4]}</td><td class="n">${f1(x[5])}</td></tr>`; }).join('')}</tbody></table>
<p class="sc-note">IS 6392 flange drilling is not compared here: most Indian process projects order ASME B16.5 flanges. ${isPro() ? 'Use the mating checker below to see whether two of these bolt together.' : 'The mating checker below (Pro) tells you whether two of these bolt together and draws both patterns to scale.'}</p></section>`; }
function fitCard(i) { const g14 = GV_14[i], g15 = GV_15[i];
  return `<section class="sc-card"><h2>Fittings and valves</h2><p>Long-radius 90° elbow centre-to-end, and flanged gate valve face-to-face.</p>
<table><thead><tr><th>Item</th><th>ASME</th><th>EN</th><th>JIS</th></tr></thead><tbody>
<tr><th>90° LR elbow, centre to end (mm)</th><td class="n">${ELB_A[i]} <span class="sc-note">B16.9</span></td><td class="n">${ELB_A[i]} <span class="sc-note">10253-2, type 3D</span></td><td class="n">${f1(ELB_J[i])} <span class="sc-note">B2311</span></td></tr>
<tr><th>Gate valve, flanged, face to face (mm)</th><td class="n">${GV_A[i]} <span class="sc-note">B16.10 Cl 150</span></td><td class="n">${g14 ?? '—'} <span class="sc-note">EN 558 series 14 (short, ex DIN F4)</span>${g15 ? `<br>${g15} <span class="sc-note">series 15 (long, ex DIN F5)</span>` : ''}</td><td class="n">—</td></tr></tbody></table>
<ul class="sc-note"><li>Elbows: all three use 1.5 × nominal size, so the centre-to-end matches; but the elbow OD follows its own pipe standard (see the pipe table).</li>${i < 2 ? '<li>The older DIN 2605 type 3 elbow is shorter at this size (about 28–29 mm): do not mix it with ASME takeoffs.</li>' : ''}
<li>Gate valves: an EN series 14 or 15 valve is not a drop-in replacement for an ASME Class 150 valve; the spool length changes by ${g14 != null ? Math.abs(GV_A[i] - g14) : '—'} mm (series 14)${g15 ? ` or ${Math.abs(GV_A[i] - g15)} mm (series 15)` : ''}.</li><li>JIS valve face-to-face is not compared here.</li></ul></section>`; }

/* real bolt diameters (mm). Both flanges centred: hole centres are offset by half the bolt-circle difference; the smaller of
   the two bolts still passes both holes while the offset is not more than (hole A + hole B)/2 - bolt. */
const BD = {'1/2"': 12.7, '5/8"': 15.9, '3/4"': 19.05, '7/8"': 22.2, '1"': 25.4, '1-1/8"': 28.6, '1-1/4"': 31.75};
const bmm = b => BD[b] ?? +b.slice(1);
function mateResult(i) { const a = flgRow(mA, i), b = flgRow(mB, i); if (mA === mB) return [0, 'Same standard and class: they bolt together.'];
  const n65 = i === 6 && (mA === 'pn16' || mB === 'pn16') ? ' DN65 PN16 flanges are also supplied with 4 holes: check the actual flange.' : '';
  if (a[3] !== b[3]) return [2, `${a[3]} bolts against ${b[3]} bolts: the holes cannot all line up.${n65}`];
  const dbc = Math.abs(a[2] - b[2]), off = dbc / 2, sm = bmm(a[4]) <= bmm(b[4]) ? a : b, lim = (a[5] + b[5]) / 2 - bmm(sm[4]);
  const nums = `Bolt circles differ by ${f1(dbc)} mm (${f1(a[2])} vs ${f1(b[2])}), so each hole sits ${f1(off)} mm off its partner; an ${sm[4]} bolt allows about ${f1(Math.max(0, lim))} mm.`.replace('an M', 'an M').replace(/an (\d)/, 'a $1');
  if (off > lim + .001) return [2, `${nums} The bolts will not pass.${n65}`];
  if (lim - off < .5) return [2, `${nums} Almost nothing is left for hole and bolt-circle tolerances, so treat it as not fitting.${n65}`];
  const chk = ' Also check the pressure rating, facing, gasket size and flange bore, and get the designer\'s approval before using this joint.', bolt = a[4] !== b[4] ? ` The smaller ${sm[4]} bolt must be used: check it gives enough bolt load.` : '';
  if (dbc < .05) return [1, `Drilling matches: same ${f1(a[2])} mm bolt circle and ${a[3]} bolts.${bolt}${chk}`];
  if (off > lim * .5) return [3, `${nums} On paper the bolts just pass, but hole and bolt-circle tolerances can use up what is left.${bolt}${chk}`];
  return [1, `${nums} The bolts pass.${bolt}${chk}`]; }
function overlay(i) { const a = flgRow(mA, i), b = flgRow(mB, i), R = Math.max(a[1], b[1]) / 2, s = 180 / R, cx = 200, cy = 200;
  const ring = (x, col, dash) => `<circle cx="${cx}" cy="${cy}" r="${(x[1] / 2 * s).toFixed(1)}" fill="none" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="6 4"' : ''}/>` + `<circle cx="${cx}" cy="${cy}" r="${(x[2] / 2 * s).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>` +
    Array.from({length: x[3]}, (_, k) => { const t = (k + .5) / x[3] * Math.PI * 2 - Math.PI / 2; return `<circle cx="${(cx + Math.cos(t) * x[2] / 2 * s).toFixed(1)}" cy="${(cy + Math.sin(t) * x[2] / 2 * s).toFixed(1)}" r="${(x[5] / 2 * s).toFixed(1)}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="1.5"/>`; }).join('');
  return `<svg viewBox="0 0 400 400" role="img" aria-label="Both flange bolt patterns drawn to scale on top of each other">${ring(a, '#1E40AF')}${ring(b, '#dc2626', true)}<circle cx="${cx}" cy="${cy}" r="${(A_OD[i] / 2 * s).toFixed(1)}" fill="none" stroke="#64748b" stroke-width="1"/><text x="200" y="395" text-anchor="middle" font-size="12" fill="#475569">Drawn to scale · blue: ${esc(FLG[mA][0])} · red: ${esc(FLG[mB][0])}</text></svg>`; }
function mateCard(i) {
  if (!isPro()) return `<section class="sc-card"><h2>Will these flanges bolt together?</h2><p>Pick two flange standards and see the answer with both bolt patterns drawn on top of each other.</p><div class="sc-lock"><b>The mating checker is part of Pipe Ref Pro.</b><br><button type="button" data-unlock>Unlock with Pro</button></div></section>`;
  const opt = sel => Object.entries(FLG).map(([k, [n]]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const [v, t] = mateResult(i), a = flgRow(mA, i), b = flgRow(mB, i);
  return `<section class="sc-card"><h2>Will these flanges bolt together? (${esc(SIZES[i][0])}" / DN${SIZES[i][1]})</h2><p>Bolt circle, bolt count and hole size compared, with both patterns drawn to scale.</p>
<div class="sc-mate"><label>Flange A<select data-m="A">${opt(mA)}</select></label><label>Flange B<select data-m="B">${opt(mB)}</select></label></div>
<div class="sc-verdict v${v === 3 ? 1 : v}"><b>${['Yes', 'Possible, with care', 'No', 'Not recommended'][v]}.</b> ${esc(t)}</div>
<div class="sc-ov"><div>${overlay(i)}</div><table style="min-width:0"><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>
<tr><th>Flange OD</th><td class="n">${a[1]}</td><td class="n">${b[1]}</td></tr><tr><th>Bolt circle</th><td class="n">${f1(a[2])}</td><td class="n">${f1(b[2])}</td></tr><tr><th>Bolts</th><td class="n">${a[3]} × ${a[4]}</td><td class="n">${b[3]} × ${b[4]}</td></tr><tr><th>Hole</th><td class="n">${f1(a[5])}</td><td class="n">${f1(b[5])}</td></tr></tbody></table></div></section>`; }
function matCard() { const forms = ['All', 'Pipe', 'Forging', 'Fitting', 'Bolting', 'Plate'], rows = MAT.filter(r => matF === 'All' || r[0] === matF);
  return `<section class="sc-card"><h2>Material equivalents: ASTM vs EN vs IS vs JIS</h2><p>Nearest grades by chemistry and strength. They are <b>not identical</b>: impact testing, elevated-temperature properties and limits differ. Substitution needs the client's or code's approval.</p>
<div class="sc-filter">${forms.map(f => `<button type="button" class="sc-pick-b" data-mf="${f}" aria-pressed="${f === matF}" style="font:inherit;font-size:13px;padding:5px 10px;border:1px solid var(--rule,#dce3ee);border-radius:999px;background:${f === matF ? 'var(--accent,#1E40AF)' : 'var(--sheet,#fff)'};color:${f === matF ? '#fff' : 'var(--ink)'};cursor:pointer">${f}</button>`).join('')}</div>
<table><thead><tr><th>Form</th><th>Material</th><th>ASTM</th><th>EN</th><th>IS</th><th>JIS</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, k) => k < 2 ? `<td>${esc(c)}</td>` : `<td><b>${esc(c)}</b></td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="sc-note">IS shows a dash where there is no common Indian grade for that product; Indian process projects normally specify the ASTM grade.</p></section>`; }

function render() { const i = si, [nps, dn] = SIZES[i];
  P.innerHTML = `<div class="phead"><div><h1>Piping standards compared: ASME vs EN vs IS vs JIS</h1><p>Pick a size and see the same pipe, flange, elbow and gate valve in each standard side by side, with the differences that matter on site. Material equivalents below.</p></div></div>
<div class="sc-pick" role="group" aria-label="Size">${SIZES.map(([n, d], k) => `<button type="button" data-s="${k}" aria-pressed="${k === i}">${n}"</button>`).join('')}</div>
<div class="sc-names"><div><span>ASME (NPS)</span><b>${nps}"</b></div><div><span>EN (DN)</span><b>DN ${dn}</b></div><div><span>IS (NB)</span><b>${dn} NB</b></div><div><span>JIS</span><b>${dn}A</b></div></div>
<div class="sc-key"><span class="d0">same</span><span class="d1">differs ≤ 0.5 mm</span><span class="d2">differs &gt; 0.5 mm</span></div>
${pipeCard(i)}${flangeCard(i)}${mateCard(i)}${fitCard(i)}${matCard()}
<section class="sc-card"><h2>Rules of thumb</h2><ul class="sc-note" style="font-size:14px">
<li><b>DN65 and DN125 are the traps:</b> ASME 73.0 / 141.3 mm against EN 76.1 / 139.7 mm. Never mix fittings or flanges across these.</li>
<li><b>JIS has its own ODs below 350A</b> (for example 165.2 mm for 150A against 168.3 mm). From 350A up, JIS and ASME ODs match.</li>
<li><b>Class 150 vs PN16:</b> some sizes line up by luck of a close bolt circle (DN150 is one), but the pressure ratings, facings and gaskets still differ. Use a proper adaptor or a dual-drilled flange approved by the designer.</li>
<li><b>Schedules are American:</b> EN and IS state a wall thickness, not a schedule; JIS uses schedules with slightly different values.</li></ul>
<p class="sc-note">Key dimensions only, compiled from public manufacturer and reference tables; material pairs are the nearest grades in common use, not an official equivalence. Confirm with the current edition of each standard and the project specification before fabrication or purchase.</p></section>`; }
render();
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-unlock')) { if (PRO) PRO.gate('Flange mating checker', 'The flange mating checker with to-scale overlay is part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Flange mating checker'}); return; }
  if (b.dataset.s != null) { si = +b.dataset.s; render(); }
  else if (b.dataset.mf) { matF = b.dataset.mf; render(); P.querySelector('[data-mf]')?.scrollIntoView({block: 'nearest'}); } });
P.addEventListener('change', e => { const s = e.target.closest('select[data-m]'); if (!s) return; if (s.dataset.m === 'A') mA = s.value; else mB = s.value; render(); });
