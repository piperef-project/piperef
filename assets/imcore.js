/* Iso MTO core: read isometric material lists from PDF text (pdf.js) and PCF components. Shared by the Iso MTO extractor and iso compare. */
const V = '20261221b';
let pdfjs = null;
const BASE = new URL('./', import.meta.url).href;
async function lib() { if (pdfjs) return pdfjs; pdfjs = await import(BASE + `pdfjs/pdf.min.mjs?v=${V}`); pdfjs.GlobalWorkerOptions.workerSrc = new URL(`./pdfjs/pdf.worker.min.mjs?v=${V}`, import.meta.url).href; return pdfjs; }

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
  return {rows, line: line || file, kind: 'PCF', text, note: comps.length ? '' : 'No components found in this PCF.'};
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
async function parsePDF(buf, file, useLib) {
  const L = useLib || await lib(); const doc = await L.getDocument({data: buf}).promise, rows = [], tbl = []; let line = '', textAll = '', tables = 0;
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
      let sf = '', cat = '', last = null, prevY = hl.y, gapMax = hl.h * 5, lowY = hl.y; const stopAt = heads[hn + 1] ? heads[hn + 1].i : lines.length;
      for (let j = hi + 1; j < stopAt; j++) {
        const ln = lines[j], ph = ln.ph.filter(p => p.x2 >= left && p.x <= right); if (!ph.length) continue;
        if (prevY - ln.y > gapMax && last) break; prevY = ln.y; lowY = Math.min(lowY, ln.y);
        const t = ph.map(p => p.s).join(' ').trim().toUpperCase();
        if (/CUT\s*PIPE|CUT\s*LENGTH|PIECE\s*NO|WELD\s*(NO|LIST|SUMMARY)|REVISION|DRAWN\s*BY|CHECKED/.test(t)) break;
        if (/(FABRICATION|SHOP)\s*MAT/.test(t) || t === 'FABRICATION' || t === 'SHOP MATERIALS') { sf = 'Shop'; last = null; continue; }
        if (/(ERECTION|FIELD|SITE)\s*MAT/.test(t) || t === 'ERECTION' || t === 'FIELD MATERIALS') { sf = 'Field'; last = null; continue; }
        const cell = {}; for (const p of ph) { const k = colOf(p); cell[k] = ((cell[k] || '') + ' ' + p.s).trim(); }
        if (!cell.qty && !cell.pt && cell.desc && ph.length === 1 && /^[A-Z][A-Z\s\/&\-]{2,30}$/.test(t) && !/\d/.test(t)) { cat = t.replace(/\s+/g, ' '); last = null; continue; }
        const q = cell.qty ? parseQty(cell.qty, /PIPE/.test(cat) || /^\s*PIPE\b/i.test(cell.desc || '')) : null;
        if (q && (cell.desc || cell.code)) {
          const desc = (cell.desc || cell.code || '').replace(/\s+/g, ' ').trim();
          last = {file, line: '', sf: sf || '', sfSrc: sf ? 'file' : 'assumed', cat: '', desc, size: sizeFrom(cell.size, desc), code: (cell.code || '').trim(), qty: q.q, unit: q.u, sec: cat,
            pt: (cell.pt || '').trim(), pg: n, rb: [Math.min(...ph.map(p => p.x)), ln.y - ln.h * .3, Math.max(...ph.map(p => p.x2)), ln.y + ln.h]};
          rows.push(last);
        } else if (last && cell.desc && !cell.qty && !cell.pt) { last.desc = (last.desc + ' ' + cell.desc).replace(/\s+/g, ' '); if (!last.size) last.size = sizeFrom('', last.desc); }
      }
      tbl.push({pg: n, rb: [left, lowY - hl.h * .6, right, hl.y + hl.h * 1.4]}); /* where the table sits, in PDF units */
    });
  }
  for (const rx of LINE_RX) { const m = textAll.match(rx); if (m) { line = (m[1] || m[0]).trim(); break; } }
  line = line || file.replace(/\.[^.]+$/, '');
  rows.forEach(r => { r.line = line; r.cat = /PIPE/.test(r.sec || '') && !/SUPPORT/.test(r.sec) ? 'Pipe' : catOf(r.desc + ' ' + (r.sec || ''));
    if (r.cat === 'Pipe' && r.unit !== 'm') { r.unit = 'm'; if (r.qty > 60) r.qty /= 1000; }
    if (!r.sf) r.sf = fieldByCat(r.cat) ? 'Field' : 'Shop'; delete r.sec; });
  const note = !textAll.trim() ? 'No text in this PDF: it looks like a scan, so the material list cannot be read.' : !tables ? 'No material list found (looked for a table with DESCRIPTION and QTY columns).' : !rows.length ? 'Material list found but no rows could be read.' : '';
  return {rows, line, kind: 'PDF', text: textAll, note, tables: tbl};
}

const ORDER = ['Pipe', 'Fittings', 'Flanges', 'Valves', 'Gaskets', 'Bolts', 'Inline items', 'Supports', 'Other'];
function combine(rows, split) { const m = new Map();
  for (const r of rows) { const k = [split ? r.sf : '', r.cat, r.desc.toUpperCase(), r.size, r.code.toUpperCase(), r.unit].join('|');
    const e = m.get(k) || {sf: split ? r.sf : '', cat: r.cat, desc: r.desc, size: r.size, code: r.code, unit: r.unit, qty: 0, lines: new Set()}; e.qty += r.qty; e.lines.add(r.line); m.set(k, e); }
  return [...m.values()].sort((a, b) => (a.sf || '').localeCompare(b.sf || '') || ORDER.indexOf(a.cat) - ORDER.indexOf(b.cat) || a.desc.localeCompare(b.desc) || String(a.size).localeCompare(String(b.size), undefined, {numeric: true})); }

export {parsePDF, parsePCF, combine, ORDER};
