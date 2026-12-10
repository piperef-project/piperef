/* Vendor drawing checker (Pipe Ref Pro): read a vendor drawing (equipment GA, valve drawing, skid or package drawing) and find
   errors inside the drawing itself: nozzle table against the views, sizes, ratings and facings, flange rating against design
   conditions, test pressure, weights, title block and revisions, unfinished values. Mark it up and download it with comments.
   Files are read in this browser only (pdf.js Apache-2.0, pdf-lib MIT); nothing is uploaded. */
import * as PRO from './procore.js?v=20261210c';
import * as PJ from './proj.js?v=20261210c';
import {lib, readPage, U, dwgNo} from './pidtext.js?v=20261210c';
import {save as saveFile} from './xlsxw.js?v=20261210c';
import {Markup, exportPdf} from './mk.js?v=20261210c';
import {View, viewCss, tbHTML, loadPic, pdfLib} from './view.js?v=20261210c';
const P = document.getElementById('p-vdc');
const $ = s => P.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

viewCss('#p-vdc');
if (!document.getElementById('vd-css')) { const st = document.createElement('style'); st.id = 'vd-css'; st.textContent = `
#p-vdc .vd-note{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;color:var(--ink-2);background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 14px;margin:14px 0}
#p-vdc .vd-warn{background:#FFFBEB;border-color:#FCD34D;color:#78350F}:root[data-theme=dark] #p-vdc .vd-warn{background:#2a2108;border-color:#6b5414;color:#fde68a}
#p-vdc .vd-note svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;margin-top:1px}
#p-vdc .vd-b{font:inherit;font-size:13.5px;font-weight:600;border-radius:9px;padding:0 13px;min-height:38px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-vdc .vd-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}#p-vdc .vd-b:disabled{opacity:.45;cursor:not-allowed}
#p-vdc .vd-empty{border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:22px;display:grid;gap:12px;max-width:760px}
#p-vdc .vd-empty h2{margin:0;font-size:18px}#p-vdc .vd-empty p{margin:0;color:var(--ink-2);line-height:1.55}#p-vdc .vd-empty ul{margin:0;padding-left:20px;color:var(--ink-2);line-height:1.6}
#p-vdc .vd-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#p-vdc .vd-drop{border:2px dashed var(--rule-strong,#CBD5E1);border-radius:14px;background:var(--sheet);padding:18px;display:grid;gap:6px;justify-items:center;text-align:center;cursor:pointer}
#p-vdc .vd-drop.over{border-color:var(--accent);background:var(--paper)}#p-vdc .vd-drop b{font-size:15px}#p-vdc .vd-drop small{color:var(--muted);font-size:13px}
#p-vdc .vd-files{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}
#p-vdc .vd-files button{font:inherit;font-size:13px;font-weight:600;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);border-radius:999px;padding:6px 12px;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
#p-vdc .vd-files button.on{border-color:var(--accent);background:var(--accent-soft,#EEF3FD);color:var(--accent)}#p-vdc .vd-files i{font-style:normal;font-size:11.5px;font-weight:700;border-radius:999px;padding:0 6px;background:#FEE2E2;color:#991B1B}
#p-vdc .vd-files i.ok{background:#DCFCE7;color:#166534}
#p-vdc .vd-app{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:14px;margin-bottom:28px}
#p-vdc .vd-pane{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);display:flex;flex-direction:column;min-width:0;overflow:hidden}
#p-vdc .vd-ph{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--rule);flex-wrap:wrap;font-size:13px}
#p-vdc .vd-ph b{margin-right:auto;font-size:13.5px;overflow-wrap:anywhere}
#p-vdc .vd-pg{display:flex;gap:4px;align-items:center;color:var(--muted)}#p-vdc .vd-pg button{width:28px;height:28px;border-radius:8px;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);cursor:pointer}
#p-vdc .ik-v{position:relative;height:min(72vh,820px);background:#E9ECEF;overflow:hidden;touch-action:none;cursor:grab}:root[data-theme=dark] #p-vdc .ik-v{background:#1b2230}
#p-vdc .ik-v.drag{cursor:grabbing}#p-vdc .ik-v canvas{position:absolute;left:0;top:0;transform-origin:0 0}
#p-vdc .vd-side{display:grid;gap:12px;align-content:start}
#p-vdc .vd-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:12px 14px;display:grid;gap:8px;align-content:start}
#p-vdc .vd-card h3{margin:0;font-size:15px;display:flex;align-items:center;gap:8px}#p-vdc .vd-card h3 small{margin-left:auto;font-weight:500;color:var(--muted);font-size:12.5px}
#p-vdc .vd-sum{display:flex;gap:6px;flex-wrap:wrap}#p-vdc .vd-sum span{font-size:12.5px;font-weight:700;border-radius:999px;padding:2px 9px}
#p-vdc .vd-sum .fail{background:#FEE2E2;color:#991B1B}#p-vdc .vd-sum .warn{background:#FEF3C7;color:#92400E}#p-vdc .vd-sum .info{background:#DBEAFE;color:#1E40AF}
#p-vdc .vd-list{display:grid;gap:6px;max-height:min(60vh,640px);overflow:auto;padding-right:2px}
#p-vdc .vd-is{display:grid;grid-template-columns:auto 20px 1fr;gap:3px 8px;padding:8px 9px;border:1px solid var(--rule);border-radius:10px;font-size:13px;line-height:1.45;cursor:pointer;align-items:start}
#p-vdc .vd-is:hover,#p-vdc .vd-is.on{border-color:var(--accent)}#p-vdc .vd-is.on{background:var(--accent-soft,#EEF3FD)}
#p-vdc .vd-is input{margin:3px 0 0}#p-vdc .vd-is .ic{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:800 12px/1 system-ui;color:#fff}
#p-vdc .vd-is.fail .ic{background:#DC2626}#p-vdc .vd-is.warn .ic{background:#D97706}#p-vdc .vd-is.info .ic{background:#2563EB}
#p-vdc .vd-is .d{grid-column:3;color:var(--ink-2);font-size:12.5px}#p-vdc .vd-is small{grid-column:3;color:var(--muted);font-size:11.5px}
#p-vdc .vd-busy{color:var(--muted);font-size:13.5px;margin:0}#p-vdc .vd-busy:empty{display:none}
#p-vdc .vd-tw{overflow:auto;border:1px solid var(--rule);border-radius:10px;max-height:300px}
#p-vdc .vd-tw table{width:100%;border-collapse:collapse;font-size:12.5px}#p-vdc .vd-tw th,#p-vdc .vd-tw td{padding:5px 8px;border-bottom:1px solid var(--rule);text-align:left;white-space:nowrap}
#p-vdc .vd-tw th{background:var(--paper);position:sticky;top:0}
#p-vdc .vd-card[hidden]{display:none}
#p-vdc .vd-stabs{display:flex;gap:4px;background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:4px}
#p-vdc .vd-stabs button{flex:1;font:inherit;font-size:13.5px;font-weight:650;border:0;background:none;color:var(--ink-2);border-radius:9px;padding:8px;cursor:pointer}#p-vdc .vd-stabs button.on{background:var(--sheet);color:var(--accent);box-shadow:0 1px 3px rgba(0,0,0,.08)}
#p-vdc .vd-stabs i{font-style:normal;font-weight:600;color:var(--muted);font-size:12px}
#p-vdc .vd-ckp{margin:0;font-size:12.5px;color:var(--muted);line-height:1.45}#p-vdc .vd-ckt{display:flex;gap:8px;align-items:center;font-size:13px;font-weight:650;color:var(--ink-2)}
#p-vdc .vd-ckt select{font:inherit;font-size:13px;height:32px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet);color:var(--ink);padding:0 6px;flex:1}
#p-vdc .vd-ckh{margin:8px 0 2px;font-size:12.5px;color:var(--muted);font-weight:700}
#p-vdc .vd-ck{display:grid;grid-template-columns:20px 1fr auto;gap:4px 8px;padding:8px 9px;border:1px solid var(--rule);border-radius:10px;font-size:13px;line-height:1.4;align-items:start}
#p-vdc .vd-ck.ok{border-color:#86EFAC;background:rgba(22,163,74,.05)}#p-vdc .vd-ck.nok{border-color:#FCA5A5;background:rgba(220,38,38,.05)}
#p-vdc .vd-ck .no{font-size:11.5px;font-weight:700;color:var(--muted);padding-top:2px}#p-vdc .vd-ck small{display:block;color:var(--muted);font-size:12px;margin-top:2px}#p-vdc .vd-ck small.wy{font-style:italic}
#p-vdc .vd-ck input{grid-column:2/-1;font:inherit;font-size:12.5px;padding:5px 8px;border:1px solid var(--rule);border-radius:8px;background:var(--paper);color:var(--ink)}#p-vdc .vd-ck input[hidden]{display:none}
#p-vdc .vd-seg{display:inline-flex;border:1px solid var(--rule);border-radius:8px;overflow:hidden}#p-vdc .vd-seg button{font:inherit;font-size:11.5px;font-weight:650;border:0;border-left:1px solid var(--rule);background:var(--sheet);color:var(--muted);padding:4px 8px;cursor:pointer;white-space:nowrap}
#p-vdc .vd-seg button:first-child{border-left:0}#p-vdc .vd-seg button.on[data-ckv=ok]{background:#16A34A;color:#fff}#p-vdc .vd-seg button.on[data-ckv=nok]{background:#DC2626;color:#fff}
#p-vdc .vd-kv{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:13px}#p-vdc .vd-kv span{color:var(--muted)}
@media(max-width:1180px){#p-vdc .vd-app{grid-template-columns:1fr}#p-vdc .vd-list{max-height:none}}
@media(max-width:700px){#p-vdc .ik-v{height:60vh}}
`; document.head.appendChild(st); }

/* ------------------------------------------------------------ reference data */
const NPS = ['1/2', '3/4', '1', '1-1/2', '2', '3', '4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24', '26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', '58', '60'];
const NPS_NP = ['1/8', '1/4', '3/8', '1-1/4', '2-1/2', '3-1/2', '5'];   /* exist but not preferred in plant piping */
const DN = {15: '1/2', 20: '3/4', 25: '1', 32: '1-1/4', 40: '1-1/2', 50: '2', 65: '2-1/2', 80: '3', 90: '3-1/2', 100: '4', 125: '5', 150: '6', 200: '8', 250: '10', 300: '12', 350: '14', 400: '16', 450: '18', 500: '20', 550: '22', 600: '24', 650: '26', 700: '28', 750: '30', 800: '32', 850: '34', 900: '36', 1000: '40', 1050: '42', 1200: '48'};
const CLASSES = [150, 300, 400, 600, 900, 1500, 2500];
/* ASME B16.5 Group 1.1 (carbon steel, e.g. A105 / A216 WCB) working pressure, bar, at -29…38, 50, 100, 150, 200, 250, 300, 325, 350, 375, 400, 425, 450 °C */
const PT_T = [38, 50, 100, 150, 200, 250, 300, 325, 350, 375, 400, 425, 450];
const PT = {150: [19.6, 19.2, 17.7, 15.8, 13.8, 12.1, 10.2, 9.3, 8.4, 7.4, 6.5, 5.5, 4.6], 300: [51.1, 50.1, 46.6, 45.1, 43.8, 41.9, 39.8, 38.7, 37.6, 36.4, 34.7, 28.8, 23.0],
  600: [102.1, 100.2, 93.2, 90.2, 87.6, 83.9, 79.6, 77.4, 75.1, 72.7, 69.4, 57.5, 46.0], 900: [153.2, 150.4, 139.8, 135.2, 131.4, 125.8, 119.5, 116.1, 112.7, 109.1, 104.2, 86.3, 69.0],
  1500: [255.3, 250.6, 233.0, 225.4, 219.0, 209.7, 199.1, 193.6, 187.8, 181.8, 173.6, 143.8, 115.0], 2500: [425.5, 417.7, 388.3, 375.6, 365.0, 349.5, 331.8, 322.6, 313.0, 303.0, 289.3, 239.7, 191.7]};
const ptAt = (cl, t) => { const r = PT[cl]; if (!r || t > 450) return null; if (t <= 38) return r[0]; for (let i = 1; i < PT_T.length; i++) if (t <= PT_T[i]) return r[i - 1] + (r[i] - r[i - 1]) * (t - PT_T[i - 1]) / (PT_T[i] - PT_T[i - 1]); return null; };
/* ASME B16.10 face-to-face, flanged RF gate valves (mm) */
const FF_GATE = {150: {'2': 178, '3': 203, '4': 229, '6': 267, '8': 292, '10': 330, '12': 356, '14': 381, '16': 406, '18': 432, '20': 457, '24': 508}, 300: {'2': 216, '3': 283, '4': 305, '6': 403, '8': 419, '10': 457, '12': 502, '14': 762, '16': 838, '18': 914, '20': 991, '24': 1143}};

/* ------------------------------------------------------------ the vendor drawing checklist (shared with Equipment data check) */
let CKD = null; try { CKD = JSON.parse(document.getElementById('eq-data').textContent).dwg; } catch (e) {}
const CK_TYPES = [['ves', 'Vessels & columns'], ['hex', 'Heat exchangers'], ['rot', 'Rotating'], ['tnk', 'Tanks'], ['htr', 'Fired heaters'], ['pkg', 'Packages & skids'], ['none', 'General only']];
const ckType = f => { const A = U((f.pages || []).map(p => p.text).join(' ')); return f.kind === 'Skid or package' ? 'pkg' : f.kind === 'Valve' ? 'none' : /EXCHANGER|AIR\s*COOLER|REBOILER|CONDENSER|\bCOOLER\b|\bTEMA\b/.test(A) ? 'hex' : /\bPUMP\b|COMPRESSOR|TURBINE|BLOWER|\bFAN\b/.test(A) ? 'rot' : /\bTANK\b|API\s*650/.test(A) ? 'tnk' : /HEATER|FURNACE|\bBOILER\b/.test(A) ? 'htr' : 'ves'; };
const ckSections = f => !CKD ? [] : [...(CKD.gen || []), ...(f.ck.t !== 'none' ? (CKD.type || {})[f.ck.t] || [] : [])];

/* ------------------------------------------------------------ reading */
const S = {files: [], cur: -1, pg: 1, sel: -1, mk: null, view: null};
const normSize = s => { let t = U(s).replace(/["”]|''|\bIN(CH)?\b|\bNPS\b|\bNB\b/g, '').trim(); const dn = /^(?:DN\s*)?(\d{2,4})(?:\s*(?:MM|DN))?$/.exec(t);
  if (/^DN/.test(U(s)) || (dn && +dn[1] >= 15 && DN[+dn[1]] && !/\d\s*["”]/.test(s))) { const v = DN[+(dn ? dn[1] : t.replace(/\D/g, ''))]; if (v) return {nps: v, raw: s}; }
  t = t.replace(/\s+/g, '').replace(/^(\d+)(\d\/\d)$/, '$1-$2').replace(/^(\d+)\.5$/, (m, a) => a + '-1/2').replace(/^0\.5$/, '1/2').replace(/^0\.75$/, '3/4').replace(/^(\d+)\.0+$/, '$1');
  return /^(\d+(-\d\/\d)?|\d\/\d)$/.test(t) ? {nps: t, raw: s} : null; };
const rateOf = s => { const m = /(?:CL(?:ASS)?\.?\s*|ANSI\s*|PN\s*)?(\d{3,4})\s*(?:#|LBS?\b)?/.exec(U(s)); return m ? +m[1] : null; };
const FACE = /\b(RF|RTJ|FF|LJ|SW|BW|NPT|SCRD|THD|MFM|TG|FFW)\b/;
const MARK = /^(?:[A-Z]{1,3}[- ]?\d{1,3}[A-Z]?|[A-Z]\d?)$/;
function rowsOf(runs) { const H = runs.filter(r => Math.abs(r.b[3] - r.b[1]) < r.h * 2.2); H.sort((a, b) => a.cy - b.cy); const rows = [];
  for (const r of H) { const row = rows.find(w => Math.abs(w.cy - r.cy) < Math.max(w.h, r.h) * .55); if (row) { row.items.push(r); row.h = Math.max(row.h, r.h); } else rows.push({cy: r.cy, h: r.h, items: [r]}); }
  rows.forEach(w => { w.items.sort((a, b) => a.b[0] - b.b[0]); w.text = w.items.map(i => i.s).join(' | '); }); return rows.sort((a, b) => a.cy - b.cy); }
function nozzleTable(rows) { /* header row with a mark column and a size column */
  for (let i = 0; i < rows.length; i++) { const r = rows[i], t = U(r.text); if (!/\bSIZE\b/.test(t) || !/\b(NOZZLE|NOZ\.?|MARK|CONN(?:ECTION)?S?|TAG|TP|TIE[- ]?IN|TERMINAL|ITEM|ID)\b/.test(t) || !/\b(RATING|CLASS|PRESS|FACING|FACE|FLANGE|TYPE|SERVICE|DESCRIPTION|DUTY)\b/.test(t)) continue;
    const cols = r.items.map(it => { const u = U(it.s); return {x0: it.b[0], x1: it.b[2], cx: it.cx, k: /\bSIZE\b|\bNPS\b|\bDN\b/.test(u) ? 'size' : /RATING|CLASS|PRESS/.test(u) ? 'rating' : /FACING|FACE/.test(u) ? 'face' : /SERVICE|DESCRIPTION|DUTY/.test(u) ? 'svc' : /NOZZLE|NOZ|MARK|CONN|TAG|TP|TIE|TERMINAL|ITEM|^ID$/.test(u) ? 'mark' : /STD|STANDARD|FLANGE|TYPE/.test(u) ? 'std' : /ELEV|EL\.|PROJ|ORIENT|ANGLE|LOCATION/.test(u) ? 'pos' : 'x', h: it.s}; });
    if (!cols.some(c => c.k === 'mark')) continue; if (cols[0].k !== 'mark') { const m = cols.find(c => c.k === 'mark'); cols.splice(cols.indexOf(m), 1); cols.unshift(m); }
    const colOf = it => { let best = null, bd = 1e9; for (const c of cols) { const d = it.cx < c.x0 ? c.x0 - it.cx : it.cx > c.x1 ? it.cx - c.x1 : 0; if (d < bd) { bd = d; best = c; } } return best; };
    const out = [], x0 = Math.min(...r.items.map(i => i.b[0])) - r.h * 4, x1 = Math.max(...r.items.map(i => i.b[2])) + r.h * 6; let miss = 0, y = r.cy, bottom = r.b;
    for (let j = i + 1; j < rows.length && miss < 2; j++) { const w = rows[j], its = w.items.filter(it => it.cx > x0 && it.cx < x1); if (!its.length) continue; if (w.cy - y > Math.max(r.h, w.h) * 4.5) break;
      const cell = {}; for (const it of its) { const c = colOf(it); cell[c.k] = ((cell[c.k] || '') + ' ' + it.s).trim(); }
      const mk = U(cell.mark || '').replace(/\s+/g, ''); if (!MARK.test(mk)) { miss++; continue; } miss = 0; y = w.cy;
      out.push({mark: mk, size: cell.size || '', rating: cell.rating || '', face: cell.face || '', svc: cell.svc || '', std: cell.std || '', pos: cell.pos || '', raw: w.text, b: [Math.min(...its.map(q => q.b[0])), Math.min(...its.map(q => q.b[1])), Math.max(...its.map(q => q.b[2])), Math.max(...its.map(q => q.b[3]))]}); }
    if (out.length >= 2) { const bb = [x0, r.b ? 0 : 0, x1, 0]; return {head: cols.map(c => c.k), rows: out, box: [Math.min(...out.map(o => o.b[0]), x0 + r.h * 4), r.cy - r.h, Math.max(...out.map(o => o.b[2]), ...r.items.map(q => q.b[2])) + r.h * 4, Math.max(...out.map(o => o.b[3]))]}; } }
  return null; }
const num = s => parseFloat(String(s).replace(/,(?=\d{3}\b)/g, '').replace(',', '.'));
function pressure(t, key) { const m = new RegExp('(?:' + key + ')' + '[^\\n0-9]{0,40}?(-?[\\d.,]+)\\s*(?:/\\s*(?:FV|-?[\\d.,]+)\\s*)?(BAR\\s*\\(?G\\)?|BARG|BAR|KG\\s*/\\s*CM2?\\s*G?|KSC|PSIG?|MPA\\s*G?|KPA\\s*G?)', 'i').exec(t); if (!m) return null;
  let v = num(m[1]); const u = m[2].toUpperCase(); if (/PSI/.test(u)) v *= .0689476; else if (/MPA/.test(u)) v *= 10; else if (/KPA/.test(u)) v /= 100; else if (/KG|KSC/.test(u)) v *= .980665; return {v, raw: m[0]}; }
function temperature(t, key) { const m = new RegExp('(?:' + key + ')' + '[^\\n0-9-]{0,40}?(-?[\\d.]+)\\s*(?:/\\s*-?[\\d.]+\\s*)?°?\\s*(DEG\\.?\\s*C|°?C\\b|DEG\\.?\\s*F|°?F\\b)', 'i').exec(t); if (!m) return null;
  let v = num(m[1]); if (/F/.test(m[2].toUpperCase())) v = (v - 32) / 1.8; return {v, raw: m[0]}; }
function weight(t, key) { const m = new RegExp('(?:' + key + ')' + '[^\\n0-9]{0,30}?([\\d.,]+)\\s*(KG|KGS|TONNES?|TONS?|T\\b|LBS?)', 'i').exec(t); if (!m) return null; let v = num(m[1]); const u = m[2].toUpperCase(); if (/^T/.test(u)) v *= 1000; if (/LB/.test(u)) v *= .4536; return {v, raw: m[0]}; }
const findBoxes = (pages, re) => { const out = []; pages.forEach(p => p.runs.forEach(r => { if (re.test(U(r.s))) out.push({n: p.n, b: r.b}); })); return out; };

async function analyse(f) { const L = await lib(); const doc = f.doc || (f.doc = await L.getDocument({data: new Uint8Array(await f.blob.arrayBuffer())}).promise); const pages = [];
  for (let n = 1; n <= doc.numPages; n++) { const p = await readPage(await doc.getPage(n)); p.n = n; p.rows = rowsOf(p.runs); p.text = p.rows.map(r => r.text).join('\n'); pages.push(p); }
  f.pages = pages; const all = pages.map(p => p.text).join('\n'), A = U(all), I = [], add = (s, t, d, at) => I.push({s, t, d, at: at || []});
  if (!all.replace(/\s/g, '').length) { add('fail', 'No text in this PDF', 'It looks like a scan, so nothing can be read. Ask the vendor for a PDF exported from CAD.'); f.issues = I; return; }
  /* kind of drawing */
  const tbl = pages.map(p => ({p, t: nozzleTable(p.rows)})).find(x => x.t); f.table = tbl ? tbl.t : null; f.tablePg = tbl ? tbl.p.n : 0;
  const isValve = !f.table && /\bVALVE\b/.test(A); f.kind = f.table ? (/\b(SKID|PACKAGE|MODULE|TIE[- ]?IN|TERMINAL POINT)\b/.test(A) ? 'Skid or package' : 'Equipment') : isValve ? 'Valve' : 'Drawing';
  /* title block */
  const p1 = pages[0], lab = (/(?:DWG|DRAWING|DOC(?:UMENT)?|VENDOR\s*DOC)\.?\s*(?:NO|NUMBER)\.?\s*:?\s*\|?\s*([A-Z0-9][A-Z0-9\-_.\/]{4,})/.exec(A) || [])[1], auto = dwgNo(p1.runs, p1.W, p1.H), dn = lab || (auto && !/^\d{1,2}[-./]\d{1,2}[-./]\d{2,4}$/.test(auto) ? auto : '');
  f.dwg = dn || ''; if (!dn) add('warn', 'No drawing number found', 'The title block should carry the vendor drawing number (and your purchase order or document number).');
  const revs = [...A.matchAll(/\bREV(?:ISION)?\.?\s*(?:NO\.?)?\s*:?\s*\|?\s*([A-Z]|\d{1,2})\b(?!\s*[-\/.]\d)/g)].map(m => m[1]); f.rev = revs.length ? revs[revs.length - 1] : '';
  const dateRe = /\b(\d{1,2}[-./](?:\d{1,2}|[A-Z]{3})[-./]\d{2,4}|\d{4}-\d{2}-\d{2})\b/;
  const revRows = pages.flatMap(p => p.rows).filter(w => dateRe.test(U(w.text)) && /^[A-Z0-9]{1,2}$/.test(U(w.items[0].s).trim())).map(w => U(w.items[0].s).trim());
  if (revRows.length) { const top = [...revRows].sort((a, b) => a.localeCompare(b, undefined, {numeric: true})).pop(); f.revTable = top;
    if (f.rev && top !== f.rev) add('warn', `Revision ${f.rev} in the title block, but ${top} in the revision table`, 'The latest entry in the revision table should match the revision in the title block.', findBoxes(pages, new RegExp('^' + top + '$|REV')).slice(0, 3)); }
  else if (!f.rev) add('warn', 'No revision found', 'No revision in the title block and no revision table with dates.');
  if (!/SCALE/.test(A)) add('info', 'No scale stated', 'State the scale, or NTS, in the title block.');
  const st = (/STATUS\s*:?\s*\|?\s*((?:ISSUED\s+)?(?:PRELIMINARY|FOR APPROVAL|FOR REVIEW|FOR INFORMATION|APPROVED FOR CONSTRUCTION|FOR CONSTRUCTION|AS BUILT|CERTIFIED|FOR COMMENTS?))/.exec(A)) || /\b(PRELIMINARY|FOR APPROVAL|FOR REVIEW|FOR INFORMATION|APPROVED FOR CONSTRUCTION|FOR CONSTRUCTION|AS BUILT|CERTIFIED|FOR COMMENTS?)\b/.exec(A); f.status = st ? st[1] : '';
  if (/PRELIMINARY/.test(A)) add('info', 'Marked PRELIMINARY', 'Check the status is right for this issue: a preliminary drawing cannot be approved for fabrication.', findBoxes(pages, /PRELIMINARY/));
  /* unfinished values */
  const ph = []; pages.forEach(p => p.runs.forEach(r => { const u = U(r.s); if (/\b(TBA|TBC|TBD|T\.B\.[ACD]\.?|HOLD|LATER|TO BE ADVISED|TO BE CONFIRMED)\b|\?{2,}|\bX{2,}X*\b/.test(u) && !/HOLDER|HOLD[- ]DOWN|HOLDING/.test(u)) ph.push({n: p.n, b: r.b, s: r.s}); }));
  ph.forEach(x => add('fail', `Unfinished value: "${x.s.slice(0, 50)}"`, 'TBA, TBC, HOLD or a placeholder must be closed before the drawing can be approved.', [x]));
  /* units */
  if (!/ALL DIMENSIONS?\s*(ARE\s*)?IN\s*(MM|MILLIMET|INCH)|DIMENSIONS?\s*(ARE\s*)?(SHOWN\s*)?IN\s*(MM|MILLIMET|INCH)|DIMS\.?\s*IN\s*(MM|INCH)|UNITS?\s*:?\s*(MM|INCH)|\(MM\)|IN MM\b/.test(A)) add('warn', 'No unit note', 'Add "ALL DIMENSIONS IN MM" (or inches) so the dimensions cannot be misread.');
  /* design data */
  const dp = pressure(all, 'DESIGN\\s*PRESS(?:URE)?|D\\.?\\s*P\\.?(?=\\s*[:=])'), dt = temperature(all, 'DESIGN\\s*TEMP(?:ERATURE|\\.)?|D\\.?\\s*T\\.?(?=\\s*[:=])'), tp = pressure(all, '(?:HYDRO(?:STATIC)?\\s*)?TEST\\s*PRESS(?:URE)?|HYDRO\\s*TEST');
  f.design = {dp, dt, tp};
  if (dp && tp && tp.v < dp.v * 1.3 - .05 && !/PNEUMATIC/.test(A)) add('warn', `Test pressure ${tp.v.toFixed(1)} bar is below 1.3 × design (${(dp.v * 1.3).toFixed(1)} bar)`, 'ASME VIII-1 UG-99 hydrotest is at least 1.3 × MAWP × stress ratio; B31.3 piping is 1.5 ×. Check the basis.', findBoxes(pages, /TEST\s*PRESS|HYDRO/));
  if (f.kind !== 'Drawing' && f.kind !== 'Valve' && !dp) add('info', 'No design pressure found', 'Equipment and package drawings normally show design pressure and temperature, needed to check the flange ratings.');
  /* weights */
  const we = weight(all, '(?:EMPTY|ERECTION|DRY|SHIPPING|TRANSPORT)\\s*(?:WT\\.?|WEIGHT|MASS)'), wo = weight(all, 'OPERATING\\s*(?:WT\\.?|WEIGHT|MASS)'), wt = weight(all, '(?:TEST|FLOODED|HYDROTEST|FULL\\s*OF\\s*WATER)\\s*(?:WT\\.?|WEIGHT|MASS)');
  f.weights = {we, wo, wt};
  if (we && wo && wo.v < we.v * .999) add('fail', 'Operating weight is less than empty weight', `Empty ${Math.round(we.v)} kg, operating ${Math.round(wo.v)} kg.`, findBoxes(pages, /WEIGHT|WT\./));
  if (we && wt && wt.v < we.v * .999) add('fail', 'Test weight is less than empty weight', `Empty ${Math.round(we.v)} kg, test ${Math.round(wt.v)} kg.`, findBoxes(pages, /WEIGHT|WT\./));
  if (f.kind === 'Equipment' || f.kind === 'Skid or package') { if (!we && !wo && !wt) add('warn', 'No weights found', 'Show empty, operating and test weights: they are needed for lifting, foundations and supports.'); else if (!wo || !wt) add('info', `Weights: ${[we && 'empty', wo && 'operating', wt && 'test'].filter(Boolean).join(', ')} found`, `Missing: ${[!we && 'empty', !wo && 'operating', !wt && 'test'].filter(Boolean).join(', ')}.`); }
  /* nozzle table */
  if (f.table) { const T = f.table, pn = f.tablePg, onPg = b => ({n: pn, b}), seen = new Map(), low = {};
    for (const r of T.rows) { if (seen.has(r.mark)) add('fail', `Nozzle ${r.mark} listed twice`, 'Each nozzle or connection mark must be unique.', [onPg(seen.get(r.mark).b), onPg(r.b)]); else seen.set(r.mark, r);
      const sz = normSize(r.size), cl = rateOf(r.rating), face = FACE.exec(U(r.face + ' ' + r.rating))?.[1] || '';
      r.nps = sz ? sz.nps : ''; r.cl = cl; r.fc = face;
      if (T.head.includes('size') && !r.size) add('fail', `${r.mark}: no size`, 'The size column is empty for this nozzle.', [onPg(r.b)]);
      else if (r.size && !sz) add('warn', `${r.mark}: size "${r.size}" not understood`, 'Use NPS (inches) or DN.', [onPg(r.b)]);
      else if (sz && !NPS.includes(sz.nps)) add(NPS_NP.includes(sz.nps) ? 'info' : 'fail', `${r.mark}: ${sz.nps}" is ${NPS_NP.includes(sz.nps) ? 'a non-preferred size' : 'not a standard pipe size'}`, NPS_NP.includes(sz.nps) ? 'Sizes such as 1-1/4", 2-1/2", 3-1/2" and 5" are usually avoided in plant piping: ask the vendor to use the next standard size.' : 'Check the size: there is no such NPS.', [onPg(r.b)]);
      if (T.head.includes('rating') && !r.rating) add('fail', `${r.mark}: no rating`, 'The rating column is empty for this nozzle.', [onPg(r.b)]);
      else if (cl && !CLASSES.includes(cl) && !/PN/.test(U(r.rating)) && !/\b(3000|6000|9000)\b/.test(String(cl))) add('fail', `${r.mark}: Class ${cl} is not an ASME B16.5 class`, 'Flange classes are 150, 300, 400, 600, 900, 1500 and 2500.', [onPg(r.b)]);
      if (T.head.includes('face') && !r.face) add('warn', `${r.mark}: no facing`, 'State RF, RTJ or FF for each flanged nozzle.', [onPg(r.b)]);
      if (face === 'RTJ' && cl && cl <= 150) add('warn', `${r.mark}: RTJ facing at Class ${cl}`, 'Ring joints are unusual at Class 150: check against the piping class.', [onPg(r.b)]);
      if (face === 'FF' && cl && cl >= 300) add('warn', `${r.mark}: flat face at Class ${cl}`, 'Flat face is normally only used at Class 150 (cast iron, non-metallic mating flanges).', [onPg(r.b)]);
      if (sz && parseFloat(sz.nps) > 24 && !/B16\.47|MSS[- ]?SP[- ]?44|API\s*605/.test(U(r.std + ' ' + r.rating) + A)) add('warn', `${r.mark}: ${sz.nps}" flange without B16.47 series`, 'Flanges above 24" must say ASME B16.47 Series A or Series B: they do not bolt together.', [onPg(r.b)]);
      if (cl && dp && dt && PT[cl]) { const cap = ptAt(cl, dt.v); if (cap != null && dp.v > cap + .05) (low[cl] = low[cl] || {cap, rows: []}).rows.push(r); } }
    for (const [cl, x] of Object.entries(low)) add('fail', `Class ${cl} too low for ${dp.v.toFixed(1)} bar at ${Math.round(dt.v)} °C: ${x.rows.map(r => r.mark).join(', ')}`, `ASME B16.5 Group 1.1 (carbon steel) Class ${cl} allows about ${x.cap.toFixed(1)} bar at ${Math.round(dt.v)} °C. The next class that holds is Class ${CLASSES.find(c => PT[c] && ptAt(c, dt.v) >= dp.v) || '?'}. Check the flange material group and the rating.`, x.rows.map(r => onPg(r.b)));
    /* marks on the views */
    const inTable = b => b[1] >= T.box[1] - 2 && b[3] <= T.box[3] + 2 && b[0] >= T.box[0] - 40 && b[2] <= T.box[2] + 40;
    const onViews = new Map(); pages.forEach(p => p.runs.forEach(r => { const u = U(r.s).replace(/\s+/g, ''); if (!MARK.test(u) || (p.n === pn && inTable(r.b))) return; if (!/\d/.test(u) && u.length < 2) return; (onViews.get(u) || onViews.set(u, []).get(u)).push({n: p.n, b: r.b}); }));
    for (const r of T.rows) if ((/\d/.test(r.mark) || r.mark.length > 1) && !onViews.has(r.mark)) add('warn', `${r.mark} is in the table but not marked on any view`, 'Every nozzle in the table should be tagged on the drawing, so its position and orientation can be checked.', [onPg(r.b)]);
    const prefixes = new Set(T.rows.map(r => r.mark.replace(/[- ]?\d.*$/, '')));
    for (const [m, at] of onViews) if (/\d/.test(m) && prefixes.has(m.replace(/[- ]?\d.*$/, '')) && !seen.has(m)) add('warn', `${m} is on the drawing but not in the nozzle table`, 'Add it to the table with size, rating, facing and service, or remove the tag.', at.slice(0, 3)); }
  else if (f.kind !== 'Valve') add('info', 'No nozzle or connection table found', 'Looked for a table with a nozzle (mark, tag, connection) column and a size column. If the drawing has one, it may be drawn as lines without text, or split across cells.');
  /* valve drawings */
  if (f.kind === 'Valve') { const need = [['Size', /\b\d{1,2}(?:-\d\/\d)?\s*["”]|\bDN\s*\d{2,4}|\bNPS\s*\d|\bSIZE\b/], ['Pressure class', /\bCL(?:ASS)?\.?\s*\d{3,4}|\b\d{3,4}\s*(#|LB)|\bPN\s*\d{2}/], ['End connection', /\b(RF|RTJ|BW|SW|NPT|FLANGED|BUTT\s*WELD|SOCKET\s*WELD|THREADED|WAFER|LUG)\b/],
      ['Body material', /\b(A216|A217|A352|A351|A105|A182|A350|A995|A890|WCB|WCC|LCC|CF8M?|CF3M?|F316L?|F304L?)\b/], ['Trim', /\bTRIM\b/], ['Design standard', /\b(API\s*(600|602|603|6D|594|608|609|623|599)|B16\.34|BS\s*\d{4}|ISO\s*\d{4,5})\b/], ['Face-to-face dimension', /FACE[- ]TO[- ]FACE|\bF\s*[-\/]\s*F\b|END[- ]TO[- ]END|\bL\s*=/], ['Operator', /HAND\s*WHEEL|HANDWHEEL|GEAR|ACTUATOR|LEVER|OPERATOR/]];
    for (const [k, re] of need) if (!re.test(A)) add('warn', `Valve drawing: no ${k.toLowerCase()} found`, `Check the drawing states the ${k.toLowerCase()}.`);
    const ff = /(FACE[- ]TO[- ]FACE|\bF\s*[-\/]\s*F\b)[^\n0-9]{0,15}(\d{2,4}(?:\.\d)?)/.exec(A), cl = rateOf((/\bCL(?:ASS)?\.?\s*\d{3,4}|\b\d{3,4}\s*(#|LB)/.exec(A) || [''])[0]), sz = (/\b(\d{1,2})\s*["”]/.exec(A) || [])[1];
    if (ff && /\bGATE\b/.test(A) && /\bRF\b/.test(A) && cl && FF_GATE[cl] && sz && FF_GATE[cl][sz]) { const want = FF_GATE[cl][sz], got = num(ff[2]); if (Math.abs(got - want) > 2) add('fail', `Face-to-face ${got} mm, B16.10 gives ${want} mm`, `ASME B16.10 face-to-face for a ${sz}" Class ${cl} RF gate valve is ${want} mm. Check the dimension or the valve type.`, findBoxes(pages, /FACE[- ]TO[- ]FACE|F\s*[-\/]\s*F/)); } }
  const order = {fail: 0, warn: 1, info: 2}; I.sort((a, b) => order[a.s] - order[b.s]); I.forEach((x, i) => { x.id = i; x.pick = x.s !== 'info'; }); f.issues = I; }

/* ------------------------------------------------------------ page */
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
let bar = null;
function shell() { P.innerHTML = `<div class="phead"><div><h1>Vendor drawing checker</h1><p>Drop a vendor drawing (equipment GA, nozzle drawing, valve drawing or skid and package drawing) and Pipe Ref reads it for errors inside the drawing itself: the nozzle table against the views, sizes, ratings and facings, flange ratings against the design conditions, test pressure, weights, the title block and unfinished values. Cloud the issues, add your comments and download the marked-up PDF.</p></div></div>
  <div class="vd-note">${LOCK}<span><b>Vendor drawings are never uploaded.</b> They are read in this browser only.</span></div>
  <div class="vd-note vd-warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg><span><b>This tool does basic checks only.</b> It reads the text on the drawing and flags simple errors such as missing or mismatched values. It does not understand the design. The real engineering review (layout, orientation, access, loads, materials, process and safety) must be done by you: check the drawing yourself and write your own comments.</span></div><div id="vdBody"></div>`; }
function paint() { const B = $('#vdBody'); if (!B) return;
  if (!PRO.active()) { B.innerHTML = `<div class="vd-empty"><h2>The vendor drawing checker is part of Pipe Ref Pro</h2><p>It does the first pass of a vendor drawing review for you:</p>
    <ul><li>Nozzle table against the views: every mark tagged, no duplicates, nothing missing</li><li>Sizes, ratings and facings: non-standard sizes, unknown classes, RTJ at Class 150, B16.47 series above 24"</li><li>Flange class against design pressure and temperature (B16.5 Group 1.1)</li><li>Test pressure, weights, title block and revision table, unit note</li><li>TBA, TBC and HOLD values flagged on the drawing</li><li>Valve drawings: class, ends, materials, trim, standard and B16.10 face-to-face</li><li>The vendor drawing checklist alongside the drawing, with OK / Not OK and remarks</li><li>Markup tools and a PDF with comments to send back to the vendor</li></ul>
    <div class="vd-row"><button type="button" class="vd-b pri" data-a="pro">See Pipe Ref Pro</button><button type="button" class="vd-b" data-a="key">I have a Pro key</button></div></div>`; return; }
  B.innerHTML = `<div id="vdProj"></div><label class="vd-drop" id="vdDrop"><b>Drop vendor drawing PDFs</b><small>Equipment GA, nozzle, valve, skid or package drawings · PDF exported from CAD</small><input type="file" accept=".pdf,application/pdf" multiple hidden></label>
   <div class="vd-files" id="vdFiles"></div><p class="vd-busy" id="vdBusy" role="status"></p><div id="vdMain"></div>`;
  bar = PJ.mountBar($('#vdProj'), {kind: 'vendor', onLoad: (fs, recs) => addFiles(fs, recs)}); paintFiles(); if (S.cur >= 0) openFile(S.cur); }
function paintFiles() { const el = $('#vdFiles'); if (!el) return; el.innerHTML = S.files.map((f, i) => { const n = f.issues ? f.issues.filter(x => x.s !== 'info').length : null;
  return `<button type="button" data-f="${i}" class="${i === S.cur ? 'on' : ''}">${esc(f.name)}${n == null ? ' …' : `<i class="${n ? '' : 'ok'}">${n ? n + ' issue' + (n > 1 ? 's' : '') : 'OK'}</i>`}</button>`; }).join(''); }
async function addFiles(list, recs) { const pdfs = [...list].filter(f => /\.pdf$/i.test(f.name) || /pdf/.test(f.type)); if (!pdfs.length) return;
  if (!recs && bar) bar.keep(pdfs).catch(() => {});
  for (let k = 0; k < pdfs.length; k++) { const f = pdfs[k], key = f.name + '|' + f.size; if (S.files.some(x => x.key === key)) continue; S.files.push({key, name: f.name, blob: f, rec: recs ? recs[k] : null, marks: {}}); }
  paintFiles(); const busy = $('#vdBusy');
  for (let i = 0; i < S.files.length; i++) { const f = S.files[i]; if (f.issues) continue; busy.textContent = `Reading ${f.name}…`;
    try { await analyse(f); f.ck = {t: ckType(f), st: {}, rm: {}}; if (f.rec) { const all = (await PJ.setting('vdc')) || {}, o = all[f.rec.id] || {}; if (o.m || o.ck) { f.marks = o.m || {}; if (o.ck) f.ck = o.ck; } else f.marks = o; } } catch (e) { console.error(e); f.issues = [{s: 'fail', t: 'This PDF could not be read', d: String(e.message || e), at: [], id: 0}]; f.ck = f.ck || {t: 'none', st: {}, rm: {}}; }
    paintFiles(); if (S.cur < 0) openFile(i); }
  busy.textContent = ''; }
function openFile(i) { const f = S.files[i]; if (!f || !f.issues) return; S.cur = i; S.pg = 1; S.sel = -1; paintFiles();
  const cnt = k => f.issues.filter(x => x.s === k).length;
  $('#vdMain').innerHTML = `<div class="vd-app"><section class="vd-pane"><div class="vd-ph"><b>${esc(f.name)} <small style="font-weight:500;color:var(--muted)">· ${esc(f.kind || '')}${f.dwg ? ' · ' + esc(f.dwg) : ''}${f.rev ? ' · Rev ' + esc(f.rev) : ''}</small></b><span class="vd-pg" id="vdPg"></span></div><div class="ik-tb" id="vdTb" role="toolbar" aria-label="Markup tools"></div><div id="vdV"></div><input type="file" id="vdPic" accept="image/*" hidden></section>
   <aside class="vd-side"><div class="vd-stabs" role="tablist"><button type="button" role="tab" data-side="is" class="on" aria-selected="true">Issues</button><button type="button" role="tab" data-side="ck" aria-selected="false">Checklist<i id="vdCkN"></i></button></div>
    <section class="vd-card" id="vdCk" hidden></section><section class="vd-card" id="vdIs"><h3>Issues <small>first pass: confirm by eye</small></h3><div class="vd-sum">${cnt('fail') ? `<span class="fail">${cnt('fail')} error${cnt('fail') > 1 ? 's' : ''}</span>` : ''}${cnt('warn') ? `<span class="warn">${cnt('warn')} to check</span>` : ''}${cnt('info') ? `<span class="info">${cnt('info')} note${cnt('info') > 1 ? 's' : ''}</span>` : ''}${!f.issues.length ? '<span class="info">No issues found</span>' : ''}</div>
     ${f.issues.length ? `<div class="vd-row"><button type="button" class="vd-b" data-a="cloud" style="min-height:34px;font-size:12.5px">Cloud ticked issues on the drawing</button></div>` : ''}<div class="vd-list" id="vdList">${f.issues.map(x => `<div class="vd-is ${x.s}" data-i="${x.id}" tabindex="0"><input type="checkbox" data-pick="${x.id}" ${x.pick ? 'checked' : ''} aria-label="Include in clouds"><span class="ic">${{fail: '!', warn: '?', info: 'i'}[x.s]}</span><b>${esc(x.t)}</b><div class="d">${esc(x.d)}</div>${x.at.length ? `<small>Sheet ${x.at[0].n}${x.at.length > 1 ? ` · ${x.at.length} places` : ''} · tap to zoom</small>` : ''}</div>`).join('')}</div></section>
    ${dataCard(f)}</aside></div>`;
  paintCk(f); S.view = new View($('#vdV')); S.mk = new Markup(S.view, {save: items => { if (items.length) f.marks[S.pg] = items; else delete f.marks[S.pg]; persist(f); }, onChange: paintTb, onSel: paintTb}); showPage(1); }
function paintCk(f) { const el = $('#vdCk'); if (!el) return; const secs = ckSections(f); let no = 0; const done = Object.keys(f.ck.st).length, bad = Object.values(f.ck.st).filter(v => v === 'nok').length;
  $('#vdCkN').textContent = done ? ` ${done}${bad ? ' · ' + bad + ' not OK' : ''}` : '';
  el.innerHTML = !CKD ? '<p class="vd-busy">The checklist could not be loaded on this page. Open <a href="equipment-data-check.html">Equipment data check</a>.</p>'
    : `<h3>Vendor drawing checklist <small><a href="equipment-data-check.html" target="_blank" rel="noopener">full page</a></small></h3>
    <p class="vd-ckp">What to verify on a vendor GA or nozzle orientation drawing, what to verify it against, and why it matters. Your review, not an automatic check.</p>
    <label class="vd-ckt">Equipment type <select data-ckt>${CK_TYPES.map(([k, l]) => `<option value="${k}" ${f.ck.t === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="vd-list">${secs.map(([n, items]) => `<h4 class="vd-ckh">${esc(n)}</h4>` + items.map(([id, da, ag, wy]) => { no++; const st = f.ck.st[id] || '';
      return `<div class="vd-ck ${st}" data-ck="${id}"><span class="no">${no}</span><div><b>${esc(da)}</b><small>Against: ${esc(ag || '–')}</small>${wy ? `<small class="wy">${esc(wy)}</small>` : ''}</div>
       <span class="vd-seg"><button type="button" data-ckv="ok" class="${st === 'ok' ? 'on' : ''}">OK</button><button type="button" data-ckv="nok" class="${st === 'nok' ? 'on' : ''}">Not OK</button></span>
       <input type="text" data-ckr="${id}" placeholder="What is wrong?" value="${esc(f.ck.rm[id] || '')}" ${st === 'nok' || f.ck.rm[id] ? '' : 'hidden'}></div>`; }).join('')).join('')}</div>`; }
function dataCard(f) { const T = f.table, D = f.design || {}, W = f.weights || {}, kv = [['Drawing type', f.kind], ['Drawing no.', f.dwg || '–'], ['Revision', f.rev || '–'], ['Status', f.status || '–'], ['Design pressure', D.dp ? D.dp.v.toFixed(1) + ' barg' : '–'], ['Design temperature', D.dt ? Math.round(D.dt.v) + ' °C' : '–'], ['Test pressure', D.tp ? D.tp.v.toFixed(1) + ' barg' : '–'], ['Weights (empty / operating / test)', [W.we, W.wo, W.wt].map(w => w ? Math.round(w.v) + ' kg' : '–').join(' / ')]];
  return `<section class="vd-card"><h3>What was read <small>check it is right</small></h3><div class="vd-kv">${kv.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>
   ${T ? `<div class="vd-tw"><table><thead><tr><th>Mark</th><th>Size</th><th>Rating</th><th>Facing</th><th>Service</th></tr></thead><tbody>${T.rows.map(r => `<tr><td>${esc(r.mark)}</td><td>${esc(r.size)}</td><td>${esc(r.rating)}</td><td>${esc(r.face || r.fc || '')}</td><td>${esc(r.svc)}</td></tr>`).join('')}</tbody></table></div>` : ''}</section>`; }
let pT = null; async function persist(f) { if (!f.rec) return; clearTimeout(pT); pT = setTimeout(async () => { const all = (await PJ.setting('vdc').catch(() => null)) || {}; all[f.rec.id] = {m: f.marks, ck: f.ck}; PJ.setSetting('vdc', all).catch(() => {}); }, 500); }
function paintTb() { const tb = $('#vdTb'); if (tb && S.mk) tb.innerHTML = tbHTML(S.mk, !!S.view.page); }
async function showPage(n, marks) { const f = S.files[S.cur]; if (!f) return; S.pg = n; const N = f.doc.numPages;
  $('#vdPg').innerHTML = N > 1 ? `<button type="button" data-pg="-1" aria-label="Previous sheet">‹</button>${n} / ${N}<button type="button" data-pg="1" aria-label="Next sheet">›</button>` : '';
  await S.view.show(f.doc, n, marks); S.mk.load(JSON.parse(JSON.stringify(f.marks[n] || []))); paintTb(); }
function cloudIssues() { const f = S.files[S.cur]; if (!f) return; const pick = f.issues.filter(x => x.pick && x.at.length); if (!pick.length) { alert('Tick the issues to cloud. Issues without a place on the drawing are listed on the comment page of the PDF instead.'); return; }
  const placed = {}; for (const [n, list] of Object.entries(f.marks)) placed[n] = list.filter(it => it.t === 'text').map(it => [it.x, it.y, it.x + it.fs * .55 * it.s.length, it.y + it.fs * 1.25]);
  const hit = (r, q) => !(r[2] < q[0] || r[0] > q[2] || r[3] < q[1] || r[1] > q[3]);
  for (const x of pick) { const a = x.at[0], pg = f.pages[a.n - 1], u = Math.max(pg.W, pg.H) / 900, pad = u * 6, list = f.marks[a.n] = f.marks[a.n] || [], b = a.b; if (list.some(it => it.issue === x.id)) continue;
    const no = f.issues.indexOf(x) + 1, col = x.s === 'fail' ? '#DC2626' : '#D97706', fs = u * 7.5; let s = `${no}. ${x.t}`;
    if (!list.some(it => it.t === 'cloud' && Math.abs(it.x1 - (b[0] - pad)) < u && Math.abs(it.y1 - (b[1] - pad)) < u)) list.push({t: 'cloud', x1: b[0] - pad, y1: b[1] - pad, x2: b[2] + pad, y2: b[3] + pad, c: col, w: u * 1.4, r: u * 4, issue: x.id});
    /* label to the right of the table or the item, moved down until it does not overlap another label */
    const tb = f.table && a.n === f.tablePg && b[1] >= f.table.box[1] - 2 && b[3] <= f.table.box[3] + 2 ? f.table.box : null;
    let lx = Math.min((tb ? tb[2] : b[2]) + pad * 2, pg.W - fs * .55 * Math.min(s.length, 40) - u * 10), ly = b[1] - fs * .2, P = placed[a.n] = placed[a.n] || [];
    const room = Math.max(24, Math.floor((pg.W - lx - u * 10) / (fs * .55))); if (s.length > room) s = s.slice(0, room - 1).replace(/\s+\S*$/, '') + '...';
    if (lx < u * 10) lx = u * 10; let r = [lx, ly, lx + fs * .55 * s.length, ly + fs * 1.25], guard = 0; while (P.some(q => hit(r, q)) && guard++ < 60) { ly += fs * 1.35; r = [lx, ly, r[2], ly + fs * 1.25]; }
    P.push(r); list.push({t: 'text', x: lx, y: ly, s, c: col, fs, issue: x.id});
    if (Math.abs(ly - b[1]) > fs * 1.5 || tb) list.push({t: 'line', x1: lx - u * 2, y1: ly + fs * .6, x2: b[2] + pad, y2: (b[1] + b[3]) / 2, c: col, w: u * .7, issue: x.id}); }
  persist(f); showPage(S.pg); }
async function downloadPdf() { const f = S.files[S.cur]; if (!f) return; const btn = $('#vdTb .dl'); if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Preparing…'; }
  try { const L = await pdfLib(), COL = {fail: '#B91C1C', warn: '#B45309', info: '#1D4ED8'}, RES = {fail: 'ERROR', warn: 'CHECK', info: 'NOTE'};
    const sheet = {title: `Vendor drawing review: ${f.dwg || f.name}`, meta: [`${f.name}${f.rev ? ' - Rev ' + f.rev : ''}${f.status ? ' - ' + f.status : ''}`, `Reviewed ${new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})} with Pipe Ref vendor drawing checker`, 'Basic automatic checks only. The engineering review and comments are the reviewer\'s own.'],
      sections: [{h: 'Comments', rows: f.issues.filter(x => x.pick).map((x, i) => [`${f.issues.indexOf(x) + 1}. ${RES[x.s]}: ${x.t}`, x.d + (x.at.length ? ` (sheet ${x.at[0].n})` : ''), COL[x.s]])}]};
    if (!sheet.sections[0].rows.length) sheet.sections[0].rows = [['No comments selected.', '']];
    const ckRows = []; let no = 0; for (const [, items] of ckSections(f)) for (const [id, da, ag] of items) { no++; if (f.ck.st[id] === 'nok' || f.ck.rm[id]) ckRows.push([`${no}. ${f.ck.st[id] === 'nok' ? 'NOT OK' : 'NOTE'}: ${da}`, (f.ck.rm[id] || '') + (ag ? `${f.ck.rm[id] ? ' - ' : ''}verify against: ${ag}` : ''), f.ck.st[id] === 'nok' ? '#B91C1C' : null]); }
    const okN = Object.values(f.ck.st).filter(v => v === 'ok').length; if (ckRows.length || okN) sheet.sections.push({h: `Checklist review (${okN} OK, ${Object.values(f.ck.st).filter(v => v === 'nok').length} not OK)`, rows: ckRows.length ? ckRows : [['All reviewed items OK.', '']]});
    const bytes = await exportPdf(L, new Uint8Array(await f.blob.arrayBuffer()), f.doc, f.marks, sheet);
    saveFile(new Blob([bytes], {type: 'application/pdf'}), `${f.name.replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '_')}-comments.pdf`);
  } catch (e) { console.error(e); alert(e.message || 'The PDF could not be written.'); }
  paintTb(); }

/* ------------------------------------------------------------ events */
P.addEventListener('click', e => { const b = e.target.closest('button,.vd-is,input[data-pick]'); if (b && b.tagName === 'BUTTON' && b.closest('.vd-is')) return; if (!b || !P.contains(b)) return; const a = b.dataset.a, f = S.files[S.cur];
  if (a === 'pro') { (window.openProSheet || (() => PRO.gate('Vendor drawing checker')))({title: 'Vendor drawing checker'}); return; }
  if (a === 'key') { (window.openProSheet || (() => PRO.gate('Vendor drawing checker')))({key: true}); return; }
  if (b.dataset.side) { P.querySelectorAll('[data-side]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); $('#vdCk').hidden = b.dataset.side !== 'ck'; $('#vdIs').hidden = b.dataset.side !== 'is'; return; }
  if (b.dataset.ckv) { const row = b.closest('[data-ck]'), id = row.dataset.ck; f.ck.st[id] = f.ck.st[id] === b.dataset.ckv ? undefined : b.dataset.ckv; if (!f.ck.st[id]) delete f.ck.st[id]; persist(f); const sc = $('#vdCk .vd-list').scrollTop; paintCk(f); $('#vdCk .vd-list').scrollTop = sc; if (f.ck.st[id] === 'nok') { const i = $(`#vdCk [data-ckr="${id}"]`); i && i.focus(); } return; }
  if (b.dataset.pick != null) { const x = f.issues[+b.dataset.pick]; x.pick = b.checked; return; }
  if (b.dataset.f != null) { openFile(+b.dataset.f); return; }
  if (a === 'cloud') { cloudIssues(); return; }
  if (b.classList.contains('vd-is')) { const x = f.issues[+b.dataset.i]; P.querySelectorAll('.vd-is').forEach(el => el.classList.toggle('on', el === b));
    if (x.at.length) { const n = x.at[0].n; showPage(n, x.at.filter(q => q.n === n).map(q => q.b)); if (innerWidth < 1180) $('#vdV').scrollIntoView({behavior: 'smooth', block: 'center'}); } return; }
  if (b.dataset.pg) { const N = f.doc.numPages; showPage(Math.max(1, Math.min(N, S.pg + +b.dataset.pg))); return; }
  if (!S.mk) return;
  if (b.dataset.tool) { S.mk.setTool(b.dataset.tool); paintTb(); return; }
  if (b.dataset.col) { S.mk.color = b.dataset.col; const it = S.mk.items[S.mk.sel]; if (it && it.t !== 'img') { S.mk.snap(); it.c = b.dataset.col; S.mk.changed(); } paintTb(); return; }
  if (a === 'undo' || b.dataset.act === 'undo') { S.mk.doUndo(); return; } if (b.dataset.act === 'redo') { S.mk.doRedo(); return; } if (b.dataset.act === 'del') { S.mk.del(); return; }
  if (b.dataset.act === 'pic') { $('#vdPic').click(); return; } if (b.dataset.act === 'pdf') { if (PRO.gate('Downloading the marked-up drawing')) downloadPdf(); return; } });
P.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.vd-is')) e.target.click(); });
P.addEventListener('input', e => { const t = e.target, f = S.files[S.cur]; if (t.dataset.ckr && f) { f.ck.rm[t.dataset.ckr] = t.value; persist(f); } });
P.addEventListener('change', e => { const t = e.target;
  if (t.dataset.ckt != null && S.files[S.cur]) { const f = S.files[S.cur]; f.ck.t = t.value; persist(f); paintCk(f); return; }
  if (t.closest('#vdDrop')) { const fl = [...t.files]; t.value = ''; addFiles(fl); return; }
  if (t.id === 'vdPic') { const fl = t.files[0]; t.value = ''; if (fl) loadPic(fl, S.mk).catch(() => alert('This picture could not be read.')); return; }
  if (t.dataset.act === 'th' && S.mk) { S.mk.th = +t.value; const it = S.mk.items[S.mk.sel]; if (it && it.w) { S.mk.snap(); it.w = S.mk.unit() * S.mk.th; S.mk.changed(); } } });
P.addEventListener('dragover', e => { const d = e.target.closest('#vdDrop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
P.addEventListener('dragleave', e => { const d = e.target.closest('#vdDrop'); if (d) d.classList.remove('over'); });
P.addEventListener('drop', e => { const d = e.target.closest('#vdDrop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); addFiles([...e.dataTransfer.files]); });
document.addEventListener('pro-change', () => { shell(); paint(); });
window.renderVDC = () => { if (S.view && S.view.page) S.view.soon(); };
shell(); paint();
