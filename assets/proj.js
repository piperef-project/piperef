/* Pipe Ref Pro projects: one place for a job's P&IDs (with revisions), isometrics, piping spec, settings and notes,
   reused by every Smart tool. Stored in this browser only (IndexedDB); files are never uploaded.
   Move a project to another computer with a project file (.piperef). */
import * as PRO from './procore.js?v=20261210c';
import {zip, unzip, save as saveFile} from './xlsxw.js?v=20261210c';

export const KINDS = {pid: {one: 'P&ID', many: 'P&IDs', accept: '.pdf,application/pdf', rev: true},
  iso: {one: 'isometric', many: 'Isometrics', accept: '.pdf,.pcf,.txt,application/pdf', rev: true},
  spec: {one: 'piping spec', many: 'Piping spec', accept: '.pdf,application/pdf', rev: false},
  stress: {one: 'stress isometric', many: 'Stress isometrics', accept: '.pdf,application/pdf', rev: true},
  vendor: {one: 'vendor drawing', many: 'Vendor drawings', accept: '.pdf,application/pdf', rev: true}};
const AKEY = 'piperef-proj-active';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmtB = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const fmtD = t => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ping = () => document.dispatchEvent(new CustomEvent('proj-change'));

/* ------------------------------------------------------------ storage */
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('piperef-projects', 1);
  r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('projects', {keyPath: 'id'}); d.createObjectStore('files', {keyPath: 'id'}).createIndex('pid', 'pid'); };
  r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); }; }));
const run = async (stores, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(stores, mode); let out; Promise.resolve(fn(t)).then(v => out = v);
  t.oncomplete = () => res(out && out.result !== undefined && out instanceof IDBRequest ? out.result : out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('Storage was refused. The browser may be full or in private mode.')); }); };
const all = (store, idx, key) => run([store], 'readonly', t => { const s = t.objectStore(store); return idx ? s.index(idx).getAll(key) : s.getAll(); });

export const list = async () => (await all('projects')).sort((a, b) => b.updated - a.updated);
export const get = async id => id ? run(['projects'], 'readonly', t => t.objectStore('projects').get(id)) : null;
export const activeId = () => { try { return localStorage.getItem(AKEY) || ''; } catch { return ''; } };
export async function active() { if (!PRO.active()) return null; const id = activeId(); if (!id) return null; const p = await get(id).catch(() => null); if (!p) { setActive(''); return null; } return p; }
export function setActive(id) { try { id ? localStorage.setItem(AKEY, id) : localStorage.removeItem(AKEY); } catch {} ping(); }
export async function create(name) { const p = {id: uid(), name: String(name || 'New project').trim().slice(0, 80) || 'New project', created: Date.now(), updated: Date.now(), notes: '', settings: {}};
  await run(['projects'], 'readwrite', t => t.objectStore('projects').put(p)); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {} setActive(p.id); return p; }
export async function update(id, patch) { const p = await get(id); if (!p) return null; Object.assign(p, patch, {updated: Date.now()}); await run(['projects'], 'readwrite', t => t.objectStore('projects').put(p)); ping(); return p; }
export async function remove(id) { const fs = await all('files', 'pid', id);
  await run(['projects', 'files'], 'readwrite', t => { t.objectStore('projects').delete(id); fs.forEach(f => t.objectStore('files').delete(f.id)); });
  if (activeId() === id) setActive(''); else ping(); }
export const files = async (pid, kind) => pid ? (await all('files', 'pid', pid)).filter(f => !kind || f.kind === kind).sort((a, b) => (a.rev || '').localeCompare(b.rev || '', undefined, {numeric: true}) || a.name.localeCompare(b.name, undefined, {numeric: true})) : [];
export const revGuess = n => { const m = /(?:^|[_\-\s.(])(?:REV|R)[_\-\s.]?([A-Z0-9]{1,4})(?=[_\-\s.)]|$)/i.exec(String(n).replace(/\.[a-z0-9]+$/i, '')); return m ? m[1].toUpperCase() : ''; };
/* add File objects; the same name, size and revision is not stored twice */
export async function addFiles(pid, kind, list, meta = {}) { const have = await files(pid, kind); let n = 0;
  for (const f of list) { const rev = meta.rev ?? (KINDS[kind].rev ? (revGuess(f.name) || meta.revDefault || '') : '');
    if (have.some(h => h.name === f.name && h.size === f.size && (h.rev || '') === rev)) continue;
    const rec = {id: uid(), pid, kind, name: f.name, type: f.type || '', size: f.size, rev, added: Date.now(), data: f.slice ? f.slice(0, f.size, f.type) : new Blob([f])};
    await run(['files'], 'readwrite', t => t.objectStore('files').put(rec)); have.push(rec); n++; }
  if (n) await update(pid, {}); return n; }
export async function updateFile(id, patch) { const f = await run(['files'], 'readonly', t => t.objectStore('files').get(id)); if (!f) return; Object.assign(f, patch);
  await run(['files'], 'readwrite', t => t.objectStore('files').put(f)); await update(f.pid, {}); }
export async function removeFile(id) { const f = await run(['files'], 'readonly', t => t.objectStore('files').get(id)); if (!f) return;
  await run(['files'], 'readwrite', t => t.objectStore('files').delete(id)); await update(f.pid, {}); }
export const asFile = r => new File([r.data], r.name, {type: r.type || ''});
export async function setting(key) { const p = await active(); return p && p.settings ? p.settings[key] : undefined; }
export async function setSetting(key, val) { const p = await active(); if (!p) return; const s = {...(p.settings || {})}; if (val === undefined) delete s[key]; else s[key] = val; await update(p.id, {settings: s}); }

/* ------------------------------------------------------------ project file (.piperef) */
async function exportProject(id) { const p = await get(id), fs = await files(id);
  const meta = {app: 'piperef', type: 'project', v: 1, project: {name: p.name, notes: p.notes, settings: p.settings, created: p.created}, files: fs.map((f, i) => ({i, kind: f.kind, name: f.name, type: f.type, rev: f.rev, added: f.added}))};
  const parts = [{name: 'project.json', data: JSON.stringify(meta)}]; for (let i = 0; i < fs.length; i++) parts.push({name: `files/${i}`, data: new Uint8Array(await fs[i].data.arrayBuffer())});
  saveFile(zip(parts), (p.name.replace(/[^\w.-]+/g, '_') || 'project') + '.piperef'); }
async function importProject(file) { const z = await unzip(await file.arrayBuffer()); const m = JSON.parse(new TextDecoder().decode(z['project.json'] || new Uint8Array()));
  if (m.app !== 'piperef' || m.type !== 'project') throw new Error('This is not a Pipe Ref project file.');
  const names = new Set((await list()).map(p => p.name)); let name = m.project.name || file.name.replace(/\.piperef$/i, ''); if (names.has(name)) name += ' (imported)';
  const p = await create(name); await update(p.id, {notes: m.project.notes || '', settings: m.project.settings || {}});
  for (const f of m.files) { const data = z[`files/${f.i}`]; if (!data) continue; await addFiles(p.id, f.kind, [new File([data], f.name, {type: f.type || ''})], {rev: f.rev || ''}); }
  return p; }

/* ------------------------------------------------------------ styles */
export function css() { if (document.getElementById('pj-css')) return; const st = document.createElement('style'); st.id = 'pj-css'; st.textContent = `
.projbtn{height:36px;display:inline-flex;align-items:center;gap:6px;padding:0 11px 0 9px;margin-left:10px;border-radius:var(--r,10px);border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A);font:inherit;font-weight:650;font-size:13.5px;cursor:pointer;white-space:nowrap;flex:none;max-width:230px}
.projbtn svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.projbtn span{overflow:hidden;text-overflow:ellipsis}.projbtn:hover{border-color:var(--accent,#1849A9)}.projbtn:focus-visible{outline:2px solid var(--accent,#1849A9);outline-offset:2px}
.projbtn.on{border-color:var(--accent,#1849A9);color:var(--accent,#1849A9);background:var(--accent-soft,#EEF3FD)}
@media (max-width:640px){.projbtn{padding:0 9px;margin-left:6px}.projbtn span,.projbtn .pro-tag{display:none}}
@media (max-width:480px){.projbtn.free{display:none}}
@media (max-width:420px){.probtn.on span{display:none}.probtn.on{padding:0 9px;margin-left:5px}.projbtn{padding:0 8px;margin-left:4px}}
.pj-dlg{border:0;border-radius:18px;padding:0;width:min(860px,calc(100% - 24px));max-height:calc(100dvh - 32px);background:var(--sheet,#fff);color:var(--ink,#0F172A);box-shadow:0 30px 80px rgba(2,8,23,.35)}
.pj-dlg::backdrop{background:rgba(2,8,23,.5)}
.pj{display:grid;gap:14px;padding:20px 22px 22px;font-size:14px}
.pj h2{margin:0;font-size:20px}.pj h3{margin:0;font-size:15px}.pj p{margin:0;color:var(--ink-2,#334155);line-height:1.5}
.pj-top{display:flex;align-items:center;gap:10px}.pj-top h2{margin-right:auto}
.pj-x{width:36px;height:36px;border-radius:10px;border:1px solid var(--rule,#E2E8F0);background:var(--sheet,#fff);color:var(--ink,#0F172A);font-size:20px;line-height:1;cursor:pointer}
.pj-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pj select,.pj input[type=text],.pj textarea{height:38px;border:1px solid var(--rule-strong,#CBD5E1);border-radius:9px;padding:0 10px;font:inherit;font-size:14px;background:var(--sheet,#fff);color:var(--ink,#0F172A);min-width:0}
.pj textarea{height:auto;min-height:120px;padding:10px;width:100%;resize:vertical;line-height:1.5}
.pj select.pj-sel{font-weight:650;min-width:220px;flex:1 1 220px;max-width:420px}
.pj button{min-height:38px;padding:0 13px;border-radius:9px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap}
.pj button.pri{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}.pj button.del{color:#B42318}
.pj button:focus-visible,.pj input:focus-visible,.pj select:focus-visible,.pj textarea:focus-visible{outline:2px solid var(--accent,#1849A9);outline-offset:2px}
.pj-tabs{display:flex;gap:2px;border-bottom:1px solid var(--rule,#E2E8F0);overflow-x:auto}
.pj-tabs button{border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--muted,#64748B);min-height:40px;padding:0 12px;font-weight:650}
.pj-tabs button.on{color:var(--ink,#0F172A);border-bottom-color:var(--accent,#1849A9)}
.pj-drop{display:grid;place-items:center;gap:4px;padding:16px;border:2px dashed var(--rule-strong,#CBD5E1);border-radius:14px;text-align:center;cursor:pointer;background:var(--paper,#F7F9FC)}
.pj-drop.over,.pj-drop:hover{border-color:var(--accent,#1849A9)}.pj-drop small{color:var(--muted,#64748B)}
.pj-tw{max-height:300px;overflow:auto;border:1px solid var(--rule,#E2E8F0);border-radius:12px}
.pj table{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px}
.pj th,.pj td{padding:7px 10px;border-bottom:1px solid var(--rule,#E2E8F0);text-align:left;vertical-align:middle}
.pj th{position:sticky;top:0;background:var(--paper-2,#F1F4F9);font-size:12.5px;z-index:1}.pj tbody tr:last-child td{border-bottom:0}
.pj td.nm{overflow-wrap:anywhere;min-width:180px}.pj td input{width:74px;height:32px}
.pj .pj-m{font-size:13px;color:var(--muted,#64748B)}.pj .pj-empty{padding:16px;text-align:center;color:var(--muted,#64748B)}
.pj .pj-note{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--ink-2,#334155);background:var(--paper,#F7F9FC);border:1px solid var(--rule,#E2E8F0);border-radius:10px;padding:9px 12px}
.pjbar{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding:9px 12px;border:1px solid var(--rule,#E2E8F0);border-radius:12px;background:var(--sheet,#fff);font-size:13.5px;margin:10px 0}
.pjbar svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--accent,#1849A9);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.pjbar .t{margin-right:auto;min-width:0}.pjbar .t small{color:var(--muted,#64748B)}
.pjbar button{min-height:34px;padding:0 12px;border-radius:9px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A);font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
.pjbar button.pri{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}
.pjbar select{height:34px;border:1px solid var(--rule-strong,#CBD5E1);border-radius:9px;padding:0 8px;font:inherit;font-size:13px;background:var(--sheet,#fff);color:var(--ink,#0F172A)}
.pjbar label{display:inline-flex;gap:6px;align-items:center}
.pjbar .ok{color:#147A4A;font-size:12.5px}
.pj-pick{display:grid;gap:4px;max-height:320px;overflow:auto}.pj-pick label{display:flex;gap:8px;align-items:center;padding:6px 4px;border-bottom:1px solid var(--rule,#E2E8F0);font-size:13.5px}
.pj-pick label span{margin-right:auto;overflow-wrap:anywhere}.pj-pick small{color:var(--muted,#64748B)}`; document.head.appendChild(st); }
const FOLDER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';

/* ------------------------------------------------------------ project manager */
let dlg = null, tab = 'pid';
export async function openManager(opts = {}) {
  if (!PRO.gate('Saved projects')) return; css(); if (opts.tab) tab = opts.tab;
  if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'pj-dlg'; dlg.setAttribute('aria-labelledby', 'pjH'); document.body.appendChild(dlg);
    dlg.addEventListener('click', onClick); dlg.addEventListener('change', onChange); dlg.addEventListener('input', onInput);
    dlg.addEventListener('dragover', e => { const d = e.target.closest('.pj-drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
    dlg.addEventListener('dragleave', e => { const d = e.target.closest('.pj-drop'); if (d) d.classList.remove('over'); });
    dlg.addEventListener('drop', async e => { const d = e.target.closest('.pj-drop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); await addHere([...e.dataTransfer.files]); });
    dlg.addEventListener('close', () => { if (noteT) { clearTimeout(noteT); saveNote(); } }); }
  await paint(); if (!dlg.open) dlg.showModal();
}
let noteT = null, noteVal = null;
async function saveNote() { noteT = null; const p = await active(); if (p && noteVal != null) await update(p.id, {notes: noteVal}); noteVal = null; }
async function addHere(list) { const p = await active(); if (!p) return;
  const ok = list.filter(f => tab === 'iso' ? /\.(pdf|pcf|txt)$/i.test(f.name) : /\.pdf$/i.test(f.name));
  const n = await addFiles(p.id, tab, ok); await paint(); const m = dlg.querySelector('#pjMsg');
  if (m) m.textContent = `${n} file${n === 1 ? '' : 's'} added${ok.length - n ? `, ${ok.length - n} already in the project` : ''}${list.length - ok.length ? `, ${list.length - ok.length} skipped (wrong file type)` : ''}.`; }
async function paint() {
  const ps = await list(), p = await active();
  let body;
  if (!ps.length) body = `<p>A project keeps a job's P&amp;IDs, isometrics and piping spec in this browser, so every Smart tool can reuse them without uploading again.</p>
    <div class="pj-note">${FOLDER}<span><b>Your files stay on this computer.</b> Nothing is uploaded. To move a project to another computer, export a project file and open it there.</span></div>
    <div class="pj-row"><input type="text" id="pjNew" placeholder="Project name, e.g. Unit 100 revamp" aria-label="Project name" style="flex:1 1 240px"><button type="button" class="pri" data-a="create">Create project</button><button type="button" data-a="import">Open a project file</button></div>`;
  else {
    const fs = p ? await files(p.id) : [], cnt = k => fs.filter(f => f.kind === k).length, used = fs.reduce((a, f) => a + (f.size || 0), 0);
    const sel = `<select class="pj-sel" id="pjSel" aria-label="Active project">${p ? '' : '<option value="">Choose a project…</option>'}${ps.map(x => `<option value="${x.id}" ${p && p.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
    let pane = '';
    if (p) { if (tab === 'notes') pane = `<label class="pj-m" for="pjNotes">Notes for this project: line number format, contacts, open points. Saved as you type.</label><textarea id="pjNotes">${esc(p.notes || '')}</textarea>`;
      else { const K = KINDS[tab], rows = fs.filter(f => f.kind === tab);
        pane = `<label class="pj-drop"><b>Add ${K.many === 'Piping spec' ? 'piping spec PDF' : K.many === 'Stress isometrics' ? 'stress isometrics' : K.many === 'Vendor drawings' ? 'vendor drawings' : K.many}</b><small>Drop files here or tap to choose.${K.rev ? ' The revision is read from the file name (REV B, _R2) and can be changed below.' : ''}</small><input type="file" multiple accept="${K.accept}" hidden data-add></label>
         <p class="pj-m" id="pjMsg" role="status"></p>
         ${rows.length ? `<div class="pj-tw"><table><thead><tr><th scope="col">File</th>${K.rev ? '<th scope="col">Revision</th>' : ''}<th scope="col">Size</th><th scope="col">Added</th><th scope="col" aria-label="Remove"></th></tr></thead><tbody>${rows.map(f => `<tr><td class="nm">${esc(f.name)}</td>${K.rev ? `<td><input type="text" value="${esc(f.rev || '')}" data-rev="${f.id}" aria-label="Revision of ${esc(f.name)}" maxlength="8" placeholder="—"></td>` : ''}<td>${fmtB(f.size || 0)}</td><td>${fmtD(f.added)}</td><td><button type="button" class="del" data-rm="${f.id}" aria-label="Remove ${esc(f.name)}">Remove</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="pj-empty">No ${K.many === 'Piping spec' ? 'piping spec' : K.many.toLowerCase().replace('p&ids', 'P&amp;IDs')} in this project yet.</p>`}`; } }
    body = `<div class="pj-row">${sel}<button type="button" data-a="new">New project</button>${p ? '<button type="button" data-a="rename">Rename</button>' : ''}</div>
     ${p ? `<p class="pj-m">${cnt('pid')} P&amp;ID${cnt('pid') === 1 ? '' : 's'} · ${cnt('iso')} isometric${cnt('iso') === 1 ? '' : 's'} · ${cnt('spec')} spec · ${cnt('stress')} stress iso${cnt('stress') === 1 ? '' : 's'} · ${fmtB(used)} in this browser · updated ${fmtD(p.updated)}</p>
     <div class="pj-tabs" role="tablist">${[['pid', 'P&amp;IDs', cnt('pid')], ['iso', 'Isometrics', cnt('iso')], ['spec', 'Piping spec', cnt('spec')], ['stress', 'Stress isos', cnt('stress')], ['vendor', 'Vendor dwgs', cnt('vendor')], ['notes', 'Notes', null]].map(([k, l, n]) => `<button type="button" role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}${n != null ? ` (${n})` : ''}</button>`).join('')}</div>${pane}
     <div class="pj-row" style="border-top:1px solid var(--rule,#E2E8F0);padding-top:12px"><button type="button" data-a="export">Export project file</button><button type="button" data-a="import">Open a project file</button><span style="flex:1"></span><button type="button" class="del" data-a="delete">Delete project</button></div>
     <p class="pj-m">Stored in this browser only. Clearing site data removes it, so export a project file as a backup.</p>` : '<p class="pj-m">Choose a project to see its files.</p>'}`; }
  dlg.innerHTML = `<div class="pj"><div class="pj-top"><h2 id="pjH">Projects${PRO.tag()}</h2><button type="button" class="pj-x" data-a="close" aria-label="Close">×</button></div>${body}<input type="file" accept=".piperef" hidden data-imp></div>`;
}
async function onClick(e) { if (e.target === dlg) { dlg.close(); return; } const b = e.target.closest('button'); if (!b) return;
  try { const a = b.dataset.a, p = await active();
    if (a === 'close') dlg.close();
    else if (a === 'create') { const v = dlg.querySelector('#pjNew').value.trim(); await create(v || 'New project'); tab = 'pid'; await paint(); }
    else if (a === 'new') { const v = prompt('Name the new project', 'New project'); if (v == null) return; await create(v.trim() || 'New project'); tab = 'pid'; await paint(); }
    else if (a === 'rename' && p) { const v = prompt('Rename the project', p.name); if (v == null || !v.trim()) return; await update(p.id, {name: v.trim().slice(0, 80)}); await paint(); }
    else if (a === 'delete' && p) { const fs = await files(p.id); if (!confirm(`Delete the project "${p.name}" and its ${fs.length} file${fs.length === 1 ? '' : 's'} from this browser? This cannot be undone. Export a project file first if you may need it.`)) return; await remove(p.id); await paint(); }
    else if (a === 'export' && p) await exportProject(p.id);
    else if (a === 'import') dlg.querySelector('[data-imp]').click();
    else if (b.dataset.tab) { tab = b.dataset.tab; await paint(); }
    else if (b.dataset.rm) { const f = (await files(p.id)).find(x => x.id === b.dataset.rm); if (!f || !confirm(`Remove ${f.name} from this project?`)) return; await removeFile(f.id); await paint(); }
  } catch (err) { alert(err.message || 'Something went wrong.'); } }
async function onChange(e) { const t = e.target;
  try { if (t.id === 'pjSel') { setActive(t.value); tab = 'pid'; await paint(); }
    else if (t.dataset.add != null) { const fl = [...t.files]; t.value = ''; await addHere(fl); }
    else if (t.dataset.imp != null) { const f = t.files[0]; t.value = ''; if (!f) return; await importProject(f); tab = 'pid'; await paint(); }
    else if (t.dataset.rev) { await updateFile(t.dataset.rev, {rev: t.value.trim().toUpperCase().slice(0, 8)}); }
  } catch (err) { alert(err.message || 'Something went wrong.'); } }
function onInput(e) { if (e.target.id === 'pjNotes') { noteVal = e.target.value; clearTimeout(noteT); noteT = setTimeout(saveNote, 600); } }

/* ------------------------------------------------------------ top bar button */
export async function mountTop() { css(); window.openProjects = openManager; const pro = document.getElementById('proBtn'); if (!pro || document.getElementById('projBtn')) return;
  const b = document.createElement('button'); b.type = 'button'; b.id = 'projBtn'; b.className = 'projbtn'; pro.before(b);
  const paintB = async () => { const p = await active().catch(() => null); b.classList.toggle('on', !!p); b.classList.toggle('free', !PRO.active()); b.innerHTML = FOLDER + `<span>${p ? esc(p.name) : 'Projects'}</span>` + (PRO.active() ? '' : PRO.tag());
    b.title = p ? `Project: ${p.name}. Open to manage its files.` : 'Projects: keep a job\'s P&IDs, isometrics and spec in one place (Pipe Ref Pro)'; b.setAttribute('aria-label', p ? `Project: ${p.name}` : 'Projects'); };
  b.addEventListener('click', () => openManager()); document.addEventListener('proj-change', paintB); document.addEventListener('pro-change', paintB);
  addEventListener('storage', e => { if (e.key === AKEY || e.key === 'piperef-pro') paintB(); }); paintB(); }

/* ------------------------------------------------------------ bar inside a tool
   opts: {kind, onLoad(files: File[], recs), pair: false | true (two revisions: onLoad(filesA, filesB, revA, revB))} */
export function mountBar(el, opts) { css(); el.classList.add('pjbar'); const K = KINDS[opts.kind]; let keep = true, note = '';
  const paintBar = async () => { const pro = PRO.active(), p = pro ? await active().catch(() => null) : null;
    if (!pro) { el.innerHTML = `${FOLDER}<span class="t">Keep this job's ${K.many === 'Piping spec' ? 'piping spec' : K.many.replace('P&IDs', 'P&amp;IDs').toLowerCase().replace('p&amp;ids', 'P&amp;IDs')} in a project and reuse them in every tool.</span><button type="button" data-b="pro">Projects${PRO.tag()}</button>`; return; }
    if (!p) { el.innerHTML = `${FOLDER}<span class="t">Save files to a project once and reload them in every tool.</span><button type="button" data-b="open">Create or choose a project</button>`; return; }
    const fs = await files(p.id, opts.kind), revs = [...new Set(fs.map(f => f.rev || ''))];
    const keepBox = `<label><input type="checkbox" data-b="keep" ${keep ? 'checked' : ''}> Keep files I add here in the project</label>`;
    if (opts.pair) { const o = (sel, def) => revs.map(r => `<option value="${esc(r)}" ${r === def ? 'selected' : ''}>${r ? 'Rev ' + esc(r) : 'No revision'} (${fs.filter(f => (f.rev || '') === r).length})</option>`).join('');
      el.innerHTML = `${FOLDER}<span class="t"><b>${esc(p.name)}</b> <small>· ${fs.length} ${fs.length === 1 ? K.one : K.many.toLowerCase().replace('p&ids', 'P&amp;IDs')}</small></span>${revs.length >= 2 ? `<label>Rev A <select data-b="ra">${o('ra', revs[revs.length - 2])}</select></label><label>Rev B <select data-b="rb">${o('rb', revs[revs.length - 1])}</select></label><button type="button" class="pri" data-b="pair">Compare from project</button>` : `<small class="pj-m">${fs.length ? 'Give the files two revisions in the project to compare them here.' : ''}</small>`}<button type="button" data-b="open">Manage</button>${keepBox}${note ? `<span class="ok" role="status">${note}</span>` : ''}`; }
    else el.innerHTML = `${FOLDER}<span class="t"><b>${esc(p.name)}</b> <small>· ${fs.length} ${fs.length === 1 ? K.one : K.many.toLowerCase().replace('p&ids', 'P&amp;IDs')}${opts.kind === 'spec' ? '' : ' in the project'}</small></span>${fs.length ? (opts.single ? `<button type="button" class="pri" data-b="${fs.length > 1 ? 'pick' : 'all'}">${opts.label || 'Open from project'}</button>` : `<button type="button" class="pri" data-b="all">${opts.label || 'Load from project'}</button>${fs.length > 1 ? '<button type="button" data-b="pick">Choose…</button>' : ''}`) : ''}<button type="button" data-b="open">Manage</button>${keepBox}${note ? `<span class="ok" role="status">${note}</span>` : ''}`; };
  el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.b;
    if (a === 'pro') { PRO.gate('Saved projects'); return; }
    if (a === 'open') { openManager({tab: opts.kind}); return; }
    const p = await active(); if (!p) return; const fs = await files(p.id, opts.kind);
    if (a === 'all') { const use = opts.single ? fs.slice(-1) : fs; opts.onLoad(use.map(asFile), use); }
    else if (a === 'pair') { const ra = el.querySelector('[data-b=ra]').value, rb = el.querySelector('[data-b=rb]').value; if (ra === rb) { alert('Pick two different revisions.'); return; }
      const A = fs.filter(f => (f.rev || '') === ra), B = fs.filter(f => (f.rev || '') === rb); opts.onLoad(A.map(asFile), B.map(asFile), ra, rb); }
    else if (a === 'pick') pick(fs, sel => sel.length && opts.onLoad(sel.map(asFile), sel), opts.single); });
  el.addEventListener('change', e => { if (e.target.dataset.b === 'keep') keep = e.target.checked; });
  document.addEventListener('proj-change', paintBar); document.addEventListener('pro-change', paintBar); paintBar();
  return {
    /* call with the files a user dropped into the tool; stores them in the active project when the box is ticked */
    async keep(list, meta) { if (!keep || !PRO.active()) return 0; const p = await active(); if (!p || !list.length) return 0;
      const n = await addFiles(p.id, opts.kind, list, meta); note = n ? `${n} file${n === 1 ? '' : 's'} saved to ${esc(p.name)}` : ''; await paintBar(); setTimeout(() => { note = ''; paintBar(); }, 5000); return n; },
    paint: paintBar };
}
function pick(fs, done, single) { const d = document.createElement('dialog'); d.className = 'pj-dlg'; d.style.width = 'min(560px,calc(100% - 24px))';
  d.innerHTML = `<form method="dialog" class="pj"><div class="pj-top"><h2>${single ? 'Choose a file' : 'Choose files'}</h2><button type="button" class="pj-x" value="x" aria-label="Close">×</button></div>
   ${single ? '' : '<div class="pj-row"><button type="button" data-all="1">Select all</button><button type="button" data-all="0">Select none</button></div>'}
   <div class="pj-pick">${fs.map((f, i) => `<label><input type="${single ? 'radio' : 'checkbox'}" name="pjp" value="${f.id}" ${single ? (i === fs.length - 1 ? 'checked' : '') : 'checked'}><span>${esc(f.name)}</span><small>${f.rev ? 'Rev ' + esc(f.rev) + ' · ' : ''}${fmtB(f.size || 0)}</small></label>`).join('')}</div>
   <div class="pj-row"><span style="flex:1"></span><button type="button" value="x">Cancel</button><button type="submit" class="pri" value="ok">${single ? 'Open' : 'Load selected'}</button></div></form>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('click', e => { const b = e.target.closest('button'); if (e.target === d || (b && b.value === 'x')) d.close('x'); if (b && b.dataset.all) d.querySelectorAll('.pj-pick input').forEach(i => i.checked = b.dataset.all === '1'); });
  d.addEventListener('close', () => { if (d.returnValue === 'ok') { const ids = new Set([...d.querySelectorAll('.pj-pick input:checked')].map(i => i.value)); done(fs.filter(f => ids.has(f.id))); } d.remove(); }); }
