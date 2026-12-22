/* Pipe Ref Pro on the client: Pro key state, the "Pro feature" prompt, and saved workspaces (IndexedDB, this browser only).
   The key is checked against shop.piperef.net at most every 2 days; files in a workspace never leave the device. */
import { zip, unzip, save } from './xlsxw.js?v=20261222c';
const API = 'https://shop.piperef.net/api/pro', LS = 'piperef-pro';
const read = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch { return null; } };
const write = v => { try { v ? localStorage.setItem(LS, JSON.stringify(v)) : localStorage.removeItem(LS); } catch {} };
export const state = () => read();
export const active = () => { const s = read(); return !!(s && s.key && s.exp > Date.now() && !s.revoked); };
const MOVED = 'piperef-pro-moved';
/* This key is now active in another browser: drop to free here and say so once. */
function moved(out) { write(null); try { localStorage.setItem(MOVED, out ? 'out' : '1'); } catch {} document.dispatchEvent(new Event('pro-change')); notice(); }
function notice() {
  let f = null; try { f = localStorage.getItem(MOVED); } catch {} if (!f || !document.body) return; try { localStorage.removeItem(MOVED); } catch {}
  css(); const n = document.createElement('div'); n.className = 'pro-moved'; n.setAttribute('role', 'status');
  n.innerHTML = `<p><b>Pro is off in this browser.</b> ${f === 'out' ? 'This browser was logged out of Pro from the admin page. Enter the key again to log in.' : 'Your Pro key was used in another browser, and a key works in one browser at a time. Enter the key again to move Pro back here.'}</p><div><a href="${PRO_URL}#key" target="_top">Enter my key</a><button type="button">OK</button></div>`;
  n.addEventListener('click', e => { if (e.target.closest('button')) n.remove(); }); document.body.appendChild(n);
}
/* claim: this browser takes the key (entering it on the Pro page); otherwise just confirm the key is still here. */
export async function check(key, force, claim) {
  const s = read(); key = (key || s?.key || '').trim().toUpperCase(); if (!key) return null;
  if (!force && !claim && s && s.key === key && Date.now() - (s.checked || 0) < 6e5) return s;
  try {
    const r = await fetch(API + '/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, sid: s?.key === key ? s.sid : lastSid(key), claim: !!claim }) }), j = await r.json();
    if (r.status === 409 && j.moved) { if (s?.key === key) moved(j.out); throw new Error(j.message); }
    if (!r.ok) { if (r.status === 404 && !claim) write(null); throw new Error(j.message || 'Could not check the key.'); }
    const v = { key, sid: j.sid, exp: j.exp, plan: j.plan, email: j.email, revoked: !j.active && j.exp > Date.now(), checked: Date.now() }; write(v); return v;
  } catch (e) { if (force || claim) throw e; return read(); }
}
/* a download link or other server call answered 409: same as above */
export function wasMoved(j) { if (j && j.moved) { moved(j.out); return true; } return false; }
export function setKey(v) { write({ ...v, checked: Date.now() }); }
/* Log out: Pro is off in this browser. The session id is kept so logging in again here does not count as moving the key. */
const LAST = 'piperef-pro-last';
function lastSid(key) { try { const l = JSON.parse(localStorage.getItem(LAST) || 'null'); return l && l.key === key ? l.sid : undefined; } catch { return undefined; } }
export function signOut() { const s = read(); try { if (s?.key) localStorage.setItem(LAST, JSON.stringify({ key: s.key, sid: s.sid })); } catch {} write(null); }
if (read()?.key) check().catch(() => {});
addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && read()?.key) check().catch(() => {}); });
setTimeout(() => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice); else notice(); }, 0);

/* ---------- the Pro prompt ---------- */
function css() {
  if (document.getElementById('pro-css')) return; const st = document.createElement('style'); st.id = 'pro-css'; st.textContent = `
.pro-tag{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.02em;line-height:1;padding:3px 6px;border-radius:5px;background:#FACC15;color:#0A1B45;vertical-align:1px;margin-left:6px}
.pro-dlg{border:0;border-radius:16px;padding:0;max-width:440px;width:calc(100% - 32px);background:var(--sheet,#fff);color:var(--ink,#0F172A);box-shadow:0 30px 80px rgba(2,8,23,.35)}
.pro-dlg::backdrop{background:rgba(2,8,23,.5)}
.pro-dlg .pd{padding:22px 22px 18px;display:grid;gap:12px}.pro-dlg h2{margin:0;font-size:19px}.pro-dlg p{margin:0;color:var(--ink-2,#334155);font-size:14.5px;line-height:1.5}
.pro-dlg ul{margin:0;padding-left:18px;color:var(--ink-2,#334155);font-size:14px;line-height:1.6}
.pro-dlg .pr{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
.pro-dlg a.pb,.pro-dlg button{min-height:42px;padding:0 16px;border-radius:10px;font:inherit;font-weight:600;font-size:14.5px;display:inline-flex;align-items:center;cursor:pointer;text-decoration:none}
.pro-dlg a.pb{background:#FACC15;color:#0A1B45;border:0}.pro-dlg button{border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A)}
.ws{border:1px solid var(--rule,#E2E8F0);border-radius:12px;background:var(--sheet,#fff);padding:12px 14px;display:grid;gap:10px;margin:12px 0}
.ws-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ws-h b{font-size:14.5px;margin-right:auto}
.ws button{min-height:36px;padding:0 12px;border-radius:9px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
.ws button:disabled{opacity:.45;cursor:not-allowed}.ws button.pri{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}
.ws ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}.ws li{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13.5px;border-top:1px solid var(--rule,#E2E8F0);padding-top:6px}
.pro-moved{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;width:min(520px,calc(100% - 24px));background:var(--sheet,#fff);color:var(--ink,#0F172A);border:1px solid var(--rule-strong,#CBD5E1);border-left:4px solid #FACC15;border-radius:12px;box-shadow:0 18px 50px rgba(2,8,23,.25);padding:12px 14px;display:grid;gap:8px;font-size:14px;line-height:1.45}
.pro-moved p{margin:0}.pro-moved div{display:flex;gap:8px;justify-content:flex-end}.pro-moved a,.pro-moved button{min-height:36px;padding:0 14px;border-radius:9px;font:inherit;font-weight:600;font-size:13.5px;display:inline-flex;align-items:center;cursor:pointer;text-decoration:none}
.pro-moved a{background:#FACC15;color:#0A1B45}.pro-moved button{border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet,#fff);color:var(--ink,#0F172A)}
.ws li span{margin-right:auto;min-width:0;overflow-wrap:anywhere}.ws li small{color:var(--muted,#64748B)}.ws .ws-m{font-size:13px;color:var(--muted,#64748B);margin:0}`;
  document.head.appendChild(st);
}
export const tag = () => (css(), '<span class="pro-tag">PRO</span>');
const PRO_URL = (location.pathname.includes('/assets/') ? '../' : '') + 'pro.html';
export function gate(what, lead) {
  if (active()) return true; css();
  const d = document.createElement('dialog'); d.className = 'pro-dlg';
  d.innerHTML = `<div class="pd"><h2>${what} is a Pro feature</h2><p>${lead || 'The tool stays free to use on screen. Pipe Ref Pro adds:'}</p>
   <ul><li>Saved projects: a job's P&amp;IDs, isometrics and spec in one place, reused by every Smart tool</li><li>Iso checker: check an iso against its P&amp;ID, spec, stress iso and last revision on one screen</li><li>Excel downloads and change lists from the Smart tools</li><li>Every calculator as an Excel workbook with live formulas</li><li>CAD symbol library for P&amp;IDs and isometrics</li></ul>
   <p><b>${(()=>{try{return !/^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'')&&!(navigator.languages||[]).some(l=>/-IN$/i.test(l))}catch{return false}})() ? '$3 a month or $19 a year (PayPal).' : '₹199 a month or ₹1,499 a year.'}</b> No auto-renewal.</p>
   <div class="pr"><a class="pb" href="${PRO_URL}" target="_top">See what Pro adds</a><button type="button" data-k>I have a Pro key</button><button type="button" data-x>Not now</button></div></div>`;
  document.body.appendChild(d); d.showModal();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close();
    const k = e.target.closest('[data-k]'), see = e.target.closest('a.pb'); if (!k && !see) return;
    let T = null; try { T = (window.top || window).openProSheet; } catch {}
    if (T) { e.preventDefault(); d.close(); T(k ? { key: true } : { title: what }); } else if (k) (window.top || window).location.href = PRO_URL + '#key'; });
  d.addEventListener('close', () => d.remove());
  return false;
}

/* ---------- saved workspaces ---------- */
const DB = () => new Promise((res, rej) => { const r = indexedDB.open('piperef-ws', 1); r.onupgradeneeded = () => r.result.createObjectStore('ws', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, fn) => { const db = await DB(); return new Promise((res, rej) => { const t = db.transaction('ws', mode), s = t.objectStore('ws'), out = fn(s); t.oncomplete = () => res(out.result ?? out); t.onerror = () => rej(t.error); }); };
export const wsList = async tool => (await tx('readonly', s => s.getAll())).filter(w => w.tool === tool).sort((a, b) => b.saved - a.saved);
export const wsPut = w => tx('readwrite', s => s.put(w));
export const wsDel = id => tx('readwrite', s => s.delete(id));
const fmtD = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Mount the workspace bar. opts: {tool, title, get: async () => ({name, files:[{name,type,data:Uint8Array}], state}) | null, set: async ws => void, canSave: () => bool} */
export function mountWS(el, opts) {
  css(); el.classList.add('ws');
  const paint = async () => {
    const list = active() ? await wsList(opts.tool).catch(() => []) : [];
    el.innerHTML = `<div class="ws-h"><b>Saved workspaces${tag()}</b><button type="button" class="pri" data-ws="save">Save this workspace</button><button type="button" data-ws="import">Open a workspace file</button><input type="file" accept=".piperef" hidden></div>
     ${active() ? (list.length ? `<ul>${list.map(w => `<li><span><b>${esc(w.name)}</b> <small>· ${fmtD(w.saved)}</small></span><button type="button" data-open="${w.id}">Open</button><button type="button" data-dl="${w.id}">Download</button><button type="button" data-del="${w.id}">Delete</button></li>`).join('')}</ul>` : '<p class="ws-m">Nothing saved yet. Saved workspaces stay in this browser; download one to move it to another computer.</p>')
      : '<p class="ws-m">Save your drawings and work here and reopen them later, or download them as a file. Part of Pipe Ref Pro.</p>'}`;
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (!gate('Saving workspaces')) return;
    try {
      if (b.dataset.ws === 'save') {
        if (opts.canSave && !opts.canSave()) { alert('Open a file first, then save the workspace.'); return; }
        const w = await opts.get(); if (!w) return;
        const name = prompt('Name this workspace', w.name || opts.title); if (!name) return;
        await wsPut({ id: Date.now().toString(36), tool: opts.tool, name: name.slice(0, 80), saved: Date.now(), files: w.files, state: w.state }); paint();
      } else if (b.dataset.ws === 'import') el.querySelector('input[type=file]').click();
      else if (b.dataset.open) { const w = (await wsList(opts.tool)).find(x => x.id === b.dataset.open); if (w) await opts.set(w); }
      else if (b.dataset.dl) {
        const w = (await wsList(opts.tool)).find(x => x.id === b.dataset.dl); if (!w) return;
        save(zip([{ name: 'workspace.json', data: JSON.stringify({ app: 'piperef', tool: w.tool, name: w.name, saved: w.saved, state: w.state, files: w.files.map(f => ({ name: f.name, type: f.type })) }) }, ...w.files.map((f, i) => ({ name: `files/${i}`, data: f.data }))]), w.name.replace(/[^\w\- ]+/g, '_') + '.piperef');
      } else if (b.dataset.del) { if (confirm('Delete this saved workspace from this browser?')) { await wsDel(b.dataset.del); paint(); } }
    } catch (err) { alert('Something went wrong: ' + (err.message || err)); }
  });
  el.addEventListener('change', async e => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try {
      const z = await unzip(await f.arrayBuffer()), m = JSON.parse(new TextDecoder().decode(z['workspace.json'] || new Uint8Array()));
      if (m.app !== 'piperef' || m.tool !== opts.tool) throw new Error('This file is not a workspace for this tool.');
      const w = { id: Date.now().toString(36), tool: m.tool, name: m.name || f.name, saved: Date.now(), state: m.state, files: m.files.map((x, i) => ({ ...x, data: z[`files/${i}`] })) };
      await wsPut(w); paint(); await opts.set(w);
    } catch (err) { alert(err.message || 'This workspace file could not be opened.'); }
  });
  paint(); return { paint };
}
