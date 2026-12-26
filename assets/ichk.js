/* Iso checker (Pipe Ref Pro): check one isometric against the P&IDs, the piping spec (PMS), the stress isometrics and its
   previous revision, all from the active project, on one screen. Automatic first-pass checks, a checklist and an Excel report.
   Files are read in this browser only (pdf.js, Apache-2.0); nothing is uploaded. */
import * as PRO from './procore.js?v=20261228a';
import * as PJ from './proj.js?v=20261228a';
import {parsePDF, parsePCF, combine} from './imcore.js?v=20261228a';
import {lib, readPage, U, LINE1, LINE2} from './pidtext.js?v=20261228a';
import {xlsx, save as saveFile} from './xlsxw.js?v=20261228a';
import {Markup, snapper, exportPdf} from './mk.js?v=20261228a';
import {View, viewCss, tbHTML, loadPic, pdfLib} from './view.js?v=20261228a';
const P = document.getElementById('p-ichk');
const $ = s => P.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const N = s => U(String(s || '')).replace(/GRADE/g, 'GR').replace(/[\s.\-_,\/()]/g, '');

viewCss('#p-ichk');
if (!document.getElementById('ik-css')) { const st = document.createElement('style'); st.id = 'ik-css'; st.textContent = `
#p-ichk .ik-note{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;color:var(--ink-2);background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 14px;margin:14px 0}
#p-ichk .ik-warn{background:#FFFBEB;border-color:#FCD34D;color:#78350F}:root[data-theme=dark] #p-ichk .ik-warn{background:#2a2108;border-color:#6b5414;color:#fde68a}
#p-ichk .ik-note svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;margin-top:1px}
#p-ichk .ik-b{font:inherit;font-size:13.5px;font-weight:600;border-radius:9px;padding:0 13px;min-height:38px;border:1px solid var(--rule-strong,#CBD5E1);background:var(--sheet);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#p-ichk .ik-b.pri{background:var(--accent);border-color:var(--accent);color:#fff}#p-ichk .ik-b:disabled{opacity:.45;cursor:not-allowed}
#p-ichk .ik-b:focus-visible,#p-ichk button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#p-ichk .ik-empty{border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:22px;display:grid;gap:12px;max-width:760px}
#p-ichk .ik-empty h2{margin:0;font-size:18px}#p-ichk .ik-empty p{margin:0;color:var(--ink-2);line-height:1.55}#p-ichk .ik-empty ul{margin:0;padding-left:20px;color:var(--ink-2);line-height:1.6}
#p-ichk .ik-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#p-ichk .ik-app{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;margin:16px 0 28px}
#p-ichk .ik-side{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);display:flex;flex-direction:column;min-height:0;max-height:calc(100vh - 140px);position:sticky;top:76px}
#p-ichk .ik-side h3{margin:0;padding:12px 14px 8px;font-size:14px}#p-ichk .ik-side .ik-f{padding:0 12px 10px}
#p-ichk .ik-side input{width:100%;font:inherit;font-size:13.5px;padding:7px 10px;border:1px solid var(--rule);border-radius:9px;background:var(--paper);color:var(--ink)}
#p-ichk .ik-list{list-style:none;margin:0;padding:0 6px 8px;overflow:auto}
#p-ichk .ik-list li{padding:8px 10px;border-radius:9px;cursor:pointer;display:grid;gap:2px;font-size:13px}
#p-ichk .ik-list li:hover{background:var(--paper)}#p-ichk .ik-list li.on{background:var(--accent-soft,#EEF3FD);box-shadow:inset 3px 0 0 var(--accent)}
#p-ichk .ik-list b{font-size:13.5px;overflow-wrap:anywhere}#p-ichk .ik-list small{color:var(--muted)}
#p-ichk .ik-st{font-size:11.5px;font-weight:700;border-radius:999px;padding:1px 8px;justify-self:start}
#p-ichk .ik-st.ok{background:#DCFCE7;color:#166534}#p-ichk .ik-st.bad{background:#FEE2E2;color:#991B1B}#p-ichk .ik-st.part{background:#FEF3C7;color:#92400E}
:root[data-theme=dark] #p-ichk .ik-st.ok{background:#12301f;color:#86efac}:root[data-theme=dark] #p-ichk .ik-st.bad{background:#3b1515;color:#fca5a5}:root[data-theme=dark] #p-ichk .ik-st.part{background:#3a2d0b;color:#fcd34d}
#p-ichk .ik-main{display:grid;gap:14px;min-width:0}
#p-ichk .ik-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}#p-ichk .ik-head h2{margin:0;font-size:18px;margin-right:auto;overflow-wrap:anywhere}
#p-ichk .ik-head small{display:block;font-size:13px;color:var(--muted);font-weight:500;margin-top:2px}
#p-ichk .ik-split{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#p-ichk .ik-pane{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);display:flex;flex-direction:column;min-width:0;overflow:hidden}
#p-ichk .ik-ph{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--rule);flex-wrap:wrap;font-size:13px}
#p-ichk .ik-ph b{margin-right:auto;font-size:13.5px}
#p-ichk .ik-tabs{display:flex;gap:4px;flex-wrap:wrap;margin-right:auto}
#p-ichk .ik-tabs button{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--rule);background:var(--paper);color:var(--ink-2);border-radius:999px;padding:4px 10px;cursor:pointer}
#p-ichk .ik-tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}#p-ichk .ik-tabs button i{font-style:normal;opacity:.75;margin-left:3px}
#p-ichk .ik-pg{display:flex;gap:4px;align-items:center;color:var(--muted)}#p-ichk .ik-pg button{width:28px;height:28px;border-radius:8px;border:1px solid var(--rule);background:var(--sheet);color:var(--ink);cursor:pointer}
#p-ichk .ik-cols{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px}
#p-ichk .ik-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;display:grid;gap:10px;align-content:start}
#p-ichk .ik-card h3{margin:0;font-size:15px;display:flex;align-items:center;gap:8px}#p-ichk .ik-card h3 small{font-weight:500;color:var(--muted);font-size:12.5px;margin-left:auto}
#p-ichk .ik-ck{display:grid;grid-template-columns:22px 1fr;gap:4px 8px;padding:9px 10px;border:1px solid var(--rule);border-radius:10px;font-size:13.5px;line-height:1.45}
#p-ichk .ik-ck.go{cursor:pointer}#p-ichk .ik-ck.go:hover{border-color:var(--accent)}
#p-ichk .ik-ck .ic{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font:800 12px/1 system-ui;color:#fff;margin-top:1px}
#p-ichk .ik-ck.pass .ic{background:#16A34A}#p-ichk .ik-ck.fail .ic{background:#DC2626}#p-ichk .ik-ck.warn .ic{background:#D97706}#p-ichk .ik-ck.info .ic{background:#2563EB}#p-ichk .ik-ck.skip .ic{background:#94A3B8}
#p-ichk .ik-ck .d{grid-column:2;color:var(--ink-2);font-size:13px}#p-ichk .ik-ck .d ul{margin:4px 0 0;padding-left:18px}#p-ichk .ik-ck .d li{margin:1px 0}
#p-ichk .ik-ck .d code{font:12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--paper);border-radius:4px;padding:0 3px}
#p-ichk .ik-man{display:grid;gap:6px}
#p-ichk .ik-mi{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px solid var(--rule);font-size:13.5px}
#p-ichk .ik-mi:first-child{border-top:0}
#p-ichk .ik-seg{display:inline-flex;border:1px solid var(--rule);border-radius:8px;overflow:hidden}
#p-ichk .ik-seg button{font:inherit;font-size:12px;font-weight:650;border:0;border-left:1px solid var(--rule);background:var(--sheet);color:var(--muted);padding:5px 9px;cursor:pointer}
#p-ichk .ik-seg button:first-child{border-left:0}
#p-ichk .ik-seg button.on[data-v=ok]{background:#16A34A;color:#fff}#p-ichk .ik-seg button.on[data-v=issue]{background:#DC2626;color:#fff}#p-ichk .ik-seg button.on[data-v=na]{background:#64748B;color:#fff}
#p-ichk .ik-mi input{grid-column:1/-1;font:inherit;font-size:13px;padding:6px 9px;border:1px solid var(--rule);border-radius:8px;background:var(--paper);color:var(--ink)}
#p-ichk .ik-mi input[hidden]{display:none}
#p-ichk .ik-card>label{display:grid;gap:6px}
#p-ichk textarea{font:inherit;font-size:13.5px;padding:8px 10px;border:1px solid var(--rule);border-radius:10px;background:var(--paper);color:var(--ink);min-height:70px;resize:vertical}
#p-ichk .ik-busy{color:var(--muted);font-size:13.5px;margin:0}#p-ichk .ik-busy:empty{display:none}
#p-ichk .ik-bom{max-height:280px;overflow:auto;border:1px solid var(--rule);border-radius:10px}
#p-ichk .ik-bom table{width:100%;border-collapse:collapse;font-size:12.5px}#p-ichk .ik-bom th,#p-ichk .ik-bom td{padding:5px 8px;border-bottom:1px solid var(--rule);text-align:left;vertical-align:top}
#p-ichk .ik-bom th{position:sticky;top:0;background:var(--paper);font-weight:650}#p-ichk .ik-bom tr.bad td{background:rgba(220,38,38,.07)}
#p-ichk .ik-ver{display:inline-block;vertical-align:middle;margin-left:8px;font-size:13px;font-weight:700;letter-spacing:0;color:var(--accent);background:var(--accent-soft,#EEF3FD);border:1px solid var(--accent);border-radius:999px;padding:2px 10px}
#p-ichk .ik-vlog{font-size:13.5px;color:var(--ink-2);margin:0 0 6px}#p-ichk .ik-vlog summary{cursor:pointer;color:var(--muted);font-weight:600}
#p-ichk .ik-vlog[open]{background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 14px;margin:6px 0 10px;max-width:760px}
#p-ichk .ik-vlog h4{margin:10px 0 4px;font-size:14px;color:var(--ink)}#p-ichk .ik-vlog h4 small{font-weight:500;color:var(--muted);margin-left:6px}#p-ichk .ik-vlog ul{margin:0;padding-left:20px;line-height:1.55}
#p-ichk .ik-trust{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0 0}
#p-ichk .ik-badge{display:inline-flex;align-items:center;gap:8px;background:#DCFCE7;color:#14532D;border:1px solid #86EFAC;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:700}
:root[data-theme=dark] #p-ichk .ik-badge{background:#12301f;color:#bbf7d0;border-color:#166534}#p-ichk .ik-badge svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2}
#p-ichk .ik-trust details{font-size:13.5px;color:var(--ink-2)}#p-ichk .ik-trust summary{cursor:pointer;color:var(--accent);font-weight:600}
#p-ichk .ik-trust details[open]{flex-basis:100%;background:var(--paper);border:1px solid var(--rule);border-radius:12px;padding:10px 14px;line-height:1.55}
#p-ichk .ik-trust details ul{margin:6px 0 0;padding-left:20px}
#p-ichk .ik-help{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);margin:14px 0;padding:0 16px}
#p-ichk .ik-help>summary{cursor:pointer;font-weight:700;font-size:15px;padding:12px 0;list-style-position:inside}
#p-ichk .ik-help ol{margin:0 0 12px;padding-left:22px;display:grid;gap:8px;line-height:1.5;font-size:14px;color:var(--ink-2)}#p-ichk .ik-help ol b{color:var(--ink)}
#p-ichk .ik-help .lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--ink-2);padding:0 0 14px}
#p-ichk .ik-help .lg span{display:inline-flex;align-items:center;gap:6px}#p-ichk .ik-help .lg i{width:18px;height:18px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font:800 11px/1 system-ui;font-style:normal}
#p-ichk .ik-lay{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;font-size:13.5px}
#p-ichk .ik-lay>b{font-size:13.5px}
#p-ichk .ik-seg2{display:inline-flex;border:1px solid var(--rule-strong,#CBD5E1);border-radius:999px;overflow:hidden}
#p-ichk .ik-seg2 button{font:inherit;font-size:13px;font-weight:650;border:0;border-left:1px solid var(--rule);background:var(--sheet);color:var(--ink-2);padding:6px 13px;cursor:pointer}
#p-ichk .ik-seg2 button:first-child{border-left:0}#p-ichk .ik-seg2 button[aria-pressed=true]{background:var(--accent);color:#fff}
#p-ichk .ik-ovc{display:inline-flex;gap:8px 14px;align-items:center;flex-wrap:wrap}#p-ichk .ik-ovc[hidden]{display:none}
#p-ichk .ik-ovc label{display:inline-flex;gap:6px;align-items:center;font-size:13px}#p-ichk .ik-ovc input[type=range]{width:120px}
#p-ichk .ik-lg{display:inline-flex;gap:10px;align-items:center;font-size:12.5px;color:var(--ink-2)}#p-ichk .ik-lg i{display:inline-block;width:14px;height:4px;border-radius:2px;margin-right:4px;vertical-align:middle}
#p-ichk .ik-split.stack,#p-ichk .ik-split.over,#p-ichk .ik-split.win{grid-template-columns:1fr}
#p-ichk .ik-split.over .ik-pane.ref,#p-ichk .ik-split.win .ik-pane.ref{order:-1}#p-ichk .ik-split.over #ikRefV,#p-ichk .ik-split.over #ikSnap,#p-ichk .ik-split.win #ikRefV,#p-ichk .ik-split.win #ikSnap{display:none}
#p-ichk .ik-split.stack .ik-v,#p-ichk .ik-split.over .ik-v,#p-ichk .ik-split.win .ik-v{height:min(78vh,860px)}
#p-ichk .ik-ovn{font-size:12.5px;color:var(--muted);padding:8px 10px;margin:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#p-ichk .ik-split:not(.over):not(.win) .ik-ovn{display:none}
#p-ichk .ik-ovn button{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--accent);background:var(--sheet);color:var(--accent);border-radius:999px;padding:3px 11px;cursor:pointer}
#p-ichk .ik-conf{font-size:11px;font-weight:700;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:1px;border:1px solid var(--rule);color:var(--ink-2);background:var(--paper);white-space:nowrap}
#p-ichk .ik-conf.High{border-color:#86EFAC;color:#166534;background:#F0FDF4}#p-ichk .ik-conf.Low{border-color:#FCD34D;color:#92400E;background:#FFFBEB}
:root[data-theme=dark] #p-ichk .ik-conf.High{background:#12301f;color:#86efac;border-color:#166534}:root[data-theme=dark] #p-ichk .ik-conf.Low{background:#3a2d0b;color:#fcd34d;border-color:#6b5414}
#p-ichk .ik-acts{grid-column:2;display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
#p-ichk .ik-acts button,#p-ichk .ik-hlb{font:inherit;font-size:12.5px;font-weight:650;border:1px solid var(--accent);background:var(--sheet);color:var(--accent);border-radius:999px;padding:3px 11px;cursor:pointer}
#p-ichk .ik-acts button:hover{background:var(--accent);color:#fff}#p-ichk .ik-hlb[hidden]{display:none}
@media(max-width:1100px){#p-ichk .ik-split,#p-ichk .ik-cols {grid-template-columns:1fr}}
@media(max-width:860px){#p-ichk .ik-app{grid-template-columns:1fr}#p-ichk .ik-side{position:static;max-height:300px}#p-ichk .ik-v{height:58vh}}
`; document.head.appendChild(st); }

/* ------------------------------------------------------------ reading the project */
const LSG = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, LSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const S = {proj: null, recs: [], docs: new Map(), isos: [], cur: null, idx: null, tab: 'pid', ref: {}, data: {}, filter: '', hl: null,
  layout: ['side', 'stack', 'over'].includes(LSG('pr_ik_layout')) ? LSG('pr_ik_layout') : 'side', ovA: +LSG('pr_ik_ova', 60) || 60, ovC: LSG('pr_ik_ovc', '1') === '1'};
const LS = 'ichk';
async function docOf(rec) { if (S.docs.has(rec.id)) return S.docs.get(rec.id); const L = await lib(); const d = await L.getDocument({data: new Uint8Array(await rec.data.arrayBuffer())}).promise; S.docs.set(rec.id, d); return d; }
const isPdf = r => /\.pdf$/i.test(r.name) || /pdf/.test(r.type || '');
/* a line number into its parts; works for 6"-P-10001-A1A-H and P-10001-6"-A1A */
function parseLine(s) { const u = U(s || ''); let m = LINE1.exec(u);
  if (m) { const i = m[1].search(new RegExp('\\s*[-_ ]\\s*' + m[2] + '\\s*[-_ ]\\s*' + m[3])); return {raw: m[1], size: sz(i > 0 ? m[1].slice(0, i) : ''), fluid: m[2], num: m[3], cls: m[4], ins: m[5] || ''}; }
  m = LINE2.exec(u); if (m) return {raw: m[1], size: sz(m[4]), fluid: m[2], num: m[3], cls: m[5], ins: m[6] || ''};
  return null; }
const sz = s => String(s || '').replace(/["\s]|IN|NB|''/g, '').replace(/^0+(?=\d)/, '');
const key = p => p ? (p.fluid + '-' + p.num) : '';
const revCmp = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, {numeric: true});
const base = n => String(n).replace(/\.[a-z0-9]+$/i, '').replace(/(?:^|[_\-\s.(])(?:REV|R)[_\-\s.]?[A-Z0-9]{1,4}(?=[_\-\s.)]|$)/i, '').replace(/[_\-\s.]+$/, '').toUpperCase();

async function load() {
  S.proj = await PJ.active(); S.recs = S.proj ? await PJ.files(S.proj.id) : []; S.docs.clear(); S.idx = null; S.data = (S.proj && S.proj.settings && S.proj.settings[LS]) || {};
  S.isos = []; const isoRecs = S.recs.filter(r => r.kind === 'iso');
  for (const r of isoRecs) S.isos.push({rec: r, line: '', p: null, rows: null, text: '', kind: isPdf(r) ? 'PDF' : 'PCF', base: base(r.name)});
  paint(); if (!S.isos.length) return;
  /* read the line number of every iso (text only, quick) */
  const L = await lib();
  for (const it of S.isos) { try { const buf = new Uint8Array(await it.rec.data.arrayBuffer());
      const r = it.kind === 'PDF' ? await parsePDF(buf, it.rec.name, L) : parsePCF(new TextDecoder().decode(buf), it.rec.name);
      it.rows = r.rows; it.tables = r.tables || []; it.pages = null; it.text = r.text || ''; it.note = r.note || ''; it.line = r.line || ''; it.p = parseLine(it.line) || parseLine(it.rec.name); } catch (e) { it.note = 'This file could not be read.'; } }
  /* latest revision of each iso; the others are kept as its history */
  const groups = new Map(); for (const it of S.isos) { const k = it.base + '|' + (key(it.p) || it.base); (groups.get(k) || groups.set(k, []).get(k)).push(it); }
  for (const g of groups.values()) { g.sort((a, b) => revCmp(a.rec.rev, b.rec.rev)); g.forEach((it, i) => { it.older = g.slice(0, i).reverse(); it.latest = i === g.length - 1; }); }
  paintList(); if (!S.cur || !S.isos.some(i => i.rec.id === S.cur)) { const f = S.isos.find(i => i.latest); if (f) open(f.rec.id); } }

/* index of the reference files: line numbers on P&IDs, spec pages by class, stress iso pages; built once per project */
async function index() { if (S.idx) return S.idx; const I = {pid: [], spec: [], stress: [], classes: []}; const bar = $('#ikBusy');
  const say = t => { if (bar) bar.textContent = t; };
  for (const r of S.recs.filter(r => r.kind === 'pid' && isPdf(r))) { try { const d = await docOf(r);
      for (let n = 1; n <= d.numPages; n++) { say(`Reading P&IDs: ${r.name} sheet ${n}…`); const pg = await readPage(await d.getPage(n));
        for (const run of pg.runs) { const p = parseLine(run.s); if (p) I.pid.push({rec: r, n, p, b: run.b, s: U(run.s)}); } } } catch (e) {} }
  for (const r of S.recs.filter(r => r.kind === 'spec' && isPdf(r))) { try { const d = await docOf(r); let prev = '';
      for (let n = 1; n <= d.numPages; n++) { if (n % 5 === 1) say(`Reading the piping spec: page ${n} of ${d.numPages}…`); const ls = await specLines(await d.getPage(n)), text = ls.join('\n');
        let c = classOf(ls.slice(0, 8).join('\n')) || classOf(text); if (!c && prev && text.length > 200 && !/index|contents|general notes/i.test(ls.slice(0, 6).join(' '))) c = prev;
        I.spec.push({rec: r, n, ls, text, nt: N(text), cls: c}); if (c) prev = c; } } catch (e) {} }
  I.classes = [...new Set(I.spec.map(p => p.cls).filter(Boolean))];
  for (const r of S.recs.filter(r => r.kind === 'stress' && isPdf(r))) { try { const d = await docOf(r);
      for (let n = 1; n <= d.numPages; n++) { say(`Reading stress isometrics: ${r.name} page ${n}…`); const pg = await readPage(await d.getPage(n)), text = pg.runs.map(x => x.s).join('\n');
        const lines = pg.runs.map(x => ({p: parseLine(x.s), b: x.b})).filter(x => x.p); I.stress.push({rec: r, n, text, runs: pg.runs, lines}); } } catch (e) {} }
  say(''); return (S.idx = I); }
async function specLines(pg) { const tc = await pg.getTextContent(), rows = [];
  for (const it of tc.items) { if (!it.str || !it.str.trim()) continue; const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || 8;
    let r = rows.find(r => Math.abs(r.y - y) < Math.max(r.h, h) * .5); if (!r) { r = {y, h, its: []}; rows.push(r); } r.its.push({x, s: it.str, w: it.width || 0}); }
  rows.sort((a, b) => b.y - a.y);
  return rows.map(r => { r.its.sort((a, b) => a.x - b.x); let o = '', end = null; for (const t of r.its) { if (end !== null) { const g = t.x - end; o += g > r.h * 1.6 ? ' | ' : (g > r.h * .12 ? ' ' : ''); } o += t.s; end = t.x + t.w; } return o.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
const CLS_RE = /(?:piping\s+)?(?:class|spec(?:ification)?)\s*(?:no\.?|code)?\s*[:#\-]?\s*([A-Z0-9]{1,3}[A-Z0-9\-]{1,6})\b/gi;
function classOf(text) { const m = {}; for (const x of text.matchAll(CLS_RE)) { const c = x[1].toUpperCase(); if (/\d/.test(c) && /[A-Z]/.test(c) && c.length >= 2 && c.length <= 8) m[c] = (m[c] || 0) + 1; }
  const k = Object.keys(m).sort((a, b) => m[b] - m[a]); return k.length === 1 || (k.length > 1 && m[k[0]] > m[k[1]]) ? k[0] : ''; }

/* ------------------------------------------------------------ the checks */
const TAG_RE = /\b(?:PS|SP|PSS|SH|GD|GS|AN|RS|HG|SPR|LS|SU|PSU|SPS|PSP)\s?-?\s?\d{1,5}[A-Z]?\b/g;
const tagsOf = t => { const m = new Map(); for (const x of U(t).matchAll(TAG_RE)) { const k = x[0].replace(/[\s-]/g, ''); if (!m.has(k)) m.set(k, x[0].replace(/\s+/g, '')); } return m; };
/* what a material list row asks of the spec: material grades, schedule or wall, pressure rating, facing */
function wants(desc) { const u = U(desc), out = [];
  for (const m of u.matchAll(/\b(?:ASTM\s*)?([AB])\s?(\d{2,4})\b/g)) out.push({t: m[1] + m[2], any: [m[1] + m[2]]});
  for (const m of u.matchAll(/\b(?:GR|GRADE)\.?\s*([A-Z0-9]{1,5})\b/g)) out.push({t: 'GR ' + m[1], any: ['GR' + m[1]]});
  for (const m of u.matchAll(/\b(WP[A-Z0-9]{1,6}|F\d{1,3}[A-Z]?|TP\s?\d{3}[A-Z]?|LF\d|B7M?|2HM?|WPHY\d{2})\b/g)) out.push({t: m[1], any: [m[1].replace(/\s/g, '')]});
  for (const m of u.matchAll(/\bSCH(?:EDULE)?\.?\s*(\d{2,3}S?|XXS|XS|STD)\b/g)) out.push({t: 'SCH ' + m[1], any: ['SCH' + m[1], m[1] === '40' ? 'STD' : 'SCH' + m[1], m[1] === '80' ? 'XS' : 'SCH' + m[1]]});
  for (const m of u.matchAll(/\b(?:CL(?:ASS)?\.?\s*(\d{3,4})|(\d{3,4})\s*(?:#|LBS?\b))/g)) { const r = m[1] || m[2]; if (/^(150|300|400|600|900|1500|2500|3000|6000|9000)$/.test(r)) out.push({t: 'Class ' + r, any: ['CL' + r, 'CLASS' + r, r + '#', r + 'LB', r + 'LBS']}); }
  for (const m of u.matchAll(/\b(RTJ|RF|FF)\b/g)) out.push({t: m[1], any: [m[1]]});
  const seen = new Set(); return out.filter(w => !seen.has(w.t) && seen.add(w.t)); }
function textDiff(a, b) { const bag = t => { const m = new Map(); for (const l of String(t).split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(s => s.length > 1)) m.set(l, (m.get(l) || 0) + 1); return m; };
  const A = bag(a), B = bag(b), rem = [], add = []; for (const [k, v] of A) { const d = v - (B.get(k) || 0); for (let i = 0; i < d; i++) rem.push(k); } for (const [k, v] of B) { const d = v - (A.get(k) || 0); for (let i = 0; i < d; i++) add.push(k); } return {rem, add}; }

/* the iso's own text with positions (page units), and where the material list rows and tables sit on the page */
const inBox = (r, bs) => (bs || []).some(b => b && r.cx >= b[0] && r.cx <= b[2] && r.cy >= b[1] && r.cy <= b[3]);
async function isoPages(it) { if (it.pages) return it.pages; if (it.kind !== 'PDF') return (it.pages = []);
  const d = await docOf(it.rec), out = [];
  for (let n = 1; n <= d.numPages; n++) { const pg = await d.getPage(n), vp = pg.getViewport({scale: 1}), rp = await readPage(pg); out.push({n, vp, runs: rp.runs}); }
  const box = (n, rb) => { const v = out[n - 1] && out[n - 1].vp; if (!v || !rb) return null; const [a, b] = v.convertToViewportPoint(rb[0], rb[1]), [c, e] = v.convertToViewportPoint(rb[2], rb[3]); return [Math.min(a, c), Math.min(b, e), Math.max(a, c), Math.max(b, e)]; };
  for (const r of it.rows || []) if (r.rb) r.box = box(r.pg, r.rb);
  for (const p of out) p.tables = (it.tables || []).filter(t => t.pg === p.n).map(t => box(p.n, t.rb));
  return (it.pages = out); }
const rowsAt = rows => rows.filter(r => r.box).map(r => ({pg: r.pg, b: r.box}));
const runsAt = (it, test, max = 40) => { const o = []; for (const p of it.pages || []) for (const r of p.runs) if (test(U(r.s), r, p) && o.length < max) o.push({pg: p.n, b: r.b}); return o; };

/* drawing vs material list: every item number (PT NO) in the list should be called out on the drawing */
function calloutCheck(it) { const T = 'Drawing vs material list';
  if (it.kind !== 'PDF') return [{s: 'skip', t: T, d: 'PCF file: there is no drawing to compare with the material list.'}];
  const rows = (it.rows || []).filter(r => /^\d{1,3}$/.test(r.pt || ''));
  if (!rows.length) return [{s: 'skip', t: T, d: 'No item-number column (PT NO) could be read in the material list, so the callouts on the drawing cannot be matched to it. Compare them by eye.'}];
  const pts = new Map(); for (const r of rows) { const k = +r.pt; (pts.get(k) || pts.set(k, []).get(k)).push(r); }
  const max = Math.max(...pts.keys()), seen = new Map();
  for (const p of it.pages) for (const r of p.runs) { if (!/^\d{1,3}$/.test(r.s) || inBox(r, p.tables)) continue; const k = +r.s; if (!k || k > max) continue; (seen.get(k) || seen.set(k, []).get(k)).push({pg: p.n, b: r.b}); }
  const miss = [...pts].filter(([k]) => !seen.has(k)).sort((a, b) => a[0] - b[0]), few = [];
  for (const [k, rs] of pts) { const q = rs.reduce((a, r) => a + r.qty, 0), c = (seen.get(k) || []).length; if (rs.every(r => r.unit === 'nos') && c && q >= 2 && q <= 30 && Math.round(q) === q && c < q) few.push([k, rs[0], c, q]); }
  const out = [];
  out.push(miss.length ? {s: 'warn', conf: 'Medium', t: `${miss.length} item${miss.length > 1 ? 's' : ''} in the list not called out on the drawing`, where: rowsAt(miss.flatMap(x => x[1])),
      d: `These item numbers are in the material list but no matching callout was found on the drawing. The item may be missing from the drawing, or listed by mistake:<ul>${miss.slice(0, 12).map(([k, rs]) => `<li><b>${k}</b>: ${esc(rs[0].size)} ${esc(rs[0].desc)}</li>`).join('')}</ul>${miss.length > 12 ? `<small>and ${miss.length - 12} more.</small>` : ''}`}
    : {s: 'pass', conf: 'Medium', t: 'Every item in the list is called out on the drawing', where: [...seen.values()].flat(), d: `All ${pts.size} item numbers in the material list were found as callouts on the drawing.`});
  if (few.length) out.push({s: 'info', conf: 'Low', t: `${few.length} item${few.length > 1 ? 's' : ''} called out fewer times than the list quantity`, where: few.flatMap(([k]) => seen.get(k)),
    d: `Some iso styles call out a repeated item only once, so this may be fine. Count them on the drawing:<ul>${few.slice(0, 10).map(([k, r, c, q]) => `<li><b>${k}</b> ${esc(r.size)} ${esc(r.desc)}: drawn ${c}×, list says ${q}</li>`).join('')}</ul>`});
  return out; }

/* weld numbers: in sequence, no repeats, field welds marked */
const WRX = /^(FFW|FW|SW|W)\s?-?\s?0*(\d{1,4})$/;
function weldCheck(it) {
  if (it.kind !== 'PDF') return [{s: 'skip', t: 'Weld numbers', d: 'PCF file: weld numbers are added when the iso is drawn. Check them on the PDF iso.'}];
  const W = [], listPg = new Set();
  for (const p of it.pages) for (const r of p.runs) { const u = U(r.s); if (/WELD\s*(NO|LIST|SUMMARY|LOG|MAP)/.test(u)) listPg.add(p.n); const m = WRX.exec(u); if (m && !inBox(r, p.tables)) W.push({k: m[1], n: +m[2], pg: p.n, b: r.b, s: u}); }
  if (!W.length) return [{s: 'info', conf: 'Medium', t: 'No weld numbers read', d: 'No labels like W1, SW2 or FW3 were found on the drawing. If this iso style numbers welds another way, or only in a weld list, check them by eye.'}];
  const out = [], mixed = new Set(W.map(w => w.n)).size < new Set(W.map(w => w.k + w.n)).size;
  const groups = mixed ? [...new Set(W.map(w => w.k))].map(k => [k, W.filter(w => w.k === k)]) : [['', W]];
  const gaps = [], dups = [];
  for (const [k, ws] of groups) { const ns = new Set(ws.map(w => w.n)), max = Math.max(...ns); for (let i = 1; i <= max; i++) if (!ns.has(i)) gaps.push((k || '') + i);
    const by = new Map(); for (const w of ws) (by.get(w.n) || by.set(w.n, []).get(w.n)).push(w);
    for (const [n, a] of by) if (a.length > 1 && !a.some(w => listPg.has(w.pg)) && a.some((w, i) => i && Math.hypot(w.b[0] - a[0].b[0], w.b[1] - a[0].b[1]) > 20)) dups.push([(k || a[0].k) + n, a]); }
  const fw = W.filter(w => w.k === 'FW' || w.k === 'FFW'), tooMany = gaps.length > 15;
  const at = ids => W.filter(w => ids.includes(w.n)).map(w => ({pg: w.pg, b: w.b}));
  if (dups.length) out.push({s: 'fail', conf: 'Medium', t: `${dups.length} weld number${dups.length > 1 ? 's' : ''} used twice`, where: dups.flatMap(([, a]) => a.map(w => ({pg: w.pg, b: w.b}))),
    d: `The same weld number appears at two places on the drawing: <b>${esc(dups.map(x => x[0]).join(', '))}</b>. Each weld needs its own number for the weld log and NDE records.`});
  if (gaps.length && !tooMany) out.push({s: 'warn', conf: 'Medium', t: `Weld numbers missing from the sequence`, where: at(gaps.map(g => +String(g).replace(/\D/g, '')).flatMap(n => [n - 1, n + 1])),
    d: `${W.length} weld labels read, numbered up to ${Math.max(...W.map(w => w.n))}. Not found: <b>${esc(gaps.join(', '))}</b>. A number may be missing, or the weld is on another sheet.`});
  if (!dups.length && (!gaps.length || tooMany)) out.push({s: tooMany ? 'info' : 'pass', conf: 'Medium', t: tooMany ? 'Weld numbers read (not in one sequence)' : 'Weld numbers in sequence, no repeats', where: W.map(w => ({pg: w.pg, b: w.b})),
    d: `${W.length} weld label${W.length > 1 ? 's' : ''} read${tooMany ? '. They do not run as one sequence (this style may number by spool or by sheet), so check the numbering by eye.' : `, 1 to ${Math.max(...W.map(w => w.n))}.`}`});
  const fieldMat = (it.rows || []).some(r => r.sf === 'Field' && r.sfSrc === 'file' && /Pipe|Fittings|Flanges/.test(r.cat));
  out.push(fw.length ? {s: 'pass', conf: 'Medium', t: `${fw.length} field weld${fw.length > 1 ? 's' : ''} marked`, where: fw.map(w => ({pg: w.pg, b: w.b})), d: 'Check each field weld sits at a sensible spool break (shipping size, access, tie-in) and has extra length where needed.'}
    : {s: fieldMat ? 'warn' : 'info', conf: 'Medium', t: 'No field welds marked', d: fieldMat ? 'The material list has field (erection) pipe or fittings, but no FW label was found on the drawing. Check the spool breaks.' : 'No FW labels found. If the line is shop-fabricated in one piece this is fine; otherwise check the spool breaks.'});
  return out; }

/* PWHT and NDE notes: Cr-Mo material needs a PWHT note; every iso needs its NDE requirement */
const CRMO = /\b(?:A\s?335\s*(?:GR\.?\s*)?P\s?(?:5|9|11|12|22|91)\b|A\s?182\s*(?:GR\.?\s*)?F\s?(?:5|9|11|12|22|91)\b|WP\s?(?:5|9|11|12|22|91)\b|P(?:11|22|91)\b|F(?:11|22|91)\b|[12]\s?-?\s?[1-3]\/4\s?CR|\b[59]\s?CR\b|CR\s?-?\s?MO)/;
const PWHT = /PWHT|POST[\s-]*WELD\s*HEAT|STRESS[\s-]*RELIEV|HEAT\s*TREAT/, NDE = /\bNDE\b|\bNDT\b|RADIOGRA|\bRT\b|\bUT\b|\bMPI\b|\bMT\b|\bDPT\b|\bLPI\b|\bPAUT\b|\d+\s*%\s*(?:RT|UT|RADIO|EXAM)|EXAMINATION/;
function noteCheck(it) { const out = [], rows = it.rows || [], txt = U(it.text || '');
  const cr = rows.filter(r => CRMO.test(U(r.desc))), heavy = rows.filter(r => /\bSCH\.?\s*(160|XXS)\b/.test(U(r.desc)) && /A\s?10[56]|A\s?234|WPB|A\s?53/.test(U(r.desc)));
  const hasP = PWHT.test(txt), hasN = NDE.test(txt), pAt = runsAt(it, u => PWHT.test(u), 6), nAt = runsAt(it, u => NDE.test(u), 6);
  if (cr.length && !hasP) out.push({s: 'fail', conf: 'Medium', t: 'Cr-Mo material but no PWHT note', where: rowsAt(cr), d: `The list has Cr-Mo items (${esc(cr.slice(0, 3).map(r => r.desc).join('; '))}${cr.length > 3 ? '…' : ''}). Their welds usually need post-weld heat treatment (ASME B31.3 Table 331.1.1). No PWHT note was found on the iso: add it, or confirm the exemption.`});
  else if (cr.length) out.push({s: 'pass', conf: 'Medium', t: 'Cr-Mo material with a PWHT note', where: pAt.length ? pAt : rowsAt(cr), d: 'A PWHT note was found. Check it gives the right temperature and holding time for the material and wall thickness.'});
  else if (heavy.length && !hasP) out.push({s: 'warn', conf: 'Low', t: 'Heavy-wall carbon steel: check whether PWHT is needed', where: rowsAt(heavy), d: 'Schedule 160 or XXS carbon steel may be over 19 mm wall, where B31.3 Table 331.1.1 asks for PWHT. Check the wall thickness and add a PWHT note if needed.'});
  else if (hasP) out.push({s: 'info', conf: 'Medium', t: 'PWHT note found', where: pAt, d: 'No Cr-Mo material was read, so PWHT comes from the service (for example caustic, amine or sour) or the client spec. Check it matches the line list.'});
  else out.push({s: 'pass', conf: 'Medium', t: 'No PWHT needed by the material', d: 'No Cr-Mo or heavy-wall material was read and no PWHT note is shown. Check the line list for service-driven PWHT.'});
  out.push(hasN ? {s: 'pass', conf: 'Medium', t: 'NDE requirement shown', where: nAt, d: 'An NDE note (RT, UT, MT, PT or % examination) was found. Check the extent matches the fluid service and the spec.'}
    : {s: 'warn', conf: 'Medium', t: 'No NDE note found', d: 'No NDE requirement (for example "10% RT") was read on the iso. Add it, or check that the project shows it in the line list instead.'});
  return out; }

async function runChecks(it) { const I = await index(), C = [], p = it.p, refs = {pid: [], spec: [], stress: [], old: []}; await isoPages(it).catch(() => (it.pages = []));
  const lineAt = p ? runsAt(it, u => u.includes(p.num), 4) : [];
  /* 1 line number */
  if (p) C.push({s: 'pass', conf: 'High', where: lineAt, t: 'Line number read', d: `<code>${esc(it.line || p.raw)}</code>: size ${esc(p.size || '?')}, fluid ${esc(p.fluid)}, number ${esc(p.num)}, class ${esc(p.cls)}${p.ins ? `, insulation ${esc(p.ins)}` : ''}.`});
  else C.push({s: 'warn', conf: 'High', t: 'Line number not recognised', d: `Read <code>${esc(it.line || it.rec.name)}</code>, which does not look like a line number, so it cannot be matched with the P&amp;IDs, spec or stress isos. Check it by eye.`});
  /* 2 material list */
  C.push(it.rows && it.rows.length ? {s: 'pass', conf: 'High', where: rowsAt(it.rows), t: 'Material list read', d: `${it.rows.length} item${it.rows.length > 1 ? 's' : ''} on the iso.`} : {s: 'warn', t: 'No material list read', d: esc(it.note || 'No material list was found on this iso.')});
  /* 3 P&ID */
  const pids = S.recs.filter(r => r.kind === 'pid');
  if (!pids.length) C.push({s: 'skip', t: 'P&ID', d: 'No P&amp;IDs in this project. Add them in Projects to check the line against them.'});
  else if (p) { const hits = I.pid.filter(h => h.p.num === p.num && (!h.p.fluid || !p.fluid || h.p.fluid === p.fluid)); refs.pid = hits;
    if (!hits.length) C.push({s: 'fail', conf: 'High', where: lineAt, t: 'Not found on the P&IDs', d: `Line ${esc(p.fluid)}-${esc(p.num)} does not appear on the ${pids.length} P&amp;ID file${pids.length > 1 ? 's' : ''} in the project. Check the line number, or add the missing P&amp;ID.`});
    else { const bad = hits.filter(h => (h.p.size && p.size && h.p.size !== p.size) || (h.p.cls && p.cls && h.p.cls !== p.cls)), where = [...new Set(hits.map(h => `${h.rec.name} p.${h.n}`))];
      if (bad.length) C.push({s: 'fail', conf: 'High', where: lineAt, t: 'Size or class differs from the P&ID', go: 'pid', d: `<ul>${bad.slice(0, 6).map(h => `<li>P&amp;ID shows <code>${esc(h.s)}</code> (${esc(h.rec.name)} p.${h.n}); iso has size ${esc(p.size || '?')}, class ${esc(p.cls)}.</li>`).join('')}</ul>`});
      else C.push({s: 'pass', conf: 'High', where: lineAt, t: 'Matches the P&ID', go: 'pid', d: `Same size and class at ${hits.length} place${hits.length > 1 ? 's' : ''}: ${esc(where.slice(0, 4).join(', '))}${where.length > 4 ? '…' : ''}. Check the valves, instruments and specialty items against the P&amp;ID by eye.`}); } }
  /* 4 PMS */
  const specs = S.recs.filter(r => r.kind === 'spec');
  if (!specs.length) C.push({s: 'skip', t: 'Piping spec', d: 'No piping spec in this project. Add the PMS PDF in Projects to check the material list against it.'});
  else if (p && p.cls) { const pages = I.spec.filter(x => x.cls === p.cls); refs.spec = pages;
    if (!pages.length) C.push({s: 'fail', conf: 'Medium', where: lineAt, t: `Class ${p.cls} not found in the spec`, d: `The spec in the project has ${I.classes.length ? 'classes ' + esc(I.classes.slice(0, 12).join(', ')) + (I.classes.length > 12 ? '…' : '') : 'no readable class headings'}. Check the class on the line number, or add the right spec.`});
    else { const nt = pages.map(x => x.nt).join(' '), rows = (it.rows || []).filter(r => r.cat !== 'Supports'), miss = [];
      for (const r of rows) { const w = wants(r.desc), lost = w.filter(x => !x.any.some(a => nt.includes(N(a)))); r.lost = lost.map(x => x.t); if (lost.length) miss.push(r); }
      it.specRows = rows;
      C.push(miss.length ? {s: 'warn', conf: 'Medium', where: rowsAt(miss), t: `${miss.length} item${miss.length > 1 ? 's' : ''} to check against class ${p.cls}`, go: 'spec', d: `Not found on the class ${esc(p.cls)} pages (${pages.map(x => 'p.' + x.n).join(', ')}):<ul>${miss.slice(0, 10).map(r => `<li>${esc(r.size)} ${esc(r.desc)}: <b>${esc(r.lost.join(', '))}</b></li>`).join('')}</ul>${miss.length > 10 ? `<small>and ${miss.length - 10} more in the material list below.</small>` : ''}`}
        : {s: 'pass', conf: 'Medium', t: `Material list fits class ${p.cls}`, go: 'spec', d: `Every material grade, schedule and rating on the iso appears on the class pages (${pages.map(x => 'p.' + x.n).join(', ')}). Size ranges and branch rules still need a look.`}); } }
  /* 5 previous revision */
  const old = it.older && it.older[0];
  if (!old) C.push({s: 'skip', t: 'Previous revision', d: 'No earlier revision of this iso in the project. Add it to see what changed.'});
  else { refs.old = [old]; const key2 = r => U(r.desc) + '|' + r.size + '|' + r.unit, A = new Map(combine(old.rows || [], false).map(r => [key2(r), r])), B = new Map(combine(it.rows || [], false).map(r => [key2(r), r]));
    const add = [], rem = [], qty = [];
    for (const [k, r] of B) { const o = A.get(k); if (!o) add.push(r); else if (Math.abs(o.qty - r.qty) > (r.unit === 'm' ? .05 : .01)) qty.push([o, r]); }
    for (const [k, r] of A) if (!B.has(k)) rem.push(r);
    const td = textDiff(old.text, it.text), q = v => v.unit === 'm' ? v.qty.toFixed(1) + ' m' : Math.round(v.qty * 100) / 100;
    const n = add.length + rem.length + qty.length;
    C.push({s: n || td.add.length || td.rem.length ? 'info' : 'pass', conf: 'High', ovl: old.kind === 'PDF' && it.kind === 'PDF', where: rowsAt([...add, ...qty.map(x => x[1])].flatMap(r => (it.rows || []).filter(x => U(x.desc) === U(r.desc) && x.size === r.size))), t: `Changes since Rev ${old.rec.rev || '(earlier)'}`, go: 'old',
      d: (n ? `<ul>${add.slice(0, 8).map(r => `<li>Added: ${esc(r.size)} ${esc(r.desc)} (${q(r)})</li>`).join('')}${rem.slice(0, 8).map(r => `<li>Removed: ${esc(r.size)} ${esc(r.desc)} (${q(r)})</li>`).join('')}${qty.slice(0, 8).map(([o, r]) => `<li>Quantity: ${esc(r.size)} ${esc(r.desc)}: ${q(o)} → ${q(r)}</li>`).join('')}</ul>` : 'Material list unchanged. ')
        + (td.add.length || td.rem.length ? `<details><summary>${td.add.length + td.rem.length} text change${td.add.length + td.rem.length > 1 ? 's' : ''} (dimensions, notes, tags)</summary><ul>${td.rem.slice(0, 15).map(s => `<li>Removed: <code>${esc(s.slice(0, 120))}</code></li>`).join('')}${td.add.slice(0, 15).map(s => `<li>Added: <code>${esc(s.slice(0, 120))}</code></li>`).join('')}</ul></details>` : '')
        + (n || td.add.length || td.rem.length ? 'Check every change is clouded and in the revision block.' : 'No text changes found.')}); }
  /* 6 stress iso */
  const stress = S.recs.filter(r => r.kind === 'stress');
  if (!stress.length) C.push({s: 'skip', t: 'Stress isometric', d: 'No stress isometrics in this project. Add them in Projects to check the supports.'});
  else if (p) { const pages = I.stress.filter(x => x.lines.some(l => l.p.num === p.num && (!l.p.fluid || l.p.fluid === p.fluid))); refs.stress = pages;
    if (!pages.length) C.push({s: 'info', t: 'No stress isometric for this line', d: 'None of the stress isos mentions this line, so it may not be stress-critical. Confirm with the stress list.'});
    else { const st = new Map(); pages.forEach(x => tagsOf(x.text).forEach((v, k) => st.set(k, v))); const mine = tagsOf(it.text), miss = [...st].filter(([k]) => !mine.has(k)).map(x => x[1]), extra = [...mine].filter(([k]) => !st.has(k)).map(x => x[1]);
      if (!st.size) C.push({s: 'info', t: 'Stress isometric found', go: 'stress', d: `${esc(pages.map(x => `${x.rec.name} p.${x.n}`).join(', '))}. No support tags could be read from it: compare the supports by eye.`});
      else C.push({s: miss.length ? 'fail' : 'pass', conf: 'Medium', where: runsAt(it, u => { const k = u.replace(/[\s-]/g, ''); return [...st.keys()].some(t => k.includes(t)); }, 30), t: miss.length ? `${miss.length} support${miss.length > 1 ? 's' : ''} from the stress iso missing` : 'Supports match the stress iso', go: 'stress',
        d: `${st.size} support tag${st.size > 1 ? 's' : ''} on the stress iso (${esc(pages.map(x => `${x.rec.name} p.${x.n}`).join(', '))}).${miss.length ? ` Not on this iso: <b>${esc(miss.join(', '))}</b>.` : ''}${extra.length ? ` On this iso but not the stress iso: ${esc(extra.join(', '))}.` : ''} Check support types and locations by eye.`}); } }
  C.splice(2, 0, ...calloutCheck(it)); C.push(...weldCheck(it), ...noteCheck(it));
  return {C, refs}; }

/* ------------------------------------------------------------ checklist */
const MAN = ['Line number, size, class and insulation match the line list and P&ID', 'Valves, instruments and specialty items match the P&ID (type, size, tag)', 'Materials, ratings, facings and gaskets match the piping class',
  'Branch connections follow the branch table', 'Dimensions add up between fixed points', 'Elevations and coordinates match the model and plot plan', 'North arrow, orientation and continuation sheets correct',
  'Supports match the stress iso (type, tag, location)', 'Vents, drains and test points shown', 'Slope and low points where required', 'Insulation, tracing and painting codes', 'Weld numbers, NDE and PWHT notes',
  'Spool breaks and field welds', 'Revision clouds and revision block updated', 'Material list complete (quantities and item codes)'];
const rec = id => (S.data[id] = S.data[id] || {m: {}, c: {}, note: ''});
let saveT = null; const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => PJ.setSetting(LS, S.data).catch(() => {}), 500); };
function status(id) { const r = S.data[id]; if (!r) return null; const v = MAN.map((_, i) => r.m[i]); const iss = v.filter(x => x === 'issue').length, done = v.filter(Boolean).length;
  return iss ? {c: 'bad', t: `${iss} issue${iss > 1 ? 's' : ''}`} : done === MAN.length ? {c: 'ok', t: 'Checked'} : done ? {c: 'part', t: `${done} of ${MAN.length}`} : null; }

/* ------------------------------------------------------------ page */
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const VER = [['2.0', '21 Dec 2026', ['Drawing vs material list: every item number in the list must be called out on the drawing', 'Weld checks: repeated or missing weld numbers, field welds, PWHT for Cr-Mo material and the NDE note', 'Show on iso: each finding is highlighted on the drawing, with a High, Medium or Low confidence', 'Side by side, Stacked, Overlap (with colour compare) or Separate window for a second screen', 'How to use guide and a clear note that nothing is uploaded']],
  ['1.0', '9 Dec 2026', ['First release: iso against P&IDs, piping spec, stress iso and previous revision on one screen', 'Markup tools, PDF with comments, checklist, Excel check report and status report']]];
function shell() { P.innerHTML = `<div class="phead"><div><h1>Iso checker <span class="ik-ver">Version ${VER[0][0]}</span></h1><details class="ik-vlog"><summary>Updated ${VER[0][1]} · what changed</summary>${VER.map(([v, d, l]) => `<h4>Version ${v} <small>${d}</small></h4><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</details><p>Check an isometric against the P&amp;IDs, the piping spec, the stress isometric and its previous revision on one screen. Pipe Ref runs the first-pass checks for you; you work through the checklist and download the check report.</p></div></div>
  <div class="ik-trust"><span class="ik-badge">${LOCK}Runs in your browser · nothing uploaded</span><details><summary>What this means</summary>
    <ul><li>Your isos, P&amp;IDs, spec and stress isos are saved in this browser's own storage on your computer, inside your project.</li><li>All reading and checking runs here, in your browser. No drawing, text or result is sent to Pipe Ref or anyone else, and no AI service sees them.</li><li>To see this for yourself: open your browser's developer tools (F12), go to the Network tab and run a check. No file is sent.</li><li>Clearing this site's data in the browser deletes the saved files, so keep your originals.</li></ul></details></div>
  <details class="ik-help" id="ikHelp"><summary>How to use the iso checker</summary><ol>
    <li><b>Set up a project once.</b> Click <i>Add files</i> (or Projects) and add the isometrics to check (PDF or PCF), any older revisions, the P&amp;IDs, the piping spec (PMS) and the stress isometrics. Name revisions like <code>…_Rev1.pdf</code> so the checker can pair them.</li>
    <li><b>Pick an iso</b> from the list on the left. The automatic checks run straight away.</li>
    <li><b>Read the automatic checks.</b> Each one shows a result and a confidence (<i>High</i>: read straight from the text; <i>Medium</i>: found by pattern, usually right; <i>Low</i>: a hint only). Click <b>Show on iso</b> to see exactly where it is on the drawing. Click the check itself to open the matching P&amp;ID, spec page or stress iso.</li>
    <li><b>Compare drawings.</b> Choose <b>Side by side</b>, <b>Stacked</b> (one above the other, bigger), <b>Overlap</b> (the other drawing laid over the iso; best for the previous revision) or <b>Separate window</b> (the P&amp;ID, spec or stress iso opens in its own browser window: drag it to your second screen and keep the iso full size here; it follows the iso you pick). In Overlap, turn on <i>Colour compare</i>: blue is only on this iso, red is only on the other drawing, black is the same on both. Use the tabs to pick P&amp;ID, spec, stress iso or previous revision.</li>
    <li><b>Mark up the iso</b> with the tools above it: cloud, arrow, text and so on. <i>Snapshot</i> copies part of the drawing on the right onto the iso.</li>
    <li><b>Work through the checklist.</b> Mark each item OK, Issue or N/A, and write what needs fixing. It saves automatically.</li>
    <li><b>Send it back.</b> <i>PDF with comments</i> gives the marked-up iso with a check sheet; <i>Download check report</i> gives Excel; <i>Status report</i> lists every iso in the project.</li></ol>
    <div class="lg"><span><i style="background:#16A34A">✓</i>Passed</span><span><i style="background:#DC2626">!</i>Problem found</span><span><i style="background:#D97706">?</i>Check by eye</span><span><i style="background:#2563EB">i</i>For information</span><span><i style="background:#94A3B8">–</i>Not checked (file missing)</span></div></details>
  <div class="ik-note ik-warn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg><span><b>This tool does basic checks only.</b> It compares the text on the iso with the P&amp;ID, spec, stress iso and previous revision, and flags simple mismatches. It does not understand the design. The real engineering check (routing, supports, flexibility, access, constructability, materials and safety) must be done by you: check the iso yourself and write your own comments.</span></div><div id="ikBody"></div>`; }
function paint() { const B = $('#ikBody'); if (!B) return; const H = $('#ikHelp'); if (H && !H.dataset.w) { H.dataset.w = 1; H.open = LSG('pr_ik_help') !== 'closed'; H.addEventListener('toggle', () => LSS('pr_ik_help', H.open ? 'open' : 'closed')); }
  if (!PRO.active()) { B.innerHTML = `<div class="ik-empty"><h2>Iso checker is part of Pipe Ref Pro</h2><p>Checking an iso usually means opening the P&amp;ID, the piping spec, the stress iso and the old revision side by side. The iso checker puts them on one screen for the line you are checking and does the first pass:</p>
    <ul><li>Line size and class against every P&amp;ID sheet it appears on</li><li>Each material grade, schedule and rating against the piping class pages</li><li>Support tags against the stress isometric</li><li>Item callouts on the drawing against the material list</li><li>Weld numbers, field welds, PWHT and NDE notes</li><li>Show on iso: every finding highlighted on the drawing</li><li>Side by side, stacked, overlapped (with colour compare) or in a separate window for a second screen</li><li>Material and text changes since the previous revision</li><li>A 15-point checklist with comments, saved per iso, and an Excel check report</li></ul>
    <div class="ik-row"><button type="button" class="ik-b pri" data-a="pro">See Pipe Ref Pro</button><button type="button" class="ik-b" data-a="key">I have a Pro key</button></div></div>`; return; }
  if (!S.proj) { B.innerHTML = `<div class="ik-empty"><h2>Choose a project</h2><p>The checker works on a project: save the job's isometrics, P&amp;IDs, piping spec and stress isometrics in it once, and every iso can be checked against them.</p><div class="ik-row"><button type="button" class="ik-b pri" data-a="proj">Create or choose a project</button></div></div>`; return; }
  const n = k => S.recs.filter(r => r.kind === k).length;
  if (!S.isos.length) { B.innerHTML = `<div class="ik-empty"><h2>Add the isometrics to check</h2><p>Project <b>${esc(S.proj.name)}</b> has ${n('pid')} P&amp;ID${n('pid') === 1 ? '' : 's'}, ${n('spec')} spec and ${n('stress')} stress iso${n('stress') === 1 ? '' : 's'}, but no isometrics yet. Add the isos (PDF or PCF), with older revisions if you have them.</p><div class="ik-row"><button type="button" class="ik-b pri" data-a="proj-iso">Add isometrics</button><button type="button" class="ik-b" data-a="proj-stress">Add stress isometrics</button></div></div>`; return; }
  B.innerHTML = `<div class="ik-app"><aside class="ik-side"><h3>Isometrics <small style="font-weight:500;color:var(--muted)">· ${esc(S.proj.name)}</small></h3><div class="ik-f"><input type="search" id="ikQ" placeholder="Find a line or file" aria-label="Find a line or file" value="${esc(S.filter)}"></div><ul class="ik-list" id="ikList"></ul>
     <div class="ik-f ik-row" style="border-top:1px solid var(--rule);padding-top:10px"><button type="button" class="ik-b" data-a="proj-iso" style="min-height:32px;font-size:12.5px">Add files</button><button type="button" class="ik-b" data-a="report-all" style="min-height:32px;font-size:12.5px">Status report</button></div></aside>
    <div class="ik-main"><div class="ik-head" id="ikHead"></div><p class="ik-busy" id="ikBusy" role="status"></p>
     <div class="ik-lay"><b>View</b><span class="ik-seg2" role="group" aria-label="How to show the two drawings">${[['side', 'Side by side'], ['stack', 'Stacked'], ['over', 'Overlap'], ['win', 'Separate window']].map(([k, l]) => `<button type="button" data-lay="${k}" aria-pressed="${S.layout === k}">${l}</button>`).join('')}</span>
      <span class="ik-ovc" id="ikOvc" ${S.layout === 'over' ? '' : 'hidden'}><label>Other drawing <input type="range" id="ikOvA" min="15" max="100" step="5" value="${S.ovA}" aria-label="How strongly the other drawing shows"></label><label><input type="checkbox" id="ikOvC" ${S.ovC ? 'checked' : ''}> Colour compare</label><span class="ik-lg" id="ikLg" ${S.ovC ? '' : 'hidden'}><span><i style="background:#0046FF"></i>This iso only</span><span><i style="background:#FF0000"></i>Other drawing only</span><span><i style="background:#000"></i>Same on both</span></span></span></div>
     <div class="ik-split ${S.layout}" id="ikSplit"><section class="ik-pane"><div class="ik-ph"><b>Isometric <small style="font-weight:500;color:var(--muted)">· mark up and download</small></b><button type="button" class="ik-hlb" id="ikHl" hidden>Clear highlight</button><span class="ik-pg" id="ikIsoPg"></span></div><div class="ik-tb" id="ikTb" role="toolbar" aria-label="Markup tools"></div><div id="ikIsoV"></div><input type="file" id="ikPic" accept="image/*" hidden></section>
      <section class="ik-pane ref"><div class="ik-ph"><div class="ik-tabs" role="tablist" id="ikTabs"></div><button type="button" class="ik-snapb" id="ikSnap" title="Drag a box on this drawing to paste that part onto the iso"><svg viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3"/></svg>Snapshot</button></div><div class="ik-tb" style="justify-content:flex-end;min-height:45px"><span class="ik-pg" id="ikRefPg"></span></div><p class="ik-ovn" id="ikOvn"></p><div id="ikRefV"></div></section></div>
     <div class="ik-cols"><section class="ik-card"><h3>Automatic checks <small>first pass: confirm by eye</small></h3><div id="ikAuto" style="display:grid;gap:8px"></div><div id="ikBom"></div></section>
      <section class="ik-card"><h3>Checklist <small id="ikProg"></small></h3><div class="ik-man" id="ikMan"></div><label style="font-size:13px;font-weight:650;color:var(--ink-2)">Comments for the designer<textarea id="ikNote" placeholder="General comments on this iso"></textarea></label></section></div></div></div>`;
  S.vIso = new View($('#ikIsoV')); S.vRef = new View($('#ikRefV')); S.prevLay = S.layout; { const n = $('#ikOvn'); if (n) n.innerHTML = OVN[S.layout] || ''; }
  S.mk = new Markup(S.vIso, {save: items => { const it = S.isos.find(i => i.rec.id === S.cur); if (!it) return; const r = rec(it.rec.id); r.mk = r.mk || {}; if (items.length) r.mk[S.isoPg] = items; else delete r.mk[S.isoPg]; saveSoon(); }, onChange: paintTb, onSel: paintTb});
  snapper(S.vRef, (src, w, h) => { S.vRef.snapOn = false; $('#ikSnap').classList.remove('on'); S.vRef.el.classList.remove('snap'); if (!S.vIso.page) { alert('Open a PDF isometric to paste the snapshot onto.'); return; } S.mk.addImage(src, w, h); });
  paintTb(); paintList(); }
function paintTb() { const tb = $('#ikTb'); if (!tb || !S.mk) return; tb.innerHTML = tbHTML(S.mk, !!S.vIso.page); }
async function downloadPdf() { const it = S.isos.find(i => i.rec.id === S.cur); if (!it || it.kind !== 'PDF') return; const r = rec(it.rec.id), btn = $('#ikTb .dl'); if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Preparing…'; }
  try { const L = await pdfLib(), RES = {pass: 'OK', fail: 'FAIL', warn: 'CHECK', info: 'INFO', skip: 'NOT CHECKED'}, COL = {pass: '#15803D', fail: '#B91C1C', warn: '#B45309', info: '#1D4ED8', skip: '#64748B'};
    const issues = MAN.map((t, i) => [t, r.m[i], r.c[i]]).filter(x => x[1] === 'issue' || x[2]);
    const sheet = {title: `Iso check: ${it.line || it.rec.name}`, meta: [`${it.rec.name}${it.rec.rev ? ' - Rev ' + it.rec.rev : ''}`, `Project: ${S.proj.name} - checked ${today()}`, `Checklist: ${MAN.filter((_, i) => r.m[i]).length} of ${MAN.length} done, ${MAN.filter((_, i) => r.m[i] === 'issue').length} issue(s)`, 'Basic automatic checks only. The engineering check and comments are the checker\'s own.', `Pipe Ref Iso checker version ${VER[0][0]} (${VER[0][1]})`],
      sections: [{h: 'Comments for the designer', rows: [[r.note || 'None', '']]}, {h: 'Checklist issues', rows: issues.length ? issues.map(([t, v, c]) => [`${v === 'issue' ? 'ISSUE' : v === 'ok' ? 'OK' : v === 'na' ? 'N/A' : '-'}: ${t}`, c || '', v === 'issue' ? '#B91C1C' : null]) : [['No issues marked.', '']]},
        {h: 'Automatic checks (first pass)', rows: (it.checks || []).map(c => [`${RES[c.s]}: ${plain(c.t)}${c.conf ? ` (${c.conf} confidence)` : ''}`, plain(c.d), COL[c.s]])}]};
    const bytes = await exportPdf(L, new Uint8Array(await it.rec.data.arrayBuffer()), await docOf(it.rec), r.mk || {}, sheet);
    saveFile(new Blob([bytes], {type: 'application/pdf'}), `${String(it.rec.name).replace(/\.pdf$/i, '').replace(/[^\w.-]+/g, '_')}-checked.pdf`);
  } catch (e) { console.error(e); alert(e.message || 'The PDF could not be written.'); }
  paintTb(); }
function paintList() { const L = $('#ikList'); if (!L) return; const q = S.filter.toUpperCase();
  const shown = S.isos.filter(i => i.latest !== false && (!q || (i.rec.name + ' ' + i.line).toUpperCase().includes(q)));
  L.innerHTML = shown.map(i => { const st = status(i.rec.id); return `<li data-id="${i.rec.id}" class="${i.rec.id === S.cur ? 'on' : ''}" tabindex="0"><b>${esc(i.line || i.rec.name)}</b><small>${esc(i.rec.name)}${i.rec.rev ? ' · Rev ' + esc(i.rec.rev) : ''}${i.older && i.older.length ? ` · ${i.older.length} older` : ''}</small>${st ? `<span class="ik-st ${st.c}">${st.t}</span>` : ''}</li>`; }).join('') || '<li><small>No match.</small></li>'; }

async function open(id) { const it = S.isos.find(i => i.rec.id === id); if (!it) return; S.cur = id; S.hl = null; paintHl(); S.vIso.setOverlay(null); paintList();
  $('#ikHead').innerHTML = `<h2>${esc(it.line || it.rec.name)}<small>${esc(it.rec.name)}${it.rec.rev ? ' · Rev ' + esc(it.rec.rev) : ''}${it.older && it.older.length ? ' · previous: Rev ' + esc(it.older.map(o => o.rec.rev || '?').join(', ')) : ''}</small></h2><button type="button" class="ik-b" data-a="report">Download check report</button>`;
  if (it.kind === 'PDF') { const d = await docOf(it.rec).catch(() => null); if (d) { S.isoDoc = d; S.isoPg = 1; showIso(); } else S.vIso.msg('This PDF could not be opened.'); }
  else { S.isoDoc = null; $('#ikIsoPg').innerHTML = ''; S.vIso.msg('PCF file: there is no drawing to show.<br>The material list is checked below.'); S.mk.load([]); paintTb(); }
  paintMan(it); $('#ikAuto').innerHTML = '<p class="ik-busy">Running the checks…</p>'; $('#ikBom').innerHTML = '';
  const r = await runChecks(it).catch(e => { console.error(e); return null; }); if (S.cur !== id) return;
  if (!r) { $('#ikAuto').innerHTML = '<p class="ik-busy">The checks could not run on this iso.</p>'; return; }
  it.checks = r.C; S.ref = r.refs;
  const CONF = {High: 'Read straight from the text on the drawings', Medium: 'Found by matching patterns in the text: usually right, confirm by eye', Low: 'A hint only: check by eye'};
  $('#ikAuto').innerHTML = r.C.map((c, i) => `<div class="ik-ck ${c.s}${c.go ? ' go' : ''}" data-go="${c.go || ''}" ${c.go ? 'tabindex="0" title="Show it on the right"' : ''}><span class="ic">${{pass: '✓', fail: '!', warn: '?', info: 'i', skip: '–'}[c.s]}</span><b>${esc(c.t)}${c.conf ? `<span class="ik-conf ${c.conf}" title="${CONF[c.conf]}">${c.conf} confidence</span>` : ''}</b><div class="d">${c.d}</div>${(c.where && c.where.length) || c.ovl ? `<div class="ik-acts">${c.where && c.where.length ? `<button type="button" data-show="${i}">Show on iso${c.where.length > 1 ? ` (${c.where.length})` : ''}</button>` : ''}${c.ovl ? '<button type="button" data-ovl="1">Lay the previous revision over the iso</button>' : ''}</div>` : ''}</div>`).join('');
  const rows = it.specRows || it.rows || [];
  $('#ikBom').innerHTML = rows.length ? `<details><summary style="cursor:pointer;font-size:13.5px;font-weight:650">Material list (${rows.length})</summary><div class="ik-bom" style="margin-top:8px"><table><thead><tr><th>Size</th><th>Description</th><th>Qty</th><th>Spec</th></tr></thead><tbody>${rows.map(x => `<tr class="${x.lost && x.lost.length ? 'bad' : ''}"><td>${esc(x.size)}</td><td>${esc(x.desc)}</td><td>${x.unit === 'm' ? x.qty.toFixed(1) + ' m' : Math.round(x.qty * 100) / 100}</td><td>${x.lost ? (x.lost.length ? 'Check: ' + esc(x.lost.join(', ')) : 'OK') : '–'}</td></tr>`).join('')}</tbody></table></div></details>` : '';
  S.tab = S.layout === 'over' && r.refs.old.length ? 'old' : r.refs.pid.length ? 'pid' : r.refs.spec.length ? 'spec' : r.refs.stress.length ? 'stress' : r.refs.old.length ? 'old' : 'pid'; S.refI = 0; paintTabs(); showRef(); }
function showIso() { if (!S.isoDoc) return; const n = S.isoDoc.numPages; $('#ikIsoPg').innerHTML = n > 1 ? `<button type="button" data-ip="-1" aria-label="Previous sheet">‹</button>${S.isoPg} / ${n}<button type="button" data-ip="1" aria-label="Next sheet">›</button>` : '';
  const r = rec(S.cur); S.vIso.show(S.isoDoc, S.isoPg, S.hl ? S.hl.get(S.isoPg) || [] : []).then(() => { S.mk.load(JSON.parse(JSON.stringify((r.mk || {})[S.isoPg] || []))); paintTb(); }); }
const TABS = [['pid', 'P&amp;ID'], ['spec', 'Piping spec'], ['stress', 'Stress iso'], ['old', 'Previous rev']];
function refList() { const R = S.ref || {};
  if (S.tab === 'pid') { const m = new Map(); for (const h of R.pid || []) { const k = h.rec.id + ':' + h.n; (m.get(k) || m.set(k, {rec: h.rec, n: h.n, marks: []}).get(k)).marks.push(h.b); } return [...m.values()]; }
  if (S.tab === 'spec') return (R.spec || []).map(x => ({rec: x.rec, n: x.n, marks: []}));
  if (S.tab === 'stress') { const it = S.isos.find(i => i.rec.id === S.cur); return (R.stress || []).map(x => ({rec: x.rec, n: x.n, marks: it && it.p ? x.lines.filter(l => l.p.num === it.p.num).map(l => l.b) : []})); }
  return (R.old || []).filter(o => o.kind === 'PDF').map(o => ({rec: o.rec, n: 1, marks: []})); }
function paintTabs() { const R = S.ref || {}; $('#ikTabs').innerHTML = TABS.map(([k, l]) => { const n = k === 'pid' ? new Set((R.pid || []).map(h => h.rec.id + ':' + h.n)).size : (R[k] || []).length; return `<button type="button" role="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}" aria-selected="${S.tab === k}">${l}<i>${n}</i></button>`; }).join(''); }
async function showRef() { const L = refList(), pg = $('#ikRefPg');
  if (!L.length) { pg.innerHTML = ''; S.vIso.setOverlay(null); const k = S.recs.filter(r => r.kind === (S.tab === 'old' ? 'iso' : S.tab)).length;
    S.vRef.msg(S.refMsg = S.tab === 'old' ? 'No earlier revision of this iso in the project.' : !k ? `No ${S.tab === 'pid' ? 'P&amp;IDs' : S.tab === 'spec' ? 'piping spec' : 'stress isometrics'} in this project yet.<br>Add them in Projects.` : S.tab === 'pid' ? 'This line was not found on the P&amp;IDs.' : S.tab === 'spec' ? 'The class of this line was not found in the spec.' : 'No stress isometric mentions this line.'); winSend({t: 'msg', text: S.refMsg}); return; }
  S.refI = Math.max(0, Math.min(L.length - 1, S.refI || 0)); const x = L[S.refI];
  pg.innerHTML = `<small style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.rec.name)} p.${x.n}${x.rec.rev && S.tab !== 'spec' ? ' · Rev ' + esc(x.rec.rev) : ''}</small>${L.length > 1 ? `<button type="button" data-rp="-1" aria-label="Previous">‹</button>${S.refI + 1} / ${L.length}<button type="button" data-rp="1" aria-label="Next">›</button>` : ''}`;
  const d = await docOf(x.rec).catch(() => null); if (!d) { S.vRef.msg('This PDF could not be opened.'); S.vIso.setOverlay(null); return; } if (S.layout === 'win') winSend({t: 'show', rec: x.rec.id, n: x.n, marks: x.marks, label: `${x.rec.name} p.${x.n}${x.rec.rev && S.tab !== 'spec' ? ' · Rev ' + x.rec.rev : ''}`, idx: S.refI, total: L.length}); else S.vRef.show(d, x.n, x.marks); overlay(d, x.n); }
async function overlay(d, n) { if (S.layout !== 'over' || !d) { S.vIso.setOverlay(null); return; } const pg = await d.getPage(n).catch(() => null); S.vIso.setOverlay(pg ? {page: pg, alpha: S.ovA / 100, color: S.ovC} : null); }
const OVN = {over: 'This drawing is laid over the iso. Pick what to compare with the tabs above.',
  win: 'This drawing is open in its own window: drag that window to your other screen. Pick what to show with the tabs here or in that window. <button type="button" data-lay="side">Bring it back here</button> <button type="button" data-a="refocus">Show the window</button>'};
function openWin() { const w = window.open('iso-checker-window.html', 'pr-ichk-ref', 'popup,width=1200,height=900'); if (!w) return null; S.pop = w;
  clearInterval(S.popT); S.popT = setInterval(() => { if (S.pop && S.pop.closed) { S.pop = null; clearInterval(S.popT); if (S.layout === 'win') setLayout(S.prevLay || 'side'); } }, 1000); return w; }
function setLayout(k) {
  if (k === 'win' && !(S.pop && !S.pop.closed) && !openWin()) { alert('Your browser blocked the new window. Allow pop-ups for piperef.net, then click Separate window again.'); return; }
  if (k !== 'win') { if (S.pop && !S.pop.closed) { try { S.ch && S.ch.postMessage({t: 'bye'}); } catch (e) {} } S.pop = null; clearInterval(S.popT); LSS('pr_ik_layout', k); S.prevLay = k; }
  S.layout = k; const sp = $('#ikSplit'); if (sp) sp.className = 'ik-split ' + k; P.querySelectorAll('.ik-seg2 [data-lay]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lay === k)); $('#ikOvc').hidden = k !== 'over';
  const n = $('#ikOvn'); if (n) n.innerHTML = OVN[k] || '';
  if (k === 'over' && S.tab !== 'old' && (S.ref.old || []).some(o => o.kind === 'PDF')) { S.tab = 'old'; S.refI = 0; paintTabs(); } if (S.cur) showRef(); }
/* the separate window: it asks for the drawing on load, and can switch tabs or pages */
function winSend(m) { if (S.layout !== 'win' || !S.ch) return; const it = S.isos.find(i => i.rec.id === S.cur), R = S.ref || {};
  const tabs = TABS.map(([k, l]) => ({k, l, n: k === 'pid' ? new Set((R.pid || []).map(h => h.rec.id + ':' + h.n)).size : (R[k] || []).length}));
  try { S.ch.postMessage({...m, pid: S.proj && S.proj.id, tab: S.tab, tabs, iso: it ? (it.line || it.rec.name) : ''}); } catch (e) {} }
try { S.ch = new BroadcastChannel('pr-ichk'); S.ch.onmessage = e => { const m = e.data || {}; if (S.layout !== 'win') return;
  if (m.t === 'hello') { if (S.cur) showRef(); else winSend({t: 'msg', text: 'Pick an iso on the iso checker page.'}); }
  else if (m.t === 'tab' && TABS.some(t => t[0] === m.k)) { S.tab = m.k; S.refI = 0; paintTabs(); showRef(); }
  else if (m.t === 'rp') { S.refI += m.d; showRef(); }
  else if (m.t === 'closed') setTimeout(() => { if (S.layout === 'win' && (!S.pop || S.pop.closed)) setLayout(S.prevLay || 'side'); }, 400); }; } catch (e) {}
function paintHl() { const b = $('#ikHl'); if (b) b.hidden = !S.hl; }
function highlight(c) { const m = new Map(); for (const w of c.where || []) (m.get(w.pg) || m.set(w.pg, []).get(w.pg)).push(w.b); if (!m.size || !S.isoDoc) return;
  S.hl = m; if (!m.has(S.isoPg)) S.isoPg = [...m.keys()][0]; showIso(); paintHl(); if (innerWidth < 1100 || S.layout !== 'side') $('#ikIsoV').scrollIntoView({behavior: 'smooth', block: 'center'}); }
function paintMan(it) { const r = rec(it.rec.id);
  $('#ikMan').innerHTML = MAN.map((t, i) => `<div class="ik-mi" data-i="${i}"><span>${esc(t)}</span><span class="ik-seg">${[['ok', 'OK'], ['issue', 'Issue'], ['na', 'N/A']].map(([v, l]) => `<button type="button" data-v="${v}" class="${r.m[i] === v ? 'on' : ''}" aria-pressed="${r.m[i] === v}">${l}</button>`).join('')}</span><input type="text" data-c="${i}" placeholder="What needs fixing?" value="${esc(r.c[i] || '')}" ${r.m[i] === 'issue' || r.c[i] ? '' : 'hidden'}></div>`).join('');
  $('#ikNote').value = r.note || ''; prog(it); }
function prog(it) { const r = rec(it.rec.id), done = MAN.filter((_, i) => r.m[i]).length, iss = MAN.filter((_, i) => r.m[i] === 'issue').length; $('#ikProg').textContent = `${done} of ${MAN.length} done${iss ? ` · ${iss} issue${iss > 1 ? 's' : ''}` : ''}`; }

/* ------------------------------------------------------------ reports */
const today = () => new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const plain = h => String(h).replace(/<\/ul>|<\/summary>|<\/details>/g, '\n').replace(/<li>/g, '\n• ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').trim();
function report() { const it = S.isos.find(i => i.rec.id === S.cur); if (!it) return; const r = rec(it.rec.id), RES = {pass: 'OK', fail: 'Fail', warn: 'Check', info: 'Info', skip: 'Not checked'};
  saveFile(xlsx([
    {name: 'Check', title: `Iso check: ${it.line || it.rec.name}`, head: 0, rows: [['Isometric', it.rec.name], ['Line number', it.line || ''], ['Revision', it.rec.rev || ''], ['Previous revision', it.older && it.older[0] ? it.older[0].rec.rev || it.older[0].rec.name : ''], ['Project', S.proj.name], ['Date', today()], ['Checked with', `Pipe Ref Iso checker version ${VER[0][0]} (${VER[0][1]})`], [], ['Comments', r.note || '']]},
    {name: 'Automatic checks', title: 'Automatic first-pass checks (confirm by eye)', rows: [['Check', 'Result', 'Confidence', 'Detail'], ...(it.checks || []).map(c => [c.t.replace(/&amp;/g, '&'), RES[c.s], c.conf || '', plain(c.d)])]},
    {name: 'Checklist', title: 'Checklist', rows: [['#', 'Item', 'Result', 'Comment'], ...MAN.map((t, i) => [i + 1, t, {ok: 'OK', issue: 'Issue', na: 'N/A'}[r.m[i]] || '', r.c[i] || ''])]},
    {name: 'Material list', title: 'Material list read from the iso', rows: [['Size', 'Description', 'Item code', 'Qty', 'Unit', 'Spec check'], ...(it.specRows || it.rows || []).map(x => [x.size, x.desc, x.code || '', Math.round(x.qty * 100) / 100, x.unit, x.lost ? (x.lost.length ? 'Check: ' + x.lost.join(', ') : 'OK') : ''])]}
  ], {title: 'Iso check report'}), `iso-check-${String(it.line || it.rec.name).replace(/[^\w.-]+/g, '_')}.xlsx`); }
function reportAll() { saveFile(xlsx([{name: 'Status', title: `Iso check status: ${S.proj.name} (${today()})`, rows: [['Line number', 'File', 'Revision', 'Status', 'Done', 'Issues', 'Comments'],
  ...S.isos.filter(i => i.latest !== false).map(i => { const r = S.data[i.rec.id] || {m: {}, c: {}}, st = status(i.rec.id), iss = MAN.map((t, k) => r.m[k] === 'issue' ? `${t}${r.c[k] ? ': ' + r.c[k] : ''}` : '').filter(Boolean);
    return [i.line || '', i.rec.name, i.rec.rev || '', st ? st.t : 'Not started', MAN.filter((_, k) => r.m[k]).length + ' of ' + MAN.length, iss.join('\n'), r.note || '']; })]}], {title: 'Iso check status'}), `iso-check-status-${S.proj.name.replace(/[^\w.-]+/g, '_')}.xlsx`); }

/* ------------------------------------------------------------ events */
P.addEventListener('click', async e => { const b = e.target.closest('button,[data-id],.ik-ck.go'); if (!b || !P.contains(b)) return; const a = b.dataset.a;
  if (a === 'pro') { (window.openProSheet || (() => PRO.gate('Iso checker')))({title: 'Iso checker'}); return; }
  if (a === 'key') { (window.openProSheet || (() => PRO.gate('Iso checker')))({key: true}); return; }
  if (a === 'proj' || a === 'proj-iso' || a === 'proj-stress') { if (window.openProjects) window.openProjects(a === 'proj' ? {} : {tab: a === 'proj-iso' ? 'iso' : 'stress'}); return; }
  if (a === 'report') { if (PRO.gate('The check report')) report(); return; }
  if (a === 'report-all') { if (PRO.gate('The status report')) reportAll(); return; }
  if (b.dataset.id && b.tagName === 'LI') { open(b.dataset.id); return; }
  if (b.dataset.show) { const it = S.isos.find(i => i.rec.id === S.cur), c = it && it.checks && it.checks[+b.dataset.show]; if (c) highlight(c); return; }
  if (b.dataset.ovl) { setLayout('over'); S.tab = 'old'; S.refI = 0; paintTabs(); showRef(); $('#ikIsoV').scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if (b.dataset.lay) { setLayout(b.dataset.lay); return; }
  if (a === 'refocus') { if (S.pop && !S.pop.closed) S.pop.focus(); else setLayout('win'); return; }
  if (b.id === 'ikHl') { S.hl = null; paintHl(); showIso(); return; }
  if (b.dataset.tool) { S.mk.setTool(b.dataset.tool); paintTb(); return; }
  if (b.dataset.col) { S.mk.color = b.dataset.col; const it = S.mk.items[S.mk.sel]; if (it && it.t !== 'img') { S.mk.snap(); it.c = b.dataset.col; S.mk.changed(); } paintTb(); return; }
  if (b.dataset.act === 'undo') { S.mk.doUndo(); return; } if (b.dataset.act === 'redo') { S.mk.doRedo(); return; } if (b.dataset.act === 'del') { S.mk.del(); return; }
  if (b.dataset.act === 'pic') { $('#ikPic').click(); return; } if (b.dataset.act === 'pdf') { if (PRO.gate('Downloading the marked-up iso')) downloadPdf(); return; }
  if (b.id === 'ikSnap') { const on = !S.vRef.snapOn; if (on && !S.vRef.page) { alert('Open a drawing on this side first (P&ID, spec, stress iso or previous revision).'); return; } S.vRef.snapOn = on; b.classList.toggle('on', on); S.vRef.el.classList.toggle('snap', on); return; }
  if (b.dataset.tab) { S.tab = b.dataset.tab; S.refI = 0; paintTabs(); showRef(); return; }
  if (b.dataset.rp) { S.refI += +b.dataset.rp; showRef(); return; }
  if (b.dataset.ip && S.isoDoc) { S.isoPg = Math.max(1, Math.min(S.isoDoc.numPages, S.isoPg + +b.dataset.ip)); showIso(); return; }
  if (b.classList.contains('ik-ck') && b.dataset.go) { S.tab = b.dataset.go; S.refI = 0; paintTabs(); showRef(); if (innerWidth < 1100) $('#ikRefV').scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if (b.dataset.v) { const it = S.isos.find(i => i.rec.id === S.cur), row = b.closest('.ik-mi'); if (!it || !row) return; const i = +row.dataset.i, r = rec(it.rec.id);
    r.m[i] = r.m[i] === b.dataset.v ? undefined : b.dataset.v; if (!r.m[i]) delete r.m[i]; r.at = Date.now();
    row.querySelectorAll('[data-v]').forEach(x => { x.classList.toggle('on', x.dataset.v === r.m[i]); x.setAttribute('aria-pressed', x.dataset.v === r.m[i]); });
    const inp = row.querySelector('input'); inp.hidden = !(r.m[i] === 'issue' || r.c[i]); if (r.m[i] === 'issue') inp.focus(); prog(it); saveSoon(); paintList(); } });
P.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.ik-list li[data-id], .ik-ck.go')) e.target.click(); });
P.addEventListener('change', e => { if (e.target.id === 'ikOvC') { S.ovC = e.target.checked; LSS('pr_ik_ovc', S.ovC ? '1' : '0'); $('#ikLg').hidden = !S.ovC; if (S.vIso.ovl) S.vIso.setOverlay({...S.vIso.ovl, color: S.ovC}); return; }
  if (e.target.id === 'ikPic') { const f = e.target.files[0]; e.target.value = ''; if (f) loadPic(f, S.mk).catch(() => alert('This picture could not be read.')); } else if (e.target.dataset.act === 'th' && S.mk) { S.mk.th = +e.target.value; const it = S.mk.items[S.mk.sel]; if (it && it.w) { S.mk.snap(); it.w = S.mk.unit() * S.mk.th; S.mk.changed(); } } });
P.addEventListener('input', e => { const it = S.isos.find(i => i.rec.id === S.cur), t = e.target;
  if (t.id === 'ikQ') { S.filter = t.value; paintList(); return; }
  if (t.id === 'ikOvA') { S.ovA = +t.value; LSS('pr_ik_ova', S.ovA); if (S.vIso.ovl) S.vIso.setOverlay({...S.vIso.ovl, alpha: S.ovA / 100}); return; } if (!it) return; const r = rec(it.rec.id);
  if (t.dataset.c != null) { r.c[t.dataset.c] = t.value; saveSoon(); } else if (t.id === 'ikNote') { r.note = t.value; saveSoon(); } });

let pending = null; const reload = () => { clearTimeout(pending); pending = setTimeout(async () => { shell(); paint(); await load(); }, 150); };
document.addEventListener('pro-change', reload);
document.addEventListener('proj-change', async () => { const p = await PJ.active().catch(() => null), fs = p ? await PJ.files(p.id) : [];
  const sig = (p ? p.id : '') + '|' + fs.map(f => f.id + f.rev).join(','); if (sig !== S.sig) { S.sig = sig; reload(); } });
window.renderICHK = () => { if (S.vIso && S.vIso.page) S.vIso.soon(); if (S.vRef && S.vRef.page) S.vRef.soon(); };
(async () => { shell(); paint(); const p = await PJ.active().catch(() => null), fs = p ? await PJ.files(p.id) : []; S.sig = (p ? p.id : '') + '|' + fs.map(f => f.id + f.rev).join(','); await load(); })();
