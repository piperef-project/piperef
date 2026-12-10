/* P&ID line list extractor: read every line number on P&ID PDFs (CAD PDFs with text) and build a line list
   split into size, area, service, number, piping class and insulation, with the sheets each line appears on.
   The user can set the project's line number format from one example; otherwise common formats are tried.
   Flags: no class, class or insulation differing between sheets, two sizes, a number used by two services,
   gaps in the numbering. Everything runs in the browser; files are never uploaded. PDF reading by pdf.js (Apache-2.0). */
import * as PRO from './procore.js?v=20261210d';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261210d';
import {lib, readPage, U, dwgNo} from './pidtext.js?v=20261210d';
import * as PJ from './proj.js?v=20261210d';
const P = document.getElementById('p-pidll');
const V = '20261210d';
if (!document.getElementById('ll-css')) { const st = document.createElement('style'); st.id = 'll-css'; st.textContent = `
#p-pidll [hidden]{display:none!important}
#p-pidll .ll-note{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--paper,#F7F9FC);font-size:13.5px;line-height:1.5;color:var(--ink-2);margin:12px 0}
#p-pidll .ll-note svg{flex:none;width:18px;height:18px;margin-top:1px;stroke:#147A4A;fill:none;stroke-width:2}
#p-pidll .ll-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;margin:12px 0}
#p-pidll .ll-card h2{font-size:16px;margin:0 0 4px}#p-pidll .ll-card>p{font-size:13.5px;color:var(--ink-2);margin:0 0 10px;line-height:1.5}
#p-pidll .ll-pre{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
#p-pidll .ll-pre button{height:32px;padding:0 12px;border:1px solid var(--rule-strong);border-radius:99px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
#p-pidll .ll-pre button.on{background:var(--accent);border-color:var(--accent);color:#fff}
#p-pidll .ll-ex{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#p-pidll .ll-ex label{font-size:13px;font-weight:600;color:var(--ink-2)}
#p-pidll input[type=text],#p-pidll input[type=search]{height:36px;border:1px solid var(--rule-strong);border-radius:9px;padding:0 12px;font:inherit;font-size:14px;background:var(--sheet);color:var(--ink);min-width:0}
#p-pidll #llEx{width:260px;font-variant-numeric:tabular-nums}
#p-pidll .ll-parts{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;margin-top:10px}
#p-pidll .ll-part{display:grid;gap:3px;justify-items:center}
#p-pidll .ll-part code{font:600 14px ui-monospace,Menlo,Consolas,monospace;padding:4px 8px;border-radius:7px;background:var(--paper-2,#F1F4F9);color:var(--ink)}
#p-pidll .ll-part select{height:30px;border:1px solid var(--rule-strong);border-radius:8px;font:inherit;font-size:12.5px;background:var(--sheet);color:var(--ink)}
#p-pidll .ll-sep{font:700 16px ui-monospace,Menlo,Consolas,monospace;color:var(--muted);padding-bottom:30px}
#p-pidll .ll-fmsg{font-size:13px;margin:8px 0 0;color:var(--ink-2)}#p-pidll .ll-fmsg.warn{color:#B42318}
#p-pidll .ll-drop{display:grid;place-items:center;gap:6px;text-align:center;padding:26px 18px;border:2px dashed var(--rule-strong);border-radius:16px;background:var(--sheet);cursor:pointer}
#p-pidll .ll-drop:hover,#p-pidll .ll-drop.over{border-color:var(--accent);background:var(--accent-soft,#EEF3FD)}
#p-pidll .ll-drop b{font-size:16px}#p-pidll .ll-drop small{color:var(--muted);font-size:13px}
#p-pidll .ll-drop svg{width:34px;height:34px;stroke:var(--accent);fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#p-pidll .ll-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0 10px}
#p-pidll .ll-b{height:36px;padding:0 13px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
#p-pidll a.ll-b{text-decoration:none}#p-pidll .ll-b:hover{border-color:var(--accent)}#p-pidll .ll-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
#p-pidll button:focus-visible,#p-pidll input:focus-visible,#p-pidll select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-pidll .ll-chk{display:inline-flex;gap:6px;align-items:center;font-size:13.5px}
#p-pidll #llQ{width:230px}
#p-pidll .ll-files{list-style:none;margin:0;padding:0;display:grid;gap:6px}
#p-pidll .ll-files li{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:9px 12px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet);font-size:13.5px}
#p-pidll .ll-files li b{margin-right:auto;overflow-wrap:anywhere}#p-pidll .ok{color:#147A4A}#p-pidll .warn{color:#B42318}
#p-pidll .ll-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:16px 0 0}
#p-pidll .ll-kpi div{border:1px solid var(--rule);border-radius:12px;padding:10px 14px;background:var(--sheet)}#p-pidll .ll-kpi span{display:block;font-size:12.5px;color:var(--muted)}#p-pidll .ll-kpi b{font-size:22px}
#p-pidll .ll-kpi .hot b{color:#B45309}
#p-pidll .ll-flags{border:1px solid #F3D9A8;background:#FFF9EE;border-radius:12px;padding:10px 14px;margin:14px 0 0}
#p-pidll .ll-flags h3{font-size:15px;margin:0 0 6px}#p-pidll .ll-flags ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:#4A3A1A}
#p-pidll .ll-tw{border:1px solid var(--rule);border-radius:12px;background:var(--sheet);margin-top:10px}
#p-pidll table{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px}
#p-pidll th,#p-pidll td{padding:8px 10px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}
#p-pidll tbody tr:last-child td{border-bottom:0}
/* the header row stays under the site's top bar while the page scrolls */
#p-pidll th{background:var(--paper-2,#F1F4F9);font-size:12.5px;white-space:nowrap;position:sticky;top:var(--top,56px);z-index:2;box-shadow:0 1px 0 var(--rule)}
#p-pidll thead th:first-child{border-top-left-radius:12px}#p-pidll thead th:last-child{border-top-right-radius:12px}
#p-pidll td.ll-ln{font-weight:650;white-space:nowrap}#p-pidll td.ll-sh{font-size:12.5px;color:var(--ink-2)}#p-pidll td.ll-n{font-variant-numeric:tabular-nums}
#p-pidll .ll-f{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:6px;margin:1px 4px 1px 0}
#p-pidll .ll-f.e{background:#FDE8E7;color:#B42318}#p-pidll .ll-f.w{background:#FEF3E2;color:#9A5B06}
#p-pidll tr.gap td{color:var(--muted);font-style:italic;background:#FFFBF3}
#p-pidll .ll-msg{font-size:14px;margin:8px 0;color:var(--ink-2)}#p-pidll .ll-msg.warn{color:#B42318}
/* phones: the table scrolls inside its box, sideways and down, with the header row fixed at its top */
@media (max-width:760px){#p-pidll .ll-tw{overflow:auto;max-height:72vh}#p-pidll th{top:0}#p-pidll #llQ,#p-pidll #llEx{width:100%}}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const rxq = s => s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');

/* ------------------------------------------------------------ line number format */
const TYPES = [['size', 'Size'], ['area', 'Unit / area'], ['svc', 'Service'], ['num', 'Number'], ['cls', 'Piping class'], ['ins', 'Insulation'], ['fix', 'Fixed text']];
const SIZE = '(\\d{1,2}(?:[-\\s]\\d\\/\\d)?|\\d\\/\\d|\\d{1,2}\\.\\d|\\d{2,4})\\s*("|IN\\b|NB\\b|MM\\b)?';
const PRESETS = [['auto', 'Automatic'], ['6"-P-1001-A1A1-H', '6"-P-1001-A1A1-H'], ['150-P-1001-A1A1-H', '150-P-1001-A1A1-H'], ['P-1001-6"-A1A1-H', 'P-1001-6"-A1A1-H']];
const DN = [15, 20, 25, 32, 40, 50, 65, 80, 90, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 1000, 1050, 1100, 1200, 1400, 1500];
const nps = s => { const t = String(s || '').trim().replace(/\s+/, '-'); let m = /^(\d+)-(\d)\/(\d)$/.exec(t); if (m) return +m[1] + m[2] / m[3]; m = /^(\d)\/(\d)$/.exec(t); if (m) return m[1] / m[2]; return parseFloat(t); };
/* split an example into parts and separators: 6"-P-1001-A1A1-H → [6"] - [P] - [1001] - [A1A1] - [H]; 1-1/2" stays one part */
function split(ex) { /* protect fractions (3/4", 1-1/2", 1 1/2") so they stay one part */
  const u = U(ex).replace(/(^|[^\d])(\d+)[-\s](\d)\/(\d)/g, '$1$2~$3§$4').replace(/(\d)\/(\d)/g, '$1§$2'), parts = [], seps = [];
  const toks = u.split(/(\s*[-_\/.]\s*|\s+)/);
  for (let i = 0; i < toks.length; i++) { const t = toks[i]; if (i % 2 === 0) { if (t !== '') parts.push(t.replace('~', '-').replace(/§/g, '/')); } else if (parts.length) seps.push(t.trim() || ' '); }
  seps.length = Math.max(0, parts.length - 1); return {parts, seps}; }
function guess(parts) { const t = []; let svc = false, num = false, size = false, cls = false;
  parts.forEach((p, i) => { let k; const last = i === parts.length - 1;
    if (/("|IN|NB|MM)$/.test(p) || /\d\/\d/.test(p)) k = size ? 'fix' : 'size';
    else if (/^[A-Z]{1,5}$/.test(p)) k = !svc ? 'svc' : num && last ? (cls ? 'ins' : 'cls') : 'fix';
    else if (/^\d+[A-Z]?$/.test(p)) { if (!svc) { const v = parseInt(p, 10); k = !size && /^\d+$/.test(p) && !/^0/.test(p) && (v <= 48 || DN.includes(v)) ? 'size' : 'area'; } else if (!num) k = 'num'; else k = !size && /^\d+$/.test(p) ? 'size' : 'fix'; }
    else if (/^[A-Z0-9]+$/.test(p)) k = num && !cls ? 'cls' : cls && last ? 'ins' : 'fix';
    else k = 'fix';
    if (k === 'svc') svc = true; if (k === 'num') num = true; if (k === 'size') size = true; if (k === 'cls') cls = true; t.push(k); });
  return t; }
function compile(F) { /* format → regexes for a full line number and for one with no class */
  const pat = (k, p) => k === 'size' ? SIZE : k === 'area' ? (/^\d+$/.test(p) ? `(\\d{${p.length}})` : `([A-Z0-9]{${p.length}})`) : k === 'svc' ? '([A-Z]{1,5})' : k === 'num' ? `(\\d{${(p.match(/\d+/) || ['0000'])[0].length}}[A-Z]?)` : k === 'cls' ? '([A-Z0-9]{1,8})' : k === 'ins' ? '([A-Z][A-Z0-9]{0,5})' : `(${rxq(p)})`;
  const sep = s => s === ' ' ? '\\s+' : `\\s*${rxq(s)}\\s*`;
  const build = upto => { let r = ''; const names = [], n = upto ?? F.parts.length;
    for (let i = 0; i < n; i++) { const k = F.types[i], body = pat(k, F.parts[i]), s = i ? sep(F.seps[i - 1]) : '';
      r += k === 'ins' && i === n - 1 && i > 0 ? `(?:${s}${body})?` : s + body; names.push(k); if (k === 'size') names.push('unit'); }
    /* class is the last part of the example: still accept an insulation or tracing code after it */
    if (upto == null && F.types[n - 1] === 'cls' && !F.types.includes('ins')) { r += `(?:\\s*-\\s*${pat('ins')})?`; names.push('ins'); }
    return {rx: new RegExp(`(?:^|[^A-Z0-9/"])(${r})(?![A-Z0-9])` + (upto != null ? '(?!\\s*[-_]\\s*[A-Z0-9])' : ''), 'g'), names}; };
  const ci = F.types.indexOf('cls'), ni = F.types.indexOf('num');
  return {full: build(), bare: ci > ni && ni >= 0 && F.types.slice(ci + 1).every(k => k === 'ins') ? build(ci) : null}; }
function mkFormat(ex, types) { const {parts, seps} = split(ex); const t = types && types.length === parts.length ? types : guess(parts);
  const F = {ex: U(ex), parts, seps, types: t}; const need = ['svc', 'num'].filter(k => !t.includes(k));
  F.err = !parts.length ? 'Type a line number.' : need.length ? `Mark which part is the ${need.map(k => TYPES.find(x => x[0] === k)[1].toLowerCase()).join(' and which is the ')}.` : ['svc', 'num', 'size', 'cls', 'ins', 'area'].some(k => t.filter(x => x === k).length > 1) ? 'Each kind of part can be used once (except fixed text).' : '';
  if (!F.err) Object.assign(F, compile(F)); return F; }
const AUTO = ['6"-P-1001-A1A1-H', '150-P-1001-A1A1-H', 'P-1001-6"-A1A1-H'];
const NOTSVC = /^(?:PID|PFD|UFD|DWG|DOC|SHT|SH|REV|NO|DN|NB|NPS|SCH|CL|ISO|PG|TAG|REF)$/;
const ISA1 = 'AFLPTHSDEKQWJZBGIMNORUVXY', ISA2 = 'ACDEGHIKLNORSTUVWXYZQFP';
const looksTag = s => s.length >= 2 && ISA1.includes(s[0]) && [...s.slice(1)].every(c => ISA2.includes(c));
/* auto mode: the same format with any number of digits (3 to 6) */
const autoFmts = () => AUTO.map(e => { const F = mkFormat(e); F.full.rx = new RegExp(F.full.rx.source.replace('\\d{4}[A-Z]?', '\\d{3,6}[A-Z]?'), 'g'); if (F.bare) F.bare.rx = new RegExp(F.bare.rx.source.replace('\\d{4}[A-Z]?', '\\d{3,6}[A-Z]?'), 'g'); return F; });
function parseRun(u, fmts, dwg) { const out = [], seen = new Set();
  for (const F of fmts) { for (const [R, bare] of [[F.full, false], [F.bare, true]]) { if (!R || (bare && out.length)) continue; R.rx.lastIndex = 0; let m;
      while ((m = R.rx.exec(u))) { const raw = m[1].replace(/\s*([-_\/.])\s*/g, '$1').replace(/\s+/g, ' ').trim(); if (seen.has(raw)) continue;
        const o = {raw, size: '', unit: '', area: '', svc: '', num: '', cls: '', ins: ''}; R.names.forEach((k, i) => { if (k !== 'fix' && m[i + 2] != null) o[k] = m[i + 2].trim(); });
        if (o.unit === 'IN') o.unit = '"';
        if (NOTSVC.test(o.svc) || (dwg && raw.replace(/[\s"]/g, '') === dwg.replace(/[\s"]/g, ''))) continue;
        if (o.size && !o.unit) { const v = nps(o.size); if (!(v > 0 && (v <= 48 || DN.includes(v)))) continue; }
        if (bare && !o.unit && looksTag(o.svc)) continue; /* 100-PT-1001 is an instrument tag, not a line with no class */
        seen.add(raw); out.push(o); } }
    if (out.length) break; }
  return out; }

/* ------------------------------------------------------------ state */
let saved = null; try { saved = JSON.parse(localStorage.getItem('piperef-ll-format') || 'null'); } catch {}
const S = {files: [], perSvc: null, q: '', onlyFlags: false, fmt: null, preset: 'auto'};
if (saved && saved.ex) { S.fmt = mkFormat(saved.ex, saved.types); S.preset = saved.custom ? 'custom' : saved.ex; }
const fmts = () => S.fmt && !S.fmt.err ? [S.fmt] : autoFmts();
function sizeIsDN(f) { if (S.fmt && !S.fmt.err) { const i = S.fmt.types.indexOf('size'); if (i < 0) return false; const p = S.fmt.parts[i]; return /MM|NB/.test(p) || (!/"|IN|\//.test(p) && nps(p) >= 50); }
  return f.hits.some(h => !h.unit && !/\//.test(h.size) && nps(h.size) >= 50); }
function reparse() { const F = fmts(); for (const f of S.files) { if (!f.pages) continue; f.hits = [];
    for (const pg of f.pages) pg.texts.forEach(t => parseRun(t, F, pg.dwg).forEach(h => f.hits.push({...h, sheet: pg.sheet})));
    const dn = sizeIsDN(f); f.hits.forEach(h => { h.dn = h.unit === 'MM' || h.unit === 'NB' || (!h.unit && dn); }); } }
const sizeTxt = r => !r.size ? '' : r.dn ? `DN ${r.size}` : `${r.size.replace(/\s+/, '-')}"`;
function build() {
  const all = S.files.flatMap(f => f.hits || []), byFull = new Map();
  for (const h of all) { const k = [h.area, h.svc, h.num, h.size ? nps(h.size) + (h.dn ? 'dn' : '') : '', h.cls, h.ins].join('|'); let e = byFull.get(k);
    if (!e) byFull.set(k, e = {...h, sheets: new Set(), n: 0}); e.sheets.add(h.sheet); e.n++; }
  const rows = [...byFull.values()], byNum = new Map();
  rows.forEach(r => { r.flags = []; const k = r.area + '|' + r.svc + '|' + r.num; (byNum.get(k) || byNum.set(k, []).get(k)).push(r); });
  for (const g of byNum.values()) { if (g.length < 2) continue;
    const cls = new Set(g.map(r => r.cls).filter(Boolean)), sz = new Set(g.map(r => r.size && nps(r.size)).filter(Boolean)), ins = new Set(g.filter(r => r.cls).map(r => r.ins));
    g.forEach(r => { if (cls.size > 1 && r.cls) r.flags.push(['e', `Class differs between sheets (${[...cls].join(' / ')})`]);
      if (sz.size > 1) r.flags.push(['w', 'Two sizes: check for a reducer']);
      if (ins.size > 1 && r.cls) r.flags.push(['w', `Insulation differs (${[...ins].map(x => x || 'none').join(' / ')})`]); }); }
  rows.forEach(r => { if (!r.cls) r.flags.push(['e', 'No piping class']); });
  const base = r => parseInt(r.num, 10);
  const svcOf = new Map(); rows.forEach(r => { const k = r.area + '|' + base(r); (svcOf.get(k) || svcOf.set(k, new Set()).get(k)).add(r.svc); });
  const shared = [...svcOf.values()].some(s => s.size > 1), perSvc = S.perSvc == null ? shared : S.perSvc;
  if (!perSvc) rows.forEach(r => { const s = svcOf.get(r.area + '|' + base(r)); if (s.size > 1) r.flags.push(['e', `Number ${r.num} also used for ${[...s].filter(x => x !== r.svc).join(', ')}`]); });
  const gaps = [], groups = new Map(); rows.forEach(r => { const g = r.area + '|' + (perSvc ? r.svc : ''); (groups.get(g) || groups.set(g, []).get(g)).push(r); });
  for (const [g, rs] of groups) { const [area, svc] = g.split('|'); const w = rs[0].num.replace(/[A-Z]$/, '').length, v = [...new Set(rs.map(base))].sort((a, b) => a - b);
    for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1]; if (d > 1 && d <= 11) for (let n = v[i - 1] + 1; n < v[i]; n++) gaps.push({area, svc, n, gap: true, label: [area, svc, String(n).padStart(w, '0')].filter(Boolean).join('-')}); } }
  const cmp = (a, b) => (a.area || '').localeCompare(b.area || '') || (perSvc ? (a.svc || '').localeCompare(b.svc || '') : 0) || (a.gap ? a.n : base(a)) - (b.gap ? b.n : base(b)) || (a.svc || '').localeCompare(b.svc || '') || (a.num || '').localeCompare(b.num || '') || (b.size ? nps(b.size) : 0) - (a.size ? nps(a.size) : 0) || (a.cls || '').localeCompare(b.cls || '');
  rows.sort(cmp); gaps.sort(cmp);
  return {rows, gaps, perSvc, cmp, hasArea: rows.some(r => r.area)};
}

/* ------------------------------------------------------------ files */
async function add(list) {
  const L = await lib();
  for (const f of list) {
    if (!/\.pdf$/i.test(f.name)) { S.files.push({name: f.name, note: 'Not a PDF, so it was skipped.', hits: []}); paint(); continue; }
    const e = {name: f.name, hits: [], pages: [], busy: true, note: ''}; S.files.push(e); paint();
    try { const doc = await L.getDocument({data: new Uint8Array(await f.arrayBuffer())}).promise; let text = 0;
      for (let n = 1; n <= doc.numPages; n++) { const d = await readPage(await doc.getPage(n)); text += d.runs.length; const dw = dwgNo(d.runs, d.W, d.H);
        e.pages.push({sheet: dw || (doc.numPages > 1 ? `${f.name} p.${n}` : f.name), dwg: dw, texts: d.runs.map(r => U(r.s))}); }
      if (!text) e.note = 'No text in this PDF (scanned, or text drawn as lines). Line numbers can only be read from PDFs with selectable text.';
    } catch (err) { console.error(err); e.note = 'This file could not be read as a PDF.'; }
    e.busy = false; reparse(); paint();
  }
}

/* ------------------------------------------------------------ page */
function paintFormat() {
  P.querySelectorAll('.ll-pre button').forEach(b => b.classList.toggle('on', b.dataset.pre === S.preset));
  const box = P.querySelector('#llParts'), msgEl = P.querySelector('#llFmsg'), ex = P.querySelector('#llEx');
  if (S.preset === 'auto' || !S.fmt) { box.innerHTML = ''; if (S.preset === 'auto') ex.value = ''; msgEl.className = 'll-fmsg'; msgEl.textContent = S.preset === 'auto' ? 'Tries the three common formats. For best results, type one line number from your P&ID.' : 'Type one line number exactly as on your P&ID.'; return; }
  if (document.activeElement !== ex) ex.value = S.fmt.ex;
  const F = S.fmt; box.innerHTML = F.parts.map((p, i) => `${i ? `<span class="ll-sep" aria-hidden="true">${esc(F.seps[i - 1] === ' ' ? '␣' : F.seps[i - 1])}</span>` : ''}<div class="ll-part"><code>${esc(p)}</code><select data-pi="${i}" aria-label="What is ${esc(p)}">${TYPES.map(([k, l]) => `<option value="${k}" ${F.types[i] === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('');
  msgEl.className = 'll-fmsg' + (F.err ? ' warn' : ''); msgEl.textContent = F.err || 'Check what each part is. Only line numbers in this format are read.';
}
function setFormat(F, preset, fromProject) { S.fmt = F; S.preset = preset; const v = F ? {ex: F.ex, types: F.types, custom: preset === 'custom'} : null;
  try { localStorage.setItem('piperef-ll-format', JSON.stringify(v)); } catch {} if (!fromProject) PJ.setSetting('llFormat', v || undefined).catch(() => {});
  paintFormat(); reparse(); paint(); }
/* the active project's line number format wins over this browser's last one */
async function projFormat() { const v = await PJ.setting('llFormat').catch(() => undefined); if (v && v.ex && (!S.fmt || S.fmt.ex !== v.ex || S.fmt.types.join() !== (v.types || []).join())) setFormat(mkFormat(v.ex, v.types), v.custom ? 'custom' : v.ex, true); }
function paint() {
  const F = P.querySelector('#llFiles'), R = P.querySelector('#llRes');
  F.innerHTML = S.files.length ? `<ul class="ll-files">${S.files.map((f, i) => { const n = new Set((f.hits || []).map(h => h.area + '|' + h.svc + '|' + h.num)).size, np = (f.pages || []).length, sh = `${np} sheet${np === 1 ? '' : 's'}`;
    return `<li><b>${esc(f.name)}</b><span>${f.busy ? 'Reading…' : f.note ? `<span class="warn">${esc(f.note)}</span>` : n ? `<span class="ok">${n} line number${n === 1 ? '' : 's'}</span> · ${sh}` : `<span class="warn">No line numbers in this format</span> · ${sh}`}</span><button type="button" class="ll-b" data-rm="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`; }).join('')}</ul>` : '';
  const D = build(); S.D = D;
  /* hand the line list to the hydrotest pack builder */
  if (D.rows.length) try { localStorage.setItem('piperef-linelist', JSON.stringify({at: Date.now(), rows: D.rows.map(r => ({raw: r.raw, size: sizeTxt(r), cls: r.cls, ins: r.ins, area: r.area, sheets: [...r.sheets]}))})); } catch {}
  if (!D.rows.length) { R.innerHTML = S.files.some(f => f.pages && f.pages.length) && !S.files.some(f => f.busy) ? '<p class="ll-msg warn">No line numbers found. Set your line number format above, typed exactly as on the P&amp;ID.</p>' : ''; return; }
  const {rows, gaps, perSvc} = D, flagged = rows.filter(r => r.flags.length), nums = new Set(rows.map(r => r.area + '|' + r.svc + '|' + r.num)), sheets = new Set(rows.flatMap(r => [...r.sheets]));
  const cnt = t => rows.filter(r => r.flags.some(f => f[1].startsWith(t))).length, pl = (n, a, b) => `<b>${n}</b> ${n === 1 ? a : b}`;
  const fl = [[cnt('No piping class'), 'line number with no piping class', 'line numbers with no piping class'], [cnt('Class differs'), 'line shown with different classes', 'lines shown with different classes'], [cnt('Number '), 'line whose number is also used for another service', 'lines whose number is also used for another service'], [cnt('Two sizes'), 'line shown in two sizes (check for a reducer)', 'lines shown in two sizes (check for a reducer)'], [cnt('Insulation differs'), 'line shown with different insulation', 'lines shown with different insulation'], [gaps.length, 'missing number in the sequence', 'missing numbers in the sequence']].filter(x => x[0]);
  R.innerHTML = `<div class="ll-kpi"><div><span>P&amp;ID sheets</span><b>${sheets.size}</b></div><div><span>Line numbers</span><b>${nums.size}</b></div><div><span>Services</span><b>${new Set(rows.map(r => r.svc)).size}</b></div><div class="${flagged.length + gaps.length ? 'hot' : ''}"><span>To check</span><b>${flagged.length + gaps.length}</b></div></div>
   ${fl.length ? `<div class="ll-flags"><h3>To check before issuing the line list</h3><ul>${fl.map(x => `<li>${pl(x[0], x[1], x[2])}</li>`).join('')}</ul></div>` : ''}
   <div class="ll-bar" style="margin-top:16px"><input type="search" id="llQ" placeholder="Filter: P-1001, CW, A1A…" value="${esc(S.q)}" aria-label="Filter the line list">
    <label class="ll-chk"><input type="checkbox" id="llOnly" ${S.onlyFlags ? 'checked' : ''}> Only lines to check</label>
    <label class="ll-chk"><input type="checkbox" id="llPer" ${perSvc ? 'checked' : ''}> Numbers run per service</label>
    <span style="flex:1"></span><a class="ll-b" href="hydrotest-pack-builder.html">Make hydrotest packs</a><button type="button" class="ll-b pri" id="llXlsx">Download Excel${PRO.tag()}</button></div>
   <div class="ll-tw" id="llList"><table><thead><tr><th scope="col">Line number</th><th scope="col">Size</th>${D.hasArea ? '<th scope="col">Unit / area</th>' : ''}<th scope="col">Service</th><th scope="col">Number</th><th scope="col">Class</th><th scope="col">Insulation</th><th scope="col">P&amp;ID sheets</th><th scope="col">Check</th></tr></thead><tbody id="llBody"></tbody></table></div>`;
  table();
}
function table() { const D = S.D, body = P.querySelector('#llBody'); if (!D || !body) return; const q = S.q.toUpperCase().trim(), cols = 8 + (D.hasArea ? 1 : 0);
  const hit = r => !q || r.raw.includes(q) || [r.area, r.svc, r.num, r.cls, r.ins].some(x => x && x === q) || [...r.sheets].some(s => s.toUpperCase().includes(q)) || r.flags.some(f => f[1].toUpperCase().includes(q));
  const rows = D.rows.filter(r => (!S.onlyFlags || r.flags.length) && hit(r)), list = [...rows, ...(q ? [] : D.gaps)].sort(D.cmp);
  body.innerHTML = list.map(r => r.gap
    ? `<tr class="gap"><td class="ll-ln">${esc(r.label)}</td><td colspan="${cols - 2}">Not found on these P&amp;IDs. Deleted, or still to be added?</td><td><span class="ll-f w">Missing number</span></td></tr>`
    : `<tr><td class="ll-ln">${esc(r.raw)}</td><td class="ll-n">${esc(sizeTxt(r)) || '—'}</td>${D.hasArea ? `<td>${esc(r.area) || '—'}</td>` : ''}<td>${esc(r.svc)}</td><td class="ll-n">${esc(r.num)}</td><td>${esc(r.cls) || '—'}</td><td>${esc(r.ins) || '—'}</td><td class="ll-sh">${[...r.sheets].map(esc).join('<br>')}</td><td>${r.flags.map(f => `<span class="ll-f ${f[0]}">${esc(f[1])}</span>`).join('')}</td></tr>`).join('') || `<tr><td colspan="${cols}">No lines match the filter.</td></tr>`; }
function excel() { const D = build(), A = D.hasArea;
  const H = ['Line number', 'Size', ...(A ? ['Unit / area'] : []), 'Service', 'Number', 'Piping class', 'Insulation', 'P&ID sheets', 'Times shown', 'Check'];
  const row = r => [r.raw, sizeTxt(r), ...(A ? [r.area] : []), r.svc, r.num, r.cls, r.ins, [...r.sheets].join(', '), r.n, r.flags.map(f => f[1]).join('; ')];
  saveFile(xlsx([
    {name: 'Line list', title: 'Line list from P&IDs', rows: [H, ...D.rows.map(row)]},
    {name: 'To check', title: 'Lines to check', rows: [['Line number', 'Check', 'P&ID sheets'], ...[...D.rows.filter(r => r.flags.length), ...D.gaps].sort(D.cmp).flatMap(r => r.gap ? [[r.label, 'Missing number in the sequence' + (D.perSvc ? ' (per service)' : ''), '']] : r.flags.map(f => [r.raw, f[1], [...r.sheets].join(', ')]))]},
    {name: 'Files', title: 'Files read', rows: [['File', 'Sheets', 'Line numbers', 'Note'], ...S.files.map(f => [f.name, (f.pages || []).length, new Set((f.hits || []).map(h => h.area + '|' + h.svc + '|' + h.num)).size, f.note || ''])]},
    {name: 'Notes', head: 0, rows: [['Made with Pipe Ref P&ID line list extractor (piperef.net), ' + new Date().toLocaleDateString('en-GB')], ['Line number format: ' + (S.fmt && !S.fmt.err ? S.fmt.ex + ' (' + S.fmt.types.map(k => TYPES.find(t => t[0] === k)[1]).join(', ') + ')' : 'automatic (common formats)')], ['Read from the text on the P&ID sheets. Line numbers drawn as lines (no selectable text) cannot be read.'], ['Missing numbers are gaps of up to 10 in the numbering; check whether they were deleted on purpose.']]}
  ], {title: 'Line list'}), 'pid-line-list.xlsx'); }

P.innerHTML = `<div class="phead"><div><h1>P&amp;ID line list extractor</h1><p>Drop your P&amp;ID PDFs and get every line number as a line list: size, service, number, piping class and insulation, with the sheets each line is on. Lines with no class, class conflicts, numbers used twice and gaps in the numbering are flagged.</p></div></div>
 <div class="ll-note"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b>Your P&amp;IDs are never uploaded.</b> Files are read in this browser tab only.</span></div>
 <section class="ll-card" aria-labelledby="llFh"><h2 id="llFh">1. Your line number format</h2><p>Every project numbers lines differently. Pick a format, or type one line number exactly as it appears on your P&amp;ID and check what each part is.</p>
  <div class="ll-pre" role="group" aria-label="Line number format">${PRESETS.map(([k, l]) => `<button type="button" data-pre="${esc(k)}">${esc(l)}</button>`).join('')}<button type="button" data-pre="custom">Type my own</button></div>
  <div class="ll-ex"><label for="llEx">Example line number</label><input type="text" id="llEx" placeholder='e.g. 6"-P-1001-A1A1-H' autocomplete="off" spellcheck="false"></div>
  <div class="ll-parts" id="llParts"></div><p class="ll-fmsg" id="llFmsg" role="status"></p></section>
 <section class="ll-card" aria-labelledby="llPh"><h2 id="llPh">2. Your P&amp;IDs</h2>
  <div id="llProj"></div>
  <label class="ll-drop" id="llDrop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><b>Drop P&amp;ID PDFs here</b><small>Or tap to choose. Multi-sheet PDFs and many files at once are fine.</small><input type="file" multiple accept=".pdf,application/pdf" hidden></label>
  <div class="ll-bar"><button type="button" class="ll-b" id="llSample">Try the sample P&amp;IDs</button><button type="button" class="ll-b" id="llClear">Clear all</button></div>
  <div id="llFiles"></div></section>
 <div id="llRes"></div>
 <h2 style="margin-top:28px;font-size:18px">How it reads your P&amp;IDs</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>Only text in your format is read</b>, so instrument tags, equipment and drawing numbers are not mistaken for lines. The line number keeps the same count of digits as your example.</li>
 <li><b>Sizes</b> without a unit are read as inches, or as DN when your example size is 50 or more. Insulation or tracing codes after the class are optional.</li>
 <li><b>Sheets</b> are named by the drawing number in the title block, so you can see where each line runs.</li>
 <li><b>Missing numbers</b> are gaps of up to 10 in the numbering. Tick "Numbers run per service" if each service has its own sequence.</li>
 <li>Text drawn as lines (some AutoCAD SHX fonts) and scanned P&amp;IDs can't be read. Export the P&amp;IDs to PDF from SmartPlant, AutoCAD Plant 3D or AVEVA Diagrams with text kept as text.</li>
 <li>Next: count valves per line with <a href="pid-takeoff.html">P&amp;ID take-off</a>, or compare two revisions with <a href="pid-compare.html">P&amp;ID revision compare</a>.</li></ul>`;
const drop = P.querySelector('#llDrop'), inp = drop.querySelector('input');
const bar = PJ.mountBar(P.querySelector('#llProj'), {kind: 'pid', label: 'Load P&IDs from project', onLoad: fl => { S.files = []; paint(); add(fl); }});
const take = fl => { bar.keep(fl); add(fl); };
inp.onchange = () => { take([...inp.files]); inp.value = ''; };
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); take([...e.dataTransfer.files]); });
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pre) { const k = b.dataset.pre;
    if (k === 'auto') setFormat(null, 'auto');
    else if (k === 'custom') { S.preset = 'custom'; paintFormat(); P.querySelector('#llEx').focus(); }
    else setFormat(mkFormat(k), k); }
  else if (b.dataset.rm) { S.files.splice(+b.dataset.rm, 1); paint(); }
  else if (b.id === 'llXlsx') { if (PRO.gate('The Excel line list')) excel(); }
  else if (b.id === 'llClear') { S.files = []; S.perSvc = null; S.q = ''; paint(); }
  else if (b.id === 'llSample') (async () => { S.files = []; paint(); const n = 'sample-pid-line-list.pdf'; const r = await fetch('assets/samples/' + n + '?v=' + V); add([new File([await r.blob()], n)]); })(); });
let exT = null;
P.addEventListener('input', e => { const t = e.target;
  if (t.id === 'llQ') { S.q = t.value; table(); }
  else if (t.id === 'llEx') { clearTimeout(exT); exT = setTimeout(() => { const v = t.value.trim(); if (!v) return; setFormat(mkFormat(v), 'custom'); }, 350); } });
P.addEventListener('change', e => { const t = e.target;
  if (t.id === 'llOnly') { S.onlyFlags = t.checked; table(); }
  else if (t.id === 'llPer') { S.perSvc = t.checked; paint(); }
  else if (t.dataset.pi != null && S.fmt) { const ty = [...S.fmt.types]; ty[+t.dataset.pi] = t.value; setFormat(mkFormat(S.fmt.ex, ty), 'custom'); } });
document.addEventListener('pro-change', () => { paint(); projFormat(); });
document.addEventListener('proj-change', projFormat);
paintFormat(); projFormat();
