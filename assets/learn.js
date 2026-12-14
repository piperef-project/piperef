/* Learn pages: knowledge base search, lessons learned + shared stories, discussions.
   Content for the knowledge base and typical cases is static HTML in the page; stories and discussions come from the API (moderated). */
(function(){
const API='https://shop.piperef.net';
const LIVE=/(^|\.)piperef\.(site|net)$/.test(location.hostname)||(()=>{try{return !!localStorage.getItem('pr_live')}catch(e){return false}})();
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const para=s=>esc(s).split(/\n{2,}/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('');
const TOP={general:'General',layout:'Piping layout',modelling:'3D modelling (S3D, E3D)',materials:'Materials and specs',stress:'Stress and supports',site:'Construction and site',careers:'Careers and industry'};
const KIND={rework:'Rework',safety:'Safety',quality:'Quality',other:'Other'};
const fmtD=d=>{try{return new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});}catch(e){return d;}};

/* ---------- preview data (only off piperef.site / piperef.net, so the layout can be reviewed) ---------- */
const MOCK={threads:[{id:1,topic:'layout',title:'Straight length before a pump suction when the vendor gives none?',body:'Preview example. What straight length do you keep before an end-suction centrifugal pump when the vendor drawing gives no requirement?',name:'Preview example',role:'Piping designer',date:'2026-11-16',replies:1,last:'2026-11-16'},
 {id:2,topic:'modelling',title:'Keeping insulation attributes right in the 3D model',body:'Preview example. How do you make sure insulation thickness in the model matches the line list after every revision?',name:'Preview example',role:'Piping lead',date:'2026-11-15',replies:0,last:'2026-11-15'}],
 replies:{1:[{id:1,parent:null,body:'Preview example reply. Many specifications ask for at least 5 pipe diameters, more for double-suction pumps; follow the pump standard and the vendor once data arrives.',name:'Preview example',role:'Rotating equipment',date:'2026-11-16'}]},
 stories:[{id:1,kind:'rework',title:'Preview example: spools remade after a nozzle moved',story:'This is an example shown only in the preview. Real stories appear here after review.',lesson:'Hold piping near equipment until certified vendor data.',name:'Anonymous',role:'Piping designer',date:'2026-11-16'}]};
async function get(path){
 if(!LIVE){await new Promise(r=>setTimeout(r,150));
  if(path==='/api/stories')return {items:MOCK.stories};
  if(path.startsWith('/api/forum/threads/')){const id=+path.split('/').pop(),t=MOCK.threads.find(x=>x.id===id);if(!t)throw new Error('Not found');return {thread:t,replies:MOCK.replies[id]||[]};}
  if(path.startsWith('/api/forum/threads')){const tp=new URLSearchParams(path.split('?')[1]||'').get('topic');return {items:MOCK.threads.filter(t=>!tp||t.topic===tp)};}}
 const r=await fetch(API+path,{headers:{Accept:'application/json'}});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Could not load');return j;}
async function post(path,data){
 if(!LIVE){await new Promise(r=>setTimeout(r,250));return {ok:true,status:'pending'};}
 const r=await fetch(API+path,{method:'POST',headers:{'content-type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Could not send. Please try again.');return j;}
function bindForm(form,path,done){
 form.addEventListener('submit',async e=>{e.preventDefault();const msg=form.querySelector('.lf-msg'),btn=form.querySelector('button[type=submit]');
  const d=Object.fromEntries(new FormData(form).entries());d.consent=!!form.querySelector('[name=consent]').checked;
  const p=typeof path==='function'?path():path;
  msg.className='lf-msg';msg.textContent='';
  if(!d.consent){msg.className='lf-msg bad';msg.textContent='Please tick the box to confirm nothing confidential is included.';return;}
  btn.disabled=true;msg.textContent='Sending…';
  try{const j=await post(p,d);form.reset();msg.className='lf-msg ok';msg.textContent=!LIVE?'Preview only: nothing was sent.':j.status==='published'?'Posted.':'Thanks. Your story is waiting for review and will appear once approved.';done&&done(j);}
  catch(err){msg.className='lf-msg bad';msg.textContent=err.message;}
  btn.disabled=false;});}
const chipsBind=(wrap,attr,fn)=>wrap&&wrap.addEventListener('click',e=>{const b=e.target.closest('.kb-chip');if(!b)return;wrap.querySelectorAll('.kb-chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));fn(b.dataset[attr]);});

/* ---------- knowledge base ---------- */
function initKB(P){
 const q=P.querySelector('#kbQ');if(!q||P.__kb)return;P.__kb=1;
 let T='all',LVL='all';const n=P.querySelector('#kbN'),em=P.querySelector('#kbEmpty');
 const run=()=>{const s=q.value.trim().toLowerCase(),words=s.split(/\s+/).filter(Boolean);let c=0;
  P.querySelectorAll('.kb-sec').forEach(sec=>{let k=0;const tOk=T==='all'||sec.dataset.t===T;
   sec.querySelectorAll('.kb-q').forEach(d=>{const txt=d.textContent.toLowerCase(),ok=tOk&&(LVL==='all'||d.dataset.l===LVL)&&words.every(w=>txt.includes(w));d.hidden=!ok;if(ok)k++;if(words.length&&ok)d.open=true;else if(!words.length&&!d.dataset.keep)d.open=false;});
   sec.hidden=!k;c+=k;});
  n.textContent=c+(c===1?' answer':' answers');em.hidden=!!c;};
 let tm;q.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(run,120);});
 chipsBind(P.querySelector('.kb-chips:not(.iq-lvs)'),'t',v=>{T=v;run();});chipsBind(P.querySelector('.iq-lvs'),'l',v=>{LVL=v;run();});
 const h=location.hash;if(/^#q-/.test(h)){const d=P.querySelector(h);if(d){d.open=true;d.dataset.keep=1;setTimeout(()=>d.scrollIntoView({block:'start'}),60);}}
 P.querySelectorAll('.kb-perma').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'',a.getAttribute('href'));const u=location.href;navigator.clipboard&&navigator.clipboard.writeText(u).then(()=>{a.textContent='Link copied';setTimeout(()=>a.textContent='Link to this answer',1600);}).catch(()=>{});}));}

/* ---------- glossary ---------- */
function initGL(P){
 const q=P.querySelector('#glQ');if(!q||P.__gl)return;P.__gl=1;
 let T='all';const n=P.querySelector('#glN'),em=P.querySelector('#glEmpty'),az=P.querySelector('.gl-az');
 const run=()=>{const s=q.value.trim().toLowerCase(),words=s.split(/\s+/).filter(Boolean);let c=0;
  P.querySelectorAll('.gl-sec').forEach(sec=>{let k=0;
   sec.querySelectorAll('.gl-e').forEach(e=>{const term=e.querySelector('b').textContent.toLowerCase(),txt=e.textContent.toLowerCase();
    const ok=(T==='all'||e.dataset.t===T)&&words.every(w=>txt.includes(w));e.hidden=!ok;if(ok)k++;
    e.classList.toggle('hit',!!s&&term===s);});
   sec.hidden=!k;c+=k;const a=az&&az.querySelector('a[href="#'+sec.id+'"]');if(a)a.classList.toggle('off',!k);});
  n.textContent=c+(c===1?' term':' terms');em.hidden=!!c;};
 let tm;q.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(run,120);});
 chipsBind(P.querySelector('.kb-chips'),'t',v=>{T=v;run();});
 const h=location.hash;if(/^#g-/.test(h)){const e=P.querySelector(h);if(e){e.classList.add('hit');setTimeout(()=>e.scrollIntoView({block:'center'}),60);}}}

/* ---------- lessons learned ---------- */
async function initLessons(P){
 if(P.__ll)return;P.__ll=1;
 chipsBind(P.querySelector('.kb-chips'),'k',v=>P.querySelectorAll('.ll-card').forEach(c=>c.hidden=v!=='all'&&c.dataset.k!==v));
 const box=P.querySelector('#llShared');
 const load=async()=>{try{const j=await get('/api/stories');
   box.innerHTML=j.items.length?`<div class="ll-grid">${j.items.map(s=>`<article class="ll-card ll-real"><div class="ll-top"><span class="ll-tag ll-${esc(s.kind)}">${esc(KIND[s.kind]||s.kind)}</span><span class="ll-typ">${esc(s.name||'Anonymous')}${s.role?' · '+esc(s.role):''} · ${fmtD(s.date)}</span></div><h3>${esc(s.title)}</h3>${para(s.story)}${s.lesson?`<div class="ll-prev"><b>What they learned</b>${para(s.lesson)}</div>`:''}</article>`).join('')}</div>`
    :'<p class="ll-sub">No stories yet. Be the first to share one below.</p>';}
  catch(e){box.innerHTML='<p class="ll-sub">Stories could not load right now. Please try again later.</p>';}};
 load();bindForm(P.querySelector('#stForm'),'/api/stories');}

/* ---------- discussions: topic chat rooms ---------- */
const ROOMD={general:'Anything about piping and engineering work',layout:'Plot plans, routing, nozzles, access and pipe racks',modelling:'S3D, E3D, PDMS, Plant 3D and model reviews',materials:'Piping classes, PMS, valves, gaskets and bolting',stress:'Flexibility, supports, CAESAR II and loads',site:'Fabrication, erection, hydrotest and site queries',careers:'Jobs, interviews, salaries and learning'};
const CMOCK=[{id:1,n:'Preview example',r:'Piping designer',b:'Preview only. What straight length do you keep before a pump suction when the vendor gives none?',at:Date.now()-36e5},{id:2,n:'Preview example',r:'Senior designer',b:'Most specs ask for 5D minimum, more for double-suction pumps.',at:Date.now()-30e5,q:{id:1,n:'Preview example',b:'What straight length do you keep before a pump suction…'}}];
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}};
const linkify=s=>esc(s).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)]/g,u=>`<a href="${u}" target="_blank" rel="noopener nofollow ugc">${u}</a>`).replace(/\n/g,'<br>');
const hue=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h;};
const hm=t=>new Date(t).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
const dayLbl=t=>{const d=new Date(t),n=new Date(),y=new Date(Date.now()-864e5);const k=x=>x.toDateString();return k(d)===k(n)?'Today':k(d)===k(y)?'Yesterday':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});};
function initForum(P){
 if(P.__fm)return;P.__fm=1;
 const log=P.querySelector('#ctLog'),form=P.querySelector('#ctForm'),ta=form.querySelector('textarea'),who=P.querySelector('#ctWho'),rep=P.querySelector('#ctRep'),hint=P.querySelector('#ctHint'),newB=P.querySelector('#ctNew');
 const hm0=location.hash.match(/^#room-([a-z]+)(?:\/m-(\d+))?$/)||[];let ROOM=hm0[1],JUMP=+hm0[2]||0,MAIL=false;if(!TOP[ROOM])ROOM=ls('pr_chat_room')||'general';if(!TOP[ROOM])ROOM='general';
 let MSG=[],LAST=0,REPLY=null,timer=null,busy=false;const mine=new Set(ls('pr_chat_mine')||[]);
 const markSeen=()=>{if(!LAST)return;const s=ls('pr_chat_seen')||{};if((s[ROOM]||0)<LAST){s[ROOM]=LAST;ls('pr_chat_seen',s);}const u=window.__chatUnread||{};u[ROOM]=0;paintBadges(u);window.__chatAlertsRun&&setTimeout(window.__chatAlertsRun,1500);};
 const paintBadges=u=>{P.querySelectorAll('.ct-room').forEach(b=>{let d=b.querySelector('.ct-dot');const n=(u||{})[b.dataset.room]||0;if(!n||b.dataset.room===ROOM){d&&d.remove();return;}if(!d){d=document.createElement('span');d.className='ct-dot';b.appendChild(d);}d.textContent=n;d.setAttribute('aria-label',n+' new replies to you');});};
 document.addEventListener('chat-unread',e=>paintBadges(e.detail));
 const me=()=>ls('pr_chat_me')||{};
 const sayHint=(t,bad)=>{hint.textContent=t;hint.className='ct-hint'+(bad?' bad':'');};
 const setWho=()=>{const m=me();who.hidden=!!(m.name&&m.ok);who.querySelector('.ct-alert').hidden=!MAIL;if(m.name&&m.ok)hint.innerHTML=`Posting as <b>${esc(m.name)}</b>${m.role?' · '+esc(m.role):''}${MAIL?(m.notify&&m.email?' · email alerts on':' · email alerts off'):''} · <button type="button" class="ct-chg">change</button> · Enter to send, Shift+Enter for a new line`;else{who.querySelector('[name=name]').value=m.name||'';who.querySelector('[name=role]').value=m.role||'';who.querySelector('[name=email]').value=m.email||'';who.querySelector('[name=notify]').checked=!!m.notify;sayHint('Enter your name once to start chatting.');}};
 const near=()=>log.scrollHeight-log.scrollTop-log.clientHeight<120;
 const toMe=m=>m.q&&mine.has(ROOM+':'+m.q.id)&&!mine.has(ROOM+':'+m.id);
 const bubble=m=>`<div class="ct-m${mine.has(ROOM+':'+m.id)?' me':''}${toMe(m)?' tome':''}" id="m-${m.id}"><span class="ct-av" style="--h:${hue(m.n)}" aria-hidden="true">${esc(m.n.trim()[0]||'?').toUpperCase()}</span><div class="ct-bd"><div class="ct-mh"><b>${esc(m.n)}</b>${m.r?`<span>${esc(m.r)}</span>`:''}${toMe(m)?'<em class="ct-tome">Reply to you</em>':''}<time>${hm(m.at)}</time></div>${m.q?`<a class="ct-q" href="#m-${m.q.id}" data-jump="${m.q.id}"><b>${esc(m.q.n)}</b>${esc(m.q.b)}</a>`:''}<div class="ct-tx">${linkify(m.b)}</div><button type="button" class="ct-rb" data-rid="${m.id}">Reply</button></div></div>`;
 const render=(stick)=>{
  if(!MSG.length){log.innerHTML=`<p class="ct-empty">No messages in ${esc(TOP[ROOM])} yet. Start the conversation below.</p>`;return;}
  let h='',d='';for(const m of MSG){const l=dayLbl(m.at);if(l!==d){d=l;h+=`<p class="ct-day"><span>${l}</span></p>`;}h+=bubble(m);}
  log.innerHTML=h;if(stick)log.scrollTop=log.scrollHeight;};
 const roomsBar=P.querySelector('#ctRooms');
 const paintRooms=()=>roomsBar.querySelectorAll('.ct-room').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.room===ROOM)));
 const loadRooms=async()=>{if(!LIVE)return;try{const j=await get('/api/chat');if(j.mail!==MAIL){MAIL=!!j.mail;setWho();}roomsBar.querySelectorAll('.ct-room').forEach(b=>{const r=j.rooms[b.dataset.room],s=b.querySelector('[data-last]');s.textContent=r&&r.last?`${r.last.n}: ${r.last.b}`:'No messages yet';});}catch(e){}};
 const poll=async(full)=>{if(busy)return;busy=true;
  try{let items;if(!LIVE){items=full?CMOCK:[];}else{const j=await get('/api/chat/'+ROOM+(full||!LAST?'':'?after='+LAST));items=j.items;}
   if(full){MSG=items;LAST=items.length?items[items.length-1].id:0;render(true);if(JUMP){const t=P.querySelector('#m-'+JUMP);JUMP=0;if(t){t.scrollIntoView({block:'center'});t.classList.add('hl');setTimeout(()=>t.classList.remove('hl'),2500);}}markSeen();}
   else if(items.length){const st=near();const ids=new Set(MSG.map(x=>x.id));items=items.filter(x=>!ids.has(x.id));if(items.length){MSG=MSG.concat(items).slice(-300);LAST=MSG[MSG.length-1].id;const top=log.scrollTop;render(st);if(!st){log.scrollTop=top;newB.hidden=false;}else markSeen();}}}
  catch(e){if(full)log.innerHTML='<p class="ct-empty">Messages could not load right now. Check your connection.</p>';}
  busy=false;};
 const start=()=>{clearInterval(timer);timer=setInterval(()=>{if(!document.hidden&&TAB==='forum')poll(false);},5000);};
 const openRoom=r=>{ROOM=r;ls('pr_chat_room',r);paintRooms();P.querySelector('#ctTitle').textContent=TOP[r];P.querySelector('#ctDesc').textContent=ROOMD[r]||'';ta.placeholder='Message '+TOP[r];
  if(!JUMP)history.replaceState(null,'','#room-'+r);clearReply();newB.hidden=true;log.innerHTML='<p class="ct-empty">Loading messages…</p>';MSG=[];LAST=0;poll(true);};
 const clearReply=()=>{REPLY=null;rep.hidden=true;};
 roomsBar.addEventListener('click',e=>{const b=e.target.closest('.ct-room');if(b&&b.dataset.room!==ROOM)openRoom(b.dataset.room);});
 log.addEventListener('scroll',()=>{if(near()){newB.hidden=true;markSeen();}});
 newB.addEventListener('click',()=>{log.scrollTop=log.scrollHeight;newB.hidden=true;});
 log.addEventListener('click',e=>{const r=e.target.closest('.ct-rb');if(r){const m=MSG.find(x=>x.id===+r.dataset.rid);if(!m)return;REPLY=m;rep.hidden=false;rep.querySelector('b').textContent=m.n;rep.querySelector('i').textContent=m.b.slice(0,90);ta.focus();return;}
  const q=e.target.closest('[data-jump]');if(q){e.preventDefault();const t=P.querySelector('#m-'+q.dataset.jump);if(t){t.scrollIntoView({block:'center',behavior:'smooth'});t.classList.add('hl');setTimeout(()=>t.classList.remove('hl'),1600);}}});
 rep.querySelector('button').addEventListener('click',clearReply);
 hint.addEventListener('click',e=>{if(e.target.closest('.ct-chg')){const m=me();m.ok=false;ls('pr_chat_me',m);setWho();}});
 const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,160)+'px';};
 ta.addEventListener('input',grow);
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}});
 form.addEventListener('submit',async e=>{e.preventDefault();const body=ta.value.trim();if(!body)return;
  let m=me();if(!(m.name&&m.ok)){const n=who.querySelector('[name=name]').value.trim(),r=who.querySelector('[name=role]').value.trim(),ok=who.querySelector('[name=consent]').checked;
   if(!n){sayHint('Enter your name first.',1);who.querySelector('[name=name]').focus();return;}
   if(!ok){sayHint('Please tick the box to confirm you won\'t post anything confidential.',1);return;}
   const em=(who.querySelector('[name=email]').value||'').trim(),nt=MAIL&&who.querySelector('[name=notify]').checked;
   if(nt&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){sayHint('Enter a valid email for reply alerts, or untick the box.',1);return;}
   m={name:n,role:r,ok:true,email:nt?em:'',notify:nt};ls('pr_chat_me',m);}
  const btn=form.querySelector('.ct-send');btn.disabled=true;
  try{if(!LIVE){sayHint('Preview only: nothing was sent.');}
   else{const j=await post('/api/chat/'+ROOM,{body,name:m.name,role:m.role,email:m.notify?m.email:'',notify:!!m.notify,reply:REPLY?REPLY.id:null,consent:true,botcheck:form.querySelector('[name=botcheck]').value});
    mine.add(ROOM+':'+j.item.id);ls('pr_chat_mine',[...mine].slice(-500));
    if(!MSG.some(x=>x.id===j.item.id)){MSG.push(j.item);LAST=Math.max(LAST,j.item.id);}render(true);const rs=roomsBar.querySelector(`[data-room="${ROOM}"] [data-last]`);if(rs)rs.textContent=`${j.item.n}: ${j.item.b.slice(0,80)}`;}
   ta.value='';grow();clearReply();setWho();}
  catch(err){sayHint(err.message,1);}
  btn.disabled=false;ta.focus();});
 setWho();openRoom(ROOM);loadRooms();start();
 (()=>{try{const d=JSON.parse(sessionStorage.getItem('pr_ask_draft')||'null');if(d&&d.text){sessionStorage.removeItem('pr_ask_draft');if(d.room&&TOP[d.room]&&d.room!==ROOM)openRoom(d.room);ta.value=d.text;ta.dispatchEvent(new Event('input'));setTimeout(()=>{ta.focus();ta.scrollIntoView({block:'center'});},120);}}catch(e){}})();setInterval(()=>{if(!document.hidden&&TAB==='forum')loadRooms();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&TAB==='forum')poll(false);});}

window.renderLearn=()=>{const k=typeof TAB!=='undefined'?TAB:'';const P=document.getElementById('p-'+k);if(!P)return;
 if(k==='kb'||k==='iq')initKB(P);else if(k==='gl')initGL(P);else if(k==='lessons')initLessons(P);else if(k==='forum')initForum(P);};
window.renderLearn();
})();
