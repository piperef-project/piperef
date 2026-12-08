/* Iso MTO extractor: read the material list (BOM) printed on isometric PDFs, or the components in PCF files,
   and build one combined MTO. Everything runs in the browser; files are never uploaded. PDF text by pdf.js (Apache-2.0). */
import * as PRO from './procore.js?v=20261208d';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261208d';
import {parsePDF, parsePCF, combine, ORDER} from './imcore.js?v=20261208d';
import * as PJ from './proj.js?v=20261208d';
const P = document.getElementById('p-imto');
const V = '20261208d';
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
/* ------------------------------------------------------------ state, combine, render */
const S = {files: [], split: true, tab: 'all'};
const fmtQ = (q, u) => u === 'm' ? (Math.round(q * 100) / 100).toFixed(2) : String(Math.round(q * 100) / 100);
const allRows = () => S.files.flatMap(f => f.rows || []);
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
    <button type="button" class="im-b pri" id="imXlsx">Download Excel${PRO.tag()}</button></div>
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
 <div id="imProj"></div>
 <label class="im-drop" id="imDrop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg><b>Drop isometric PDFs or PCF files here</b><small>Or tap to choose. You can add many files at once: a whole line or a whole area.</small><input type="file" multiple accept=".pdf,.pcf,.txt,application/pdf" hidden></label>
 <div class="im-bar"><button type="button" class="im-b" id="imSample">Try the sample isometrics</button><button type="button" class="im-b" id="imClear">Clear all</button></div>
 <div id="imFiles"></div><div id="imRes"></div>
 <h2 style="margin-top:28px;font-size:18px">How it reads your files</h2>
 <ul class="note" style="padding-left:20px;line-height:1.6"><li><b>PDF isometrics</b> are read from the material list printed on the sheet (Isogen from SP3D, E3D and PDMS, AutoCAD Plant 3D, CADWorx and most others): the table with DESCRIPTION and QTY columns. FABRICATION / ERECTION headings set shop or field.</li>
 <li><b>PCF files</b> are read component by component. Pipe length comes from the end points; descriptions come from the MATERIALS section.</li>
 <li>Scanned isometrics have no text, so their material list cannot be read.</li>
 <li>Quantities are what the isometrics say. Add your project allowances for pipe, gaskets and bolting before ordering.</li></ul>`;
const drop = P.querySelector('#imDrop'), inp = drop.querySelector('input');
const bar = PJ.mountBar(P.querySelector('#imProj'), {kind: 'iso', label: 'Load isometrics from project', onLoad: fl => { S.files = []; render(); add(fl); }});
const take = fl => { bar.keep(fl); add(fl); };
inp.onchange = () => { take([...inp.files]); inp.value = ''; };
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); take([...e.dataTransfer.files]); });
P.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rm) { S.files.splice(+b.dataset.rm, 1); render(); }
  else if (b.dataset.tab) { S.tab = b.dataset.tab; render(); }
  else if (b.id === 'imXlsx') { if (PRO.gate('The Excel MTO download')) excel(); }
  else if (b.id === 'imClear') { S.files = []; render(); }
  else if (b.id === 'imSample') (async () => { const names = ['sample-iso-100-P-1001.pdf', 'sample-iso-100-P-1002.pcf'];
    const fs = await Promise.all(names.map(async n => { const r = await fetch('assets/samples/' + n + '?v=' + V); return new File([await r.blob()], n); })); add(fs); })();
});
P.addEventListener('change', e => { if (e.target.id === 'imSplit') { S.split = e.target.checked; render(); } });
