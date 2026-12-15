/* Ask Pipe Ref AI: chat bubble on every page.
   1. Instantly suggests the best Pipe Ref tools for the question (local search over the site index, free).
   2. Sends the question, with those pages as context, to the AI assistant (POST shop.piperef.net/api/ask; daily limit).
   3. If the answer does not help, the question goes to Discussions in the matching room, already typed. */
(function(){
if(window.__askReady)return;window.__askReady=1;
const API=(()=>{try{return localStorage.getItem('pr_api')||'https://shop.piperef.net'}catch(e){return 'https://shop.piperef.net'}})();
const LIVE=/(^|\.)piperef\.(site|net)$/.test(location.hostname)||(()=>{try{return !!localStorage.getItem('pr_live')}catch(e){return false}})();
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const ss=(k,v)=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem(k)||'null');sessionStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}};
const pro=()=>{try{const s=JSON.parse(localStorage.getItem('piperef-pro')||'null');return s&&s.key&&s.exp>Date.now()?s:null;}catch(e){return null;}};
const ROOMS={general:'General',layout:'Layout',modelling:'Modelling',materials:'Materials',stress:'Stress',site:'Site',careers:'Careers'};

/* ---------- site index (built by ui.js; fallback from app.js globals) ---------- */
let IT=null;
function items(){
 if(IT)return IT;
 const base=(window.__PR_ITEMS||[]).slice();
 try{const have=new Set(base.map(i=>i.href));TABS.forEach(([k,t])=>{if(PAGE[k]&&!have.has(PAGE[k])){have.add(PAGE[k]);base.push({k,t,d:(typeof HOME_DESC!=='undefined'&&HOME_DESC[k])||'',s:(typeof TAB_STD!=='undefined'&&TAB_STD[k])||'',href:PAGE[k],kw:''});}});}catch(e){}
 if(base.length)IT=base;return base;
}
const STOP=new Set('a an the and or of for to in on at by is are be can i my me we you your what which how when where why do does did should would could with without from into about this that these those it its as if than then there their any some need want use using get find best good right tool tools page show tell give please help between vs versus per'.split(' '));
const stem=w=>w.length>4?w.replace(/(ies)$/,'y').replace(/(es|s)$/,''):w;
function match(q,n=10){
 const ws=[...new Set(q.toLowerCase().replace(/[^a-z0-9#.\-/ ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!STOP.has(w)).map(stem))];
 if(!ws.length)return [];
 return items().map(i=>{const t=(i.t||'').toLowerCase(),hay=(t+' '+(i.d||'')+' '+(i.s||'')+' '+(i.kw||'')+' '+(i.g||'')).toLowerCase();let sc=0,hit=0;
  for(const w of ws){if(!hay.includes(w))continue;hit++;sc+=t.includes(w)?12:(i.s||'').toLowerCase().includes(w)?6:(i.kw||'').toLowerCase().includes(w)?4:2;}
  if(!hit)return null;sc*=hit/ws.length+.5;if(i.k==='calc')sc*=.9;return {...i,sc};})
  .filter(Boolean).sort((a,b)=>b.sc-a.sc).filter((x,i,a)=>a.findIndex(y=>y.href===x.href)===i).slice(0,n);
}

/* ---------- safe mini markdown: **bold**, `code`, lists, [title](page.html) links to this site only ---------- */
function md(s){
 const inl=t=>esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>')
  .replace(/\[([^\]]{1,80})\]\(([a-z0-9-]+\.html(?:#[a-z0-9-]+)?)\)/g,'<a href="$2">$1</a>');
 const out=[];let ul=null,ol=null;
 for(const raw of String(s).split('\n')){const l=raw.trim();
  let m;
  if((m=l.match(/^[-*•]\s+(.*)$/))){if(ol){out.push(`<ol>${ol.join('')}</ol>`);ol=null;}(ul=ul||[]).push(`<li>${inl(m[1])}</li>`);continue;}
  if((m=l.match(/^\d+[.)]\s+(.*)$/))){if(ul){out.push(`<ul>${ul.join('')}</ul>`);ul=null;}(ol=ol||[]).push(`<li>${inl(m[1])}</li>`);continue;}
  if(ul){out.push(`<ul>${ul.join('')}</ul>`);ul=null;}if(ol){out.push(`<ol>${ol.join('')}</ol>`);ol=null;}
  if(l)out.push(`<p>${inl(l.replace(/^#+\s*/,''))}</p>`);}
 if(ul)out.push(`<ul>${ul.join('')}</ul>`);if(ol)out.push(`<ol>${ol.join('')}</ol>`);
 return out.join('');
}

/* ---------- styles ---------- */
const css=`
.ask-fab{position:fixed;right:18px;bottom:18px;z-index:80;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 14px;border:0;border-radius:999px;background:var(--accent);color:var(--on-accent);font:600 15px/1 var(--f-body);box-shadow:var(--sh-pop);cursor:pointer}
.ask-fab:hover{background:var(--accent-hover)}.ask-fab:focus-visible{outline:none;box-shadow:var(--glow),var(--sh-pop)}
.ask-fab svg{width:22px;height:22px;flex:none}
.ask-fab[aria-expanded="true"]{display:none}
.ask-pn{position:fixed;right:18px;bottom:18px;z-index:85;width:min(410px,calc(100vw - 24px));height:min(640px,calc(100vh - 36px));display:flex;flex-direction:column;background:var(--sheet);color:var(--ink);border:1px solid var(--rule);border-radius:16px;box-shadow:var(--sh-pop);overflow:hidden}
.ask-pn[hidden]{display:none}
.ask-hd{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 16px;border-bottom:1px solid var(--rule)}
.ask-hd b{font-size:15px}.ask-hd small{display:block;color:var(--muted);font-size:12px;font-weight:400;margin-top:2px}
.ask-hd .ask-x,.ask-hd .ask-new{margin-left:auto;width:34px;height:34px;border:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer;display:grid;place-items:center}
.ask-hd .ask-new{margin-left:auto;width:auto;padding:0 10px;white-space:nowrap;font:500 13px var(--f-body)}.ask-hd .ask-new+.ask-fs,.ask-hd .ask-fs+.ask-x{margin-left:0}
.ask-hd .ask-fs{width:34px;height:34px;border:0;border-radius:8px;background:none;color:var(--muted);cursor:pointer;display:grid;place-items:center}.ask-hd .ask-fs:hover{background:var(--paper);color:var(--ink)}
.ask-pn.ask-full{right:0;bottom:0;width:auto;height:auto;border-radius:0;border:0;border-left:1px solid var(--rule);box-shadow:none;z-index:60}
.ask-pn.ask-full .ask-log{padding-left:24px;padding-right:24px}.ask-pn.ask-full .ask-f,.ask-pn.ask-full .ask-ft{padding-left:24px;padding-right:24px}
.ask-pn.ask-full .ask-hd{padding-left:24px;padding-right:18px}html.ask-lock,html.ask-lock body{overflow:hidden!important}.ask-log{overscroll-behavior:contain}.ask-pn.ask-full .ask-m{max-width:min(92%,1000px)}.ask-pn.ask-full .ask-m,.ask-pn.ask-full .ask-hi{font-size:15px}
.ask-hd button:hover{background:var(--paper-2);color:var(--ink)}
.ask-log{flex:1;overflow-y:auto;padding:14px 14px 6px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}
.ask-m{max-width:92%;font-size:14px;line-height:1.5}
.ask-m.u{align-self:flex-end;background:var(--accent);color:var(--on-accent);padding:8px 12px;border-radius:14px 14px 4px 14px;white-space:pre-wrap;word-break:break-word}
.ask-m.a{align-self:flex-start;background:var(--paper-2);padding:10px 12px;border-radius:14px 14px 14px 4px}
.ask-m.a p{margin:0 0 6px}.ask-m.a p:last-child{margin:0}.ask-m.a ul,.ask-m.a ol{margin:2px 0 6px;padding-left:18px}.ask-m.a li+li{margin-top:2px}
.ask-m.a a{color:var(--accent);font-weight:600}.ask-m.a code{font-family:var(--f-mono);font-size:12.5px}
.ask-m.err{background:var(--bad-soft);color:var(--bad)}
.ask-tools{align-self:stretch;display:flex;flex-direction:column;gap:6px}
.ask-tools>span{font-size:12px;color:var(--muted);font-weight:600}
.ask-tl{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid var(--rule);border-radius:10px;text-decoration:none;color:var(--ink);background:var(--sheet)}
.ask-tl:hover{border-color:var(--accent-line);background:var(--accent-soft)}
.ask-tl b{font-size:13.5px;display:block}.ask-tl small{display:block;color:var(--muted);font-size:12px;line-height:1.35;margin-top:1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ask-tl i{font-style:normal;margin-left:auto;font-size:11px;color:var(--muted);white-space:nowrap;padding-top:2px}
.ask-fb{align-self:flex-start;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;color:var(--muted)}
.ask-fb button,.ask-go{height:30px;padding:0 10px;border:1px solid var(--rule-strong);border-radius:8px;background:var(--sheet);color:var(--ink);font:500 12.5px var(--f-body);cursor:pointer}
.ask-fb button:hover,.ask-go:hover{border-color:var(--accent);color:var(--accent)}
.ask-go.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}.ask-go.pri:hover{background:var(--accent-hover);color:var(--on-accent)}
.ask-esc{align-self:stretch;border:1px dashed var(--accent-line);background:var(--accent-soft);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45}
.ask-esc p{margin:0 0 8px}
.ask-dots{display:inline-flex;gap:4px}.ask-dots i{width:6px;height:6px;border-radius:50%;background:var(--muted);animation:askb 1s infinite ease-in-out}.ask-dots i:nth-child(2){animation-delay:.15s}.ask-dots i:nth-child(3){animation-delay:.3s}
.brain{display:block}.brain .bo{fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.brain .bf{fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;opacity:.55}.brain .bl{fill:none;stroke:#FACC15;stroke-width:1.1;stroke-dasharray:2.5 3;opacity:.75;animation:brl 1.2s linear infinite}.brain .bn{fill:#FACC15;transform-box:fill-box;transform-origin:center;animation:brn 1.6s ease-in-out infinite}@keyframes brl{to{stroke-dashoffset:-11}}@keyframes brn{0%,100%{opacity:.45;transform:scale(.8)}45%{opacity:1;transform:scale(1.35)}}@media (prefers-reduced-motion:reduce){.brain .bl,.brain .bn{animation:none}}.ask-think{display:flex;align-items:center;gap:10px}
.ask-br{flex:none;width:40px;height:40px;border-radius:12px;background:var(--accent);color:#fff;display:grid;place-items:center}.ask-br .brain{width:32px;height:32px}
.ask-steps{display:flex;flex-direction:column;flex:1;min-width:210px}.ask-steps b{font-size:13.5px;background:linear-gradient(90deg,var(--ink) 30%,var(--accent) 50%,var(--ink) 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:askSh 1.6s linear infinite}
.ask-st{position:relative;height:18px;overflow:hidden;font-size:12.5px;color:var(--muted)}.ask-st i{position:absolute;left:0;top:0;white-space:nowrap;font-style:normal;opacity:0;animation:askSt 6.4s infinite}
.ask-st i:nth-child(2){animation-delay:1.6s}.ask-st i:nth-child(3){animation-delay:3.2s}.ask-st i:nth-child(4){animation-delay:4.8s}
@keyframes askSh{from{background-position:100% 0}to{background-position:-100% 0}}
@keyframes askSt{0%{opacity:0;transform:translateY(8px)}5%,22%{opacity:1;transform:none}27%,100%{opacity:0;transform:translateY(-8px)}}
@media (prefers-reduced-motion:reduce){.ask-steps b{animation:none;color:var(--ink)}.ask-st i{animation:none}.ask-st i:first-child{opacity:1}}
@keyframes askb{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){.ask-dots i{animation:none;opacity:.6}.ask-log{scroll-behavior:auto}}
.ask-hi{color:var(--ink-2);font-size:14px;line-height:1.5}.ask-hi p{margin:0 0 10px}
.ask-ex{display:flex;flex-direction:column;gap:6px}
.ask-ex button{text-align:left;padding:8px 10px;border:1px solid var(--rule);border-radius:10px;background:var(--sheet);color:var(--ink);font:13.5px/1.35 var(--f-body);cursor:pointer}
.ask-ex button:hover{border-color:var(--accent-line);background:var(--accent-soft)}
.ask-f{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:1px solid var(--rule)}
.ask-f textarea{flex:1;resize:none;min-height:40px;max-height:120px;padding:9px 11px;border:1px solid var(--rule-strong);border-radius:10px;background:var(--sheet);color:var(--ink);font:14px/1.4 var(--f-body)}
.ask-f textarea:focus{outline:none;border-color:var(--accent);box-shadow:var(--glow)}
.ask-f button{height:40px;width:40px;border:0;border-radius:10px;background:var(--accent);color:var(--on-accent);cursor:pointer;display:grid;place-items:center;flex:none}
.ask-f button:disabled{opacity:.45;cursor:default}
.ask-ft{padding:0 12px 10px;font-size:11.5px;color:var(--muted);display:flex;justify-content:space-between;gap:8px}
.ask-ft a{color:var(--muted)}
@media (max-width:560px){.ask-pn{right:0;bottom:0;width:100vw;height:calc(100dvh - 48px);border-radius:16px 16px 0 0}.ask-fab{right:12px;bottom:12px;height:46px;padding:0 14px 0 12px}}
@media print{.ask-fab,.ask-pn{display:none!important}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- DOM ---------- */
const BRAIN='<svg class="brain" viewBox="0 0 48 48" aria-hidden="true"><path class="bo" d="M23 9c-2.5-3-8.5-2.4-9.6 1.6-4-.3-6.6 3.6-5 7-3.4 1.6-3.8 6.6-.8 8.8-1.6 3.6.9 7.4 4.8 7.2.6 3.6 5.2 5.2 8.6 3.4L23 9z"/><path class="bo" d="M25 9c2.5-3 8.5-2.4 9.6 1.6 4-.3 6.6 3.6 5 7 3.4 1.6 3.8 6.6.8 8.8 1.6 3.6-.9 7.4-4.8 7.2-.6 3.6-5.2 5.2-8.6 3.4L25 9z"/><path class="bf" d="M14 18c3 0 4 2 4 4M12 27c3-1 5 0 6 2M33 18c-3 0-4 2-4 4M35 27c-3-1-5 0-6 2"/><path class="bl" d="M15 15L19 22"/><path class="bl" d="M19 22L13 24"/><path class="bl" d="M19 22L18 31"/><path class="bl" d="M19 22L24 17"/><path class="bl" d="M33 15L29 22"/><path class="bl" d="M29 22L35 24"/><path class="bl" d="M29 22L30 31"/><path class="bl" d="M29 22L24 17"/><path class="bl" d="M24 17L24 27"/><path class="bl" d="M18 31L24 27"/><path class="bl" d="M30 31L24 27"/><path class="bl" d="M13 24L18 31"/><path class="bl" d="M35 24L30 31"/><circle class="bn" cx="15" cy="15" r="1.9" style="animation-delay:0.00s"/><circle class="bn" cx="19" cy="22" r="1.9" style="animation-delay:0.16s"/><circle class="bn" cx="13" cy="24" r="1.9" style="animation-delay:0.32s"/><circle class="bn" cx="18" cy="31" r="1.9" style="animation-delay:0.48s"/><circle class="bn" cx="33" cy="15" r="1.9" style="animation-delay:0.64s"/><circle class="bn" cx="29" cy="22" r="1.9" style="animation-delay:0.80s"/><circle class="bn" cx="35" cy="24" r="1.9" style="animation-delay:0.96s"/><circle class="bn" cx="30" cy="31" r="1.9" style="animation-delay:1.12s"/><circle class="bn" cx="24" cy="17" r="1.9" style="animation-delay:1.28s"/><circle class="bn" cx="24" cy="27" r="1.9" style="animation-delay:1.44s"/></svg>';
const IC_CHAT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></svg>';
const fab=document.createElement('button');fab.type='button';fab.className='ask-fab';fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','askPanel');
fab.innerHTML=IC_CHAT+'<span>Ask Pipe Ref AI</span>';
const pn=document.createElement('section');pn.className='ask-pn';pn.id='askPanel';pn.hidden=true;pn.setAttribute('role','dialog');pn.setAttribute('aria-label','Pipe Ref AI');
pn.innerHTML=`<div class="ask-hd"><div><b>Pipe Ref AI</b><small>Finds the right tool and answers piping questions</small></div><button type="button" class="ask-new" title="Start a new chat">New chat</button><button type="button" class="ask-fs" aria-label="Expand" title="Expand"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button type="button" class="ask-x" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="ask-log" id="askLog" aria-live="polite"></div>
<form class="ask-f" id="askForm"><textarea rows="1" placeholder="Ask a piping question or describe your task" aria-label="Your question" maxlength="800"></textarea><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></form>
<div class="ask-ft"><span id="askLeft"></span><span>AI answers can be wrong. Check against your project spec.</span></div>`;
document.body.append(fab,pn);
const log=pn.querySelector('#askLog'),form=pn.querySelector('#askForm'),ta=form.querySelector('textarea'),sendB=form.querySelector('button'),leftEl=pn.querySelector('#askLeft');

/* ---------- state (kept for this tab, so the chat survives page changes) ---------- */
/* the chat is kept in this browser for 8 hours after the last message, so a refresh or a new tab keeps it */
const KEEP=8*36e5,CK='pr_ask_chat';
let S=(()=>{try{const c=JSON.parse(localStorage.getItem(CK)||'null');if(c&&Date.now()-(c.t||0)<KEEP)return{msgs:(c.msgs||[]).filter(m=>m&&m.r!=='wait'),left:c.left??null,limit:c.limit??null,t:c.t};localStorage.removeItem(CK);}catch(e){}return ss('pr_ask')||{msgs:[],left:null,limit:null};})();
const save=()=>{const busy=S.msgs.some(m=>m.r==='wait');if(!busy)S.t=Date.now();try{localStorage.setItem(CK,JSON.stringify({t:S.t||Date.now(),msgs:S.msgs.filter(m=>m.r!=='wait').slice(-30),left:S.left,limit:S.limit}));}catch(e){ss('pr_ask',{msgs:S.msgs.slice(-30),left:S.left,limit:S.limit});}};
let busy=false;
const here=()=>(document.querySelector('h1')||{}).textContent||document.title.replace(/\s*\|.*$/,'');
const EX=['Which flange class do I need for 40 bar at 250 °C in A105?','Which tool helps me check an isometric against the P&ID?','How much straight run does an orifice meter need?','Minimum spacing between two 6 inch lines on a rack?'];

function paintLeft(){const p=pro();leftEl.textContent=S.left==null?(p?'Pro: 100 AI answers a day':'5 free AI answers a day'):`${S.left} of ${S.limit} AI answers left today`;}
function tools(list){if(!list||!list.length)return '';return `<div class="ask-tools"><span>Tools for this</span>${list.map(t=>`<a class="ask-tl" href="${esc(t.href)}"><div><b>${esc(t.t)}</b>${t.d?`<small>${esc(t.d)}</small>`:''}</div>${t.s&&t.s!=='All tables'?`<i>${esc(t.s)}</i>`:''}</a>`).join('')}</div>`;}
function escBox(m,why){return `<div class="ask-esc"><p>${why||'Still stuck? Engineers in Discussions can help with project-specific questions.'}</p><button type="button" class="ask-go pri" data-disc="${esc(m.room||'general')}" data-q="${esc(m.q||'')}">Ask in Discussions${m.room&&ROOMS[m.room]?` · ${ROOMS[m.room]}`:''}</button></div>`;}
function render(){
 if(!S.msgs.length){log.innerHTML=`<div class="ask-hi"><p>Ask about any piping topic, or describe what you are working on. I'll point you to the right Pipe Ref tool and answer what I can.</p><div class="ask-ex">${EX.map(x=>`<button type="button" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;paintLeft();return;}
 log.innerHTML=S.msgs.map((m,i)=>{
  if(m.r==='u')return `<div class="ask-m u">${esc(m.t)}</div>`+tools(m.tools);
  if(m.r==='wait')return `<div class="ask-m a ask-think" role="status" aria-label="Thinking"><span class="ask-br">${BRAIN}</span><span class="ask-steps"><b>Thinking</b><span class="ask-st"><i>Reading your question…</i><i>Searching Pipe Ref pages…</i><i>Checking codes and standards…</i><i>Writing the answer…</i></span></span></div>`;
  if(m.r==='err')return `<div class="ask-m a err">${esc(m.t)}</div>`+escBox(m,'');
  return `<div class="ask-m a">${md(m.t)}${m.demo?'<p style="margin-top:6px;font-size:12px;color:var(--muted)">Preview: sample answer. Live answers come from the AI on piperef.net.</p>':''}</div>`+
   (m.fb==='down'?escBox(m,'Sorry that did not help. Post it in Discussions and other engineers can answer.'):m.fb==='up'?'<div class="ask-fb">Thanks for the feedback.</div>':
   `<div class="ask-fb">Did this help? <button type="button" data-fb="up" data-i="${i}">Yes</button><button type="button" data-fb="down" data-i="${i}">No, ask in Discussions</button></div>`);
 }).join('');
 paintLeft();log.scrollTop=log.scrollHeight;
}

/* ---------- open / close ---------- */
/* the real number left today, counted per network on the server, so a new browser shows the same count */
let leftAt=0;function syncLeft(force){if(!LIVE||(!force&&Date.now()-leftAt<6e4))return;leftAt=Date.now();const p=pro();
 fetch(API+'/api/ask/left',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:p?p.key:'',sid:p?p.sid:''})}).then(r=>r.ok?r.json():null).then(j=>{if(!j||typeof j.left!=='number')return;S.left=j.left;S.limit=j.limit;save();paintLeft();}).catch(()=>{});}
document.addEventListener('pro-change',()=>{S.left=null;paintLeft();syncLeft(1);});
function open(){pn.hidden=false;syncLeft();fab.setAttribute('aria-expanded','true');render();setTimeout(()=>ta.focus(),30);ss('pr_ask_open',1);}
function close(){setFull(0);pn.hidden=true;fab.setAttribute('aria-expanded','false');fab.focus();ss('pr_ask_open',0);}
fab.addEventListener('click',open);
pn.querySelector('.ask-x').addEventListener('click',close);
const fsb=pn.querySelector('.ask-fs');
/* Expand fills the page's content area: below the top bar and right of the side menu */
function fitFull(){if(!pn.classList.contains('ask-full'))return;const m=document.getElementById('main'),h=document.querySelector('header.top');
 const l=m?Math.max(0,m.getBoundingClientRect().left):0,t=h?Math.max(0,h.getBoundingClientRect().bottom):0;pn.style.left=l+'px';pn.style.top=t+'px';}
addEventListener('resize',fitFull);{const sd=document.getElementById('side');if(sd&&window.ResizeObserver)new ResizeObserver(fitFull).observe(sd);const mm=document.getElementById('main');if(mm&&window.ResizeObserver)new ResizeObserver(fitFull).observe(mm);}
function setFull(on){on=!!on;if(pn.classList.contains('ask-full')===on)return;pn.classList.toggle('ask-full',on);document.documentElement.classList.toggle('ask-lock',on);const mn=document.getElementById('main');if(mn){if(on)mn.setAttribute('inert','');else mn.removeAttribute('inert');}ss('pr_ask_full',on?1:0);if(on)fitFull();else{pn.style.left='';pn.style.top='';}fsb.innerHTML=on?'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';fsb.setAttribute('aria-label',on?'Shrink':'Expand');fsb.title=on?'Shrink':'Expand';
 const l=document.getElementById('askLog');if(l)l.scrollTop=l.scrollHeight;}
fsb.addEventListener('click',()=>setFull(!pn.classList.contains('ask-full')));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pn.classList.contains('ask-full')&&!pn.hidden){e.stopPropagation();setFull(0);}},true);
pn.querySelector('.ask-new').addEventListener('click',()=>{S.msgs=[];save();try{localStorage.removeItem(CK);}catch(e){}render();ta.focus();});
pn.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
window.openAsk=q=>{open();if(q){ta.value=q;ta.focus();}};

/* ---------- asking ---------- */
const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,120)+'px';};
ta.addEventListener('input',grow);
ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{cancelable:true}));}});
form.addEventListener('submit',e=>{e.preventDefault();ask(ta.value);});
log.addEventListener('click',e=>{
 const ex=e.target.closest('[data-ex]');if(ex){ask(ex.dataset.ex);return;}
 const fb=e.target.closest('[data-fb]');if(fb){const m=S.msgs[+fb.dataset.i];if(m){m.fb=fb.dataset.fb;save();render();}return;}
 const d=e.target.closest('[data-disc]');if(d){goDisc(d.dataset.disc,d.dataset.q);return;}
 const a=e.target.closest('a[href]');if(a)ss('pr_ask_open',0);
});
function goDisc(room,q){ss('pr_ask_open',0);ss('pr_ask_draft',{room:ROOMS[room]?room:'general',text:q||''});try{sessionStorage.setItem('pr_ask_draft_t',String(Date.now()));}catch(e){}
 const url='discussions.html#room-'+(ROOMS[room]?room:'general');
 if(/discussions\.html$/.test(location.pathname)){location.hash='room-'+room;location.reload();}else location.href=url;}

function demoAnswer(q,list){
 const t=list.slice(0,2).map(x=>`[${x.t}](${x.href})`);
 return `Here is how I would approach it:\n- Start from the governing code for your service (usually **ASME B31.3** for process piping) and your project piping class.\n- ${t.length?`The best Pipe Ref tool for this is ${t.join(' and ')}.`:'Search the Pipe Ref tools from the menu for the values you need.'}\n- Treat any values as preliminary and check them against the project specification.\n\nIf you need a project-specific answer, ask in Discussions.`;
}
async function ask(q){
 q=String(q||'').trim();if(!q||busy)return;
 const list=match(q,10);
 const hist=S.msgs.filter(m=>m.r==='u'||m.r==='a').slice(-6).map(m=>({r:m.r,t:m.t}));
 S.msgs.push({r:'u',t:q,tools:list.slice(0,3)});S.msgs.push({r:'wait'});ta.value='';grow();busy=true;sendB.disabled=true;render();save();
 let reply;
 try{
  if(!LIVE){await new Promise(r=>setTimeout(r,3400));reply={r:'a',t:demoAnswer(q,list),room:'general',q,demo:1};}
  else{
   const p=pro();
   const r=await fetch(API+'/api/ask',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q,hist,here:here(),pages:list.map(x=>({u:x.href,t:x.t,d:(x.d||'').slice(0,200)})),key:p?p.key:'',sid:p?p.sid:''})});
   const j=await r.json().catch(()=>({}));
   if(j.left!=null){S.left=j.left;S.limit=j.limit;}
   if(!r.ok)reply={r:'err',t:j.message||'Pipe Ref AI could not answer just now.',room:'general',q};
   else reply={r:'a',t:j.answer||'',room:j.room||'general',q};
  }
 }catch(err){reply={r:'err',t:'Could not reach Pipe Ref AI. Check your connection, or ask in Discussions.',room:'general',q};}
 S.msgs=S.msgs.filter(m=>m.r!=='wait');S.msgs.push(reply);busy=false;sendB.disabled=false;save();render();ta.focus();
}

/* the header and side "Ask a question" links open this chat (the contact page stays as the fallback) */
document.addEventListener('click',e=>{const a=e.target.closest('a.askbtn,a[data-ask],#sideAsk');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();open();},true);
/* step aside while the What's new panel is open */
let syncQ=0;const sync=()=>{syncQ=0;const n=document.querySelector('.nw');const on=!!(n&&!n.hidden&&n.offsetParent!==null&&getComputedStyle(n).visibility!=='hidden');fab.style.display=on?'none':'';};
new MutationObserver(()=>{if(!syncQ)syncQ=requestAnimationFrame(sync);}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style']});sync();
if(ss('pr_ask_open')){open();if(ss('pr_ask_full'))setFull(1);}else render();
})();
