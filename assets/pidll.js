/* P&ID line list extractor: read every line number on P&ID PDFs (CAD PDFs with text) and build a line list
   split into size, service, number, piping class and insulation, with the sheets each line appears on.
   Flags conflicting sizes or classes, numbers used twice, gaps in the numbering and lines with no class.
   Everything runs in the browser; files are never uploaded. PDF reading by pdf.js (Apache-2.0). */
import * as PRO from './procore.js?v=20261207i';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261207i';
import {lib, readPage, U, dwgNo} from './pidtext.js?v=20261207i';
const P = document.getElementById('p-pidll');
const V = '20261207i';
if (!document.getElementById('ll-css')) { const st = document.createElement('style'); st.id = 'll-css'; st.textContent = `
#p-pidll [hidden]{display:none!important}
#p-pidll .ll-note{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--paper,#F7F9FC);font-size:13.5px;line-height:1.5;color:var(--ink-2);margin:12px 0}
#p-pidll .ll-note svg{flex:none;width:18px;height:18px;margin-top:1px;stroke:#147A4A;fill:none;stroke-width:2}
#p-pidll .ll-drop{display:grid;place-items:center;gap:6px;text-align:center;padding:26px 18px;border:2px dashed var(--rule-strong);border-radius:16px;background:var(--sheet);cursor:pointer}
#p-pidll .ll-drop:hover,#p-pidll .ll-drop.over{border-color:var(--accent);background:var(--accent-soft,#EEF3FD)}
#p-pidll .ll-drop b{font-size:16px}#p-pidll .ll-drop small{color:var(--muted);font-size:13px}
#p-pidll .ll-drop svg{width:34px;height:34px;stroke:var(--accent);fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#p-pidll .ll-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0 10px}
#p-pidll .ll-b{height:36px;padding:0 13px;border:1px solid var(--rule-strong);border-radius:9px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
#p-pidll .ll-b:hover{border-color:var(--accent)}#p-pidll .ll-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}
#p-pidll .ll-b:focus-visible,#p-pidll button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-pidll .ll-chk{display:inline-flex;gap:6px;align-items:center;font-size:13.5px}
#p-pidll input[type=search]{height:36px;border:1px solid var(--rule-strong);border-radius:9px;padding:0 12px;font:inherit;font-size:13.5px;background:var(--sheet);color:var(--ink);min-width:0;width:220px}
#p-pidll .ll-files{list-style:none;margin:0;padding:0;display:grid;gap:6px}
#p-pidll .ll-files li{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:9px 12px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet);font-size:13.5px}
#p-pidll .ll-files li b{margin-right:auto;overflow-wrap:anywhere}#p-pidll .ok{color:#147A4A}#p-pidll .warn{color:#B42318}
#p-pidll .ll-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:16px 0 0}
#p-pidll .ll-kpi div{border:1px solid var(--rule);border-radius:12px;padding:10px 14px;background:var(--sheet)}#p-pidll .ll-kpi span{display:block;font-size:12.5px;color:var(--muted)}#p-pidll .ll-kpi b{font-size:22px}
#p-pidll .ll-kpi .hot b{color:#B45309}
#p-pidll .ll-flags{border:1px solid #F3D9A8;background:#FFF9EE;border-radius:12px;padding:10px 14px;margin:14px 0 0}
#p-pidll .ll-flags h3{font-size:15px;margin:0 0 6px}#p-pidll .ll-flags ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--ink-2)}
#p-pidll .ll-tw{overflow:auto;max-height:70vh;border:1px solid var(--rule);border-radius:12px;background:var(--sheet);margin-top:10px}
#p-pidll table{width:100%;border-collapse:collapse;font-size:13.5px}
#p-pidll th,#p-pidll td{padding:8px 12px;border-top:1px solid var(--rule);text-align:left;vertical-align:top}
#p-pidll th{background:var(--paper-2,#F1F4F9);font-size:12.5px;white-space:nowrap;position:sticky;top:0;z-index:1;border-top:0}
#p-pidll td.ln{font-weight:650;white-space:nowrap}#p-pidll td.sh{font-size:12.5px;color:var(--ink-2);min-width:140px}
#p-pidll .ll-f{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:6px;margin:1px 4px 1px 0;white-space:nowrap}
#p-pidll .ll-f.e{background:#FDE8E7;color:#B42318}#p-pidll .ll-f.w{background:#FEF3E2;color:#9A5B06}
#p-pidll tr.gap td{color:var(--muted);font-style:italic;background:repeating-linear-gradient(135deg,transparent 0 8px,rgba(180,83,9,.05) 8px 16px)}
#p-pidll .ll-msg{font-size:14px;margin:8px 0;color:var(--ink-2)}#p-pidll .ll-msg.warn{color:#B42318}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const SZ = '(\\d{1,2}(?:[-\\s]\\d\\/\\d)?|\\d\\/\\d|\\d{1,2}\\.\\d|\\d{2,4})\\s*("|\'\'|IN|NB|MM)?';
/* size-service-number-class(-insulation), service-number-size-class(-insulation), size-service-number with no class */
const R1 = new RegExp(`(?:^|[^A-Z0-9/])(${SZ}\\s*[-_ ]\\s*([A-Z]{1,4})\\s*[-_ ]\\s*(\\d{3,6}[A-Z]?)\\s*[-_ ]\\s*([A-Z0-9]{2,8})(?:\\s*[-_ ]\\s*([A-Z]{1,4}))?)(?![A-Z0-9])`, 'g');
const R2 = new RegExp(`(?:^|[^A-Z0-9/])(([A-Z]{1,4})\\s*-\\s*(\\d{3,6}[A-Z]?)\\s*-\\s*${SZ}\\s*-\\s*([A-Z0-9]{2,8})(?:\\s*-\\s*([A-Z]{1,4}))?)(?![A-Z0-9])`, 'g');
const R0 = new RegExp(`(?:^|[^A-Z0-9/])(${SZ}\\s*-\\s*([A-Z]{1,4})\\s*-\\s*(\\d{3,6}[A-Z]?))(?![-A-Z0-9])`, 'g');
const NOTSVC = /^(?:PID|PFD|UFD|DWG|DOC|SHT|SH|REV|NO|DN|NB|NPS|SCH|CL|ISO|PG|TAG)$/;
const okSize = (n, u) => { if (u) return true; const v = parseFloat(n); return /\//.test(n) || (v > 0 && v <= 48 && !/^0/.test(n)) || [50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 750, 800, 900, 1000, 1050, 1200].includes(v); };
const nps = s => { const t = String(s).trim().replace(/\s+/, '-'); let m = /^(\d+)-(\d)\/(\d)$/.exec(t); if (m) return +m[1] + m[2] / m[3]; m = /^(\d)\/(\d)$/.exec(t); if (m) return m[1] / m[2]; return parseFloat(t); };
function parseRun(u, dwg) { const out = [];
  const push = o => { if (NOTSVC.test(o.svc) || !okSize(o.size, o.unit)) return; if (dwg && o.raw.replace(/\s/g, '') === dwg) return; out.push(o); };
  const take = (rx, f) => { rx.lastIndex = 0; let m; while ((m = rx.exec(u))) { const o = f(m); if (o) push(o); } };
  take(R1, m => ({raw: m[1], size: m[2], unit: m[3] || '', svc: m[4], num: m[5], cls: m[6], ins: m[7] || ''}));
  if (!out.length) take(R2, m => ({raw: m[1], svc: m[2], num: m[3], size: m[4], unit: m[5] || '', cls: m[6], ins: m[7] || ''}));
  if (!out.length) take(R0, m => ({raw: m[1], size: m[2], unit: m[3] || '', svc: m[4], num: m[5], cls: '', ins: ''}));
  return out; }

/* ------------------------------------------------------------ state */
const S = {files: [], perSvc: null, q: '', onlyFlags: false};
const sizeTxt = l => { const n = l.size.replace(/\s+/, '-'); return l.unit === 'MM' || l.unit === 'NB' || (!l.unit && nps(n) >= 50 && !/\//.test(n)) ? `DN ${n}` : `${n}"`; };
const fmt = l => [sizeTxt(l), l.svc, l.num, l.cls, l.ins].filter(Boolean).join('-').replace(/^DN (\d+)-/, '$1-');
function build() {
  const all = S.files.flatMap(f => f.hits || []), byFull = new Map();
  for (const h of all) { const k = [h.svc, h.num, nps(h.size.replace(/\s+/, '-')), h.cls, h.ins].join('|'); let e = byFull.get(k);
    if (!e) byFull.set(k, e = {...h, sheets: new Set(), n: 0}); e.sheets.add(h.sheet); e.n++; }
  const rows = [...byFull.values()], byNum = new Map();
  rows.forEach(r => { const k = r.svc + '-' + r.num; (byNum.get(k) || byNum.set(k, []).get(k)).push(r); r.flags = []; });
  for (const [, g] of byNum) { if (g.length < 2) continue;
    const cls = new Set(g.map(r => r.cls).filter(Boolean)), sz = new Set(g.map(r => nps(r.size.replace(/\s+/, '-')))), ins = new Set(g.map(r => r.ins));
    g.forEach(r => { if (cls.size > 1) r.flags.push(['e', 'Class differs on another sheet']); if (sz.size > 1) r.flags.push(['w', 'Two sizes: check for a reducer']); if (ins.size > 1) r.flags.push(['w', 'Insulation differs']); }); }
  rows.forEach(r => { if (!r.cls) r.flags.push(['e', 'No piping class']); });
  /* numbering: one sequence for all services, or one per service */
  const seqNum = r => parseInt(r.num, 10), svcOf = new Map();
  rows.forEach(r => { const n = r.num; (svcOf.get(n) || svcOf.set(n, new Set()).get(n)).add(r.svc); });
  const shared = [...svcOf.values()].some(s => s.size > 1);
  const perSvc = S.perSvc == null ? shared : S.perSvc;
  if (!perSvc) rows.forEach(r => { const s = svcOf.get(r.num); if (s.size > 1) r.flags.push(['e', `Number ${r.num} also used for ${[...s].filter(x => x !== r.svc).join(', ')}`]); });
  const gaps = [], groups = new Map(); rows.forEach(r => { const g = perSvc ? r.svc : '*'; (groups.get(g) || groups.set(g, new Set()).get(g)).add(seqNum(r)); });
  for (const [g, set] of groups) { const v = [...set].sort((a, b) => a - b); for (let i = 1; i < v.length; i++) { const d = v[i] - v[i - 1]; if (d > 1 && d <= 11) for (let n = v[i - 1] + 1; n < v[i]; n++) gaps.push({svc: g === '*' ? '' : g, n}); } }
  rows.sort((a, b) => (perSvc ? a.svc.localeCompare(b.svc) : 0) || seqNum(a) - seqNum(b) || a.svc.localeCompare(b.svc) || nps(b.size) - nps(a.size));
  return {rows, gaps, perSvc};
}
async function add(list) {
  const L = await lib();
  for (const f of list) {
    if (!/\.pdf$/i.test(f.name)) { S.files.push({name: f.name, note: 'Not a PDF, so it was skipped.', hits: []}); render(); continue; }
    const e = {name: f.name, hits: [], sheets: 0, busy: true, note: ''}; S.files.push(e); render();
    try { const doc = await L.getDocument({data: new Uint8Array(await f.arrayBuffer())}).promise; let text = 0;
      for (let n = 1; n <= doc.numPages; n++) { const d = await readPage(await doc.getPage(n)); text += d.runs.length; const dw = dwgNo(d.runs, d.W, d.H), sheet = dw || (doc.numPages > 1 ? `${f.name} p.${n}` : f.name);
        d.runs.forEach(r => parseRun(U(r.s), dw).forEach(h => e.hits.push({...h, sheet}))); e.sheets++; }
      if (!text) e.note = 'No text in this PDF (scanned?). Line numbers can only be read from CAD PDFs.'; else if (!e.hits.length) e.note = 'No line numbers found.';
    } catch (err) { console.error(err); e.note = 'This file could not be read as a PDF.'; }
    e.busy = false; render();
  }
}
function render() {
  const F = P.querySelector('#llFiles'), R = P.querySelector('#llRes');
  F.innerHTML = S.files.length ? `<ul class="ll-files">${S.files.map((f, i) => `<li><b>${esc(f.name)}</b><span>${f.busy ? 'Reading…' : f.note ? `<span class="warn">${esc(f.note)}</span>` : `<span class="ok">${new Set(f.hits.map(h => h.svc + h.num)).size} line numbers</span> · ${f.sheets} sheet${f.sheets > 1 ? 's' : ''}`}</span><button type="button" class="ll-b" data-rm="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join('')}</ul>` : '';
  const {rows, gaps, perSvc} = build();
  if (!rows.length) { R.innerHTML = ''; return; }
  const flagged = rows.filter(r => r.flags.length), nums = new Set(rows.map(r => r.svc + '-' + r.num)), sheets = new Set(rows.flatMap(r => [...r.sheets]));
  const cnt = t => rows.filter(r => r.flags.some(f => f[1].startsWith(t))).length;
  const pl = (n, a, b) => n === 1 ? a : b;
  const fl = [[cnt('No piping class'), pl(cnt('No piping class'), 'line number with no piping class', 'line numbers with no piping class')], [cnt('Class differs'), 'lines whose class differs between sheets'], [cnt('Number '), pl(cnt('Number '), 'number used for two services', 'numbers used for two services')], [cnt('Two sizes'), 'lines shown in two sizes (check for a reducer)'], [gaps.length, `missing number${gaps.length === 1 ? '' : 's'} in the sequence${perSvc ? ' (per service)' : ''}`]].filter(x => x[0]);
  const q = S.q.toUpperCase().trim();
  const vis = rows.filter(r => (!S.onlyFlags || r.flags.length) && (!q || fmt(r).includes(q) || [...r.sheets].some(s => s.toUpperCase().includes(q))));
  const gapRows = S.onlyFlags || !q ? gaps : [];
  /* put the gap rows where they belong in the sorted list */
  const body = []; const key = r => (perSvc ? r.svc : '') + '|' + String(parseInt(r.num, 10)).padStart(8, '0');
  const list = [...vis.map(r => ({k: key(r), r})), ...gapRows.map(g => ({k: (perSvc ? g.svc : '') + '|' + String(g.n).padStart(8, '0') + '~', g}))].sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
  for (const it of list) { if (it.g) { body.push(`<tr class="gap"><td class="ln">${it.g.svc ? esc(it.g.svc) + '-' : ''}${it.g.n}</td><td colspan="6">Not found on these P&amp;IDs</td><td><span class="ll-f w">Missing number</span></td></tr>`); continue; }
    const r = it.r; body.push(`<tr><td class="ln">${esc(fmt(r))}</td><td>${esc(sizeTxt(r))}</td><td>${esc(r.svc)}</td><td>${esc(r.num)}</td><td>${esc(r.cls) || '—'}</td><td>${esc(r.ins) || '—'}</td><td class="sh">${[...r.sheets].map(esc).join('<br>')}</td><td>${r.flags.map(f => `<span class="ll-f ${f[0]}">${esc(f[1])}</span>`).join('')}</td></tr>`); }
  R.innerHTML = `<div class="ll-kpi"><div><span>P&amp;ID sheets</span><b>${sheets.size}</b></div><div><span>Line numbers</span><b>${nums.size}</b></div><div><span>Services</span><b>${new Set(rows.map(r => r.svc)).size}</b></div><div class="${flagged.length + gaps.length ? 'hot' : ''}"><span>To check</span><b>${flagged.length + gaps.length}</b></div></div>
   ${fl.length ? `<div class="ll-flags"><h3>To check before issuing the line list</h3><ul>${fl.map(x => `<li><b>${x[0]}</b> ${x[1]}</li>`).join('')}</ul></div>` : ''}
   <div class="ll-bar" style="margin-top:16px"><input type="search" id="llQ" placeholder="Filter: P-1001, CW, A1A…" value="${esc(S.q)}" aria-label="Filter the line list">
    <label class="ll-chk"><input type="checkbox" id="llOnly" ${S.onlyFlags ? 'checked' : ''}> Only lines to check</label>
    <label class="ll-chk"><input type="checkbox" id="llPer" ${perSvc ? 'checked' : ''}> Numbers run per service</label>
    <span style="flex:1"></span><button type="button" class="ll-b pri" id="llXlsx">Download Excel${PRO.tag()}</button></div>
   <div class="ll-tw" id="llList"><table><thead><tr><th>Line number</th><th>Size</th><th>Service</th><th>Number</th><th>Class</th><th>Insulation</th><th>P&amp;ID sheets</th><th>Check</th></tr></thead><tbody>${body.join('') || '<tr><td colspan="8">No lines match the filter.</td></tr>'}</tbody></table></div>`;
  const qi = R.querySelector('#llQ'); if (document.activeElement && document.activeElement.id === 'llQ') {} if (S.focusQ) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); S.focusQ = false; }
}
function excel() { const {rows, gaps, perSvc} = build();
  const H = ['Line number', 'Size', 'Service', 'Number', 'Piping class', 'Insulation', 'P&ID sheets', 'Times shown', 'Check'];
  saveFile(xlsx([
    {name: 'Line list', title: 'Line list from P&IDs', rows: [H, ...rows.map(r => [fmt(r), sizeTxt(r), r.svc, r.num, r.cls, r.ins, [...r.sheets].join(', '), r.n, r.flags.map(f => f[1]).join('; ')])]},
    {name: 'To check', title: 'Lines to check', rows: [['Line number', 'Check', 'P&ID sheets'], ...rows.filter(r => r.flags.length).flatMap(r => r.flags.map(f => [fmt(r), f[1], [...r.sheets].join(', ')])), ...gaps.map(g => [(g.svc ? g.svc + '-' : '') + g.n, 'Missing number in the sequence' + (perSvc ? ' (per service)' : ''), ''])]},
    {name: 'Files', title: 'Files read', rows: [['File', 'Sheets', 'Line numbers', 'Note'], ...S.files.map(f => [f.name, f.sheets || 0, new Set((f.hits || []).map(h => h.svc + h.num)).size, f.note || ''])]},
    {name: 'Notes', head: 0, rows: [['Made with Pipe Ref P&ID line list extractor (piperef.net), ' + new Date().toLocaleDateString('en-GB')], ['Line numbers are read from the text on the P&ID sheets: size-service-number-class-insulation, or service-number-size-class.'], ['Add design pressure and temperature, test pressure, from/to and P&ID references from your process data before issue.'], ['Missing numbers are gaps of up to 10 in the sequence; check whether they were deleted on purpose.']]}
  ], {title: 'Line list'}), 'pid-line-list.xlsx'); }

P.innerHTML = `<div class="phead"><div><h1>P&amp;ID line list extractor</h1><p>Drop your P&amp;ID PDFs and get every line number as a line list: size, service, number, piping class and insulation, with the sheets each line is on. Conflicting classes, numbers used twice, gaps in the numbering and lines with no class are flagged.</p></div></div>
 <div class="ll-note"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span><b>Your P&amp;IDs are never uploaded.</b> Files are read in this browser tab only.</span></div>
 <label class="ll-drop" id="llDrop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><b>Drop P&amp;ID PDFs here</b><small>Or tap to choose. Multi-sheet PDFs and many files at once are fine.</small><input type="file" multiple accept=".pdf,application/pdf" hidden></label>
 <div class="ll-bar"><button type="button" class="ll-b" id="llSample">Try the sample P&amp;IDs</button><button type="button" class="ll-b" id="llClear">Clear all</button></div>
 <div id="llFiles"></div><div id="llRes"></div>
 <h2 style="margin-top:28px;font-size:18px">How it reads your P&amp;IDs</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>Line numbers</b> like 6"-P-1001-A1A1-H, 150-HC-10023-B1A or P-1001-6"-A1A1 are read from the text on the sheet. Size in inches or DN, service code, number, piping class and insulation or tracing code.</li>
 <li><b>Sheets</b> are named by the drawing number in the title block, so you can see where each line runs.</li>
 <li><b>Missing numbers</b> are gaps of up to 10 in the numbering. Tick "Numbers run per service" if each service has its own sequence.</li>
 <li>Scanned P&amp;IDs have no text, so nothing can be read from them. Export the P&amp;IDs to PDF from SmartPlant, AutoCAD Plant 3D or AVEVA Diagrams.</li>
 <li>Next: count valves per line with <a href="pid-takeoff.html">P&amp;ID take-off</a>, or compare two revisions with <a href="pid-compare.html">P&amp;ID revision compare</a>.</li></ul>`;
const drop = P.querySelector('#llDrop'), inp = drop.querySelector('input');
inp.onchange = () => { add([...inp.files]); inp.value = ''; };
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); });
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rm) { S.files.splice(+b.dataset.rm, 1); render(); }
  else if (b.id === 'llXlsx') { if (PRO.gate('The Excel line list')) excel(); }
  else if (b.id === 'llClear') { S.files = []; S.perSvc = null; render(); }
  else if (b.id === 'llSample') (async () => { S.files = []; render(); const n = 'sample-pid-line-list.pdf'; const r = await fetch('assets/samples/' + n + '?v=' + V); add([new File([await r.blob()], n)]); })(); });
P.addEventListener('input', e => { if (e.target.id === 'llQ') { S.q = e.target.value; S.focusQ = true; render(); } });
P.addEventListener('change', e => { if (e.target.id === 'llOnly') { S.onlyFlags = e.target.checked; render(); } else if (e.target.id === 'llPer') { S.perSvc = e.target.checked; render(); } });
document.addEventListener('pro-change', render);
