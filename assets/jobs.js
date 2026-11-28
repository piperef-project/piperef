/* Pipe Ref job alerts: daily feed from shop.piperef.net/api/jobs, filtered by country, discipline, date and keywords. */
const P = document.getElementById('p-job');
const API = 'https://shop.piperef.net/api/jobs';
if (!document.getElementById('jb-css')) { const st = document.createElement('style'); st.id = 'jb-css'; st.textContent = `
#p-job .jb{display:grid;gap:26px;margin-bottom:30px}
#p-job .jb *{min-width:0}
#p-job .jb-head h1{margin:0 0 6px}#p-job .jb-head p{max-width:70ch;color:var(--ink-2);margin:0}
#p-job .jb-small{font-size:13.5px;color:var(--muted);margin:0}
#p-job .jb-bar{position:sticky;top:0;z-index:5;background:var(--paper);padding:10px 0 12px;border-bottom:1px solid var(--rule);display:grid;gap:10px}
#p-job .jb-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#p-job .jb-lbl{font-size:12.5px;font-weight:600;color:var(--muted);min-width:74px}
#p-job .jb-chips{display:flex;flex-wrap:wrap;gap:6px;overflow-x:auto;scrollbar-width:thin;padding:2px 0;flex:1}
#p-job .jb-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px;border-radius:999px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}
#p-job .jb-chip small{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
#p-job .jb-chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:600}
#p-job .jb-chip[aria-pressed=true] small{color:inherit;opacity:.8}
#p-job .jb-chip:focus-visible,#p-job .jb-apply:focus-visible,#p-job .jb-more:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#p-job .jb-q{flex:1;min-width:200px;height:40px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:var(--sheet);color:var(--ink)}
#p-job .jb-seg{display:inline-flex;border:1px solid var(--rule-strong);border-radius:10px;overflow:hidden}
#p-job .jb-seg button{min-height:40px;padding:0 12px;border:0;background:var(--sheet);color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
#p-job .jb-seg button+button{border-left:1px solid var(--rule-strong)}
#p-job .jb-seg button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);font-weight:700}
#p-job .jb-day{font-size:15px;margin:22px 0 10px;display:flex;align-items:baseline;gap:8px}#p-job .jb-day small{color:var(--muted);font-weight:400;font-size:13px}
#p-job .jb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}
#p-job .jb-card{display:flex;flex-direction:column;gap:8px;background:var(--sheet);border:1px solid var(--rule);border-radius:14px;padding:16px 16px 14px}
#p-job .jb-card h3{margin:0;font-size:16.5px;line-height:1.3}
#p-job .jb-co{font-size:14px;color:var(--ink-2)}#p-job .jb-co b{font-weight:600}
#p-job .jb-tags{display:flex;flex-wrap:wrap;gap:6px}
#p-job .jb-tag{font-size:12px;border-radius:6px;padding:2px 8px;background:var(--paper-2);color:var(--ink-2)}
#p-job .jb-tag.d{background:var(--accent-soft);color:var(--accent);font-weight:600}
#p-job .jb-tag.new{background:#DCF3E6;color:#1F7A45;font-weight:700}
#p-job .jb-tag.own{background:#FEF3C7;color:#8A5A00;font-weight:700}
#p-job .jb-snip{font-size:13.5px;line-height:1.5;color:var(--muted);margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#p-job .jb-foot{margin-top:auto;padding-top:10px;border-top:1px solid var(--rule);display:flex;align-items:center;justify-content:space-between;gap:10px}
#p-job .jb-when{font-size:12.5px;color:var(--muted)}
#p-job .jb-apply{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 16px;border-radius:10px;background:var(--accent);color:var(--on-accent);font-weight:700;font-size:14px;text-decoration:none;white-space:nowrap}
#p-job .jb-apply:hover{background:var(--accent-hover)}
#p-job .jb-apply svg{width:14px;height:14px}
#p-job .jb-more{display:block;margin:18px auto 0;min-height:44px;padding:0 20px;border-radius:10px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
#p-job .jb-empty{background:var(--sheet);border:1px dashed var(--rule-strong);border-radius:14px;padding:28px 18px;text-align:center;color:var(--muted)}
#p-job .jb-warn{font-size:13px;color:var(--ink-2);background:var(--paper-2);border-radius:10px;padding:10px 12px;margin:0}
#p-job .jb-sec h2{font-size:22px;margin:0 0 8px}
@media(max-width:640px){#p-job .jb-list{grid-template-columns:1fr}#p-job .jb-lbl{display:none}#p-job .jb-chips{flex-wrap:nowrap}#p-job .jb-q{min-width:0;width:100%}#p-job .jb-row.s{flex-wrap:wrap}#p-job .jb-seg{width:100%}#p-job .jb-seg button{flex:1}}
`; document.head.appendChild(st); }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
const app = document.getElementById('jbApp');
const qs = new URLSearchParams(location.search);
let saved = {}; try { saved = JSON.parse(localStorage.getItem('piperef_jobs') || '{}'); } catch (e) {}
const S = { c: (qs.get('c') || saved.c || 'all').toLowerCase(), d: qs.get('d') || saved.d || 'all', days: +(qs.get('days') || saved.days || 7), q: '', shown: 40 };
let DATA = null;
const today = new Date().toISOString().slice(0, 10);
const yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);

function ago(t) {
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); return d === 1 ? '1 day ago' : `${d} days ago`;
}
const dayName = d => d === today ? 'New today' : d === yest ? 'Yesterday' : new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
const since = () => new Date(Date.now() - (S.days - 1) * 864e5).toISOString().slice(0, 10);

function save() {
  try { localStorage.setItem('piperef_jobs', JSON.stringify({ c: S.c, d: S.d, days: S.days })); } catch (e) {}
  const u = new URL(location.href);
  S.c === 'all' ? u.searchParams.delete('c') : u.searchParams.set('c', S.c);
  S.d === 'all' ? u.searchParams.delete('d') : u.searchParams.set('d', S.d);
  S.days === 7 ? u.searchParams.delete('days') : u.searchParams.set('days', S.days);
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

async function load() {
  try {
    const r = await fetch(`${API}?c=all&days=7`, { cache: 'no-cache' });
    if (!r.ok) throw new Error();
    DATA = await r.json();
    const hide = new Set(DATA.hide || []), seen = new Set();
    DATA.jobs = DATA.jobs.filter(j => j && j.id && j.u && /^https?:\/\//.test(j.u) && !hide.has(j.id) && !seen.has(j.id) && seen.add(j.id))
      .sort((a, b) => (b.f || '').localeCompare(a.f || '') || (b.src === 'Pipe Ref') - (a.src === 'Pipe Ref') || b.up - a.up);
    if (S.c !== 'all' && !DATA.countries.some(x => x.c === S.c)) S.c = 'all';
    if (S.d !== 'all' && !DATA.disc[S.d]) S.d = 'all';
    if (![1, 3, 7].includes(S.days)) S.days = 7;
    shell(); draw();
  } catch (e) {
    app.innerHTML = '<div class="jb-empty">Jobs could not be loaded right now. Check your connection and refresh the page.</div>';
  }
}

function shell() {
  if (!DATA.countries.length) { app.innerHTML = '<div class="jb-empty"><b>Job alerts start soon.</b><br>New vacancies will appear here every morning.</div>'; return; }
  app.innerHTML = `<div class="jb-bar" role="search">
    <div class="jb-row"><span class="jb-lbl" id="jbCl">Country</span><div class="jb-chips" id="jbC" role="group" aria-labelledby="jbCl"></div></div>
    <div class="jb-row"><span class="jb-lbl" id="jbDl">Discipline</span><div class="jb-chips" id="jbD" role="group" aria-labelledby="jbDl"></div></div>
    <div class="jb-row s"><input class="jb-q" id="jbQ" type="search" placeholder="Search title, company or city, e.g. S3D, stress, Jubail" aria-label="Search jobs">
     <div class="jb-seg" role="group" aria-label="Posted within">${[[1, 'Today'], [3, '3 days'], [7, '7 days']].map(([v, l]) => `<button type="button" data-days="${v}" aria-pressed="${S.days === v}">${l}</button>`).join('')}</div></div>
    <p class="jb-small" id="jbSum" aria-live="polite"></p></div>
  <div id="jbOut"></div>
  <p class="jb-warn">Pipe Ref lists jobs from public job listings and does not recruit. Never pay anyone to apply, for a visa or for an interview. Check the employer before you share documents.</p>`;
  app.querySelector('#jbQ').addEventListener('input', e => { S.q = e.target.value.trim().toLowerCase(); S.shown = 40; draw(); });
  app.addEventListener('click', e => {
    const c = e.target.closest('[data-c]'), d = e.target.closest('[data-d]'), dy = e.target.closest('[data-days]'), mo = e.target.closest('.jb-more');
    if (c) S.c = c.dataset.c; else if (d) S.d = d.dataset.d; else if (dy) S.days = +dy.dataset.days; else if (mo) { S.shown += 40; draw(true); return; } else return;
    S.shown = 40; save(); draw();
  });
}

function draw(keepScroll) {
  if (!DATA || !DATA.countries.length) return;
  const from = since(), q = S.q;
  const base = DATA.jobs.filter(j => (j.f || today) >= from && (!q || `${j.t} ${j.co} ${j.loc} ${j.s}`.toLowerCase().includes(q)));
  const inC = base.filter(j => S.c === 'all' || j.c === S.c);
  const list = inC.filter(j => S.d === 'all' || j.d === S.d);
  const cn = c => base.filter(j => j.c === c).length, dn = d => inC.filter(j => j.d === d).length;
  app.querySelector('#jbC').innerHTML = `<button type="button" class="jb-chip" data-c="all" aria-pressed="${S.c === 'all'}">All countries <small>${base.length}</small></button>` +
    DATA.countries.map(x => `<button type="button" class="jb-chip" data-c="${esc(x.c)}" aria-pressed="${S.c === x.c}">${esc(x.n)} <small>${cn(x.c)}</small></button>`).join('');
  app.querySelector('#jbD').innerHTML = `<button type="button" class="jb-chip" data-d="all" aria-pressed="${S.d === 'all'}">All <small>${inC.length}</small></button>` +
    Object.entries(DATA.disc).filter(([k]) => dn(k) || S.d === k).map(([k, n]) => `<button type="button" class="jb-chip" data-d="${esc(k)}" aria-pressed="${S.d === k}">${esc(n)} <small>${dn(k)}</small></button>`).join('');
  app.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.days === S.days));
  const cname = S.c === 'all' ? 'all countries' : (DATA.countries.find(x => x.c === S.c) || {}).n;
  app.querySelector('#jbSum').textContent = `${list.length} job${list.length === 1 ? '' : 's'} in ${cname}${DATA.updated ? ` · updated ${ago(DATA.updated)}` : ''}`;
  const out = app.querySelector('#jbOut');
  if (!list.length) { out.innerHTML = `<div class="jb-empty">No jobs match these filters${S.days === 1 ? ' today' : ''}. Try another discipline, a longer date range or All countries.</div>`; return; }
  const cnm = Object.fromEntries(DATA.countries.map(x => [x.c, x.n]));
  let html = '', last = '';
  for (const j of list.slice(0, S.shown)) {
    const f = j.f || today;
    if (f !== last) { if (last) html += '</div>'; last = f; html += `<h2 class="jb-day">${esc(dayName(f))} <small>${list.filter(x => (x.f || today) === f).length}</small></h2><div class="jb-list">`; }
    const loc = j.loc && j.loc.toLowerCase().includes((cnm[j.c] || '~').toLowerCase()) ? j.loc : [j.loc, cnm[j.c]].filter(Boolean).join(', ');
    html += `<article class="jb-card"><h3>${esc(j.t)}</h3>
      <div class="jb-co">${j.co ? `<b>${esc(j.co)}</b> · ` : ''}${esc(loc)}</div>
      <div class="jb-tags">${j.src === 'Pipe Ref' ? '<span class="jb-tag own">Posted on Pipe Ref</span>' : f === today ? '<span class="jb-tag new">New</span>' : ''}<span class="jb-tag d">${esc(DATA.disc[j.d] || 'Engineering')}</span>${j.ty ? `<span class="jb-tag">${esc(j.ty)}</span>` : ''}${j.sal ? `<span class="jb-tag">${esc(j.sal)}</span>` : ''}</div>
      ${j.s ? `<p class="jb-snip">${esc(j.s)}</p>` : ''}
      <div class="jb-foot"><span class="jb-when">${j.up ? esc(ago(j.up)) : ''}${j.src && j.src !== 'Pipe Ref' ? ` · via ${esc(j.src)}` : ''}</span><a class="jb-apply" href="${esc(j.u)}" target="_blank" rel="noopener nofollow ugc" aria-label="Apply for ${esc(j.t)} (opens in a new tab)">Apply${ARROW}</a></div></article>`;
  }
  html += '</div>';
  if (list.length > S.shown) html += `<button type="button" class="jb-more">Show more jobs (${list.length - S.shown} left)</button>`;
  out.innerHTML = html;
  if (!keepScroll && document.activeElement?.id !== 'jbQ') { const bar = app.querySelector('.jb-bar'); if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' }); }
}
load();
