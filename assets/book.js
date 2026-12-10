/* Pipe Ref books: live catalog from shop.piperef.net, free preview (pdf.js), Razorpay checkout, download and resend. */
const P=document.getElementById('p-book');
const V='20261210d';
const SHOP='https://shop.piperef.net/api/book';
if(!document.getElementById('bk-css')){const st=document.createElement('style');st.id='bk-css';st.textContent=`
#p-book .bk{display:grid;gap:30px;margin-bottom:30px}
#p-book .bk-hero{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:36px;align-items:start;background:linear-gradient(135deg,#0B1F4D,#16336F);color:#fff;border-radius:22px;padding:clamp(20px,4vw,40px)}
#p-book .bk-cover{width:100%;height:auto;border-radius:6px;box-shadow:0 24px 50px rgba(0,0,0,.45);transform:rotate(-2deg)}
#p-book .bk-info h1{font-size:clamp(30px,4vw,46px);line-height:1.05;margin:4px 0 12px;color:#fff;text-wrap:balance}
#p-book .bk-lead{font-size:16.5px;line-height:1.6;color:rgba(255,255,255,.86);max-width:62ch;margin:0 0 16px}
#p-book .bk-facts{list-style:none;padding:0;margin:0 0 20px;display:flex;flex-wrap:wrap;gap:8px}
#p-book .bk-facts li{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:5px 12px;font-size:13.5px}
#p-book .bk-facts b{color:#FACC15}
#p-book .bk-buy{background:#fff;color:#0F1B2D;border-radius:16px;padding:18px;max-width:520px}
#p-book .bk,#p-book .bk *{min-width:0}
#p-book .bk-price{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px}
#p-book .bk-cur{display:flex;flex-direction:column;gap:2px;border:1px solid #DCE3EE;border-radius:12px;padding:10px 12px}
#p-book .bk-cur b{font-size:24px;font-variant-numeric:tabular-nums}#p-book .bk-cur>span{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 6px}#p-book .bk-cur small{font-size:12px;color:#5B6B7F}
#p-book .bk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;border:0;border-radius:12px;background:#FACC15;color:#0B1F4D;font:inherit;font-size:17px;font-weight:700;cursor:pointer;text-decoration:none}
#p-book .bk-btn:hover{filter:brightness(.97)}#p-book .bk-btn:focus-visible{outline:3px solid #1D4ED8;outline-offset:2px}
#p-book .bk-btn.ghost{width:auto;min-height:44px;padding:0 18px;font-size:15px;background:var(--sheet);color:var(--ink);border:1px solid var(--rule-strong)}
#p-book .bk-note{font-size:13px;color:#5B6B7F;margin:10px 0 0;line-height:1.5}
#p-book .bk-small{font-size:13.5px;color:var(--muted)}#p-book .bk-hero .bk-small{color:rgba(255,255,255,.75)}#p-book .bk-hero .bk-small a{color:#fff}
#p-book .bk-sec h2{font-size:22px;margin:0 0 8px}#p-book .bk-sec>p{max-width:72ch;color:var(--ink-2);margin:0 0 12px}
#p-book .bk-two{display:grid;grid-template-columns:1fr 1fr;gap:24px}
#p-book .bk-toc{margin:0;padding:0;list-style:none;counter-reset:c;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px 18px}
#p-book .bk-toc li{display:grid;grid-template-columns:44px 1fr;column-gap:8px;padding:10px 0;border-bottom:1px solid var(--rule)}
#p-book .bk-toc li::before{content:attr(data-n);grid-row:span 2;font-weight:700;color:var(--accent);font-size:16px;font-variant-numeric:tabular-nums}
#p-book .bk-toc b{font-size:15px}#p-book .bk-toc span{font-size:13px;color:var(--muted)}
#p-book .bk-viewer{border:1px solid var(--rule);border-radius:16px;background:#E9EDF3;padding:16px;display:grid;gap:12px;justify-items:center}
#p-book .bk-pages{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;width:100%;padding-bottom:6px}
#p-book .bk-pages canvas{flex:0 0 auto;scroll-snap-align:center;height:min(560px,70vh);width:auto;background:#fff;box-shadow:0 8px 20px rgba(15,27,45,.18);border-radius:3px}
#p-book .bk-vbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;font-size:14px;color:#33465C}
#p-book .bk-vbar button{min-width:44px;min-height:40px;border-radius:10px;border:1px solid #C8D1DE;background:#fff;font:inherit;font-weight:700;cursor:pointer;color:#0F1B2D}
#p-book .bk-resend{display:flex;gap:8px;flex-wrap:wrap;max-width:560px}
#p-book .bk-resend input{flex:1;min-width:220px;height:44px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:16px;background:var(--sheet);color:var(--ink)}
#bkDlg{border:0;padding:0;background:transparent;width:min(460px,calc(100vw - 24px))}
#bkDlg::backdrop{background:rgba(11,31,77,.32);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#bkDlg .bd{background:var(--sheet);color:var(--ink);border-radius:18px;padding:20px;display:grid;gap:12px;box-shadow:0 30px 70px rgba(0,0,0,.3)}
#bkDlg h2{margin:0;font-size:20px}#bkDlg .x{position:absolute;right:14px;top:12px;width:40px;height:40px;border-radius:50%;border:1px solid var(--rule);background:var(--paper);font-size:20px;cursor:pointer;color:var(--ink)}
#bkDlg label{display:grid;gap:5px;font-size:13px;font-weight:600}
#bkDlg input[type=text],#bkDlg input[type=email]{height:44px;border:1px solid var(--rule-strong);border-radius:10px;padding:0 12px;font:inherit;font-size:16px;background:var(--paper);color:var(--ink)}
#bkDlg .seg{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--rule-strong);border-radius:10px;overflow:hidden}
#bkDlg .seg button{border:0;background:var(--sheet);color:var(--ink-2);font:inherit;font-size:14px;font-weight:600;padding:10px;cursor:pointer;min-height:44px}
#bkDlg .seg button[aria-pressed=true]{background:#0B1F4D;color:#fff}
#bkDlg .agree{display:flex;gap:8px;align-items:flex-start;font-weight:400;font-size:13px;color:var(--ink-2)}
#bkDlg .agree input{margin-top:3px;width:18px;height:18px}
#bkDlg .pay{min-height:50px;border:0;border-radius:12px;background:#FACC15;color:#0B1F4D;font:inherit;font-size:17px;font-weight:700;cursor:pointer}
#bkDlg .pay[disabled]{opacity:.6;cursor:wait}
#bkDlg .msg{font-size:13.5px;color:#B42318;margin:0;min-height:1em}
#bkDlg .ok{text-align:center;display:grid;gap:10px;justify-items:center}
#bkDlg .ok .tick{width:56px;height:56px;border-radius:50%;background:#1F8A4C;color:#fff;display:grid;place-items:center;font-size:28px;font-weight:700}
#bkDlg .ok a.dl{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 22px;border-radius:12px;background:#1D4ED8;color:#fff;font-weight:700;text-decoration:none}
#bkDlg .fine{font-size:12.5px;color:var(--muted);margin:0;line-height:1.5}
#p-book .bk-head h1{font-size:clamp(28px,3.6vw,40px);margin:0 0 6px}#p-book .bk-head p{max-width:70ch;color:var(--ink-2);margin:0}
#p-book .bk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
#p-book .bk-card{display:grid;grid-template-rows:auto 1fr auto;gap:10px;border:1px solid var(--rule);border-radius:16px;background:var(--sheet);padding:16px;cursor:pointer;transition:transform .15s,box-shadow .15s}
#p-book .bk-card:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(15,27,45,.14)}
#p-book .bk-card img{width:100%;height:auto;display:block;aspect-ratio:560/792;object-fit:cover;border-radius:6px;background:#E9EDF3;box-shadow:0 8px 20px rgba(15,27,45,.18)}
#p-book .bk-card small{color:var(--muted);font-size:12.5px}#p-book .bk-card h2{font-size:18px;margin:2px 0 0;line-height:1.25}
#p-book .bk-pr{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}#p-book .bk-pr b{font-size:20px;font-variant-numeric:tabular-nums}
#p-book .bk-pr s{color:var(--muted);font-size:14px}#p-book .bk-pr em{font-style:normal;font-size:12.5px;font-weight:700;color:#1F8A4C;background:rgba(31,138,76,.1);border-radius:999px;padding:1px 8px}
#p-book .bk-cur s{color:#8592A3;font-size:13px;margin-left:6px;font-weight:400}#p-book .bk-cur em{font-style:normal;font-size:11.5px;font-weight:700;color:#1F8A4C;background:rgba(31,138,76,.1);border-radius:999px;padding:1px 7px;align-self:flex-start;margin-top:2px}
#p-book .bk-more{font-size:13.5px;font-weight:600;color:var(--accent)}
#p-book .bk-grid{grid-template-columns:repeat(auto-fill,minmax(230px,280px))}
#p-book .bk-card{grid-template-rows:auto auto 1fr auto}
#p-book .bk-soon{cursor:default;border-style:dashed;background:var(--paper);grid-template-rows:auto auto 1fr}
#p-book .bk-soon:hover{transform:none;box-shadow:none}
#p-book .bk-soon-art{aspect-ratio:560/792;border-radius:6px;background:linear-gradient(160deg,#E8EEFC,#F7F9FD);display:grid;place-items:center}
:root[data-theme=dark] #p-book .bk-soon-art{background:linear-gradient(160deg,#16233D,#0F1830)}
#p-book .bk-soon-art svg{width:46%;fill:none;stroke:var(--accent);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.75}
#p-book .bk-soon-p{margin:0;font-size:13.5px;color:var(--muted)}
#p-book .bk-kick{font-size:13px;color:#FACC15;margin:0;font-weight:600}
#p-book .bk-back{display:inline-flex;gap:6px;align-items:center;font-size:14px;margin-bottom:10px}
#p-book .bk-toc2{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:4px 18px}
#p-book .bk-toc2 li{padding:10px 0;border-bottom:1px solid var(--rule);display:grid;gap:2px}#p-book .bk-toc2 b{font-size:15px}#p-book .bk-toc2 span{font-size:13px;color:var(--muted)}
#p-book .bk-desc p{margin:0 0 10px}
#bkDlg .seg button s{opacity:.7;font-weight:400;margin-left:4px}
@media(max-width:520px){#p-book .bk-price{grid-template-columns:1fr}}
@media(max-width:600px){#p-book .bk-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#p-book .bk-card{padding:10px;gap:8px}#p-book .bk-card h2{font-size:15px}#p-book .bk-pr b{font-size:17px}#p-book .bk-soon-p{font-size:12.5px}}
@media(max-width:820px){#p-book .bk-hero{grid-template-columns:minmax(0,1fr)}#p-book .bk-cover{max-width:220px;margin:0 auto}#p-book .bk-two{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){#p-book .bk-cover{transform:none}}
`;document.head.appendChild(st);}


const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=v=>'₹'+Number(v||0).toLocaleString('en-IN',{maximumFractionDigits:2}),usd=v=>'US$'+Number(v||0).toFixed(2);
const off=(a,m)=>m>a&&a>0?Math.round((1-a/m)*100):0;
let cur='INR';try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';cur=/Calcutta|Kolkata/.test(tz)?'INR':'USD';}catch(e){}
let BOOKS=[],shopOK=null,BOOK=null;
const APP=P.querySelector('#bkApp');
fetch(SHOP+'/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{shopOK=!!(j&&j.ok);}).catch(()=>{shopOK=false;});
function priceLine(b,c){const a=c==='INR'?b.inr:b.usd,m=c==='INR'?b.mrp_inr:b.mrp_usd,f=c==='INR'?inr:usd;return `<b>${f(a)}</b>${m>a?`<s>${f(m)}</s><em>${off(a,m)}% off</em>`:''}`;}
async function load(){
  try{const r=await fetch('https://shop.piperef.net/api/books',{cache:'no-store'});if(!r.ok)throw 0;BOOKS=(await r.json()).books||[];}catch(e){BOOKS=null;}
  route();
}
function route(){
  if(BOOKS===null){APP.innerHTML='<p class="bk-small">The books could not be loaded right now. Please refresh in a minute.</p>';return;}
  if(!BOOKS.length){APP.innerHTML='<div class="bk-sec"><h2>Coming soon</h2><p>The first books are being prepared. Check back soon.</p></div>';return;}
  const id=decodeURIComponent(location.hash.slice(1));const b=BOOKS.find(x=>x.id===id);
  b?detail(b):grid();
}
addEventListener('hashchange',()=>{route();scrollTo({top:0});});
function grid(){BOOK=null;document.title='Engineering Books (PDF) – Practical Guides for Engineers and Designers | Pipe Ref';
  APP.innerHTML=`<div class="bk-grid">${BOOKS.map(b=>`<article class="bk-card" data-id="${esc(b.id)}" tabindex="0" role="link" aria-label="${esc(b.title)}">
   <img src="${esc(b.cover)}" alt="Cover of ${esc(b.title)}" loading="lazy" width="560" height="792"><div>${b.kicker?`<small>${esc(b.kicker)}</small>`:''}<h2>${esc(b.title)}</h2></div>
   <div class="bk-pr">${priceLine(b,cur)}</div><span class="bk-more">View book →</span></article>`).join('')}<article class="bk-card bk-soon" aria-label="New books on the way"><div class="bk-soon-art" aria-hidden="true"><svg viewBox="0 0 120 160"><rect x="14" y="10" width="92" height="140" rx="6"/><path d="M34 46h52M34 60h40M34 74h46"/><circle cx="60" cy="112" r="16"/><path d="M60 104v8l6 4"/></svg></div><div><small>Coming soon</small><h2>New books are on the way</h2></div><p class="bk-soon-p">More practical guides for engineers and designers in other disciplines are being written. Check back soon.</p></article></div>`;
}
P.addEventListener('click',e=>{const c=e.target.closest('.bk-card:not(.bk-soon)');if(c){location.hash=c.dataset.id;}});
P.addEventListener('keydown',e=>{const c=e.target.closest('.bk-card:not(.bk-soon)');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();location.hash=c.dataset.id;}});
function detail(b){BOOK=b;
  const paras=String(b.desc||'').split(/\n\s*\n/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
  APP.innerHTML=`<a class="bk-back" href="#">← All books</a>
<section class="bk-hero">
 <img class="bk-cover" src="${esc(b.cover)}" width="560" height="792" alt="Cover of ${esc(b.title)}">
 <div class="bk-info">${b.kicker?`<p class="bk-kick">${esc(b.kicker)}</p>`:''}
  <h2 style="font-size:clamp(28px,3.8vw,44px);line-height:1.05;margin:4px 0 12px;color:#fff;text-wrap:balance">${esc(b.title)}</h2>
  <div class="bk-lead">${paras}</div>
  ${(b.points||[]).length?`<ul class="bk-facts">${b.points.map(p=>`<li>${esc(p).replace(/^(\d[\d,.]*)/,'<b>$1</b>')}</li>`).join('')}</ul>`:''}
  <div class="bk-buy"><div class="bk-price">
   <span class="bk-cur" data-cur="INR"><span>${priceLine(b,'INR')}</span><small>India · UPI, cards, netbanking</small></span>
   <span class="bk-cur" data-cur="USD"><span>${priceLine(b,'USD')}</span><small>Outside India · international cards</small></span></div>
   <button type="button" class="bk-btn" id="bkOpen">Buy the PDF</button>
   <p class="bk-note">Instant download after payment, and the link is emailed to you. Your copy is stamped with your name and order number.</p></div>
  <p class="bk-small"><a href="#bkPreview" data-noroute>Read ${b.preview_pages} pages free</a> · <a href="#bkResend" data-noroute>Already bought? Get your link again</a></p>
 </div></section>
<section class="bk-sec" id="bkPreview"><h2>Read the first ${b.preview_pages} pages</h2><div id="bkViewer" class="bk-viewer"><a class="bk-btn ghost" href="${esc(b.preview)}">Open the free preview (PDF)</a></div></section>
${(b.contents||[]).length?`<section class="bk-sec"><h2>What is inside</h2><ul class="bk-toc2">${b.contents.map(c=>`<li><b>${esc(c[0])}</b>${c[1]?`<span>${esc(c[1])}</span>`:''}</li>`).join('')}</ul></section>`:''}`;
  document.title=`${b.title} (PDF) | Pipe Ref books`;
  let ld=document.getElementById('bkLD');if(!ld){ld=document.createElement('script');ld.type='application/ld+json';ld.id='bkLD';document.head.appendChild(ld);}
  ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:b.title+' (PDF)',image:b.cover,description:String(b.desc||'').slice(0,500),brand:{'@type':'Brand',name:'Pipe Ref'},
    offers:[{'@type':'Offer',price:String(b.inr),priceCurrency:'INR',availability:'https://schema.org/InStock',url:'https://piperef.net/books.html#'+b.id},{'@type':'Offer',price:String(b.usd),priceCurrency:'USD',availability:'https://schema.org/InStock',url:'https://piperef.net/books.html#'+b.id}]});
  viewer(b);
}
P.addEventListener('click',e=>{const a=e.target.closest('a[data-noroute]');if(a){e.preventDefault();const t=P.querySelector(a.getAttribute('href'));t&&t.scrollIntoView({behavior:'smooth'});}});

/* ---------- preview viewer ---------- */
async function viewer(b){const box=P.querySelector('#bkViewer');if(!box)return;
  try{const L=await import(`./pdfjs/pdf.min.mjs?v=${V}`);L.GlobalWorkerOptions.workerSrc=new URL(`./pdfjs/pdf.worker.min.mjs?v=${V}`,import.meta.url).href;
    const doc=await L.getDocument(b.preview).promise;if(BOOK!==b)return;
    box.innerHTML=`<div class="bk-pages" id="bkPages" tabindex="0" aria-label="Preview pages, scroll sideways"></div><div class="bk-vbar"><button type="button" data-v="-1" aria-label="Previous page">‹</button><span id="bkPg">Page 1 of ${doc.numPages}</span><button type="button" data-v="1" aria-label="Next page">›</button><a href="${esc(b.preview)}" style="margin-left:8px">Open as PDF</a></div>`;
    const wrap=box.querySelector('#bkPages'),cvs=[];
    for(let i=1;i<=doc.numPages;i++){const c=document.createElement('canvas');c.width=420;c.height=594;c.setAttribute('aria-label',`Preview page ${i}`);wrap.appendChild(c);cvs.push(c);}
    const done=new Set();const draw=async i=>{if(done.has(i))return;done.add(i);const pg=await doc.getPage(i+1),c=cvs[i];const s=(Math.min(2,devicePixelRatio||1)*560)/pg.getViewport({scale:1}).height;const vp=pg.getViewport({scale:s});c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;};
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)draw(cvs.indexOf(e.target));}),{root:wrap,rootMargin:'0px 600px'});cvs.forEach(c=>io.observe(c));
    let at=0;const go=d=>{at=Math.max(0,Math.min(cvs.length-1,at+d));cvs[at].scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});box.querySelector('#bkPg').textContent=`Page ${at+1} of ${cvs.length}`;};
    box.addEventListener('click',e=>{const x=e.target.closest('[data-v]');if(x)go(+x.dataset.v);});
    wrap.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1);}if(e.key==='ArrowLeft'){e.preventDefault();go(-1);}});
    wrap.addEventListener('scroll',()=>{const mid=wrap.scrollLeft+wrap.clientWidth/2;let best=0,bd=1e9;cvs.forEach((c,i)=>{const d=Math.abs(c.offsetLeft+c.clientWidth/2-mid);if(d<bd){bd=d;best=i;}});at=best;box.querySelector('#bkPg').textContent=`Page ${at+1} of ${cvs.length}`;},{passive:true});
  }catch(e){}
}

/* ---------- checkout ---------- */
function dlg(){let d=document.getElementById('bkDlg');if(d)return d;d=document.createElement('dialog');d.id='bkDlg';d.setAttribute('aria-labelledby','bkT');document.body.appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.x'))d.close();});return d;}
const payLabel=()=>`Pay ${cur==='INR'?inr(BOOK.inr):usd(BOOK.usd)}`;
function form(){const d=dlg(),b=BOOK;d.innerHTML=`<div class="bd" style="position:relative"><button type="button" class="x" aria-label="Close">×</button><h2 id="bkT">Buy ${esc(b.title)}</h2>
  <form id="bkF" style="display:grid;gap:12px">
  <div class="seg" role="group" aria-label="Currency"><button type="button" data-c="INR" aria-pressed="${cur==='INR'}">${inr(b.inr)}${b.mrp_inr>b.inr?`<s>${inr(b.mrp_inr)}</s>`:''} · India</button><button type="button" data-c="USD" aria-pressed="${cur==='USD'}">${usd(b.usd)}${b.mrp_usd>b.usd?`<s>${usd(b.mrp_usd)}</s>`:''} · Outside India</button></div>
  <label>Your name<input type="text" name="name" required maxlength="80" autocomplete="name"></label>
  <label>Email for the download link<input type="email" name="email" required maxlength="120" autocomplete="email"></label>
  <label class="agree"><input type="checkbox" name="agree" required><span>I agree to the <a href="terms.html" target="_blank">terms</a> and <a href="refund-policy.html" target="_blank">refund policy</a>. The PDF is for my personal use.</span></label>
  <button class="pay" type="submit">${payLabel()}</button><p class="msg" role="alert"></p>
  <p class="fine">Payment is handled by Razorpay. Your copy will be stamped with your name, email and order number.</p></form></div>`;
  if(d.showModal&&!d.open)d.showModal();d.querySelector('input[name=name]').focus();}
function loadRzp(){return new Promise((res,rej)=>{if(window.Razorpay)return res();const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=res;s.onerror=()=>rej(new Error('Razorpay could not load. Check your connection and try again.'));document.head.appendChild(s);});}
async function post(path,body){const r=await fetch(SHOP+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||'Something went wrong. Please try again.');return j;}
function success(j){const d=dlg();d.innerHTML=`<div class="bd ok" style="position:relative"><button type="button" class="x" aria-label="Close">×</button><div class="tick" aria-hidden="true">✓</div><h2 id="bkT">Payment received</h2>
  <a class="dl" href="${esc(j.url)}">Download your PDF</a>
  <p class="fine">${j.mailed?`We also emailed this link to ${esc(j.email)}.`:`Save the PDF now. If no email arrives, use "Email my links again" on this page.`} The link works for ${j.days} days and up to ${j.max} downloads.</p></div>`;if(!d.open&&d.showModal)d.showModal();}
P.addEventListener('click',e=>{if(e.target.closest('#bkOpen')){if(shopOK===false){const d=dlg();d.innerHTML=`<div class="bd" style="position:relative"><button type="button" class="x" aria-label="Close">×</button><h2 id="bkT">Almost ready</h2><p>Online payment is being set up and opens very soon. Email contact.piperef@gmail.com to be told when it is live.</p></div>`;d.showModal&&d.showModal();return;}form();}
  const c=e.target.closest('.bk-cur');if(c&&BOOK){cur=c.dataset.cur;form();}});
document.addEventListener('click',e=>{const b=e.target.closest('#bkDlg .seg button');if(!b)return;cur=b.dataset.c;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelector('#bkDlg .pay').textContent=payLabel();});
document.addEventListener('submit',async e=>{if(e.target.id!=='bkF')return;e.preventDefault();const f=e.target,btn=f.querySelector('.pay'),msg=f.querySelector('.msg');msg.textContent='';btn.disabled=true;
  try{const name=f.name.value.trim(),email=f.email.value.trim();
    const [o]=await Promise.all([post('/order',{book:BOOK.id,name,email,cur}),loadRzp()]);
    const rz=new window.Razorpay({key:o.key,amount:o.amount,currency:o.currency,order_id:o.order_id,name:'Pipe Ref',description:(o.title||BOOK.title)+' (PDF)',prefill:{name,email},notes:{book:BOOK.id},theme:{color:'#0B1F4D'},
      handler:async r=>{try{success(await post('/verify',{order_id:r.razorpay_order_id,payment_id:r.razorpay_payment_id,signature:r.razorpay_signature}));}catch(err){form();const m=document.querySelector('#bkDlg .msg');if(m)m.textContent=err.message+' Payment ID: '+r.razorpay_payment_id;}},
      modal:{ondismiss:()=>{btn.disabled=false;}}});
    rz.on('payment.failed',r=>{msg.textContent='Payment failed: '+((r.error&&r.error.description)||'please try again.');btn.disabled=false;});
    document.getElementById('bkDlg').close();rz.open();
  }catch(err){msg.textContent=err.message;btn.disabled=false;}});
P.addEventListener('submit',async e=>{if(e.target.id!=='bkResendF')return;e.preventDefault();const m=P.querySelector('#bkResendMsg');m.textContent='Sending…';
  try{const j=await post('/resend',{email:e.target.querySelector('input').value.trim()});m.textContent=j.message;}catch(err){m.textContent=shopOK===false?'Online orders open soon.':err.message;}});
load();
