/* Hydrotest pack builder: group lines into test packs by test medium, piping class, area and P&ID, with lines in a pack
   needing test pressures within a band; each pack is tested at the highest required pressure of its lines.
   Lines come from a line list Excel, from the P&ID line list tool, or pasted from Excel. Test pressure is taken from the
   line list, or calculated when blank: hydrostatic 1.5 × P × ST/S (ASME B31.3 345.4.2), pneumatic 1.1 × P (345.5.4).
   Everything runs in the browser; files are never uploaded. */
import * as PRO from './procore.js?v=20261211a';
import {xlsx, unzip, save as saveFile} from './xlsxw.js?v=20261211a';
import * as PJ from './proj.js?v=20261211a';
const P = document.getElementById('p-tpb');
if (!document.getElementById('tp-css')) { const st = document.createElement('style'); st.id = 'tp-css'; st.textContent = `
#p-tpb [hidden]{display:none!important}
#p-tpb .tp-note{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--paper,#F7F9FC);font-size:13.5px;line-height:1.5;color:var(--ink-2);margin:12px 0}
#p-tpb .tp-note svg{flex:none;width:18px;height:18px;margin-top:1px;stroke:#147A4A;fill:none;stroke-width:2}
#p-tpb .tp-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;margin:12px 0}
#p-tpb .tp-card h2{font-size:16px;margin:0 0 4px}#p-tpb .tp-card>p{font-size:13.5px;color:var(--ink-2);margin:0 0 10px;line-height:1.5}
#p-tpb .tp-src{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
#p-tpb .tp-drop{display:grid;place-items:center;gap:4px;text-align:center;padding:16px 12px;border:2px dashed var(--rule-strong);border-radius:14px;background:var(--paper,#F7F9FC);cursor:pointer;min-height:96px}
#p-tpb .tp-drop:hover,#p-tpb .tp-drop.over{border-color:var(--accent)}#p-tpb .tp-drop b{font-size:14.5px}#p-tpb .tp-drop small{color:var(--muted);font-size:12.5px}
#p-tpb .tp-b{height:36px;padding:0 13px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
#p-tpb .tp-b:hover{border-color:var(--accent)}#p-tpb .tp-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}#p-tpb .tp-b.sm{height:30px;padding:0 9px;font-size:12.5px}
#p-tpb button:focus-visible,#p-tpb input:focus-visible,#p-tpb select:focus-visible,#p-tpb textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-tpb .tp-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:10px 0}
#p-tpb textarea{width:100%;min-height:110px;border:1px solid var(--rule-strong);border-radius:10px;padding:10px;font:13px ui-monospace,Menlo,Consolas,monospace;background:var(--sheet);color:var(--ink);resize:vertical}
#p-tpb select,#p-tpb input[type=text],#p-tpb input[type=number]{height:34px;border:1px solid var(--rule-strong);border-radius:8px;padding:0 8px;font:inherit;font-size:13.5px;background:var(--sheet);color:var(--ink);min-width:0}
#p-tpb label.f{display:grid;gap:4px;font-size:12.5px;font-weight:600;color:var(--ink-2)}
#p-tpb .tp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px 14px;align-items:end}
#p-tpb .tp-chk{display:inline-flex;gap:6px;align-items:center;font-size:13.5px}
#p-tpb .tp-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px 12px}
#p-tpb .tp-msg{font-size:13.5px;color:var(--ink-2);margin:6px 0}#p-tpb .tp-msg.warn{color:#B42318}
#p-tpb .tp-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:14px 0 0}
#p-tpb .tp-kpi div{border:1px solid var(--rule);border-radius:12px;padding:10px 14px;background:var(--sheet)}#p-tpb .tp-kpi span{display:block;font-size:12.5px;color:var(--muted)}#p-tpb .tp-kpi b{font-size:22px}
#p-tpb .tp-kpi .hot b{color:#B45309}
#p-tpb .tp-flags{border:1px solid #F3D9A8;background:#FFF9EE;border-radius:12px;padding:10px 14px;margin:14px 0 0}
#p-tpb .tp-flags h3{font-size:15px;margin:0 0 6px}#p-tpb .tp-flags ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:#4A3A1A}
#p-tpb .tp-tabs{display:flex;gap:2px;border-bottom:1px solid var(--rule);margin:18px 0 0}
#p-tpb .tp-tabs button{border:0;border-bottom:2px solid transparent;background:none;padding:10px 14px;font:inherit;font-weight:650;font-size:14px;color:var(--muted);cursor:pointer}
#p-tpb .tp-tabs button.on{color:var(--ink);border-bottom-color:var(--accent)}
#p-tpb .tp-tw{border:1px solid var(--rule);border-top:0;border-radius:0 0 12px 12px;background:var(--sheet)}
#p-tpb table{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px}
#p-tpb th,#p-tpb td{padding:7px 9px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}
#p-tpb tbody tr:last-child td{border-bottom:0}
#p-tpb th{background:var(--paper-2,#F1F4F9);font-size:12.5px;white-space:nowrap;position:sticky;top:var(--top,56px);z-index:2;box-shadow:0 1px 0 var(--rule)}
#p-tpb td.tp-n{font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}#p-tpb td.tp-ln{font-weight:650;white-space:nowrap}
#p-tpb td input[type=text],#p-tpb td input[type=number]{height:30px;width:84px;font-size:13px;padding:0 6px}#p-tpb td input.w{width:120px}#p-tpb td select{height:30px;font-size:13px}
#p-tpb td small{display:block;color:var(--muted);font-size:12px}
#p-tpb .tp-f{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:6px;margin:1px 4px 1px 0}
#p-tpb .tp-f.e{background:#FDE8E7;color:#B42318}#p-tpb .tp-f.w{background:#FEF3E2;color:#9A5B06}#p-tpb .tp-f.i{background:#E8EFFD;color:#1849A9}#p-tpb .tp-ct th{position:static}#p-tpb .tp-ct td select{max-width:140px}#p-tpb .tp-ct td input.w{width:120px}#p-tpb .tp-ct .tp-f{white-space:normal}#p-tpb .tp-ct td:first-child select{max-width:none}#p-tpb .tp-ct th,#p-tpb .tp-ct td{padding:7px 6px}
#p-tpb .tp-f.ok{background:#E5F6EC;color:#147A4A}
#p-tpb tr.tp-pk td{background:var(--paper,#F7F9FC)}
#p-tpb .tp-lines{font-size:12.5px;color:var(--ink-2);line-height:1.6}
@media (max-width:760px){#p-tpb .tp-tw{overflow:auto;max-height:72vh}#p-tpb th{top:0}}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = v => { if (v == null || v === '') return null; if (typeof v === 'number') return isFinite(v) ? v : null; const m = /-?\d+(?:[.,]\d+)?/.exec(String(v).replace(/\s/g, '')); return m ? parseFloat(m[0].replace(',', '.')) : null; };
const r2 = v => v == null ? '' : (Math.round(v * 100) / 100).toString();
/* pressure units, as factors to bar */
const PU = {barg: ['bar(g)', 1], kgcm2: ['kg/cm²(g)', 0.980665], psig: ['psi(g)', 0.0689476], mpa: ['MPa(g)', 10], kpa: ['kPa(g)', 0.01]};
const MEDIA = ['Water', 'Air', 'Nitrogen', 'In-service'];
const normMed = v => { const u = String(v || '').toUpperCase().trim(); if (!u) return ''; if (/WATER|HYDRO|H2O|^W$|^HT$/.test(u)) return 'Water'; if (/N2|NITRO/.test(u)) return 'Nitrogen'; if (/AIR|PNEU|^PT$/.test(u)) return 'Air'; if (/SERVICE|IN-?SERV|LEAK/.test(u)) return 'In-service'; return String(v).trim(); };

/* ------------------------------------------------------------ columns */
const COLS = [['line', 'Line number', /\bLINE\b.*\b(NO|NUM|NUMBER|TAG|ID)\b|^LINE$|^LINE ?NO|^LINE ?#/],
  ['size', 'Size', /\b(SIZE|NPS|DN|NB|DIA)\b/], ['cls', 'Piping class', /CLASS|\bSPEC\b|PIPING SPEC/],
  ['mat', 'Material', /MATERIAL|\bMOC\b|MAT'?L/], ['area', 'Area / unit', /\bAREA\b|\bUNIT\b|\bPLANT\b|\bSYSTEM\b/],
  ['pid', 'P&ID', /P\s*&\s*ID|\bPID\b|P&ID NO|DRAWING|\bDWG\b/], ['dp', 'Design pressure', /DESIGN.*PRESS|\bDES\.? ?P(RESS)?\b|^DP\b/],
  ['dt', 'Design temperature', /DESIGN.*TEMP|\bDES\.? ?T(EMP)?\b|^DT\b/], ['tp', 'Test pressure', /TEST.*PRESS|HYDRO.*PRESS|^TP\b|\bTEST P\b|HYDROTEST\b(?!.*MED)/],
  ['med', 'Test medium', /TEST.*(MEDIUM|MEDIA|FLUID|TYPE)|\bMEDIUM\b/], ['maxp', 'Max test pressure', /MAX.*TEST|TEST.*(LIMIT|MAX)|MAX.*ALLOW.*TEST/]];
const FIELDS = COLS.map(c => c[0]);
function guessMap(head) { const m = {}, used = new Set(), H = head.map(h => String(h ?? '').toUpperCase().replace(/\s+/g, ' ').trim());
  for (const [k, , rx] of [...COLS.filter(c => ['tp', 'med', 'maxp', 'dp', 'dt'].includes(c[0])), ...COLS.filter(c => !['tp', 'med', 'maxp', 'dp', 'dt'].includes(c[0]))]) {
    const i = H.findIndex((h, j) => h && !used.has(j) && rx.test(h) && !(k === 'cls' && /INSUL/.test(h)) && !(k === 'line' && /CLASS|SIZE|SPEC/.test(h))); if (i >= 0) { m[k] = i; used.add(i); } }
  return m; }
function unitGuess(head, m) { const t = [m.dp, m.tp].filter(i => i != null).map(i => String(head[i] || '').toUpperCase()).join(' ');
  return /KG\/?CM|KSC/.test(t) ? 'kgcm2' : /PSI/.test(t) ? 'psig' : /\bMPA\b/.test(t) ? 'mpa' : /\bKPA\b/.test(t) ? 'kpa' : 'barg'; }
function headerRow(rows) { let best = 0, bs = -1; rows.slice(0, 20).forEach((r, i) => { const n = Object.keys(guessMap(r)).length; if (n > bs) { bs = n; best = i; } }); return best; }

/* ------------------------------------------------------------ reading files */
async function readXlsx(buf) { const z = await unzip(buf), dec = d => new TextDecoder().decode(d), xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const ss = z['xl/sharedStrings.xml'] ? [...xml(dec(z['xl/sharedStrings.xml'])).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  const wb = xml(dec(z['xl/workbook.xml'])), rels = z['xl/_rels/workbook.xml.rels'] ? xml(dec(z['xl/_rels/workbook.xml.rels'])) : null;
  const sheets = [...wb.getElementsByTagName('sheet')].map(s => { const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = rels && [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid); let t = rel ? rel.getAttribute('Target') : '';
    t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''); return {name: s.getAttribute('name'), path: t}; });
  const colN = ref => { const L = /^[A-Z]+/.exec(ref)[0]; let n = 0; for (const c of L) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  return sheets.filter(s => z[s.path]).map(s => { const d = xml(dec(z[s.path])), rows = [];
    for (const r of d.getElementsByTagName('row')) { const i = (+r.getAttribute('r') || rows.length + 1) - 1, row = rows[i] = [];
      for (const c of r.getElementsByTagName('c')) { const ref = c.getAttribute('r'), t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('is')[0];
        let val = v ? v.textContent : is ? [...is.getElementsByTagName('t')].map(x => x.textContent).join('') : '';
        if (t === 's') val = ss[+val] ?? ''; else if ((t === 'n' || !t) && val !== '' && !isNaN(+val)) val = +val;
        row[ref ? colN(ref) : row.length] = val; } }
    return {name: s.name, rows: Array.from(rows, r => r ? Array.from(r, x => x ?? '') : [])}; }); }
function readText(t) { const lines = t.replace(/\r/g, '').split('\n').filter(l => l.trim()); const sep = lines.some(l => l.includes('\t')) ? '\t' : lines.some(l => l.includes(';')) && !lines.some(l => l.includes(',')) ? ';' : ',';
  return lines.map(l => { if (sep !== ',') return l.split(sep); const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; }).map(r => r.map(x => x.trim())); }

/* ------------------------------------------------------------ state */
const S = {closures: [], cid: 1, src: null, sheets: [], si: 0, hr: 0, map: {}, unit: 'barg', tunit: 'C', lines: [], ratio: {}, defMed: 'Water',
  by: {med: true, cls: true, area: true, pid: false}, band: 10, maxN: '', prefix: 'TP-', tab: 'packs'};
const clsKey = l => (l.cls || l.mat || '').trim();
function fromRows() { const sh = S.sheets[S.si]; if (!sh) return; const rows = sh.rows, m = S.map;
  S.lines = rows.slice(S.hr + 1).filter(r => r && m.line != null && String(r[m.line] ?? '').trim()).map((r, i) => { const g = k => m[k] != null ? r[m[k]] : '';
    return {id: i + 1, line: String(g('line')).trim(), size: String(g('size') ?? '').trim(), cls: String(g('cls') ?? '').trim(), mat: String(g('mat') ?? '').trim(), area: String(g('area') ?? '').trim(), pid: String(g('pid') ?? '').trim(),
      dp: num(g('dp')), dt: num(g('dt')), tp: num(g('tp')), med: normMed(g('med')), maxp: num(g('maxp'))}; }); }
function setSheets(sheets, src) { S.src = src; S.sheets = sheets.filter(s => s.rows.some(r => r && r.some(x => String(x).trim())));
  S.si = Math.max(0, S.sheets.findIndex(s => { const h = s.rows[headerRow(s.rows)] || []; const g = guessMap(h); return g.line != null && (g.dp != null || g.tp != null); }));
  remap(); }
function remap() { const sh = S.sheets[S.si]; if (!sh) return; S.hr = headerRow(sh.rows); S.map = guessMap(sh.rows[S.hr] || []); S.unit = unitGuess(sh.rows[S.hr] || [], S.map);
  const dth = S.map.dt != null ? String((sh.rows[S.hr] || [])[S.map.dt] || '').toUpperCase() : ''; S.tunit = /°F|DEG ?F|\(F\)|\bF\b/.test(dth) ? 'F' : 'C'; fromRows(); }

/* ------------------------------------------------------------ temporary closures (blinds, plugs, caps) in each pack */
const CTYPES = ['Blind flange', 'Spectacle or spade blind', 'Test flange', 'Test plug', 'End cap', 'Other'];
/* ASME B16.5 Group 1.1 (carbon steel A105 / WCB) rating at 38 °C, bar; a flanged joint may be system-tested at up to 1.5 × this, rounded up to the next 1 bar */
const B165 = {150: 19.6, 300: 51.1, 600: 102.1, 900: 153.2, 1500: 255.3, 2500: 425.5};
const ratedOf = c => c.rating && c.rating !== 'own' ? Math.ceil(1.5 * B165[c.rating]) / PU[S.unit][1] : c.rated;
function closeEval(c, packs) { const pk = packs.find(p => p.no === c.pack), r = ratedOf(c);
  if (!pk) return {pk, r, st: ['e', c.pack ? 'Pack no longer exists' : 'Pick a pack']};
  if (r == null || !(r > 0)) return {pk, r, st: ['w', 'Rating needed']};
  if (r < pk.pt - 1e-9) return {pk, r, st: ['e', `Below pack test pressure (${r2(pk.pt)})`]};
  return {pk, r, st: ['ok', 'Rated for the test']}; }

/* ------------------------------------------------------------ test pressure and packs */
const toBar = v => v == null ? null : v * PU[S.unit][1];
const tC = v => v == null ? null : S.tunit === 'F' ? (v - 32) * 5 / 9 : v;
function required(l) { const med = l.med || S.defMed, flags = [];
  if (med === 'In-service') return {pt: null, src: 'In-service leak test', med, flags: [['i', 'In-service leak test: not in a pressure pack']]};
  if (l.tp != null && l.tp > 0) { if (l.dp != null && med === 'Water' && l.tp < 1.5 * l.dp - 1e-9) flags.push(['e', `Below 1.5 × design pressure (${r2(1.5 * l.dp)})`]);
    if (l.dp != null && (med === 'Air' || med === 'Nitrogen') && l.tp < 1.1 * l.dp - 1e-9) flags.push(['e', `Below 1.1 × design pressure (${r2(1.1 * l.dp)})`]);
    return {pt: l.tp, src: 'Line list', med, flags}; }
  if (l.dp == null || !(l.dp > 0)) return {pt: null, src: '', med, flags: [['e', 'No test or design pressure']]};
  if (med === 'Water') { const k = clsKey(l), r = S.ratio[k] ?? 1; const pt = 1.5 * l.dp * Math.min(r, 6.5);
    const t = tC(l.dt); if (!(k in S.ratio) && t != null && t > 38) flags.push(['w', 'Stress ratio 1.0 used: check ST/S for this material']);
    return {pt, src: `Calculated 1.5 × P${r !== 1 ? ` × ${r}` : ''}`, med, flags}; }
  if (med === 'Air' || med === 'Nitrogen') return {pt: 1.1 * l.dp, src: 'Calculated 1.1 × P', med, flags: [['w', 'Pneumatic test: needs approval and a safety plan (B31.3 345.5)']]};
  return {pt: null, src: '', med, flags: [['e', `Unknown test medium "${med}"`]]}; }
function build() {
  const L = S.lines.map(l => ({...l, ...required(l)}));
  const key = l => [S.by.med ? l.med : '', S.by.cls ? clsKey(l) : '', S.by.area ? l.area : '', S.by.pid ? l.pid : ''].join('\u0001');
  const groups = new Map(); L.filter(l => l.pt != null).forEach(l => { const k = key(l); (groups.get(k) || groups.set(k, []).get(k)).push(l); });
  const packs = [], band = Math.max(0, +S.band || 0) / 100, maxN = parseInt(S.maxN, 10) || Infinity;
  const gl = [...groups.values()].sort((a, b) => (a[0].area || '').localeCompare(b[0].area || '', undefined, {numeric: true}) || a[0].med.localeCompare(b[0].med) || clsKey(a[0]).localeCompare(clsKey(b[0]), undefined, {numeric: true}));
  for (const g of gl) { const left = g.slice().sort((a, b) => b.pt - a.pt || a.line.localeCompare(b.line, undefined, {numeric: true}));
    while (left.length) { const first = left.shift(), pk = {pt: first.pt, lines: [first], med: first.med, cls: clsKey(first), area: first.area, pid: first.pid};
      for (let i = 0; i < left.length && pk.lines.length < maxN;) { const l = left[i];
        if (l.pt >= pk.pt * (1 - band) - 1e-9 && (l.maxp == null || l.maxp >= pk.pt - 1e-9)) { pk.lines.push(l); left.splice(i, 1); } else i++; }
      if (first.maxp != null && first.maxp < first.pt - 1e-9) first.flags.push(['e', `Max test pressure ${r2(first.maxp)} is below the required ${r2(first.pt)}`]);
      packs.push(pk); } }
  const used = new Map(), w = String(packs.length).length > 3 ? String(packs.length).length : 3;
  packs.forEach((pk, i) => { pk.no = `${S.prefix || ''}${S.by.area && pk.lines[0].area ? pk.lines[0].area.replace(/\s+/g, '') + '-' : ''}`; const c = (used.get(pk.no) || 0) + 1; used.set(pk.no, c); pk.no += String(c).padStart(w, '0');
    pk.min = Math.min(...pk.lines.map(l => l.pt)); pk.lines.sort((a, b) => a.line.localeCompare(b.line, undefined, {numeric: true})); pk.lines.forEach(l => { l.pack = pk.no; if (pk.pt > l.pt + 1e-9) l.over = (pk.pt / l.pt - 1) * 100; });
    pk.flags = [...new Set(pk.lines.flatMap(l => l.flags.map(f => f[1])))];
    const uniq = k => [...new Set(pk.lines.map(l => l[k]).filter(Boolean))].join(', '); if (!S.by.pid) pk.pid = uniq('pid'); if (!S.by.area) pk.area = uniq('area'); if (!S.by.cls) pk.cls = [...new Set(pk.lines.map(clsKey).filter(Boolean))].join(', '); });
  const dup = new Map(); L.forEach(l => dup.set(l.line, (dup.get(l.line) || 0) + 1)); L.forEach(l => { if (dup.get(l.line) > 1) l.flags.push(['w', 'Line listed more than once']); });
  return {L, packs}; }

/* ------------------------------------------------------------ page */
const $ = s => P.querySelector(s);
function paintSrc() { const box = $('#tpMap'); if (!S.sheets.length) { box.innerHTML = ''; return; }
  const sh = S.sheets[S.si], head = sh.rows[S.hr] || [], opt = sel => `<option value="">—</option>` + head.map((h, i) => String(h ?? '').trim() ? `<option value="${i}" ${sel === i ? 'selected' : ''}>${esc(String(h).trim().slice(0, 40))}</option>` : '').join('');
  box.innerHTML = `<div class="tp-bar">${S.sheets.length > 1 ? `<label class="f">Sheet <select id="tpSheet">${S.sheets.map((s, i) => `<option value="${i}" ${i === S.si ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
    <label class="f">Header row <input type="number" id="tpHr" min="1" max="${sh.rows.length}" value="${S.hr + 1}" style="width:80px"></label>
    <label class="f">Pressure unit <select id="tpUnit">${Object.entries(PU).map(([k, [l]]) => `<option value="${k}" ${S.unit === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f">Temperature <select id="tpTu"><option value="C" ${S.tunit === 'C' ? 'selected' : ''}>°C</option><option value="F" ${S.tunit === 'F' ? 'selected' : ''}>°F</option></select></label></div>
   <p class="tp-msg">Check which column holds each value. ${S.map.line == null ? '<b class="warn">Pick the line number column.</b>' : ''}</p>
   <div class="tp-map">${COLS.map(([k, l]) => `<label class="f">${l}<select data-map="${k}">${opt(S.map[k])}</select></label>`).join('')}</div>`; }
function paintRatio() { const box = $('#tpRatio'), ks = [...new Set(S.lines.map(clsKey).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
  const need = ks.filter(k => S.lines.some(l => clsKey(l) === k && (l.tp == null || !(l.tp > 0)) && l.dp != null && (l.med || S.defMed) === 'Water'));
  const sig = need.join('\u0001'); if (box.dataset.sig === sig && box.innerHTML) return; box.dataset.sig = sig;
  box.innerHTML = need.length ? `<p class="tp-msg">For lines with no test pressure in the list, the hydrotest pressure is 1.5 × design pressure × S<sub>T</sub>/S. Enter S<sub>T</sub>/S for each class from B31.3 Table A-1 (allowable stress at test temperature divided by allowable stress at design temperature). Leave 1 where the design temperature does not reduce the allowable stress.</p>
   <div class="tp-grid">${need.map(k => `<label class="f">${esc(k)} <input type="number" step="0.01" min="1" max="6.5" data-ratio="${esc(k)}" value="${S.ratio[k] ?? ''}" placeholder="1.00"></label>`).join('')}</div>` : '<p class="tp-msg">Every line has a test pressure in the list, or no design pressure to calculate from.</p>'; }
function paint() {
  const R = $('#tpRes'); $('#tpSet').hidden = !S.lines.length; paintRatio();
  /* keep the cursor in the table cell being edited */
  const a = document.activeElement, keep = a && R.contains(a) && a.dataset.e ? {e: a.dataset.e, id: a.dataset.id} : null, keepC = a && R.contains(a) && a.dataset.c ? {c: a.dataset.c, id: a.dataset.cid} : null;
  if (!S.lines.length) { R.innerHTML = S.sheets.length ? '<p class="tp-msg warn">No lines found. Check the header row and the line number column above.</p>' : ''; return; }
  const {L, packs} = build(), u = PU[S.unit][0], none = L.filter(l => l.pt == null && l.med !== 'In-service'), insvc = L.filter(l => l.med === 'In-service');
  const cnt = t => L.filter(l => l.flags.some(f => f[1].startsWith(t))).length;
  const fl = [[none.length, 'line with no test or design pressure (not in a pack)', 'lines with no test or design pressure (not in a pack)'], [cnt('Below 1.'), 'line whose listed test pressure is below the code minimum', 'lines whose listed test pressure is below the code minimum'], [cnt('Stress ratio'), 'calculated line where S<sub>T</sub>/S should be confirmed', 'calculated lines where S<sub>T</sub>/S should be confirmed'], [cnt('Max test'), 'line whose maximum test pressure is below its required test pressure', 'lines whose maximum test pressure is below their required test pressure'], [cnt('Line listed'), 'line listed more than once', 'lines listed more than once'], [insvc.length, 'line for in-service leak test', 'lines for in-service leak test']].filter(x => x[0]);
  const CL = S.closures.map(c => ({c, ...closeEval(c, packs)})), clBad = CL.filter(x => x.st[0] === 'e').length, clNeed = CL.filter(x => x.st[0] === 'w').length, noCl = packs.filter(pk => !S.closures.some(c => c.pack === pk.no)).length;
  fl.push(...[[clBad, 'temporary closure rated below its pack test pressure, or with no pack', 'temporary closures rated below their pack test pressure, or with no pack'], [clNeed, 'temporary closure with no rating entered', 'temporary closures with no rating entered'], [noCl, 'pack with no temporary closures listed yet (blinds, plugs, caps at the test boundary)', 'packs with no temporary closures listed yet (blinds, plugs, caps at the test boundary)']].filter(x => x[0]));
  const clCell = pk => { const xs = CL.filter(x => x.c.pack === pk.no); return xs.length ? `${xs.length}${xs.some(x => x.st[0] === 'e') ? ' <span class="tp-f e">Check</span>' : xs.some(x => x.st[0] === 'w') ? ' <span class="tp-f w">Rating needed</span>' : ' <span class="tp-f ok">OK</span>'}` : '<span class="tp-f w">None listed</span>'; };
  const flag = l => l.flags.map(f => `<span class="tp-f ${f[0]}">${f[1]}</span>`).join('') + (l.over > 0.05 ? `<span class="tp-f i">Tested ${r2(l.over)}% above its own</span>` : '');
  const packRows = packs.map(pk => `<tr class="tp-pk"><td class="tp-ln">${esc(pk.no)}</td><td>${esc(pk.med)}</td><td>${esc(pk.cls) || '—'}</td>${S.by.area ? `<td>${esc(pk.area) || '—'}</td>` : ''}${S.by.pid ? `<td>${esc(pk.pid) || '—'}</td>` : ''}<td class="tp-n"><b>${r2(pk.pt)}</b></td><td class="tp-n">${pk.lines.length}</td><td>${clCell(pk)}</td><td class="tp-lines">${pk.lines.map(l => esc(l.line)).join(', ')}${pk.min < pk.pt - 1e-9 ? `<small>Lowest required in this pack: ${r2(pk.min)} ${u}</small>` : ''}</td></tr>`).join('');
  const medOpt = v => `<option value="">${esc(S.defMed)} (default)</option>` + MEDIA.map(m => `<option ${v === m ? 'selected' : ''}>${m}</option>`).join('') + (v && !MEDIA.includes(v) ? `<option selected>${esc(v)}</option>` : '');
  const lineRows = L.map(l => `<tr><td class="tp-ln">${esc(l.line)}</td><td>${esc(l.size) || '—'}</td><td>${esc(clsKey(l)) || '—'}</td><td><input type="text" class="w" data-e="area" data-id="${l.id}" value="${esc(l.area)}" aria-label="Area of ${esc(l.line)}"></td>
    <td><input type="number" step="any" data-e="dp" data-id="${l.id}" value="${l.dp ?? ''}" aria-label="Design pressure of ${esc(l.line)}"></td><td><input type="number" step="any" data-e="dt" data-id="${l.id}" value="${l.dt ?? ''}" aria-label="Design temperature of ${esc(l.line)}"></td>
    <td><input type="number" step="any" data-e="tp" data-id="${l.id}" value="${l.tp ?? ''}" aria-label="Test pressure of ${esc(l.line)}"></td><td><select data-e="med" data-id="${l.id}" aria-label="Test medium of ${esc(l.line)}">${medOpt(l.med)}</select></td>
    <td class="tp-n">${l.pt != null ? `<b>${r2(l.pt)}</b><small>${esc(l.src)}</small>` : '—'}</td><td class="tp-ln">${esc(l.pack || '')}</td><td>${flag(l)}</td></tr>`).join('');
  R.innerHTML = `<div class="tp-kpi"><div><span>Lines</span><b>${L.length}</b></div><div><span>Test packs</span><b>${packs.length}</b></div><div><span>Highest pack pressure</span><b>${packs.length ? r2(Math.max(...packs.map(p => p.pt))) : '—'}</b><span>${u}</span></div><div class="${fl.length ? 'hot' : ''}"><span>To check</span><b>${L.filter(l => l.flags.some(f => f[0] !== 'i')).length}</b></div></div>
   ${fl.length ? `<div class="tp-flags"><h3>To check before issuing the packs</h3><ul>${fl.map(x => `<li><b>${x[0]}</b> ${x[0] === 1 ? x[1] : x[2]}</li>`).join('')}</ul></div>` : ''}
   <div class="tp-bar" style="margin-top:14px"><span style="flex:1"></span><button type="button" class="tp-b pri" id="tpXlsx">Download Excel${PRO.tag()}</button></div>
   <div class="tp-tabs" role="tablist"><button type="button" role="tab" data-tab="packs" class="${S.tab === 'packs' ? 'on' : ''}" aria-selected="${S.tab === 'packs'}">Test packs (${packs.length})</button><button type="button" role="tab" data-tab="lines" class="${S.tab === 'lines' ? 'on' : ''}" aria-selected="${S.tab === 'lines'}">Lines (${L.length})</button><button type="button" role="tab" data-tab="closures" class="${S.tab === 'closures' ? 'on' : ''}" aria-selected="${S.tab === 'closures'}">Temporary closures (${S.closures.length})</button></div>
   <div class="tp-tw" id="tpList">${S.tab === 'closures' ? closuresHTML(CL, packs, u) : S.tab === 'packs'
     ? `<table><thead><tr><th scope="col">Pack</th><th scope="col">Medium</th><th scope="col">Class</th>${S.by.area ? '<th scope="col">Area</th>' : ''}${S.by.pid ? '<th scope="col">P&amp;ID</th>' : ''}<th scope="col">Test pressure (${u})</th><th scope="col">Lines</th><th scope="col">Closures</th><th scope="col">Line numbers</th></tr></thead><tbody>${packRows || `<tr><td colspan="9">No packs yet: the lines need a test or design pressure.</td></tr>`}</tbody></table>`
     : `<table><thead><tr><th scope="col">Line</th><th scope="col">Size</th><th scope="col">Class</th><th scope="col">Area</th><th scope="col">Design P (${u})</th><th scope="col">Design T (°${S.tunit})</th><th scope="col">Test P (${u})</th><th scope="col">Medium</th><th scope="col">Required (${u})</th><th scope="col">Pack</th><th scope="col">Check</th></tr></thead><tbody>${lineRows}</tbody></table>`}</div>`;
  if (keep) { const el = R.querySelector(`[data-e="${keep.e}"][data-id="${keep.id}"]`); if (el) el.focus(); }
  if (keepC) { const el = R.querySelector(`[data-c="${keepC.c}"][data-cid="${keepC.id}"]`); if (el) el.focus(); }
  saveSoon(); }

function closuresHTML(CL, packs, u) {
  const pOpt = v => `<option value="">Pack…</option>` + packs.map(pk => `<option ${pk.no === v ? 'selected' : ''} value="${esc(pk.no)}">${esc(pk.no)} · ${r2(pk.pt)}</option>`).join('') + (v && !packs.some(pk => pk.no === v) ? `<option selected value="${esc(v)}">${esc(v)} (gone)</option>` : '');
  const rows = CL.map(({c, pk, r, st}) => `<tr><td><select data-c="pack" data-cid="${c.id}" aria-label="Pack">${pOpt(c.pack)}</select></td>
    <td><select data-c="type" data-cid="${c.id}" aria-label="Closure type">${CTYPES.map(t => `<option ${c.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
    <td><input type="text" class="w" data-c="tag" data-cid="${c.id}" value="${esc(c.tag)}" placeholder="e.g. TB-01 at V-101 N2" aria-label="Location or tag"></td>
    <td><input type="text" data-c="size" data-cid="${c.id}" value="${esc(c.size)}" placeholder='6"' aria-label="Size" style="width:64px"></td>
    <td><select data-c="rating" data-cid="${c.id}" aria-label="Rating"><option value="" ${!c.rating ? 'selected' : ''}>Choose rating…</option>${Object.keys(B165).map(k => `<option value="${k}" ${c.rating === k ? 'selected' : ''}>Class ${k} (CS)</option>`).join('')}<option value="own" ${c.rating === 'own' ? 'selected' : ''}>Enter rated test pressure</option></select></td>
    <td class="tp-n">${c.rating === 'own' ? `<input type="number" step="any" data-c="rated" data-cid="${c.id}" value="${c.rated ?? ''}" aria-label="Rated test pressure">` : c.rating ? `<b>${r2(r)}</b><small>1.5 × B16.5 Gr 1.1 at 38 °C</small>` : '—'}</td>
    <td><input type="text" class="w" data-c="cert" data-cid="${c.id}" value="${esc(c.cert)}" placeholder="Certificate / ref." aria-label="Certificate reference"></td>
    <td>${st[0] === 'ok' ? '<span class="tp-f ok">Rated for the test</span>' : `<span class="tp-f ${st[0]}">${esc(st[1])}</span>`}</td>
    <td><button type="button" class="tp-b sm" data-crm="${c.id}" aria-label="Remove this closure">Remove</button></td></tr>`).join('');
  return `<div style="padding:12px 12px 4px"><p class="tp-msg" style="margin:0 0 8px">Every blind flange, plug and cap at a test boundary must be rated for the <b>pack test pressure</b>, not the line design pressure. List them here so QA/QC can check each one before pressurisation; the Excel file has a sign-off column for that hold point.</p>
   <div class="tp-bar"><button type="button" class="tp-b pri" id="tpCAdd">Add a closure</button><button type="button" class="tp-b" id="tpCAll">Add one row to each pack with none</button></div></div>
   ${CL.length ? `<div style="overflow-x:auto"><table class="tp-ct"><thead><tr><th scope="col">Pack · test P (${u})</th><th scope="col">Type</th><th scope="col">Location / tag</th><th scope="col">Size</th><th scope="col">Rating</th><th scope="col">Rated test P (${u})</th><th scope="col">Certificate</th><th scope="col">Check</th><th scope="col"><span style="position:absolute;left:-9999px">Remove</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="tp-msg" style="padding:0 12px 12px">No closures listed yet.</p>'}`; }

/* ------------------------------------------------------------ outputs (Pro) */
function excel() { const {L, packs} = build(), u = PU[S.unit][0];
  saveFile(xlsx([
    {name: 'Test packs', title: 'Hydrotest packs', rows: [['Pack', 'Test medium', 'Piping class', 'Area', 'P&ID', `Test pressure (${u})`, `Lowest required in pack (${u})`, 'Lines', 'Line numbers', 'Check'], ...packs.map(pk => [pk.no, pk.med, pk.cls, pk.area, pk.pid, +r2(pk.pt), +r2(pk.min), pk.lines.length, pk.lines.map(l => l.line).join(', '), pk.flags.join('; ')])]},
    {name: 'Lines', title: 'Lines and their packs', rows: [['Line number', 'Size', 'Piping class', 'Material', 'Area', 'P&ID', `Design pressure (${u})`, `Design temperature (°${S.tunit})`, `Listed test pressure (${u})`, 'Test medium', `Required test pressure (${u})`, 'Source', 'Pack', `Pack test pressure (${u})`, 'Check'],
      ...L.map(l => { const pk = packs.find(p => p.no === l.pack); return [l.line, l.size, l.cls, l.mat, l.area, l.pid, l.dp, l.dt, l.tp, l.med, l.pt != null ? +r2(l.pt) : null, l.src, l.pack || '', pk ? +r2(pk.pt) : null, l.flags.map(f => f[1]).join('; ')]; })]},
    {name: 'Temporary closures', title: 'Temporary closures: QA/QC hold point before pressurisation', rows: [['Pack', `Pack test pressure (${u})`, 'Type', 'Location / tag', 'Size', 'Rating', `Rated test pressure (${u})`, 'Basis', 'Certificate / ref.', 'Check', 'QA/QC checked by', 'Date'],
      ...S.closures.map(c => { const {pk, r, st} = closeEval(c, packs); return [c.pack, pk ? +r2(pk.pt) : null, c.type, c.tag, c.size, c.rating === 'own' ? 'Entered' : c.rating ? 'Class ' + c.rating : '', r != null ? +r2(r) : null, c.rating === 'own' ? 'Rated pressure entered by user' : c.rating ? '1.5 × ASME B16.5 Group 1.1 rating at 38 °C, rounded up to 1 bar' : '', c.cert, st[1], '', '']; }),
      ...packs.filter(pk => !S.closures.some(c => c.pack === pk.no)).map(pk => [pk.no, +r2(pk.pt), '', '', '', '', null, '', '', 'No closures listed yet', '', ''])]},
    {name: 'Notes', head: 0, rows: [['Made with Pipe Ref hydrotest pack builder (piperef.net), ' + new Date().toLocaleDateString('en-GB')],
      [`Packs share: ${[S.by.med && 'test medium', S.by.cls && 'piping class', S.by.area && 'area', S.by.pid && 'P&ID'].filter(Boolean).join(', ') || 'nothing (pressure band only)'}. Lines in a pack need test pressures within ${S.band}% of the pack pressure${parseInt(S.maxN, 10) ? `; at most ${parseInt(S.maxN, 10)} lines per pack` : ''}.`],
      ['Each pack is tested at the highest required test pressure of its lines. Check that no component (valves, instruments, equipment, flanges) in a pack is overstressed at that pressure, and set the test boundaries on the P&IDs.'],
      ['Calculated test pressures: hydrostatic 1.5 × design pressure × ST/S (ASME B31.3 345.4.2), pneumatic 1.1 × design pressure (345.5.4). Test pressure is at the high point; add static head at low points.'],
      ['Temporary closures (blinds, plugs, caps, test flanges) must be rated for the pack test pressure, not the design pressure. Class ratings shown are for carbon steel (B16.5 Group 1.1); for other materials or non-flanged closures enter the rated test pressure from the certificate. Check each closure before pressurisation.'],
      ['Ratios ST/S used: ' + (Object.entries(S.ratio).map(([k, v]) => `${k} = ${v}`).join(', ') || 'none entered (1.0)')]]}
  ], {title: 'Hydrotest packs'}), 'hydrotest-packs.xlsx'); }

/* ------------------------------------------------------------ inputs */
async function loadFile(f) { msg(`Reading ${f.name}…`);
  try { if (/\.xlsx$/i.test(f.name)) setSheets(await readXlsx(await f.arrayBuffer()), f.name);
    else if (/\.(csv|txt|tsv)$/i.test(f.name)) setSheets([{name: f.name, rows: readText(await f.text())}], f.name);
    else if (/\.xls$/i.test(f.name)) { msg('Old .xls files cannot be read. Save the line list as .xlsx in Excel and try again.', 'warn'); return; }
    else { msg('Use an Excel .xlsx or a CSV file.', 'warn'); return; }
    msg(`${f.name}: ${S.lines.length} lines read.`); } catch (e) { console.error(e); msg('This file could not be read. Save it as .xlsx in Excel and try again.', 'warn'); }
  paintSrc(); paint(); }
function msg(t, c) { const m = $('#tpMsg'); m.textContent = t; m.className = 'tp-msg' + (c ? ' ' + c : ''); }
function fromLineList() { let L = null; try { L = JSON.parse(localStorage.getItem('piperef-linelist') || 'null'); } catch {}
  if (!L || !L.rows || !L.rows.length) { msg('No line list yet. Open the P&ID line list extractor, load your P&IDs, then come back.', 'warn'); return; }
  const head = ['Line number', 'Size', 'Piping class', 'Area', 'P&ID', 'Design pressure', 'Design temperature', 'Test pressure', 'Test medium'];
  setSheets([{name: 'P&ID line list', rows: [head, ...L.rows.map(r => [r.raw, r.size, r.cls, r.area || '', (r.sheets || []).join(', '), '', '', '', ''])]}], 'P&ID line list');
  msg(`${S.lines.length} lines from the P&ID line list (${new Date(L.at).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}). Fill in design or test pressures in the Lines tab, or paste them from your line list.`);
  S.tab = 'lines'; paintSrc(); paint(); }
const SAMPLE = [['Line number', 'Size', 'Piping class', 'Area', 'P&ID', 'Design pressure (barg)', 'Design temperature (°C)', 'Test pressure (barg)', 'Test medium'],
  ['6"-P-1001-A1A1', '6"', 'A1A1', '100', '100-PID-0001', 19.6, 120, '', 'Water'], ['4"-P-1002-A1A1', '4"', 'A1A1', '100', '100-PID-0001', 19.6, 120, '', 'Water'],
  ['2"-P-1003-A1A1', '2"', 'A1A1', '100', '100-PID-0001', 18, 120, '', 'Water'], ['3"-CW-1005-C1A', '3"', 'C1A', '100', '100-PID-0003', 6, 45, 9, 'Water'],
  ['3"-CW-1007-C1A', '3"', 'C1A', '100', '100-PID-0003', 6, 45, 9, 'Water'], ['1"-N-1008-A1A1', '1"', 'A1A1', '100', '100-PID-0003', 8, 50, '', 'Nitrogen'],
  ['4"-HC-1009-B1A1-H', '4"', 'B1A1', '200', '200-PID-0001', 40, 260, '', 'Water'], ['3"-HC-1010-B1A1-H', '3"', 'B1A1', '200', '200-PID-0001', 40, 260, '', 'Water'],
  ['4"-P-2001-A1A1', '4"', 'A1A1', '200', '200-PID-0002', 14, 90, '', 'Water'], ['3"-FG-2002-A1A1', '3"', 'A1A1', '200', '200-PID-0002', 7, 60, '', 'Air'],
  ['2"-P-2003-A1A1', '2"', 'A1A1', '200', '200-PID-0002', 14, 90, 20, 'Water'], ['2"-FL-2004-A1A1', '2"', 'A1A1', '200', '200-PID-0002', '', '', '', 'Water']];

/* the active project keeps the lines and settings */
let saveT = null;
const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => PJ.setSetting('tpb', S.lines.length ? {src: S.src, unit: S.unit, tunit: S.tunit, lines: S.lines, closures: S.closures, ratio: S.ratio, defMed: S.defMed, by: S.by, band: S.band, maxN: S.maxN, prefix: S.prefix} : undefined).catch(() => {}), 800); };
async function fromProject() { const v = await PJ.setting('tpb').catch(() => null); if (!v || !v.lines || S.lines.length) return;
  Object.assign(S, {src: v.src, unit: v.unit || 'barg', tunit: v.tunit || 'C', lines: v.lines, closures: v.closures || [], cid: Math.max(0, ...(v.closures || []).map(c => c.id)) + 1, ratio: v.ratio || {}, defMed: v.defMed || 'Water', by: {...S.by, ...(v.by || {})}, band: v.band ?? 10, maxN: v.maxN ?? '', prefix: v.prefix ?? 'TP-'});
  S.sheets = []; msg(`Reopened ${S.lines.length} lines saved in the project.`); paintSettings(); paintSrc(); paint(); }
function paintSettings() { $('#tpDef').value = S.defMed; $('#tpBand').value = S.band; $('#tpMaxN').value = S.maxN; $('#tpPre').value = S.prefix; for (const k of ['med', 'cls', 'area', 'pid']) $(`[data-by=${k}]`).checked = !!S.by[k]; }

P.innerHTML = `<div class="phead"><div><h1>Hydrotest pack builder</h1><p>Turn your line list into test packs. Lines are grouped by test medium, piping class and area, with test pressures close enough to test together. You get a pack list with the test pressure of each pack.</p></div></div>
 <div class="tp-note"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b>Your line list is never uploaded.</b> Files are read in this browser tab only.</span></div>
 <section class="tp-card" aria-labelledby="tpH1"><h2 id="tpH1">1. Your lines</h2><p>Use your line list in Excel, the lines from the P&amp;ID line list extractor, or paste rows copied from Excel with their header row.</p>
  <div class="tp-src"><label class="tp-drop" id="tpDrop"><b>Line list Excel or CSV</b><small>Drop it here or tap to choose (.xlsx, .csv)</small><input type="file" accept=".xlsx,.csv,.txt,.tsv,.xls" hidden></label>
   <button type="button" class="tp-drop" id="tpLL"><b>From the P&amp;ID line list</b><small>Lines last read in the <span style="text-decoration:underline">line list extractor</span></small></button>
   <button type="button" class="tp-drop" id="tpSample"><b>Try a sample line list</b><small>12 lines, 2 areas, water, air and nitrogen</small></button></div>
  <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;font-size:13.5px">Paste rows from Excel</summary><textarea id="tpPaste" placeholder="Copy the line list cells in Excel, including the header row, and paste here"></textarea><div class="tp-bar"><button type="button" class="tp-b" id="tpPasteGo">Use pasted rows</button></div></details>
  <p class="tp-msg" id="tpMsg" role="status"></p><div id="tpMap"></div></section>
 <section class="tp-card" id="tpSet" aria-labelledby="tpH2" hidden><h2 id="tpH2">2. How to group</h2><p>Lines go in the same pack only if they share the ticked items, and their test pressures are within the band of the pack's pressure.</p>
  <div class="tp-bar">${[['med', 'Test medium'], ['cls', 'Piping class (or material)'], ['area', 'Area / unit'], ['pid', 'P&amp;ID']].map(([k, l]) => `<label class="tp-chk"><input type="checkbox" data-by="${k}" ${S.by[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
  <div class="tp-grid"><label class="f">Pressure band (%) <input type="number" id="tpBand" min="0" max="50" step="1" value="${S.band}"></label>
   <label class="f">Most lines in a pack <input type="number" id="tpMaxN" min="1" step="1" placeholder="No limit" value=""></label>
   <label class="f">Pack number prefix <input type="text" id="tpPre" value="${esc(S.prefix)}" maxlength="12"></label>
   <label class="f">Medium when not listed <select id="tpDef">${MEDIA.slice(0, 3).map(m => `<option ${S.defMed === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
  <div id="tpRatio" style="margin-top:12px"></div></section>
 <div id="tpRes"></div>
 <h2 style="margin-top:28px;font-size:18px">How the packs are made</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>Test pressure</b> comes from your line list. When it is blank, it is calculated: hydrostatic 1.5 × design pressure × S<sub>T</sub>/S (ASME B31.3 345.4.2), pneumatic 1.1 × design pressure (345.5.4). Use the <a href="hydrotest-pressure.html">hydrotest pressure calculator</a> for static head and yield checks.</li>
 <li><b>Packs</b> start from the line with the highest test pressure in each group; other lines join if their test pressure is within the band. The pack is tested at its highest pressure, so lines tested above their own pressure are marked.</li>
 <li><b>Max test pressure</b>, if your list has it (a valve, instrument or equipment limit), keeps a line out of packs tested above it.</li>
 <li><b>Temporary closures</b> (blind flanges, plugs, caps) are listed per pack and checked against the pack test pressure, not the design pressure. Flange classes use 1.5 × the B16.5 Group 1.1 rating at 38 °C; for other materials enter the rated pressure from the certificate.</li>
 <li>Before issue, mark the test boundaries on the P&amp;IDs and check every component in a pack can take the pack pressure.</li></ul>`;
const drop = $('#tpDrop'), inp = drop.querySelector('input');
inp.onchange = () => { const f = inp.files[0]; inp.value = ''; if (f) loadFile(f); };
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); }); drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
let paintT = null; const later = () => { clearTimeout(paintT); paintT = setTimeout(paint, 250); };
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'tpLL') fromLineList();
  else if (b.id === 'tpSample') { setSheets([{name: 'Sample', rows: SAMPLE}], 'Sample'); S.tab = 'packs'; msg(`Sample line list: ${S.lines.length} lines.`); paintSrc(); paint(); }
  else if (b.id === 'tpPasteGo') { const t = $('#tpPaste').value; if (!t.trim()) { msg('Paste rows first.', 'warn'); return; } setSheets([{name: 'Pasted rows', rows: readText(t)}], 'Pasted rows'); msg(`${S.lines.length} lines pasted.`); paintSrc(); paint(); }
  else if (b.dataset.tab) { S.tab = b.dataset.tab; paint(); }
  else if (b.id === 'tpCAdd') { const pk = build().packs[0]; S.closures.push({id: S.cid++, pack: pk ? pk.no : '', type: 'Blind flange', tag: '', size: '', rating: '', rated: null, cert: ''}); paint(); }
  else if (b.id === 'tpCAll') { build().packs.filter(pk => !S.closures.some(c => c.pack === pk.no)).forEach(pk => S.closures.push({id: S.cid++, pack: pk.no, type: 'Blind flange', tag: '', size: '', rating: '', rated: null, cert: ''})); paint(); }
  else if (b.dataset.crm) { S.closures = S.closures.filter(c => c.id !== +b.dataset.crm); paint(); }
  else if (b.id === 'tpXlsx') { if (PRO.gate('The Excel test pack list')) excel(); } });
P.addEventListener('change', e => { const t = e.target;
  if (t.dataset.map) { const sh = S.sheets[S.si]; if (!sh) return; if (t.value === '') delete S.map[t.dataset.map]; else S.map[t.dataset.map] = +t.value; if (['dp', 'tp'].includes(t.dataset.map)) S.unit = unitGuess(sh.rows[S.hr] || [], S.map); fromRows(); paintSrc(); paint(); }
  else if (t.id === 'tpSheet') { S.si = +t.value; remap(); paintSrc(); paint(); }
  else if (t.id === 'tpHr') { const sh = S.sheets[S.si]; S.hr = Math.max(0, Math.min(sh.rows.length - 1, (+t.value || 1) - 1)); S.map = guessMap(sh.rows[S.hr] || []); fromRows(); paintSrc(); paint(); }
  else if (t.id === 'tpUnit') { S.unit = t.value; paint(); } else if (t.id === 'tpTu') { S.tunit = t.value; paint(); }
  else if (t.dataset.by) { S.by[t.dataset.by] = t.checked; paint(); }
  else if (t.id === 'tpDef') { S.defMed = t.value; paint(); }
  else if (t.dataset.c) { const c = S.closures.find(x => x.id === +t.dataset.cid); if (!c) return; const k = t.dataset.c; c[k] = k === 'rated' ? num(t.value) : t.value.trim(); setTimeout(paint, 0); }
  else if (t.dataset.e) { const l = S.lines.find(x => x.id === +t.dataset.id); if (!l) return; const k = t.dataset.e; l[k] = k === 'area' || k === 'med' ? t.value.trim() : num(t.value); setTimeout(paint, 0); } });
P.addEventListener('input', e => { const t = e.target;
  if (t.id === 'tpBand') { S.band = Math.max(0, Math.min(50, +t.value || 0)); later(); } else if (t.id === 'tpMaxN') { S.maxN = t.value; later(); } else if (t.id === 'tpPre') { S.prefix = t.value; later(); }
  else if (t.dataset.ratio != null) { const v = num(t.value); if (v == null || v < 1) delete S.ratio[t.dataset.ratio]; else S.ratio[t.dataset.ratio] = Math.min(6.5, v); later(); } });
document.addEventListener('pro-change', paint); document.addEventListener('proj-change', fromProject); fromProject();
