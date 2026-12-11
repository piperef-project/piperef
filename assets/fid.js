/* Flange identifier: from measurements of an existing flange (outside diameter, bolt circle, bolt count, bolt-hole size,
   thickness, facing) find the closest ASME B16.5 and B16.47 Series A / B flanges. Data: FL (B16.5, app.js) and window.B1647. */
(function(){
const P=document.getElementById('p-fid');if(!P)return;
const IN=25.4,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fr=s=>{let t=0;String(s).split('-').forEach(x=>{t+=x.includes('/')?(+x.split('/')[0])/(+x.split('/')[1]):+x;});return t;};
const KEY='piperef-fid';let S;try{S=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
S=Object.assign({u:'mm',od:'',bc:'',n:'8',hole:'',tf:'',face:'RF'},S||{});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
/* Pro site survey: a list of identified flanges, kept in this browser, exported to Excel */
const SK='piperef-fid-survey';let SV=[];try{SV=JSON.parse(localStorage.getItem(SK)||'[]')||[]}catch(e){}
const svSave=()=>{try{localStorage.setItem(SK,JSON.stringify(SV))}catch(e){}};
let PRO=null;const pro=()=>PRO?Promise.resolve(PRO):import('./procore.js?v=20261211a').then(m=>(PRO=m));
const isPro=()=>{try{const v=JSON.parse(localStorage.getItem('piperef-pro')||'null');return !!(v&&v.key&&v.exp>Date.now()&&!v.revoked)}catch(e){return false}};
let B47=window.B1647||null;
if(!B47){const s=document.createElement('script');s.src=new URL('./b1647.js?v=20261211a',import.meta.url).href;s.onload=()=>{B47=window.B1647;render();};document.head.appendChild(s);}
function table(){const out=[];
 Object.keys(FL).forEach(cls=>{const f=FL[cls];f.nps.forEach((n,i)=>{if(f.O[i]==null)return;out.push({std:'ASME B16.5',cls,nps:n,O:f.O[i],BC:f.BC[i],n:f.n[i],hole:fr(f.d[i])+0.125,tf:f.tf[i]});});});
 if(B47)['A','B'].forEach(ser=>{Object.keys(B47[ser]||{}).forEach(cls=>{B47[ser][cls].forEach(r=>{out.push({std:'ASME B16.47 Series '+ser,cls,nps:String(r[0]),O:r[1],BC:r[7],n:r[8],hole:r[9],tf:r[2]});});});});
 return out;}
const toIn=v=>{const x=parseFloat(v);return isFinite(x)&&x>0?(S.u==='mm'?x/IN:x):null;};
function match(){const od=toIn(S.od),bc=toIn(S.bc),hole=toIn(S.hole),tf=toIn(S.tf),n=+S.n;if(!od&&!bc)return null;
 const rows=table().map(r=>{let sc=0,w=0;
  if(od){sc+=Math.abs(r.O-od)/r.O*3;w+=3;} if(bc){sc+=Math.abs(r.BC-bc)/r.BC*5;w+=5;} if(hole){sc+=Math.abs(r.hole-hole)/r.hole*1.5;w+=1.5;}
  if(tf){sc+=Math.abs(r.tf-tf)/r.tf*0.8;w+=0.8;}
  sc=sc/w; if(n&&r.n!==n)sc+=0.25;
  return {...r,sc};}).sort((a,b)=>a.sc-b.sc);
 return rows.slice(0,6);}
const fmt=v=>S.u==='mm'?(v*IN).toFixed(v*IN>=100?0:1):v.toFixed(2);
const unit=()=>S.u==='mm'?'mm':'in';
const dev=(meas,std)=>{const m=toIn(meas);if(m==null)return '';const d=(m-std)*(S.u==='mm'?IN:1);const a=Math.abs(d);const tol=S.u==='mm'?2:0.08;
 return `<span class="${a<=tol?'fi-ok':a<=tol*3?'fi-mid':'fi-bad'}">${d>=0?'+':'−'}${(S.u==='mm'?a.toFixed(1):a.toFixed(2))}</span>`;};
const conf=r=>{const d=(v,std)=>{const m=toIn(v);return m==null?null:Math.abs(m-std)*IN;},o=d(S.od,r.O),c=d(S.bc,r.BC),nOk=!S.n||+S.n===r.n;
 const ok=x=>x==null||x<=3,ok2=x=>x==null||x<=8;
 if(nOk&&ok(o)&&(c==null||c<=2)&&(o!=null||c!=null))return ['Strong match','fi-ok',0];
 if(nOk&&ok2(o)&&(c==null||c<=5))return ['Likely match','fi-mid',1];return ['Weak match','fi-bad',2];};
const tagc=(x,y,t,c)=>`<g><circle cx="${x}" cy="${y}" r="15" fill="${c}"/><text x="${x}" y="${y+6}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">${t}</text></g>`;
const drawing=`<svg viewBox="0 0 560 330" role="img" aria-label="Flange front view marked A outside diameter, B bolt circle, C bolt hole; side view marked D thickness and E facing" style="width:100%;max-width:560px;display:block;font-family:inherit">
 <g fill="none" stroke="currentColor" stroke-width="2"><circle cx="170" cy="165" r="130"/><circle cx="170" cy="165" r="52"/>
 <circle cx="170" cy="165" r="95" stroke-dasharray="6 6" opacity=".6"/>
 ${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+Math.PI/8;return `<circle cx="${(170+95*Math.cos(a)).toFixed(1)}" cy="${(165+95*Math.sin(a)).toFixed(1)}" r="12"/>`;}).join('')}
 <path d="M420 35 v260 M462 35 v260 M420 35 h42 M420 295 h42 M462 95 h14 v140 h-14 M476 120 h70 M476 210 h70"/></g>
 <path d="M40 165 H300" stroke="#1849A9" stroke-width="2.5"/><path d="M170 165 L252 212" stroke="#B42318" stroke-width="2.5"/>
 <path d="M420 315 h42" stroke="currentColor" stroke-width="2.5"/>
 ${tagc(70,145,'A','#1849A9')}${tagc(232,226,'B','#B42318')}${tagc(271,85,'C','#147A4A')}${tagc(441,315,'D','#0A1B45')}${tagc(500,75,'E','#0A1B45')}</svg>`;
const CHECK=[['Line or equipment tag',''],['Pipe size on the line (if known)',''],['A  Outside diameter (measure across the centre, 3 places)',''],['B  Bolt circle: centre to centre of opposite holes (even count)',''],['   or adjacent hole spacing × count ÷ π',''],['Number of bolt holes',''],['C  Bolt-hole diameter (or stud diameter + 1/8 in)',''],['D  Flange thickness (without raised face)',''],['E  Facing: RF / FF / RTJ (ring number if RTJ)',''],['Raised face diameter and height',''],['Markings stamped on the rim (class, material, heat no.)',''],['Gasket type in use','']];
function printList(){const w=window.open('','_blank');if(!w)return;
 w.document.write(`<!doctype html><title>Flange measurement checklist | Pipe Ref</title><style>body{font:14px/1.5 Arial,sans-serif;margin:32px;color:#111}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#444}table{width:100%;border-collapse:collapse}td{border:1px solid #888;padding:10px 8px;vertical-align:top}td:first-child{width:58%}.f{margin-top:18px;font-size:12px;color:#555}</style>
 <h1>Flange measurement checklist</h1><p>Use with the Pipe Ref flange identifier: piperef.net/flange-identifier.html. Units: mm / in (circle one). Isolate, depressurise and make safe before measuring.</p>
 <table>${CHECK.map(r=>`<tr><td>${esc(r[0])}</td><td>&nbsp;</td></tr>`).join('')}</table>
 <p class="f">Measured by ____________________ Date ____________ · Enter the values at piperef.net to find the matching ASME B16.5 / B16.47 flange.</p>`);
 w.document.close();w.focus();setTimeout(()=>w.print(),300);}
function resHTML(R){return `<section class="fi-card fi-res" aria-live="polite"><h2>Closest matches</h2>${!R?'<p class="fi-empty">Enter at least the outside diameter or the bolt circle.</p>':`
  ${(()=>{const t=R[0],c=conf(t);return `<div class="fi-top"><span class="fi-tag ${c[1]}">${c[0]}</span><p>This looks like a <b>${esc(t.nps)}" Class ${esc(t.cls)}</b> flange to <b>${esc(t.std)}</b>.</p>${c[2]===2?'<p class="fi-warn">No close ASME match. It may be EN 1092-1 (PN), JIS B2220, AWWA or an old or special flange. Check the markings on the rim.</p>':c[2]===1?'<p class="fi-note">Close, but not exact. Re-measure, and check the rim markings: EN 1092-1 (PN) flanges can be within a few millimetres of ASME sizes.</p>':''}${S.face==='RTJ'?'<p class="fi-note">RTJ: check the ring number stamped on the rim (e.g. R45) against ASME B16.20.</p>':''}${S.face==='FF'&&+t.cls>150?'<p class="fi-note">Flat face above Class 150 is unusual: check whether the raised face was machined off.</p>':''}</div>`;})()}
  <div class="fi-tw"><table><thead><tr><th>Flange</th><th>OD</th><th>Bolt circle</th><th>Bolts</th><th>Hole</th><th>Thickness</th></tr></thead><tbody>
  ${R.map((r,i)=>`<tr${i===0?' class="fi-best"':''}><td><b>${esc(r.nps)}" Class ${esc(r.cls)}</b><br><small>${esc(r.std)}</small></td><td>${fmt(r.O)} ${dev(S.od,r.O)}</td><td>${fmt(r.BC)} ${dev(S.bc,r.BC)}</td><td>${r.n}${+S.n!==r.n?' <span class="fi-bad">≠</span>':''}</td><td>${fmt(r.hole)} ${dev(S.hole,r.hole)}</td><td>${fmt(r.tf)} ${dev(S.tf,r.tf)}</td></tr>`).join('')}
  </tbody></table></div><p class="fi-tip">Values in ${unit()}. Small numbers show your measurement minus the standard. B16.5 hole = bolt diameter + 1/8 in; thickness excludes the raised face.</p>`}</section>`;}
function render(){const R=match();
 const inp=(k,l,h)=>`<label class="fi-f"><span>${l} <small>(${unit()})</small></span><input type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${esc(S[k])}" placeholder="${h}"></label>`;
 P.innerHTML=`<div class="phead"><div><h1>Flange identifier</h1><p>Measure an existing flange and find which ASME B16.5 or B16.47 flange it is: size, class and series, with the closest matches.</p></div></div>
 <div class="fi-grid"><section class="fi-card"><h2>Your measurements</h2>
  <div class="fi-seg" role="group" aria-label="Units"><button type="button" data-u="mm" class="${S.u==='mm'?'on':''}">mm</button><button type="button" data-u="in" class="${S.u==='in'?'on':''}">inch</button></div>
  <div class="fi-in">${inp('od','A  Outside diameter',S.u==='mm'?'e.g. 318':'e.g. 12.5')}${inp('bc','B  Bolt circle',S.u==='mm'?'e.g. 270':'e.g. 10.62')}
  <label class="fi-f"><span>Number of bolt holes</span><select data-k="n">${[4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68].map(v=>`<option${+S.n===v?' selected':''}>${v}</option>`).join('')}</select></label>
  ${inp('hole','C  Bolt-hole diameter',S.u==='mm'?'e.g. 22':'e.g. 0.88')}${inp('tf','D  Thickness (optional)',S.u==='mm'?'e.g. 37':'e.g. 1.44')}
  <label class="fi-f"><span>E  Facing</span><select data-k="face">${[['RF','Raised face (RF)'],['FF','Flat face (FF)'],['RTJ','Ring type joint (RTJ)']].map(([v,l])=>`<option value="${v}"${S.face===v?' selected':''}>${l}</option>`).join('')}</select></label></div>
  <p class="fi-tip">Bolt circle: on an even bolt count, measure from the centre of one hole to the centre of the opposite hole. Odd count or hard to reach: measure the centre-to-centre spacing of two neighbouring holes, then bolt circle = spacing × count ÷ π.</p></section>
 ${resHTML(R)}</div>
 <section class="fi-card fi-sv"><div class="fi-svh"><h2>Site survey<span class="pro-tag">PRO</span></h2><p class="fi-tip" style="margin:0">Identifying many flanges? Add each one with its tag, then download the list as Excel for procurement. The list is saved in this browser.</p></div>
  <div class="fi-svbar"><label class="fi-f" style="flex:1 1 220px"><span>Tag or location</span><input type="text" data-k="tag" value="${esc(S.tag||'')}" placeholder="e.g. P-101A suction"></label>
  <button type="button" class="fi-print" id="fiAdd" ${R?'':'disabled'}>Add this flange to the survey</button></div>
  ${SV.length?`<div class="fi-tw"><table><thead><tr><th>#</th><th>Tag</th><th>Identified as</th><th>Match</th><th>OD</th><th>Bolt circle</th><th>Bolts</th><th>Hole</th><th>Facing</th><th></th></tr></thead><tbody>${SV.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.tag)}</td><td><b>${esc(r.nps)}" Class ${esc(r.cls)}</b><br><small>${esc(r.std)}</small></td><td>${esc(r.conf)}</td><td>${esc(r.od)}</td><td>${esc(r.bc)}</td><td>${esc(r.n)}</td><td>${esc(r.hole)}</td><td>${esc(r.face)}</td><td><button type="button" class="fi-x" data-del="${i}" aria-label="Remove ${esc(r.tag||'row '+(i+1))}">Remove</button></td></tr>`).join('')}</tbody></table></div>
  <div class="fi-svbar"><button type="button" class="fi-print" id="fiXlsx">Download survey (Excel)<span class="pro-tag">PRO</span></button><button type="button" class="fi-x" id="fiClr">Clear survey</button></div>`:''}</section>
 <section class="fi-card fi-guide"><h2>How to measure an existing flange</h2>
  <div class="fi-gg"><div style="color:var(--ink)">${drawing}<p class="fi-tip">A outside diameter · B bolt circle (hole centres) · C bolt hole · D thickness · E facing</p></div>
  <ol><li><b>Make it safe.</b> Isolate, depressurise, drain and cool the line. Clean paint and scale off the edges you measure.</li>
  <li><b>A · Outside diameter.</b> Measure across the centre at three angles and use the average. A tape around the rim ÷ π also works.</li>
  <li><b>B · Bolt circle.</b> Centre to centre of opposite holes (even count). Or neighbouring-hole spacing × bolt count ÷ π. This is the most telling dimension.</li>
  <li><b>Count the holes.</b> Always a multiple of 4 on ASME flanges.</li>
  <li><b>C · Hole diameter</b> with a vernier, or the stud diameter plus 1/8 in (3 mm).</li>
  <li><b>D · Thickness</b> at the outer edge, excluding the raised face; <b>E · Facing:</b> raised, flat or ring groove.</li>
  <li><b>Read the rim.</b> Class, size, material and standard are usually stamped there; they confirm the match.</li></ol></div>
  <button type="button" class="fi-print" id="fiPrint">Print the measurement checklist</button></section>`;
}
P.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S[k]=e.target.value;save();if(k==='tag')return;
 /* update only the results, so the field being typed in keeps its cursor */
 const R=match(),box=P.querySelector('.fi-res');if(box)box.outerHTML=resHTML(R);const add=P.querySelector('#fiAdd');if(add)add.disabled=!R;});
P.addEventListener('change',e=>{const k=e.target.dataset.k;if(k&&e.target.tagName==='SELECT'){S[k]=e.target.value;save();render();}});
P.addEventListener('click',e=>{const u=e.target.closest('[data-u]');if(u&&u.dataset.u!==S.u){['od','bc','hole','tf'].forEach(k=>{const x=parseFloat(S[k]);if(isFinite(x))S[k]=String(u.dataset.u==='mm'?+(x*IN).toFixed(1):+(x/IN).toFixed(3));});S.u=u.dataset.u;save();render();}
 if(e.target.closest('#fiPrint'))printList();
 if(e.target.closest('#fiAdd')){if(!isPro()){pro().then(m=>m.gate('The flange site survey'));return;}const R=match();if(!R)return;const t=R[0];
  SV.push({tag:(S.tag||'').trim()||('Flange '+(SV.length+1)),std:t.std,cls:t.cls,nps:t.nps,conf:conf(t)[0],u:S.u,od:S.od,bc:S.bc,n:S.n,hole:S.hole,tf:S.tf,face:S.face,at:new Date().toISOString().slice(0,10)});
  S.tag='';save();svSave();render();}
 const d=e.target.closest('[data-del]');if(d){SV.splice(+d.dataset.del,1);svSave();render();}
 if(e.target.closest('#fiClr')&&confirm('Clear all flanges from the survey?')){SV=[];svSave();render();}
 if(e.target.closest('#fiXlsx'))pro().then(m=>{if(!m.gate('The flange survey Excel download'))return;import('./xlsxw.js?v=20261211a').then(X=>{
  X.save(X.xlsx([{name:'Flange survey',title:'Flange site survey (identified to ASME B16.5 / B16.47)',rows:[['#','Tag','NPS','Class','Standard','Match','Units','Outside diameter','Bolt circle','Bolts','Hole','Thickness','Facing','Date'],...SV.map((r,i)=>[i+1,r.tag,r.nps,r.cls,r.std,r.conf,r.u,+r.od||r.od,+r.bc||r.bc,+r.n,+r.hole||r.hole,+r.tf||r.tf||'',r.face,r.at])]},
   {name:'Notes',head:0,rows:[['Made with the Pipe Ref flange identifier (piperef.net).'],['Matches are to ASME B16.5 and B16.47 Series A and B. Confirm against the rim markings before ordering.'],['Strong = OD within 3 mm and bolt circle within 2 mm with the same bolt count; Likely = within 8 mm / 5 mm.']]}],{title:'Flange survey'}),'flange-survey.xlsx');});});});
if(!document.getElementById('fi-css')){const st=document.createElement('style');st.id='fi-css';st.textContent=`
#p-fid .fi-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:16px;margin-top:8px}
@media(max-width:900px){#p-fid .fi-grid{grid-template-columns:minmax(0,1fr)}}
#p-fid .fi-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:18px 20px}
#p-fid .fi-card h2{margin:0 0 12px;font-size:17px}
#p-fid .fi-in{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
#p-fid .fi-f{display:grid;gap:5px;align-content:end;font-size:13.5px;font-weight:600}#p-fid .fi-f small{font-weight:400;color:var(--muted)}
#p-fid .fi-f{min-width:0}#p-fid .fi-f input,#p-fid .fi-f select{width:100%;min-width:0;box-sizing:border-box;height:42px;border:1px solid var(--rule-strong);border-radius:9px;padding:0 10px;font:inherit;font-size:15px;background:var(--sheet);color:var(--ink)}
#p-fid .fi-seg{display:inline-flex;border:1px solid var(--rule-strong);border-radius:9px;overflow:hidden;margin-bottom:12px}
#p-fid .fi-seg button{border:0;background:none;padding:8px 16px;font:inherit;font-weight:600;color:var(--ink);cursor:pointer}#p-fid .fi-seg .on{background:var(--accent);color:#fff}
#p-fid .fi-tip{font-size:13px;color:var(--muted);line-height:1.5;margin:12px 0 0}
#p-fid .fi-top p{margin:8px 0 0;font-size:17px}#p-fid .fi-tag{display:inline-block;font-size:12px;font-weight:800;padding:3px 9px;border-radius:6px}
#p-fid .fi-tag.fi-ok{background:#D1FADF;color:#05603A}#p-fid .fi-tag.fi-mid{background:#FEF0C7;color:#93370D}#p-fid .fi-tag.fi-bad{background:#FEE4E2;color:#912018}
#p-fid .fi-warn{color:#B42318!important;font-size:14px!important}#p-fid .fi-note{font-size:14px!important;color:var(--ink-2)}
#p-fid .fi-tw{overflow-x:auto;margin-top:14px}#p-fid table{width:100%;border-collapse:collapse;font-size:13.5px}
#p-fid th,#p-fid td{padding:8px 10px;border-top:1px solid var(--rule);text-align:left;white-space:nowrap;vertical-align:top}#p-fid th{font-size:12.5px;color:var(--muted)}
#p-fid tr.fi-best td{background:rgba(24,73,169,.07)}#p-fid td small{color:var(--muted)}
#p-fid span.fi-ok{color:#147A4A;font-size:12px}#p-fid span.fi-mid{color:#B54708;font-size:12px}#p-fid span.fi-bad{color:#B42318;font-size:12px}
#p-fid .fi-empty{color:var(--muted)}#p-fid .fi-sv{margin-top:16px}#p-fid .fi-svh h2{display:flex;align-items:center;gap:4px}
#p-fid .fi-svbar{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-top:12px}#p-fid .fi-svbar .fi-print{margin-top:0;height:42px}
#p-fid .fi-print:disabled{opacity:.5;cursor:not-allowed}#p-fid .fi-x{height:34px;padding:0 12px;border:1px solid var(--rule-strong);border-radius:8px;background:var(--sheet);color:var(--ink);font:inherit;font-size:13px;cursor:pointer}#p-fid .fi-guide{margin-top:16px}
#p-fid .fi-gg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:20px;align-items:start}@media(max-width:900px){#p-fid .fi-gg{grid-template-columns:minmax(0,1fr)}}
#p-fid .fi-guide ol{margin:0;padding-left:20px;line-height:1.6;font-size:14.5px;display:grid;gap:6px}
#p-fid .fi-print{margin-top:14px;height:40px;padding:0 16px;border-radius:9px;border:1px solid var(--accent);background:var(--accent);color:#fff;font:inherit;font-weight:700;cursor:pointer}
#p-fid button:focus-visible,#p-fid input:focus-visible,#p-fid select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`;document.head.appendChild(st);}
render();
})();
