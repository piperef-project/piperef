/* Engineering calculators: liquid line sizing and pressure drop, NPSH available, flange bolt torque,
   insulation heat loss, surface temperature and weight.
   Globals from app.js: PIPE, PIPEMAP (NPS → [nps, OD inch, {schedule: wall inch}]), FL (B16.5 flanges), TAB. */
(function(){
if(window.renderENG)return;
if(!document.getElementById('eg-css')){const st=document.createElement('style');st.id='eg-css';st.textContent=`
.eg-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:18px;align-items:start}
.eg-card{border:1px solid var(--rule);border-radius:14px;background:var(--sheet);padding:14px 16px;min-width:0}
.eg-card h2{font-size:17px;margin:0 0 4px}.eg-card>p.sub{margin:0 0 12px;font-size:13px;color:var(--muted)}
.eg-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px}
.eg-f label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--ink-2);min-width:0}
.eg-f select,.eg-f input{height:40px;border:1px solid var(--rule-strong);border-radius:8px;padding:0 10px;font:inherit;font-size:16px;background:var(--sheet);color:var(--ink);width:100%;box-sizing:border-box;min-width:0}
.eg-f input:focus-visible,.eg-f select:focus-visible,.eg-btn:focus-visible{outline:3px solid var(--accent);outline-offset:1px}
.eg-f [hidden]{display:none!important}.eg-f .w2{grid-column:1/-1}.eg-f small{font-weight:400;color:var(--muted);font-size:12px}
.eg-f .eg-h{grid-column:1/-1;font-size:12px;font-weight:700;color:var(--muted);margin:6px 0 -2px;border-top:1px solid var(--rule);padding-top:10px}
.eg-res{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding:14px 16px;border-radius:12px;background:rgba(24,73,169,.07);margin:0 0 12px}
.eg-res span{font-size:13px;color:var(--muted);width:100%}
.eg-res b{font-size:32px;color:var(--accent);font-variant-numeric:tabular-nums;line-height:1.1}
.eg-res i{font-style:normal;font-size:14px;color:var(--ink-2)}
.eg-res.ok{background:rgba(20,122,74,.08)}.eg-res.ok b{color:#147A4A}
.eg-res.bad{background:rgba(180,35,24,.08)}.eg-res.bad b{color:#B42318}
.eg-t{width:100%;border-collapse:collapse;font-size:14px}
.eg-t th{font-size:12px;color:var(--muted);text-align:left;font-weight:600;padding:6px;border-bottom:1px solid var(--rule)}
.eg-t td{padding:7px 6px;border-bottom:1px solid var(--rule);text-align:left}
.eg-t td.n,.eg-t th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.eg-t td.n{font-weight:600}
.eg-t td small{display:block;color:var(--muted);font-size:12px}
.eg-t tr.pick td{background:rgba(20,122,74,.08)}.eg-t tr.no td{color:var(--muted)}
.eg-msg{margin:12px 0 0;padding:10px 14px;border-radius:10px;font-size:13.5px;line-height:1.5}
.eg-msg.warn{background:#FFFAEB;border:1px solid #FEDF89;color:#7A4D05}.eg-msg.bad{background:#FEF3F2;border:1px solid #FDA29B;color:#7A271A}.eg-msg.info{background:#EFF4FF;border:1px solid #B2CCFF;color:#1D3A8A}
[data-theme=dark] .eg-msg.warn{background:#2A2108;color:#FEDF89}[data-theme=dark] .eg-msg.bad{background:#2B1210;color:#FDA29B}[data-theme=dark] .eg-msg.info{background:#101C38;color:#B2CCFF}
.eg-how{margin-top:18px}.eg-how h3{font-size:16px;margin:0 0 8px}.eg-how p,.eg-how li{font-size:13.5px;line-height:1.6;color:var(--ink-2)}.eg-how ul{padding-left:18px;margin:6px 0}
.eg-how code{font-size:13px;background:var(--paper-2);padding:1px 5px;border-radius:5px}
.eg-btn{margin-top:10px;font:inherit;font-size:13px;font-weight:600;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);border-radius:8px;padding:8px 12px;cursor:pointer;min-height:38px}
.eg-seg{display:inline-flex;border:1px solid var(--rule-strong);border-radius:8px;overflow:hidden;flex-wrap:wrap}
.eg-seg button{border:0;background:var(--sheet);color:var(--ink-2);font:inherit;font-size:13px;font-weight:600;padding:8px 12px;cursor:pointer;min-height:38px}
.eg-seg button[aria-pressed=true]{background:var(--accent);color:#fff}
@media(max-width:900px){.eg-g{grid-template-columns:1fr}}
@media(max-width:600px){.eg-t td.n{white-space:normal;overflow-wrap:anywhere}.eg-card{padding:12px}.eg-f{grid-template-columns:1fr}}
`;document.head.appendChild(st);}

/* ---------- shared helpers ---------- */
const G=9.80665;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const num=v=>{const x=parseFloat(String(v).replace(',', '.'));return isFinite(x)?x:null;};
const f=(x,d=2)=>x==null||!isFinite(x)?'–':(+x).toLocaleString('en',{minimumFractionDigits:d,maximumFractionDigits:d});
const ld=(k,d)=>{try{const v=localStorage.getItem('piperef_eg_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem('piperef_eg_'+k,JSON.stringify(v))}catch(e){}};
const PIPES=(typeof PIPE!=='undefined'?PIPE:[]);
const npsVal=s=>{s=String(s);let m=s.match(/^(\d+)-(\d+)\/(\d+)$/);if(m)return +m[1]+m[2]/m[3];m=s.match(/^(\d+)\/(\d+)$/);if(m)return m[1]/m[2];return parseFloat(s);};
const SIZES=PIPES.map(p=>p[0]).filter(s=>npsVal(s)>=0.5);
const odMm=n=>PIPEMAP[n]?PIPEMAP[n][1]*25.4:null;
const schs=n=>PIPEMAP[n]?Object.entries(PIPEMAP[n][2]).map(([s,t])=>[s,t*25.4]).sort((a,b)=>a[1]-b[1]):[];
const defSch=n=>{const o=PIPEMAP[n]?PIPEMAP[n][2]:{};return '40' in o?'40':'STD' in o?'STD':Object.keys(o)[0];};
const optSizes=sel=>SIZES.map(s=>`<option${s===sel?' selected':''}>${s}</option>`).join('');
const optSch=(n,sel)=>schs(n).map(([s,t])=>`<option value="${s}"${s===sel?' selected':''}>Sch ${s} (${f(t,2)} mm)</option>`).join('');
const head=(h,p)=>`<div class="phead"><div><h1>${h}</h1><p>${p}</p></div></div>`;
const copyBtn='<button type="button" class="eg-btn" data-copy>Copy results</button>';
function doCopy(btn,text){navigator.clipboard?.writeText(text).then(()=>{btn.textContent='Copied';setTimeout(()=>btn.textContent='Copy results',1500);}).catch(()=>{});}
// Generic binder: inputs with data-k write into state S, then render().
function bind(P,S,key,render,onChange){
 P.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;sv(key,S);if(onChange&&onChange(k))return;render();});
 P.addEventListener('change',e=>{const k=e.target.dataset.k;if(!k||e.target.tagName!=='SELECT')return;S[k]=e.target.value;sv(key,S);if(onChange&&onChange(k))return;render();});
}

/* ---------- 1. Line sizing and pressure drop (liquids) ---------- */
function lsz(P){
 const S=Object.assign({q:'50',rho:'1000',mu:'1',nps:'4',sch:'40',L:'100',Le:'0',dz:'0',eps:'0.045'},ld('lsz',{}));
 if(!SIZES.includes(S.nps))S.nps='4';if(!PIPEMAP[S.nps][2][S.sch])S.sch=defSch(S.nps);
 const R=[['0.045','Carbon steel, new (0.045 mm)'],['0.15','Carbon steel, used (0.15 mm)'],['0.015','Stainless steel (0.015 mm)'],['0.0015','Plastic or lined (0.0015 mm)'],['c','Other']];
 const known=R.some(r=>r[0]===S.eps);
 P.insertAdjacentHTML('beforeend',head('Line sizing and pressure drop calculator (liquids)','Velocity, Reynolds number and friction pressure drop for a liquid line, using Darcy–Weisbach with the Swamee–Jain friction factor, plus a side-by-side check of the neighbouring pipe sizes.')+`
<div class="eg-g"><div class="eg-card"><h2>Line data</h2><p class="sub">Single-phase liquid, steady flow.</p><div class="eg-f">
 <label>Flow rate (m³/h)<input data-k="q" type="number" inputmode="decimal" step="any" value="${esc(S.q)}"></label>
 <label>Density (kg/m³) <small>water ≈ 1000</small><input data-k="rho" type="number" inputmode="decimal" step="any" value="${esc(S.rho)}"></label>
 <label>Viscosity (cP) <small>water at 20 °C ≈ 1.0</small><input data-k="mu" type="number" inputmode="decimal" step="any" value="${esc(S.mu)}"></label>
 <label>Pipe size (NPS)<select data-k="nps">${optSizes(S.nps)}</select></label>
 <label class="w2">Schedule<select data-k="sch" id="egSch">${optSch(S.nps,S.sch)}</select></label>
 <label>Pipe length (m)<input data-k="L" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.L)}"></label>
 <label>Fittings, equivalent length (m)<input data-k="Le" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.Le)}"></label>
 <label>Rise in elevation (m) <small>negative if it falls</small><input data-k="dz" type="number" inputmode="decimal" step="any" value="${esc(S.dz)}"></label>
 <label>Pipe roughness<select data-k="epsSel">${R.map(([v,l])=>`<option value="${v}"${(known?S.eps===v:v==='c')?' selected':''}>${l}</option>`).join('')}</select></label>
 <label id="egEps"${known?' hidden':''}>Roughness (mm)<input data-k="eps" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.eps)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<ul><li>Velocity <code>v = Q / A</code> using the inside diameter of the chosen schedule.</li>
<li>Reynolds number <code>Re = ρ·v·d / μ</code>. Below 2,000 the flow is laminar and <code>f = 64/Re</code>; between 2,000 and 4,000 it is transitional and the result is uncertain.</li>
<li>Turbulent friction factor, Swamee–Jain: <code>f = 0.25 / [log₁₀(ε/3.7d + 5.74/Re<sup>0.9</sup>)]²</code>.</li>
<li>Friction loss, Darcy–Weisbach: <code>ΔP = f·(L/d)·ρv²/2</code>. Static head <code>ρ·g·Δz</code> is added for a rise.</li></ul>
<p>Typical liquid velocities are about 0.6–1.5 m/s for pump suction, 1.5–3 m/s for pump discharge and 1–3 m/s for general process lines. Your project's line sizing criteria take priority. For gas or two-phase lines use a compressible-flow method.</p></div>`);
 const out=P.querySelector('#egOut');
 function hyd(nps,sch){
  const D=odMm(nps),wt=PIPEMAP[nps]&&PIPEMAP[nps][2][sch];if(!D||wt==null)return null;
  const d=(D-2*wt*25.4)/1000,Q=(num(S.q)??0)/3600,rho=num(S.rho)??1000,mu=(num(S.mu)??1)/1000,eps=(num(S.eps)??0.045)/1000;
  const A=Math.PI*d*d/4,v=Q/A,Re=rho*v*d/mu;
  let fr=0;if(Re>0){fr=Re<2000?64/Re:0.25/Math.pow(Math.log10(eps/(3.7*d)+5.74/Math.pow(Re,0.9)),2);}
  const dp100=fr*(100/d)*rho*v*v/2/1e5;
  return {d,v,Re,fr,dp100,rho};
 }
 function calc(){const h=hyd(S.nps,S.sch);if(!h||!(num(S.q)>0))return null;const Lt=(num(S.L)??0)+(num(S.Le)??0);
  const dpf=h.dp100*Lt/100,dps=h.rho*G*(num(S.dz)??0)/1e5;return {...h,Lt,dpf,dps,tot:dpf+dps};}
 function render(){
  P.querySelector('#egEps').hidden=R.some(r=>r[0]===S.epsSel)&&S.epsSel!=='c';
  const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Enter a flow rate above zero.</p>';return;}
  const reg=r.Re<2000?'laminar':r.Re<4000?'transitional':'turbulent';
  const i=SIZES.indexOf(S.nps),near=SIZES.slice(Math.max(0,i-1),i+3);
  out.innerHTML=`<h2>Result</h2>
  <div class="eg-res"><span>Velocity in NPS ${esc(S.nps)} Sch ${esc(S.sch)} (ID ${f(r.d*1000,1)} mm)</span><b>${f(r.v)} m/s</b><i>${f(r.dp100,3)} bar per 100 m</i></div>
  <table class="eg-t"><tbody>
  <tr><td>Reynolds number<small>${reg} flow</small></td><td class="n">${Math.round(r.Re).toLocaleString('en')}</td></tr>
  <tr><td>Darcy friction factor f</td><td class="n">${f(r.fr,4)}</td></tr>
  <tr><td>Friction loss<small>over ${f(r.Lt,1)} m including fittings</small></td><td class="n">${f(r.dpf,3)} bar</td></tr>
  <tr><td>Static head<small>for ${esc(S.dz||0)} m rise</small></td><td class="n">${f(r.dps,3)} bar</td></tr>
  <tr><td><b>Total pressure drop</b></td><td class="n">${f(r.tot,3)} bar</td></tr>
  <tr><td>Friction loss as head</td><td class="n">${f(r.dpf*1e5/(r.rho*G),2)} m</td></tr></tbody></table>
  ${reg==='transitional'?'<p class="eg-msg warn">Transitional flow (Re 2,000–4,000): the friction factor is uncertain here. Treat the pressure drop as approximate.</p>':''}
  <h3 style="font-size:15px;margin:16px 0 6px">Neighbouring sizes, same flow</h3>
  <table class="eg-t"><thead><tr><th>Size</th><th class="n">Velocity</th><th class="n">ΔP per 100 m</th></tr></thead><tbody>
  ${near.map(n=>{const s=PIPEMAP[n][2][S.sch]!=null?S.sch:defSch(n),h=hyd(n,s);return h?`<tr class="${n===S.nps?'pick':''}"><td>NPS ${esc(n)} <small>Sch ${esc(s)}</small></td><td class="n">${f(h.v)} m/s</td><td class="n">${f(h.dp100,3)} bar</td></tr>`:'';}).join('')}</tbody></table>${copyBtn}`;
 }
 if(!known)S.epsSel='c';else S.epsSel=S.eps;
 bind(P,S,'lsz',render,k=>{
  if(k==='nps'){if(PIPEMAP[S.nps][2][S.sch]==null)S.sch=defSch(S.nps);P.querySelector('#egSch').innerHTML=optSch(S.nps,S.sch);}
  if(k==='epsSel'&&S.epsSel!=='c'){S.eps=S.epsSel;P.querySelector('#egEps input').value=S.eps;}
  sv('lsz',S);return false;});
 P.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`Liquid line NPS ${S.nps} Sch ${S.sch} (ID ${f(r.d*1000,1)} mm), ${S.q} m³/h, ρ ${S.rho} kg/m³, μ ${S.mu} cP`,`Velocity ${f(r.v)} m/s, Re ${Math.round(r.Re)}, f ${f(r.fr,4)}`,`ΔP ${f(r.dp100,3)} bar/100 m; friction ${f(r.dpf,3)} bar over ${f(r.Lt,1)} m; static ${f(r.dps,3)} bar; total ${f(r.tot,3)} bar`].join('\n'));});
 render();
}

/* ---------- 2. NPSH available ---------- */
function npsh(P){
 const S=Object.assign({ps:'1.013',pv:'0.032',rho:'998',z:'3',hf:'0.5',nr:'',mg:'1'},ld('npsh',{}));
 P.insertAdjacentHTML('beforeend',head('NPSH available calculator','Net positive suction head available at a pump suction from the pressure on the liquid surface, vapour pressure, static height and suction line losses, with the margin against the pump\'s NPSH required.')+`
<div class="eg-g"><div class="eg-card"><h2>Suction data</h2><p class="sub">Use absolute pressures. Take the lowest liquid level and the highest pumping temperature.</p><div class="eg-f">
 <label>Pressure on liquid surface (bara) <small>open tank at sea level ≈ 1.013</small><input data-k="ps" type="number" inputmode="decimal" step="any" value="${esc(S.ps)}"></label>
 <label>Vapour pressure at pumping temperature (bara) <small>water at 25 °C ≈ 0.032</small><input data-k="pv" type="number" inputmode="decimal" step="any" value="${esc(S.pv)}"></label>
 <label>Liquid density (kg/m³)<input data-k="rho" type="number" inputmode="decimal" step="any" value="${esc(S.rho)}"></label>
 <label>Liquid level above pump centreline (m) <small>negative for suction lift</small><input data-k="z" type="number" inputmode="decimal" step="any" value="${esc(S.z)}"></label>
 <label>Suction line losses (m of liquid) <small>pipe, fittings, strainer</small><input data-k="hf" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.hf)}"></label>
 <label>NPSH required by the pump (m) <small>optional, from the pump curve</small><input data-k="nr" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.nr)}"></label>
 <label class="w2">Required margin (m) <small>set by your project or pump specification</small><input data-k="mg" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.mg)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<p><code>NPSHa = (P<sub>s</sub> − P<sub>v</sub>) / (ρ·g) + z − h<sub>f</sub></code>, with pressures in Pa, giving metres of the pumped liquid.</p>
<ul><li>P<sub>s</sub> is the absolute pressure on the liquid surface and P<sub>v</sub> the vapour pressure at the pumping temperature. For a liquid at its boiling point (a vessel at equilibrium) the two cancel.</li>
<li>z is measured from the minimum liquid level to the pump centreline (impeller eye for vertical pumps).</li>
<li>h<sub>f</sub> is the friction loss in the suction line. The line sizing calculator gives it as head.</li></ul>
<p>The pump needs NPSHa above NPSHr with a margin. Many specifications ask for at least 1 m or a ratio above 1.1–1.3, depending on the service and pump type.</p></div>`);
 const out=P.querySelector('#egOut');
 function calc(){const ps=num(S.ps),pv=num(S.pv),rho=num(S.rho);if(ps==null||pv==null||!rho)return null;
  const hp=(ps-pv)*1e5/(rho*G),a=hp+(num(S.z)??0)-(num(S.hf)??0),nr=num(S.nr),mg=num(S.mg)??0;
  return {hp,a,nr,mg,margin:nr!=null?a-nr:null,ratio:nr?a/nr:null};}
 function render(){const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Enter the surface pressure, vapour pressure and density.</p>';return;}
  const ok=r.nr==null?null:r.margin>=r.mg;
  out.innerHTML=`<h2>Result</h2>
  <div class="eg-res${ok===true?' ok':ok===false?' bad':''}"><span>NPSH available</span><b>${f(r.a,2)} m</b><i>${r.nr==null?'enter NPSHr to check the margin':ok?'meets the required margin':'below the required margin'}</i></div>
  <table class="eg-t"><tbody>
  <tr><td>Pressure head (P<sub>s</sub> − P<sub>v</sub>)/ρg</td><td class="n">${f(r.hp,2)} m</td></tr>
  <tr><td>Static height z</td><td class="n">${f(num(S.z)??0,2)} m</td></tr>
  <tr><td>Suction losses h<sub>f</sub></td><td class="n">−${f(num(S.hf)??0,2)} m</td></tr>
  ${r.nr!=null?`<tr><td>NPSH required</td><td class="n">${f(r.nr,2)} m</td></tr><tr><td>Margin NPSHa − NPSHr<small>required ${f(r.mg,2)} m</small></td><td class="n">${f(r.margin,2)} m</td></tr><tr><td>Ratio NPSHa / NPSHr</td><td class="n">${f(r.ratio,2)}</td></tr>`:''}</tbody></table>
  ${r.a<=0?'<p class="eg-msg bad">NPSH available is zero or negative: the liquid will flash at the pump suction. Raise the liquid level, lower the pump, cool the liquid or reduce suction losses.</p>':''}
  ${ok===false?'<p class="eg-msg warn">Ways to gain NPSHa: raise the minimum liquid level or vessel elevation, lower the pump, use a larger or shorter suction line with fewer fittings, or choose a pump with lower NPSHr.</p>':''}${copyBtn}`;}
 bind(P,S,'npsh',render);
 P.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`NPSHa: Ps ${S.ps} bara, Pv ${S.pv} bara, ρ ${S.rho} kg/m³, z ${S.z} m, hf ${S.hf} m`,`NPSH available ${f(r.a,2)} m`+(r.nr!=null?`; NPSHr ${f(r.nr,2)} m; margin ${f(r.margin,2)} m (required ${f(r.mg,2)} m)`:'')].join('\n'));});
 render();
}

/* ---------- 3. Flange bolt torque ---------- */
function bt(P){
 const S=Object.assign({cls:'300',nps:'6',mode:'flange',bd:'3/4',y:'725',pct:'50',k:'0.16',kc:''},ld('bt',{}));
 const FLX=(typeof FL!=='undefined')?FL:{};const CLS=Object.keys(FLX);if(!CLS.includes(S.cls))S.cls=CLS.includes('300')?'300':CLS[0];
 const BD=['1/2','5/8','3/4','7/8','1','1-1/8','1-1/4','1-3/8','1-1/2','1-5/8','1-3/4','1-7/8','2','2-1/4','2-1/2','2-3/4','3'];
 const tpi=d=>({'1/2':13,'5/8':11,'3/4':10,'7/8':9}[d]||8);
 const As=d=>{const D=npsVal(d);return 0.7854*Math.pow(D-0.9743/tpi(d),2)*645.16;};   // tensile stress area, mm²
 const K=[['0.12','Molybdenum disulphide paste (K ≈ 0.12)'],['0.16','Nickel or copper anti-seize (K ≈ 0.16)'],['0.18','Light machine oil (K ≈ 0.18)'],['0.20','Dry, as received (K ≈ 0.20)'],['c','Other (enter K)']];
 const Y=[['725','ASTM A193 B7 / B16 / A320 L7, up to 2½ in (725 MPa)'],['655','A193 B7, over 2½ to 4 in (655 MPa)'],['550','A193 B8 Class 2, up to ¾ in (550 MPa)'],['205','A193 B8 Class 1 (205 MPa)'],['c','Other (enter yield)']];
 const yKnown=Y.some(x=>x[0]===S.y);
 const flNps=()=>FLX[S.cls]?FLX[S.cls].nps:[];
 if(!flNps().includes(S.nps))S.nps=flNps().includes('6')?'6':flNps()[0];
 P.insertAdjacentHTML('beforeend',head('Flange bolt torque calculator','Bolt load and tightening torque for ASME B16.5 flange bolts from a target bolt stress, the tensile stress area of the stud and the nut factor of the lubricant used.')+`
<div class="eg-g"><div class="eg-card"><h2>Joint data</h2><p class="sub">Studs to ASME B1.1, UNC up to 1 in, 8 UN above.</p>
 <div class="eg-seg" role="group" aria-label="Bolt size from"><button type="button" data-mode="flange" aria-pressed="${S.mode==='flange'}">From flange size</button><button type="button" data-mode="bolt" aria-pressed="${S.mode==='bolt'}">Choose bolt size</button></div>
 <div class="eg-f" style="margin-top:12px">
 <label data-fl>Flange class<select data-k="cls">${CLS.map(c=>`<option${c===S.cls?' selected':''}>${c}</option>`).join('')}</select></label>
 <label data-fl>Flange size (NPS)<select data-k="nps" id="egFn">${flNps().map(n=>`<option${n===S.nps?' selected':''}>${n}</option>`).join('')}</select></label>
 <label data-bo hidden class="w2">Bolt diameter (in)<select data-k="bd">${BD.map(d=>`<option${d===S.bd?' selected':''}>${d}</option>`).join('')}</select></label>
 <label class="w2">Bolt material<select data-k="ySel">${Y.map(([v,l])=>`<option value="${v}"${(yKnown?S.y===v:v==='c')?' selected':''}>${l}</option>`).join('')}</select></label>
 <label id="egY"${yKnown?' hidden':''}>Yield strength (MPa)<input data-k="y" type="number" inputmode="decimal" step="any" value="${esc(S.y)}"></label>
 <label>Target bolt stress (% of yield) <small>often 40–70%</small><input data-k="pct" type="number" inputmode="decimal" step="any" min="1" max="90" value="${esc(S.pct)}"></label>
 <label class="w2">Lubricant (nut factor K)<select data-k="k">${K.map(([v,l])=>`<option value="${v}"${S.k===v?' selected':''}>${l}</option>`).join('')}</select></label>
 <label id="egKc"${S.k==='c'?'':' hidden'}>K (custom)<input data-k="kc" type="number" inputmode="decimal" step="any" min="0.05" max="0.4" value="${esc(S.kc)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<ul><li>Tensile stress area of the stud, ASME B1.1: <code>A<sub>s</sub> = 0.7854·(D − 0.9743/n)²</code>, with n threads per inch.</li>
<li>Bolt load <code>F = target stress × A<sub>s</sub></code>, where the target stress is the chosen percentage of the bolt material's yield strength.</li>
<li>Torque, short-form equation: <code>T = K·F·D</code>, with D the nominal bolt diameter and K the nut factor for the lubricant.</li></ul>
<p>Nut factors vary widely with thread condition and lubricant, so torque is an indirect way of reaching bolt load. Tighten in stages in a cross pattern (for example about 30%, 60% and 100% of the final torque, then circular passes until nuts stop turning), as in ASME PCC-1. Check the gasket's minimum and maximum seating stress and follow your company's bolting procedure.</p></div>`);
 const out=P.querySelector('#egOut');
 function calc(){
  let bd=S.bd,n=null;if(S.mode==='flange'){const F=FLX[S.cls];const i=F?F.nps.indexOf(S.nps):-1;if(i<0)return null;bd=F.d[i];n=F.n[i];}
  const y=num(S.y),pct=num(S.pct),k=S.k==='c'?num(S.kc):num(S.k);if(!y||!pct||!k)return null;
  const as=As(bd),sig=y*pct/100,F=sig*as,D=npsVal(bd)*0.0254,T=k*F*D;
  return {bd,n,as,sig,F,T,k,tot:n?F*n:null};}
 function render(){
  P.querySelectorAll('[data-fl]').forEach(x=>x.hidden=S.mode!=='flange');P.querySelectorAll('[data-bo]').forEach(x=>x.hidden=S.mode!=='bolt');
  P.querySelector('#egKc').hidden=S.k!=='c';P.querySelector('#egY').hidden=S.ySel!=='c';
  const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Enter the yield strength, target stress and nut factor.</p>';return;}
  out.innerHTML=`<h2>Result</h2>
  <div class="eg-res"><span>Tightening torque per stud, ${esc(r.bd)} in${r.n?` (${r.n} studs on NPS ${esc(S.nps)} Class ${esc(S.cls)})`:''}</span><b>${Math.round(r.T).toLocaleString('en')} N·m</b><i>${Math.round(r.T*0.737562).toLocaleString('en')} ft·lbf</i></div>
  <table class="eg-t"><tbody>
  <tr><td>Bolt size<small>${tpi(r.bd)} threads per inch</small></td><td class="n">${esc(r.bd)} in</td></tr>
  <tr><td>Tensile stress area A<sub>s</sub></td><td class="n">${f(r.as,1)} mm²</td></tr>
  <tr><td>Target bolt stress<small>${esc(S.pct)}% of ${esc(S.y)} MPa</small></td><td class="n">${f(r.sig,0)} MPa</td></tr>
  <tr><td>Load per stud F</td><td class="n">${f(r.F/1000,1)} kN</td></tr>
  ${r.tot?`<tr><td>Total bolt load on the joint</td><td class="n">${f(r.tot/1000,0)} kN</td></tr>`:''}
  <tr><td>Nut factor K</td><td class="n">${f(r.k,2)}</td></tr>
  <tr><td>Staged torque, about 30% / 60% / 100%</td><td class="n">${[0.3,0.6,1].map(x=>Math.round(r.T*x)).join(' / ')} N·m</td></tr></tbody></table>
  ${num(S.pct)>70?'<p class="eg-msg warn">Above about 70% of yield the stud may yield during tightening, and the gasket may be crushed. Check with the gasket manufacturer.</p>':''}${copyBtn}`;}
 S.ySel=yKnown?S.y:'c';
 bind(P,S,'bt',render,k=>{
  if(k==='cls'){if(!flNps().includes(S.nps))S.nps=flNps().includes('6')?'6':flNps()[0];P.querySelector('#egFn').innerHTML=flNps().map(n=>`<option${n===S.nps?' selected':''}>${n}</option>`).join('');}
  if(k==='ySel'&&S.ySel!=='c'){S.y=S.ySel;P.querySelector('#egY input').value=S.y;}
  sv('bt',S);return false;});
 P.addEventListener('click',e=>{const m=e.target.closest('[data-mode]');if(m){S.mode=m.dataset.mode;sv('bt',S);P.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b===m));render();return;}
  const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`Bolt torque: ${r.bd} in stud${r.n?`, ${r.n} studs on NPS ${S.nps} Class ${S.cls}`:''}`,`As ${f(r.as,1)} mm², target ${f(r.sig,0)} MPa (${S.pct}% of ${S.y} MPa), F ${f(r.F/1000,1)} kN, K ${f(r.k,2)}`,`Torque ${Math.round(r.T)} N·m (${Math.round(r.T*0.737562)} ft·lbf)`].join('\n'));});
 render();
}

/* ---------- 4. Insulation heat loss, surface temperature and weight ---------- */
function ins(P){
 const S=Object.assign({nps:'6',ti:'250',ta:'30',h:'10',mat:'mw',k:'0.045',dens:'120',th:'50',tmax:'60',cl:'al',clt:'0.7'},ld('ins',{}));
 if(!SIZES.includes(S.nps))S.nps='6';
 const MAT={mw:['Mineral (rock) wool',0.045,120],cs:['Calcium silicate',0.065,240],cg:['Cellular glass',0.048,120],pir:['Polyisocyanurate (PIR), cold or warm service',0.025,40],ae:['Aerogel blanket',0.022,150],c:['Other',null,null]};
 const CL={al:['Aluminium',2700],ss:['Stainless steel',8000],gs:['Galvanised steel',7850]};
 const THK=[25,30,40,50,60,65,75,80,90,100,115,125,140,150,180,200];
 P.insertAdjacentHTML('beforeend',head('Pipe insulation calculator: heat loss, surface temperature and weight','Heat loss and outer surface temperature for a chosen insulation thickness, the thinnest standard thickness that keeps the surface below a target, and the weight of insulation and cladding per metre.')+`
<div class="eg-g"><div class="eg-card"><h2>Pipe and insulation</h2><p class="sub">Hot service, single layer, still air.</p><div class="eg-f">
 <label>Pipe size (NPS)<select data-k="nps">${optSizes(S.nps)}</select></label>
 <label>Operating temperature (°C)<input data-k="ti" type="number" inputmode="decimal" step="any" value="${esc(S.ti)}"></label>
 <label>Ambient temperature (°C)<input data-k="ta" type="number" inputmode="decimal" step="any" value="${esc(S.ta)}"></label>
 <label>Surface coefficient (W/m²·K) <small>still air ≈ 8–12</small><input data-k="h" type="number" inputmode="decimal" step="any" min="2" value="${esc(S.h)}"></label>
 <label class="w2">Insulation material<select data-k="mat">${Object.entries(MAT).map(([k,v])=>`<option value="${k}"${S.mat===k?' selected':''}>${v[0]}</option>`).join('')}</select></label>
 <label>Conductivity k (W/m·K) <small>at mean temperature, from the datasheet</small><input data-k="k" id="egK" type="number" inputmode="decimal" step="any" value="${esc(S.k)}"></label>
 <label>Density (kg/m³)<input data-k="dens" id="egDn" type="number" inputmode="decimal" step="any" value="${esc(S.dens)}"></label>
 <label>Insulation thickness (mm)<select data-k="th">${THK.map(t=>`<option${String(t)===String(S.th)?' selected':''}>${t}</option>`).join('')}</select></label>
 <label>Maximum surface temperature (°C) <small>personnel protection is often 60 °C</small><input data-k="tmax" type="number" inputmode="decimal" step="any" value="${esc(S.tmax)}"></label>
 <label>Cladding<select data-k="cl">${Object.entries(CL).map(([k,v])=>`<option value="${k}"${S.cl===k?' selected':''}>${v[0]}</option>`).join('')}</select></label>
 <label>Cladding thickness (mm)<input data-k="clt" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.clt)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<ul><li>Heat loss per metre through a cylinder with an outer surface coefficient: <code>q = (T<sub>i</sub> − T<sub>a</sub>) / [ln(r₂/r₁)/(2πk) + 1/(2π·r₂·h)]</code>. The pipe wall and the inside film are ignored, which slightly overstates the loss.</li>
<li>Surface temperature <code>T<sub>s</sub> = T<sub>a</sub> + q / (2π·r₂·h)</code>.</li>
<li>Weights per metre come from the annular areas and the densities. Cladding overlaps and fixings add roughly 10–15%.</li></ul>
<p>k rises with temperature, so take it at the mean insulation temperature from the manufacturer's data. Wind raises h, lowers the surface temperature and increases the heat loss. Cold service needs a condensation check against the dew point, which is not covered here. Final thickness follows the project insulation specification.</p></div>`);
 const out=P.querySelector('#egOut');
 const run=(th)=>{const D=odMm(S.nps)/1000,r1=D/2,r2=r1+th/1000,k=num(S.k),h=num(S.h),ti=num(S.ti),ta=num(S.ta);
  const q=(ti-ta)/(Math.log(r2/r1)/(2*Math.PI*k)+1/(2*Math.PI*r2*h));return {q,ts:ta+q/(2*Math.PI*r2*h),r1,r2};};
 function calc(){const D=odMm(S.nps),k=num(S.k),h=num(S.h),ti=num(S.ti),ta=num(S.ta),th=num(S.th);if(!D||!k||!h||ti==null||ta==null||!th)return null;
  const a=run(th),bare=2*Math.PI*a.r1*h*(ti-ta),tmax=num(S.tmax);
  const need=tmax!=null?THK.find(t=>run(t).ts<=tmax):null;
  const dens=num(S.dens)??0,clt=(num(S.clt)??0)/1000,cld=CL[S.cl][1];
  const wIns=Math.PI*(a.r2*a.r2-a.r1*a.r1)*dens,r3=a.r2+clt,wCl=Math.PI*(r3*r3-a.r2*a.r2)*cld,area=2*Math.PI*r3;
  return {...a,bare,need,tmax,wIns,wCl,area,od:2*r3*1000};}
 function render(){const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Fill in the temperatures, conductivity and surface coefficient.</p>';return;}
  const cold=num(S.ti)<num(S.ta);const hot=r.tmax!=null&&r.ts>r.tmax;
  out.innerHTML=`<h2>Result</h2>
  <div class="eg-res${hot?' bad':' ok'}"><span>Surface temperature with ${esc(S.th)} mm on NPS ${esc(S.nps)}</span><b>${f(r.ts,1)} °C</b><i>heat loss ${f(r.q,0)} W/m</i></div>
  <table class="eg-t"><tbody>
  <tr><td>Thinnest standard thickness for ≤ ${esc(S.tmax)} °C</td><td class="n">${cold?'–':r.need?r.need+' mm':'over 200 mm'}</td></tr>
  <tr><td>Bare pipe heat loss<small>same surface coefficient, approximate</small></td><td class="n">${f(r.bare,0)} W/m</td></tr>
  <tr><td>Saving from insulation</td><td class="n">${r.bare>0?f((1-r.q/r.bare)*100,0)+'%':'–'}</td></tr>
  <tr><td>Insulated outside diameter</td><td class="n">${f(r.od,0)} mm</td></tr>
  <tr><td>Insulation weight</td><td class="n">${f(r.wIns,2)} kg/m</td></tr>
  <tr><td>Cladding weight<small>${CL[S.cl][0].toLowerCase()} ${esc(S.clt)} mm, without overlaps</small></td><td class="n">${f(r.wCl,2)} kg/m</td></tr>
  <tr><td>Cladding area</td><td class="n">${f(r.area,3)} m²/m</td></tr></tbody></table>
  ${cold?'<p class="eg-msg warn">Operating temperature is below ambient. For cold service, size insulation to prevent condensation (surface above dew point) with a vapour barrier; this calculator does not check that.</p>':''}
  ${hot&&!cold?`<p class="eg-msg warn">The surface is above ${esc(S.tmax)} °C. Use ${r.need?r.need+' mm':'a thicker or better insulation'} or add a personnel protection guard.</p>`:''}${copyBtn}`;}
 bind(P,S,'ins',render,k=>{if(k==='mat'&&S.mat!=='c'){const m=MAT[S.mat];S.k=String(m[1]);S.dens=String(m[2]);P.querySelector('#egK').value=S.k;P.querySelector('#egDn').value=S.dens;sv('ins',S);}return false;});
 P.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`Insulation NPS ${S.nps}, ${S.th} mm ${MAT[S.mat][0]}, k ${S.k} W/m·K, ${S.ti} °C in ${S.ta} °C ambient, h ${S.h} W/m²·K`,`Heat loss ${f(r.q,0)} W/m, surface ${f(r.ts,1)} °C, thinnest for ≤${S.tmax} °C: ${r.need?r.need+' mm':'over 200 mm'}`,`Insulation ${f(r.wIns,2)} kg/m, cladding ${f(r.wCl,2)} kg/m, OD ${f(r.od,0)} mm`].join('\n'));});
 render();
}

/* ---------- 5. Erosional velocity, API RP 14E ---------- */
function ero(P){
 const S=Object.assign({mode:'op',p:'40',t:'60',sl:'0.85',sg:'0.65',glr:'150',z:'0.9',rho:'60',vm:'',cs:'100',c:'100',ql:'3000',nps:'8',sch:'80'},ld('ero',{}));
 if(!SIZES.includes(S.nps))S.nps='6';if(!PIPEMAP[S.nps][2][S.sch])S.sch=defSch(S.nps);
 const CS=[['100','100: continuous, solids-free'],['125','125: intermittent, solids-free'],['150','150: corrosion controlled (inhibitor or CRA)'],['200','200: corrosion controlled, upper value'],['c','Other C']];
 P.insertAdjacentHTML('beforeend',head('Erosional velocity calculator (API RP 14E)','Erosional velocity V<sub>e</sub> = C/√ρ<sub>m</sub> for two-phase and liquid lines on offshore platforms. Calculates the gas–liquid mixture density from operating data, the actual mixture velocity in your pipe and the minimum flow area.')+`
<div class="eg-g"><div class="eg-card"><h2>Line data</h2><p class="sub">Solids-free fluid. With sand, use a sand erosion model instead.</p>
<div class="eg-seg" role="group" aria-label="Input method" style="margin-bottom:12px"><button type="button" data-mode="op" aria-pressed="${S.mode==='op'}">From operating data</button><button type="button" data-mode="rho" aria-pressed="${S.mode==='rho'}">Mixture density known</button></div>
<div class="eg-f">
 <div class="eg-h w2" data-op>Operating conditions</div>
 <label data-op>Operating pressure (barg)<input data-k="p" type="number" inputmode="decimal" step="any" value="${esc(S.p)}"></label>
 <label data-op>Operating temperature (°C)<input data-k="t" type="number" inputmode="decimal" step="any" value="${esc(S.t)}"></label>
 <label data-op>Liquid specific gravity <small>water = 1</small><input data-k="sl" type="number" inputmode="decimal" step="any" value="${esc(S.sl)}"></label>
 <label data-op>Gas specific gravity <small>air = 1</small><input data-k="sg" type="number" inputmode="decimal" step="any" value="${esc(S.sg)}"></label>
 <label data-op>Gas/liquid ratio (Sm³/Sm³)<input data-k="glr" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.glr)}"></label>
 <label data-op>Gas compressibility Z<input data-k="z" type="number" inputmode="decimal" step="any" value="${esc(S.z)}"></label>
 <label data-op>Liquid rate (Sm³/day) <small>oil + water at standard conditions</small><input data-k="ql" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.ql)}"></label>
 <label data-op>Pipe size (NPS)<select data-k="nps">${optSizes(S.nps)}</select></label>
 <label class="w2" data-op>Schedule<select data-k="sch" id="eoSch">${optSch(S.nps,S.sch)}</select></label>
 <label data-rho>Mixture density (kg/m³) <small>at flowing conditions</small><input data-k="rho" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.rho)}"></label>
 <label data-rho>Actual mixture velocity (m/s) <small>optional</small><input data-k="vm" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.vm)}"></label>
 <div class="eg-h w2">Empirical constant</div>
 <label class="w2">C factor<select data-k="cs">${CS.map(([v,l])=>`<option value="${v}"${S.cs===v?' selected':''}>${l}</option>`).join('')}</select></label>
 <label id="eoC"${S.cs==='c'?'':' hidden'}>C (US units)<input data-k="c" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.c)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<ul><li>Erosional velocity, API RP 14E: <code>V<sub>e</sub> = C / √ρ<sub>m</sub></code> with V<sub>e</sub> in ft/s and ρ<sub>m</sub> in lb/ft³. In SI units this is <code>V<sub>e</sub> ≈ 1.22·C / √ρ<sub>m</sub></code> with m/s and kg/m³.</li>
<li>Mixture density: <code>ρ<sub>m</sub> = (12409·S<sub>l</sub>·P + 2.7·R·S<sub>g</sub>·P) / (198.7·P + R·T·Z)</code> with P in psia, T in °R and R the gas/liquid ratio in ft³/bbl (1 Sm³/Sm³ = 5.615 ft³/bbl).</li>
<li>Minimum flow area per 1,000 barrels of liquid a day: <code>A = (9.35 + Z·R·T / (21.25·P)) / V<sub>e</sub></code> in in². The same flow divided by the pipe's area gives the actual mixture velocity.</li></ul>
<p>C = 100 (continuous) and 125 (intermittent) are the API values for solids-free fluid. Where corrosion is controlled by inhibition or corrosion-resistant alloys, 150 to 200 is commonly used for continuous service. With sand, API RP 14E calls for lower values and most operators use a sand erosion model such as DNV-RP-O501. The equation is empirical and usually conservative for clean service; your company's line sizing criteria take precedence.</p></div>`);
 const out=P.querySelector('#egOut');
 const C=()=>S.cs==='c'?num(S.c):+S.cs;
 function calc(){const c=C();if(!(c>0))return null;
  if(S.mode==='rho'){const rho=num(S.rho);if(!(rho>0))return null;const ve=c*0.3048/Math.sqrt(rho/16.0185);const vm=num(S.vm);return {mode:'rho',rho,ve,vm:vm>0?vm:null,c};}
  const p=num(S.p),t=num(S.t),sl=num(S.sl),sg=num(S.sg),glr=num(S.glr),z=num(S.z),ql=num(S.ql);
  if(p==null||t==null||!(sl>0)||sg==null||glr==null||!(z>0))return null;
  const Pp=(p+1.01325)*14.5038,TR=(t+273.15)*1.8,R=glr*5.6146;if(!(Pp>0)||!(TR>0))return null;
  const rl=(12409*sl*Pp+2.7*R*sg*Pp)/(198.7*Pp+R*TR*z),rho=rl*16.0185;
  const vef=c/Math.sqrt(rl),ve=vef*0.3048;
  const k=9.35+z*R*TR/(21.25*Pp);                      // in²·ft/s per 1000 bpd
  const bpd=(ql>0?ql:0)*6.2898,Amin=k*bpd/1000/vef;     // in²
  const dmin=Math.sqrt(4*Amin/Math.PI)*25.4;
  const D=odMm(S.nps),wt=PIPEMAP[S.nps][2][S.sch],d=D-2*wt*25.4;
  const Ap=Math.PI*Math.pow(d/25.4,2)/4;                 // in²
  const vm=bpd>0?k*bpd/1000/Ap*0.3048:null;
  const gasFrac=1-9.35/k;
  return {mode:'op',rho,ve,vm,c,Amin,dmin,d,Pp,TR,R,gasFrac,bpd};}
 function render(){
  P.querySelectorAll('[data-op]').forEach(e=>e.hidden=S.mode!=='op');P.querySelectorAll('[data-rho]').forEach(e=>e.hidden=S.mode!=='rho');
  P.querySelector('#eoC').hidden=S.cs!=='c';
  const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Fill in all the line data with positive values.</p>';return;}
  const ratio=r.vm!=null?r.vm/r.ve:null,bad=ratio!=null&&ratio>1;
  let h=`<h2>Result</h2><div class="eg-res${ratio==null?'':bad?' bad':' ok'}"><span>Erosional velocity, C = ${f(r.c,0)}</span><b>${f(r.ve)} m/s</b><i>${f(r.ve/0.3048,1)} ft/s</i></div><table class="eg-t"><tbody>
  <tr><td>Mixture density at flowing conditions</td><td class="n">${f(r.rho,1)} kg/m³</td></tr>`;
  if(r.mode==='op')h+=`<tr><td>Gas share of the flowing volume</td><td class="n">${f(r.gasFrac*100,1)}%</td></tr>
  <tr><td>Actual mixture velocity<small>NPS ${esc(S.nps)} Sch ${esc(S.sch)}, ID ${f(r.d,1)} mm</small></td><td class="n">${r.vm!=null?f(r.vm)+' m/s':'–'}</td></tr>
  <tr><td>Velocity as % of erosional</td><td class="n">${ratio!=null?f(ratio*100,0)+'%':'–'}</td></tr>
  <tr><td>Minimum flow area<small>for ${f(num(S.ql)||0,0)} Sm³/d liquid</small></td><td class="n">${r.bpd>0?f(r.Amin*645.16,0)+' mm²':'–'}</td></tr>
  <tr><td>Minimum inside diameter</td><td class="n">${r.bpd>0?f(r.dmin,1)+' mm':'–'}</td></tr>`;
  else h+=`<tr><td>Actual velocity as % of erosional</td><td class="n">${ratio!=null?f(ratio*100,0)+'%':'–'}</td></tr>`;
  h+='</tbody></table>';
  if(r.mode==='op'&&r.bpd>0){const i=SIZES.indexOf(S.nps),near=SIZES.slice(Math.max(0,i-1),i+3);
   h+=`<h3 style="font-size:15px;margin:16px 0 6px">Neighbouring sizes, same flow</h3><table class="eg-t"><thead><tr><th>Size</th><th class="n">Mixture velocity</th><th class="n">% of V<sub>e</sub></th></tr></thead><tbody>${near.map(n=>{const s=PIPEMAP[n][2][S.sch]!=null?S.sch:defSch(n),D=odMm(n),d=D-2*PIPEMAP[n][2][s]*25.4,Ap=Math.PI*Math.pow(d/25.4,2)/4,k=9.35+(+S.z)*r.R*r.TR/(21.25*r.Pp),v=k*r.bpd/1000/Ap*0.3048;return `<tr class="${n===S.nps?'pick':''}${v>r.ve?' no':''}"><td>NPS ${esc(n)} <small>Sch ${esc(s)}</small></td><td class="n">${f(v)} m/s</td><td class="n">${f(v/r.ve*100,0)}%</td></tr>`;}).join('')}</tbody></table>`;}
  if(bad)h+=`<p class="eg-msg bad">The mixture velocity is above the erosional velocity. Use a larger line, or justify a higher C with corrosion control and a sand-free basis.</p>`;
  if(r.mode==='op'&&r.vm!=null&&r.vm<3&&r.gasFrac>0.3)h+=`<p class="eg-msg warn">Low mixture velocity in a gassy two-phase line can lead to slugging. Many guides aim for at least about 3 m/s (10 ft/s) in two-phase lines.</p>`;
  out.innerHTML=h+copyBtn;}
 bind(P,S,'ero',render,k=>{if(k==='nps'){if(PIPEMAP[S.nps][2][S.sch]==null)S.sch=defSch(S.nps);P.querySelector('#eoSch').innerHTML=optSch(S.nps,S.sch);sv('ero',S);}return false;});
 P.addEventListener('click',e=>{const m=e.target.closest('[data-mode]');if(m){S.mode=m.dataset.mode;sv('ero',S);P.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b===m));render();return;}
  const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`Erosional velocity (API RP 14E), C = ${r.c}: ${f(r.ve)} m/s (${f(r.ve/0.3048,1)} ft/s)`,`Mixture density ${f(r.rho,1)} kg/m³`+(r.mode==='op'?` from ${S.p} barg, ${S.t} °C, SGl ${S.sl}, SGg ${S.sg}, GLR ${S.glr} Sm³/Sm³, Z ${S.z}`:''),
   r.vm!=null?`Mixture velocity ${f(r.vm)} m/s = ${f(r.vm/r.ve*100,0)}% of Ve`+(r.mode==='op'?` in NPS ${S.nps} Sch ${S.sch}; minimum ID ${f(r.dmin,1)} mm for ${S.ql} Sm³/d`:''):''].filter(Boolean).join('\n'));});
 render();
}

/* ---------- 6. Offshore support loads: accelerations, heel, wind, blast drag ---------- */
function mot(P){
 const S=Object.assign({nps:'8',sch:'40',mat:'cs',dens:'7850',crho:'800',ins:'0',odx:'',L:'6',ax:'0.2',ay:'0.4',az:'0.3',heel:'0',wv:'0',cdw:'1.0',q:'0',cdb:'1.2',daf:'2'},ld('mot',{}));
 if(!SIZES.includes(S.nps))S.nps='8';if(!PIPEMAP[S.nps][2][S.sch])S.sch=defSch(S.nps);
 const MAT={cs:['Carbon steel',7850],dss:['Duplex / super duplex',7800],ss:['Austenitic stainless',8000],cuni:['90/10 copper-nickel',8940],ti:['Titanium Gr 2',4510],c:['Other']};
 P.insertAdjacentHTML('beforeend',head('Offshore pipe support load calculator: motions, wind and blast','Loads on one support of an offshore line from weight, vessel accelerations, static heel, wind and explosion drag, using the pipe material\'s real density. For first sizing of supports and a check against stress analysis results.')+`
<div class="eg-g"><div class="eg-card"><h2>Pipe and support</h2><p class="sub">Axes are the vessel's: X fore–aft, Y side to side, Z vertical.</p><div class="eg-f">
 <label>Pipe size (NPS)<select data-k="nps">${optSizes(S.nps)}</select></label>
 <label>Schedule<select data-k="sch" id="moSch">${optSch(S.nps,S.sch)}</select></label>
 <label>Pipe material<select data-k="mat">${Object.entries(MAT).map(([k,v])=>`<option value="${k}"${S.mat===k?' selected':''}>${v[0]}</option>`).join('')}</select></label>
 <label>Material density (kg/m³)<input data-k="dens" id="moDn" type="number" inputmode="decimal" step="any" value="${esc(S.dens)}"></label>
 <label>Contents density (kg/m³) <small>water 1025 for seawater or test</small><input data-k="crho" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.crho)}"></label>
 <label>Insulation, cladding, PFP (kg/m)<input data-k="ins" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.ins)}"></label>
 <label>Outside diameter incl. insulation (mm) <small>blank = bare pipe</small><input data-k="odx" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.odx)}"></label>
 <label>Length carried by this support (m) <small>half of each adjacent span</small><input data-k="L" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.L)}"></label>
 <div class="eg-h w2">Accelerations from the motion report (g)</div>
 <label>X, fore–aft (surge, pitch)<input data-k="ax" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.ax)}"></label>
 <label>Y, side (sway, roll)<input data-k="ay" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.ay)}"></label>
 <label>Z, vertical (heave) <small>dynamic part, on top of 1 g</small><input data-k="az" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.az)}"></label>
 <label>Static heel (°)<input data-k="heel" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.heel)}"></label>
 <div class="eg-h w2">Wind and explosion drag, across the pipe</div>
 <label>Wind speed (m/s) <small>0 if sheltered</small><input data-k="wv" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.wv)}"></label>
 <label>Wind drag coefficient<input data-k="cdw" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.cdw)}"></label>
 <label>Blast drag pressure (barg) <small>from the explosion study</small><input data-k="q" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.q)}"></label>
 <label>Blast drag coefficient <small>≈ 1.2 for a cylinder</small><input data-k="cdb" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.cdb)}"></label>
 <label>Dynamic amplification factor <small>up to 2 for a sudden load</small><input data-k="daf" type="number" inputmode="decimal" step="any" min="0" value="${esc(S.daf)}"></label>
</div></div><div class="eg-card" id="egOut"></div></div>
<div class="eg-card eg-how"><h3>How it is calculated</h3>
<ul><li>Mass per metre m = steel <code>π/4·(D²−d²)·ρ<sub>s</sub></code> + contents <code>π/4·d²·ρ<sub>c</sub></code> + insulation. Mass carried M = m × length.</li>
<li>Vertical, down: <code>M·g·(cos θ + a<sub>z</sub>)</code>; vertical, least: <code>M·g·(cos θ − a<sub>z</sub>)</code>, negative means uplift. Side: <code>M·g·(sin θ + a<sub>y</sub>)</code>, with θ the static heel. Fore–aft: <code>M·g·a<sub>x</sub></code>.</li>
<li>Wind: <code>½·ρ<sub>air</sub>·v²·C<sub>d</sub>·D<sub>o</sub>·L</code>, with ρ<sub>air</sub> = 1.225 kg/m³.</li>
<li>Blast drag: <code>q·C<sub>d</sub>·D<sub>o</sub>·L·DAF</code>. Drag governs objects smaller than about 0.3 m; larger ones are designed for the overpressure.</li></ul>
<p>This is a tributary-length estimate for one support: it ignores pipe stiffness, friction, thermal and hull-deflection loads, which a stress analysis adds. Motions act together, so they are reported as one case; wind and blast are separate cases combined as the project's load philosophy says. Blast is an accidental load.</p></div>`);
 const out=P.querySelector('#egOut');
 function calc(){const D=odMm(S.nps),wt=PIPEMAP[S.nps]&&PIPEMAP[S.nps][2][S.sch];if(!D||wt==null)return null;
  const t=wt*25.4,d=D-2*t,rs=num(S.dens),rc=num(S.crho)??0,ins=num(S.ins)??0,L=num(S.L);if(!(rs>0)||!(L>0))return null;
  const ms=Math.PI/4*(D*D-d*d)/1e6*rs,mc=Math.PI/4*d*d/1e6*rc,m=ms+mc+ins,M=m*L;
  const th=(num(S.heel)??0)*Math.PI/180,ax=num(S.ax)??0,ay=num(S.ay)??0,az=num(S.az)??0;
  const W=M*G/1000,Fz=W*(Math.cos(th)+az),Fzmin=W*(Math.cos(th)-az),Fy=W*(Math.sin(th)+ay),Fx=W*ax;
  const Do=(num(S.odx)>0?num(S.odx):D)/1000,wv=num(S.wv)??0,Fw=0.5*1.225*wv*wv*(num(S.cdw)??1)*Do*L/1000;
  const Fb=(num(S.q)??0)*1e5*(num(S.cdb)??1.2)*Do*L*(num(S.daf)??1)/1000;
  return {D,d,ms,mc,ins,m,M,W,Fz,Fzmin,Fy,Fx,Fh:Math.hypot(Fx,Fy),Do,Fw,Fb};}
 function render(){const r=calc();if(!r){out.innerHTML='<h2>Result</h2><p class="eg-msg info">Enter the material density and a length above zero.</p>';return;}
  out.innerHTML=`<h2>Result</h2>
  <div class="eg-res"><span>Vertical load, down, with motions</span><b>${f(r.Fz)} kN</b><i>weight alone ${f(r.W)} kN</i></div>
  <table class="eg-t"><tbody>
  <tr><td>Mass per metre<small>pipe ${f(r.ms,1)} + contents ${f(r.mc,1)} + insulation ${f(r.ins,1)} kg/m</small></td><td class="n">${f(r.m,1)} kg/m</td></tr>
  <tr><td>Mass on this support</td><td class="n">${f(r.M,0)} kg</td></tr>
  <tr><td>Vertical, least<small>${r.Fzmin<0?'uplift: the support must hold the pipe down':'stays in compression'}</small></td><td class="n">${f(r.Fzmin)} kN</td></tr>
  <tr><td>Side, Y<small>roll, sway and heel</small></td><td class="n">${f(r.Fy)} kN</td></tr>
  <tr><td>Fore–aft, X<small>pitch and surge; usually taken by a line stop</small></td><td class="n">${f(r.Fx)} kN</td></tr>
  <tr><td>Horizontal resultant of motions</td><td class="n">${f(r.Fh)} kN</td></tr>
  <tr><td>Wind across the pipe<small>D<sub>o</sub> ${f(r.Do*1000,0)} mm</small></td><td class="n">${f(r.Fw)} kN</td></tr>
  <tr><td>Blast drag across the pipe<small>accidental load, with DAF</small></td><td class="n">${f(r.Fb)} kN</td></tr></tbody></table>
  ${r.Fzmin<0?'<p class="eg-msg warn">The vertical acceleration lifts the pipe off a simple resting support. Use a hold-down (U-bolt, clamp or guide with a top stop).</p>':''}
  ${r.Do>0.3&&(num(S.q)>0)?'<p class="eg-msg warn">Above about 0.3 m diameter, overpressure loads become significant as well as drag. Check with the safety team which load to apply.</p>':''}${copyBtn}`;}
 bind(P,S,'mot',render,k=>{
  if(k==='nps'){if(PIPEMAP[S.nps][2][S.sch]==null)S.sch=defSch(S.nps);P.querySelector('#moSch').innerHTML=optSch(S.nps,S.sch);}
  if(k==='mat'&&S.mat!=='c'){S.dens=String(MAT[S.mat][1]);P.querySelector('#moDn').value=S.dens;}
  sv('mot',S);return false;});
 P.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const r=calc();if(!r)return;
  doCopy(b,[`Offshore support load, NPS ${S.nps} Sch ${S.sch} ${MAT[S.mat][0]}, contents ${S.crho} kg/m³, insulation ${S.ins} kg/m, ${S.L} m carried`,`Mass ${f(r.m,1)} kg/m, ${f(r.M,0)} kg; weight ${f(r.W)} kN`,`Accelerations ax ${S.ax} g, ay ${S.ay} g, az ${S.az} g, heel ${S.heel}°: Fz down ${f(r.Fz)} kN, Fz least ${f(r.Fzmin)} kN, Fy ${f(r.Fy)} kN, Fx ${f(r.Fx)} kN`,`Wind ${f(r.Fw)} kN; blast drag ${f(r.Fb)} kN (q ${S.q} bar, Cd ${S.cdb}, DAF ${S.daf})`].join('\n'));});
 render();
}

const MAP={lsz,npsh,bt,ins,ero,mot};
const done={};
window.renderENG=k=>{if(done[k]||!MAP[k])return;const P=document.getElementById('p-'+k);if(!P)return;done[k]=1;MAP[k](P);};
if(typeof TAB!=='undefined')window.renderENG(TAB);
})();
