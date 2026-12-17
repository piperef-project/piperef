/* Pipe Ref Pro page: plans, Razorpay checkout, Pro key entry, member downloads. */
import * as PRO from './procore.js?v=20261217b';
const P = document.getElementById('p-pro');
const API = 'https://shop.piperef.net/api/pro';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
if (!document.getElementById('pp-css')) { const st = document.createElement('style'); st.id = 'pp-css'; st.textContent = `
#p-pro .pp{display:grid;gap:26px;margin-bottom:34px}#p-pro .pp *{min-width:0}
#p-pro .pp-hero{background:#0A1B45;color:#fff;border-radius:18px;padding:clamp(22px,4vw,40px);display:grid;gap:12px;position:relative;overflow:hidden}
#p-pro .pp-hero h1{margin:0;font-size:clamp(28px,4vw,40px);line-height:1.1;color:#fff}#p-pro .pp-hero p{margin:0;max-width:62ch;color:#C9D7F2;font-size:16.5px;line-height:1.55}
#p-pro .pp-hero .pp-star{position:absolute;right:-30px;top:-30px;width:220px;height:220px;opacity:.12;fill:#FACC15}
#p-pro .pp-plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px}
#p-pro .pp-plan{background:var(--sheet);border:1px solid var(--rule);border-radius:16px;padding:20px;display:grid;gap:10px;align-content:start}
#p-pro .pp-plan.best{border:2px solid #FACC15;box-shadow:0 10px 30px rgba(10,27,69,.08)}
#p-pro .pp-plan h2{margin:0;font-size:17px}#p-pro .pp-price{font-size:34px;font-weight:800;line-height:1}#p-pro .pp-price small{font-size:15px;font-weight:500;color:var(--muted)}
#p-pro .pp-save{justify-self:start;font-size:12px;font-weight:800;background:#FACC15;color:#0A1B45;border-radius:6px;padding:3px 8px}
#p-pro .pp-plan p{margin:0;color:var(--ink-2);font-size:14px}
#p-pro .pp-btn{min-height:46px;padding:0 18px;border-radius:11px;border:0;background:#FACC15;color:#0A1B45;font:inherit;font-weight:800;font-size:15.5px;cursor:pointer}
#p-pro .pp-btn.alt{background:var(--sheet);border:1px solid var(--rule-strong);color:var(--ink);font-weight:650}
#p-pro .pp-btn:disabled{opacity:.55;cursor:wait}
#p-pro .pp-btn:focus-visible,#p-pro input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#p-pro .pp-sec h2{margin:0 0 12px;font-size:20px}
#p-pro .pp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
#p-pro .pp-card{background:var(--sheet);border:1px solid var(--rule);border-radius:14px;padding:16px;display:grid;gap:6px;align-content:start}
#p-pro .pp-card b{font-size:15.5px}#p-pro .pp-card span{font-size:14px;color:var(--ink-2);line-height:1.5}
#p-pro .pp-card img{width:100%;border-radius:10px;border:1px solid var(--rule);background:#fff}
#p-pro .pp-free{background:var(--paper-2);border-radius:14px;padding:16px 18px;font-size:14.5px;line-height:1.55;color:var(--ink-2)}
#p-pro form.pp-f{display:grid;gap:10px;max-width:520px}#p-pro .pp-f label{display:grid;gap:4px;font-size:13.5px;font-weight:600}
#p-pro .pp-f input{height:46px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:16px;background:var(--sheet);color:var(--ink)}
#p-pro .pp-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#p-pro .pp-msg{font-size:14px;margin:0}#p-pro .pp-msg.err{color:#B42318}#p-pro .pp-msg.ok{color:#147A4A}
#p-pro .pp-me{background:var(--sheet);border:2px solid #147A4A;border-radius:16px;padding:18px 20px;display:grid;gap:12px}
#p-pro .pp-key{font:700 18px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.5px;background:var(--paper-2);border-radius:10px;padding:10px 12px;word-break:break-all}
#p-pro .pp-dl{list-style:none;margin:0;padding:0;display:grid;gap:8px}
#p-pro .pp-dl li{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:var(--paper-2);border-radius:12px;padding:12px 14px}
#p-pro .pp-dl li div{display:grid;gap:2px}#p-pro .pp-dl small{color:var(--muted)}
#p-pro details{border-top:1px solid var(--rule);padding:12px 0}#p-pro details summary{cursor:pointer;font-weight:650}#p-pro details p{margin:8px 0 0;color:var(--ink-2);font-size:14.5px;line-height:1.55}
#p-pro .pp-dlg{border:0;border-radius:16px;padding:0;max-width:460px;width:calc(100% - 32px);background:var(--sheet);color:var(--ink)}#p-pro .pp-dlg::backdrop{background:rgba(2,8,23,.5)}
.pp-dlg .pd{padding:22px;display:grid;gap:12px}
#p-pro .pp-ctx{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:12px 16px;font-size:14.5px;line-height:1.5}
#p-pro .pp-tw{overflow-x:auto;border:1px solid var(--rule);border-radius:14px;background:var(--sheet)}
#p-pro .pp-cmp{width:100%;border-collapse:collapse;font-size:14.5px}#p-pro .pp-cmp th,#p-pro .pp-cmp td{white-space:normal;padding:11px 14px;text-align:left;border-top:1px solid var(--rule);vertical-align:top}
#p-pro .pp-cmp thead th{border-top:0;font-size:15px}#p-pro .pp-cmp td:first-child{color:var(--ink);min-width:170px}#p-pro .pp-cmp td:nth-child(2){color:var(--muted);white-space:nowrap}
#p-pro .pp-cmp .pro{background:rgba(250,204,21,.12)}#p-pro .pp-cmp thead .pro{background:#FACC15;color:#0A1B45}
#p-pro .pp-cmp small{display:block;color:var(--muted);font-size:12.5px}#p-pro .pp-y{color:#147A4A;font-weight:800;font-size:17px}#p-pro .pp-n{color:var(--muted)}
.pro-sheet{border:0;border-radius:18px;padding:0;width:min(980px,calc(100% - 24px));max-height:calc(100dvh - 24px);background:var(--paper,#F8FAFC);color:var(--ink);box-shadow:0 30px 90px rgba(2,8,23,.4)}
.pro-sheet::backdrop{background:rgba(2,8,23,.55)}.pro-sheet #p-pro{padding:18px clamp(14px,3vw,28px) 4px}
.pro-sheet .ps-bar{position:sticky;top:0;height:0;z-index:3;display:flex;justify-content:flex-end}.pro-sheet .ps-x{margin:10px 10px 0 0;flex:none;width:40px;height:40px;border-radius:50%;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font-size:22px;line-height:1;cursor:pointer}
@media (max-width:600px){#p-pro .pp-cmp{font-size:13.5px}#p-pro .pp-cmp th,#p-pro .pp-cmp td{padding:9px 8px}#p-pro .pp-cmp{table-layout:fixed}#p-pro .pp-cmp th:first-child{width:44%}#p-pro .pp-cmp th:nth-child(2){width:22%}#p-pro .pp-cmp td:first-child{min-width:0}#p-pro .pp-cmp td,#p-pro .pp-cmp th{white-space:normal!important;overflow-wrap:anywhere}#p-pro .pp-cmp td:nth-child(2){white-space:normal}.pro-sheet .pp-hero p{font-size:15px}.pro-sheet .pp-hero{padding-right:56px}.pro-sheet{width:100%;max-width:100%;max-height:100dvh;height:100dvh;border-radius:0}}
`; document.head.appendChild(st); }

const Y = '<span class="pp-y" aria-label="Yes">✓</span>', N = '<span class="pp-n" aria-label="No">–</span>';
let CTX = {};
let PLANS = [{ id: 'm', name: 'Pro · 1 month', days: 30, inr: 199, usd: 3 }, { id: 'y', name: 'Pro · 1 year', days: 365, inr: 1499, usd: 19 }], FILES = [];
/* Buyers outside India pay in US dollars with PayPal. Detected from time zone and browser language; ?pay=paypal forces it, ?pay=inr turns it off. */
const INTL = (() => { try { const q = new URLSearchParams(location.search).get('pay'); if (q === 'paypal') return true; if (q === 'inr') return false;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '', L = navigator.languages || [navigator.language || ''];
  return !/^Asia\/(Kolkata|Calcutta)$/.test(tz) && !L.some(l => /-IN$/i.test(l)); } catch { return false; } })();
let PP = null;
const ppCfg = () => PP || (PP = fetch(API + '/paypal/config').then(r => r.json()).catch(() => ({ on: false })));
const usd = p => INTL && p.usd ? '$' + p.usd : '';
const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/></svg>';
function render() {
  const s = PRO.state(), on = PRO.active();
  const grp = FILES.reduce((m, f) => ((m[f.grp] ||= []).push(f), m), {});
  P.innerHTML = `<div class="pp">
  <section class="pp-hero"><svg class="pp-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/></svg>
   <h1>Pipe Ref Pro</h1><p>Every reference, calculator and tool on Pipe Ref stays free, with no sign-up. Pro is for when you want to take the work with you: Excel calculators, a CAD symbol library, Excel reports and saved workspaces for the P&amp;ID take-off, spec assistant and iso compare.</p></section>
  ${CTX.title ? `<div class="pp-ctx"><b>${esc(CTX.title)} is a Pro download.</b> The calculator stays free on screen. Pro lets you take it with you as a file.</div>` : ''}
  <section class="pp-sec"><h2>Free or Pro</h2><div class="pp-tw"><table class="pp-cmp"><thead><tr><th></th><th>Free</th><th class="pro">Pro</th></tr></thead><tbody>
   <tr><td>Every calculator, table, guide and 3D viewer on screen</td><td>${Y}</td><td class="pro">${Y}</td></tr>
   <tr><td>Calculators as Excel workbooks with live formulas</td><td>${N}</td><td class="pro">${Y} <small>for every calculator</small></td></tr>
   <tr><td>CAD symbol library for P&amp;IDs and isometrics</td><td>${N}</td><td class="pro">${Y} <small>56 blocks, DXF to DWG</small></td></tr>
   <tr><td>Tool results (MTO, cut list, bolt table, take-offs, iso compare)</td><td>On screen</td><td class="pro">Copy and Excel download</td></tr>
   <tr><td>Spec assistant results</td><td>On screen</td><td class="pro">Excel download</td></tr>
   <tr><td>Iso compare results</td><td>On screen</td><td class="pro">Excel report and marked-up image</td></tr>
   <tr><td>Saved projects: P&amp;IDs, isometrics and spec reused by every Smart tool</td><td>${N}</td><td class="pro">${Y} <small>stored in your browser, never uploaded</small></td></tr>
   <tr><td>P&amp;ID revision compare and line list</td><td>Overlay and list on screen</td><td class="pro">Change list and Excel</td></tr>
   <tr><td>Price</td><td>₹0</td><td class="pro">${INTL ? '<b>$3</b> a month or <b>$19</b> a year' : '<b>₹199</b> a month or <b>₹1,499</b> a year'}</td></tr></tbody></table></div></section>
  ${on ? `<section class="pp-me" aria-labelledby="ppMe"><h2 id="ppMe" style="margin:0">You have Pro</h2><p class="pp-msg">Active until <b>${day(s.exp)}</b>${s.email ? ` · ${esc(s.email)}` : ''}. Your key:</p><div class="pp-key">${esc(s.key)}</div>
    <p class="pp-msg">Enter this key on any other device or browser. Keep it private.</p>
    <h3 style="margin:6px 0 0;font-size:16px">Your downloads</h3>
    ${FILES.length ? Object.entries(grp).map(([g, fs]) => `<h4 style="margin:6px 0 0;font-size:14px;color:var(--muted)">${esc(g)}</h4><ul class="pp-dl">${fs.map(f => `<li><div><b>${esc(f.title)}</b>${f.desc ? `<small>${esc(f.desc)}</small>` : ''}<small>${esc(f.name)} · ${Math.max(1, Math.round(f.size / 1024))} KB</small></div><button type="button" class="pp-btn" data-dl="${esc(f.id)}">Download</button></li>`).join('')}</ul>`).join('') : '<p class="pp-msg">Downloads are being added. Check back soon.</p>'}
    <p class="pp-msg" id="ppDlMsg" role="status"></p>
    <div class="pp-row"><button type="button" class="pp-btn alt" data-extend>Extend Pro</button><button type="button" class="pp-btn alt" data-out>Log out of Pro</button></div></section>` : ''}
  <section class="pp-sec" id="plans"><h2>${on ? 'Extend Pro' : 'Choose a plan'}</h2><div class="pp-plans">
   ${PLANS.map(p => `<div class="pp-plan${p.id === 'y' ? ' best' : ''}"><h2>${p.id === 'y' ? 'Yearly' : 'Monthly'}</h2>${p.id === 'y' ? '<span class="pp-save">Save 37%</span>' : ''}
     <div class="pp-price">${usd(p) ? `${usd(p)} <small>/ ${p.id === 'y' ? 'year' : 'month'} · US dollars</small>` : `₹${p.inr.toLocaleString('en-IN')} <small>/ ${p.id === 'y' ? 'year' : 'month'}</small>`}</div><p>${p.days} days of Pro${usd(p) ? '. Pay once with PayPal or a card through PayPal' : `${p.id === 'y' ? ', about ₹125 a month' : ''}. Pay once with UPI, card or net banking`}. No auto-renewal.</p>
     <button type="button" class="pp-btn" data-buy="${p.id}">${on ? 'Add' : 'Get'} ${p.id === 'y' ? '1 year' : '1 month'}</button></div>`).join('')}</div>
   <p class="pp-msg" style="margin-top:10px">${INTL ? `Paying from outside India: payments by PayPal in US dollars. You can pay with a PayPal account or a card. <a href="?pay=inr#plans">Pay in Indian rupees instead</a>.` : `Payments by Razorpay in Indian rupees. <a href="?pay=paypal#plans">Paying from outside India? Pay with PayPal</a>.`}${on ? ' Extending adds the days to the time you have left.' : ''}</p></section>
  <section class="pp-sec"><h2>What you get</h2><div class="pp-grid">
   <div class="pp-card"><b>Excel calculator pack</b><span>Every Pipe Ref calculator as an Excel workbook with live formulas, 11 workbooks: wall thickness and hydrotest, line sizing and NPSH, support spans, bolt torque and insulation, expansion loops, branch reinforcement, flange joints, cut length and shoe spools, MTO, pipe rack and elbow nozzles.</span></div>
   <div class="pp-card"><img src="assets/img/pro-symbols.webp" alt="Preview of the Pipe Ref P&amp;ID symbol library" width="1000" height="1000" loading="lazy" style="width:100%;height:150px;object-fit:cover;object-position:top;border:1px solid var(--line,#e3e6ea);border-radius:8px;margin-bottom:10px"><b>CAD symbol library</b><span>56 P&amp;ID and isometric symbols as blocks in a DXF file: valves, line items, instrument bubbles with tag attributes, equipment and iso markers. Opens in AutoCAD, BricsCAD and most CAD programs; save it as DWG.</span></div>
   <div class="pp-card"><b>Iso checker</b><span>Check each isometric against its P&amp;ID, piping class, stress iso and previous revision on one screen, with first-pass checks, a 15-point checklist and an Excel check report.</span></div>
   <div class="pp-card"><b>Vendor drawing checker</b><span>Find errors in vendor GA, valve and skid drawings: nozzle table against the views, ratings against design conditions, test pressure, weights and TBA values. Cloud them and send back a PDF with comments.</span></div>
   <div class="pp-card"><b>P&amp;ID take-off</b><span>Download the take-off as a formatted Excel workbook, and save the drawing with its taught symbols and corrections to reopen later.</span></div>
   <div class="pp-card"><b>Spec assistant</b><span>Download your searches with the matching spec rows to Excel, and save the spec with your search list as a workspace.</span></div>
   <div class="pp-card"><b>Iso compare</b><span>Download a comparison report: change areas and text differences for PDFs, component and BOM changes for PCF files, plus a marked-up overlay image. Save both revisions as a workspace.</span></div>
   <div class="pp-card"><b>Saved workspaces</b><span>Kept in your browser and downloadable as a file to move to another computer. Your drawings and specs are still never uploaded.</span></div></div></section>
  <div class="pp-free"><b>Still free for everyone:</b> all dimension tables, calculators, guides, 3D viewers, the daily challenge, discussions and industry news, and the tools themselves on screen. Pro only adds downloads and saving.</div>
  ${on ? '' : `<section class="pp-sec" id="key"><h2>Already have Pro?</h2><form class="pp-f" id="ppKey"><label>Your Pro key<input name="k" placeholder="PR-XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" required></label><div class="pp-row"><button class="pp-btn" type="submit">Use this key</button></div><p class="pp-msg" style="color:var(--muted)">Works in one browser at a time: using it here switches Pro off in any other browser.</p><p class="pp-msg" id="ppKeyMsg" role="status"></p></form>
   <form class="pp-f" id="ppLost" style="margin-top:16px"><label>Lost your key? Enter the email you paid with<input name="e" type="email" autocomplete="email" required></label><div class="pp-row"><button class="pp-btn alt" type="submit">Email my key</button></div><p class="pp-msg" id="ppLostMsg" role="status"></p></form></section>`}
  <section class="pp-sec"><h2>Questions</h2>
   <details><summary>Does Pro renew automatically?</summary><p>No. You pay once for 30 or 365 days. Before it ends you can extend from this page, and the new days are added to what you have left.</p></details>
   <details><summary>How do I use Pro on another computer or my phone?</summary><p>Open this page there and enter your Pro key. The key is shown after payment and sent to your email. A key works in one browser at a time: entering it in a new browser switches Pro off in the old one, which goes back to the free version. A key can move up to 3 times a day.</p></details>
   <details><summary>Are my files uploaded when I save a workspace?</summary><p>No. Workspaces are stored in your own browser. Downloading one gives you a .piperef file you can open on another computer.</p></details>
   <details><summary>Can I use the Excel files and symbols at work?</summary><p>Yes, for your own engineering work. Please don't share or resell the files.</p></details></section>
  </div>`;
}
async function load() { try { const r = await fetch(API + '/plans'); if (r.ok) { const j = await r.json(); if (j.plans?.length) PLANS = j.plans; FILES = j.files || []; } } catch {} render(); if (location.hash === '#key') P.querySelector('#key')?.scrollIntoView(); }
function loadRzp() { return new Promise((res, rej) => { if (window.Razorpay) return res(); const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = () => rej(new Error('Razorpay could not load. Check your connection and try again.')); document.head.appendChild(s); }); }
function buyPayPal(p) {
  const s = PRO.state(), d = document.createElement('dialog'); d.className = 'pp-dlg';
  d.innerHTML = `<form class="pd pp-f" method="dialog"><h2 style="margin:0">${esc(p.name)} · $${p.usd}</h2>
   <label>Your name<input name="n" required maxlength="80" autocomplete="name"></label><label>Email (your Pro key is sent here)<input name="e" type="email" required autocomplete="email" value="${esc(s?.email || '')}"></label>
   <div id="ppPal" style="min-height:48px;margin-top:6px"></div><p class="pp-msg" role="status">Loading PayPal…</p>
   <div class="pp-row"><button class="pp-btn alt" type="button" data-c>Cancel</button></div>
   <p class="pp-msg" style="color:var(--muted)">By paying you agree to the <a href="terms.html">terms</a>. ${s?.key ? 'Use the same email as before to extend your key.' : ''}</p></form>`;
  P.appendChild(d); d.showModal(); d.querySelector('[data-c]').onclick = () => d.close(); d.addEventListener('close', () => d.remove());
  const f = d.querySelector('form'), m = d.querySelector('.pp-msg[role=status]'), say = (t, err) => { m.className = 'pp-msg' + (err ? ' err' : ''); m.textContent = t; };
  f.onsubmit = e => e.preventDefault();
  ppCfg().then(c => {
    if (!c.on) throw new Error('PayPal is not available yet. Write to contact.piperef@gmail.com and we will send you a payment link.');
    return window.paypal ? null : new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(c.clientId)}&currency=USD&intent=capture&components=buttons`; sc.onload = res; sc.onerror = () => rej(new Error('PayPal could not load. Check your connection or ad blocker and try again.')); document.head.appendChild(sc); });
  }).then(() => {
    say('');
    return window.paypal.Buttons({ style: { layout: 'vertical', label: 'pay', height: 44 },
      onClick: (data, actions) => { if (!f.reportValidity()) return actions.reject(); say(''); return actions.resolve(); },
      createOrder: async () => { const fd = new FormData(f), r = await fetch(API + '/paypal/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ plan: p.id, name: fd.get('n'), email: fd.get('e') }) }), j = await r.json();
        if (!r.ok) { say(j.message || 'Payment could not be started.', 1); throw new Error(j.message); } return j.id; },
      onApprove: async (data, actions) => { say('Confirming your payment…');
        const r = await fetch(API + '/paypal/capture', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: data.orderID, sid: PRO.state()?.sid }) }), j = await r.json();
        if (!r.ok) { if (j.retry) return actions.restart(); say((j.message || 'Payment could not be confirmed.') + ' PayPal order: ' + data.orderID, 1); return; }
        PRO.setKey({ key: j.key, sid: j.sid, exp: j.exp, plan: j.plan, email: j.email }); document.dispatchEvent(new Event('pro-change')); d.close();
        if (dlg?.open) { const ctx = { ...CTX }; openSheet(ctx); } else render();
        (dlg?.open ? dlg : window).scrollTo({ top: 0, behavior: 'smooth' });
        const n = P.querySelector('.pp-me .pp-msg'); if (n) n.insertAdjacentHTML('beforebegin', `<p class="pp-msg ok"><b>Payment received. Thank you!</b> ${j.mailed ? 'Your key has also been emailed to you.' : 'Copy your key and keep it safe.'}</p>`); },
      onError: () => say('PayPal had a problem. Please try again, or write to contact.piperef@gmail.com.', 1) }).render(d.querySelector('#ppPal'));
  }).catch(err => say(err.message, 1));
}
function buy(plan) {
  const p = PLANS.find(x => x.id === plan), s = PRO.state();
  if (INTL && p.usd) return buyPayPal(p); const d = document.createElement('dialog'); d.className = 'pp-dlg';
  d.innerHTML = `<form class="pd pp-f" method="dialog"><h2 style="margin:0">${esc(p.name)} · ₹${p.inr.toLocaleString('en-IN')}</h2>
   <label>Your name<input name="n" required maxlength="80" autocomplete="name"></label><label>Email (your Pro key is sent here)<input name="e" type="email" required autocomplete="email" value=""></label>
   <div class="pp-row"><button class="pp-btn" type="submit">Pay ₹${p.inr.toLocaleString('en-IN')}</button><button class="pp-btn alt" type="button" data-c>Cancel</button></div><p class="pp-msg" role="status"></p>
   <p class="pp-msg" style="color:var(--muted)">By paying you agree to the <a href="terms.html">terms</a>. ${s?.key ? 'Use the same email as before to extend your key.' : ''}</p></form>`;
  P.appendChild(d); d.showModal(); d.querySelector('[data-c]').onclick = () => d.close(); d.addEventListener('close', () => d.remove());
  d.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target), m = d.querySelector('.pp-msg[role=status]'), b = e.target.querySelector('button[type=submit]'); b.disabled = true; m.className = 'pp-msg'; m.textContent = 'Starting payment…';
    try {
      const r = await fetch(API + '/order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ plan, name: f.get('n'), email: f.get('e') }) }), o = await r.json();
      if (!r.ok) throw new Error(o.message || 'Payment could not be started.');
      await loadRzp();
      const sheet = !!dlg?.open, ctx = { ...CTX }, back = () => { if (sheet) openSheet(ctx); else render(); };
      d.close(); if (sheet) dlg.close();   /* Razorpay's window must not sit under a modal dialog */
      const rz = new window.Razorpay({ key: o.key, amount: o.amount, currency: o.currency, order_id: o.order_id, name: 'Pipe Ref', description: o.title, prefill: { name: f.get('n'), email: f.get('e') }, theme: { color: '#0A1B45' },
        modal: { ondismiss: back },
        handler: async resp => {
          try { const v = await fetch(API + '/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ order_id: resp.razorpay_order_id, payment_id: resp.razorpay_payment_id, signature: resp.razorpay_signature, sid: PRO.state()?.sid }) }), j = await v.json();
            if (!v.ok) throw new Error(j.message || 'Payment could not be verified.');
            PRO.setKey({ key: j.key, sid: j.sid, exp: j.exp, plan: j.plan, email: j.email }); document.dispatchEvent(new Event('pro-change')); back();
            (dlg?.open ? dlg : window).scrollTo({ top: 0, behavior: 'smooth' });
            const n = P.querySelector('.pp-me .pp-msg'); if (n) n.insertAdjacentHTML('beforebegin', `<p class="pp-msg ok"><b>Payment received. Thank you!</b> ${j.mailed ? 'Your key has also been emailed to you.' : 'Copy your key and keep it safe.'}</p>`);
          } catch (err) { back(); alert(err.message + ' Payment ID: ' + resp.razorpay_payment_id + '. Write to contact.piperef@gmail.com with this ID and we will activate Pro.'); } } });
      rz.on('payment.failed', r => { alert('Payment failed: ' + (r.error?.description || 'please try again.')); });
      rz.open();
    } catch (err) { b.disabled = false; m.className = 'pp-msg err'; m.textContent = err.message; }
  };
}
P.addEventListener('click', async e => {
  const b = e.target.closest('[data-buy]'); if (b) return buy(b.dataset.buy);
  if (e.target.closest('[data-extend]')) return P.querySelector('#plans').scrollIntoView({ behavior: 'smooth' });
  if (e.target.closest('[data-out]')) { if (confirm('Log out of Pro in this browser? Pipe Ref switches to the free version. You can log in again any time with your key.')) { PRO.signOut(); render(); document.dispatchEvent(new Event('pro-change')); } return; }
  const dl = e.target.closest('[data-dl]'); if (dl) { const m = P.querySelector('#ppDlMsg'); dl.disabled = true; m.className = 'pp-msg'; m.textContent = 'Preparing your download…';
    try { const r = await fetch(API + '/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: PRO.state()?.key, sid: PRO.state()?.sid, f: dl.dataset.dl }) }), j = await r.json();
      if (PRO.wasMoved(j)) { render(); return; }
      if (!r.ok) throw new Error(j.message || 'Download failed.'); location.href = j.url; m.textContent = ''; } catch (err) { m.className = 'pp-msg err'; m.textContent = err.message; } finally { dl.disabled = false; } }
});
P.addEventListener('submit', async e => {
  if (e.target.id === 'ppKey') { e.preventDefault(); const m = P.querySelector('#ppKeyMsg'); m.className = 'pp-msg'; m.textContent = 'Checking…';
    try { const v = await PRO.check(new FormData(e.target).get('k'), true, true); if (!v || !(v.exp > Date.now())) throw new Error('This key has expired. Choose a plan above to extend it.'); render(); document.dispatchEvent(new Event('pro-change')); }
    catch (err) { m.className = 'pp-msg err'; m.textContent = err.message; } }
  if (e.target.id === 'ppLost') { e.preventDefault(); const m = P.querySelector('#ppLostMsg');
    try { const r = await fetch(API + '/resend', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: new FormData(e.target).get('e') }) }), j = await r.json(); m.className = 'pp-msg ok'; m.textContent = j.message; }
    catch { m.className = 'pp-msg err'; m.textContent = 'Could not send. Check your connection.'; } }
});
let home = null, dlg = null;
export function openSheet(ctx = {}) {
  CTX = ctx || {};
  if (!P.closest('dialog') && !P.hidden) { render(); (CTX.key ? P.querySelector('#key') : P).scrollIntoView({ behavior: 'smooth' }); return; }
  if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'pro-sheet'; dlg.setAttribute('aria-label', 'Pipe Ref Pro'); dlg.innerHTML = '<div class="ps-bar"><button type="button" class="ps-x" data-ps-x aria-label="Close">×</button></div>'; document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-ps-x]')) dlg.close(); });
    dlg.addEventListener('close', () => { if (home) { home[0].insertBefore(P, home[1]); P.hidden = true; home = null; } CTX = {}; }); }
  if (!home) { home = [P.parentNode, P.nextSibling]; dlg.appendChild(P); }
  P.hidden = false; render(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
  if (CTX.key) setTimeout(() => P.querySelector('#key')?.scrollIntoView(), 50);
}
export async function download(f, title) {
  if (!PRO.active()) return openSheet({ title });
  const r = await fetch(API + '/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: PRO.state()?.key, sid: PRO.state()?.sid, f }) }), j = await r.json().catch(() => ({}));
  if (PRO.wasMoved(j)) return;
  if (!r.ok) { alert(j.message || 'Download failed. Try again.'); return; } location.href = j.url;
}
window.openProSheet = openSheet;
if (!P.hidden) { render(); load(); } else load();
if (PRO.state()?.key) PRO.check(null, true).then(render).catch(() => {});
