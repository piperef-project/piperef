/* Pipe Ref mock interview: 15 questions (12 multiple choice + 3 written) chosen for the candidate's experience level,
   a 20-minute timer, no answers until the end, then a rating with the best answers.
   Questions already seen in this browser are not repeated until the level's set runs out.
   Written answers are rated by Pipe Ref AI; if that is not available the candidate ticks the key points they covered. */
import {LEVELS, MCQ, TYPED} from './mockbank.js?v=20261222c';
import * as PRO from './procore.js?v=20261222c';
const P = document.getElementById('p-mock');
const API = (() => { try { return localStorage.getItem('pr_api') || 'https://shop.piperef.net'; } catch (e) { return 'https://shop.piperef.net'; } })();
const $ = s => P.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const LSG = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, LSS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const N_MCQ = 12, N_TYP = 3, TIME = 20 * 60, PTS_MCQ = 5, PTS_TYP = 40 / 3;
const LINK = {Pipe: ['pipe.html', 'Pipe sizes and schedules'], Fittings: ['butt-weld-fittings.html', 'Butt-weld fittings'], Flanges: ['flanges.html', 'Flanges'], Valves: ['valve-access.html', 'Valves'],
  Materials: ['piping-basics.html', 'Piping basics'], Codes: ['guides.html', 'Guides'], Drawings: ['piping-basics.html', 'Piping basics'], Layout: ['layout-safety-rules.html', 'Layout and safety rules'],
  Supports: ['pipe-supports.html', 'Pipe supports'], Stress: ['expansion-loop.html', 'Expansion loops'], Equipment: ['npsh-calculator.html', 'NPSH and pump piping'], Specs: ['piping-spec-assistant.html', 'Spec assistant'],
  Isometrics: ['iso-checker.html', 'Iso checker'], '3D model': ['lessons-learned.html', 'Lessons learned'], Testing: ['hydrotest-pressure.html', 'Hydrotest pressure'], Site: ['lessons-learned.html', 'Lessons learned'],
  Insulation: ['guides.html', 'Guides'], Relief: ['guides.html', 'Guides'], 'Model reviews': ['lessons-learned.html', 'Lessons learned'], Data: ['knowledge-base.html', 'Knowledge base']};

/* ---------- styles ---------- */
if (!document.getElementById('mk-css')) { const st = document.createElement('style'); st.id = 'mk-css'; st.textContent = `
#p-mock .mk-lv{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin:16px 0}
#p-mock .mk-lv button{text-align:left;font:inherit;border:1px solid var(--rule);background:var(--sheet);border-radius:14px;padding:16px;cursor:pointer;display:grid;gap:6px;color:var(--ink);position:relative}
#p-mock .mk-lv button:hover{border-color:var(--accent);box-shadow:0 4px 14px rgba(15,27,45,.08)}
#p-mock .mk-lv b{font-size:16.5px}#p-mock .mk-lv .y{font-size:13px;color:var(--accent);font-weight:700}#p-mock .mk-lv .d{font-size:13.5px;color:var(--ink-2);line-height:1.45}
#p-mock .mk-lv .tg{position:absolute;top:12px;right:12px;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 9px;background:#DCFCE7;color:#166534}
#p-mock .mk-lv .tg.pro{background:#FEF3C7;color:#92400E}#p-mock .mk-lv .sn{font-size:12.5px;color:var(--muted)}
#p-mock .mk-how{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:8px 0 4px;padding:0;list-style:none}
#p-mock .mk-how li{background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.45;color:var(--ink-2)}#p-mock .mk-how li b{color:var(--ink);display:block;margin-bottom:2px}
#p-mock .mk-card{border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:18px 20px;max-width:860px}
#p-mock .mk-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px;font-size:13.5px;color:var(--muted)}
#p-mock .mk-top .sp{flex:1}#p-mock .mk-time{font-variant-numeric:tabular-nums;font-weight:800;color:var(--ink);font-size:15px;background:var(--paper);border:1px solid var(--rule);border-radius:999px;padding:3px 12px}
#p-mock .mk-time.low{color:#B91C1C;border-color:#FCA5A5;background:#FEF2F2}
#p-mock .mk-bar{height:6px;border-radius:99px;background:var(--paper);overflow:hidden;margin-bottom:16px}#p-mock .mk-bar i{display:block;height:100%;background:var(--accent);border-radius:99px;transition:width .25s}
#p-mock .mk-q{font-size:18px;font-weight:650;line-height:1.45;margin:4px 0 14px}
#p-mock .mk-tp{font-size:12px;font-weight:700;color:var(--accent);text-transform:none}
#p-mock .mk-op{display:grid;gap:8px}
#p-mock .mk-op label{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--rule);border-radius:12px;padding:11px 14px;cursor:pointer;font-size:15px;line-height:1.4;background:var(--sheet)}
#p-mock .mk-op label:hover{border-color:var(--accent)}#p-mock .mk-op input{margin-top:3px;accent-color:var(--accent)}
#p-mock .mk-op label:has(input:checked){border-color:var(--accent);background:var(--accent-soft,#EEF3FD)}
#p-mock textarea{width:100%;box-sizing:border-box;min-height:170px;font:inherit;font-size:15px;line-height:1.5;border:1px solid var(--rule-strong,#CBD5E1);border-radius:12px;padding:12px;background:var(--sheet);color:var(--ink);resize:vertical}
#p-mock .mk-hint{font-size:13px;color:var(--muted);margin:6px 0 0}
#p-mock .mk-nav{display:flex;gap:8px;align-items:center;margin-top:18px;flex-wrap:wrap}#p-mock .mk-nav .sp{flex:1}
#p-mock .mk-btn{font:inherit;font-size:14.5px;font-weight:700;border-radius:999px;padding:9px 18px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer}
#p-mock .mk-btn.ghost{background:var(--sheet);color:var(--accent)}#p-mock .mk-btn:disabled{opacity:.5;cursor:default}
#p-mock .mk-dots{display:flex;gap:5px;flex-wrap:wrap;margin-top:14px}#p-mock .mk-dots button{width:28px;height:28px;border-radius:8px;border:1px solid var(--rule);background:var(--paper);font:inherit;font-size:12px;font-weight:700;color:var(--ink-2);cursor:pointer}
#p-mock .mk-dots button.done{background:var(--accent-soft,#EEF3FD);border-color:var(--accent);color:var(--accent)}#p-mock .mk-dots button.cur{outline:2px solid var(--accent);outline-offset:1px}
#p-mock .mk-res{display:grid;grid-template-columns:auto 1fr;gap:18px 24px;align-items:center}
@media(max-width:640px){#p-mock .mk-res{grid-template-columns:1fr}}
#p-mock .mk-ring{width:132px;height:132px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--paper) 0);position:relative}
#p-mock .mk-ring::before{content:'';position:absolute;inset:12px;border-radius:50%;background:var(--sheet)}#p-mock .mk-ring b{position:relative;font-size:30px}#p-mock .mk-ring small{font-size:14px;color:var(--muted)}
#p-mock .mk-rt{font-size:22px;font-weight:800;margin:0 0 4px}#p-mock .mk-rt+p{margin:0;color:var(--ink-2);line-height:1.5}
#p-mock .mk-tps{display:grid;gap:6px;margin:16px 0 0}#p-mock .mk-tps div{display:grid;grid-template-columns:130px 1fr 52px;gap:10px;align-items:center;font-size:13.5px}
#p-mock .mk-tps i{height:8px;border-radius:99px;background:var(--paper);overflow:hidden;display:block}#p-mock .mk-tps i span{display:block;height:100%;border-radius:99px}
#p-mock .mk-rev{margin-top:20px;display:grid;gap:10px}
#p-mock .mk-it{border:1px solid var(--rule);border-radius:12px;padding:12px 14px;background:var(--sheet)}
#p-mock .mk-it h4{margin:0 0 8px;font-size:15px;line-height:1.45;display:flex;gap:10px}#p-mock .mk-it h4 .ic{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font:800 12px/1 system-ui}
#p-mock .mk-it .ok{background:#16A34A}#p-mock .mk-it .no{background:#DC2626}#p-mock .mk-it .pa{background:#D97706}
#p-mock .mk-it p{margin:4px 0;font-size:14px;line-height:1.5;color:var(--ink-2)}#p-mock .mk-it p b{color:var(--ink)}
#p-mock .mk-it .best{background:#F0FDF4;border:1px solid #BBF7D0;border-radius:10px;padding:8px 12px;margin-top:6px}
:root[data-theme=dark] #p-mock .mk-it .best{background:#12301f;border-color:#166534}
#p-mock .mk-it ul{margin:4px 0 0;padding-left:20px;font-size:14px;line-height:1.5}
#p-mock .mk-kp{display:grid;gap:6px;margin:8px 0}#p-mock .mk-kp label{display:flex;gap:8px;font-size:14px;align-items:flex-start}
#p-mock .mk-note{font-size:13px;color:var(--muted);background:var(--paper);border:1px solid var(--rule);border-radius:10px;padding:8px 12px;margin:10px 0 0;line-height:1.5}
#p-mock .mk-hist{margin:26px 0 8px;border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:16px 18px}
#p-mock .mk-hh{display:flex;align-items:center;gap:10px}#p-mock .mk-hh h2{margin:0;font-size:19px;flex:1}
#p-mock .mk-best{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13.5px;color:var(--ink-2);margin-bottom:6px}#p-mock .mk-best i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
#p-mock .mk-chart{width:100%;max-width:680px;height:auto;display:block;margin:4px 0 10px}
#p-mock .mk-tbl{overflow-x:auto}#p-mock .mk-tbl table{border-collapse:collapse;width:100%;font-size:14px}#p-mock .mk-tbl th{text-align:left!important;font-size:12.5px;color:var(--muted);font-weight:600;padding:6px 10px;border-bottom:1px solid var(--rule)}
#p-mock .mk-tbl td{text-align:left!important;padding:7px 10px;border-bottom:1px solid var(--rule);white-space:nowrap}
#p-mock .mk-mini{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--accent);background:var(--sheet);color:var(--accent);border-radius:999px;padding:2px 10px;cursor:pointer}
#p-mock .mk-cap{margin-top:14px;max-width:760px}#p-mock .mk-cap textarea{min-height:140px;font-size:14.5px;margin-top:6px}
#p-mock .mk-share{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
`; document.head.appendChild(st); }

/* ---------- picking questions without repeats ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function pick(list, n, key) { let seen = LSG(key, []); let fresh = list.filter(q => !seen.includes(q[0]));
  if (fresh.length < n) { const last = new Set(seen.slice(-n)); seen = []; fresh = list.filter(q => !last.has(q[0])); if (fresh.length < n) fresh = list.slice(); }
  /* spread across topics: take one per topic in turn */
  const by = new Map(); for (const q of shuffle(fresh)) (by.get(q[1]) || by.set(q[1], []).get(q[1])).push(q);
  const out = [], groups = shuffle([...by.values()]); while (out.length < n && groups.some(g => g.length)) for (const g of groups) if (g.length && out.length < n) out.push(g.shift());
  LSS(key, [...seen, ...out.map(q => q[0])]); return out; }
const left = (lv) => { const s = new Set(LSG('pr_mock_seen_' + lv, [])), t = new Set(LSG('pr_mock_seent_' + lv, [])); return Math.min(Math.floor(MCQ[lv].filter(q => !s.has(q[0])).length / N_MCQ), Math.floor(TYPED[lv].filter(q => !t.has(q[0])).length / N_TYP)); };

/* ---------- state ---------- */
let S = null, tick = 0;
function start(lv) {
  if (!LEVELS[lv].free && !PRO.active()) { PRO.gate(`The ${LEVELS[lv].name} mock interview`, 'The Fresher interview is free. Pipe Ref Pro adds the Junior, Mid-level and Senior interviews, plus:'); return; }
  const m = pick(MCQ[lv], N_MCQ, 'pr_mock_seen_' + lv).map(q => { const o = shuffle(q[3].map((t, i) => [t, i])); return {k: 'm', id: q[0], tp: q[1], q: q[2], o: o.map(x => x[0]), c: o.findIndex(x => x[1] === q[4]), why: q[5]}; });
  const t = pick(TYPED[lv], N_TYP, 'pr_mock_seent_' + lv).map(q => ({k: 't', id: q[0], tp: q[1], q: q[2], pts: q[3], model: q[4]}));
  /* written questions at positions 5, 10 and 15 */
  const Q = []; let mi = 0, ti = 0; for (let i = 0; i < N_MCQ + N_TYP; i++) Q.push((i + 1) % 5 === 0 && ti < t.length ? t[ti++] : m[mi++]);
  S = {lv, Q, a: Array(Q.length).fill(null), i: 0, t0: Date.now(), end: Date.now() + TIME * 1000, done: false};
  clearInterval(tick); tick = setInterval(clock, 1000); paintQ(); P.scrollIntoView({behavior: 'smooth', block: 'start'});
}
function clock() { if (!S || S.done) return clearInterval(tick); const s = Math.max(0, Math.round((S.end - Date.now()) / 1000)), el = $('#mkTime');
  if (el) { el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.classList.toggle('low', s <= 120); }
  if (s <= 0) { save(); finish(true); } }
function save() { if (!S || S.done) return; const q = S.Q[S.i];
  if (q.k === 'm') { const c = P.querySelector('input[name=mkO]:checked'); S.a[S.i] = c ? +c.value : S.a[S.i]; }
  else { const t = $('#mkT'); if (t) S.a[S.i] = t.value.trim() || null; } }

/* ---------- screens ---------- */
function intro() { clearInterval(tick); S = null;
  P.querySelector('.mk-body').innerHTML = `<ul class="mk-how">
    <li><b>15 questions, 20 minutes</b>12 multiple-choice questions and 3 you answer in your own words, like a real interviewer would ask.</li>
    <li><b>No answers until the end</b>Answer as you would in the interview. You can go back and change answers before you finish.</li>
    <li><b>Rating and best answers</b>At the end you get a score, a rating, your weak topics, and the best answer for every question.</li>
    <li><b>New questions each time</b>Questions you have already seen are not repeated until you have been through the whole set for your level.</li></ul>
  <h2 style="margin:22px 0 4px;font-size:19px">Choose your experience level</h2>
  <div class="mk-lv">${Object.entries(LEVELS).map(([k, L]) => `<button type="button" data-lv="${k}"><span class="tg${L.free ? '' : ' pro'}">${L.free ? 'Free' : 'Pro'}</span><span class="y">${L.yrs}</span><b>${L.name}</b><span class="d">${L.blurb}</span><span class="sn">${left(k) ? `${left(k)} new interview${left(k) > 1 ? 's' : ''} left before questions repeat` : 'You have seen every question: they will now repeat'}</span></button>`).join('')}</div>
  ${histHtml()}
  <p class="mk-note">For practice only. Real interviews differ by company and project, and typical values in the answers vary by client specification. Want to read questions with answers first? See <a href="interview-questions.html">106 piping interview questions and answers</a>.</p>`; }
function paintQ() { const q = S.Q[S.i], n = S.Q.length, ans = S.a[S.i];
  P.querySelector('.mk-body').innerHTML = `<div class="mk-card" role="group" aria-label="Question ${S.i + 1} of ${n}">
    <div class="mk-top"><span><b style="color:var(--ink)">${esc(LEVELS[S.lv].name)}</b> interview · Question ${S.i + 1} of ${n}</span><span class="sp"></span><span class="mk-time" id="mkTime" aria-label="Time left">20:00</span></div>
    <div class="mk-bar"><i style="width:${(S.a.filter(x => x != null).length / n) * 100}%"></i></div>
    <span class="mk-tp">${esc(q.tp)}${q.k === 't' ? ' · answer in your own words' : ''}</span>
    <p class="mk-q">${esc(q.q)}</p>
    ${q.k === 'm' ? `<div class="mk-op" role="radiogroup">${q.o.map((o, i) => `<label><input type="radio" name="mkO" value="${i}" ${ans === i ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`
      : `<textarea id="mkT" maxlength="1500" placeholder="Answer as you would speak in the interview: the main points, a short reason and an example if you can.">${esc(ans || '')}</textarea><p class="mk-hint">About 60–150 words is enough. Points count more than polish.</p>`}
    <div class="mk-nav"><button type="button" class="mk-btn ghost" data-go="-1" ${S.i ? '' : 'disabled'}>Back</button><span class="sp"></span>
      ${S.i < n - 1 ? `<button type="button" class="mk-btn ghost" data-go="1">Skip</button><button type="button" class="mk-btn" data-go="1">Next</button>` : `<button type="button" class="mk-btn" data-a="finish">Finish and see my rating</button>`}</div>
    <div class="mk-dots" aria-label="Jump to question">${S.Q.map((x, i) => `<button type="button" data-to="${i}" class="${S.a[i] != null ? 'done' : ''} ${i === S.i ? 'cur' : ''}" aria-label="Question ${i + 1}${S.a[i] != null ? ', answered' : ''}">${i + 1}</button>`).join('')}</div>
    <div class="mk-nav"><span class="sp"></span><button type="button" class="mk-btn ghost" data-a="quit" style="border-color:var(--rule);color:var(--muted)">Stop interview</button></div></div>`;
  clock(); }

/* ---------- history of attempts (this browser) ---------- */
const BAND = s => s >= 80 ? ['Interview ready', '#16A34A'] : s >= 60 ? ['Good, polish a few areas', '#2563EB'] : s >= 40 ? ['Needs more practice', '#D97706'] : ['Start with the basics', '#DC2626'];
const LVC = {fr: '#16A34A', jr: '#2563EB', md: '#D97706', sr: '#7C3AED'};
function histHtml() { const H = LSG('pr_mock_hist', []).filter(h => h && LEVELS[h.lv] && h.s != null); if (!H.length) return '';
  const fmt = d => new Date(d).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}), lvs = Object.keys(LEVELS).filter(k => H.some(h => h.lv === k));
  /* score trend per level */
  const W = 640, Hh = 170, px = 36, n = H.length, X = i => px + (n > 1 ? i * (W - px - 12) / (n - 1) : (W - px) / 2), Y = v => 14 + (100 - v) * (Hh - 34) / 100;
  const lines = lvs.map(k => { const pts = H.map((h, i) => [i, h]).filter(([, h]) => h.lv === k); return `<polyline fill="none" stroke="${LVC[k]}" stroke-width="2.5" points="${pts.map(([i, h]) => X(i) + ',' + Y(h.s)).join(' ')}"/>` + pts.map(([i, h]) => `<circle cx="${X(i)}" cy="${Y(h.s)}" r="4" fill="${LVC[k]}"><title>${LEVELS[k].name}: ${h.s}/100, ${fmt(h.d)}</title></circle>`).join(''); }).join('');
  const grid = [0, 40, 60, 80, 100].map(v => `<line x1="${px}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)" stroke-dasharray="${v ? '3 4' : ''}"/><text x="${px - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`).join('');
  const best = lvs.map(k => { const a = H.filter(h => h.lv === k); return `<span><i style="background:${LVC[k]}"></i>${LEVELS[k].name}: best <b>${Math.max(...a.map(h => h.s))}</b>, last ${a[a.length - 1].s}, ${a.length} attempt${a.length > 1 ? 's' : ''}</span>`; }).join('');
  return `<section class="mk-hist" aria-label="Your attempts"><div class="mk-hh"><h2>Your attempts</h2><button type="button" class="mk-btn ghost" data-a="clearhist" style="border-color:var(--rule);color:var(--muted);padding:5px 12px;font-size:13px">Clear history</button></div>
    <p class="mk-hint" style="margin:0 0 8px">Saved in this browser only.</p><div class="mk-best">${best}</div>
    ${n > 1 ? `<svg viewBox="0 0 ${W} ${Hh}" class="mk-chart" role="img" aria-label="Scores over time">${grid}${lines}</svg>` : ''}
    <div class="mk-tbl"><table><thead><tr><th>Date</th><th>Level</th><th>Score</th><th>Rating</th><th>Time</th><th></th></tr></thead><tbody>
    ${H.map((h, i) => [h, i]).reverse().map(([h, i]) => { const b = BAND(h.s); return `<tr><td>${fmt(h.d)}</td><td>${esc(LEVELS[h.lv].name)}</td><td><b>${h.s}</b>/100</td><td><span style="color:${b[1]};font-weight:700">${b[0]}</span></td><td>${h.t ? Math.floor(h.t / 60) + ' min' : '–'}</td><td>${h.tp ? `<button type="button" class="mk-mini" data-hc="${i}">Score card</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></section>`; }

/* ---------- rating ---------- */
async function grade(items) {
  const p = (() => { try { return JSON.parse(localStorage.getItem('piperef-pro') || 'null'); } catch (e) { return null; } })();
  try { const r = await fetch(API + '/api/mock/grade', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({lvl: S.lv, items: items.map(q => ({q: q.q, pts: q.pts, model: q.model, a: q.ans || ''})), key: p ? p.key : '', sid: p ? p.sid : ''})});
    const j = await r.json().catch(() => null); if (r.ok && j && Array.isArray(j.scores) && j.scores.length === items.length) return {scores: j.scores}; return {err: (j && j.message) || ''}; } catch (e) { return {err: ''}; } }
async function finish(timeUp) { if (!S || S.done) return; S.done = true; clearInterval(tick); S.used = Math.min(TIME, Math.round((Date.now() - S.t0) / 1000));
  const T = S.Q.map((q, i) => ({...q, ans: S.a[i]})).filter(q => q.k === 't');
  P.querySelector('.mk-body').innerHTML = `<div class="mk-card"><p class="mk-q">${timeUp ? 'Time is up. ' : ''}Rating your answers…</p><p class="mk-hint">Pipe Ref AI is reading your written answers. This takes a few seconds.</p></div>`;
  const answered = T.filter(q => q.ans && q.ans.length >= 15);
  const g = answered.length ? await grade(answered) : {scores: []};
  if (g.scores) answered.forEach((q, i) => { const s = g.scores[i] || {}; q.score = Math.max(0, Math.min(10, +s.s || 0)); q.fb = String(s.fb || ''); q.hit = Array.isArray(s.hit) ? s.hit : null; });
  S.self = !g.scores; S.gErr = g.err || '';
  for (const q of T) if (!q.ans || q.ans.length < 15) { q.score = 0; q.fb = q.ans ? 'Too short to rate.' : 'Not answered.'; }
  S.T = T; result(); }
function result() {
  const M = S.Q.map((q, i) => ({...q, ans: S.a[i]})).filter(q => q.k === 'm'), T = S.T;
  const self = S.self && T.some(q => q.ans && q.ans.length >= 15);
  const tScore = q => q.score != null ? q.score : (q.kp ? Math.round(q.kp.filter(Boolean).length / q.pts.length * 10) : 0);
  const mPts = M.filter(q => q.ans === q.c).length * PTS_MCQ, tPts = T.reduce((a, q) => a + tScore(q) / 10 * PTS_TYP, 0), tot = Math.round(mPts + tPts);
  const band = tot >= 80 ? ['Interview ready', '#16A34A', 'Strong answers across the board. Keep your examples ready and you are in good shape.'] : tot >= 60 ? ['Good, polish a few areas', '#2563EB', 'You know the main points. Work on the topics below and practise saying your written answers out loud.']
    : tot >= 40 ? ['Needs more practice', '#D97706', 'The basics are there but there are gaps. Read the best answers below and take another interview in a few days.'] : ['Start with the basics', '#DC2626', 'Go through the topics below on Pipe Ref, then try again. The questions will be new next time.'];
  const tp = new Map(); for (const q of M) { const t = tp.get(q.tp) || [0, 0]; t[0] += q.ans === q.c ? 1 : 0; t[1]++; tp.set(q.tp, t); }
  for (const q of T) { const t = tp.get(q.tp) || [0, 0]; t[0] += tScore(q) / 10; t[1]++; tp.set(q.tp, t); }
  const tpl = [...tp].map(([k, [a, b]]) => [k, a / b]).sort((a, b) => a[1] - b[1]);
  const weak = tpl.filter(x => x[1] < .6 && LINK[x[0]]).slice(0, 3);
  S.card = {d: S.card ? S.card.d : Date.now(), tot, band, lv: S.lv, mc: M.filter(q => q.ans === q.c).length, mn: M.length, tw: T.map(q => tScore(q)), tp: tpl.slice().sort((a, b) => b[1] - a[1]).slice(0, 5), t: S.used};
  const hist = LSG('pr_mock_hist', []); if (!S.saved) { hist.push({...S.card, s: tot}); S.saved = 1; } else { const h = hist.find(x => x.d === S.card.d); if (h) Object.assign(h, S.card, {s: tot}); } LSS('pr_mock_hist', hist.slice(-50));
  const prev = hist.filter(h => h.lv === S.lv).slice(-2, -1)[0];
  const share = `I scored ${tot}/100 (${band[0]}) in the ${LEVELS[S.lv].name} piping mock interview on Pipe Ref. Try it: https://piperef.net/piping-mock-interview.html`;
  P.querySelector('.mk-body').innerHTML = `<div class="mk-card" style="max-width:none">
    <div class="mk-res"><div class="mk-ring" style="--p:${tot};--c:${band[1]}"><b>${tot}<small>/100</small></b></div>
      <div><p class="mk-rt" style="color:${band[1]}">${band[0]}</p><p>${band[2]}</p>
      <p class="mk-hint">${esc(LEVELS[S.lv].name)} · ${M.filter(q => q.ans === q.c).length}/${M.length} multiple choice correct · written answers ${T.map(q => tScore(q)).join(', ')} out of 10 each · ${Math.floor(S.used / 60)} min ${S.used % 60} s${prev ? ` · last time ${prev.s}/100` : ''}</p></div></div>
    <div class="mk-tps">${tpl.map(([k, v]) => `<div><span>${esc(k)}</span><i><span style="width:${Math.round(v * 100)}%;background:${v >= .8 ? '#16A34A' : v >= .5 ? '#2563EB' : '#D97706'}"></span></i><span>${Math.round(v * 100)}%</span></div>`).join('')}</div>
    ${weak.length ? `<p class="mk-note"><b>Read next:</b> ${weak.map(([k]) => `<a href="${LINK[k][0]}">${esc(LINK[k][1])}</a>`).join(' · ')}</p>` : ''}
    ${self ? `<p class="mk-note"><b>Rate your written answers yourself.</b> ${S.gErr ? esc(S.gErr) + ' ' : 'Pipe Ref AI could not rate them just now. '}Tick the key points your answer covered below and the score updates.</p>` : ''}
    <div class="mk-share"><button type="button" class="mk-btn" data-a="again">Take another interview</button><button type="button" class="mk-btn ghost" data-a="levels">Change level</button>
      <button type="button" class="mk-btn ghost" data-a="li">Share score card on LinkedIn</button><button type="button" class="mk-btn ghost" data-a="card">Download score card</button></div>
    <div class="mk-cap"><label for="mkCap"><b>Your LinkedIn caption</b> <span class="mk-hint" style="display:inline">(written for you, edit it if you like)</span></label><textarea id="mkCap" rows="6">${esc(caption())}</textarea>
      <div class="mk-share" style="margin-top:6px"><button type="button" class="mk-btn ghost" data-a="newcap">Write another caption</button><button type="button" class="mk-btn ghost" data-a="copycap">Copy caption</button></div></div>
    <p class="mk-note" id="mkShareNote" hidden></p>
    <h2 style="margin:24px 0 0;font-size:19px">Your answers and the best answers</h2>
    <div class="mk-rev">${S.Q.map((q0, i) => { const q = q0.k === 'm' ? M.find(x => x.id === q0.id) : T.find(x => x.id === q0.id);
      if (q.k === 'm') { const ok = q.ans === q.c; return `<div class="mk-it"><h4><span class="ic ${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'}</span><span>${i + 1}. ${esc(q.q)}</span></h4>
        <p><b>Your answer:</b> ${q.ans == null ? '<i>Skipped</i>' : esc(q.o[q.ans])}</p>${ok ? '' : `<p><b>Correct answer:</b> ${esc(q.o[q.c])}</p>`}<p>${esc(q.why)}</p></div>`; }
      const sc = tScore(q), cls = sc >= 7 ? 'ok' : sc >= 4 ? 'pa' : 'no';
      return `<div class="mk-it"><h4><span class="ic ${cls}">${sc}</span><span>${i + 1}. ${esc(q.q)} <small style="font-weight:500;color:var(--muted)">(${sc}/10)</small></span></h4>
        <p><b>Your answer:</b> ${q.ans ? esc(q.ans) : '<i>Not answered</i>'}</p>${q.fb ? `<p><b>Feedback:</b> ${esc(q.fb)}</p>` : ''}
        ${self && q.ans && q.ans.length >= 15 ? `<div class="mk-kp">${q.pts.map((p, j) => `<label><input type="checkbox" data-kp="${q.id}:${j}" ${q.kp && q.kp[j] ? 'checked' : ''}> ${esc(p)}</label>`).join('')}</div>` : `<p><b>Key points:</b></p><ul>${q.pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`}
        <div class="best"><b>Best answer:</b> ${esc(q.model)}</div></div>`; }).join('')}</div>
    <p class="mk-note">Ratings are a guide for practice. Typical values vary by project and client specification; always follow the code edition and specs your project uses.</p></div>`; }

/* ---------- LinkedIn caption, written from the result ---------- */
function caption() { const c = S && S.card; if (!c) return ''; const L = LEVELS[c.lv], n = S.capN || 0;
  const best = c.tp.filter(x => x[1] >= .75).slice(0, 2).map(x => x[0]), weak = c.tp.slice().sort((a, b) => a[1] - b[1]).filter(x => x[1] < .6).slice(0, 2).map(x => x[0]);
  const lvl = {fr: 'fresher', jr: 'junior', md: 'mid-level', sr: 'senior'}[c.lv];
  const open = c.tot >= 80 ? [`Scored ${c.tot}/100 in a ${lvl} piping design mock interview today.`, `Interview ready: ${c.tot}/100 in the ${L.name} piping mock interview.`, `${c.tot}/100 on a timed piping design mock interview (${L.name}). Happy with that one.`]
    : c.tot >= 60 ? [`Scored ${c.tot}/100 in a ${lvl} piping design mock interview today. Good, with a few areas to polish.`, `${c.tot}/100 on a timed ${lvl} piping mock interview. Getting there.`, `Practised a ${lvl} piping design interview today: ${c.tot}/100.`]
    : [`Took a timed ${lvl} piping design mock interview today and scored ${c.tot}/100. Clear list of what to work on next.`, `${c.tot}/100 on my first ${lvl} piping mock interview. Every attempt shows me what to study.`, `Practising for piping design interviews: ${c.tot}/100 today, aiming higher next time.`];
  const mid = [best.length ? `Strongest topics: ${best.join(' and ')}.` : '', weak.length ? `Working on: ${weak.join(' and ')}.` : ''].filter(Boolean).join(' ');
  const cta = ['15 questions in 20 minutes, with a rating and the best answers at the end. Free for freshers at piperef.net', 'If you are preparing for a piping design or EPC interview, try it free at piperef.net', 'Good practice before a piping interview: 15 questions, 20 minutes, no answers until the end. piperef.net'];
  const tags = '#piping #pipingdesign #EPC #oilandgas #interviewpreparation' + (c.lv === 'fr' ? ' #freshers #mechanicalengineering' : ' #engineering');
  return `${open[n % open.length]}\n\n${mid ? mid + '\n\n' : ''}${cta[n % cta.length]}\n\n${tags}`; }

/* ---------- score card image (only the score, no questions) ---------- */
function cardBlob(c = S && S.card) { if (!c) return Promise.resolve(null);
  const W = 1200, H = 627, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), F = 'Geist, system-ui, sans-serif';
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B1F4D'); g.addColorStop(1, '#1849A9'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  /* Pipe Ref mark: flange ring with bolt holes and a yellow dot */
  x.save(); x.translate(84, 82); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.stroke();
  x.fillStyle = '#fff'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.beginPath(); x.arc(Math.cos(a) * 26, Math.sin(a) * 26, 3.2, 0, 7); x.fillStyle = '#1849A9'; x.fill(); }
  x.fillStyle = '#FACC15'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore();
  x.fillStyle = '#fff'; x.font = `700 34px ${F}`; x.fillText('Pipe Ref', 126, 94);
  x.fillStyle = '#C7D7FB'; x.font = `500 24px ${F}`; x.textAlign = 'right'; x.fillText(new Date(c.d || Date.now()).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}), W - 60, 92); x.textAlign = 'left';
  x.fillStyle = '#fff'; x.font = `700 52px ${F}`; x.fillText('Piping mock interview', 60, 196);
  x.fillStyle = '#C7D7FB'; x.font = `500 28px ${F}`; x.fillText(`${LEVELS[c.lv].name} · ${LEVELS[c.lv].yrs}`, 60, 240);
  /* score ring */
  const cx = 230, cy = 420, r = 118; x.lineWidth = 26; x.strokeStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
  x.strokeStyle = c.band[1] === '#DC2626' ? '#F87171' : c.band[1] === '#D97706' ? '#FBBF24' : c.band[1] === '#2563EB' ? '#93C5FD' : '#4ADE80'; x.lineCap = 'round';
  x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.01, c.tot / 100)); x.stroke();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 84px ${F}`; x.fillText(String(c.tot), cx, cy + 22); x.font = `500 26px ${F}`; x.fillStyle = '#C7D7FB'; x.fillText('out of 100', cx, cy + 62); x.textAlign = 'left';
  x.fillStyle = x.strokeStyle; x.font = `800 40px ${F}`; x.fillText(c.band[0], 420, 330);
  x.fillStyle = '#E2E8F0'; x.font = `500 24px ${F}`; x.fillText(`Multiple choice ${c.mc}/${c.mn} correct  ·  Written answers ${c.tw.join(', ')} / 10`, 420, 372);
  /* strongest topics */
  c.tp.slice(0, 4).forEach(([k, v], i) => { const y = 418 + i * 42; x.fillStyle = '#E2E8F0'; x.font = `500 22px ${F}`; x.fillText(k, 420, y + 8);
    x.fillStyle = 'rgba(255,255,255,.15)'; x.fillRect(620, y - 6, 420, 14); x.fillStyle = v >= .8 ? '#4ADE80' : v >= .5 ? '#93C5FD' : '#FBBF24'; x.fillRect(620, y - 6, Math.max(6, 420 * v), 14);
    x.fillStyle = '#fff'; x.font = `600 20px ${F}`; x.fillText(Math.round(v * 100) + '%', 1056, y + 7); });
  x.fillStyle = '#FACC15'; x.font = `700 24px ${F}`; x.textAlign = 'right'; x.fillText('Try it free at piperef.net', W - 60, H - 40); x.textAlign = 'left';
  return new Promise(res => cv.toBlob(res, 'image/png')); }
function dl(b, tot = S.card.tot) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = `pipe-ref-mock-interview-${tot}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
async function shareLi(btn) { const c = S.card, b = await cardBlob(); if (!b) return;
  const cap = $('#mkCap'), text = cap && cap.value.trim() ? cap.value.trim() : caption();
  const file = new File([b], `pipe-ref-mock-interview-${c.tot}.png`, {type: 'image/png'}), note = $('#mkShareNote');
  /* phones and some browsers: share the image straight into the LinkedIn app */
  if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], text}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  /* desktop: LinkedIn cannot take an image from a link, so download the card, copy the text and open a new post */
  dl(b); try { await navigator.clipboard.writeText(text); } catch (e) {}
  window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(text), '_blank', 'noopener');
  if (note) { note.hidden = false; note.innerHTML = '<b>Your score card has been downloaded</b> and your caption is in the new LinkedIn post (it is also copied, so you can paste it if LinkedIn leaves the box empty). In LinkedIn, click the <b>image</b> icon and add the downloaded <i>pipe-ref-mock-interview</i> picture, then post.'; } }

/* ---------- events ---------- */
P.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !P.contains(b)) return;
  if (b.dataset.lv) { start(b.dataset.lv); return; }
  if (b.dataset.go) { save(); S.i = Math.max(0, Math.min(S.Q.length - 1, S.i + +b.dataset.go)); paintQ(); return; }
  if (b.dataset.to) { save(); S.i = +b.dataset.to; paintQ(); return; }
  const a = b.dataset.a;
  if (a === 'finish') { save(); const n = S.a.filter(x => x == null).length; if (n && !confirm(`${n} question${n > 1 ? 's are' : ' is'} not answered. Finish anyway?`)) return; finish(false); return; }
  if (a === 'quit') { if (confirm('Stop this interview? Your answers will not be rated.')) intro(); return; }
  if (a === 'again') { start(S.lv); return; }
  if (a === 'levels') { intro(); return; }
  if (a === 'card') { cardBlob().then(b => b && dl(b)); return; }
  if (b.dataset.hc) { const h = LSG('pr_mock_hist', [])[+b.dataset.hc]; if (h && h.tp) { const c = {...h, tot: h.s, band: h.band || BAND(h.s)}; cardBlob(c).then(x => x && dl(x, c.tot)); } return; }
  if (a === 'clearhist') { if (confirm('Delete your mock interview history in this browser? This cannot be undone.')) { try { localStorage.removeItem('pr_mock_hist'); } catch (e) {} intro(); } return; }
  if (a === 'li') { shareLi(b); return; }
  if (a === 'newcap') { S.capN = (S.capN || 0) + 1; $('#mkCap').value = caption(); return; }
  if (a === 'copycap') { navigator.clipboard && navigator.clipboard.writeText($('#mkCap').value).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy caption', 1500); }); return; }
  if (a === 'copy') { navigator.clipboard && navigator.clipboard.writeText(b.dataset.t).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy my result', 1500); }); return; }
});
P.addEventListener('change', e => { const k = e.target.dataset.kp; if (k && S && S.T) { const [id, j] = k.split(':'), q = S.T.find(x => x.id === id); if (!q) return; q.kp = q.kp || q.pts.map(() => false); q.kp[+j] = e.target.checked; q.score = null; const y = scrollY; result(); scrollTo(0, y); }
  if (e.target.name === 'mkO' && S) { save(); const d = P.querySelectorAll('.mk-dots button')[S.i]; if (d) d.classList.add('done'); const bar = $('.mk-bar i'); if (bar) bar.style.width = (S.a.filter(x => x != null).length / S.Q.length * 100) + '%'; } });
P.addEventListener('input', e => { if (e.target.id === 'mkT' && S) { S.a[S.i] = e.target.value.trim() || null; } });
addEventListener('beforeunload', e => { if (S && !S.done && S.a.some(x => x != null)) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('pro-change', () => { if (!S) intro(); });

/* ---------- page ---------- */
P.innerHTML = `<div class="phead"><div><h1>Piping mock interview</h1><p>Practise a piping design interview for your experience level: fresher, junior, mid-level or senior. Answer 15 questions in 20 minutes, then get your rating, your weak topics and the best answer to every question.</p></div></div><div class="mk-body"></div>`;
intro();
