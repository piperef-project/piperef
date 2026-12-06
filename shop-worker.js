// Pipe Ref shop: sells PDF books through Razorpay, with a books admin.  Custom domain: shop.piperef.net
// Built from worker/src by worker/build.py; paste the built shop-worker.js into Cloudflare.
//
// Public
//  GET  /api/books                     live catalog for piperef.net
//  GET  /api/books/<id>/cover|preview  cover image, free preview PDF
//  POST /api/book/order   {book, name, email, cur:'INR'|'USD'}
//  POST /api/book/verify  {order_id, payment_id, signature}
//  POST /api/book/webhook (Razorpay: payment.captured, order.paid)
//  POST /api/book/resend  {email}
//  GET  /api/book/dl?t=…  stamped PDF
//  GET  /api/pro/plans  POST /api/pro/order|verify|check|resend|link  GET /api/pro/dl?t=…   Pipe Ref Pro
//  GET  /api/jobs?c=in|all&days=1..7   daily engineering job alerts
//  GET /api/chat   GET/POST /api/chat/<room>?after=<id>   topic chat rooms (instant)
//  GET /api/log, /api/versions, /api/corrections/<ref>; POST /api/corrections   corrections log
//  GET/POST /api/stories   shared lessons-learned stories (approved in admin)
// Admin (header X-Admin-Key = ADMIN_KEY)
//  GET  /admin                         the admin page
//  GET  /api/admin/books   POST /api/admin/books (multipart)   POST /api/admin/books/<id>/delete
//  GET  /api/admin/orders
//  GET  /api/admin/jobs   POST /api/admin/jobs/run|post|hide|unhide|delete
//
// Settings: Secrets RZP_KEY_ID, RZP_KEY_SECRET, RZP_WEBHOOK_SECRET, DL_SECRET, ADMIN_KEY (20+ characters), RESEND_API_KEY (optional), JOOBLE_KEYS (job alerts, see jobs section)
//           KV binding ORDERS.  Variables (optional): MAIL_FROM, TEST_INR_PAISE (e.g. 100 makes every INR price ₹1 for testing)

const ORIGINS = ['https://piperef.net', 'https://www.piperef.net'];
const SHOP = 'https://shop.piperef.net';
const SITE_PAGE = id => `https://piperef.net/books.html#${id}`;
const LINK_DAYS = 7, MAX_DL = 5;
let CORS = {};

const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS, ...h } });
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').trim().slice(0, n);
const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);
const escH = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const getCat = async env => (await env.ORDERS.get('cat', { type: 'json' })) || [];
const putCat = (env, c) => env.ORDERS.put('cat', JSON.stringify(c));
const publicBook = b => ({ id: b.id, title: b.title, kicker: b.kicker, desc: b.desc, points: b.points, contents: b.contents, pages: b.pages, preview_pages: b.preview_pages,
  inr: b.inr, mrp_inr: b.mrp_inr, usd: b.usd, mrp_usd: b.mrp_usd, cover: `${SHOP}/api/books/${b.id}/cover?v=${b.updated}`, preview: `${SHOP}/api/books/${b.id}/preview?v=${b.updated}`, updated: b.updated });

async function getOrder(env, id) { const v = await env.ORDERS.get('o:' + id); return v ? JSON.parse(v) : null; }
async function putOrder(env, o) { await env.ORDERS.put('o:' + o.id, JSON.stringify(o), { metadata: { t: o.created, b: o.book, p: o.paidAt ? 1 : 0 } }); }
async function linkFor(env, o) { const exp = o.paidAt + LINK_DAYS * 864e5, p = `${o.id}.${exp}`; return `${SHOP}/api/book/dl?t=${p}.${(await hmac(env.DL_SECRET, p)).slice(0, 32)}`; }

async function markPaid(env, orderId, paymentId) {
  const o = await getOrder(env, orderId);
  if (!o) return null;
  if (!o.paidAt) { o.paidAt = Date.now(); o.paymentId = paymentId; o.status = 'paid'; o.dl = 0;
    if (o.kind === 'pro') { const r = await proGrant(env, o); o.proKey = r.key; }
    await putOrder(env, o); await env.ORDERS.put('e:' + o.email.toLowerCase() + ':' + o.id, '1'); }
  if (!o.mailed && await (o.kind === 'pro' ? proGet(env, o.proKey).then(r => proMail(env, r)) : sendMail(env, o))) { o.mailed = Date.now(); await putOrder(env, o); }
  return o;
}
async function sendMail(env, o) {
  if (!env.RESEND_API_KEY) return false;
  const url = await linkFor(env, o), t = escH(o.title || 'your book');
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#0F1B2D;max-width:520px">
    <h2 style="margin:0 0 12px">Your copy of ${t}</h2><p>Hello ${escH(o.name)},</p><p>Thank you for your purchase. Download your copy here:</p>
    <p><a href="${url}" style="display:inline-block;background:#1D4ED8;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Download the PDF</a></p>
    <p style="font-size:13px;color:#555">The link works for ${LINK_DAYS} days and up to ${MAX_DL} downloads. Your copy is licensed to you (${escH(o.email)}); please do not share it.<br>Order ${o.id} · Payment ${o.paymentId}</p>
    <p style="font-size:13px;color:#555">Problems with the download? Email contact.piperef@gmail.com with your order number.</p><p>Pipe Ref · piperef.net</p></div>`;
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Pipe Ref <books@piperef.net>', to: [o.email], subject: `Your download: ${o.title || 'Pipe Ref book'}`, html }) });
  return r.ok;
}

// per-buyer stamp: an incremental update appended to the stored PDF (tiny CPU, no re-parsing)
function pdfStr(s) { return '(' + s.replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1') + ')'; }
function stampTail(map, text) {
  const F = map.size, S = map.size + 1, Q = map.size + 2, out = [], off = {}; let len = map.len;
  const add = s => { out.push(s); len += s.length; };
  add('\n');
  off[F] = len; add(`${F} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`);
  const qs = 'q\n'; off[Q] = len; add(`${Q} 0 obj\n<< /Length ${qs.length} >>\nstream\n${qs}\nendstream\nendobj\n`);
  const body = `Q q BT /PRWM 6.5 Tf 0.45 0.5 0.56 rg 1 0 0 1 48 11 Tm ${pdfStr(text)} Tj ET Q\n`;
  off[S] = len; add(`${S} 0 obj\n<< /Length ${body.length} >>\nstream\n${body}\nendstream\nendobj\n`);
  for (const p of map.pages) { off[p.n] = len; add(`${p.n} ${p.g} obj\n${p.t.replaceAll('{S}', S).replaceAll('{F}', F).replaceAll('{Q}', Q)}\nendobj\n`); }
  const gens = Object.fromEntries(map.pages.map(p => [p.n, p.g])), nums = Object.keys(off).map(Number).sort((a, b) => a - b);
  const xref = len; let x = 'xref\n';
  for (let i = 0; i < nums.length;) { let j = i; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++; x += `${nums[i]} ${j - i + 1}\n`; for (let k = i; k <= j; k++) x += `${String(off[nums[k]]).padStart(10, '0')} ${String(gens[nums[k]] || 0).padStart(5, '0')} n \n`; i = j + 1; }
  add(x);
  add(`trailer\n<< /Size ${map.size + 3} /Root ${map.root}${map.info ? ` /Info ${map.info}` : ''}${map.id ? ` /ID ${map.id}` : ''} /Prev ${map.prev} >>\nstartxref\n${xref}\n%%EOF\n`);
  const s = out.join(''), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b;
}

async function adminOK(req, env) {
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 16) return 'off';
  const ip = req.headers.get('CF-Connecting-IP') || '-', fk = `fail:${new Date().toISOString().slice(0, 10)}:${ip}`;
  const fails = +(await env.ORDERS.get(fk) || 0);
  if (fails >= 10) return 'locked';
  if (same(await hmac('k', req.headers.get('X-Admin-Key') || ''), await hmac('k', env.ADMIN_KEY))) return 'ok';
  await env.ORDERS.put(fk, String(fails + 1), { expirationTtl: 172800 });
  return 'bad';
}
const slug = s => String(s).toLowerCase().replace(/(\w)&(\w)/g, '$1$2').replace(/&/g, ' and ').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'book';
const money = (v, max) => { const n = Math.round(parseFloat(v) * 100) / 100; return isFinite(n) && n >= 0 && n <= max ? n : 0; };

// ---------- jobs: daily engineering job alerts from the Jooble API, plus jobs you post yourself ----------
// Secret JOOBLE_KEYS = JSON of one key per country site, e.g. {"in":"…","ae":"…","sa":"…"}  (each Jooble country site issues its own key).
// Cron trigger (Worker > Settings > Trigger events): */10 0-3 * * *   → small batches each 10 minutes between 05:30 and 09:30 IST.
const JOB_COUNTRIES = { in: 'India', ae: 'United Arab Emirates', sa: 'Saudi Arabia', qa: 'Qatar', om: 'Oman', kw: 'Kuwait', bh: 'Bahrain', uk: 'United Kingdom', us: 'United States', ca: 'Canada', au: 'Australia', my: 'Malaysia', sg: 'Singapore', de: 'Germany', nl: 'Netherlands', no: 'Norway', za: 'South Africa', ng: 'Nigeria', eg: 'Egypt', pl: 'Poland', es: 'Spain', it: 'Italy', fr: 'France', br: 'Brazil', mx: 'Mexico', id: 'Indonesia', ph: 'Philippines', nz: 'New Zealand', ie: 'Ireland' };
const JOB_DISC = { piping: 'Piping', mech: 'Mechanical', process: 'Process', inst: 'Instrumentation', elec: 'Electrical', civil: 'Civil & structural', project: 'Project', other: 'Other engineering' };
const JOB_QUERIES = [['piping engineer', 'piping'], ['piping designer', 'piping'], ['mechanical engineer', 'mech'], ['process engineer', 'process'], ['instrumentation engineer', 'inst'], ['electrical engineer', 'elec'], ['civil engineer', 'civil'], ['structural engineer', 'civil'], ['project engineer', 'project']];
const JOB_TITLE_OK = /engineer|designer|draughts|drafts|drafter|technician|checker|inspector|planner|specialist|lead|manager|supervisor|modeller|modeler|estimator|coordinator|analyst/i;
const JOB_BATCH = 8, JOB_DAYS = 7, JOB_PER_SHARD = 150;
const jday = (d = Date.now()) => new Date(d).toISOString().slice(0, 10);
const jkeys = async env => { let k = {}; try { k = JSON.parse(env.JOOBLE_KEYS || '{}'); } catch {} Object.assign(k, (await env.ORDERS.get('jobs:keys', { type: 'json' })) || {}); return Object.fromEntries(Object.entries(k).filter(([c, v]) => JOB_COUNTRIES[c] && typeof v === 'string' && v.length > 8)); };
async function testKey(c, key) {
  try { const r = await fetch(`${jhost(c)}/api/${key}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keywords: 'engineer', location: JOB_COUNTRIES[c], page: 1, ResultOnPage: 1 }) });
    return r.ok ? '' : r.status === 403 ? 'Jooble did not accept this key for ' + JOB_COUNTRIES[c] : 'Jooble answered HTTP ' + r.status; } catch (e) { return 'Could not reach Jooble'; } }
const jhost = c => c === 'us' ? 'https://jooble.org' : `https://${c}.jooble.org`;
const decodeEnt = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const plain = (s, n) => clean(decodeEnt(String(s ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' '), n);
function discOf(title, fallback) {
  const t = title.toLowerCase();
  if (/piping|pipe stress|pipeline/.test(t)) return 'piping';
  if (/instrument|control system|c&i|i&c/.test(t)) return 'inst';
  if (/electrical/.test(t)) return 'elec';
  if (/process|chemical/.test(t)) return 'process';
  if (/civil|structural|steel/.test(t)) return 'civil';
  if (/mechanical|rotating|static equipment|hvac/.test(t)) return 'mech';
  if (/project/.test(t)) return 'project';
  return fallback || 'other';
}
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
async function jobStatus(env) { return (await env.ORDERS.get('jobs:status', { type: 'json' })) || {}; }

// One batch: build today's queue on the first run of the day, then take JOB_BATCH queries off it.
async function runJobs(env, force) {
  const keys = await jkeys(env), today = jday(), st = await jobStatus(env);
  if (!Object.keys(keys).length) { st.error = 'No Jooble keys yet: paste them in Admin > Jobs.'; await env.ORDERS.put('jobs:status', JSON.stringify(st)); return st; }
  if (st.day !== today || (force === 'restart')) {
    st.day = today; st.queue = []; st.errors = []; st.added = {}; st.error = '';
    for (const c of Object.keys(keys)) for (let i = 0; i < JOB_QUERIES.length; i++) st.queue.push([c, i]);
  }
  const batch = (st.queue || []).splice(0, JOB_BATCH);
  if (!batch.length) { st.lastRun = Date.now(); await env.ORDERS.put('jobs:status', JSON.stringify(st)); return st; }
  const found = {};
  await Promise.all(batch.map(async ([c, qi]) => {
    const [kw, disc] = JOB_QUERIES[qi];
    try {
      const r = await fetch(`${jhost(c)}/api/${keys[c]}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keywords: kw, location: JOB_COUNTRIES[c], page: 1, ResultOnPage: 20 }) });
      if (!r.ok) { st.errors.push(`${c} "${kw}": HTTP ${r.status}${r.status === 403 ? ' (wrong key for this country site)' : r.status === 429 ? ' (daily limit reached)' : ''}`); return; }
      const d = await r.json();
      for (const j of (d.jobs || [])) {
        const title = plain(j.title, 140), url = safeUrl(j.link);
        if (!title || !url || !JOB_TITLE_OK.test(title)) continue;
        (found[c] ||= []).push({ id: 'j' + String(j.id || '').replace(/\D/g, '').slice(0, 20), t: title, co: plain(j.company, 100), loc: plain(j.location, 100), c, d: discOf(title, disc),
          s: plain(j.snippet, 260), sal: plain(j.salary, 60), ty: plain(j.type, 40), up: Date.parse(j.updated) || Date.now(), u: url, src: 'Jooble', f: today });
      }
    } catch (e) { st.errors.push(`${c} "${kw}": ${String(e.message || e).slice(0, 80)}`); }
  }));
  for (const [c, list] of Object.entries(found)) {
    const seenK = `jobs:seen:${c}`, seen = (await env.ORDERS.get(seenK, { type: 'json' })) || {};
    const cut = jday(Date.now() - JOB_DAYS * 864e5);
    for (const k in seen) if (seen[k] < cut) delete seen[k];
    const shK = `jobs:d:${today}:${c}`, shard = (await env.ORDERS.get(shK, { type: 'json' })) || [];
    const sig = j => (j.t + '|' + j.co).toLowerCase();
    let n = 0;
    for (const j of list) {
      if (shard.length >= JOB_PER_SHARD) break;
      if (seen[j.id] || seen[sig(j)]) continue;
      seen[j.id] = seen[sig(j)] = today; shard.push(j); n++;
    }
    st.added[c] = (st.added[c] || 0) + n;
    await env.ORDERS.put(shK, JSON.stringify(shard), { expirationTtl: (JOB_DAYS + 2) * 86400 });
    await env.ORDERS.put(seenK, JSON.stringify(seen));
  }
  st.lastRun = Date.now(); st.errors = (st.errors || []).slice(-30);
  if (!st.queue.length) st.doneAt = Date.now();
  await env.ORDERS.put('jobs:status', JSON.stringify(st));
  await env.ORDERS.put('jobs:ver', String(Date.now()));
  return st;
}

// Public: shards are joined as text (no parsing) so the request stays cheap; the page de-duplicates.
async function jobsFeed(env, cc, days) {
  const keys = await jkeys(env), manual = (await env.ORDERS.get('jobs:manual', { type: 'json' })) || [], hide = (await env.ORDERS.get('jobs:hide', { type: 'json' })) || [];
  const live = new Set([...Object.keys(keys), ...manual.map(j => j.c)]);
  const cs = cc === 'all' ? [...live] : live.has(cc) ? [cc] : [];
  const ds = Array.from({ length: days }, (_, i) => jday(Date.now() - i * 864e5));
  const gets = []; for (const d of ds) for (const c of cs) gets.push(env.ORDERS.get(`jobs:d:${d}:${c}`));
  const parts = (await Promise.all(gets)).filter(s => s && s.length > 2).map(s => s.slice(1, -1));
  const mcut = Date.now() - 30 * 864e5;
  const man = manual.filter(j => j.up > mcut && (cc === 'all' || j.c === cc)).map(j => JSON.stringify(j));
  const st = await jobStatus(env);
  const countries = [...live].map(c => ({ c, n: JOB_COUNTRIES[c] })).sort((a, b) => a.n.localeCompare(b.n));
  return `{"updated":${JSON.stringify(st.doneAt || st.lastRun || null)},"countries":${JSON.stringify(countries)},"disc":${JSON.stringify(JOB_DISC)},"hide":${JSON.stringify(hide)},"jobs":[${[...man, ...parts].join(',')}]}`;
}

async function jobsAdmin(req, env, path) {
  if (req.method === 'GET' && path === '/api/admin/jobs') {
    const st = await jobStatus(env), keys = await jkeys(env);
    const manual = (await env.ORDERS.get('jobs:manual', { type: 'json' })) || [];
    let today = []; for (const c of Object.keys(keys)) today.push(...((await env.ORDERS.get(`jobs:d:${jday()}:${c}`, { type: 'json' })) || []));
    const hide = (await env.ORDERS.get('jobs:hide', { type: 'json' })) || [];
    return json({ status: { ...st, queue: (st.queue || []).length }, countries: Object.keys(keys).map(c => [c, JOB_COUNTRIES[c]]), all: JOB_COUNTRIES, disc: JOB_DISC, manual, today: today.slice(0, 300), hide });
  }
  if (req.method === 'POST' && path === '/api/admin/jobs/keys') {
    const b = await req.json().catch(() => ({})), saved = (await env.ORDERS.get('jobs:keys', { type: 'json' })) || {}, msgs = [];
    for (const [c, v] of Object.entries(b.keys || {})) {
      if (!JOB_COUNTRIES[c]) continue; const key = clean(v, 80).replace(/[^\w-]/g, '');
      if (!key) continue;
      const bad = await testKey(c, key);
      if (bad) msgs.push(bad); else { saved[c] = key; msgs.push(JOB_COUNTRIES[c] + ' key works'); }
    }
    for (const c of (b.remove || [])) delete saved[c];
    await env.ORDERS.put('jobs:keys', JSON.stringify(saved));
    return json({ message: msgs.join('. ') || 'Saved.' });
  }
  if (req.method === 'POST' && path === '/api/admin/jobs/run') {
    const b = await req.json().catch(() => ({}));
    const st = await runJobs(env, b.restart ? 'restart' : '');
    return json({ message: st.error || `Fetched a batch. ${(st.queue || []).length} searches left today.`, status: { ...st, queue: (st.queue || []).length } });
  }
  if (req.method === 'POST' && path === '/api/admin/jobs/post') {
    const b = await req.json().catch(() => ({}));
    const c = JOB_COUNTRIES[b.c] ? b.c : '', u = safeUrl(clean(b.u, 600)), t = clean(b.t, 140);
    if (!t || !c || !u) return json({ message: 'Enter a title, country and an application link starting with https://' }, 400);
    const manual = (await env.ORDERS.get('jobs:manual', { type: 'json' })) || [];
    const j = { id: 'm' + Date.now().toString(36), t, co: clean(b.co, 100), loc: clean(b.loc, 100), c, d: JOB_DISC[b.d] ? b.d : discOf(t), s: clean(b.s, 600), sal: clean(b.sal, 60), ty: clean(b.ty, 40), up: Date.now(), u, src: 'Pipe Ref', f: jday(), pin: !!b.pin };
    manual.unshift(j); await env.ORDERS.put('jobs:manual', JSON.stringify(manual.slice(0, 200))); await env.ORDERS.put('jobs:ver', String(Date.now()));
    return json({ message: 'Job posted.', job: j });
  }
  let m = path.match(/^\/api\/admin\/jobs\/(hide|unhide|delete)$/);
  if (req.method === 'POST' && m) {
    const b = await req.json().catch(() => ({})), id = clean(b.id, 30);
    if (m[1] === 'delete') { const manual = ((await env.ORDERS.get('jobs:manual', { type: 'json' })) || []).filter(j => j.id !== id); await env.ORDERS.put('jobs:manual', JSON.stringify(manual)); await env.ORDERS.put('jobs:ver', String(Date.now())); return json({ message: 'Deleted.' }); }
    let hide = (await env.ORDERS.get('jobs:hide', { type: 'json' })) || [];
    hide = m[1] === 'hide' ? [...new Set([id, ...hide])].slice(0, 2000) : hide.filter(x => x !== id);
    await env.ORDERS.put('jobs:hide', JSON.stringify(hide)); await env.ORDERS.put('jobs:ver', String(Date.now())); return json({ message: m[1] === 'hide' ? 'Hidden from the site.' : 'Shown again.' });
  }
  return null;
}

// ---------- discussions (instant posting) and shared stories (approved in admin) ----------
const FM_TOPICS = { general: 1, layout: 1, modelling: 1, materials: 1, stress: 1, site: 1, careers: 1 };
const ST_KINDS = { rework: 1, safety: 1, quality: 1, other: 1 };
const fmDay = () => new Date().toISOString().slice(0, 10);
const CH_MAX = 300;
const chGet = async (env, room) => (await env.ORDERS.get('ch:' + room, { type: 'json' })) || [];
// Spam guard without extra KV writes: honeypot, consent, link count, per-network burst limit kept in the edge cache.
async function fmGuard(req, env, b, kind) {
  if (b.botcheck) return 'Could not post.';
  if (!b.consent) return 'Please tick the box to confirm nothing confidential is included.';
  const text = `${b.title || ''} ${b.body || ''} ${b.story || ''} ${b.lesson || ''}`;
  if ((text.match(/https?:\/\/|www\./gi) || []).length > 2) return 'Please include at most two links.';
  const ip = req.headers.get('CF-Connecting-IP') || '-', ck = new Request(`${SHOP}/__rl/${kind}/${fmDay()}/${encodeURIComponent(ip)}`), c = caches.default;
  const hit = await c.match(ck), n = hit ? +(await hit.text()) : 0, max = kind === 'chat' ? 60 : 8;
  if (n >= max) return 'You have reached today\'s posting limit. Please try again tomorrow.';
  await c.put(ck, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=86400' } }));
  if (kind === 'chat') {   // no more than 1 message every 3 seconds
    const bk = new Request(`${SHOP}/__rl/burst/${encodeURIComponent(ip)}`);
    if (await c.match(bk)) return 'Slow down a little: one message every few seconds.';
    await c.put(bk, new Response('1', { headers: { 'cache-control': 'max-age=3' } }));
  }
  return '';
}
async function fmNotify(env, subject, lines, link) {
  if (!env.RESEND_API_KEY) return;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#0F1B2D;max-width:560px">${lines.map(l => `<p>${escH(l).replace(/\n/g, '<br>')}</p>`).join('')}<p><a href="${link}">Open</a></p></div>`;
  await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Pipe Ref <books@piperef.net>', to: ['contact.piperef@gmail.com'], subject, html }) }).catch(() => {});
}
const chPub = m => ({ id: m.id, n: m.n, r: m.r, b: m.b, at: m.at, q: m.q || null });
const ROOM_NAME = { general: 'General', layout: 'Piping layout', modelling: '3D modelling', materials: 'Materials and specs', stress: 'Stress and supports', site: 'Construction and site', careers: 'Careers and industry' };
async function chList(env, ctx, room) {
  const ck = new Request(`${SHOP}/__chat/${room}/${await env.ORDERS.get('ch:v:' + room) || 0}`), c = caches.default;
  const r = await c.match(ck); if (r) return r.json();
  const list = (await chGet(env, room)).filter(x => !x.del).map(chPub);
  ctx.waitUntil(c.put(ck, new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=4' } })));
  return list;
}
const unsubSig = async (env, e) => (await hmac(env.DL_SECRET || 'x', 'unsub:' + e)).slice(0, 24);
async function replyMail(env, room, msg, to) {
  if (!env.RESEND_API_KEY || !to || !to.e || to.e === msg.e) return;
  const c = caches.default, k = new Request(`${SHOP}/__mail/${encodeURIComponent(to.e)}`);
  if (await c.match(k)) return;                         // at most one alert per person every 10 minutes
  if (await env.ORDERS.get('ch:unsub:' + to.e)) return;
  await c.put(k, new Response('1', { headers: { 'cache-control': 'max-age=600' } }));
  const link = `https://piperef.net/discussions.html#room-${room}/m-${msg.id}`, un = `${SHOP}/api/chat/unsub?e=${encodeURIComponent(to.e)}&s=${await unsubSig(env, to.e)}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0F1B2D;max-width:560px">
<p><b>${escH(msg.n)}</b> replied to your message in <b>${escH(ROOM_NAME[room] || room)}</b> on Pipe Ref.</p>
<p style="border-left:3px solid #CBD5E1;padding-left:10px;color:#475569">${escH(to.b.slice(0, 200))}</p>
<p style="background:#F1F5F9;border-radius:8px;padding:10px 12px">${escH(msg.b.slice(0, 600)).replace(/\n/g, '<br>')}</p>
<p><a href="${link}" style="display:inline-block;background:#1E40AF;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:bold">Open the chat and reply</a></p>
<p style="font-size:12px;color:#64748B">You get this because you asked for reply alerts on piperef.net. <a href="${un}">Stop these emails</a>.</p></div>`;
  await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Pipe Ref <books@piperef.net>', to: [to.e], subject: `${msg.n} replied to you on Pipe Ref`, html, headers: { 'List-Unsubscribe': `<${un}>` } }) }).catch(() => {});
}


async function forumRoutes(req, env, ctx, path, url) {
  if (req.method === 'POST' && !ORIGINS.includes(req.headers.get('Origin') || '')) return json({ error: 'Not allowed.' }, 403);
  // rooms overview: last message and count per room (cached 20 s)
  if (req.method === 'GET' && path === '/api/chat') {
    const ck = new Request(`${SHOP}/__chat/rooms`), c = caches.default; let r = await c.match(ck);
    if (!r) {
      const rooms = {};
      await Promise.all(Object.keys(FM_TOPICS).map(async k => { const l = (await chGet(env, k)).filter(m => !m.del); const m = l[l.length - 1]; rooms[k] = { count: l.length, last: m ? { n: m.n, b: m.b.slice(0, 80), at: m.at } : null }; }));
      r = new Response(JSON.stringify({ rooms }), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=20' } }); ctx.waitUntil(c.put(ck, r.clone()));
    }
    return json({ ...(await r.json()), mail: !!env.RESEND_API_KEY });
  }
  // replies to my messages: ?r=layout:3.7,general:5  ->  { layout: [{id, q, n, at}], ... }
  if (req.method === 'GET' && path === '/api/chat/replies') {
    const out = {};
    for (const part of (url.searchParams.get('r') || '').split(',').slice(0, 7)) {
      const [room, ids] = part.split(':'); if (!FM_TOPICS[room] || !ids) continue;
      const want = new Set(ids.split('.').map(Number).filter(Boolean).slice(-200));
      out[room] = (await chList(env, ctx, room)).filter(x => x.q && want.has(x.q.id) && !want.has(x.id)).map(x => ({ id: x.id, q: x.q.id, n: x.n, at: x.at }));
    }
    return json(out);
  }
  if (req.method === 'GET' && path === '/api/chat/unsub') {
    const e = (url.searchParams.get('e') || '').toLowerCase().slice(0, 120);
    const okk = validEmail(e) && same(await unsubSig(env, e), url.searchParams.get('s') || '');
    if (okk) await env.ORDERS.put('ch:unsub:' + e, '1');
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pipe Ref</title><body style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 16px;line-height:1.5"><h2>Pipe Ref reply alerts</h2><p>${okk ? 'Done. You will not get any more reply alerts. To switch them back on, tick the email option when you next post.' : 'This link is not valid.'}</p><p><a href="https://piperef.net/discussions.html">Back to Discussions</a></p></body>`, { status: okk ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  let m = path.match(/^\/api\/chat\/([a-z]{2,12})$/);
  if (m && !FM_TOPICS[m[1]]) return json({ error: 'No such room.' }, 404);
  // messages since ?after=<id> (edge-cached 4 s so many readers cost few KV reads)
  if (req.method === 'GET' && m) {
    const after = parseInt(url.searchParams.get('after'), 10) || 0, list = await chList(env, ctx, m[1]);
    return json({ items: after ? list.filter(x => x.id > after) : list.slice(-150), last: list.length ? list[list.length - 1].id : 0 });
  }
  if (req.method === 'POST' && m) {
    const b = await req.json().catch(() => ({}));
    const body = clean(b.body, 1500), name = clean(b.name, 40), role = clean(b.role, 50);
    if (!body) return json({ error: 'Type a message first.' }, 400);
    if (!name) return json({ error: 'Enter your name.' }, 400);
    const bad = await fmGuard(req, env, b, 'chat'); if (bad) return json({ error: bad }, 400);
    const list = await chGet(env, m[1]), last = list[list.length - 1];
    const q = parseInt(b.reply, 10) ? list.find(x => x.id === parseInt(b.reply, 10) && !x.del) : null;
    const em = clean(b.email, 120).toLowerCase(), e = b.notify && validEmail(em) ? em : '';
    if (e) await env.ORDERS.delete('ch:unsub:' + e);       // asking for alerts again switches them back on
    const msg = { id: (last ? last.id : 0) + 1, n: name, r: role, b: body, at: Date.now(), q: q ? { id: q.id, n: q.n, b: q.b.slice(0, 120) } : null, ip: (req.headers.get('CF-Connecting-IP') || '').slice(0, 45), e };
    list.push(msg);
    await env.ORDERS.put('ch:' + m[1], JSON.stringify(list.slice(-CH_MAX)));
    await env.ORDERS.put('ch:v:' + m[1], String(msg.id));
    if (q && q.e) ctx.waitUntil(replyMail(env, m[1], msg, q));
    return json({ ok: true, item: chPub(msg) });
  }
  // shared stories (lessons learned): approved before they appear
  if (req.method === 'GET' && path === '/api/stories') return json({ items: ((await env.ORDERS.get('st:live', { type: 'json' })) || []).slice(0, 200) });
  if (req.method === 'POST' && path === '/api/stories') {
    const b = await req.json().catch(() => ({}));
    const s = { id: Date.now().toString(36), kind: ST_KINDS[b.kind] ? b.kind : 'other', title: clean(b.title, 160), story: clean(b.story, 6000), lesson: clean(b.lesson, 2000), name: clean(b.name, 60) || 'Anonymous', role: clean(b.role, 60), date: fmDay() };
    if (s.title.length < 6 || s.story.length < 30) return json({ error: 'Please add a title and a few sentences about what happened.' }, 400);
    const bad = await fmGuard(req, env, b, 'thread'); if (bad) return json({ error: bad }, 400);
    const pend = (await env.ORDERS.get('st:pending', { type: 'json' })) || []; pend.unshift(s);
    await env.ORDERS.put('st:pending', JSON.stringify(pend.slice(0, 300)));
    ctx.waitUntil(fmNotify(env, `Story to review: ${s.title}`, [s.title, s.story.slice(0, 1500)], 'https://shop.piperef.net/admin'));
    return json({ ok: true, status: 'pending' });
  }
  return null;
}

async function forumAdmin(req, env, path) {
  if (req.method === 'GET' && path === '/api/admin/forum') {
    const rooms = {};
    for (const k of Object.keys(FM_TOPICS)) rooms[k] = (await chGet(env, k)).filter(x => !x.del).slice(-60).reverse().map(x => ({ ...chPub(x), ip: x.ip || '' }));
    return json({ rooms, pending: (await env.ORDERS.get('st:pending', { type: 'json' })) || [], live: (await env.ORDERS.get('st:live', { type: 'json' })) || [] });
  }
  if (req.method === 'POST' && path === '/api/admin/forum/delete') {
    const b = await req.json().catch(() => ({})), room = FM_TOPICS[b.room] ? b.room : '';
    if (!room) return json({ message: 'Not found.' }, 404);
    const list = await chGet(env, room), id = parseInt(b.id, 10);
    list.forEach(x => { if (x.id === id || (b.all && x.ip && x.ip === (list.find(y => y.id === id) || {}).ip)) x.del = 1; });
    await env.ORDERS.put('ch:' + room, JSON.stringify(list)); await env.ORDERS.put('ch:v:' + room, String(Date.now()));
    return json({ message: b.all ? 'Deleted all messages from that sender in this room.' : 'Message deleted.' });
  }
  const m = path.match(/^\/api\/admin\/stories\/(approve|delete|unpublish)$/);
  if (req.method === 'POST' && m) {
    const b = await req.json().catch(() => ({})), id = clean(b.id, 20);
    let pend = (await env.ORDERS.get('st:pending', { type: 'json' })) || [], live = (await env.ORDERS.get('st:live', { type: 'json' })) || [];
    const s = pend.find(x => x.id === id) || live.find(x => x.id === id);
    pend = pend.filter(x => x.id !== id); live = live.filter(x => x.id !== id);
    if (m[1] === 'approve' && s) live.unshift(s);
    if (m[1] === 'unpublish' && s) pend.unshift(s);
    await env.ORDERS.put('st:pending', JSON.stringify(pend)); await env.ORDERS.put('st:live', JSON.stringify(live));
    return json({ message: m[1] === 'approve' ? 'Story published.' : m[1] === 'unpublish' ? 'Story hidden.' : 'Story deleted.' });
  }
  return null;
}

// ---------- corrections log: reference numbers, status tracking, public history ----------
const CR_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', CR_ST = { submitted: 1, review: 1, verified: 1, closed: 1 };
const crPub = c => ({ ref: c.ref, type: c.type, page: c.page, item: c.item, submitted: c.submitted, status: c.status, from: c.from || '', to: c.to || '', corrected: c.corrected || '', summary: c.summary || '', history: (c.history || []).map(h => ({ date: h.date, status: h.status, note: h.note || '' })) });
async function crDatasets(env, ctx) {
  const ck = new Request(`${SHOP}/__cr/datasets`), c = caches.default; let r = await c.match(ck);
  if (!r) {
    let d = {}; try { const x = await fetch('https://piperef.net/assets/corrections.json', { cf: { cacheTtl: 300 } }); if (x.ok) d = (await x.json()).datasets || {}; } catch {}
    r = new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=300' } }); if (Object.keys(d).length) ctx.waitUntil(c.put(ck, r.clone()));
  }
  const base = await r.json(), over = (await env.ORDERS.get('cr:datasets', { type: 'json' })) || {};
  return { ...base, ...over };
}
async function corrRoutes(req, env, ctx, path) {
  if (req.method === 'GET' && (path === '/api/log' || path === '/api/versions')) {
    const datasets = await crDatasets(env, ctx);
    if (path === '/api/versions') return json({ datasets });
    const idx = (await env.ORDERS.get('cr:index', { type: 'json' })) || [];
    const items = (await Promise.all(idx.slice(0, 150).map(r => env.ORDERS.get('cr:' + r, { type: 'json' })))).filter(c => c && c.status !== 'submitted' && c.type === 'Correction').map(crPub);
    return json({ updated: new Date().toISOString().slice(0, 10), datasets, items });
  }
  let m = path.match(/^\/api\/corrections\/(PR-[CQI]-\d{6}-[A-Z0-9]{4,6})$/i);
  if (req.method === 'GET' && m) { const c = await env.ORDERS.get('cr:' + m[1].toUpperCase(), { type: 'json' }); return c ? json(crPub(c)) : json({ error: 'Not found' }, 404); }
  if (req.method === 'POST' && path === '/api/corrections') {
    if (!ORIGINS.includes(req.headers.get('Origin') || '')) return json({ error: 'Not allowed.' }, 403);
    const b = await req.json().catch(() => ({}));
    if (b.botcheck) return json({ error: 'Could not send.' }, 400);
    const message = clean(b.message, 5000); if (message.length < 5) return json({ error: 'Please write your message.' }, 400);
    const bad = await fmGuard(req, env, { consent: 1, body: message }, 'corr'); if (bad) return json({ error: bad }, 429);
    const type = ['Correction', 'Question', 'New tool idea'].includes(b.type) ? b.type : 'Correction';
    const d = new Date(), p = n => String(n).padStart(2, '0'), a = crypto.getRandomValues(new Uint8Array(5));
    const ref = `PR-${type === 'Question' ? 'Q' : type === 'New tool idea' ? 'I' : 'C'}-${String(d.getUTCFullYear()).slice(2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${[...a].map(x => CR_ABC[x % CR_ABC.length]).join('')}`;
    const page = clean(b.page, 40), ds = await crDatasets(env, ctx), day = d.toISOString().slice(0, 10);
    const c = { ref, type, page, item: clean(b.std_ref, 200), message, name: clean(b.name, 80), email: validEmail(clean(b.email, 120)) ? clean(b.email, 120) : '', submitted: day, status: 'submitted', from: ds[page] ? ds[page].v : '', history: [{ date: day, status: 'submitted' }] };
    await env.ORDERS.put('cr:' + ref, JSON.stringify(c));
    const idx = (await env.ORDERS.get('cr:index', { type: 'json' })) || []; idx.unshift(ref); await env.ORDERS.put('cr:index', JSON.stringify(idx.slice(0, 1000)));
    return json({ ok: true, ref });
  }
  return null;
}
async function corrAdmin(req, env, path) {
  if (req.method === 'GET' && path === '/api/admin/corrections') {
    const idx = (await env.ORDERS.get('cr:index', { type: 'json' })) || [];
    return json({ items: (await Promise.all(idx.slice(0, 200).map(r => env.ORDERS.get('cr:' + r, { type: 'json' })))).filter(Boolean) });
  }
  if (req.method === 'POST' && path === '/api/admin/corrections/update') {
    const b = await req.json().catch(() => ({})), ref = clean(b.ref, 30).toUpperCase(), c = await env.ORDERS.get('cr:' + ref, { type: 'json' });
    if (!c) return json({ message: 'Not found.' }, 404);
    const day = new Date().toISOString().slice(0, 10), st = CR_ST[b.status] ? b.status : c.status, note = clean(b.note, 300);
    if (st !== c.status || note) c.history.push({ date: day, status: st, note });
    c.status = st; c.summary = clean(b.summary, 500); c.to = clean(b.to, 12);
    if (st === 'verified' && !c.corrected) c.corrected = day;
    if (st === 'verified' && c.to && c.page) {   // a verified change raises that page's data version
      const over = (await env.ORDERS.get('cr:datasets', { type: 'json' })) || {}; over[c.page] = { v: c.to, date: day };
      await env.ORDERS.put('cr:datasets', JSON.stringify(over));
    }
    await env.ORDERS.put('cr:' + ref, JSON.stringify(c));
    return json({ message: `${ref} saved.` });
  }
  if (req.method === 'GET' && path === '/api/admin/corrections/datasets') return json({ datasets: await crDatasets(env, { waitUntil() {} }) });
  if (req.method === 'POST' && path === '/api/admin/corrections/datasets') {
    const b = await req.json().catch(() => ({})), k = clean(b.key, 40), v = clean(b.v, 12), date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : new Date().toISOString().slice(0, 10);
    if (!k || !v) return json({ message: 'Choose a page and enter a version.' }, 400);
    const over = (await env.ORDERS.get('cr:datasets', { type: 'json' })) || {}; over[k] = { v, date };
    await env.ORDERS.put('cr:datasets', JSON.stringify(over));
    return json({ message: `${k} is now v${v} (${date}).` });
  }
  if (req.method === 'POST' && path === '/api/admin/corrections/delete') {
    const b = await req.json().catch(() => ({})), ref = clean(b.ref, 30).toUpperCase();
    await env.ORDERS.delete('cr:' + ref);
    const idx = ((await env.ORDERS.get('cr:index', { type: 'json' })) || []).filter(r => r !== ref); await env.ORDERS.put('cr:index', JSON.stringify(idx));
    return json({ message: `${ref} deleted.` });
  }
  return null;
}

// ---------- industry news: headlines from publisher RSS/Atom feeds (headline, source, date, link only) ----------
const NEWS_FEEDS = [
  { n: 'ETEnergyWorld', u: 'https://energy.economictimes.indiatimes.com/rss/oil-and-gas', r: 'in', tp: 'og' },
  { n: 'ETEnergyWorld', u: 'https://energy.economictimes.indiatimes.com/rss/power', r: 'in', tp: 'pw' },
  { n: 'ETEnergyWorld', u: 'https://energy.economictimes.indiatimes.com/rss/renewable', r: 'in', tp: 'pw' },
  { n: 'pv magazine India', u: 'https://www.pv-magazine-india.com/feed/', r: 'in', tp: 'pw' },
  { n: 'Offshore Energy', u: 'https://www.offshore-energy.biz/feed/', r: '', tp: 'og' },
  { n: 'offshoreWIND.biz', u: 'https://www.offshorewind.biz/feed/', r: '', tp: 'pw' },
  { n: 'Offshore Technology', u: 'https://www.offshore-technology.com/feed/', r: '', tp: 'og' },
  { n: 'Power Technology', u: 'https://www.power-technology.com/feed/', r: '', tp: 'pw' },
  { n: 'Water Technology', u: 'https://www.water-technology.net/feed/', r: '', tp: 'wt' },
  { n: 'Smart Water Magazine', u: 'https://smartwatermagazine.com/rss.xml', r: '', tp: 'wt' },
  { n: 'Rigzone', u: 'https://www.rigzone.com/news/rss/rigzone_latest.aspx', r: '', tp: 'og' },
  { n: 'pv magazine', u: 'https://www.pv-magazine.com/feed/', r: '', tp: 'pw' },
  { n: 'Projects · Middle East', u: 'https://news.google.com/rss/search?q=%28EPC%20OR%20contract%20OR%20tender%20OR%20awarded%20OR%20FID%29%20%28oil%20OR%20gas%20OR%20LNG%20OR%20refinery%20OR%20petrochemical%20OR%20power%20OR%20desalination%29%20%28Saudi%20OR%20UAE%20OR%20Qatar%20OR%20Oman%20OR%20Kuwait%20OR%20Bahrain%29%20when%3A7d&hl=en-IN&gl=IN&ceid=IN:en', r: 'me', tp: '', gn: 1 },
  { n: 'Projects · India', u: 'https://news.google.com/rss/search?q=%28tender%20OR%20bids%20OR%20%22EPC%20contract%22%20OR%20awarded%20OR%20LoA%29%20%28refinery%20OR%20pipeline%20OR%20%22power%20plant%22%20OR%20solar%20OR%20%22wind%22%20OR%20%22green%20hydrogen%22%20OR%20wastewater%20OR%20desalination%29%20India%20when%3A7d&hl=en-IN&gl=IN&ceid=IN:en', r: 'in', tp: '', gn: 1 },
  { n: 'Projects · Water', u: 'https://news.google.com/rss/search?q=%28%22desalination%20plant%22%20OR%20%22wastewater%20treatment%20plant%22%20OR%20%22water%20treatment%20plant%22%20OR%20%22sewage%20treatment%20plant%22%29%20%28contract%20OR%20tender%20OR%20awarded%20OR%20construction%29%20when%3A7d&hl=en-IN&gl=IN&ceid=IN:en', r: '', tp: 'wt', gn: 1 },
  { n: 'Projects · Europe', u: 'https://news.google.com/rss/search?q=%28%22North%20Sea%22%20OR%20%22offshore%20wind%22%20OR%20hydrogen%20OR%20LNG%29%20%28contract%20OR%20FID%20OR%20awarded%20OR%20tender%29%20Europe%20when%3A7d&hl=en-GB&gl=GB&ceid=GB:en', r: 'eu', tp: '', gn: 1 },
];
const NEWS_TOPICS = { og: 'Oil & gas', pw: 'Power & renewables', wt: 'Water', td: 'Tenders & awards' };
const NEWS_REGIONS = { in: 'India', me: 'Middle East', eu: 'Europe & UK', gl: 'Global' };
const NEWS_BATCH = 4, NEWS_DAYS = 14, NEWS_MAX = 900, NEWS_STALE = 3 * 3600e3;
const NW_TOPIC = {
  td: /\b(tenders?|bids?|bidding|bidders?|rfq|rfp|eoi|expression of interest|contracts?|awards?|awarded|wins?|won|secures?|bags?|selects?|picks?|lands?|epci?|feed|fid|final investment decision|loi|letter of intent|construction (?:begins|starts|starting)|groundbreaking|commission(?:s|ed|ing)?|breaks ground|financial close|enters construction|construction contract|starts? construction|tendering)\b/i,
  wt: /\b(water|desalinat\w*|wastewater|sewage|sewerage|effluent|stps?|etps?|reverse osmosis|ro plant|zld|zero liquid|sludge|potable|irrigation|reuse|utilit(?:y|ies) water|membranes?|ultrafiltration|water treatment)\b/i,
  pw: /\b(power|solar|wind|turbines?|hydrogen|ammonia|nuclear|smr|batter(?:y|ies)|bess|storage|grid|transmission|substation|renewables?|photovoltaic|pv|hydro(?:power|electric)?|geothermal|electricity|mw|gw|gwh|ccgt|thermal plant|coal plant|electroly[sz]er|e-?fuels?|biomass|biogas|cbg)\b/i,
  og: /\b(oil|gas|lng|lpg|crude|refiner(?:y|ies)|petrochem\w*|pipelines?|upstream|downstream|offshore (?:oil|gas|field|platform)|fpsos?|drilling|rigs?|oilfields?|gas ?fields?|reservoir|aramco|adnoc|qatarenergy|ongc|iocl?|indian oil|bpcl|hpcl|gail|reliance|shell|bp|exxon\w*|chevron|totalenergies|equinor|petronas|eni|cracker|ethylene|polymer|fertili[sz]er|urea|methanol|ccs|ccus|carbon capture|subsea|topsides|platforms?)\b/i,
};
const NW_REGION = [
  ['in', /\b(india|indian|ongc|iocl?|bpcl|hpcl|gail|ntpc|nhpc|seci|ntpc|adani|tata power|reliance|l&t|larsen|bhel|crore|lakh|gujarat|maharashtra|rajasthan|karnataka|tamil nadu|andhra|telangana|odisha|kerala|assam|delhi|mumbai|chennai|bengaluru|kolkata|hyderabad|madhya pradesh|uttar pradesh|punjab|haryana|bihar|jharkhand|chhattisgarh|mnre|cea)\b/i],
  ['me', /\b(uae|emirates|abu dhabi|dubai|sharjah|saudi|ksa|riyadh|jeddah|neom|jubail|yanbu|ras tanura|ras al[- ]khair|khurais|jafurah|qatar|doha|ras laffan|mesaieed|oman|muscat|duqm|sohar|salalah|ruwais|das island|fujairah|habshan|kuwait|bahrain|iraq|basra|kurdistan|iran|jordan|egypt|aramco|adnoc|qatarenergy|kpc|koc|knpc|pdo|oq|bapco|sabic|acwa|masdar|ewec|dewa|sec\b|middle east|gcc|gulf|mena)\b/i],
  ['eu', /\b(uk|u\.k\.|britain|british|england|scotland|wales|north sea|norway|norwegian|equinor|denmark|danish|ørsted|orsted|germany|german|netherlands|dutch|belgium|france|french|spain|spanish|portugal|italy|italian|poland|polish|ireland|irish|sweden|finland|baltic|europe|european|eu\b)\b/i],
];
const NW_SKIP = /\b(sensex|nifty|share price|shares? (?:rise|fall|jump|slip|surge|gain|drop)|stocks? to (?:buy|watch)|target price|buy or sell|ipo|dividend|horoscope|webinar|podcast|sponsored)\b/i;

async function newsFeeds(env) { const v = await env.ORDERS.get('news:feeds', { type: 'json' }); return Array.isArray(v) && v.length ? v : NEWS_FEEDS; }
async function newsStatus(env) { return (await env.ORDERS.get('news:status', { type: 'json' })) || { feeds: {} }; }

function nwTag(s, re) { const m = s.match(re); return m ? m[1] : ''; }
function nwText(s) { s = String(s || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1'); return plain(s, 400); }
function parseFeed(xml) {
  const out = [], items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  for (const it of items.slice(0, 60)) {
    const t = nwText(nwTag(it, /<title[^>]*>([\s\S]*?)<\/title>/i));
    let u = nwText(nwTag(it, /<link[^>]*>([\s\S]*?)<\/link>/i));
    if (!u) u = (it.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)/i) || it.match(/<link[^>]*href=["']([^"']+)/i) || [])[1] || '';
    if (!u) { const g = nwText(nwTag(it, /<guid[^>]*>([\s\S]*?)<\/guid>/i)); if (/^https?:/.test(g)) u = g; }
    const ds = nwText(nwTag(it, /<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || nwTag(it, /<published[^>]*>([\s\S]*?)<\/published>/i) || nwTag(it, /<updated[^>]*>([\s\S]*?)<\/updated>/i) || nwTag(it, /<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i));
    const desc = nwText(nwTag(it, /<description[^>]*>([\s\S]*?)<\/description>/i) || nwTag(it, /<summary[^>]*>([\s\S]*?)<\/summary>/i)).slice(0, 300);
    const src = nwText(nwTag(it, /<source[^>]*>([\s\S]*?)<\/source>/i));
    let tt = t; if (src && tt.endsWith(' - ' + src)) tt = tt.slice(0, -(src.length + 3));
    out.push({ t: clean(tt, 220), u: safeUrl(decodeEnt(u.trim())), d: Date.parse(ds) || 0, x: desc, src: clean(src, 60) });
  }
  return out;
}
function classify(it, f) {
  const s = it.t + ' ' + it.x, tp = [];
  for (const k of ['og', 'pw', 'wt']) if (NW_TOPIC[k].test(s)) tp.push(k);
  if (!tp.length && f.tp) tp.push(f.tp);
  if (NW_TOPIC.td.test(it.t)) tp.push('td');
  // Gulf and European project news often names Indian contractors, so a Gulf or European match wins over India unless the feed itself is regional.
  const hits = txt => NW_REGION.filter(([, re]) => re.test(txt)).map(([k]) => k);
  let m = hits(it.t); if (!m.length) m = hits(it.x);
  let r = !m.length ? (f.r || 'gl') : m.includes(f.r) ? f.r : ['me', 'eu', 'in'].find(k => m.includes(k));
  return { tp, r };
}
const nid = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');

// One batch: fetch NEWS_BATCH feeds (round robin), merge new headlines into one KV list.
async function runNews(env, all) {
  if (!all) { if (await env.ORDERS.get('news:lock')) return newsStatus(env); await env.ORDERS.put('news:lock', '1', { expirationTtl: 60 }); }
  const feeds = await newsFeeds(env), st = await newsStatus(env);
  st.feeds ||= {};
  const start = (st.cursor || 0) % feeds.length, pick = all ? feeds.map((f, i) => i) : Array.from({ length: Math.min(NEWS_BATCH, feeds.length) }, (_, i) => (start + i) % feeds.length);
  st.cursor = (start + pick.length) % feeds.length;
  const got = [];
  await Promise.all(pick.map(async i => {
    const f = feeds[i], fs = st.feeds[f.u] = { n: f.n, at: Date.now() };
    try {
      const r = await fetch(f.u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; PipeRefNews/1.0; +https://piperef.net/industry-news.html)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' }, cf: { cacheTtl: 900 } });
      if (!r.ok) { fs.err = r.status === 429 ? 'HTTP 429: the site is limiting requests; it will be retried automatically' : r.status === 403 ? 'HTTP 403: the site blocks automatic readers; replace or remove this feed' : `HTTP ${r.status}`; return; }
      const xml = (await r.text()).slice(0, 1.5e6), list = parseFeed(xml);
      if (!list.length) { fs.err = 'No items found (not an RSS/Atom feed?)'; return; }
      let n = 0;
      for (const it of list) {
        if (!it.t || !it.u || NW_SKIP.test(it.t)) continue;
        const { tp, r: rg } = classify(it, f);
        if (!tp.length) continue;
        got.push({ t: it.t, u: it.u, s: it.src || clean(f.n, 60), d: it.d && it.d < Date.now() + 864e5 ? it.d : Date.now(), tp, r: rg }); n++;
      }
      fs.n = n; fs.ok = 1;
    } catch (e) { fs.err = String(e.message || e).slice(0, 100); }
  }));
  const list = (await env.ORDERS.get('news:items', { type: 'json' })) || [];
  const have = new Set(list.map(x => x.id)), titles = new Set(list.map(x => x.t.toLowerCase().replace(/\W+/g, ' ').trim()));
  let added = 0;
  for (const it of got) {
    const id = await nid(it.u), tk = it.t.toLowerCase().replace(/\W+/g, ' ').trim();
    if (have.has(id) || titles.has(tk)) continue;
    have.add(id); titles.add(tk); list.push({ id, ...it, f: Date.now() }); added++;
  }
  const cut = Date.now() - NEWS_DAYS * 864e5;
  const keep = list.filter(x => x.d > cut).sort((a, b) => b.d - a.d).slice(0, NEWS_MAX);
  st.lastRun = Date.now(); st.added = added; st.total = keep.length;
  await env.ORDERS.put('news:items', JSON.stringify(keep));
  await env.ORDERS.put('news:status', JSON.stringify(st));
  if (added) await env.ORDERS.put('news:ver', String(Date.now()));
  return st;
}

async function newsFeed(env, ctx) {
  const st = await newsStatus(env);
  if (!st.lastRun || Date.now() - st.lastRun > NEWS_STALE) ctx.waitUntil(runNews(env).catch(() => {}));
  const items = (await env.ORDERS.get('news:items', { type: 'json' })) || [], hide = new Set((await env.ORDERS.get('news:hide', { type: 'json' })) || []);
  const manual = (await env.ORDERS.get('news:manual', { type: 'json' })) || [];
  const all = [...manual, ...items.filter(x => !hide.has(x.id))].map(({ id, t, u, s, d, tp, r, pin }) => ({ id, t, u, s, d, tp, r, ...(pin ? { pin: 1 } : {}) }));
  return JSON.stringify({ updated: st.lastRun || null, topics: NEWS_TOPICS, regions: NEWS_REGIONS, items: all });
}

async function newsAdmin(req, env, path) {
  if (req.method === 'GET' && path === '/api/admin/news') {
    const st = await newsStatus(env), feeds = await newsFeeds(env), items = (await env.ORDERS.get('news:items', { type: 'json' })) || [];
    return json({ status: { lastRun: st.lastRun, added: st.added, total: st.total }, feeds: feeds.map(f => ({ ...f, st: st.feeds?.[f.u] || null })), items: items.slice(0, 200), hide: (await env.ORDERS.get('news:hide', { type: 'json' })) || [], manual: (await env.ORDERS.get('news:manual', { type: 'json' })) || [], topics: NEWS_TOPICS, regions: NEWS_REGIONS });
  }
  if (req.method === 'POST' && path === '/api/admin/news/run') { const st = await runNews(env, true); return json({ message: `Checked all feeds. ${st.added} new headlines, ${st.total} in total.` }); }
  if (req.method === 'POST' && path === '/api/admin/news/feeds') {
    const b = await req.json().catch(() => ({}));
    if (b.reset) { await env.ORDERS.delete('news:feeds'); return json({ message: 'Feed list reset to the defaults.' }); }
    const feeds = (Array.isArray(b.feeds) ? b.feeds : []).map(f => ({ n: clean(f.n, 60), u: safeUrl(clean(f.u, 400)), r: NEWS_REGIONS[f.r] ? f.r : '', tp: NEWS_TOPICS[f.tp] ? f.tp : '' })).filter(f => f.n && f.u).slice(0, 40);
    if (!feeds.length) return json({ message: 'Add at least one feed with a name and an https:// address.' }, 400);
    await env.ORDERS.put('news:feeds', JSON.stringify(feeds)); return json({ message: `Saved ${feeds.length} feeds.` });
  }
  if (req.method === 'POST' && path === '/api/admin/news/post') {
    const b = await req.json().catch(() => ({})), t = clean(b.t, 220), u = safeUrl(clean(b.u, 600)), s = clean(b.s, 60) || 'Pipe Ref';
    const tp = (Array.isArray(b.tp) ? b.tp : []).filter(k => NEWS_TOPICS[k]);
    if (!t || !u || !tp.length) return json({ message: 'Enter a headline, a link starting with https:// and at least one topic.' }, 400);
    const manual = (await env.ORDERS.get('news:manual', { type: 'json' })) || [];
    manual.unshift({ id: 'm' + Date.now().toString(36), t, u, s, d: Date.now(), tp, r: NEWS_REGIONS[b.r] ? b.r : 'gl', pin: b.pin ? 1 : 0 });
    await env.ORDERS.put('news:manual', JSON.stringify(manual.slice(0, 50))); await env.ORDERS.put('news:ver', String(Date.now()));
    return json({ message: 'Posted.' });
  }
  const m = path.match(/^\/api\/admin\/news\/(hide|unhide|delete)$/);
  if (req.method === 'POST' && m) {
    const b = await req.json().catch(() => ({})), id = clean(b.id, 30);
    if (m[1] === 'delete') { const manual = ((await env.ORDERS.get('news:manual', { type: 'json' })) || []).filter(x => x.id !== id); await env.ORDERS.put('news:manual', JSON.stringify(manual)); }
    else { let hide = (await env.ORDERS.get('news:hide', { type: 'json' })) || []; hide = m[1] === 'hide' ? [...new Set([id, ...hide])].slice(0, 3000) : hide.filter(x => x !== id); await env.ORDERS.put('news:hide', JSON.stringify(hide)); }
    await env.ORDERS.put('news:ver', String(Date.now()));
    return json({ message: m[1] === 'hide' ? 'Hidden from the site.' : m[1] === 'unhide' ? 'Shown again.' : 'Deleted.' });
  }
  return null;
}

// ---------- Pipe Ref Pro: Razorpay one-off payments for 30 or 365 days, a Pro key per email, gated downloads ----------
const PRO_PLANS = { m: { name: 'Pro · 1 month', days: 30, inr: 199 }, y: { name: 'Pro · 1 year', days: 365, inr: 1499 } };
const PRO_LINK_MIN = 15;
const proKeyNew = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(16)); let s = ''; for (let i = 0; i < 16; i++) { s += A[b[i] % A.length]; if (i % 4 === 3 && i < 15) s += '-'; } return 'PR-' + s; };
const proKeyOk = k => /^PR-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(k || '');
const proGet = async (env, k) => proKeyOk(k) ? env.ORDERS.get('pk:' + k, { type: 'json' }) : null;
const proPut = (env, r) => env.ORDERS.put('pk:' + r.key, JSON.stringify(r), { metadata: { e: r.email, x: r.exp, p: r.plan } });
const proPublic = r => ({ key: r.key, plan: r.plan, exp: r.exp, active: !r.revoked && r.exp > Date.now(), email: r.email.replace(/^(.{2}).*(@.*)$/, '$1…$2') });

// Activate or extend Pro for the order's email. Renewing before expiry adds to the remaining time.
async function proGrant(env, o, days) {
  const email = o.email.toLowerCase(), plan = PRO_PLANS[o.plan] || PRO_PLANS.m, d = days || plan.days;
  let key = await env.ORDERS.get('pe:' + email), r = key ? await proGet(env, key) : null;
  if (!r) { key = proKeyNew(); r = { key, email, name: o.name, plan: o.plan, exp: 0, created: Date.now(), orders: [] }; await env.ORDERS.put('pe:' + email, key); }
  r.exp = Math.max(Date.now(), r.exp || 0) + d * 864e5; r.plan = o.plan || r.plan; r.revoked = false; r.name = o.name || r.name;
  if (o.id) r.orders = [...(r.orders || []), o.id].slice(-50);
  await proPut(env, r); return r;
}
async function proMail(env, r) {
  if (!env.RESEND_API_KEY || !r) return false;
  const till = new Date(r.exp).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.55;color:#0F1B2D;max-width:520px">
    <h2 style="margin:0 0 12px">Your Pipe Ref Pro key</h2><p>Hello ${escH(r.name || '')},</p><p>Thank you for going Pro. Your key:</p>
    <p style="font:700 20px/1.3 monospace;letter-spacing:1px;background:#F1F5F9;border-radius:8px;padding:12px 14px;display:inline-block">${r.key}</p>
    <p>Pro is active until <b>${till}</b>. On a new device or browser, open <a href="https://piperef.net/pro.html">piperef.net/pro.html</a> and enter this key.</p>
    <p style="font-size:13px;color:#555">The key is for your own use. Pro does not renew automatically; you can extend it any time from the Pro page.<br>Questions: contact.piperef@gmail.com</p><p>Pipe Ref · piperef.net</p></div>`;
  const res = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Pipe Ref <books@piperef.net>', to: [r.email], subject: 'Your Pipe Ref Pro key', html }) });
  return res.ok;
}
const PRO_KNOWN = {
  'piperef-pro-wall-thickness-hydrotest-wei': ['Wall thickness, hydrotest and pipe weight', 'ASME B31.3 pressure design thickness with the lightest schedule that meets it, hydrotest pressure, and pipe weight per metre.', 'Excel calculators'],
  'piperef-pro-line-sizing-npsh-erosion': ['Line sizing, NPSH and erosional velocity', 'Darcy–Weisbach pressure drop, NPSH available and margin, and API RP 14E erosional velocity with mixture density.', 'Excel calculators'],
  'piperef-pro-support-span-offshore-loads': ['Support span and offshore support loads', 'Span from stress and sag, the B31.1 span table, and support loads from vessel motions, heel, wind and blast drag.', 'Excel calculators'],
  'piperef-pro-bolt-torque-insulation': ['Flange bolt torque and insulation', 'Bolt load and torque from target stress and nut factor; heat loss and surface temperature for standard insulation thicknesses.', 'Excel calculators'],
  'piperef-pro-cut-length-shoe-spool': ['Cut length and shoe spool length', 'Cut list with B16.9 and B16.5 take-outs and weld gaps, and the approximate spool length to fit a pipe shoe.', 'Excel calculators'],
  'piperef-pro-expansion-loop': ['Expansion loop sizing', 'Thermal growth between anchors and U-loop or L-bend leg length by the guided cantilever method.', 'Excel calculators'],
  'piperef-pro-branch-reinforcement': ['Branch reinforcement (B31.3 304.3.3)', 'Area replacement check for a welded branch with an optional reinforcing pad.', 'Excel calculators'],
  'piperef-pro-flange-joint-stud-bolts': ['Flange joint and stud bolts', 'Bolting, stud length and bolt spacing for any B16.5 weld neck joint, with a full stud length table.', 'Excel calculators'],
  'piperef-pro-mto': ['Material take-off (MTO)', 'Line-by-line take-off with a bill of material by size: pipe, fittings, flanges, gaskets, stud bolts and welds.', 'Excel calculators'],
  'piperef-pro-pipe-rack-spacing': ['Pipe rack width, spacing and loads', 'Line spacing with flanges and insulation, tier width with spare, and operating loads on the beam.', 'Excel calculators'],
  'piperef-pro-elbow-nozzle': ['Elbow nozzle geometry', 'Bend tangent, arc and developed length, pipe to order and end offsets for a bent nozzle.', 'Excel calculators'],
  'piperef-pro-pid-piping-symbols': ['P&ID and piping symbol library (DXF)', '56 blocks: valves, line items, instrument bubbles with tag attributes, equipment and isometric markers. Open in AutoCAD and save as DWG.', 'CAD symbols'] };
async function proFiles(env) { return (await env.ORDERS.get('pf:list', { type: 'json' })) || []; }

async function proRoute(req, env, ctx, path, url, origin) {
  const ipLimit = async (tag, max) => { const ip = req.headers.get('CF-Connecting-IP') || '-', k = `r:${tag}:${new Date().toISOString().slice(0, 10)}:${ip}`, n = +(await env.ORDERS.get(k) || 0); if (n >= max) return true; await env.ORDERS.put(k, String(n + 1), { expirationTtl: 172800 }); return false; };
  const body = async () => { try { return await req.json(); } catch { return null; } };
  if (req.method === 'GET' && path === '/api/pro/plans') {
    const files = (await proFiles(env)).map(({ id, title, desc, grp, size, name }) => ({ id, title, desc, grp, size, name }));
    return json({ plans: Object.entries(PRO_PLANS).map(([id, p]) => ({ id, ...p })), files }, 200, { 'cache-control': 'public, max-age=120', 'Access-Control-Allow-Origin': '*' });
  }
  if (req.method === 'POST' && path === '/api/pro/order') {
    const b = await body(); if (!b) return json({ message: 'Bad request.' }, 400);
    const plan = PRO_PLANS[b.plan] ? b.plan : null, name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase();
    if (!plan) return json({ message: 'Choose a plan.' }, 400);
    if (!name || !validEmail(email)) return json({ message: 'Enter your name and a valid email.' }, 400);
    if (await ipLimit('pro', 20)) return json({ message: 'Too many attempts today. Try again tomorrow.' }, 429);
    let amount = PRO_PLANS[plan].inr * 100; if (env.TEST_INR_PAISE) amount = +env.TEST_INR_PAISE;
    const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${env.RZP_KEY_ID}:${env.RZP_KEY_SECRET}`), 'content-type': 'application/json' },
      body: JSON.stringify({ amount, currency: 'INR', receipt: 'pro-' + Date.now().toString(36), notes: { kind: 'pro', plan, name, email } }) });
    if (!r.ok) { const er = await r.json().catch(() => ({})); return json({ message: `Payment could not be started (Razorpay: ${er?.error?.description || 'HTTP ' + r.status}). Please try again later.` }, 502); }
    const ro = await r.json();
    await putOrder(env, { id: ro.id, kind: 'pro', plan, book: 'pro', title: PRO_PLANS[plan].name, name, email, cur: 'INR', amount, status: 'created', created: Date.now() });
    return json({ key: env.RZP_KEY_ID, order_id: ro.id, amount, currency: 'INR', title: PRO_PLANS[plan].name });
  }
  if (req.method === 'POST' && path === '/api/pro/verify') {
    const b = await body(); if (!b) return json({ message: 'Bad request.' }, 400);
    const oid = clean(b.order_id, 40), pid = clean(b.payment_id, 40), sig = clean(b.signature, 80);
    if (!same(await hmac(env.RZP_KEY_SECRET, `${oid}|${pid}`), sig)) return json({ message: 'Payment could not be verified. If money was taken, email contact.piperef@gmail.com with your payment ID.' }, 400);
    const o = await markPaid(env, oid, pid);
    if (!o || o.kind !== 'pro') return json({ message: 'Order not found.' }, 404);
    const r = await proGet(env, o.proKey || await env.ORDERS.get('pe:' + o.email.toLowerCase()));
    if (!r) return json({ message: 'Payment received but Pro could not be activated. Email contact.piperef@gmail.com with your payment ID.' }, 500);
    return json({ ...proPublic(r), key: r.key, mailed: !!o.mailed });
  }
  if (req.method === 'POST' && path === '/api/pro/check') {
    const b = await body(), k = clean(b?.key, 40).toUpperCase();
    if (await ipLimit('prochk', 200)) return json({ message: 'Too many checks today.' }, 429);
    const r = await proGet(env, k);
    if (!r) return json({ message: 'That Pro key was not found. Check it and try again.' }, 404);
    return json(proPublic(r));
  }
  if (req.method === 'POST' && path === '/api/pro/resend') {
    if (!origin || !ORIGINS.includes(origin)) return json({ message: 'Not allowed.' }, 403);
    const b = await body(), email = clean(b?.email, 120).toLowerCase();
    if (validEmail(email) && !(await ipLimit('prors', 5))) { const k = await env.ORDERS.get('pe:' + email); if (k) ctx.waitUntil(proGet(env, k).then(r => proMail(env, r))); }
    return json({ message: env.RESEND_API_KEY ? 'If that email has Pro, the key is on its way.' : 'Email is not set up yet. Write to contact.piperef@gmail.com and we will send your key.' });
  }
  if (req.method === 'POST' && path === '/api/pro/link') {
    const b = await body(), k = clean(b?.key, 40).toUpperCase(), f = clean(b?.f, 40);
    const r = await proGet(env, k);
    if (!r || r.revoked || r.exp < Date.now()) return json({ message: 'Pro is not active on this key.' }, 403);
    const file = (await proFiles(env)).find(x => x.id === f); if (!file) return json({ message: 'File not found.' }, 404);
    if (await ipLimit('prodl:' + k, 150)) return json({ message: 'Daily download limit reached. Try again tomorrow.' }, 429);
    const exp = Date.now() + PRO_LINK_MIN * 6e4, p = `${f}.${exp}.${k}`;
    return json({ url: `${SHOP}/api/pro/dl?t=${encodeURIComponent(p)}.${(await hmac(env.DL_SECRET, p)).slice(0, 32)}` });
  }
  if (req.method === 'GET' && path === '/api/pro/dl') {
    const t = url.searchParams.get('t') || '', i = t.lastIndexOf('.'), p = t.slice(0, i), sig = t.slice(i + 1), [f, exp] = p.split('.');
    if (!p || !same((await hmac(env.DL_SECRET, p)).slice(0, 32), sig)) return new Response('This download link is not valid.', { status: 400 });
    if (Date.now() > +exp) return new Response('This download link has expired. Start the download again from piperef.net/pro.html.', { status: 410 });
    const file = (await proFiles(env)).find(x => x.id === f), data = file && await env.ORDERS.get('pf:' + f, { type: 'stream' });
    if (!data) return new Response('File not available.', { status: 404 });
    return new Response(data, { headers: { 'content-type': file.type || 'application/octet-stream', 'content-disposition': `attachment; filename="${file.name}"`, 'cache-control': 'private, no-store' } });
  }
  return null;
}

async function proAdmin(req, env, path) {
  if (req.method === 'GET' && path === '/api/admin/pro') {
    const list = await env.ORDERS.list({ prefix: 'pk:', limit: 1000 });
    const keys = list.keys.map(k => ({ key: k.name.slice(3), email: k.metadata?.e, exp: k.metadata?.x, plan: k.metadata?.p })).sort((a, b) => (b.exp || 0) - (a.exp || 0));
    return json({ keys, files: await proFiles(env), plans: PRO_PLANS, mail: !!env.RESEND_API_KEY });
  }
  if (req.method === 'POST' && path === '/api/admin/pro/grant') {
    const b = await req.json().catch(() => ({})), email = clean(b.email, 120).toLowerCase(), days = Math.max(1, Math.min(3650, +b.days || 0));
    if (!validEmail(email) || !days) return json({ message: 'Enter an email and the number of days.' }, 400);
    const r = await proGrant(env, { email, name: clean(b.name, 80), plan: days >= 300 ? 'y' : 'm' }, days);
    let mailed = false; if (b.mail) mailed = await proMail(env, r);
    return json({ message: `Pro active for ${email} until ${new Date(r.exp).toLocaleDateString('en-GB')}. Key ${r.key}${mailed ? ' (emailed)' : ''}.` });
  }
  if (req.method === 'POST' && path === '/api/admin/pro/revoke') {
    const b = await req.json().catch(() => ({})), r = await proGet(env, clean(b.key, 40));
    if (!r) return json({ message: 'Key not found.' }, 404);
    r.revoked = !b.undo; await proPut(env, r); return json({ message: r.revoked ? 'Key revoked.' : 'Key restored.' });
  }
  if (req.method === 'POST' && path === '/api/admin/pro/mail') {
    const b = await req.json().catch(() => ({})), r = await proGet(env, clean(b.key, 40));
    if (!r) return json({ message: 'Key not found.' }, 404);
    return json({ message: (await proMail(env, r)) ? 'Key emailed.' : 'Email could not be sent (is RESEND_API_KEY set?).' });
  }
  if (req.method === 'POST' && path === '/api/admin/pro/files') {
    const fd = await req.formData(), file = fd.get('file');
    if (!file || typeof file === 'string') return json({ message: 'Choose a file.' }, 400);
    if (file.size > 24e6) return json({ message: 'Files must be under 24 MB.' }, 400);
    const name = clean(file.name, 120).replace(/[^\w.\- ]/g, '_'), id = clean(fd.get('id'), 40).toLowerCase().replace(/[^a-z0-9-]/g, '') || name.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    await env.ORDERS.put('pf:' + id, await file.arrayBuffer());
    const list = (await proFiles(env)).filter(x => x.id !== id);
    const kn = PRO_KNOWN[id] || [];
    list.push({ id, name, title: clean(fd.get('title'), 120) || kn[0] || name, desc: clean(fd.get('desc'), 400) || kn[1] || '', grp: clean(fd.get('grp'), 40) || kn[2] || 'Downloads', size: file.size, type: file.type || 'application/octet-stream', updated: Date.now() });
    await env.ORDERS.put('pf:list', JSON.stringify(list)); return json({ message: `Uploaded ${name}.` });
  }
  const m = path.match(/^\/api\/admin\/pro\/files\/([a-z0-9-]+)\/delete$/);
  if (req.method === 'POST' && m) { await env.ORDERS.delete('pf:' + m[1]); await env.ORDERS.put('pf:list', JSON.stringify((await proFiles(env)).filter(x => x.id !== m[1]))); return json({ message: 'File deleted.' }); }
  return null;
}


export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(Promise.allSettled([runJobs(env), runNews(env)])); },
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname, origin = req.headers.get('Origin');
    CORS = origin && ORIGINS.includes(origin) ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' } });

    // ---------- public catalog ----------
    if (req.method === 'GET' && path === '/api/books') {
      const cat = (await getCat(env)).filter(b => b.active).sort((a, b) => (a.sort || 0) - (b.sort || 0) || b.updated - a.updated);
      return json({ books: cat.map(publicBook) }, 200, { 'cache-control': 'public, max-age=60', 'Access-Control-Allow-Origin': '*' });
    }
    let m = path.match(/^\/api\/books\/([a-z0-9-]{1,40})\/(cover|preview)$/);
    if (req.method === 'GET' && m) {
      const v = await env.ORDERS.getWithMetadata(`b:${m[1]}:${m[2] === 'cover' ? 'cover' : 'prev'}`, { type: 'stream' });
      if (!v.value) return new Response('not found', { status: 404 });
      const ct = m[2] === 'cover' ? (v.metadata?.ct || 'image/webp') : 'application/pdf';
      return new Response(v.value, { headers: { 'content-type': ct, 'cache-control': 'public, max-age=86400', 'Access-Control-Allow-Origin': '*', ...(m[2] === 'preview' ? { 'content-disposition': `inline; filename="${m[1]}-preview.pdf"` } : {}) } });
    }
    if (req.method === 'GET' && path === '/api/jobs') {
      const cc = (url.searchParams.get('c') || 'all').toLowerCase().slice(0, 3), days = Math.max(1, Math.min(JOB_DAYS, parseInt(url.searchParams.get('days'), 10) || JOB_DAYS));
      const ver = await env.ORDERS.get('jobs:ver') || '0', ck = new Request(`${SHOP}/api/jobs?c=${cc}&days=${days}&v=${ver}`), cache = caches.default;
      let r = await cache.match(ck);
      if (!r) { r = new Response(await jobsFeed(env, cc, days), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=900' } }); ctx.waitUntil(cache.put(ck, r.clone())); }
      return new Response(r.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } });
    }
    if (req.method === 'GET' && path === '/api/news') {
      const ver = await env.ORDERS.get('news:ver') || '0', ck = new Request(`${SHOP}/api/news?v=${ver}`), cache = caches.default;
      let r = await cache.match(ck);
      if (!r) { r = new Response(await newsFeed(env, ctx), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' } }); ctx.waitUntil(cache.put(ck, r.clone())); }
      else { const st = await newsStatus(env); if (!st.lastRun || Date.now() - st.lastRun > NEWS_STALE) ctx.waitUntil(runNews(env).catch(() => {})); }
      return new Response(r.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'Access-Control-Allow-Origin': '*' } });
    }
    if (path === '/api/log' || path === '/api/versions' || path.startsWith('/api/corrections')) { const r = await corrRoutes(req, env, ctx, path); if (r) return r; }
    if (path === '/api/chat' || path.startsWith('/api/chat/') || path === '/api/stories') { const r = await forumRoutes(req, env, ctx, path, url); if (r) return r; }
    if (req.method === 'GET' && path === '/api/book/status') return json({ ok: !!(env.RZP_KEY_ID && env.RZP_KEY_SECRET && env.ORDERS && env.DL_SECRET), test: !!env.TEST_INR_PAISE });

    // ---------- buying ----------
    if (req.method === 'POST' && path === '/api/book/order') {
      if (!origin || !ORIGINS.includes(origin)) return json({ message: 'Not allowed.' }, 403);
      let b; try { b = await req.json(); } catch { return json({ message: 'Bad request.' }, 400); }
      const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), cur = b.cur === 'USD' ? 'USD' : 'INR';
      const book = (await getCat(env)).find(x => x.id === b.book && x.active);
      if (!book) return json({ message: 'This book is not available.' }, 404);
      if (!name || !validEmail(email)) return json({ message: 'Enter your name and a valid email.' }, 400);
      const ip = req.headers.get('CF-Connecting-IP') || '-', rk = `r:${new Date().toISOString().slice(0, 10)}:${ip}`;
      const n = +(await env.ORDERS.get(rk) || 0); if (n >= 20) return json({ message: 'Too many attempts today. Try again tomorrow.' }, 429);
      await env.ORDERS.put(rk, String(n + 1), { expirationTtl: 172800 });
      let amount = Math.round((cur === 'USD' ? book.usd : book.inr) * 100);
      if (cur === 'INR' && env.TEST_INR_PAISE) amount = +env.TEST_INR_PAISE;
      if (!(amount >= 100)) return json({ message: 'This price is not set yet.' }, 400);
      const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${env.RZP_KEY_ID}:${env.RZP_KEY_SECRET}`), 'content-type': 'application/json' },
        body: JSON.stringify({ amount, currency: cur, receipt: 'bk-' + Date.now().toString(36), notes: { book: book.id, title: book.title.slice(0, 200), name, email } }) });
      if (!r.ok) {
        const er = await r.json().catch(() => ({}));
        const why = er?.error?.description || `HTTP ${r.status}`;
        console.log('Razorpay order failed', r.status, JSON.stringify(er));
        return json({ message: `Payment could not be started (Razorpay: ${why}). Please try again later.` }, 502);
      }
      const ro = await r.json();
      await putOrder(env, { id: ro.id, book: book.id, title: book.title, name, email, cur, amount, status: 'created', created: Date.now() });
      return json({ key: env.RZP_KEY_ID, order_id: ro.id, amount, currency: cur, title: book.title });
    }
    if (path.startsWith('/api/pro/')) { const r = await proRoute(req, env, ctx, path, url, origin); if (r) return r; }
    if (req.method === 'POST' && path === '/api/book/verify') {
      let b; try { b = await req.json(); } catch { return json({ message: 'Bad request.' }, 400); }
      const oid = clean(b.order_id, 40), pid = clean(b.payment_id, 40), sig = clean(b.signature, 80);
      if (!same(await hmac(env.RZP_KEY_SECRET, `${oid}|${pid}`), sig)) return json({ message: 'Payment could not be verified. If money was taken, email contact.piperef@gmail.com with your payment ID.' }, 400);
      const o = await markPaid(env, oid, pid);
      if (!o) return json({ message: 'Order not found.' }, 404);
      return json({ url: await linkFor(env, o), mailed: !!o.mailed, email: o.email, days: LINK_DAYS, max: MAX_DL, title: o.title });
    }
    if (req.method === 'POST' && path === '/api/book/webhook') {
      const raw = await req.text(), sig = req.headers.get('X-Razorpay-Signature') || '';
      if (!env.RZP_WEBHOOK_SECRET || !same(await hmac(env.RZP_WEBHOOK_SECRET, raw), sig)) return new Response('bad signature', { status: 400 });
      let ev; try { ev = JSON.parse(raw); } catch { return new Response('bad json', { status: 400 }); }
      const pay = ev?.payload?.payment?.entity;
      if ((ev.event === 'payment.captured' || ev.event === 'order.paid') && pay?.order_id) await markPaid(env, pay.order_id, pay.id);
      return new Response('ok');
    }
    if (req.method === 'POST' && path === '/api/book/resend') {
      if (!origin || !ORIGINS.includes(origin)) return json({ message: 'Not allowed.' }, 403);
      let b; try { b = await req.json(); } catch { return json({ message: 'Bad request.' }, 400); }
      const email = clean(b.email, 120).toLowerCase();
      if (validEmail(email)) {
        const list = await env.ORDERS.list({ prefix: 'e:' + email + ':' });
        for (const k of list.keys.slice(-5)) { const o = await getOrder(env, k.name.split(':').pop()); if (o?.paidAt) ctx.waitUntil(sendMail(env, o)); }
      }
      return json({ message: 'If that email has a paid order, the download link is on its way.' });
    }
    if (req.method === 'GET' && path === '/api/book/dl') {
      const page = (msg, s = 400, back = 'https://piperef.net/books.html') => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pipe Ref</title><body style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;padding:0 16px;line-height:1.5"><h2>Pipe Ref books</h2><p>${msg}</p><p><a href="${back}">Back to Pipe Ref</a></p></body>`, { status: s, headers: { 'content-type': 'text/html; charset=utf-8' } });
      const parts = (url.searchParams.get('t') || '').split('.');
      if (parts.length !== 3) return page('This download link is not valid.');
      const [oid, exp, sig] = parts;
      if (!same((await hmac(env.DL_SECRET, `${oid}.${exp}`)).slice(0, 32), sig)) return page('This download link is not valid.');
      if (Date.now() > +exp) return page(`This link has expired. Use "Email my link again" on the books page, or email contact.piperef@gmail.com with order ${oid}.`, 410);
      const o = await getOrder(env, oid);
      if (!o?.paidAt) return page('No paid order was found for this link.', 404);
      if ((o.dl || 0) >= MAX_DL) return page(`This link has been used ${MAX_DL} times. Email contact.piperef@gmail.com with order ${oid} if you need another download.`, 429);
      const bid = o.book || 'book';
      const [pdf, map] = await Promise.all([env.ORDERS.get(`b:${bid}:pdf`, { type: 'stream' }), env.ORDERS.get(`b:${bid}:map`, { type: 'json' })]);
      if (!pdf || !map) return page('The file is not available right now. Please email contact.piperef@gmail.com with your order number.', 503);
      o.dl = (o.dl || 0) + 1; await putOrder(env, o);
      const tail = stampTail(map, `Licensed to ${o.name} <${o.email}>  |  Order ${o.id}  |  Personal copy, do not share`);
      const { readable, writable } = new TransformStream();
      ctx.waitUntil((async () => { await pdf.pipeTo(writable, { preventClose: true }); const w = writable.getWriter(); await w.write(tail); await w.close(); })());
      return new Response(readable, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${bid}-PipeRef.pdf"`, 'content-length': String(map.len + tail.length), 'cache-control': 'private, no-store' } });
    }

    // ---------- admin ----------
    if (path === '/admin' || path === '/admin/') return new Response(ADMIN_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' } });
    if (path.startsWith('/api/admin/')) {
      const a = await adminOK(req, env);
      if (a === 'off') return json({ message: 'Admin is switched off: add the ADMIN_KEY secret (20+ characters) to the Worker.' }, 403);
      if (a === 'locked') return json({ message: 'Too many wrong keys from this network today. Try again tomorrow.' }, 429);
      if (a === 'bad') return json({ message: 'Wrong admin key.' }, 403);
      if (req.method === 'GET' && path === '/api/admin/books') {
        const cat = await getCat(env);
        return json({ books: cat.sort((a, b) => (a.sort || 0) - (b.sort || 0)).map(b => ({ ...publicBook(b), active: b.active, sort: b.sort || 0, size: b.size })) });
      }
      if (req.method === 'POST' && path === '/api/admin/books') {
        const fd = await req.formData();
        let meta; try { meta = JSON.parse(fd.get('meta')); } catch { return json({ message: 'Bad book details.' }, 400); }
        const cat = await getCat(env);
        const title = clean(meta.title, 140);
        if (!title) return json({ message: 'Enter a title.' }, 400);
        let book = meta.id ? cat.find(b => b.id === meta.id) : null;
        const isNew = !book;
        if (isNew) { let id = slug(title), i = 2; while (cat.some(b => b.id === id)) id = `${slug(title).slice(0, 36)}-${i++}`; book = { id, created: Date.now() }; }
        const pdf = fd.get('pdf'), map = fd.get('map'), prev = fd.get('prev'), cover = fd.get('cover');
        if (isNew && (!pdf || !map || !prev)) return json({ message: 'Choose the book PDF.' }, 400);
        Object.assign(book, {
          title, kicker: clean(meta.kicker, 120), desc: clean(meta.desc, 3000),
          points: (meta.points || []).map(p => clean(p, 120)).filter(Boolean).slice(0, 12),
          contents: (meta.contents || []).map(c => [clean(c[0], 120), clean(c[1], 240)]).filter(c => c[0]).slice(0, 40),
          inr: money(meta.inr, 100000), mrp_inr: money(meta.mrp_inr, 100000), usd: money(meta.usd, 1000), mrp_usd: money(meta.mrp_usd, 1000),
          preview_pages: Math.max(1, Math.min(30, parseInt(meta.preview_pages, 10) || 10)), active: !!meta.active, sort: parseInt(meta.sort, 10) || 0, updated: Date.now(),
        });
        if (pdf && map && prev) {
          const pb = await pdf.arrayBuffer(), mt = await map.text();
          if (pb.byteLength > 24 * 1048576) return json({ message: 'The PDF is over 24 MB. Compress it and try again.' }, 400);
          let mj; try { mj = JSON.parse(mt); } catch { return json({ message: 'Book preparation failed. Try again.' }, 400); }
          if (mj.len !== pb.byteLength) return json({ message: 'Book preparation failed (size mismatch). Try again.' }, 400);
          await env.ORDERS.put(`b:${book.id}:pdf`, pb); await env.ORDERS.put(`b:${book.id}:map`, mt);
          await env.ORDERS.put(`b:${book.id}:prev`, await prev.arrayBuffer());
          book.pages = mj.pages.length; book.size = pb.byteLength;
        }
        if (cover && cover.size) await env.ORDERS.put(`b:${book.id}:cover`, await cover.arrayBuffer(), { metadata: { ct: cover.type || 'image/webp' } });
        if (isNew) cat.push(book);
        await putCat(env, cat);
        return json({ message: isNew ? 'Book added.' : 'Book updated.', book: { ...publicBook(book), active: book.active, sort: book.sort, size: book.size } });
      }
      m = path.match(/^\/api\/admin\/books\/([a-z0-9-]{1,40})\/delete$/);
      if (req.method === 'POST' && m) {
        const cat = await getCat(env), i = cat.findIndex(b => b.id === m[1]);
        if (i < 0) return json({ message: 'Not found.' }, 404);
        cat.splice(i, 1); await putCat(env, cat);
        await Promise.all(['pdf', 'map', 'prev', 'cover'].map(k => env.ORDERS.delete(`b:${m[1]}:${k}`)));
        return json({ message: 'Book deleted.' });
      }
      if (path.startsWith('/api/admin/corrections')) { const r = await corrAdmin(req, env, path); if (r) return r; }
      if (path.startsWith('/api/admin/forum') || path.startsWith('/api/admin/stories')) { const r = await forumAdmin(req, env, path); if (r) return r; }
      if (path.startsWith('/api/admin/pro')) { const r = await proAdmin(req, env, path); if (r) return r; }
      if (path.startsWith('/api/admin/news')) { const r = await newsAdmin(req, env, path); if (r) return r; }
      if (path.startsWith('/api/admin/jobs')) { const r = await jobsAdmin(req, env, path); if (r) return r; }
      if (req.method === 'GET' && path === '/api/admin/orders') {
        const ks = []; let cursor;
        do { const l = await env.ORDERS.list({ prefix: 'o:', cursor }); ks.push(...l.keys); cursor = l.list_complete ? null : l.cursor; } while (cursor && ks.length < 3000);
        const top = ks.filter(k => k.metadata).sort((a, b) => b.metadata.t - a.metadata.t).slice(0, 100);
        const orders = (await Promise.all(top.map(k => env.ORDERS.get(k.name, { type: 'json' })))).filter(Boolean)
          .map(o => ({ id: o.id, book: o.title || o.book, name: o.name, email: o.email, cur: o.cur, amount: o.amount, paid: !!o.paidAt, created: o.created, paidAt: o.paidAt, dl: o.dl || 0, mailed: !!o.mailed }));
        return json({ orders });
      }
      return json({ message: 'Not found.' }, 404);
    }
    return json({ error: 'not_found' }, 404);
  },
};
export { stampTail };

const ADMIN_HTML = "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\">\n<title>Pipe Ref admin</title>\n<style>\n:root{--ink:#0F1B2D;--muted:#5B6B7F;--rule:#DCE3EE;--bg:#F4F6FA;--card:#fff;--accent:#1D4ED8;--navy:#0B1F4D;--yel:#FACC15;--red:#B42318;--green:#1F8A4C}\n*{box-sizing:border-box;min-width:0}\nbody{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}\nheader{background:var(--navy);color:#fff;padding:14px max(4vw,16px);display:flex;align-items:center;gap:14px;flex-wrap:wrap}\nheader b{font-size:17px}header nav{display:flex;gap:6px;margin-left:auto;flex-wrap:wrap}\nheader nav button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:6px 14px;font:inherit;font-size:14px;cursor:pointer;min-height:36px}\nheader nav button[aria-pressed=true]{background:var(--yel);color:var(--navy);border-color:var(--yel);font-weight:700}\nmain{max-width:1100px;margin:0 auto;padding:22px max(4vw,16px) 60px}\n.card{background:var(--card);border:1px solid var(--rule);border-radius:14px;padding:18px}\nh1{font-size:24px;margin:0 0 6px}h2{font-size:19px;margin:0 0 12px}\n.muted{color:var(--muted);font-size:13.5px}\nlabel{display:grid;gap:5px;font-size:13px;font-weight:600}\ninput,textarea,select{font:inherit;font-size:16px;border:1px solid #C5CFDC;border-radius:9px;padding:9px 11px;background:#fff;color:var(--ink);width:100%}\ntextarea{min-height:96px;resize:vertical}\ninput:focus-visible,textarea:focus-visible,button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 16px;border-radius:10px;border:1px solid #C5CFDC;background:#fff;color:var(--ink);font:inherit;font-weight:600;cursor:pointer}\n.btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}.btn.yel{background:var(--yel);border-color:var(--yel);color:var(--navy)}\n.btn.red{color:var(--red);border-color:#F1C4BF}.btn[disabled]{opacity:.55;cursor:wait}\n.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}\n.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}\n.grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}\n.books{display:grid;gap:12px;margin-top:14px}\n.bk{display:grid;grid-template-columns:70px minmax(0,1fr) auto;gap:14px;align-items:center;background:#fff;border:1px solid var(--rule);border-radius:12px;padding:12px}\n.bk img{width:70px;height:99px;object-fit:cover;border-radius:4px;background:#E9EDF3;box-shadow:0 4px 10px rgba(0,0,0,.12)}\n.bk h3{margin:0;font-size:16px}.bk .acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}\n.tag{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;margin-left:6px;vertical-align:2px}\n.tag.on{background:#DCF3E6;color:var(--green)}.tag.off{background:#EEF1F5;color:var(--muted)}\n.price{font-variant-numeric:tabular-nums}.price s{color:var(--muted);margin-left:6px;font-size:13px}.price .off{color:var(--green);font-weight:700;font-size:13px;margin-left:6px}\n.ed{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:18px;align-items:start}\n.ed form{display:grid;gap:14px}\nfieldset{border:1px solid var(--rule);border-radius:12px;padding:12px 14px;display:grid;gap:12px;margin:0}\nlegend{font-weight:700;font-size:14px;padding:0 6px}\n.hint{font-weight:400;color:var(--muted);font-size:12.5px}\n.prevcard{position:sticky;top:16px;background:linear-gradient(135deg,#0B1F4D,#16336F);color:#fff;border-radius:16px;padding:18px;display:grid;gap:10px}\n.prevcard img{width:120px;border-radius:4px;box-shadow:0 10px 24px rgba(0,0,0,.4)}\n.prevcard .k{font-size:12.5px;color:#FACC15}.prevcard h3{margin:0;font-size:20px;line-height:1.2}.prevcard p{margin:0;font-size:13.5px;color:rgba(255,255,255,.85)}\n.pbox{background:#fff;color:var(--ink);border-radius:12px;padding:10px 12px;display:grid;grid-template-columns:1fr 1fr;gap:8px}\n.pbox b{font-size:20px}.pbox s{color:var(--muted);font-size:13px;margin-left:4px}.pbox em{font-style:normal;color:var(--green);font-weight:700;font-size:12px;display:block}\n.status{font-size:14px;margin:0}.status.err{color:var(--red)}.status.ok{color:var(--green)}\n.prog{height:8px;border-radius:6px;background:#E3E8F0;overflow:hidden}.prog i{display:block;height:100%;width:0;background:var(--accent);transition:width .3s}\ntable{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--rule);vertical-align:top}\nth{font-size:12.5px;color:var(--muted);font-weight:600}td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}\n.scroll{overflow-x:auto}\n.jl{display:grid;gap:8px}.ji{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;border:1px solid var(--rule);border-radius:10px;padding:10px 12px;background:#fff}.ji.hid{opacity:.5}.ji b{font-size:14.5px}\n.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{font-size:12.5px;border-radius:999px;padding:3px 10px;background:#EEF2FF;color:#1E3A8A;font-weight:600}\n.empty{text-align:center;padding:36px 16px;color:var(--muted)}\n#login{max-width:420px;margin:40px auto;display:grid;gap:12px}\n@media(max-width:860px){.ed{grid-template-columns:1fr}.prevcard{position:static}.grid4{grid-template-columns:repeat(2,minmax(0,1fr))}.bk{grid-template-columns:56px minmax(0,1fr)}.bk .acts{grid-column:1/-1;justify-content:flex-start}.bk img{width:56px;height:79px}}\n@media(max-width:520px){.grid2{grid-template-columns:1fr}}\n</style>\n<script src=\"https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js\"></script>\n</head><body>\n<header><b>Pipe Ref \u00b7 Admin</b><nav id=\"nav\" hidden><button type=\"button\" data-tab=\"books\" aria-pressed=\"true\">Books</button><button type=\"button\" data-tab=\"orders\" aria-pressed=\"false\">Orders</button><button type=\"button\" data-tab=\"jobs\" aria-pressed=\"false\">Jobs</button><button type=\"button\" data-tab=\"news\" aria-pressed=\"false\">News</button><button type=\"button\" data-tab=\"pro\" aria-pressed=\"false\">Pro</button><button type=\"button\" data-tab=\"forum\" aria-pressed=\"false\">Discussions</button><button type=\"button\" data-tab=\"corr\" aria-pressed=\"false\">Corrections</button><button type=\"button\" id=\"out\">Sign out</button></nav></header>\n<main id=\"app\">\n <form id=\"login\" class=\"card\"><h1>Sign in</h1><p class=\"muted\">Enter the ADMIN_KEY you saved in the Cloudflare Worker settings.</p>\n  <label>Admin key<input type=\"password\" id=\"key\" autocomplete=\"current-password\" required></label><button class=\"btn pri\" type=\"submit\">Sign in</button><p class=\"status err\" id=\"lmsg\" role=\"alert\"></p></form>\n</main>\n<script type=\"module\">\nconst pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');\npdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';\n// Book preparation, run in the admin's browser (also importable in Node for tests).\n// prepareBook(PDFLib, bytes, {previewPages, title, link}) -> {full, map, preview, pages}\n//  full    : the book re-saved with a classic xref table (no object streams), ready for per-buyer stamping\n//  map     : page templates the shop Worker fills to stamp \"Licensed to ...\" on every page by incremental update\n//  preview : first N pages + an \"End of preview\" page\nasync function prepareBook(PDFLib, bytes, opt = {}) {\n  const { PDFDocument, PDFName, PDFArray, PDFDict, PDFRef, StandardFonts, rgb } = PDFLib;\n  const src = await PDFDocument.load(bytes, { updateMetadata: false });\n  if (src.isEncrypted) throw new Error('This PDF is password-protected. Save an unprotected copy and try again.');\n  const full = await src.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });\n  const doc = await PDFDocument.load(full, { updateMetadata: false });\n  const ctx = doc.context, tr = ctx.trailerInfo;\n  const tail = new TextDecoder('latin1').decode(full.slice(Math.max(0, full.length - 2048)));\n  const sx = [...tail.matchAll(/startxref\\s+(\\d+)/g)].pop();\n  if (!sx) throw new Error('Could not read this PDF structure.');\n  const ref = r => `${r.objectNumber} ${r.generationNumber} R`;\n  const S = v => v.toString();\n  const pages = doc.getPages().map(pg => {\n    const node = pg.node, parts = [];\n    for (const [k, v] of node.dict.entries()) {\n      const kn = k.toString();\n      if (kn === '/Contents' || kn === '/Resources') continue;\n      parts.push(`${kn} ${S(v)}`);\n    }\n    const c = node.get(PDFName.of('Contents'));\n    let refs = [];\n    if (c instanceof PDFRef) {\n      const r = ctx.lookup(c);\n      refs = r instanceof PDFArray ? r.asArray().map(S) : [ref(c)];\n    } else if (c instanceof PDFArray) refs = c.asArray().map(S);\n    parts.push('/Contents [' + ['{Q} 0 R', ...refs, '{S} 0 R'].join(' ') + ']');\n    const res = node.Resources() || ctx.obj({});\n    const rp = [];\n    for (const [k, v] of res.entries()) if (k.toString() !== '/Font') rp.push(`${k.toString()} ${S(v)}`);\n    const fonts = res.lookupMaybe(PDFName.of('Font'), PDFDict);\n    const fp = fonts ? [...fonts.entries()].map(([k, v]) => `${k.toString()} ${S(v)}`) : [];\n    fp.push('/PRWM {F} 0 R');\n    rp.push('/Font << ' + fp.join(' ') + ' >>');\n    parts.push('/Resources << ' + rp.join(' ') + ' >>');\n    const { width, height } = pg.getSize();\n    return { n: pg.ref.objectNumber, g: pg.ref.generationNumber, t: '<< ' + parts.join(' ') + ' >>', w: width, h: height };\n  });\n  const map = { size: ctx.largestObjectNumber + 1, root: ref(tr.Root), info: tr.Info ? ref(tr.Info) : null,\n    id: tr.ID ? S(tr.ID) : null, prev: +sx[1], len: full.length, pages };\n\n  // preview\n  const n = Math.min(opt.previewPages || 10, doc.getPageCount());\n  const pv = await PDFDocument.create();\n  const cp = await pv.copyPages(doc, [...Array(n).keys()]);\n  const hv = await pv.embedFont(StandardFonts.Helvetica), hb = await pv.embedFont(StandardFonts.HelveticaBold);\n  const ascii = s => String(s || '').replace(/[^\\x20-\\x7e]/g, '-');\n  cp.forEach((p, i) => { pv.addPage(p); if (i) p.drawText(ascii(`Preview of ${opt.title || 'this book'}  -  full book at ${opt.link || 'piperef.net'}`), { x: 48, y: 8, size: 6.5, font: hv, color: rgb(0.45, 0.5, 0.56) }); });\n  const { width: W, height: H } = doc.getPage(0).getSize();\n  const e = pv.addPage([W, H]);\n  e.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0.043, 0.122, 0.302) });\n  e.drawText('End of preview', { x: 60, y: H - 300, size: 30, font: hb, color: rgb(1, 1, 1) });\n  const lines = [`You have read ${n} of ${doc.getPageCount()} pages.`, '', 'Get the full PDF at:'];\n  lines.forEach((l, i) => e.drawText(ascii(l), { x: 60, y: H - 350 - i * 20, size: 13, font: hv, color: rgb(0.88, 0.91, 0.96) }));\n  e.drawText(ascii(opt.link || 'piperef.net/books.html'), { x: 60, y: H - 350 - lines.length * 20, size: 13, font: hb, color: rgb(0.98, 0.8, 0.08) });\n  pv.setTitle(ascii(`${opt.title || 'Book'} (preview)`)); pv.setAuthor('Pipe Ref'); pv.setProducer('Pipe Ref'); pv.setCreator('Pipe Ref');\n  const preview = await pv.save();\n  return { full, map, preview, pages: doc.getPageCount() };\n}\n\nconst app = document.getElementById('app'), nav = document.getElementById('nav');\nconst esc = s => String(s ?? '').replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]));\nlet KEY = ''; try { KEY = sessionStorage.getItem('pr-admin') || ''; } catch (e) {}\nlet BOOKS = [];\nasync function api(path, opt = {}) {\n  const r = await fetch(path, { ...opt, headers: { ...(opt.headers || {}), 'X-Admin-Key': KEY } });\n  const j = await r.json().catch(() => ({ message: 'Unexpected reply from the shop.' }));\n  if (!r.ok) { const e = new Error(j.message || 'Request failed'); e.status = r.status; throw e; }\n  return j;\n}\nconst pct = (a, m) => m > a && a > 0 ? Math.round((1 - a / m) * 100) : 0;\nconst inr = v => '\u20b9' + Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });\nconst usd = v => 'US$' + Number(v || 0).toFixed(2);\nfunction priceHTML(b) {\n  const a = pct(b.inr, b.mrp_inr), c = pct(b.usd, b.mrp_usd);\n  return `<span class=\"price\"><b>${inr(b.inr)}</b>${b.mrp_inr > b.inr ? `<s>${inr(b.mrp_inr)}</s><span class=\"off\">${a}% off</span>` : ''}</span> \u00b7 <span class=\"price\"><b>${usd(b.usd)}</b>${b.mrp_usd > b.usd ? `<s>${usd(b.mrp_usd)}</s><span class=\"off\">${c}% off</span>` : ''}</span>`;\n}\n\ndocument.getElementById('login').addEventListener('submit', async e => {\n  e.preventDefault(); KEY = document.getElementById('key').value.trim();\n  try { await loadBooks(); try { sessionStorage.setItem('pr-admin', KEY); } catch (e) {} } catch (err) { document.getElementById('lmsg').textContent = err.message; }\n});\ndocument.getElementById('out').onclick = () => { try { sessionStorage.removeItem('pr-admin'); } catch (e) {} location.reload(); };\nnav.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; nav.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); b.dataset.tab === 'orders' ? loadOrders() : b.dataset.tab === 'jobs' ? loadJobs() : b.dataset.tab === 'news' ? loadNews() : b.dataset.tab === 'pro' ? loadPro() : b.dataset.tab === 'forum' ? loadForum() : b.dataset.tab === 'corr' ? loadCorr() : loadBooks(); });\n\nasync function loadBooks() {\n  const j = await api('/api/admin/books'); BOOKS = j.books; nav.hidden = false;\n  app.innerHTML = `<div class=\"row\" style=\"justify-content:space-between\"><div><h1>Books</h1><p class=\"muted\">Books marked <b>Live</b> show on piperef.net/books.html within a minute of saving.</p></div><button class=\"btn yel\" id=\"add\">+ Add a book</button></div>\n  <div class=\"books\">${BOOKS.length ? BOOKS.map(b => `<div class=\"bk\"><img src=\"${esc(b.cover)}\" alt=\"\" loading=\"lazy\" onerror=\"this.style.visibility='hidden'\"><div><h3>${esc(b.title)}<span class=\"tag ${b.active ? 'on' : 'off'}\">${b.active ? 'Live' : 'Hidden'}</span></h3>\n   <div class=\"muted\">${b.pages || '?'} pages \u00b7 preview ${b.preview_pages} pages \u00b7 ${(b.size / 1048576 || 0).toFixed(1)} MB \u00b7 <a href=\"https://piperef.net/books.html#${esc(b.id)}\" target=\"_blank\" rel=\"noopener\">view on site</a></div><div>${priceHTML(b)}</div></div>\n   <div class=\"acts\"><button class=\"btn\" data-edit=\"${esc(b.id)}\">Edit</button><button class=\"btn\" data-toggle=\"${esc(b.id)}\">${b.active ? 'Hide' : 'Make live'}</button><button class=\"btn red\" data-del=\"${esc(b.id)}\">Delete</button></div></div>`).join('')\n    : '<div class=\"card empty\">No books yet. Click <b>Add a book</b> to upload your first PDF.</div>'}</div>`;\n  document.getElementById('add').onclick = () => editor(null);\n}\napp.addEventListener('click', async e => {\n  const ed = e.target.closest('[data-edit]'); if (ed) return editor(BOOKS.find(b => b.id === ed.dataset.edit));\n  const tg = e.target.closest('[data-toggle]');\n  if (tg) { const b = BOOKS.find(x => x.id === tg.dataset.toggle); tg.disabled = true; await save({ ...metaOf(b), active: !b.active }, {}); return loadBooks(); }\n  const dl = e.target.closest('[data-del]');\n  if (dl) { const b = BOOKS.find(x => x.id === dl.dataset.del);\n    if (!confirmBox(`Delete \"${b.title}\"? The PDF is removed and download links already sent to buyers for this book stop working. To take it off the site but keep buyers' links working, use Hide instead.`)) return;\n    try { await api(`/api/admin/books/${b.id}/delete`, { method: 'POST' }); } catch (err) { alertBox(err.message); } loadBooks(); }\n});\nfunction confirmBox(msg) { try { return window.confirm(msg); } catch (e) { return true; } }\nfunction alertBox(msg) { try { window.alert(msg); } catch (e) {} }\nconst metaOf = b => ({ id: b.id, title: b.title, kicker: b.kicker, desc: b.desc, points: b.points, contents: b.contents, inr: b.inr, mrp_inr: b.mrp_inr, usd: b.usd, mrp_usd: b.mrp_usd, preview_pages: b.preview_pages, active: b.active, sort: b.sort });\nasync function save(meta, files, onProg) {\n  const fd = new FormData(); fd.append('meta', JSON.stringify(meta));\n  for (const [k, v] of Object.entries(files)) if (v) fd.append(k, v, k);\n  return api('/api/admin/books', { method: 'POST', body: fd });\n}\n\nfunction editor(b) {\n  const isNew = !b; b = b || { title: '', kicker: '', desc: '', points: [], contents: [], inr: 249, mrp_inr: 0, usd: 2.99, mrp_usd: 0, preview_pages: 10, active: true, sort: 0 };\n  app.innerHTML = `<div class=\"row\" style=\"justify-content:space-between;margin-bottom:12px\"><h1>${isNew ? 'Add a book' : 'Edit: ' + esc(b.title)}</h1><button class=\"btn\" id=\"back\">\u2190 All books</button></div>\n  <div class=\"ed\"><form id=\"f\" class=\"card\" novalidate>\n   <fieldset><legend>Book file</legend>\n    <label>${isNew ? 'Book PDF' : 'Replace the PDF (optional)'}<input type=\"file\" id=\"pdf\" accept=\"application/pdf\"><span class=\"hint\">Your finished book. The site makes the stamp-ready copy, the free preview and the cover from it, in this browser. Up to 24 MB.</span></label>\n    <div class=\"grid2\"><label>Free preview pages<input type=\"number\" id=\"pp\" min=\"1\" max=\"30\" value=\"${b.preview_pages}\"></label>\n    <label>Cover image (optional)<input type=\"file\" id=\"cov\" accept=\"image/png,image/jpeg,image/webp\"><span class=\"hint\">Leave empty to use page 1 of the PDF.</span></label></div>\n   </fieldset>\n   <fieldset><legend>Shown on the website</legend>\n    <label>Title<input id=\"t\" maxlength=\"140\" required value=\"${esc(b.title)}\"></label>\n    <label>Small line above the title <span class=\"hint\">e.g. A practical guide for new piping designers</span><input id=\"k\" maxlength=\"120\" value=\"${esc(b.kicker)}\"></label>\n    <label>Description<textarea id=\"d\" maxlength=\"3000\" required>${esc(b.desc)}</textarea><span class=\"hint\">A blank line starts a new paragraph.</span></label>\n    <label>Key points <span class=\"hint\">one per line, short, e.g. 13 printable worksheets</span><textarea id=\"pts\">${esc((b.points || []).join('\\n'))}</textarea></label>\n    <label>Contents <span class=\"hint\">one chapter per line: Chapter title | short description</span><textarea id=\"toc\" style=\"min-height:150px\">${esc((b.contents || []).map(c => c[1] ? c[0] + ' | ' + c[1] : c[0]).join('\\n'))}</textarea></label>\n   </fieldset>\n   <fieldset><legend>Prices</legend>\n    <div class=\"grid4\"><label>India price \u20b9<input id=\"inr\" type=\"number\" min=\"0\" step=\"1\" value=\"${b.inr || ''}\" required></label><label>India struck price \u20b9<input id=\"minr\" type=\"number\" min=\"0\" step=\"1\" value=\"${b.mrp_inr || ''}\" placeholder=\"optional\"></label>\n    <label>Outside India US$<input id=\"usd\" type=\"number\" min=\"0\" step=\"0.01\" value=\"${b.usd || ''}\" required></label><label>Struck price US$<input id=\"musd\" type=\"number\" min=\"0\" step=\"0.01\" value=\"${b.mrp_usd || ''}\" placeholder=\"optional\"></label></div>\n    <span class=\"hint\">The struck price shows crossed out next to the price you charge, with the % off. Leave it empty for no discount. Razorpay needs at least \u20b91 / US$1.</span>\n   </fieldset>\n   <fieldset><legend>Publishing</legend>\n    <div class=\"grid2\"><label style=\"display:flex;gap:8px;align-items:center;font-weight:600\"><input type=\"checkbox\" id=\"act\" style=\"width:20px;height:20px\" ${b.active ? 'checked' : ''}> Show on the website</label>\n    <label>Order on the page <span class=\"hint\">smaller numbers first</span><input id=\"srt\" type=\"number\" value=\"${b.sort || 0}\"></label></div>\n   </fieldset>\n   <div class=\"prog\" id=\"prog\" hidden><i></i></div><p class=\"status\" id=\"msg\" role=\"status\"></p>\n   <div class=\"row\"><button class=\"btn pri\" type=\"submit\" id=\"sv\">${isNew ? 'Add book' : 'Save changes'}</button><button class=\"btn\" type=\"button\" id=\"cancel\">Cancel</button></div>\n  </form>\n  <aside class=\"prevcard\" id=\"pv\" aria-label=\"How it will look\"></aside></div>`;\n  const $ = id => document.getElementById(id);\n  let coverURL = isNew ? '' : b.cover;\n  const paint = () => {\n    const v = { inr: +$('inr').value || 0, mrp_inr: +$('minr').value || 0, usd: +$('usd').value || 0, mrp_usd: +$('musd').value || 0 };\n    const pts = $('pts').value.split('\\n').map(s => s.trim()).filter(Boolean);\n    $('pv').innerHTML = `<p class=\"k\">How it will look</p>${coverURL ? `<img src=\"${esc(coverURL)}\" alt=\"\">` : '<div class=\"muted\" style=\"color:#cbd5e1\">Cover appears after you choose the PDF</div>'}\n     <p class=\"k\">${esc($('k').value)}</p><h3>${esc($('t').value || 'Title')}</h3><p>${esc($('d').value.split(/\\n\\s*\\n/)[0].slice(0, 220))}</p>\n     <p>${pts.slice(0, 4).map(p => '\u2022 ' + esc(p)).join('<br>')}</p>\n     <div class=\"pbox\"><div><b>${inr(v.inr)}</b>${v.mrp_inr > v.inr ? `<s>${inr(v.mrp_inr)}</s><em>${pct(v.inr, v.mrp_inr)}% off</em>` : ''}<div class=\"muted\">India</div></div>\n     <div><b>${usd(v.usd)}</b>${v.mrp_usd > v.usd ? `<s>${usd(v.mrp_usd)}</s><em>${pct(v.usd, v.mrp_usd)}% off</em>` : ''}<div class=\"muted\">Outside India</div></div></div>`;\n  };\n  $('f').addEventListener('input', paint); paint();\n  $('back').onclick = $('cancel').onclick = () => loadBooks();\n  let coverBlob = null;\n  $('pdf').addEventListener('change', async () => {\n    const f = $('pdf').files[0]; if (!f || $('cov').files[0]) return;\n    try { coverBlob = await renderCover(await f.arrayBuffer()); coverURL = URL.createObjectURL(coverBlob); paint();\n      if (!$('t').value) { $('t').value = f.name.replace(/\\.pdf$/i, '').replace(/[_-]+/g, ' '); paint(); } } catch (e) { $('msg').textContent = 'Could not read this PDF: ' + e.message; $('msg').className = 'status err'; }\n  });\n  $('cov').addEventListener('change', () => { const f = $('cov').files[0]; if (f) { coverBlob = f; coverURL = URL.createObjectURL(f); paint(); } });\n  $('f').addEventListener('submit', async e => {\n    e.preventDefault();\n    const msg = $('msg'), prog = $('prog'), bar = prog.firstElementChild, sv = $('sv');\n    const set = (t, p, cls = 'status') => { msg.textContent = t; msg.className = cls; if (p != null) { prog.hidden = false; bar.style.width = p + '%'; } };\n    const meta = { id: isNew ? undefined : b.id, title: $('t').value.trim(), kicker: $('k').value.trim(), desc: $('d').value.trim(),\n      points: $('pts').value.split('\\n').map(s => s.trim()).filter(Boolean),\n      contents: $('toc').value.split('\\n').map(s => s.trim()).filter(Boolean).map(l => { const i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),\n      inr: +$('inr').value, mrp_inr: +$('minr').value || 0, usd: +$('usd').value, mrp_usd: +$('musd').value || 0, preview_pages: +$('pp').value || 10, active: $('act').checked, sort: +$('srt').value || 0 };\n    const bad = !meta.title ? 'Enter a title.' : !meta.desc ? 'Enter a description.' : !(meta.inr >= 1) ? 'Enter the India price (at least \u20b91).' : !(meta.usd >= 1) ? 'Enter the outside-India price (at least US$1).'\n      : (meta.mrp_inr && meta.mrp_inr <= meta.inr) ? 'The struck India price must be higher than the price you charge.' : (meta.mrp_usd && meta.mrp_usd <= meta.usd) ? 'The struck US$ price must be higher than the price you charge.'\n      : (isNew && !$('pdf').files[0]) ? 'Choose the book PDF.' : '';\n    if (bad) return set(bad, null, 'status err');\n    sv.disabled = true;\n    try {\n      const files = {};\n      const f = $('pdf').files[0];\n      if (f) {\n        set('Reading the PDF\u2026', 10);\n        const bytes = new Uint8Array(await f.arrayBuffer());\n        set('Preparing the stamp-ready copy and the free preview\u2026', 30);\n        const link = 'piperef.net/books.html#' + (isNew ? slugify(meta.title) : b.id);\n        const r = await prepareBook(PDFLib, bytes, { previewPages: meta.preview_pages, title: meta.title, link });\n        if (r.full.length > 24 * 1048576) throw new Error('The PDF is over 24 MB after preparation. Compress it and try again.');\n        files.pdf = new Blob([r.full], { type: 'application/pdf' }); files.map = new Blob([JSON.stringify(r.map)], { type: 'application/json' }); files.prev = new Blob([r.preview], { type: 'application/pdf' });\n        set(`Prepared ${r.pages} pages. Making the cover\u2026`, 60);\n        if (!coverBlob) coverBlob = await renderCover(bytes.buffer);\n      }\n      if (coverBlob) files.cover = coverBlob;\n      set('Uploading\u2026', 80);\n      const j = await save(meta, files);\n      set(j.message + (meta.active ? ' It will show on piperef.net/books.html within a minute.' : ' It is hidden from the website.'), 100, 'status ok');\n      setTimeout(loadBooks, 1500);\n    } catch (err) { set(err.message, null, 'status err'); sv.disabled = false; }\n  });\n}\nconst slugify = s => String(s).toLowerCase().replace(/(\\w)&(\\w)/g, '$1$2').replace(/&/g, ' and ').normalize('NFKD').replace(/[^\\w\\s-]/g, '').trim().replace(/[\\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'book';\nasync function renderCover(buf) {\n  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice ? buf.slice(0) : buf) }).promise, pg = await doc.getPage(1);\n  const vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 560 / vp0.width }), c = document.createElement('canvas');\n  c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;\n  return await new Promise(res => c.toBlob(res, 'image/webp', 0.86));\n}\nasync function loadOrders() {\n  app.innerHTML = '<p class=\"muted\">Loading orders\u2026</p>';\n  try {\n    const { orders } = await api('/api/admin/orders');\n    const paid = orders.filter(o => o.paid), sum = c => paid.filter(o => o.cur === c).reduce((s, o) => s + o.amount, 0) / 100;\n    app.innerHTML = `<h1>Orders</h1><p class=\"muted\">Latest 100. Paid: ${paid.length} \u00b7 ${inr(sum('INR'))} + ${usd(sum('USD'))}. Razorpay's dashboard has the full payment record.</p>\n    <div class=\"card scroll\"><table><thead><tr><th>Date</th><th>Book</th><th>Buyer</th><th class=\"n\">Amount</th><th>Status</th><th class=\"n\">Downloads</th></tr></thead><tbody>\n    ${orders.map(o => `<tr><td>${new Date(o.created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>${esc(o.book)}</td><td>${esc(o.name)}<br><span class=\"muted\">${esc(o.email)}</span></td>\n     <td class=\"n\">${o.cur === 'INR' ? inr(o.amount / 100) : usd(o.amount / 100)}</td><td>${o.paid ? '<span class=\"tag on\" style=\"margin:0\">Paid</span>' + (o.mailed ? '' : ' <span class=\"muted\">no email</span>') : '<span class=\"tag off\" style=\"margin:0\">Not paid</span>'}</td><td class=\"n\">${o.paid ? o.dl + ' / 5' : '\u2013'}</td></tr>`).join('') || '<tr><td colspan=\"6\" class=\"empty\">No orders yet.</td></tr>'}\n    </tbody></table></div>`;\n  } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; }\n}\nlet JOBS = null;\nasync function loadJobs(msg) {\n  app.innerHTML = '<p class=\"muted\">Loading jobs\u2026</p>';\n  try { JOBS = await api('/api/admin/jobs'); } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; return; }\n  const J = JOBS, st = J.status || {}, hide = new Set(J.hide || []);\n  const when = t => t ? new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'never';\n  const added = Object.entries(st.added || {}).map(([c, n]) => `<span class=\"chip\">${esc((J.all[c] || c))}: ${n} new</span>`).join('');\n  const opts = Object.entries(J.all).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => `<option value=\"${c}\">${esc(n)}</option>`).join('');\n  const dopts = Object.entries(J.disc).map(([k, n]) => `<option value=\"${k}\">${esc(n)}</option>`).join('');\n  const item = (j, man) => `<div class=\"ji${hide.has(j.id) ? ' hid' : ''}\"><div><b>${esc(j.t)}</b><div class=\"muted\">${esc(j.co || '')}${j.co ? ' \u00b7 ' : ''}${esc(j.loc || J.all[j.c] || '')} \u00b7 ${esc(J.disc[j.d] || '')} \u00b7 <a href=\"${esc(j.u)}\" target=\"_blank\" rel=\"noopener nofollow\">apply link</a></div></div>\n    <div class=\"row\">${man ? `<button class=\"btn red\" data-jdel=\"${esc(j.id)}\">Delete</button>` : ''}<button class=\"btn\" data-jhide=\"${esc(j.id)}\" data-h=\"${hide.has(j.id) ? 1 : 0}\">${hide.has(j.id) ? 'Show' : 'Hide'}</button></div></div>`;\n  app.innerHTML = `<h1>Job alerts</h1><p class=\"muted\">Jobs are fetched automatically every morning (between 05:30 and 09:30 IST) and appear on <a href=\"https://piperef.net/jobs.html\" target=\"_blank\" rel=\"noopener\">piperef.net/jobs.html</a>. Hide anything that looks wrong or spammy.</p>\n  ${msg ? `<p class=\"status ok\">${esc(msg)}</p>` : ''}\n  <div class=\"card\" style=\"display:grid;gap:10px;margin-top:12px\"><h2 style=\"margin:0\">Daily fetch</h2>\n   <div>${J.countries.length ? `Countries with a Jooble key: <b>${J.countries.map(c => esc(c[1])).join(', ')}</b>` : '<span class=\"status err\">No Jooble keys yet. Paste them in the Jooble keys box below.</span>'}</div>\n   <div class=\"muted\">Today (${esc(st.day || '\u2013')}): ${st.queue ? `${st.queue} searches still to run` : 'all searches done'} \u00b7 last run ${when(st.lastRun)}</div>\n   ${added ? `<div class=\"chips\">${added}</div>` : ''}\n   ${st.error ? `<p class=\"status err\">${esc(st.error)}</p>` : ''}${(st.errors || []).length ? `<details><summary class=\"status err\">${st.errors.length} problem(s) in today's fetch</summary><ul class=\"muted\">${st.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></details>` : ''}\n   <div class=\"row\"><button class=\"btn pri\" id=\"jrun\">Fetch next batch now</button><button class=\"btn\" id=\"jre\">Start today's fetch again</button></div></div>\n  <div class=\"card\" style=\"margin-top:14px\"><h2>Jooble keys</h2><p class=\"muted\" style=\"margin-top:-6px\">Paste the key from each Jooble email (subject usually \"Jooble API key\"). Each key is checked with Jooble before it is saved. Saved keys are never shown again.</p>\n   <form id=\"jkeys\" style=\"display:grid;gap:10px\"><div class=\"grid2\">${['in', 'ae', 'sa', 'qa', 'uk', ...Object.keys(J.all).filter(c => !['in', 'ae', 'sa', 'qa', 'uk'].includes(c) && J.countries.some(x => x[0] === c))].map(c => `<label>${esc(J.all[c])} <span class=\"hint\">${J.countries.some(x => x[0] === c) ? '\u2713 saved' : 'from ' + (c === 'us' ? '' : c + '.') + 'jooble.org'}</span><input name=\"${c}\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"${J.countries.some(x => x[0] === c) ? 'Paste a new key to replace' : 'Paste key'}\"></label>`).join('')}</div>\n   <div class=\"row\"><button class=\"btn yel\" type=\"submit\">Check and save keys</button><span class=\"status\" id=\"kmsg\" role=\"status\"></span></div></form></div>\n  <div class=\"card\" style=\"margin-top:14px\"><h2>Post a job yourself</h2><p class=\"muted\" style=\"margin-top:-6px\">For vacancies you hear about directly. It stays on the site for 30 days.</p>\n   <form id=\"jpost\" style=\"display:grid;gap:12px\"><div class=\"grid2\"><label>Job title<input name=\"t\" required maxlength=\"140\" placeholder=\"Senior Piping Designer (S3D)\"></label><label>Company<input name=\"co\" maxlength=\"100\"></label>\n    <label>Country<select name=\"c\" required><option value=\"\">Choose\u2026</option>${opts}</select></label><label>City or location<input name=\"loc\" maxlength=\"100\" placeholder=\"Abu Dhabi\"></label>\n    <label>Discipline<select name=\"d\">${dopts}</select></label><label>Salary (optional)<input name=\"sal\" maxlength=\"60\"></label></div>\n    <label>Application link<input name=\"u\" type=\"url\" required placeholder=\"https://careers.example.com/job/123\"></label>\n    <label>Short description<textarea name=\"s\" maxlength=\"600\" placeholder=\"Experience, software, project type, contract length\u2026\"></textarea></label>\n    <div class=\"row\"><button class=\"btn yel\" type=\"submit\">Post job</button><span class=\"status\" id=\"jmsg\" role=\"status\"></span></div></form></div>\n  ${J.manual.length ? `<h2 style=\"margin-top:20px\">Your posts</h2><div class=\"jl\">${J.manual.map(j => item(j, 1)).join('')}</div>` : ''}\n  <h2 style=\"margin-top:20px\">Fetched today (${J.today.length})</h2><div class=\"jl\">${J.today.map(j => item(j)).join('') || '<div class=\"card empty\">Nothing fetched yet today.</div>'}</div>`;\n  const run = async (restart, btn) => { btn.disabled = true; try { const r = await api('/api/admin/jobs/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ restart }) }); loadJobs(r.message); } catch (err) { btn.disabled = false; alertMsg(err.message); } };\n  const alertMsg = m => { const p = document.createElement('p'); p.className = 'status err'; p.textContent = m; app.prepend(p); };\n  document.getElementById('jrun').onclick = e => run(false, e.currentTarget);\n  document.getElementById('jre').onclick = e => run(true, e.currentTarget);\n  document.getElementById('jkeys').onsubmit = async e => {\n    e.preventDefault(); const keys = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v.trim())), m = document.getElementById('kmsg');\n    if (!Object.keys(keys).length) { m.className = 'status err'; m.textContent = 'Paste at least one key.'; return; }\n    m.className = 'status'; m.textContent = 'Checking with Jooble\u2026';\n    try { const r = await api('/api/admin/jobs/keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keys }) }); loadJobs(r.message); }\n    catch (err) { m.className = 'status err'; m.textContent = err.message; }\n  };\n  document.getElementById('jpost').onsubmit = async e => {\n    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), m = document.getElementById('jmsg');\n    try { const r = await api('/api/admin/jobs/post', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(f) }); loadJobs(r.message); }\n    catch (err) { m.className = 'status err'; m.textContent = err.message; }\n  };\n}\napp.addEventListener('click', async e => {\n  const h = e.target.closest('[data-jhide]'), d = e.target.closest('[data-jdel]');\n  if (!h && !d) return;\n  if (d && !confirm('Delete this job post?')) return;\n  const [act, id] = d ? ['delete', d.dataset.jdel] : [h.dataset.h === '1' ? 'unhide' : 'hide', h.dataset.jhide];\n  try { const r = await api('/api/admin/jobs/' + act, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); loadJobs(r.message); } catch (err) { alert(err.message); }\n});\nasync function loadNews(msg) {\n  app.innerHTML = '<p class=\"muted\">Loading news\u2026</p>';\n  let N; try { N = await api('/api/admin/news'); } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; return; }\n  const hide = new Set(N.hide || []), st = N.status || {};\n  const when = t => t ? new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'never';\n  const tsel = (v, name) => `<select name=\"${name}\"><option value=\"\">Any</option>${Object.entries(N.topics).map(([k, n]) => `<option value=\"${k}\"${v === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;\n  const rsel = (v, name, any) => `<select name=\"${name}\">${any ? '<option value=\"\">Detect</option>' : ''}${Object.entries(N.regions).map(([k, n]) => `<option value=\"${k}\"${v === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;\n  const frow = f => `<div class=\"nf grid2\" style=\"grid-template-columns:1.1fr 2.2fr .9fr .9fr auto;align-items:end;gap:8px\"><label>Name<input name=\"n\" value=\"${esc(f.n || '')}\" maxlength=\"60\"></label><label>Feed address<input name=\"u\" value=\"${esc(f.u || '')}\" placeholder=\"https://\u2026/feed/\"></label><label>Region${rsel(f.r || '', 'r', 1)}</label><label>Topic if unclear${tsel(f.tp || '', 'tp')}</label><button class=\"btn red\" type=\"button\" data-nfdel>Remove</button>\n    ${f.st ? `<div class=\"muted\" style=\"grid-column:1/-1;margin-top:-4px\">${f.st.err ? `<span class=\"status err\">${esc(f.st.err)}</span>` : `\u2713 ${f.st.n} headlines`} \u00b7 checked ${when(f.st.at)}</div>` : '<div class=\"muted\" style=\"grid-column:1/-1;margin-top:-4px\">Not checked yet</div>'}</div>`;\n  const item = (x, man) => `<div class=\"ji${hide.has(x.id) ? ' hid' : ''}\"><div><b><a href=\"${esc(x.u)}\" target=\"_blank\" rel=\"noopener nofollow\">${esc(x.t)}</a></b><div class=\"muted\">${esc(x.s)} \u00b7 ${when(x.d)} \u00b7 ${(x.tp || []).map(k => esc(N.topics[k])).join(', ')} \u00b7 ${esc(N.regions[x.r] || '')}</div></div>\n    <div class=\"row\">${man ? `<button class=\"btn red\" data-ndel=\"${esc(x.id)}\">Delete</button>` : `<button class=\"btn\" data-nhide=\"${esc(x.id)}\" data-h=\"${hide.has(x.id) ? 1 : 0}\">${hide.has(x.id) ? 'Show' : 'Hide'}</button>`}</div></div>`;\n  app.innerHTML = `<h1>Industry news</h1><p class=\"muted\">Headlines are collected automatically from the feeds below every morning and again during the day when people visit <a href=\"https://piperef.net/industry-news.html\" target=\"_blank\" rel=\"noopener\">piperef.net/industry-news.html</a>. Only the headline, source, date and a link to the original article are shown. Hide anything off-topic.</p>\n  ${msg ? `<p class=\"status ok\">${esc(msg)}</p>` : ''}\n  <div class=\"card\" style=\"display:grid;gap:10px;margin-top:12px\"><h2 style=\"margin:0\">Status</h2><div class=\"muted\">Last check ${when(st.lastRun)} \u00b7 ${st.total || 0} headlines from the last 14 days</div>\n   <div class=\"row\"><button class=\"btn pri\" id=\"nrun\">Check all feeds now</button></div></div>\n  <div class=\"card\" style=\"margin-top:14px\"><h2>Feeds</h2><p class=\"muted\" style=\"margin-top:-6px\">Any RSS or Atom feed works. A red line under a feed means it could not be read: fix the address or remove it.</p>\n   <form id=\"nfeeds\" style=\"display:grid;gap:14px\"><div id=\"nfl\" style=\"display:grid;gap:14px\">${N.feeds.map(frow).join('')}</div>\n   <div class=\"row\"><button class=\"btn\" type=\"button\" id=\"nfadd\">Add a feed</button><button class=\"btn yel\" type=\"submit\">Save feeds</button><button class=\"btn\" type=\"button\" id=\"nfreset\">Reset to defaults</button><span class=\"status\" id=\"nfmsg\" role=\"status\"></span></div></form></div>\n  <div class=\"card\" style=\"margin-top:14px\"><h2>Post a headline yourself</h2><p class=\"muted\" style=\"margin-top:-6px\">For a tender or award you want to highlight. Pinned posts stay at the top.</p>\n   <form id=\"npost\" style=\"display:grid;gap:12px\"><label>Headline<input name=\"t\" required maxlength=\"220\"></label><label>Link to the article or tender<input name=\"u\" type=\"url\" required placeholder=\"https://\"></label>\n    <div class=\"grid2\"><label>Source name<input name=\"s\" maxlength=\"60\" placeholder=\"Pipe Ref\"></label><label>Region${rsel('gl', 'r')}</label></div>\n    <div class=\"row\">${Object.entries(N.topics).map(([k, n]) => `<label style=\"display:flex;gap:6px;align-items:center\"><input type=\"checkbox\" name=\"tp\" value=\"${k}\">${esc(n)}</label>`).join('')}<label style=\"display:flex;gap:6px;align-items:center\"><input type=\"checkbox\" name=\"pin\" value=\"1\">Pin to top</label></div>\n    <div class=\"row\"><button class=\"btn yel\" type=\"submit\">Post headline</button><span class=\"status\" id=\"npmsg\" role=\"status\"></span></div></form></div>\n  ${(N.manual || []).length ? `<h2 style=\"margin-top:20px\">Your posts</h2><div class=\"jl\">${N.manual.map(x => item(x, 1)).join('')}</div>` : ''}\n  <h2 style=\"margin-top:20px\">Latest headlines (${N.items.length})</h2><div class=\"jl\">${N.items.map(x => item(x)).join('') || '<div class=\"card empty\">Nothing collected yet. Press \u201cCheck all feeds now\u201d.</div>'}</div>`;\n  const post = (u, b) => api(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });\n  document.getElementById('nrun').onclick = async e => { e.currentTarget.disabled = true; e.currentTarget.textContent = 'Checking\u2026'; try { loadNews((await post('/api/admin/news/run', {})).message); } catch (err) { loadNews(err.message); } };\n  document.getElementById('nfadd').onclick = () => document.getElementById('nfl').insertAdjacentHTML('beforeend', frow({}));\n  document.getElementById('nfl').onclick = e => { const b = e.target.closest('[data-nfdel]'); if (b) b.closest('.nf').remove(); };\n  document.getElementById('nfreset').onclick = async () => { if (!confirm('Replace your feed list with the default feeds?')) return; try { loadNews((await post('/api/admin/news/feeds', { reset: 1 })).message); } catch (err) { alert(err.message); } };\n  document.getElementById('nfeeds').onsubmit = async e => {\n    e.preventDefault(); const feeds = [...document.querySelectorAll('#nfl .nf')].map(r => Object.fromEntries(['n', 'u', 'r', 'tp'].map(k => [k, r.querySelector(`[name=${k}]`).value.trim()]))), m = document.getElementById('nfmsg');\n    try { loadNews((await post('/api/admin/news/feeds', { feeds })).message); } catch (err) { m.className = 'status err'; m.textContent = err.message; }\n  };\n  document.getElementById('npost').onsubmit = async e => {\n    e.preventDefault(); const fd = new FormData(e.target), f = { t: fd.get('t'), u: fd.get('u'), s: fd.get('s'), r: fd.get('r'), tp: fd.getAll('tp'), pin: !!fd.get('pin') }, m = document.getElementById('npmsg');\n    try { loadNews((await post('/api/admin/news/post', f)).message); } catch (err) { m.className = 'status err'; m.textContent = err.message; }\n  };\n}\napp.addEventListener('click', async e => {\n  const h = e.target.closest('[data-nhide]'), d = e.target.closest('[data-ndel]');\n  if (!h && !d) return;\n  if (d && !confirm('Delete this headline?')) return;\n  const [act, id] = d ? ['delete', d.dataset.ndel] : [h.dataset.h === '1' ? 'unhide' : 'hide', h.dataset.nhide];\n  try { const r = await api('/api/admin/news/' + act, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); loadNews(r.message); } catch (err) { alert(err.message); }\n});\nasync function loadPro(msg) {\n  app.innerHTML = '<p class=\"muted\">Loading Pro\u2026</p>';\n  let D; try { D = await api('/api/admin/pro'); } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; return; }\n  const day = t => t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '\u2014', now = Date.now();\n  const kb = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.round(n / 1e3) + ' KB';\n  const act = D.keys.filter(k => k.exp > now).length;\n  app.innerHTML = `<h1>Pro</h1><p class=\"muted\">${act} active of ${D.keys.length} Pro keys. ${D.mail ? 'Keys are emailed automatically after payment.' : '<b>Email is not set up</b> (no RESEND_API_KEY): buyers see their key on screen only.'}</p>\n  ${msg ? `<p class=\"status ok\">${esc(msg)}</p>` : ''}\n  <div class=\"card\" style=\"margin-top:12px\"><h2>Pro downloads</h2><p class=\"muted\" style=\"margin-top:-6px\">Files only Pro members can download: the Excel calculators and symbol libraries. Uploading a file with the same ID replaces it.</p>\n   <div class=\"jl\">${D.files.map(f => `<div class=\"ji\"><div><b>${esc(f.title)}</b><div class=\"muted\">${esc(f.name)} \u00b7 ${kb(f.size)} \u00b7 ${esc(f.grp)} \u00b7 ID ${esc(f.id)}</div>${f.desc ? `<div class=\"muted\">${esc(f.desc)}</div>` : ''}</div><div class=\"row\"><button class=\"btn red\" data-pfdel=\"${esc(f.id)}\">Delete</button></div></div>`).join('') || '<div class=\"card empty\">No files yet.</div>'}</div>\n   <form id=\"pfup\" style=\"display:grid;gap:12px;margin-top:14px\"><label>File<input name=\"file\" type=\"file\" required></label>\n    <div class=\"grid2\"><label>Title<input name=\"title\" maxlength=\"120\" placeholder=\"Pipe wall thickness (B31.3)\"></label><label>Group<input name=\"grp\" maxlength=\"40\" placeholder=\"Excel calculators\" list=\"pfgrp\"></label></div>\n    <datalist id=\"pfgrp\"><option value=\"Excel calculators\"><option value=\"CAD symbols\"></datalist>\n    <div class=\"grid2\"><label>Short description<input name=\"desc\" maxlength=\"400\"></label><label>ID (optional, to replace a file)<input name=\"id\" maxlength=\"40\" placeholder=\"wall-thickness\"></label></div>\n    <div class=\"row\"><button class=\"btn yel\" type=\"submit\">Upload</button><span class=\"status\" id=\"pfmsg\" role=\"status\"></span></div></form></div>\n  <div class=\"card\" style=\"margin-top:14px\"><h2>Give Pro to someone</h2><p class=\"muted\" style=\"margin-top:-6px\">For a manual payment, a reviewer or a lost key. Adds the days to any time they already have.</p>\n   <form id=\"pgr\" style=\"display:grid;gap:12px\"><div class=\"grid2\"><label>Email<input name=\"email\" type=\"email\" required></label><label>Name<input name=\"name\" maxlength=\"80\"></label></div>\n    <div class=\"grid2\"><label>Days<input name=\"days\" type=\"number\" min=\"1\" max=\"3650\" value=\"365\" required></label><label style=\"display:flex;gap:8px;align-items:center;margin-top:24px\"><input type=\"checkbox\" name=\"mail\" value=\"1\" ${D.mail ? 'checked' : 'disabled'}>Email the key</label></div>\n    <div class=\"row\"><button class=\"btn yel\" type=\"submit\">Give Pro</button><span class=\"status\" id=\"pgmsg\" role=\"status\"></span></div></form></div>\n  <h2 style=\"margin-top:20px\">Pro members</h2><div class=\"jl\">${D.keys.map(k => `<div class=\"ji${k.exp > now ? '' : ' hid'}\"><div><b>${esc(k.email || '')}</b><div class=\"muted\">${esc(k.key)} \u00b7 ${k.plan === 'y' ? 'Yearly' : 'Monthly'} \u00b7 ${k.exp > now ? 'active until ' : 'expired '}${day(k.exp)}</div></div>\n    <div class=\"row\"><button class=\"btn\" data-pmail=\"${esc(k.key)}\">Email key</button><button class=\"btn red\" data-prev=\"${esc(k.key)}\">Revoke</button></div></div>`).join('') || '<div class=\"card empty\">No Pro members yet.</div>'}</div>`;\n  document.getElementById('pfup').onsubmit = async e => { e.preventDefault(); const m = document.getElementById('pfmsg'); m.className = 'status'; m.textContent = 'Uploading\u2026';\n    try { loadPro((await api('/api/admin/pro/files', { method: 'POST', body: new FormData(e.target) })).message); } catch (err) { m.className = 'status err'; m.textContent = err.message; } };\n  document.getElementById('pgr').onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target), m = document.getElementById('pgmsg');\n    try { loadPro((await api('/api/admin/pro/grant', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: fd.get('email'), name: fd.get('name'), days: +fd.get('days'), mail: !!fd.get('mail') }) })).message); } catch (err) { m.className = 'status err'; m.textContent = err.message; } };\n}\napp.addEventListener('click', async e => {\n  const d = e.target.closest('[data-pfdel]'), r = e.target.closest('[data-prev]'), m = e.target.closest('[data-pmail]');\n  if (!d && !r && !m) return;\n  if (d && !confirm('Delete this Pro file? Members will no longer be able to download it.')) return;\n  if (r && !confirm('Revoke this Pro key? The member loses Pro immediately.')) return;\n  const [u, b] = d ? [`/api/admin/pro/files/${d.dataset.pfdel}/delete`, {}] : r ? ['/api/admin/pro/revoke', { key: r.dataset.prev }] : ['/api/admin/pro/mail', { key: m.dataset.pmail }];\n  try { loadPro((await api(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).message); } catch (err) { alert(err.message); }\n});\nconst ROOMS = { general: 'General', layout: 'Piping layout', modelling: '3D modelling', materials: 'Materials and specs', stress: 'Stress and supports', site: 'Construction and site', careers: 'Careers and industry' };\nasync function loadForum(msg) {\n  app.innerHTML = '<p class=\"muted\">Loading chat\u2026</p>';\n  let F; try { F = await api('/api/admin/forum'); } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; return; }\n  const story = (s, live) => `<div class=\"ji\"><div><b>${esc(s.title)}</b><div class=\"muted\">${esc(s.kind)} \u00b7 ${esc(s.name)}${s.role ? ' \u00b7 ' + esc(s.role) : ''} \u00b7 ${esc(s.date)}</div><p style=\"margin:6px 0 0;font-size:14px\">${esc(s.story)}</p>${s.lesson ? `<p class=\"muted\" style=\"margin:4px 0 0\">Lesson: ${esc(s.lesson)}</p>` : ''}</div>\n    <div class=\"row\">${live ? `<button class=\"btn\" data-st=\"unpublish\" data-id=\"${esc(s.id)}\">Hide</button>` : `<button class=\"btn pri\" data-st=\"approve\" data-id=\"${esc(s.id)}\">Publish</button>`}<button class=\"btn red\" data-st=\"delete\" data-id=\"${esc(s.id)}\">Delete</button></div></div>`;\n  const when = t => new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });\n  app.innerHTML = `<h1>Discussions</h1><p class=\"muted\">Chat messages appear on <a href=\"https://piperef.net/discussions.html\" target=\"_blank\" rel=\"noopener\">piperef.net/discussions.html</a> straight away. Delete anything that breaks the house rules; \"Delete all from sender\" removes every message from that network in the room.</p>\n  ${msg ? `<p class=\"status ok\">${esc(msg)}</p>` : ''}\n  ${F.pending.length ? `<h2 style=\"margin-top:18px\">Stories waiting for review (${F.pending.length})</h2><div class=\"jl\">${F.pending.map(s => story(s)).join('')}</div>` : ''}\n  ${Object.entries(F.rooms).map(([k, l]) => `<details class=\"card\" style=\"margin-top:12px\" ${l.length ? 'open' : ''}><summary><b>${esc(ROOMS[k] || k)}</b> <span class=\"muted\">${l.length} recent messages</span></summary><div class=\"jl\" style=\"margin-top:10px\">${l.map(m => `<div class=\"ji\"><div><span class=\"muted\">${esc(m.n)}${m.r ? ' \u00b7 ' + esc(m.r) : ''} \u00b7 ${when(m.at)}</span>${m.q ? `<div class=\"muted\" style=\"font-size:12.5px\">\u21aa replying to ${esc(m.q.n)}: ${esc(m.q.b)}</div>` : ''}<div style=\"font-size:14px;white-space:pre-wrap\">${esc(m.b)}</div></div><div class=\"row\"><button class=\"btn red\" data-cdel=\"${m.id}\" data-room=\"${k}\">Delete</button><button class=\"btn\" data-cdel=\"${m.id}\" data-room=\"${k}\" data-all=\"1\">Delete all from sender</button></div></div>`).join('') || '<p class=\"muted\">No messages yet.</p>'}</div></details>`).join('')}\n  ${F.live.length ? `<h2 style=\"margin-top:18px\">Published stories</h2><div class=\"jl\">${F.live.map(s => story(s, 1)).join('')}</div>` : ''}`;\n}\napp.addEventListener('click', async e => {\n  const d = e.target.closest('[data-cdel]'), s = e.target.closest('[data-st]');\n  if (!d && !s) return;\n  try {\n    if (d) { if (!confirm(d.dataset.all ? 'Delete every message from this sender in this room?' : 'Delete this message?')) return; const r = await api('/api/admin/forum/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ room: d.dataset.room, id: d.dataset.cdel, all: !!d.dataset.all }) }); loadForum(r.message); }\n    else { if (s.dataset.st === 'delete' && !confirm('Delete this story?')) return; const r = await api('/api/admin/stories/' + s.dataset.st, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: s.dataset.id }) }); loadForum(r.message); }\n  } catch (err) { alert(err.message); }\n});\nasync function loadCorr(msg) {\n  app.innerHTML = '<p class=\"muted\">Loading\u2026</p>';\n  let C; try { C = await api('/api/admin/corrections'); } catch (err) { app.innerHTML = `<p class=\"status err\">${esc(err.message)}</p>`; return; }\n  const ST = { submitted: 'Submitted', review: 'Under review', verified: 'Verified and corrected', closed: 'Closed, no change' };\n  let D = {}; try { D = (await api('/api/admin/corrections/datasets')).datasets || {}; } catch (e) {}\n  app.innerHTML = `<h1>Corrections and questions</h1><p class=\"muted\">Messages from the Contact form, with their reference numbers. Corrections appear in the public history on the Contact page once you move them past \"Submitted\". The email copy still arrives as before.</p>\n  ${msg ? `<p class=\"status ok\">${esc(msg)}</p>` : ''}\n  <details class=\"card\" style=\"margin-top:12px\"><summary><b>Data versions</b> <span class=\"muted\">shown on each page's version chip and in the correction form</span></summary>\n   <table style=\"width:100%;border-collapse:collapse;margin-top:10px;font-size:14px\"><thead><tr><th style=\"text-align:left\">Page</th><th style=\"text-align:left\">Version</th><th style=\"text-align:left\">Date</th></tr></thead><tbody>${Object.entries(D).sort().map(([k, x]) => `<tr><td>${esc(k)}</td><td>v${esc(x.v)}</td><td>${esc(x.date)}</td></tr>`).join('')}</tbody></table>\n   <form id=\"dsf\" class=\"row\" style=\"margin-top:10px;align-items:end\"><label>Page<select name=\"key\">${Object.keys(D).sort().map(k => `<option>${esc(k)}</option>`).join('')}</select></label><label>New version<input name=\"v\" placeholder=\"1.1\" style=\"width:90px\"></label><label>Date<input name=\"date\" type=\"date\"></label><button class=\"btn pri\" type=\"submit\">Update version</button></form>\n   <p class=\"muted\" style=\"margin:8px 0 0\">Setting a correction to \"Verified and corrected\" with a new data version updates this automatically.</p></details>\n  <div class=\"jl\" style=\"margin-top:12px\">${C.items.map(c => `<form class=\"card cr-f\" data-ref=\"${esc(c.ref)}\" style=\"display:grid;gap:8px;padding:14px\">\n    <div class=\"row\" style=\"justify-content:space-between\"><b>${esc(c.ref)}</b><span class=\"muted\">${esc(c.type)} \u00b7 ${esc(c.page || 'no page')} \u00b7 ${esc(c.submitted)} \u00b7 ${esc(c.name || 'no name')}${c.email ? ' \u00b7 ' + esc(c.email) : ''}</span></div>\n    ${c.item ? `<div class=\"muted\">Reference: ${esc(c.item)}</div>` : ''}<div style=\"white-space:pre-wrap;font-size:14px\">${esc(c.message)}</div>\n    <div class=\"grid2\"><label>Status<select name=\"status\">${Object.entries(ST).map(([k, v]) => `<option value=\"${k}\"${c.status === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label>New data version (if changed)<input name=\"to\" value=\"${esc(c.to || '')}\" placeholder=\"e.g. 1.1\"></label></div>\n    <label>Outcome shown to the public<input name=\"summary\" value=\"${esc(c.summary || '')}\" maxlength=\"500\"></label><label>Note for the history (optional)<input name=\"note\" maxlength=\"300\"></label>\n    <div class=\"row\"><button class=\"btn pri\" type=\"submit\">Save</button><button class=\"btn red\" type=\"button\" data-crdel=\"${esc(c.ref)}\">Delete</button></div></form>`).join('') || '<div class=\"card empty\">No messages yet.</div>'}</div>`;\n  const dsf = document.getElementById('dsf'); if (dsf) dsf.onsubmit = async e => { e.preventDefault(); try { const r = await api('/api/admin/corrections/datasets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(dsf))) }); loadCorr(r.message); } catch (err) { alert(err.message); } };\n  app.querySelectorAll('.cr-f').forEach(f => f.onsubmit = async e => { e.preventDefault(); try { const r = await api('/api/admin/corrections/update', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: f.dataset.ref, ...Object.fromEntries(new FormData(f)) }) }); loadCorr(r.message); } catch (err) { alert(err.message); } });\n}\napp.addEventListener('click', async e => { const d = e.target.closest('[data-crdel]'); if (!d || !confirm('Delete ' + d.dataset.crdel + '?')) return; try { const r = await api('/api/admin/corrections/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref: d.dataset.crdel }) }); loadCorr(r.message); } catch (err) { alert(err.message); } });\nif (KEY) loadBooks().catch(() => { KEY = ''; });\n</script>\n</body></html>\n";
