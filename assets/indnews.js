/* Pipe Ref industry news: headlines from publisher feeds via shop.piperef.net/api/news. Headline, source, date and link only. */
const P = document.getElementById('p-nws');
const API = 'https://shop.piperef.net/api/news';
if (!document.getElementById('nw-css')) { const st = document.createElement('style'); st.id = 'nw-css'; st.textContent = `
#p-nws .nw{display:grid;gap:22px;margin-bottom:30px}#p-nws .nw *{min-width:0}
#p-nws .nw-head h1{margin:0 0 6px}#p-nws .nw-head p{max-width:72ch;color:var(--ink-2);margin:0}
#p-nws .nw-small{font-size:13.5px;color:var(--muted);margin:0}
#p-nws .nw-bar{position:sticky;top:0;z-index:5;background:var(--paper);padding:10px 0 12px;border-bottom:1px solid var(--rule);display:grid;gap:10px}
#p-nws .nw-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#p-nws .nw-lbl{font-size:12.5px;font-weight:600;color:var(--muted);min-width:58px}
#p-nws .nw-chips{display:flex;flex-wrap:wrap;gap:6px;flex:1}
#p-nws .nw-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px;border-radius:999px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
#p-nws .nw-chip small{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
#p-nws .nw-chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:600}
#p-nws .nw-chip[aria-pressed=true] small{color:inherit;opacity:.8}
#p-nws .nw-chip:focus-visible,#p-nws .nw-more:focus-visible,#p-nws .nw-it a:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#p-nws .nw-q{flex:1;min-width:200px;height:40px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:var(--sheet);color:var(--ink)}
#p-nws .nw-day{font-size:15px;margin:20px 0 6px;display:flex;align-items:baseline;gap:8px}#p-nws .nw-day small{color:var(--muted);font-weight:400;font-size:13px}
#p-nws .nw-list{list-style:none;margin:0;padding:0;background:var(--sheet);border:1px solid var(--rule);border-radius:14px}
#p-nws .nw-it{display:grid;gap:4px;padding:13px 16px;border-top:1px solid var(--rule)}#p-nws .nw-it:first-child{border-top:0}
#p-nws .nw-it a{color:var(--ink);font-weight:600;font-size:16px;line-height:1.35;text-decoration:none}
#p-nws .nw-it a:hover{color:var(--accent);text-decoration:underline}
#p-nws .nw-meta{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:13px;color:var(--muted)}
#p-nws .nw-tag{font-size:12px;border-radius:6px;padding:1px 8px;background:var(--paper-2);color:var(--ink-2)}
#p-nws .nw-tag.td{background:#FEF3C7;color:#8A5A00;font-weight:600}
#p-nws .nw-tag.pin{background:var(--accent-soft);color:var(--accent);font-weight:700}
:root[data-theme="dark"] #p-nws .nw-tag.td{background:#3A2E0B;color:#FACC15}
#p-nws .nw-more{display:block;margin:18px auto 0;min-height:44px;padding:0 20px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
#p-nws .nw-empty{background:var(--sheet);border:1px dashed var(--rule-strong);border-radius:14px;padding:28px 18px;text-align:center;color:var(--muted)}
#p-nws .nw-fol{background:var(--sheet);border:1px solid var(--rule);border-radius:14px;padding:14px 16px;display:grid;gap:10px}
#p-nws .nw-fol h2{margin:0;font-size:16px}#p-nws .nw-fol p{margin:0;font-size:13.5px;color:var(--muted)}
#p-nws .nw-fadd{display:flex;gap:8px;flex-wrap:wrap}#p-nws .nw-fadd input{flex:1;min-width:180px;height:42px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:var(--paper);color:var(--ink)}
#p-nws .nw-fadd button{min-height:42px;padding:0 16px;border-radius:10px;border:0;background:var(--accent);color:var(--on-accent);font:inherit;font-weight:600;cursor:pointer}
#p-nws .nw-fk{display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:0 4px 0 12px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:14px;font-weight:600}
#p-nws .nw-fk b{font-size:11.5px;background:#FACC15;color:#0A1B45;border-radius:999px;padding:1px 7px}
#p-nws .nw-fk button{width:30px;height:30px;border:0;background:none;color:inherit;font-size:18px;cursor:pointer;border-radius:50%}
#p-nws .nw-fk button:hover{background:rgba(0,0,0,.08)}
#p-nws .nw-sug{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--muted)}
#p-nws .nw-sug button{min-height:30px;padding:0 10px;border-radius:999px;border:1px dashed var(--rule-strong);background:none;color:var(--ink-2);font:inherit;font-size:13px;cursor:pointer}
#p-nws .nw-tag.fw{background:#FACC15;color:#0A1B45;font-weight:700}
#p-nws .nw-it.new a::before{content:'New';font-size:11px;font-weight:700;color:#0A1B45;background:#FACC15;border-radius:5px;padding:1px 6px;margin-right:8px;vertical-align:2px}
@media(max-width:600px){#p-nws .nw-lbl{min-width:100%}#p-nws .nw-bar{position:static}}`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safe = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : '#'; } catch { return '#'; } };
const LS = 'piperef-news-f';
let S = { tp: 'all', r: 'all', q: '' }; try { Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}'), { q: '' }); } catch {}
let D = null, shown = 60;
const LF = 'piperef-news-follow', LV = 'piperef-news-seen-at';
let F = []; try { F = JSON.parse(localStorage.getItem(LF) || '[]').filter(x => typeof x === 'string').slice(0, 30); } catch {}
let lastSeen = 0; try { lastSeen = +localStorage.getItem(LV) || 0; } catch {}
const SUG = ['ADNOC', 'Aramco', 'QatarEnergy', 'ONGC', 'Indian Oil', 'Reliance', 'L&T', 'Petrofac', 'Worley', 'desalination', 'FPSO', 'LNG', 'green hydrogen', 'refinery', 'pipeline'];
const reOf = k => new RegExp('(^|[^\\p{L}\\p{N}])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '(?=$|[^\\p{L}\\p{N}])', 'iu');
let FR = [];
const setF = () => { FR = F.map(k => [k, reOf(k)]); try { localStorage.setItem(LF, JSON.stringify(F)); } catch {} };
setF();
const hits = x => FR.filter(([, re]) => re.test(x.t)).map(([k]) => k);
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const dayKey = t => new Date(t).toDateString();
const dayLbl = t => { const d = new Date(t), td = new Date(); const y = new Date(Date.now() - 864e5); return d.toDateString() === td.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); };

P.innerHTML = `<div class="nw"><div class="nw-head"><h1>Industry news</h1>
<p>Daily headlines from oil and gas, power and renewables and water treatment: new projects, tenders and bids, EPC awards, construction starts and new technology, from India, the Middle East, Europe and worldwide.</p>
<p class="nw-small" id="nwUpd">Loading…</p></div>
<section class="nw-fol" aria-labelledby="nwFolT"><h2 id="nwFolT">Follow companies and keywords</h2>
<p>Matching headlines get a yellow tag and move to the top. Saved in this browser only, no sign-up.</p>
<form class="nw-fadd" id="nwFadd"><input id="nwFin" maxlength="40" placeholder="Company, client or keyword, e.g. ADNOC, FPSO" aria-label="Company or keyword to follow" autocomplete="off"><button type="submit">Follow</button></form>
<div class="nw-chips" id="nwFl"></div><div class="nw-sug" id="nwSug"></div></section>
<div class="nw-bar"><div class="nw-row"><span class="nw-lbl">Topic</span><div class="nw-chips" id="nwTp" role="group" aria-label="Topic"></div></div>
<div class="nw-row"><span class="nw-lbl">Region</span><div class="nw-chips" id="nwR" role="group" aria-label="Region"></div></div>
<div class="nw-row"><input class="nw-q" id="nwQ" type="search" placeholder="Search headlines, e.g. ADNOC, desalination, FPSO, solar" aria-label="Search headlines"></div></div>
<div id="nwOut"></div>
<p class="nw-small">Headlines are collected automatically from publishers' public news feeds and link to the original articles, which belong to their publishers. Pipe Ref does not check every story; confirm details with the source before acting on them.</p></div>`;
const $ = s => P.querySelector(s);

function match(x, tp, r, q) {
  if (tp === 'fw') { if (!hits(x).length) return false; } else if (tp !== 'all' && !(x.tp || []).includes(tp)) return false;
  if (r !== 'all' && x.r !== r) return false;
  if (q) { const s = (x.t + ' ' + x.s).toLowerCase(); if (!q.split(/\s+/).every(w => s.includes(w))) return false; }
  return true;
}
function render() {
  if (!D) return;
  const q = S.q.trim().toLowerCase();
  const cnt = (tp, r) => D.items.filter(x => match(x, tp, r, q)).length;
  const newCnt = k => D.items.filter(x => x.d > lastSeen && lastSeen && FR.find(f => f[0] === k)[1].test(x.t)).length;
  $('#nwFl').innerHTML = F.length ? F.map(k => { const n = newCnt(k); return `<span class="nw-fk">${esc(k)}${n ? ` <b>${n} new</b>` : ''}<button type="button" data-unf="${esc(k)}" aria-label="Stop following ${esc(k)}">×</button></span>`; }).join('') : '';
  const sug = SUG.filter(k => !F.some(f => f.toLowerCase() === k.toLowerCase())).slice(0, 10);
  $('#nwSug').innerHTML = sug.length ? `<span>${F.length ? 'More ideas:' : 'Try:'}</span>` + sug.map(k => `<button type="button" data-fol="${esc(k)}">+ ${esc(k)}</button>`).join('') : '';
  $('#nwTp').innerHTML = [['all', 'All'], ...(F.length ? [['fw', 'Following']] : []), ...Object.entries(D.topics)].map(([k, n]) => `<button type="button" class="nw-chip" data-tp="${k}" aria-pressed="${S.tp === k}">${esc(n)} <small>${cnt(k, S.r)}</small></button>`).join('');
  $('#nwR').innerHTML = [['all', 'All'], ...Object.entries(D.regions)].map(([k, n]) => `<button type="button" class="nw-chip" data-r="${k}" aria-pressed="${S.r === k}">${esc(n)} <small>${cnt(S.tp, k)}</small></button>`).join('');
  const list = D.items.filter(x => match(x, S.tp, S.r, q));
  if (!list.length) { $('#nwOut').innerHTML = `<div class="nw-empty">No headlines match these filters yet. Try another topic or region.</div>`; return; }
  let h = '', cur = '', open = false;
  const item = (x, fw) => `<li class="nw-it${lastSeen && x.d > lastSeen && fw.length ? ' new' : ''}"><a href="${esc(safe(x.u))}" target="_blank" rel="noopener nofollow">${esc(x.t)}</a><div class="nw-meta"><span>${esc(x.s)}</span><span>${ago(x.d)}</span>${fw.map(k => `<span class="nw-tag fw">${esc(k)}</span>`).join('')}${x.pin ? '<span class="nw-tag pin">Pipe Ref pick</span>' : ''}${(x.tp || []).map(t => `<span class="nw-tag${t === 'td' ? ' td' : ''}">${esc(D.topics[t] || t)}</span>`).join('')}<span class="nw-tag">${esc(D.regions[x.r] || '')}</span></div></li>`;
  const top = S.tp === 'fw' || !F.length ? [] : list.filter(x => hits(x).length && Date.now() - x.d < 3 * 864e5).slice(0, 8);
  if (top.length) h += `<h2 class="nw-day">Following <small>last 3 days</small></h2><ol class="nw-list">${top.map(x => item(x, hits(x))).join('')}</ol>`;
  const topIds = new Set(top.map(x => x.id));
  for (const x of list.filter(x => !topIds.has(x.id)).slice(0, shown)) {
    const k = x.pin ? 'pin' : dayKey(x.d);
    if (k !== cur) { if (open) h += '</ol>'; cur = k; open = true; h += `<h2 class="nw-day">${x.pin ? 'Highlighted' : dayLbl(x.d)}</h2><ol class="nw-list">`; }
    h += item(x, hits(x));
  }
  if (open) h += '</ol>';
  if (list.length - top.length > shown) h += `<button type="button" class="nw-more" id="nwMore">Show more (${list.length - top.length - shown} left)</button>`;
  $('#nwOut').innerHTML = h;
}
const follow = k => { k = String(k || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (k.length < 2 || F.some(f => f.toLowerCase() === k.toLowerCase())) return; F.push(k); F = F.slice(-30); setF(); render(); };
$('#nwFadd').addEventListener('submit', e => { e.preventDefault(); const i = $('#nwFin'); follow(i.value); i.value = ''; i.focus(); });
P.addEventListener('click', e => {
  const fo = e.target.closest('[data-fol]'), un = e.target.closest('[data-unf]');
  if (fo) { follow(fo.dataset.fol); return; }
  if (un) { F = F.filter(k => k !== un.dataset.unf); setF(); if (!F.length && S.tp === 'fw') S.tp = 'all'; render(); return; }
  const t = e.target.closest('[data-tp]'), r = e.target.closest('[data-r]');
  if (t) S.tp = t.dataset.tp; else if (r) S.r = r.dataset.r; else if (e.target.closest('#nwMore')) { shown += 60; render(); return; } else return;
  shown = 60; try { localStorage.setItem(LS, JSON.stringify({ tp: S.tp, r: S.r })); } catch {} render();
});
$('#nwQ').addEventListener('input', e => { S.q = e.target.value; shown = 60; render(); });
fetch(API).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  const seen = new Set(); d.items = d.items.filter(x => !seen.has(x.id) && seen.add(x.id)).sort((a, b) => (b.pin || 0) - (a.pin || 0) || b.d - a.d);
  D = d; $('#nwUpd').textContent = `${d.items.length} headlines from the last 14 days${d.updated ? ` · checked ${ago(d.updated)}` : ''}`;
  if (!D.topics[S.tp] && !(S.tp === 'fw' && F.length)) S.tp = 'all'; if (!D.regions[S.r]) S.r = 'all';
  render();
  const mark = () => { try { localStorage.setItem(LV, String(Date.now())); } catch {} };
  addEventListener('pagehide', mark); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mark(); });
}).catch(() => { $('#nwUpd').textContent = ''; $('#nwOut').innerHTML = '<div class="nw-empty">The news feed could not be loaded. Check your connection and refresh.</div>'; });
