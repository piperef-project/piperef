/* Feedback & ideas panel: Feedback, Change request or New idea, with the page filled in, an optional email and an optional screenshot.
   Opens from the side menu item (#sideFb), the tab on the right edge of every page, or #feedback in the address.
   Sends to the shop Worker's corrections log (POST /api/corrections), which lists it in the admin page under Feedback. */
(function(){
if(window.__fbReady)return;window.__fbReady=1;
const LIVE=/(^|\.)piperef\.(net|site)$/.test(location.hostname),API='https://shop.piperef.net';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES=[
 ['Feedback','Feedback','What works well, what is confusing, anything you noticed.','Your feedback'],
 ['Change request','Change request','A value, wording or layout on a page that should change.','What should change, and why? For a value, add the standard, table and size.'],
 ['New idea','New idea','A tool, page or feature that would save you time.','What would it do, and what would you type in?']];
const css=`.fb-tab{position:fixed;right:0;top:50%;z-index:55;transform:translateY(-50%);writing-mode:vertical-rl;rotate:180deg;background:var(--accent,#1849A9);color:#fff;border:0;border-radius:0 10px 10px 0;padding:14px 8px;font:600 13px/1 inherit;font-family:inherit;letter-spacing:.02em;cursor:pointer;box-shadow:0 6px 18px rgba(11,31,77,.25);display:flex;align-items:center;gap:8px}
.fb-tab:hover{padding-right:11px}.fb-tab svg{width:16px;height:16px;rotate:90deg;fill:none;stroke:currentColor;stroke-width:2}
html.ask-lock .fb-tab{display:none}@media print{.fb-tab{display:none}}
@media(max-width:600px){.fb-tab{padding:10px 6px;font-size:12px}}
.fb-dlg{border:0;padding:0;border-radius:18px;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:var(--sheet,#fff);color:var(--ink,#0F1B2D);box-shadow:0 30px 80px rgba(0,0,0,.35)}
.fb-dlg::backdrop{background:rgba(11,31,77,.35)}
.fb-dlg[open]{animation:fbIn .16s ease-out}@keyframes fbIn{from{opacity:0;transform:translateY(8px) scale(.98)}}
.fb-f{display:grid;gap:14px;padding:18px 20px 20px}
.fb-hd{display:flex;align-items:flex-start;gap:10px}.fb-hd h2{margin:0;font-size:20px;line-height:1.25}.fb-hd p{margin:4px 0 0;color:var(--muted,#5B6B80);font-size:13.5px}
.fb-x{margin-left:auto;flex:none;width:38px;height:38px;border:0;border-radius:10px;background:none;color:var(--muted,#5B6B80);font-size:22px;cursor:pointer}.fb-x:hover{background:var(--paper,#F5F7FA)}
.fb-ty{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.fb-ty label{position:relative;display:grid;gap:3px;padding:10px 11px;border:1.5px solid var(--rule,#E3E8EF);border-radius:12px;cursor:pointer;font-size:12.5px;color:var(--muted,#5B6B80);line-height:1.35}
.fb-ty label b{font-size:14px;color:var(--ink,#0F1B2D)}.fb-ty input{position:absolute;opacity:0;pointer-events:none}
.fb-ty label:has(input:checked){border-color:var(--accent,#1849A9);background:var(--accent-soft,#EAF0FB)}.fb-ty label:has(input:focus-visible){outline:3px solid var(--accent,#1849A9);outline-offset:2px}
.fb-lb{display:grid;gap:6px;font-size:13px;font-weight:600}.fb-lb small{font-weight:400;color:var(--muted,#5B6B80)}
.fb-f textarea,.fb-f input[type=email]{font:inherit;font-size:16px;border:1px solid var(--rule-strong,#C5CFDC);border-radius:10px;padding:10px 12px;background:var(--paper,#fff);color:inherit;width:100%;box-sizing:border-box}
.fb-f textarea{min-height:120px;resize:vertical}
.fb-pg{display:flex;align-items:center;gap:8px;font-size:13.5px;padding:9px 11px;border-radius:10px;background:var(--paper,#F5F7FA)}.fb-pg input{width:18px;height:18px}.fb-pg span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fb-shot{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.fb-shot img{max-height:70px;border-radius:8px;border:1px solid var(--rule,#E3E8EF)}
.fb-btn{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--rule-strong,#C5CFDC);background:var(--sheet,#fff);color:inherit;font:inherit;font-weight:600;font-size:14px;cursor:pointer}
.fb-btn.pri{background:var(--accent,#1849A9);border-color:var(--accent,#1849A9);color:#fff}.fb-btn[disabled]{opacity:.6;cursor:wait}
.fb-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.fb-msg{margin:0;font-size:13.5px}.fb-msg.err{color:var(--bad,#B42318)}
.fb-done{padding:28px 22px;text-align:center;display:grid;gap:10px;justify-items:center}.fb-done b{font-size:20px}.fb-done code{font-size:15px;padding:4px 10px;border-radius:8px;background:var(--paper,#F5F7FA)}
.fb-note{font-size:12px;color:var(--muted,#5B6B80);margin:0}
.fb-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
@media(max-width:520px){.fb-ty{grid-template-columns:1fr}.fb-ty label{grid-template-columns:auto minmax(0,1fr);column-gap:8px}.fb-ty label span{grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){.fb-dlg[open]{animation:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
/* edge tab */
const tab=document.createElement('button');tab.type='button';tab.className='fb-tab';tab.setAttribute('aria-label','Feedback and ideas');
tab.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Feedback';document.body.appendChild(tab);
/* dialog */
const dlg=document.createElement('dialog');dlg.className='fb-dlg';dlg.setAttribute('aria-labelledby','fbTitle');document.body.appendChild(dlg);
let shot='',busy=false;
const pageName=()=>{const h=document.querySelector('#main .panel:not([hidden]) h1, #main .panel:not([hidden]) h2');return (h&&h.textContent.trim())||document.title.split('|')[0].trim();};
function form(type){shot='';
 dlg.innerHTML=`<form class="fb-f" novalidate>
 <div class="fb-hd"><div><h2 id="fbTitle">Feedback &amp; ideas</h2><p>Tell us what to fix, change or build next. We read every message.</p></div><button type="button" class="fb-x" aria-label="Close">×</button></div>
 <div class="fb-ty" role="radiogroup" aria-label="Type">${TYPES.map(([v,l,d],i)=>`<label><input type="radio" name="type" value="${v}"${(type?type===v:i===0)?' checked':''}><b>${l}</b><span>${d}</span></label>`).join('')}</div>
 <label class="fb-lb"><span id="fbQ"></span><textarea name="message" maxlength="4000" required></textarea></label>
 <label class="fb-pg"><input type="checkbox" name="onpage" checked><span>About this page: <b>${esc(pageName())}</b></span></label>
 <label class="fb-lb">Email <small>optional, only if you want a reply</small><input type="email" name="email" autocomplete="email" maxlength="120" placeholder="you@example.com"></label>
 <div class="fb-lb">Screenshot <small>optional: PNG or JPG, shrunk before sending</small><div class="fb-shot"><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Screenshot"><span class="fb-sp"></span></div></div>
 <input class="fb-hp" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true">
 <p class="fb-note">Your message, its status and our reply are shown publicly on the Contact page. Your email and screenshot are never shown. Please don't include confidential company or client documents.</p>
 <p class="fb-msg" role="status"></p>
 <div class="fb-row"><button type="submit" class="fb-btn pri">Send</button><button type="button" class="fb-btn fb-cancel">Cancel</button></div></form>`;
 const f=dlg.querySelector('form'),q=dlg.querySelector('#fbQ'),msg=dlg.querySelector('.fb-msg');
 const setQ=()=>{const t=TYPES.find(x=>x[0]===f.type.value);q.textContent=t[3];};setQ();
 f.addEventListener('change',e=>{if(e.target.name==='type')setQ();});
 dlg.querySelector('.fb-x').onclick=dlg.querySelector('.fb-cancel').onclick=()=>dlg.close();
 const fi=dlg.querySelector('input[type=file]'),sp=dlg.querySelector('.fb-sp');
 fi.onchange=async()=>{const file=fi.files[0];shot='';sp.innerHTML='';if(!file)return;
  if(!/^image\//.test(file.type)){sp.textContent='Choose an image file.';fi.value='';return;}
  if(file.size>15*1048576){sp.textContent='That image is over 15 MB.';fi.value='';return;}
  sp.textContent='Preparing…';try{shot=await shrink(file);sp.innerHTML=`<img src="${shot}" alt="Screenshot preview"> <button type="button" class="fb-btn">Remove</button>`;sp.querySelector('button').onclick=()=>{shot='';fi.value='';sp.innerHTML='';};}catch(e){sp.textContent='Could not read that image.';fi.value='';}};
 f.onsubmit=async e=>{e.preventDefault();if(busy)return;msg.className='fb-msg';
  const m=f.message.value.trim(),em=f.email.value.trim();
  if(m.length<5){msg.textContent='Please write a few words.';msg.classList.add('err');f.message.focus();return;}
  if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){msg.textContent='Check the email address, or leave it empty.';msg.classList.add('err');f.email.focus();return;}
  const on=f.onpage.checked,body={type:f.type.value,message:m,email:em,page:on?(document.body.dataset.page||''):'',url:on?location.origin+location.pathname:'',shot,botcheck:f.botcheck.value};
  busy=true;const b=f.querySelector('.pri');b.disabled=true;b.textContent='Sending…';
  try{let ref;
   if(LIVE){const r=await fetch(API+'/api/corrections',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ref)throw new Error(j.error||'Could not send just now. Please try again.');ref=j.ref;}
   else{await new Promise(r=>setTimeout(r,600));ref='PR-'+({'Feedback':'F','Change request':'R','New idea':'I'})[body.type]+'-DEMO';}
   done(ref,body.type);
  }catch(err){msg.textContent=err.message||'Could not send. Check your connection and try again.';msg.classList.add('err');b.disabled=false;b.textContent='Send';}
  finally{busy=false;}};
}
function done(ref,type){dlg.innerHTML=`<div class="fb-done" role="status"><b>Thank you!</b><p>Your ${esc(type.toLowerCase())} has been sent.</p><p>Reference <code>${esc(ref)}</code></p><p class="fb-note">Keep the reference to check its status on the Contact page.</p><button type="button" class="fb-btn pri">Close</button></div>`;
 dlg.querySelector('button').onclick=()=>dlg.close();dlg.querySelector('button').focus();}
/* screenshots are shrunk to at most 1600 px and about 1 MB as JPEG */
function shrink(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{try{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);let q=.85,d=c.toDataURL('image/jpeg',q);while(d.length>1400000&&q>.4){q-=.15;d=c.toDataURL('image/jpeg',q);}URL.revokeObjectURL(u);d.length>1500000?rej(new Error('big')):res(d);}catch(e){rej(e);}};im.onerror=rej;im.src=u;});}
function open(type){form(type);try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}const t=dlg.querySelector('textarea');if(t)t.focus();}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
tab.addEventListener('click',()=>open());
document.addEventListener('click',e=>{const a=e.target.closest('#sideFb,a[data-fb]');if(!a)return;e.preventDefault();open(a.dataset.fb||undefined);},true);
window.openFeedback=open;
if(location.hash==='#feedback')open();
addEventListener('hashchange',()=>{if(location.hash==='#feedback')open();});
})();
