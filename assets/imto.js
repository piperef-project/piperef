/* Iso MTO extractor: read the material list (BOM) printed on isometric PDFs, or the components in PCF files,
   and build one combined MTO. Everything runs in the browser; files are never uploaded. PDF text by pdf.js (Apache-2.0). */
import * as PRO from './procore.js?v=20261206i';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261206i';
const P = document.getElementById('p-imto');
const V = '20261206i';
if (!document.getElementById('im-css')) { const st = document.createElement('style'); st.id = 'im-css'; st.textContent = `
#p-imto .im-note{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--paper,#F7F9FC);font-size:13.5px;line-height:1.5;color:var(--ink-2);margin:12px 0}
#p-imto .im-note svg{flex:none;width:18px;height:18px;margin-top:1px;stroke:#147A4A;fill:none;stroke-width:2}
#p-imto .im-drop{display:grid;place-items:center;gap:6px;text-align:center;padding:28px 18px;border:2px dashed var(--rule-strong);border-radius:16px;background:var(--sheet);cursor:pointer;transition:border-color .15s,background .15s}
#p-imto .im-drop:hover,#p-imto .im-drop.over{border-color:var(--accent);background:var(--accent-soft,#EEF3FD)}
#p-imto .im-drop b{font-size:16px}#p-imto .im-drop small{color:var(--muted);font-size:13px}
#p-imto .im-drop svg{width:34px;height:34px;stroke:var(--accent);fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#p-imto .im-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0 10px}
#p-imto .im-b{height:36px;padding:0 13px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
#p-imto .im-b:hover{border-color:var(--accent)}#p-imto .im-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
#p-imto .im-b:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-imto .im-chk{display:inline-flex;gap:6px;align-items:center;font-size:13.5px;margin-right:6px}
#p-imto .im-tabs{display:flex;gap:4px;border-bottom:1px solid var(--rule);margin:18px 0 0}
#p-imto .im-tabs button{border:0;background:none;padding:10px 14px;font:inherit;font-weight:650;font-size:14px;color:var(--muted);border-bottom:2px solid transparent;cursor:pointer}
#p-imto .im-tabs button.on{color:var(--ink);border-bottom-color:var(--accent)}
#p-imto .im-tw{overflow-x:auto;border:1px solid var(--rule);border-top:0;border-radius:0 0 12px 12px;background:var(--sheet)}
#p-imto table{width:100%;border-collapse:collapse;font-size:13.5px}
#p-imto th,#p-imto td{padding:8px 12px;border-top:1px solid var(--rule);text-align:left;vertical-align:top}
#p-imto th{background:var(--paper-2,#F1F4F9);font-size:12.5px;white-space:nowrap;position:sticky;top:0}
#p-imto td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#p-imto td.d{min-width:260px}#p-imto tr.grp td{background:var(--paper-2,#F1F4F9);font-weight:700}
#p-imto .im-sf{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:6px}
#p-imto .im-sf.Shop{background:#E3F0FF;color:#1849A9}#p-imto .im-sf.Field{background:#E5F6EC;color:#147A4A}
#p-imto .im-files{list-style:none;margin:0;padding:0;display:grid;gap:6px}
#p-imto .im-files li{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:9px 12px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet);font-size:13.5px}
#p-imto .im-files li b{margin-right:auto;overflow-wrap:anywhere}#p-imto .im-files .ok{color:#147A4A}#p-imto .im-files .warn{color:#B42318}
#p-imto .im-msg{font-size:14px;margin:8px 0;color:var(--ink-2)}#p-imto .im-msg.warn{color:#B42318}
#p-imto .im-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0 0}
#p-imto .im-kpi div{border:1px solid var(--rule);border-radius:12px;padding:10px 14px;background:var(--sheet)}#p-imto .im-kpi span{display:block;font-size:12.5px;color:var(--muted)}#p-imto .im-kpi b{font-size:22px}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let pdfjs = null;
async function lib() { if (pdfjs) return pdfjs; pdfjs = await import(`./pdfjs/pdf.min.mjs?v=${V}`); pdfjs.GlobalWorkerOptions.workerSrc = new URL(`./pdfjs/pdf.worker.min.mjs?v=${V}`, import.meta.url).href; return pdfjs; }

/* ------------------------------------------------------------ shared helpers */
const DN2NPS = {6:'1/8',8:'1/4',10:'3/8',15:'1/2',20:'3/4',25:'1',32:'1-1/4',40:'1-1/2',50:'2',65:'2-1/2',80:'3',90:'3-1/2',100:'4',125:'5',150:'6',200:'8',250:'10',300:'12',350:'14',400:'16',450:'18',500:'20',550:'22',600:'24',650:'26',700:'28',750:'30',800:'32',850:'34',900:'36',1000:'40',1050:'42',1200:'48'};
const nps = (b, unit) => { if (b == null || !isFinite(b)) return ''; if (unit === 'INCH') { const w = Math.floor(b), f = b - w, fr = {0.125:'1/8',0.25:'1/4',0.375:'3/8',0.5:'1/2',0.75:'3/4'}[Math.round(f * 1000) / 1000]; return fr ? (w ? w + '-' + fr : fr) : String(Math.round(b * 100) / 100); }
  const k = Object.keys(DN2NPS).map(Number).reduce((a, x) => Math.abs(x - b) < Math.abs(a - b) ? x : a, 15); return Math.abs(k - b) <= 3 ? DN2NPS[k] : String(Math.round(b)); };
const catOf = d => { const u = (d || '').toUpperCase();
  if (/\bPIPE\b|\bTUBE\b/.test(u) && !/NIPPLE|SUPPORT|SHOE|CLAMP/.test(u)) return 'Pipe';
  if (/VALVE|\bVLV\b/.test(u)) return 'Valves';
  if (/GASKET|\bGSKT\b/.test(u)) return 'Gaskets';
  if (/\bBOLT|STUD|\bNUT\b/.test(u)) return 'Bolts';
  if (/FLANGE|\bFLG\b|BLIND|SPECTACLE|SPADE|SPACER/.test(u)) return 'Flanges';
  if (/SUPPORT|SHOE|GUIDE|CLAMP|U-BOLT|HANGER|TRUNNION|ANCHOR|\bPS-/.test(u)) return 'Supports';
  if (/ELBOW|\bELL\b|\bTEE\b|REDUCER|\bCAP\b|OLET|COUPLING|NIPPLE|SWAGE|UNION|BEND|CROSS|PLUG|BOSS|FITTING/.test(u)) return 'Fittings';
  if (/INSTRUMENT|THERMOWELL|STRAINER|ORIFICE|STEAM TRAP|FILTER|SIGHT/.test(u)) return 'Inline items';
  return 'Other'; };
const fieldByCat = c => /Valves|Gaskets|Bolts|Supports|Inline items/.test(c);

/* ------------------------------------------------------------ PCF */
function parsePCF(text, file) {
  const L = text.replace(/\r/g, '').split('\n'), comps = [], mats = {}; let cur = null, unitB = 'MM', unitC = 'MM', line = '', inMat = false, matCode = null;
  for (const raw of L) {
    if (!raw.trim()) continue; const top = !/^\s/.test(raw), t = raw.trim().split(/\s+/), k = t[0].toUpperCase(), rest = raw.trim().slice(t[0].length).trim();
    if (top) {
      if (k === 'MATERIALS') { inMat = true; cur = null; continue; }
      if (inMat) { if (k === 'ITEM-CODE') { matCode = rest; mats[matCode] = mats[matCode] || ''; } continue; }
      if (k === 'UNITS-BORE') { unitB = (t[1] || 'MM').toUpperCase(); continue; } if (k === 'UNITS-CO-ORDS') { unitC = (t[1] || 'MM').toUpperCase(); continue; }
      if (k === 'PIPELINE-REFERENCE') { line = rest; cur = null; continue; }
      if (/^(ISOGEN-FILES|UNITS-|MESSAGE-|TEXT|END-POSITION|WELD|ISO-SPLIT|DIMENSION|LOCATION|SPOOL-IDENTIFIER)/.test(k)) { cur = null; continue; }
      cur = {type: k, ep: [], co: null, bp: null, code: '', skey: '', desc: '', sf: '', qty: null}; comps.push(cur); continue;
    }
    if (inMat) { if (k === 'DESCRIPTION' && matCode != null) mats[matCode] = rest; continue; }
    if (!cur) continue;
    const nums = t.slice(1).map(Number);
    if (k === 'END-POINT') cur.ep.push(nums); else if (k === 'CO-ORDS') cur.co = nums; else if (k === 'BRANCH1-POINT') cur.bp = nums;
    else if (k === 'ITEM-CODE') cur.code = rest; else if (k === 'SKEY') cur.skey = rest; else if (k === 'ITEM-DESCRIPTION' || k === 'DESCRIPTION') cur.desc = rest;
    else if (k === 'FABRICATION-ITEM') cur.sf = 'Shop'; else if (k === 'ERECTION-ITEM') cur.sf = 'Field';
    else if (k === 'BOLT-QUANTITY' || k === 'QUANTITY') cur.qty = +t[1] || null;
  }
  const toM = unitC === 'INCH' ? 0.0254 : 0.001, rows = [];
  for (const c of comps) {
    const bores = [...c.ep.map(p => p[3]), c.bp ? c.bp[3] : null, c.co ? c.co[3] : null].filter(b => b > 0);
    const big = bores.length ? Math.max(...bores) : null, small = bores.length ? Math.min(...bores) : null;
    let size = nps(big, unitB); if (small != null && small !== big) size += ' x ' + nps(small, unitB);
    let desc = mats[c.code] || c.desc || (c.type.replace(/-/g, ' ') + (c.skey ? ' (' + c.skey + ')' : ''));
    if (c.type === 'SUPPORT') desc = mats[c.code] || c.desc || ('Pipe support ' + (c.skey || '')).trim();
    const cat = c.type === 'PIPE' ? 'Pipe' : c.type === 'SUPPORT' ? 'Supports' : catOf(desc + ' ' + c.type);
    let qty = 1, unit = 'nos';
    if (c.type === 'PIPE' && c.ep.length >= 2) { const [a, b] = c.ep; qty = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * toM; unit = 'm'; }
    else if (c.qty) qty = c.qty;
    rows.push({file, line: line || file, sf: c.sf || (fieldByCat(cat) ? 'Field' : 'Shop'), sfSrc: c.sf ? 'file' : 'assumed', cat, desc, size, code: c.code, qty, unit});
  }
  return {rows, line: line || file, kind: 'PCF', note: comps.length ? '' : 'No components found in this PCF.'};
}

/* ------------------------------------------------------------ PDF (printed material list) */
const HDR = {pt: /^(PT\.?|PT\.?\s*NO\.?|PT\s*#|PART\s*NO\.?|ITEM\s*NO\.?|NO\.?|MARK|#|ITEM)$/i, desc: /DESCRIPTION|COMPONENT|MATERIAL\s*DESC/i, size: /^(N\.?\s*S\.?|NPS|N\.?\s*D\.?|SIZE|DN|NB|BORE|N\.?S\.?\s*\(.*\)|SIZE\s*\(.*\))$/i,
  code: /ITEM\s*CODE|CMDTY|COMMODITY|PART\s*CODE|CODE|TAG/i, qty: /^(QTY\.?|QUANTITY|QTY\s*\(.*\)|LENGTH\s*\/\s*QTY)$/i, unit: /^(UNIT|UOM)$/i};
function phrases(items) { /* merge neighbouring text items on one line into phrases */
  const out = []; for (const it of items) { const last = out[out.length - 1], cw = it.h * 0.55;
    if (last && it.x - last.x2 < cw * 1.6) { last.s += (it.x - last.x2 > cw * 0.25 ? ' ' : '') + it.s; last.x2 = Math.max(last.x2, it.x2); } else out.push({...it}); }
  return out; }
function linesOf(items) { const sorted = items.filter(i => i.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x), L = [];
  for (const it of sorted) { const l = L[L.length - 1]; if (l && Math.abs(l.y - it.y) < Math.max(2, it.h * 0.45)) l.items.push(it); else L.push({y: it.y, h: it.h, items: [it]}); }
  L.forEach(l => { l.items.sort((a, b) => a.x - b.x); l.ph = phrases(l.items); l.text = l.ph.map(p => p.s).join(' ').replace(/\s+/g, ' ').trim(); }); return L; }
const parseQty = (s, isPipe) => { const t = String(s).trim().toUpperCase().replace(/,/g, ''); if (!t) return null;
  let m = t.match(/^(\d+)'\s*-?\s*(\d+(?:\.\d+)?)?(?:\s*(\d+)\/(\d+))?"?$/); if (m) { const ft = +m[1], inch = (+m[2] || 0) + (m[3] ? m[3] / m[4] : 0); return {q: (ft * 12 + inch) * 0.0254, u: 'm'}; }
  m = t.match(/^(\d+(?:\.\d+)?)\s*(MM|M|MTR|MTRS|METRE|METER|METRES|FT|IN|NOS|NO|EA|PCS|SET|SETS)?\.?$/); if (!m) return null;
  let q = +m[1], u = (m[2] || '').replace(/MTRS?|METRES?|METERS?/, 'M');
  if (u === 'MM') return {q: q / 1000, u: 'm'}; if (u === 'M') return {q, u: 'm'}; if (u === 'FT') return {q: q * 0.3048, u: 'm'}; if (u === 'IN') return {q: q * 0.0254, u: 'm'};
  if (isPipe) return {q: q > 60 ? q / 1000 : q, u: 'm'}; return {q, u: u === 'SET' || u === 'SETS' ? 'sets' : 'nos'}; };
const sizeFrom = (s, desc) => { let t = String(s || '').replace(/["”″]|\bIN\b|\bINCH(ES)?\b/gi, '').trim(); if (t) return t.replace(/\s*[xX×]\s*/g, ' x ');
  const m = String(desc || '').match(/(\d+(?:[-\s]\d\/\d)?|\d\/\d)\s*(?:"|”|″|IN\b|NB\b)(?:\s*[xX×]\s*(\d+(?:[-\s]\d\/\d)?|\d\/\d)\s*(?:"|”|″|IN\b|NB\b)?)?/i); return m ? (m[1].replace(' ', '-') + (m[2] ? ' x ' + m[2].replace(' ', '-') : '')) : ''; };
const LINE_RX = [/(?:PIPELINE\s*REF(?:ERENCE)?|LINE\s*(?:NO|NUMBER|REF)\.?)\s*[:\-]?\s*([A-Z0-9"][A-Z0-9"\-\/\.]{5,})/i, /\b\d{1,2}(?:-\d\/\d)?"?-[A-Z]{1,5}-\d{3,6}(?:-[A-Z0-9]{1,8}){1,3}\b/, /\b[A-Z0-9]{2,6}-\d{1,2}"?-[A-Z]{1,5}-\d{3,6}(?:-[A-Z0-9]{1,8})*\b/];
async function parsePDF(buf, file) {
  const L = await lib(); const doc = await L.getDocument({data: buf}).promise, rows = []; let line = '', textAll = '', tables = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n), tc = await pg.getTextContent();
    const items = tc.items.filter(i => i.str && i.str.trim()).map(i => { const h = Math.hypot(i.transform[2], i.transform[3]) || 8; return {s: i.str, x: i.transform[4], y: i.transform[5], h, x2: i.transform[4] + (i.width || i.str.length * h * 0.5)}; });
    const lines = linesOf(items); textAll += lines.map(l => l.text).join('\n') + '\n';
    const heads = lines.map((l, i) => ({l, i})).filter(({l}) => /DESCRIPTION|COMPONENT/i.test(l.text) && /\bQTY\b|QUANTITY/i.test(l.text));
    heads.forEach(({l: hl, i: hi}, hn) => {
      const cols = []; for (const p of hl.ph) for (const [k, rx] of Object.entries(HDR)) if (rx.test(p.s.trim()) && !cols.some(c => c.k === k)) { cols.push({k, x: p.x, x2: p.x2}); break; }
      if (!cols.some(c => c.k === 'desc') || !cols.some(c => c.k === 'qty')) return;
      tables++; cols.sort((a, b) => a.x - b.x);
      const left = cols[0].x - hl.h * 3, right = cols[cols.length - 1].x2 + hl.h * 8;
      const bound = cols.map((c, i) => i < cols.length - 1 ? (c.x2 + cols[i + 1].x) / 2 : Infinity);
      const colOf = p => { const cx = (p.x + p.x2) / 2; for (let i = 0; i < cols.length; i++) if (cx < bound[i]) return cols[i].k; return cols[cols.length - 1].k; };
      let sf = '', cat = '', last = null, prevY = hl.y, gapMax = hl.h * 5; const stopAt = heads[hn + 1] ? heads[hn + 1].i : lines.length;
      for (let j = hi + 1; j < stopAt; j++) {
        const ln = lines[j], ph = ln.ph.filter(p => p.x2 >= left && p.x <= right); if (!ph.length) continue;
        if (prevY - ln.y > gapMax && last) break; prevY = ln.y;
        const t = ph.map(p => p.s).join(' ').trim().toUpperCase();
        if (/CUT\s*PIPE|CUT\s*LENGTH|PIECE\s*NO|WELD\s*(NO|LIST|SUMMARY)|REVISION|DRAWN\s*BY|CHECKED/.test(t)) break;
        if (/(FABRICATION|SHOP)\s*MAT/.test(t) || t === 'FABRICATION' || t === 'SHOP MATERIALS') { sf = 'Shop'; last = null; continue; }
        if (/(ERECTION|FIELD|SITE)\s*MAT/.test(t) || t === 'ERECTION' || t === 'FIELD MATERIALS') { sf = 'Field'; last = null; continue; }
        const cell = {}; for (const p of ph) { const k = colOf(p); cell[k] = ((cell[k] || '') + ' ' + p.s).trim(); }
        if (!cell.qty && !cell.pt && cell.desc && ph.length === 1 && /^[A-Z][A-Z\s\/&\-]{2,30}$/.test(t) && !/\d/.test(t)) { cat = t.replace(/\s+/g, ' '); last = null; continue; }
        const q = cell.qty ? parseQty(cell.qty, /PIPE/.test(cat) || /^\s*PIPE\b/i.test(cell.desc || '')) : null;
        if (q && (cell.desc || cell.code)) {
          const desc = (cell.desc || cell.code || '').replace(/\s+/g, ' ').trim();
          last = {file, line: '', sf: sf || '', sfSrc: sf ? 'file' : 'assumed', cat: '', desc, size: sizeFrom(cell.size, desc), code: (cell.code || '').trim(), qty: q.q, unit: q.u, sec: cat};
          rows.push(last);
        } else if (last && cell.desc && !cell.qty && !cell.pt) { last.desc = (last.desc + ' ' + cell.desc).replace(/\s+/g, ' '); if (!last.size) last.size = sizeFrom('', last.desc); }
      }
    });
  }
  for (const rx of LINE_RX) { const m = textAll.match(rx); if (m) { line = (m[1] || m[0]).trim(); break; } }
  line = line || file.replace(/\.[^.]+$/, '');
  rows.forEach(r => { r.line = line; r.cat = /PIPE/.test(r.sec || '') && !/SUPPORT/.test(r.sec) ? 'Pipe' : catOf(r.desc + ' ' + (r.sec || ''));
    if (r.cat === 'Pipe' && r.unit !== 'm') { r.unit = 'm'; if (r.qty > 60) r.qty /= 1000; }
    if (!r.sf) r.sf = fieldByCat(r.cat) ? 'Field' : 'Shop'; delete r.sec; });
  const note = !textAll.trim() ? 'No text in this PDF: it looks like a scan, so the material list cannot be read.' : !tables ? 'No material list found (looked for a table with DESCRIPTION and QTY columns).' : !rows.length ? 'Material list found but no rows could be read.' : '';
  return {rows, line, kind: 'PDF', note};
}

/* ------------------------------------------------------------ state, combine, render */
const S = {files: [], split: true, tab: 'all'};
const fmtQ = (q, u) => u === 'm' ? (Math.round(q * 100) / 100).toFixed(2) : String(Math.round(q * 100) / 100);
const ORDER = ['Pipe', 'Fittings', 'Flanges', 'Valves', 'Gaskets', 'Bolts', 'Inline items', 'Supports', 'Other'];
const allRows = () => S.files.flatMap(f => f.rows || []);
function combine(rows, split) { const m = new Map();
  for (const r of rows) { const k = [split ? r.sf : '', r.cat, r.desc.toUpperCase(), r.size, r.code.toUpperCase(), r.unit].join('|');
    const e = m.get(k) || {sf: split ? r.sf : '', cat: r.cat, desc: r.desc, size: r.size, code: r.code, unit: r.unit, qty: 0, lines: new Set()}; e.qty += r.qty; e.lines.add(r.line); m.set(k, e); }
  return [...m.values()].sort((a, b) => (a.sf || '').localeCompare(b.sf || '') || ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || a.desc.localeCompare(b.desc) || String(a.size).localeCompare(String(b.size), undefined, {numeric: true})); }
function render() {
  const rows = allRows(), R = P.querySelector('#imRes'), F = P.querySelector('#imFiles');
  F.innerHTML = S.files.length ? `<ul class="im-files">${S.files.map((f, i) => `<li><b>${esc(f.name)}</b><span>${f.kind || ''}</span><span>${f.busy ? 'Reading…' : f.note ? `<span class="warn">${esc(f.note)}</span>` : `<span class="ok">${f.rows.length} items</span> · line ${esc(f.line)}`}</span><button type="button" class="im-b" data-rm="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join('')}</ul>` : '';
  if (!rows.length) { R.innerHTML = S.files.length && !S.files.some(f => f.busy) ? '<p class="im-msg warn">No materials found yet. Check the notes next to each file.</p>' : ''; return; }
  const comb = combine(rows, S.split), lines = [...new Set(rows.map(r => r.line))], pipeM = rows.filter(r => r.cat === 'Pipe').reduce((a, r) => a + r.qty, 0);
  const assumed = rows.some(r => r.sfSrc === 'assumed');
  const kpi = `<div class="im-kpi"><div><span>Isometrics</span><b>${S.files.filter(f => f.rows?.length).length}</b></div><div><span>Lines</span><b>${lines.length}</b></div><div><span>MTO items</span><b>${comb.length}</b></div><div><span>Pipe, total</span><b>${pipeM.toFixed(1)} m</b></div></div>`;
  const th = `<tr>${S.split ? '<th>Shop / field</th>' : ''}<th>Category</th><th>Description</th><th>Size</th><th>Item code</th><th>Qty</th><th>Unit</th><th>Lines</th></tr>`;
  const tr = e => `<tr>${S.split ? `<td><span class="im-sf ${e.sf}">${e.sf}</span></td>` : ''}<td>${esc(e.cat)}</td><td class="d">${esc(e.desc)}</td><td>${esc(e.size)}</td><td>${esc(e.code)}</td><td class="n">${fmtQ(e.qty, e.unit)}</td><td>${e.unit}</td><td class="n">${e.lines.size}</td></tr>`;
  let body;
  if (S.tab === 'all') body = `<table><thead>${th}</thead><tbody>${comb.map(tr).join('')}</tbody></table>`;
  else body = `<table><thead>${th}</thead><tbody>${lines.map(l => `<tr class="grp"><td colspan="${S.split ? 8 : 7}">Line ${esc(l)}</td></tr>` + combine(rows.filter(r => r.line === l), S.split).map(tr).join('')).join('')}</tbody></table>`;
  R.innerHTML = `${kpi}
   <div class="im-bar" style="margin-top:16px"><label class="im-chk"><input type="checkbox" id="imSplit" ${S.split ? 'checked' : ''}> Split shop and field materials</label>
    <button type="button" class="im-b" id="imCsv">Download CSV</button><button type="button" class="im-b pri" id="imXlsx">Download Excel${PRO.tag()}</button></div>
   ${assumed ? '<p class="im-msg" style="font-size:13px">Where an iso does not say shop or field, valves, gaskets, bolts, supports and inline items are counted as field (erection) and everything else as shop.</p>' : ''}
   <div class="im-tabs" role="tablist"><button type="button" role="tab" data-tab="all" class="${S.tab === 'all' ? 'on' : ''}">Combined MTO</button><button type="button" role="tab" data-tab="line" class="${S.tab === 'line' ? 'on' : ''}">By line</button></div>
   <div class="im-tw">${body}</div>`;
}
const csvCell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
function csv() { const comb = combine(allRows(), S.split);
  const out = [['Shop/field', 'Category', 'Description', 'Size', 'Item code', 'Qty', 'Unit', 'Lines'], ...comb.map(e => [e.sf, e.cat, e.desc, e.size, e.code, fmtQ(e.qty, e.unit), e.unit, e.lines.size])];
  saveFile(new Blob(['﻿' + out.map(r => r.map(csvCell).join(',')).join('\r\n')], {type: 'text/csv'}), 'iso-mto.csv'); }
function excel() { const rows = allRows(), comb = combine(rows, true), comb1 = combine(rows, false);
  const H = ['Category', 'Description', 'Size', 'Item code', 'Qty', 'Unit', 'No. of lines'], row = e => [e.cat, e.desc, e.size, e.code, Math.round(e.qty * 1000) / 1000, e.unit, e.lines.size];
  const lines = [...new Set(rows.map(r => r.line))];
  saveFile(xlsx([
    {name: 'Combined MTO', title: 'Combined MTO, all isometrics', rows: [H, ...comb1.map(row)]},
    {name: 'Shop', title: 'Shop (fabrication) materials', rows: [H, ...comb.filter(e => e.sf === 'Shop').map(row)]},
    {name: 'Field', title: 'Field (erection) materials', rows: [H, ...comb.filter(e => e.sf === 'Field').map(row)]},
    {name: 'By line', title: 'MTO by line', rows: [['Line', 'Shop/field', ...H], ...lines.flatMap(l => combine(rows.filter(r => r.line === l), true).map(e => [l, e.sf, ...row(e)]))]},
    {name: 'Files', title: 'Files read', rows: [['File', 'Type', 'Line', 'Items', 'Note'], ...S.files.map(f => [f.name, f.kind, f.line, f.rows.length, f.note || ''])]},
    {name: 'Notes', head: 0, rows: [['Made with Pipe Ref iso MTO extractor (piperef.net), ' + new Date().toLocaleDateString('en-GB')], ['PDF isometrics are read from their printed material list; PCF files from their components (pipe lengths from end points).'], ['Shop/field comes from the iso where stated; otherwise valves, gaskets, bolts, supports and inline items count as field.'], ['Check against the isometrics before ordering. Add your project allowances for pipe and bolting.']]}
  ], {title: 'Iso MTO'}), 'iso-mto.xlsx'); }

async function add(list) {
  for (const f of list) {
    const ext = (f.name.split('.').pop() || '').toLowerCase(); if (!['pdf', 'pcf', 'txt'].includes(ext)) { S.files.push({name: f.name, kind: '', rows: [], line: '', note: 'Not a PDF or PCF file, so it was skipped.'}); render(); continue; }
    const e = {name: f.name, kind: ext === 'pdf' ? 'PDF' : 'PCF', rows: [], line: '', note: '', busy: true}; S.files.push(e); render();
    try { const r = ext === 'pdf' ? await parsePDF(new Uint8Array(await f.arrayBuffer()), f.name) : parsePCF(await f.text(), f.name); Object.assign(e, r); }
    catch (err) { console.error(err); e.note = 'This file could not be read.'; }
    e.busy = false; render();
  }
}

P.innerHTML = `<div class="phead"><div><h1>Iso MTO extractor</h1><p>Drop isometric PDFs or PCF files and get one combined material take-off: pipe in metres, fittings, flanges, valves, gaskets, bolts and supports, by size and item code, split shop and field.</p></div></div>
 <div class="im-note"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b>Your isometrics are never uploaded.</b> Files are read in this browser tab only.</span></div>
 <label class="im-drop" id="imDrop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><b>Drop isometric PDFs or PCF files here</b><small>Or tap to choose. You can add many files at once: a whole line or a whole area.</small><input type="file" multiple accept=".pdf,.pcf,.txt,application/pdf" hidden></label>
 <div class="im-bar"><button type="button" class="im-b" id="imSample">Try the sample isometrics</button><button type="button" class="im-b" id="imClear">Clear all</button></div>
 <div id="imFiles"></div><div id="imRes"></div>
 <h2 style="margin-top:28px;font-size:18px">How it reads your files</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>PDF isometrics</b> are read from the material list printed on the sheet (Isogen from SP3D, E3D and PDMS, AutoCAD Plant 3D, CADWorx and most others): the table with DESCRIPTION and QTY columns. FABRICATION / ERECTION headings set shop or field.</li>
 <li><b>PCF files</b> are read component by component. Pipe length comes from the end points; descriptions come from the MATERIALS section.</li>
 <li>Scanned isometrics have no text, so their material list cannot be read.</li>
 <li>Quantities are what the isometrics say. Add your project allowances for pipe, gaskets and bolting before ordering.</li></ul>`;
const drop = P.querySelector('#imDrop'), inp = drop.querySelector('input');
inp.onchange = () => { add([...inp.files]); inp.value = ''; };
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); });
P.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rm) { S.files.splice(+b.dataset.rm, 1); render(); }
  else if (b.dataset.tab) { S.tab = b.dataset.tab; render(); }
  else if (b.id === 'imCsv') csv();
  else if (b.id === 'imXlsx') { if (PRO.gate('The Excel MTO download')) excel(); }
  else if (b.id === 'imClear') { S.files = []; render(); }
  else if (b.id === 'imSample') (async () => { const names = ['sample-iso-100-P-1001.pdf', 'sample-iso-100-P-1002.pcf'];
    const fs = await Promise.all(names.map(async n => { const r = await fetch('assets/samples/' + n + '?v=' + V); return new File([await r.blob()], n); })); add(fs); })();
});
P.addEventListener('change', e => { if (e.target.id === 'imSplit') { S.split = e.target.checked; render(); } });
window.__imto = {parsePCF, parsePDF};
