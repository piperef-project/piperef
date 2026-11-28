/* Elbow (bent) nozzle: flange, straight bend length, bend of radius R through angle θ, then nozzle length.
   Centreline geometry: tangent T = R·tan(θ/2), arc = R·θ, developed length, end offsets, extrados / intrados.
   Globals from app.js: PIPE, PIPEMAP (NPS → OD in inch). */
(function(){
const P=document.getElementById('p-enz');if(!P)return;
if(!document.getElementById('enz-css')){const st=document.createElement('style');st.id='enz-css';st.textContent=`
#p-enz .ez-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:start}
#p-enz .ez-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;min-width:0}
#p-enz .ez-card h2{font-size:17px;margin:0 0 4px}#p-enz .ez-card>p.sub{margin:0 0 12px;font-size:13px;color:var(--muted)}
#p-enz .ez-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}
#p-enz .ez-f label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--ink-2);min-width:0}
#p-enz .ez-f select,#p-enz .ez-f input{height:40px;border:1px solid var(--rule-strong);border-radius:8px;padding:0 10px;font:inherit;font-size:16px;background:var(--sheet);color:var(--ink);width:100%;box-sizing:border-box}
#p-enz .ez-f .w2{grid-column:1/-1}
#p-enz .ez-f small{font-weight:400;color:var(--muted);font-size:12px}
#p-enz .ez-seg{display:inline-flex;border:1px solid var(--rule-strong);border-radius:8px;overflow:hidden;flex-wrap:wrap}
#p-enz .ez-seg button{border:0;background:var(--sheet);color:var(--ink-2);font:inherit;font-size:13px;font-weight:600;padding:8px 12px;cursor:pointer;min-height:38px}
#p-enz .ez-seg button[aria-pressed=true]{background:var(--accent);color:#fff}
#p-enz .ez-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:12px 0 0;font-size:13px;color:var(--ink-2)}
#p-enz .ez-res{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding:14px 16px;border-radius:12px;background:rgba(24,73,169,.07);margin:0 0 12px}
#p-enz .ez-res span{font-size:13px;color:var(--muted);width:100%}
#p-enz .ez-res b{font-size:32px;color:var(--accent);font-variant-numeric:tabular-nums;line-height:1.1}
#p-enz .ez-res i{font-style:normal;font-size:14px;color:var(--ink-2)}
#p-enz .ez-res.bad{background:rgba(180,35,24,.08)}#p-enz .ez-res.bad b{color:#B42318;font-size:18px}
#p-enz .ez-t{width:100%;border-collapse:collapse;font-size:14px}
#p-enz .ez-t td{padding:7px 6px;border-bottom:1px solid var(--rule);text-align:left;white-space:normal}
#p-enz .ez-t td.n{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
#p-enz .ez-t td small{display:block;color:var(--muted);font-size:12px}
#p-enz .ez-fig{border:1px solid var(--rule);border-radius:12px;background:var(--paper);margin-bottom:12px;overflow:hidden}
#p-enz .ez-fig svg{display:block;width:100%;height:auto}
#p-enz .ez-copy{margin-top:10px;font:inherit;font-size:13px;font-weight:600;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);border-radius:8px;padding:8px 12px;cursor:pointer;min-height:38px}
@media(max-width:900px){#p-enz .ez-g{grid-template-columns:1fr}}
`;document.head.appendChild(st);}

const sizes=(typeof PIPE!=='undefined'?PIPE:[]).map(p=>p[0]).filter(s=>{const v=parseNps(s);return v>=0.5&&v<=48;});
function parseNps(s){s=String(s);let m=s.match(/^(\d+)-(\d+)\/(\d+)$/);if(m)return +m[1]+m[2]/m[3];m=s.match(/^(\d+)\/(\d+)$/);if(m)return m[1]/m[2];return parseFloat(s);}
function odMm(s){const p=typeof PIPEMAP!=='undefined'&&PIPEMAP[s];return p?p[1]*25.4:null;}
const st={nps:sizes.includes('6')?'6':(sizes[0]||'6'),rmode:'1.5',r:228.6,ang:45,lb:300,ln:400,ref:'tp',u:(typeof U!=='undefined'&&U==='in')?'in':'mm'};
const fmt=(v,d)=>st.u==='in'?(v/25.4).toFixed(d==null?2:d):Math.round(v).toLocaleString('en-IN');
const UN=()=>st.u==='in'?'in':'mm';

P.insertAdjacentHTML('beforeend',`
<div class="phead"><div><h1>Elbow nozzle: bend length, nozzle length, angle and radius</h1>
<p>Work out the geometry of a bent (elbow) nozzle: from the flange face along the bend length, round the bend, then along the nozzle length to the equipment. You get the tangent length, arc length, developed length and the end offsets, with a drawing to scale.</p></div></div>
<div class="ez-g">
 <div class="ez-card"><h2>Nozzle data</h2><p class="sub">Centreline dimensions. Lengths are straight parts, measured as set below.</p>
  <div class="ez-f">
   <label>Nozzle size (NPS)<select id="ezN">${sizes.map(s=>`<option${s===st.nps?' selected':''}>${s}</option>`).join('')}</select></label>
   <label>Bend angle (°)<input id="ezA" type="number" inputmode="decimal" min="1" max="180" step="any" value="${st.ang}"></label>
   <div class="w2" style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:600;color:var(--ink-2)">Bend radius
    <div class="ez-seg" role="group" aria-label="Bend radius">${[['1','1D (SR elbow)'],['1.5','1.5D (LR elbow)'],['3','3D'],['5','5D'],['c','Custom']].map(([k,l])=>`<button type="button" data-r="${k}" aria-pressed="${st.rmode===k}">${l}</button>`).join('')}</div></div>
   <label><span>Bend radius R (<span class="ezU">mm</span>)</span><input id="ezR" type="number" inputmode="decimal" min="0" step="any"><small id="ezRn"></small></label>
   <label><span>Bend length (<span class="ezU">mm</span>)</span><input id="ezLb" type="number" inputmode="decimal" min="0" step="any"><small>Flange face to the bend</small></label>
   <label><span>Nozzle length (<span class="ezU">mm</span>)</span><input id="ezLn" type="number" inputmode="decimal" min="0" step="any"><small>Bend to the nozzle end at the equipment</small></label>
   <label>Lengths measured to<select id="ezRef"><option value="tp">Tangent points (start and end of the bend)</option><option value="pi">Intersection point of the centrelines</option></select></label>
  </div>
 </div>
 <div class="ez-card"><h2>Result</h2><p class="sub">Drawing to scale, flange on the right.</p>
  <div class="ez-fig" id="ezFig"></div>
  <div id="ezOut"></div>
  <button type="button" class="ez-copy" id="ezCopy">Copy results</button>
 </div>
</div>
<p class="note">Centreline geometry only. A 1D or 1.5D bend is a butt-weld elbow to ASME B16.9 (welded to the straight lengths); 3D and 5D are usually pipe bends, which need straight tangents for the bending machine, so check minimum tangent lengths with the fabricator. The nozzle projection, orientation and loads come from the equipment drawing; confirm with the vessel or equipment engineer.</p>`);

const $$=s=>P.querySelector(s);
function syncR(){if(st.rmode!=='c'){const v=parseNps(st.nps);st.r=+st.rmode*v*25.4;}
  $$('#ezR').value=fmt(st.r,st.u==='in'?3:0).replace(/,/g,'');$$('#ezR').disabled=st.rmode!=='c';
  $$('#ezRn').textContent=st.rmode==='c'?'Enter the centreline radius':`${st.rmode}D = ${st.rmode} × NPS ${st.nps}`;}
function fill(){syncR();$$('#ezLb').value=st.u==='in'?(st.lb/25.4).toFixed(2):Math.round(st.lb);$$('#ezLn').value=st.u==='in'?(st.ln/25.4).toFixed(2):Math.round(st.ln);P.querySelectorAll('.ezU').forEach(e=>e.textContent=UN());}
const inp=id=>{const v=parseFloat($$(id).value);return isNaN(v)?NaN:(st.u==='in'?v*25.4:v);};

function calc(){
  const th=st.ang*Math.PI/180,R=st.r,T=R*Math.tan(th/2),arc=R*th,od=odMm(st.nps);
  let sb=st.lb,sn=st.ln;if(st.ref==='pi'){sb=st.lb-T;sn=st.ln-T;}
  const bad=!(st.ang>0&&st.ang<=180)?'Enter a bend angle between 1° and 180°.':!(R>0)?'Enter a bend radius.':st.ang>=180?'A 180° bend has no intersection point; use tangent points.':
    (sb<0||sn<0)?`With lengths to the intersection point, each length must be at least the tangent length T = ${fmt(T)} ${UN()}.`:'';
  const dev=sb+arc+sn;
  const X=sb+R*Math.sin(th)+sn*Math.cos(th),Y=R*(1-Math.cos(th))+sn*Math.sin(th);
  return{th,R,T,arc,od,sb,sn,dev,X,Y,bad,pi1:sb+T,pi2:sn+T,ext:od?(R+od/2)*th:null,intr:od?(R-od/2)*th:null};
}
const FS=()=>{const cw=(P.querySelector('#ezFig')||{}).clientWidth||640;return Math.min(26,Math.max(12.5,11.5*640/cw));};
function draw(c){
  const th=c.th,R=c.R,od=c.od||R*.4,h=od/2;
  // centreline points in mm, flange face at origin, straight leg to -x, bend turns up (+y)
  const pts=[];const fx=0,b0=-c.sb;
  pts.push([fx,0],[b0,0]);const cx=b0,cy=R;const n=Math.max(8,Math.ceil(st.ang/3));
  for(let i=1;i<=n;i++){const a=th*i/n;pts.push([cx-R*Math.sin(a),cy-R*Math.cos(a)]);}
  const ex=b0-R*Math.sin(th)-c.sn*Math.cos(th),ey=R*(1-Math.cos(th))+c.sn*Math.sin(th);pts.push([ex,ey]);
  const fl=Math.max(od*.25,25),fh=od*0.95+20;
  const xs=pts.map(p=>p[0]).concat([fl,ex-h,0]),ys=pts.map(p=>p[1]).concat([-fh,fh,ey+h]);
  const m=h+55,minx=Math.min(...xs)-m,maxx=Math.max(...xs)+10,miny=Math.min(...ys,-m-20),maxy=Math.max(...ys)+m;
  const W=640,pad=26,bw=maxx-minx,bh=maxy-miny;let sc=(W-2*pad)/bw;let H=bh*sc+2*pad;if(H>460){sc=(460-2*pad)/bh;H=460;}if(H<220)H=220;
  const ox=W/2-((minx+maxx)/2)*sc,oy=H/2+((miny+maxy)/2)*sc;const tx=x=>(ox+x*sc).toFixed(1),ty=y=>(oy-y*sc).toFixed(1);
  const path=pts.map((p,i)=>(i?'L':'M')+tx(p[0])+' '+ty(p[1])).join('');
  const off=(d)=>pts.map((p,i)=>{const q=pts[Math.min(i+1,pts.length-1)],r=pts[Math.max(i-1,0)];let dx=q[0]-r[0],dy=q[1]-r[1];const L=Math.hypot(dx,dy)||1;return[p[0]-dy/L*d,p[1]+dx/L*d];});
  const wall=d=>off(d).map((p,i)=>(i?'L':'M')+tx(p[0])+' '+ty(p[1])).join('');
  const dimc='stroke="currentColor" stroke-width="1.1" fill="none"',ar=(x,y,a)=>`<path d="M${x} ${y}l${(Math.cos(a+2.7)*8).toFixed(1)} ${(-Math.sin(a+2.7)*8).toFixed(1)}M${x} ${y}l${(Math.cos(a-2.7)*8).toFixed(1)} ${(-Math.sin(a-2.7)*8).toFixed(1)}" ${dimc}/>`;
  // bend length dimension below
  const dy1=-h-45;const bl=`<path d="M${tx(0)} ${ty(-h-8)}V${ty(dy1-6)}M${tx(b0)} ${ty(-h-8)}V${ty(dy1-6)}M${tx(b0)} ${ty(dy1)}H${tx(0)}" ${dimc}/>${ar(+tx(0),+ty(dy1),0)}${ar(+tx(b0),+ty(dy1),Math.PI)}<text x="${(+tx(b0)+ +tx(0))/2}" y="${+ty(dy1)+16}" text-anchor="middle">Bend length ${fmt(st.lb)}</text>`;
  // nozzle length dimension, offset outward (left/up side) of the angled leg
  const t2=[b0-R*Math.sin(th),R*(1-Math.cos(th))],e=[ex,ey],nx=-Math.sin(th),ny=-Math.cos(th),dd=(h+45);
  const a1=[t2[0]+nx*dd,t2[1]+ny*dd],a2=[e[0]+nx*dd,e[1]+ny*dd],ang=Math.atan2(a2[1]-a1[1],a2[0]-a1[0]);
  const nl=c.sn>1?`<path d="M${tx(t2[0]+nx*(h+8))} ${ty(t2[1]+ny*(h+8))}L${tx(a1[0]+nx*6)} ${ty(a1[1]+ny*6)}M${tx(e[0]+nx*(h+8))} ${ty(e[1]+ny*(h+8))}L${tx(a2[0]+nx*6)} ${ty(a2[1]+ny*6)}M${tx(a1[0])} ${ty(a1[1])}L${tx(a2[0])} ${ty(a2[1])}" ${dimc}/>${ar(+tx(a2[0]),+ty(a2[1]),ang)}${ar(+tx(a1[0]),+ty(a1[1]),ang+Math.PI)}`+
    (()=>{const mx=(+tx(a1[0])+ +tx(a2[0]))/2,my=(+ty(a1[1])+ +ty(a2[1]))/2;let deg=-ang*180/Math.PI;if(deg>90)deg-=180;if(deg<-90)deg+=180;return `<text transform="translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${deg.toFixed(1)})" y="-6" text-anchor="middle">Nozzle length ${fmt(st.ln)}</text>`;})():'';
  // radius line and angle arc
  const rl=`<path d="M${tx(cx)} ${ty(cy)}L${tx(b0)} ${ty(0)}M${tx(cx)} ${ty(cy)}L${tx(t2[0])} ${ty(t2[1])}" stroke="currentColor" stroke-width="1" stroke-dasharray="5 4" fill="none" opacity=".7"/><circle cx="${tx(cx)}" cy="${ty(cy)}" r="3" fill="currentColor"/><text x="${+tx(cx)+8}" y="${+ty(cy)-6}">R ${fmt(c.R)}</text>`;
  const ra=Math.min(R*.45,90),aa=`<path d="M${tx(cx)} ${ty(cy-ra)}A${(ra*sc).toFixed(1)} ${(ra*sc).toFixed(1)} 0 ${st.ang>180?1:0} 1 ${tx(cx-ra*Math.sin(th))} ${ty(cy-ra*Math.cos(th))}" ${dimc}/><text x="${tx(cx-ra*Math.sin(th/2)*1.25)}" y="${+ty(cy-ra*Math.cos(th/2)*1.25)+4}" text-anchor="middle">${+st.ang.toFixed(1)}°</text>`;
  // flange at origin
  const fln=`<path d="M${tx(0)} ${ty(-fh/2)}H${tx(fl)}V${ty(fh/2)}H${tx(0)}Z" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.8"/>`;
  return `<svg viewBox="0 0 ${W} ${H.toFixed(0)}" role="img" aria-label="Elbow nozzle drawing: bend length ${fmt(st.lb)} ${UN()}, bend angle ${st.ang} degrees, radius ${fmt(c.R)} ${UN()}, nozzle length ${fmt(st.ln)} ${UN()}">
  <g fill="none" stroke="#1D4ED8" stroke-width="2"><path d="${wall(h)}"/><path d="${wall(-h)}"/><path d="M${tx(ex+nx*h*-1)} ${ty(ey+ny*h*-1)}L${tx(ex-nx*h*-1)} ${ty(ey-ny*h*-1)}"/></g>
  <path d="${path}" stroke="currentColor" stroke-width="1" stroke-dasharray="10 4 2 4" fill="none" opacity=".55"/>
  ${fln}<g font-size="${FS().toFixed(1)}" fill="currentColor" font-family="inherit">${bl}${nl}${rl}${aa}</g></svg>`;
}
function render(){
  st.ang=parseFloat($$('#ezA').value);if(st.rmode==='c')st.r=inp('#ezR');st.lb=inp('#ezLb');st.ln=inp('#ezLn');st.ref=$$('#ezRef').value;
  const c=calc(),u=UN(),out=$$('#ezOut');
  if(c.bad||[st.lb,st.ln].some(isNaN)){out.innerHTML=`<div class="ez-res bad"><b>${c.bad||'Enter the bend length and nozzle length.'}</b></div>`;$$('#ezFig').innerHTML='';return;}
  $$('#ezFig').innerHTML=draw(c);
  const rows=[['Tangent length T','R × tan(θ/2)',c.T],['Arc length on centreline','R × θ (radians)',c.arc],
    ...(c.ext!=null?[['Arc length, extrados (outside)','(R + OD/2) × θ',c.ext],['Arc length, intrados (inside)','(R − OD/2) × θ',c.intr]]:[]),
    ['Straight bend length (to tangent point)','Flange face to start of bend',c.sb],['Straight nozzle length (to tangent point)','End of bend to nozzle end',c.sn],
    ['Flange face to intersection point','Bend length + T',c.pi1],['Intersection point to nozzle end','T + nozzle length',c.pi2],
    ['Nozzle end: distance along flange axis','From flange face',c.X],['Nozzle end: offset across flange axis','Rise from flange centreline',c.Y]];
  out.innerHTML=`<div class="ez-res"><span>Developed centreline length, flange face to nozzle end</span><b>${fmt(c.dev)}</b><i>${u}</i></div>
  <table class="ez-t"><tbody>${rows.map(([a,b,v])=>`<tr><td>${a}<small>${b}</small></td><td class="n">${fmt(v)} ${u}</td></tr>`).join('')}</tbody></table>`;
}
P.addEventListener('input',e=>{if(e.target.matches('input,select')){if(e.target.id==='ezN'){st.nps=e.target.value;syncR();}render();}});
P.addEventListener('change',e=>{if(e.target.id==='ezN'){st.nps=e.target.value;syncR();render();}});
P.addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(r){st.rmode=r.dataset.r;P.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',b===r));if(st.rmode!=='c')syncR();else{$$('#ezR').disabled=false;$$('#ezRn').textContent='Enter the centreline radius';$$('#ezR').focus();}render();return;}
  if(e.target.id==='ezCopy'){const c=calc(),u=UN();const t=[`Elbow nozzle NPS ${st.nps}, bend angle ${st.ang}°, R ${fmt(c.R)} ${u}, lengths to ${st.ref==='pi'?'intersection point':'tangent points'}`,
    `Bend length ${fmt(st.lb)} ${u}, nozzle length ${fmt(st.ln)} ${u}`,`Tangent T ${fmt(c.T)} ${u}, arc ${fmt(c.arc)} ${u}, developed length ${fmt(c.dev)} ${u}`,
    `Nozzle end: ${fmt(c.X)} ${u} along flange axis, ${fmt(c.Y)} ${u} across`].join('\n');
    navigator.clipboard?.writeText(t).then(()=>{e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy results',1500);}).catch(()=>{});}
});
fill();render();
let rw=innerWidth;addEventListener('resize',()=>{if(Math.abs(innerWidth-rw)>40){rw=innerWidth;render();}});
const seg=document.getElementById('unitSeg');
if(seg)seg.addEventListener('click',()=>setTimeout(()=>{const nu=(typeof U!=='undefined'&&U==='in')?'in':'mm';if(nu===st.u)return;st.lb=inp('#ezLb');st.ln=inp('#ezLn');if(st.rmode==='c')st.r=inp('#ezR');st.u=nu;fill();render();},0));
})();
