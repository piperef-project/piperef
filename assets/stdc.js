/* Standards compared: ASME vs EN vs IS vs JIS, size by size.
   Pipe OD and wall, flange drilling, 90° LR elbow, flanged gate valve face-to-face, material equivalents.
   Free: size comparison and materials. Pro: flange mating checker with a to-scale overlay of the two bolt patterns.
   Key dimensions only, compiled from public manufacturer and reference tables; always confirm against
   the current edition of each standard. */
const P = document.getElementById('p-stdc');
const VER = '20261230b';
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
/* flange drilling by rating, index-aligned to SIZES. ASME B16.5 in inches [OD, bolt circle, bolts, bolt dia] (same data as the flanges page);
   EN 1092-1 and JIS B2220 in mm [OD, bolt circle, hole, bolts, bolt M]. null = no such size in that rating. */
const FA = {
  '150': [[3.5,2.38,4,'1/2'], [3.88,2.75,4,'1/2'], [4.25,3.12,4,'1/2'], [4.62,3.5,4,'1/2'], [5,3.88,4,'1/2'], [6,4.75,4,'5/8'], [7,5.5,4,'5/8'], [7.5,6,4,'5/8'], [9,7.5,8,'5/8'], [10,8.5,8,'3/4'], [11,9.5,8,'3/4'], [13.5,11.75,8,'3/4'], [16,14.25,12,'7/8'], [19,17,12,'7/8'], [21,18.75,12,'1'], [23.5,21.25,16,'1'], [25,22.75,16,'1-1/8'], [27.5,25,20,'1-1/8'], [32,29.5,20,'1-1/4']],
  '300': [[3.75,2.62,4,'1/2'], [4.62,3.25,4,'5/8'], [4.88,3.5,4,'5/8'], [5.25,3.88,4,'5/8'], [6.12,4.5,4,'3/4'], [6.5,5,8,'5/8'], [7.5,5.88,8,'3/4'], [8.25,6.62,8,'3/4'], [10,7.88,8,'3/4'], [11,9.25,8,'3/4'], [12.5,10.62,12,'3/4'], [15,13,12,'7/8'], [17.5,15.25,16,'1'], [20.5,17.75,16,'1-1/8'], [23,20.25,20,'1-1/8'], [25.5,22.5,20,'1-1/4'], [28,24.75,24,'1-1/4'], [30.5,27,24,'1-1/4'], [36,32,24,'1-1/2']],
  '600': [[3.75,2.62,4,'1/2'], [4.62,3.25,4,'5/8'], [4.88,3.5,4,'5/8'], [5.25,3.88,4,'5/8'], [6.12,4.5,4,'3/4'], [6.5,5,8,'5/8'], [7.5,5.88,8,'3/4'], [8.25,6.62,8,'3/4'], [10.75,8.5,8,'7/8'], [13,10.5,8,'1'], [14,11.5,12,'1'], [16.5,13.75,12,'1-1/8'], [20,17,16,'1-1/4'], [22,19.25,20,'1-1/4'], [23.75,20.75,20,'1-3/8'], [27,23.75,20,'1-1/2'], [29.25,25.75,20,'1-5/8'], [32,28.5,24,'1-5/8'], [37,33,24,'1-7/8']],
  '900': [[4.75,3.25,4,'3/4'], [5.12,3.5,4,'3/4'], [5.88,4,4,'7/8'], [6.25,4.38,4,'7/8'], [7,4.88,4,'1'], [8.5,6.5,8,'7/8'], [9.62,7.5,8,'1'], [9.5,7.5,8,'7/8'], [11.5,9.25,8,'1-1/8'], [13.75,11,8,'1-1/4'], [15,12.5,12,'1-1/8'], [18.5,15.5,12,'1-3/8'], [21.5,18.5,16,'1-3/8'], [24,21,20,'1-3/8'], [25.25,22,20,'1-1/2'], [27.75,24.25,20,'1-5/8'], [31,27,20,'1-7/8'], [33.75,29.5,20,'2'], [41,35.5,20,'2-1/2']],
  '1500': [[4.75,3.25,4,'3/4'], [5.12,3.5,4,'3/4'], [5.88,4,4,'7/8'], [6.25,4.38,4,'7/8'], [7,4.88,4,'1'], [8.5,6.5,8,'7/8'], [9.62,7.5,8,'1'], [10.5,8,8,'1-1/8'], [12.25,9.5,8,'1-1/4'], [14.75,11.5,8,'1-1/2'], [15.5,12.5,12,'1-3/8'], [19,15.5,12,'1-5/8'], [23,19,12,'1-7/8'], [26.5,22.5,16,'2'], [29.5,25,16,'2-1/4'], [32.5,27.75,16,'2-1/2'], [36,30.5,16,'2-3/4'], [38.75,32.75,16,'3'], [46,39,16,'3-1/2']],
  '2500': [[5.25,3.5,4,'3/4'], [5.5,3.75,4,'3/4'], [6.25,4.25,4,'7/8'], [7.25,5.12,4,'1'], [8,5.75,4,'1-1/8'], [9.25,6.75,8,'1'], [10.5,7.75,8,'1-1/8'], [12,9,8,'1-1/4'], [14,10.75,8,'1-1/2'], [16.5,12.75,8,'1-3/4'], [19,14.5,8,'2'], [21.75,17.25,12,'2'], [26.5,21.25,12,'2-1/2'], [30,24.38,12,'2-3/4'], null, null, null, null, null]};
const FM = {
  'PN10': [[95,65,14,4,12], [105,75,14,4,12], [115,85,14,4,12], [140,100,18,4,16], [150,110,18,4,16], [165,125,18,4,16], [185,145,18,8,16], [200,160,18,8,16], [220,180,18,8,16], [250,210,18,8,16], [285,240,22,8,20], [340,295,22,8,20], [395,350,22,12,20], [445,400,22,12,20], [505,460,22,16,20], [565,515,26,16,24], [615,565,26,20,24], [670,620,26,20,24], [780,725,30,20,27]],
  'PN16': [[95,65,14,4,12], [105,75,14,4,12], [115,85,14,4,12], [140,100,18,4,16], [150,110,18,4,16], [165,125,18,4,16], [185,145,18,8,16], [200,160,18,8,16], [220,180,18,8,16], [250,210,18,8,16], [285,240,22,8,20], [340,295,22,12,20], [405,355,26,12,24], [460,410,26,12,24], [520,470,26,16,24], [580,525,30,16,27], [640,585,30,20,27], [715,650,33,20,30], [840,770,36,20,33]],
  'PN25': [[95,65,14,4,12], [105,75,14,4,12], [115,85,14,4,12], [140,100,18,4,16], [150,110,18,4,16], [165,125,18,4,16], [185,145,18,8,16], [200,160,18,8,16], [235,190,22,8,20], [270,220,26,8,24], [300,250,26,8,24], [360,310,26,12,24], [425,370,30,12,27], [485,430,30,16,27], [555,490,33,16,30], [620,550,36,16,33], [670,600,36,20,33], [730,660,36,20,33], [845,770,39,20,36]],
  'PN40': [[95,65,14,4,12], [105,75,14,4,12], [115,85,14,4,12], [140,100,18,4,16], [150,110,18,4,16], [165,125,18,4,16], [185,145,18,8,16], [200,160,18,8,16], [235,190,22,8,20], [270,220,26,8,24], [300,250,26,8,24], [375,320,30,12,27], [450,385,33,12,30], [515,450,33,16,30], [580,510,36,16,33], [660,585,39,16,36], [685,610,39,20,36], [755,670,42,20,39], [890,795,48,20,45]],
  'PN63': [[105,75,14,4,12], [130,90,18,4,16], [140,100,18,4,16], [155,110,22,4,20], [170,125,22,4,20], [180,135,22,4,20], [205,160,22,8,20], [215,170,22,8,20], [250,200,26,8,24], [295,240,30,8,27], [345,280,33,8,30], [415,345,36,12,33], [470,400,36,12,33], [530,460,36,16,33], [600,525,39,16,36], [670,585,42,16,39], null, [800,705,48,20,45], [930,820,56,20,52]],
  '10K': [[95,70,15,4,12], [100,75,15,4,12], [125,90,19,4,16], [135,100,19,4,16], [140,105,19,4,16], [155,120,19,4,16], [175,140,19,4,16], [185,150,19,8,16], [210,175,19,8,16], [250,210,23,8,20], [280,240,23,8,20], [330,290,23,12,20], [400,355,25,12,22], [445,400,25,16,22], [490,445,25,16,22], [560,510,27,16,24], [620,565,27,20,24], [675,620,27,20,24], [795,730,33,24,30]],
  '16K': [[95,70,15,4,12], [100,75,15,4,12], [125,90,19,4,16], [135,100,19,4,16], [140,105,19,4,16], [155,120,19,8,16], [175,140,19,8,16], [200,160,23,8,20], [225,185,23,8,20], [270,225,25,8,22], [305,260,25,12,22], [350,305,25,12,22], [430,380,27,12,24], [480,430,27,16,24], [540,480,33,16,30], [605,540,33,16,30], [675,605,33,20,30], [730,660,33,20,30], [845,770,39,24,36]],
  '20K': [[95,70,15,4,12], [100,75,15,4,12], [125,90,19,4,16], [135,100,19,4,16], [140,105,19,4,16], [155,120,19,8,16], [175,140,19,8,16], [200,160,23,8,20], [225,185,23,8,20], [270,225,25,8,22], [305,260,25,12,22], [350,305,25,12,22], [430,380,27,12,24], [480,430,27,16,24], [540,480,33,16,30], [605,540,33,16,30], [675,605,33,20,30], [730,660,33,20,30], [845,770,39,24,36]],
  '30K': [[115,80,19,4,16], [120,85,19,4,16], [130,95,19,4,16], [140,105,19,4,16], [160,120,23,4,20], [165,130,19,8,16], [200,160,23,8,20], [210,170,23,8,20], [240,195,25,8,22], [275,230,25,8,22], [325,275,27,12,24], [370,320,27,12,24], [450,390,33,12,30], [515,450,33,16,30], [560,495,33,16,30], [630,560,39,16,36], null, null, null],
};
const IN = {'1/2': .5, '5/8': .625, '3/4': .75, '7/8': .875, '1': 1, '1-1/8': 1.125, '1-1/4': 1.25, '1-3/8': 1.375, '1-1/2': 1.5, '1-5/8': 1.625, '1-3/4': 1.75, '1-7/8': 1.875, '2': 2, '2-1/4': 2.25, '2-1/2': 2.5, '2-3/4': 2.75, '3': 3, '3-1/2': 3.5};
const STDS = {asme: ['ASME B16.5', Object.keys(FA)], en: ['EN 1092-1', ['PN10', 'PN16', 'PN25', 'PN40', 'PN63']], jis: ['JIS B2220', ['10K', '16K', '20K', '30K']]};
const stdOf = k => k in FA ? 'asme' : k.startsWith('PN') ? 'en' : 'jis';
const ratName = k => k in FA ? 'Class ' + k : k;
const fName = k => STDS[stdOf(k)][0] + ' ' + ratName(k);
/* [name, OD, bolt circle, bolts, bolt label, hole, bolt mm] or null */
function flgRow(k, i) { const r = (FA[k] || FM[k])[i]; if (!r) return null; if (k in FA) { const d = IN[r[3]]; return [fName(k), r[0] * 25.4, r[1] * 25.4, r[2], r[3] + '"', (d + .125) * 25.4, d * 25.4]; } return [fName(k), r[0], r[1], r[3], 'M' + r[4], r[2], r[4]]; }
/* 90° long-radius elbow centre-to-end; flanged gate valve face-to-face */
const ELB_A = [38, 38, 38, 48, 57, 76, 95, 114, 152, 190, 229, 305, 381, 457, 533, 610, 686, 762, 914];
const ELB_J = [38.1, 38.1, 38.1, 47.6, 57.2, 76.2, 95.3, 114.3, 152.4, 190.5, 228.6, 304.8, 381.0, 457.2, 533.4, 609.6, 685.8, 762.0, 914.4];
const GV_C = {"150": [108, 117, 127, 140, 165, 178, 190, 203, 229, 254, 267, 292, 330, 356, 381, 406, 432, 457, 508], "300": [140, 152, 165, 178, 190, 216, 241, 282, 305, 381, 403, 419, 457, 502, 762, 838, 914, 991, 1143], "600": [165, 190, 216, 229, 241, 292, 330, 356, 432, 508, 559, 660, 787, 838, 889, 991, 1092, 1194, 1397], "900": [null, null, 254, 279, 305, 368, 419, 381, 457, 559, 610, 737, 838, 965, 1029, 1130, 1219, 1321, 1549], "1500": [null, null, 254, 279, 305, 368, 419, 470, 546, 673, 705, 832, 991, 1130, 1257, 1384, 1537, 1664, 1943], "2500": [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]};   // ASME B16.10 gate valve, by class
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

/* ------------------------------------------------------------------ pressure-temperature ratings, carbon steel, bar g
   ASME B16.5 group 1.1 (A105) · EN 1092-1 group 3E0 (P250GH) · JIS B2220 carbon steel, group 1.1.
   ASME and EN: linear interpolation. JIS: next higher tabulated temperature is used (conservative). */
const RAT = {
  asme: {n: 'ASME B16.5', sub: 'A105, group 1.1', T: [38, 50, 100, 150, 200, 250, 300, 325, 350, 375, 400, 425, 450], lin: true, C: {
    'Class 150': [19.6, 19.2, 17.7, 15.8, 13.8, 12.1, 10.2, 9.3, 8.4, 7.4, 6.5, 5.5, 4.6], 'Class 300': [51.1, 50.1, 46.6, 45.1, 43.8, 41.9, 39.8, 38.7, 37.6, 36.4, 34.7, 28.8, 23.0],
    'Class 600': [102.1, 100.2, 93.2, 90.2, 87.6, 83.9, 79.6, 77.4, 75.1, 72.7, 69.4, 57.5, 46.0], 'Class 900': [153.2, 150.4, 139.8, 135.2, 131.4, 125.8, 119.5, 116.1, 112.7, 109.1, 104.2, 86.3, 69.0],
    'Class 1500': [255.3, 250.6, 233.0, 225.4, 219.0, 209.7, 199.1, 193.6, 187.8, 181.8, 173.6, 143.8, 115.0], 'Class 2500': [425.5, 417.7, 388.3, 375.6, 365.0, 349.5, 331.8, 322.6, 313.0, 303.1, 289.3, 239.7, 191.7]}},
  en: {n: 'EN 1092-1', sub: 'P250GH, group 3E0', T: [50, 100, 150, 200, 250, 300, 350, 400, 450], lin: true, C: {
    PN10: [10.0, 9.2, 8.8, 8.3, 7.6, 6.9, 6.4, 5.9, 3.2], PN16: [16.0, 14.8, 14.0, 13.3, 12.1, 11.0, 10.2, 9.5, 5.2], PN25: [25.0, 23.2, 22.0, 20.8, 19.0, 17.2, 16.0, 14.8, 8.2],
    PN40: [40.0, 37.1, 35.2, 33.3, 30.4, 27.6, 25.7, 23.8, 13.1], PN63: [63.0, 58.5, 55.5, 52.5, 48.0, 43.5, 40.5, 37.5, 20.7]}},
  jis: {n: 'JIS B2220', sub: 'carbon steel, group 1.1', T: [120, 220, 300, 350, 400, 425], lin: false, C: {
    '10K': [14, 12, 10], '16K': [27, 25, 23, 21, 18, 16], '20K': [34, 31, 29, 26, 23, 20], '30K': [51, 46, 43, 39, 34, 30], '40K': [68, 62, 57, 52, 46, 40], '63K': [107, 97, 90, 81, 72, 63]}}};
function rate(std, cls, t) { const S = RAT[std], v = S.C[cls], T = S.T; if (t <= T[0]) return v[0]; for (let k = 1; k < v.length; k++) if (t <= T[k]) return S.lin ? v[k - 1] + (v[k] - v[k - 1]) * (t - T[k - 1]) / (T[k] - T[k - 1]) : v[k]; return null; }
let dP = 10, dT = 200, rg = 'lo';
const TRIO = {lo: ['Class 150 · PN16 · 10K', [['asme', 'Class 150'], ['en', 'PN16'], ['jis', '10K']]], hi: ['Class 300 · PN40 · 20K', [['asme', 'Class 300'], ['en', 'PN40'], ['jis', '20K']]]};
const RCOL = {asme: '#1E40AF', en: '#B45309', jis: '#0F766E'};
function rateChart() { const L = TRIO[rg][1], W = 560, H0 = 250, x = t => 44 + t / 450 * (W - 150), mx = rg === 'lo' ? 20 : 52, y = v => 214 - v / mx * 196, st = rg === 'lo' ? 5 : 10; let g = '';
  for (let v = 0; v <= mx; v += st) g += `<line x1="44" x2="${W - 106}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".13"/><text x="38" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".7">${v}</text>`;
  for (let t = 0; t <= 450; t += 100) g += `<text x="${x(t)}" y="230" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">${t}</text>`;
  const ends = [];
  for (const [k, c] of L) { const S = RAT[k], v = S.C[c]; let d = `M${x(0)} ${y(v[0])}`; if (S.lin) for (let q = 0; q < v.length; q++) d += `L${x(S.T[q]).toFixed(1)} ${y(v[q]).toFixed(1)}`; else for (let q = 0; q < v.length; q++) d += `${q ? `L${x(S.T[q - 1]).toFixed(1)} ${y(v[q]).toFixed(1)}` : ''}L${x(S.T[q]).toFixed(1)} ${y(v[q]).toFixed(1)}`;
    g += `<path d="${d}" fill="none" stroke="${RCOL[k]}" stroke-width="2.4"/>`; const e = S.T[v.length - 1]; ends.push(e < 450 ? [x(e) - 30, y(v[v.length - 1]) + 17, c, RCOL[k]] : [x(e) + 6, y(v[v.length - 1]) + 4, c, RCOL[k]]); }
  ends.sort((a, b) => a[1] - b[1]); for (let q = 1; q < ends.length; q++) if (Math.abs(ends[q][0] - ends[q - 1][0]) < 70 && ends[q][1] - ends[q - 1][1] < 14) ends[q][1] = ends[q - 1][1] + 14;
  g += ends.map(e => `<text x="${e[0]}" y="${e[1]}" font-size="12" font-weight="700" stroke="var(--sheet,#fff)" stroke-width="4" paint-order="stroke" stroke-linejoin="round" fill="${e[3]}">${e[2]}</text>`).join('');
  if (dT <= 450 && dP <= mx) g += `<circle cx="${x(dT)}" cy="${y(dP)}" r="5" fill="#DC2626" stroke="#fff" stroke-width="1.5"/><text x="${x(dT)}" y="${y(dP) + (dP < mx * .12 ? -11 : 19)}" text-anchor="middle" font-size="11.5" font-weight="700" stroke="var(--sheet,#fff)" stroke-width="4" paint-order="stroke" stroke-linejoin="round" fill="#DC2626">your design</text>`;
  return `<svg viewBox="0 0 ${W} ${H0}" role="img" aria-label="Maximum working pressure against temperature for ${esc(TRIO[rg][0])}">${g}<text x="${(44 + W - 106) / 2}" y="246" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">Temperature, °C</text><text x="12" y="112" transform="rotate(-90 12 112)" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">Pressure, bar g</text></svg>`; }
/* lowest rating that holds the design condition and has flange dimensions on this page */
function picks() { const o = {}; for (const q in STDS) o[q] = STDS[q][1].find(k => { const v = rate(q, ratName(k), dT); return v != null && v >= dP - 1e-9; }); return o; }
function rateCard() {
  const cols = Object.entries(RAT).map(([k, S]) => { const L = Object.keys(S.C).map(c => [c, rate(k, c, dT)]), pick = L.find(([, v]) => v != null && v >= dP - 1e-9); return {k, S, L, pick}; });
  return `<section class="sc-card" id="scRate"><h2>Pressure ratings: what each class holds when it is hot</h2><p>Class, PN and K are names, not pressures at your temperature. Enter the design condition and see the lowest rating that holds it in each standard. Carbon steel only.</p>
<div class="sc-mate" style="max-width:460px"><label>Design pressure (bar g)<input type="number" data-r="p" min="0" max="430" step="any" value="${dP}"></label><label>Design temperature (°C)<input type="number" data-r="t" min="0" max="450" step="any" value="${dT}"></label></div>
<div class="sc-rate">${cols.map(({k, S, L, pick}) => `<div><span class="sc-note"><b>${S.n}</b> · ${S.sub}</span><strong class="${pick ? '' : 'd2'}">${pick ? pick[0] : 'None listed'}</strong><span class="sc-note">${pick ? `holds ${f1(pick[1])} bar at ${dT} °C` : L.every(([, v]) => v == null) ? `no rating listed at ${dT} °C` : 'above the ratings listed here'}</span>
<ul>${L.map(([c, v]) => `<li class="${pick && c === pick[0] ? 'on' : ''}"><span>${c}</span><span class="${v == null || v < dP ? 'd2' : 'd0'}">${v == null ? 'not rated' : f1(v)}</span></li>`).join('')}</ul></div>`).join('')}</div>
${picks()[stdOf(mA.k)] && picks()[stdOf(mB.k)] ? `<button type="button" class="sc-btn" data-use>Use these ratings for flanges A and B</button>` : ''}
<div class="sc-filter" style="margin-top:14px">${Object.entries(TRIO).map(([k, [n]]) => `<button type="button" data-rg="${k}" aria-pressed="${k === rg}" style="font:inherit;font-size:13px;padding:5px 10px;border:1px solid var(--rule,#dce3ee);border-radius:999px;background:${k === rg ? 'var(--accent,#1E40AF)' : 'var(--sheet,#fff)'};color:${k === rg ? '#fff' : 'var(--ink)'};cursor:pointer">${n}</button>`).join('')}</div>
<div class="sc-chart">${rateChart()}</div>
<ul class="sc-note"><li><b>Class 150 is not always stronger than PN16.</b> It starts higher (19.6 against 16 bar) but falls faster: they are equal at 250 °C, and above that PN16 carbon steel is rated higher.</li><li><b>Two different flanges bolted together are only as good as the weaker one</b> at the design temperature.</li><li><b>IS:</b> Indian process projects normally order ASME B16.5 flanges, so use the ASME column.</li><li>Between listed temperatures, ASME and EN values are interpolated; for JIS the next higher listed temperature is used, which is the safe side.</li><li>Not covered: stainless and alloy steels, temperatures below 0 °C, EN ratings above PN63. ASME cautions against long use of A105 above 425 °C.</li></ul></section>`; }

const OD_OF = {asme: A_OD, en: E_OD, jis: J_OD};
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
#p-stdc input[type=number]{font:inherit;padding:7px 9px;border:1px solid var(--rule,#dce3ee);border-radius:8px;width:100%;background:var(--sheet,#fff);color:var(--ink)}
#p-stdc .sc-rate{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}#p-stdc .sc-rate>div{border:1px solid var(--rule,#dce3ee);border-radius:10px;padding:10px 12px}#p-stdc .sc-rate strong{display:block;font-size:22px;margin:2px 0}#p-stdc .sc-rate ul{list-style:none;margin:8px 0 0;padding:0;font-size:13.5px}#p-stdc .sc-rate li{display:flex;justify-content:space-between;padding:3px 6px;border-radius:6px;font-variant-numeric:tabular-nums}#p-stdc .sc-rate li.on{background:var(--paper,#eef3fb);font-weight:700}
#p-stdc .sc-chart{max-width:640px}#p-stdc .sc-chart svg{width:100%;height:auto;display:block;color:var(--ink)}
#p-stdc .sc-mate fieldset{border:1px solid var(--rule,#dce3ee);border-radius:10px;padding:8px 12px 12px;margin:0;display:grid;grid-template-columns:1.25fr 1fr 1.1fr;gap:10px;min-width:0}#p-stdc .sc-ov1 svg{width:100%;max-width:420px;height:auto;display:block;margin:4px auto 0}#p-stdc .sc-mate legend{font-weight:700;padding:0 6px}#p-stdc .v4{background:var(--paper,#eef2f7);color:var(--ink)}
#p-stdc .sc-filter{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
#p-stdc .sc-note{font-size:13px;color:var(--muted);line-height:1.55}
@media(max-width:720px){#p-stdc .sc-names{grid-template-columns:repeat(2,1fr)}#p-stdc .sc-ov,#p-stdc .sc-mate,#p-stdc .sc-rate{grid-template-columns:1fr}#p-stdc .sc-mate fieldset{grid-template-columns:1fr 1fr}#p-stdc .sc-mate fieldset label:first-of-type{grid-column:1/-1}#p-stdc .sc-ab{min-width:0;font-size:13px}#p-stdc .sc-ab th,#p-stdc .sc-ab td{padding:7px 4px;white-space:normal}#p-stdc .sc-ab thead th{font-size:11.5px}}`;
document.head.appendChild(css);

let si = 8, matF = 'All', gc = '150', mA = {k: '150', i: 8}, mB = {k: 'PN16', i: 8};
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
const ratOpts = (std, sel) => STDS[std][1].map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${ratName(k)}</option>`).join('');
const stdOpts = sel => Object.keys(STDS).map(q => `<option value="${q}" ${q === sel ? 'selected' : ''}>${STDS[q][0]}</option>`).join('');
const sizeOpts = sel => SIZES.map(([n, d], k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${n}" / DN${d}</option>`).join('');
/* when the standard changes, start from the usual counterpart of the old rating */
const LEVEL = [['150', 'PN10', 'PN16', '10K'], ['300', 'PN25', 'PN40', '16K', '20K']], START = {asme: ['150', '300', '600'], en: ['PN16', 'PN40', 'PN63'], jis: ['10K', '20K', '30K']};
const counterpart = (k, std) => { const l = LEVEL.findIndex(x => x.includes(k)); return START[std][l < 0 ? 2 : l]; };
function fitCard(i) { const ga = GV_C[gc][i], g14 = GV_14[i], g15 = GV_15[i];
  return `<section class="sc-card"><h2>Fittings and valves</h2><p>Long-radius 90° elbow centre-to-end, and flanged gate valve face-to-face.</p>
<table><thead><tr><th>Item</th><th>ASME</th><th>EN</th><th>JIS</th></tr></thead><tbody>
<tr><th>90° LR elbow, centre to end (mm)</th><td class="n">${ELB_A[i]} <span class="sc-note">B16.9</span></td><td class="n">${ELB_A[i]} <span class="sc-note">10253-2, type 3D</span></td><td class="n">${f1(ELB_J[i])} <span class="sc-note">B2311</span></td></tr>
<tr><th>Gate valve, flanged, face to face (mm)</th><td class="n">${ga ?? '—'} <span class="sc-note">B16.10</span> <select data-gc aria-label="ASME valve class" style="width:auto;display:inline-block;padding:4px 6px">${ratOpts('asme', gc)}</select></td><td class="n">${g14 ?? '—'} <span class="sc-note">EN 558 series 14 (short, ex DIN F4)</span>${g15 ? `<br>${g15} <span class="sc-note">series 15 (long, ex DIN F5)</span>` : ''}</td><td class="n">—</td></tr></tbody></table>
<ul class="sc-note"><li>Elbows: all three use 1.5 × nominal size, so the centre-to-end matches; but the elbow OD follows its own pipe standard (see the pipe table).</li>${i < 2 ? '<li>The older DIN 2605 type 3 elbow is shorter at this size (about 28–29 mm): do not mix it with ASME takeoffs.</li>' : ''}
${ga != null ? `<li>Gate valves: an EN series 14 or 15 valve is not a drop-in replacement for an ASME Class ${gc} valve; the spool length changes by ${Math.abs(ga - g14)} mm (series 14)${g15 ? ` or ${Math.abs(ga - g15)} mm (series 15)` : ''}. The two EN lengths are the usual PN10/PN16 ones; higher PN ratings can use other series.</li>` : ''}<li>JIS valve face-to-face is not compared here.</li></ul></section>`; }

/* Both flanges centred: hole centres are offset by half the bolt-circle difference; the smaller of the two bolts still
   passes both holes while the offset is not more than (hole A + hole B)/2 - bolt. */
function mateResult() { const a = flgRow(mA.k, mA.i), b = flgRow(mB.k, mB.i); const miss = [[mA, a], [mB, b]].filter(x => !x[1]).map(x => `${fName(x[0].k)} at ${SIZES[x[0].i][0]}" / DN${SIZES[x[0].i][1]}`);
  if (miss.length) return [4, `${miss.join(' and ')}: not in this table, so there is nothing to compare.`];
  const same = mA.i === mB.i, sz = same ? '' : ` These are two different pipe sizes (${SIZES[mA.i][0]}" and ${SIZES[mB.i][0]}"): even if the bolts pass, the bores and gasket faces do not match. A reducer or a reducing flange is the normal answer.`;
  if (same && mA.k === mB.k) return [0, 'Same standard, size and rating: they bolt together.'];
  const n65 = [mA, mB].some(m => m.i === 6 && (m.k === 'PN10' || m.k === 'PN16')) ? ' DN65 flanges in PN10 and PN16 are also supplied with 4 holes: check the actual flange.' : '';
  if (a[3] !== b[3]) return [2, `${a[3]} bolts against ${b[3]} bolts: the holes cannot all line up.${n65}${sz}`];
  const dbc = Math.abs(a[2] - b[2]), off = dbc / 2, sm = a[6] <= b[6] ? a : b, lim = (a[5] + b[5]) / 2 - sm[6];
  const nums = `Bolt circles differ by ${f1(dbc)} mm (${f1(a[2])} vs ${f1(b[2])}), so each hole sits ${f1(off)} mm off its partner; ${sm[4][0] === 'M' ? 'an' : 'a'} ${sm[4]} bolt allows about ${f1(Math.max(0, lim))} mm.`;
  if (off > lim + .001) return [2, `${nums} The bolts will not pass.${n65}${sz}`];
  if (lim - off < .5) return [2, `${nums} Almost nothing is left for hole and bolt-circle tolerances, so treat it as not fitting.${n65}${sz}`];
  const chk = ` Also check the facing, gasket size and flange bore, and get the designer's approval before using this joint.${sz}`, bolt = Math.abs(a[6] - b[6]) > .05 ? ` The smaller ${sm[4]} bolt must be used: check it gives enough bolt load.` : '';
  if (!same) return [3, `${dbc < .05 ? `The drilling matches (${f1(a[2])} mm bolt circle, ${a[3]} bolts).` : `${nums} The bolts pass on paper.`}${bolt}${sz}`];
  if (dbc < .05) return bolt || stdOf(mA.k) !== stdOf(mB.k) ? [1, `Drilling matches: same ${f1(a[2])} mm bolt circle and ${a[3]} bolts.${bolt}${chk}`] : [1, `Same drilling: ${f1(a[2])} mm bolt circle and ${a[3]} × ${a[4]} bolts in both ratings. The lower rating governs the joint, and raised face height and thickness can differ, so check the bolt length.`];
  if (off > lim * .5) return [3, `${nums} On paper the bolts just pass, but hole and bolt-circle tolerances can use up what is left.${bolt}${chk}`];
  return [1, `${nums} The bolts pass.${bolt}${chk}`]; }
function overlay() { const a = flgRow(mA.k, mA.i), b = flgRow(mB.k, mB.i), R = Math.max(a[1], b[1]) / 2, s = 180 / R, cx = 200, cy = 200;
  const ring = (x, col, dash) => `<circle cx="${cx}" cy="${cy}" r="${(x[1] / 2 * s).toFixed(1)}" fill="none" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="6 4"' : ''}/>` + `<circle cx="${cx}" cy="${cy}" r="${(x[2] / 2 * s).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>` +
    Array.from({length: x[3]}, (_, k) => { const t = (k + .5) / x[3] * Math.PI * 2 - Math.PI / 2; return `<circle cx="${(cx + Math.cos(t) * x[2] / 2 * s).toFixed(1)}" cy="${(cy + Math.sin(t) * x[2] / 2 * s).toFixed(1)}" r="${(x[5] / 2 * s).toFixed(1)}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="1.5"/>`; }).join('');
  return `<svg viewBox="0 0 400 400" role="img" aria-label="Both flange bolt patterns drawn to scale on top of each other">${ring(a, '#1E40AF')}${ring(b, '#dc2626', true)}<text x="200" y="395" text-anchor="middle" font-size="12" fill="#475569">Drawn to scale · blue: A · red: B</text></svg>`; }
function mateRate() { const a = rate(stdOf(mA.k), ratName(mA.k), dT), b = rate(stdOf(mB.k), ratName(mB.k), dT); if (a == null || b == null) return `<p class="sc-note">At ${dT} °C at least one of these flanges has no listed rating: do not use this joint at that temperature.</p>`;
  const m = Math.min(a, b); return `<p class="sc-note"><b>Rating of this joint at ${dT} °C: ${f1(m)} bar</b>${Math.abs(a - b) < .05 ? '' : `, set by the weaker flange (${esc(fName(a < b ? mA.k : mB.k))})`}, carbon steel. Change the temperature in the ratings section below.</p>`; }
function flangeCard() { const a = flgRow(mA.k, mA.i), b = flgRow(mB.k, mB.i), sz = m => `${SIZES[m.i][0]}" / DN${SIZES[m.i][1]}`;
  const pick = (L, m) => `<fieldset><legend>Flange ${L}</legend><label>Standard<select data-mstd="${L}">${stdOpts(stdOf(m.k))}</select></label><label>Rating<select data-m="${L}">${ratOpts(stdOf(m.k), m.k)}</select></label><label>Size<select data-ms="${L}">${sizeOpts(m.i)}</select></label></fieldset>`;
  const ra = rate(stdOf(mA.k), ratName(mA.k), dT), rb = rate(stdOf(mB.k), ratName(mB.k), dT);
  const num = (h, x, y, d = f1) => { const [c, t] = diff(y, x); return `<tr><th>${h}</th><td class="n">${d(x)}</td><td class="n">${d(y)}</td><td class="n ${c}">${t || '—'}</td></tr>`; };
  const eq = (h, x, y) => `<tr><th>${h}</th><td class="n">${x}</td><td class="n">${y}</td><td class="n ${x === y ? 'd0' : 'd2'}">${x === y ? 'same' : 'different'}</td></tr>`;
  const body = a && b ? `<table class="sc-ab"><thead><tr><th></th><th>A: ${esc(a[0])}<br>${sz(mA)}</th><th>B: ${esc(b[0])}<br>${sz(mB)}</th><th>B − A</th></tr></thead><tbody>
${num('Flange OD (mm)', a[1], b[1])}${num('Bolt circle (mm)', a[2], b[2])}${eq('Number of bolts', a[3], b[3])}${eq('Bolt size', a[4], b[4])}${num('Bolt hole (mm)', a[5], b[5])}${num('Pipe OD (mm)', OD_OF[stdOf(mA.k)][mA.i], OD_OF[stdOf(mB.k)][mB.i])}${num(`Rating at ${dT} °C (bar, carbon steel)`, ra, rb)}</tbody></table>` : '';
  const [v, t] = mateResult();
  const pro = isPro() ? `<h3 style="font-size:16px;margin:16px 0 6px">Will they bolt together?</h3><div class="sc-verdict v${v === 3 ? 1 : v}"><b>${['Yes', 'Possible, with care', 'No', 'Not recommended', 'No data'][v]}.</b> ${esc(t)}</div>${v === 0 || v === 1 || v === 3 ? mateRate() : ''}${a && b ? `<div class="sc-ov1">${overlay()}</div>` : ''}`
    : `<div class="sc-lock" style="margin-top:14px"><b>Will they bolt together?</b><br>The answer with the reason, and both bolt patterns drawn to scale on top of each other, are part of Pipe Ref Pro.<br><button type="button" data-unlock>Unlock with Pro</button></div>`;
  return `<section class="sc-card" id="scFlg"><h2>Compare two flanges</h2><p>For each flange choose the standard, then its rating and size. The size buttons at the top set both.</p>
<div class="sc-mate">${pick('A', mA)}${pick('B', mB)}</div>
${body || `<div class="sc-verdict v4"><b>No data.</b> ${esc(t)}</div>`}
${a && b ? pro : ''}
<p class="sc-note" style="margin-top:12px">Same dimensions, different names: PN10 to PN40 share one drilling up to DN80, and JIS 16K and 20K share one drilling at every size. IS 6392 drilling is not listed: most Indian process projects order ASME B16.5 flanges.</p></section>`; }
function matCard() { const forms = ['All', 'Pipe', 'Forging', 'Fitting', 'Bolting', 'Plate'], rows = MAT.filter(r => matF === 'All' || r[0] === matF);
  return `<section class="sc-card"><h2>Material equivalents: ASTM vs EN vs IS vs JIS</h2><p>Nearest grades by chemistry and strength. They are <b>not identical</b>: impact testing, elevated-temperature properties and limits differ. Substitution needs the client's or code's approval.</p>
<div class="sc-filter">${forms.map(f => `<button type="button" class="sc-pick-b" data-mf="${f}" aria-pressed="${f === matF}" style="font:inherit;font-size:13px;padding:5px 10px;border:1px solid var(--rule,#dce3ee);border-radius:999px;background:${f === matF ? 'var(--accent,#1E40AF)' : 'var(--sheet,#fff)'};color:${f === matF ? '#fff' : 'var(--ink)'};cursor:pointer">${f}</button>`).join('')}</div>
<table><thead><tr><th>Form</th><th>Material</th><th>ASTM</th><th>EN</th><th>IS</th><th>JIS</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, k) => k < 2 ? `<td>${esc(c)}</td>` : `<td><b>${esc(c)}</b></td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="sc-note">IS shows a dash where there is no common Indian grade for that product; Indian process projects normally specify the ASTM grade.</p></section>`; }

function render() { const i = si, [nps, dn] = SIZES[i];
  P.innerHTML = `<div class="phead"><div><h1>Piping standards compared: ASME vs EN vs IS vs JIS</h1><p>Pick a size and see the same pipe, flange, elbow and gate valve in each standard side by side, with the differences that matter on site. Pressure-temperature ratings and material equivalents below.</p></div></div>
<div class="sc-pick" role="group" aria-label="Size">${SIZES.map(([n, d], k) => `<button type="button" data-s="${k}" aria-pressed="${k === i}">${n}"</button>`).join('')}</div>
<div class="sc-names"><div><span>ASME (NPS)</span><b>${nps}"</b></div><div><span>EN (DN)</span><b>DN ${dn}</b></div><div><span>IS (NB)</span><b>${dn} NB</b></div><div><span>JIS</span><b>${dn}A</b></div></div>
<div class="sc-key"><span class="d0">same</span><span class="d1">differs ≤ 0.5 mm</span><span class="d2">differs &gt; 0.5 mm</span></div>
${pipeCard(i)}${flangeCard()}${rateCard()}${fitCard(i)}${matCard()}
<section class="sc-card"><h2>Rules of thumb</h2><ul class="sc-note" style="font-size:14px">
<li><b>DN65 and DN125 are the traps:</b> ASME 73.0 / 141.3 mm against EN 76.1 / 139.7 mm. Never mix fittings or flanges across these.</li>
<li><b>JIS has its own ODs below 350A</b> (for example 165.2 mm for 150A against 168.3 mm). From 350A up, JIS and ASME ODs match.</li>
<li><b>Class 150 vs PN16:</b> some sizes line up by luck of a close bolt circle (DN150 is one), but the pressure ratings, facings and gaskets still differ. Use a proper adaptor or a dual-drilled flange approved by the designer.</li>
<li><b>Schedules are American:</b> EN and IS state a wall thickness, not a schedule; JIS uses schedules with slightly different values.</li></ul>
<p class="sc-note">Key dimensions only, compiled from public manufacturer and reference tables; material pairs are the nearest grades in common use, not an official equivalence. Confirm with the current edition of each standard and the project specification before fabrication or purchase.</p></section>`; }
render();
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-unlock')) { if (PRO) PRO.gate('Flange mating checker', 'The flange mating checker with to-scale overlay is part of Pipe Ref Pro. Pipe Ref Pro also adds:'); else if (window.openProSheet) window.openProSheet({title: 'Flange mating checker'}); return; }
  if (b.dataset.s != null) { si = mA.i = mB.i = +b.dataset.s; render(); }
  else if (b.hasAttribute('data-use')) { const p = picks(); for (const m of [mA, mB]) if (p[stdOf(m.k)]) m.k = p[stdOf(m.k)]; render(); P.querySelector('#scFlg').scrollIntoView({behavior: 'smooth', block: 'start'}); }
  else if (b.dataset.rg) { rg = b.dataset.rg; render(); }
  else if (b.dataset.mf) { matF = b.dataset.mf; render(); P.querySelector('[data-mf]')?.scrollIntoView({block: 'nearest'}); } });
P.addEventListener('change', e => { const r = e.target.closest('input[data-r]'); if (r) { const x = parseFloat(r.value), k = r.dataset.r; if (Number.isFinite(x)) { if (k === 'p') dP = Math.min(430, Math.max(0, x)); else dT = Math.min(450, Math.max(0, x)); } render(); return; }
  const s = e.target.closest('select'); if (!s) return; const d = s.dataset;
  if ('gc' in d) gc = s.value; else if (d.mstd) { const m = d.mstd === 'A' ? mA : mB; m.k = counterpart(m.k, s.value); } else if (d.m) (d.m === 'A' ? mA : mB).k = s.value; else if (d.ms) (d.ms === 'A' ? mA : mB).i = +s.value; else return;
  render(); P.querySelector('gc' in d ? '[data-gc]' : d.mstd ? `[data-mstd="${d.mstd}"]` : d.m ? `[data-m="${d.m}"]` : `[data-ms="${d.ms}"]`)?.focus({preventScroll: true}); });
