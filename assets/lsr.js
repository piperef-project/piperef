/* Layout & safety rules page: 40 plant layout, pipe rack, support, access, safety, HSE, tank and thumb rules.
   Each rule shows what you gain by following it (green) and what can happen if it is ignored (red).
   First 3 rules of each group are free; the rest need Pipe Ref Pro (procore.js). Values are typical: they change by project and code edition. */
(function(){
const P=document.getElementById('p-lsr');if(!P)return;
const V='20261222b';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let PRO=null;import('./procore.js?v='+V).then(m=>{PRO=m;render();}).catch(()=>{});
document.addEventListener('pro-change',()=>render());

if(!document.getElementById('lsr-css')){const st=document.createElement('style');st.id='lsr-css';st.textContent=`
#p-lsr .lsr-note{background:#FEF9C3;border:1px solid #FACC15;color:#0A1B45;border-radius:12px;padding:10px 14px;font-size:14.5px;line-height:1.5;margin:14px 0 4px}
#p-lsr .lsr-bar{position:sticky;top:var(--top,56px);z-index:4;background:var(--paper);padding:12px 0;border-bottom:1px solid var(--rule);display:flex;flex-wrap:wrap;gap:10px;align-items:center}
#p-lsr .lsr-chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;max-width:100%}
#p-lsr .lsr-chips button{flex:none;min-height:38px;padding:0 13px;border-radius:999px;border:1px solid var(--rule-strong);background:var(--sheet);color:var(--ink);font:inherit;font-size:14px;cursor:pointer}
#p-lsr .lsr-chips button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
#p-lsr .lsr-q{flex:1 1 220px;height:42px;border:1px solid var(--rule-strong);border-radius:var(--r);padding:0 12px;font:inherit;font-size:16px;background:var(--sheet);color:var(--ink)}
#p-lsr .lsr-seg{display:flex;border:1px solid var(--rule-strong);border-radius:var(--r);overflow:hidden}
#p-lsr .lsr-seg button{min-height:40px;padding:0 12px;border:0;background:var(--sheet);color:var(--ink);font:inherit;font-size:13.5px;cursor:pointer}
#p-lsr .lsr-seg button[aria-pressed=true]{background:var(--accent-soft);color:var(--accent);font-weight:650}
#p-lsr .lsr-cnt{color:var(--muted);font-size:13.5px;margin:14px 0 10px}
#p-lsr .lsr-g{margin:22px 0 8px;font-size:19px;display:flex;align-items:baseline;gap:8px}#p-lsr .lsr-g small{font-size:13px;color:var(--muted);font-weight:500}
#p-lsr .lsr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:14px}
#p-lsr .lsr-c{background:var(--sheet);border:1px solid var(--rule);border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
#p-lsr .lsr-c h3{margin:0;font-size:17px;line-height:1.25}
#p-lsr .lsr-v{font-size:21px;font-weight:750;letter-spacing:-.01em;line-height:1.2}
#p-lsr .lsr-b{border-radius:10px;padding:9px 11px;font-size:14.5px;line-height:1.45;border:1.5px solid;display:grid;grid-template-columns:20px minmax(0,1fr);gap:8px}
#p-lsr .lsr-b svg{width:18px;height:18px;margin-top:2px;fill:none;stroke:currentColor;stroke-width:3}
#p-lsr .lsr-b b{display:block;font-size:12.5px}
#p-lsr .lsr-b.ok{background:var(--ok-soft);border-color:var(--ok)}#p-lsr .lsr-b.ok b,#p-lsr .lsr-b.ok svg{color:var(--ok)}
#p-lsr .lsr-b.bad{background:var(--bad-soft);border-color:var(--bad)}#p-lsr .lsr-b.bad b,#p-lsr .lsr-b.bad svg{color:var(--bad)}
#p-lsr .hide-ok .lsr-b.ok,#p-lsr .hide-bad .lsr-b.bad{display:none}
#p-lsr .lsr-src{font-size:12.5px;color:var(--muted)}
#p-lsr .lsr-lock{position:relative;border-radius:10px;border:1px dashed var(--rule-strong);padding:14px;display:grid;gap:8px;justify-items:start;background:var(--paper-2)}
#p-lsr .lsr-lock p{margin:0;font-size:14px;color:var(--ink-2)}
#p-lsr .lsr-lock button{min-height:40px;padding:0 14px;border-radius:10px;border:0;background:#FACC15;color:#0A1B45;font:inherit;font-weight:750;font-size:14px;cursor:pointer}
#p-lsr .lsr-pro{display:inline-block;font-size:10.5px;font-weight:800;line-height:1;padding:3px 6px;border-radius:5px;background:#FACC15;color:#0A1B45;vertical-align:2px;margin-left:6px}
#p-lsr .lsr-empty{color:var(--muted);padding:24px 0}
#p-lsr .lsr-foot{color:var(--muted);font-size:13.5px;line-height:1.55;border-top:1px solid var(--rule);margin-top:26px;padding-top:14px}
[data-theme=dark] [data-theme=dark] #p-lsr .lsr-note{background:#3A3210;color:#FDF2C4;border-color:#8A6D0B}
`;document.head.appendChild(st);}

/* ---------- the rules: [group, title, value, if followed, if ignored, source] ---------- */
const G=['Spacing','Pipe rack','Supports & stress','Valves & access','Safety','HSE','Tanks & offsites','Thumb rules'];
const R=[
['Spacing','Fired heater to process equipment','15 m minimum','A leak from pumps or vessels disperses before it can reach the open burners.','A drifting gas cloud reaches the burners and ignites into a flash fire or explosion.','OISD-118 equipment spacing; insurer guidance uses the same 15 m (50 ft)'],
['Spacing','Clearance between adjacent pumps','≈1 m clear between foundations','Room to pull the motor, change the seal and walk past safely.','Maintenance means removing the next pump too, with unsafe lifting in a tight gap.','Common project layout specs'],
['Spacing','Exchanger tube bundle pull area','Bundle length + ≈1.5 m clear','Bundles come out for cleaning with the extractor and crane in one shift.','The bundle cannot come out: piping or a pump must be cut away to clean it.','PIP PNE00003 and common practice'],
['Spacing','Control room location','Set by a blast and fire study','Operators stay protected and can shut the plant down during an incident.','A vapour cloud explosion can injure the people who must control the emergency.','Plant QRA; API RP 752 approach; OISD-118 siting rules'],
['Spacing','Pumps under air coolers or racks','Keep hydrocarbon pumps beside, not under','A pump seal fire stays local and does not engulf the cooler or rack above.','A seal fire under an air cooler or rack spreads to everything above it.','Common insurer and refinery layout practice'],
['Pipe rack','Clear height over main roads','≈7 m typical','Cranes and trucks pass under the rack without damage.','A crane boom or truck hits the rack and ruptures a live line.','Client specs; OISD and project values vary'],
['Pipe rack','Spacing between rack tiers','1.5 to 2 m typical','Branches turn up or down without clashes and lines are reachable.','No room for elbows and supports: rework, clashes and awkward routing.','Common rack design practice'],
['Pipe rack','Future space on the rack','20 to 25% spare width','New lines for later revamps fit without building a new rack.','Every future line needs a new rack or sleeper, at high cost during operation.','Common project design basis'],
['Pipe rack','Large and hot lines','Large lines near columns, hot lines at the edges','Lower beam loads, and room for expansion loops at the outer edges.','Heavy beam moments and no space for loops, so stress checks fail.','Common rack layout practice'],
['Pipe rack','Rack bay spacing','≈6 m between portals','Most lines span the bay without extra intermediate supports.','Small lines sag between frames, or extra steel is added late.','Common rack design practice'],
['Supports & stress','Support span for straight pipe','By size: e.g. NPS 2 ≈3 m, NPS 6 ≈5.2 m (water-filled)','Sag and stress stay low and the line drains as designed.','Sagging pipe, pockets that hold liquid, and overloaded supports.','ASME B31.1 Table 121.5 suggested spans'],
['Supports & stress','Concentrated loads','Support right next to heavy valves and fittings','Valve weight goes straight to steel, not into flanges and nozzles.','Flange leaks and overloaded equipment nozzles under valve weight.','Common support design practice'],
['Supports & stress','Pump and compressor nozzles','Loads within vendor or API 610 limits; adjustable support near the nozzle','Shaft stays aligned, seals and bearings last.','Misalignment, vibration and early seal and bearing failure.','API 610 nozzle load tables; project stress spec'],
['Supports & stress','Guides and anchors','Anchor between loops; guides keep growth in line','Expansion goes where the loops can take it.','Lines walk off supports, buckle sideways or overload nozzles.','Common stress practice'],
['Supports & stress','Thermal growth of carbon steel','≈1.2 mm per m per 100 °C','Loops and supports are sized right from the start.','Overloaded nozzles, lifted supports and cracked welds.','From the expansion coefficient ≈12 × 10⁻⁶ per °C'],
['Valves & access','Valve handwheel height','0.75 to 1.5 m above the operating level','Valves are operated quickly and safely from grade or a platform.','Operators climb on pipes, or emergency valves are too slow to close.','Common ergonomic practice; ASTM F1166'],
['Valves & access','High valves','Chain wheel or platform above ≈2 m','Valves out of reach can still be operated from the ground or a platform.','Operators use ladders or stand on pipe to reach a valve.','Common project specs'],
['Valves & access','Valve stem direction','Stem up or horizontal, never pointing down','Bonnet stays clean and leaks do not drip on the operator.','Dirt collects in the bonnet and packing leaks fall on people.','Common piping practice'],
['Valves & access','Platform handrail height','1.07 m (42 in) top rail','People are protected from falls at platform edges.','Falls from height, the most common cause of serious injury on plants.','OSHA 29 CFR 1910.29'],
['Valves & access','Fixed ladders','Fall protection above 7.3 m (24 ft)','Climbers are protected if they slip on a long ladder.','A slip on a long ladder becomes a fatal fall.','OSHA 29 CFR 1910.28'],
['Valves & access','Swing check valve orientation','Horizontal, or vertical with flow upward','The disc closes by its own weight when flow stops.','The disc hangs open: back-flow spins the pump backwards.','Valve vendor practice'],
['Safety','PSV discharge to atmosphere','≥3 m above any platform within 15 m','Released vapour disperses above people working nearby.','People on a nearby platform are exposed to toxic or flammable gas.','API Standard 521'],
['Safety','Escape from platforms','Two routes; short dead ends (≈7.5 m typical)','People can get away from a fire in two directions.','A fire at the only ladder traps people on the platform.','Client safety specs; OISD and API approach'],
['Safety','Headroom over walkways','≥2.1 m clear','People walk and escape without bending or hitting their heads.','Head injuries and slower escape, especially with breathing sets.','Common project specs'],
['Safety','Fireproofing of supports','Fireproof steel inside the fire zone (often up to ≈9 m)','Racks and vessel supports stand long enough to fight the fire.','Unprotected steel softens in minutes and the rack collapses onto live lines.','API 2218; project fireproofing spec'],
['Safety','Hydrocarbon drains','To a closed drain, not an open sewer','Liquid hydrocarbons are collected without vapour release.','Vapour spreads through open drains and finds an ignition source far away.','Common refinery practice; OISD guidance'],
['HSE','Safety shower and eyewash','Reach within 10 s (≈17 m), same level','Chemical splashes are flushed within seconds, limiting burns.','Delayed flushing turns a splash into a permanent injury.','ANSI/ISEA Z358.1'],
['HSE','Flare radiation where people work','≤1.58 kW/m² for continuous exposure','People can work all shift near the flare without heat harm.','Burns and heat stress during a large flaring event.','API Standard 521'],
['HSE','Noise near equipment','≈85 dB(A) design limit','Operators work without hearing damage.','Permanent hearing loss and missed alarms.','Project noise spec; OSHA 1910.95 action level'],
['HSE','Hot surface protection','Guard or insulate above ≈60 °C where people can touch','No burns from bumping into hot lines.','Contact burns on walkways and at valves.','Common personnel-protection specs; ASTM C1055'],
['HSE','Lifting and drop zones','Clear lifting routes, no lifts over live lines','Heavy lifts are planned with a safe drop zone.','A dropped load ruptures a live hydrocarbon line.','Common lifting and rigging practice'],
['Tanks & offsites','Dyke capacity','Holds the full contents of the largest tank','A tank failure stays inside the dyke.','Burning liquid spreads to roads, units and other tanks.','NFPA 30; OISD-118'],
['Tanks & offsites','Spacing between tanks','≈1/6 of the sum of adjacent diameters (up to 45 m dia)','A fire in one tank does not ignite the next.','A tank fire spreads along the row.','NFPA 30 tank spacing; OISD-118 has its own table'],
['Tanks & offsites','Dyke wall height','Kept low (often 1–2 m)','Fire crews can reach over the wall and vapour does not pool.','Firefighting is blocked and heavy vapour collects inside a high wall.','OISD-118 and common practice'],
['Tanks & offsites','Tank nozzle piping','Flexible first run for settlement and shell bulging','Tank movement does not overload the shell nozzle.','Cracked nozzles and leaks as the tank settles.','API 650 Annex P'],
['Tanks & offsites','Loading tankers','≈1 m/s until the fill pipe is submerged; bond first','Static charge stays low and no spark forms in the vapour.','A static spark ignites the vapour inside the tanker.','API RP 2003'],
['Thumb rules','Pump suction reducer','Eccentric, flat side on top','No vapour pocket forms at the pump inlet.','Trapped vapour causes cavitation, noise and early seal failure.','Pump and piping practice'],
['Thumb rules','Liquid velocity','1 to 3 m/s; about 1 m/s at pump suction','Low pressure drop, no erosion and no cavitation.','Erosion, noise and pump cavitation, or oversized costly pipe.','Common line sizing practice'],
['Thumb rules','Gas and steam velocity','Gas ≈15–30 m/s; steam ≈25–40 m/s','Reasonable pressure drop without noise or erosion.','Noise, vibration and erosion, or oversized pipe.','Common line sizing practice'],
['Thumb rules','Relief and flare lines','No pockets; slope to the knockout drum','Liquid drains away and relief capacity is kept.','Liquid slugs block the line or hit the flare tip.','API Standard 521'],
['Thumb rules','Straight run before pump suction','≈5 D after an elbow','Even flow into the impeller.','Uneven flow, vibration and lower pump efficiency.','Pump vendor and HI 9.6.6 guidance'],
['Thumb rules','Smallest branch size','¾″ or 1″ minimum (per spec)','Small branches survive vibration and knocks.','Thin small-bore branches crack from vibration or get bent.','Common piping specs']
];
const FREE=3;
const ic={ok:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',bad:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'};
let cat='All',show='both',q='';
try{const c=localStorage.getItem('pr_lsr_cat');if(c&&(c==='All'||G.includes(c)))cat=c;}catch(e){}
const isPro=()=>!!(PRO&&PRO.active());
function card(r,i){const [g,t,v,ok,bad,src]=r,lock=i>=FREE&&!isPro();
 if(lock)return `<article class="lsr-c"><h3>${esc(t)}<span class="lsr-pro">PRO</span></h3><div class="lsr-lock"><p>The value and what happens if it is ignored are in Pipe Ref Pro.</p><button type="button" data-unlock>Unlock with Pro</button></div></article>`;
 return `<article class="lsr-c"><h3>${esc(t)}</h3><div class="lsr-v">${esc(v)}</div>
 <div class="lsr-b ok">${ic.ok}<div><b>If followed</b>${esc(ok)}</div></div>
 <div class="lsr-b bad">${ic.bad}<div><b>If ignored</b>${esc(bad)}</div></div>
 <div class="lsr-src">Basis: ${esc(src)}</div></article>`;}
function render(){
 const y=scrollY,ql=q.toLowerCase();
 let n=0;const out=G.filter(g=>cat==='All'||g===cat).map(g=>{
  const rs=R.filter(r=>r[0]===g).map((r,i)=>[r,i]).filter(([r,i])=>!ql||(i<FREE||isPro()?r.slice(1,6).join(' '):r[1]).toLowerCase().includes(ql));
  n+=rs.length;if(!rs.length)return '';
  const tot=R.filter(r=>r[0]===g).length;
  return `<h2 class="lsr-g">${esc(g)}<small>${tot} rules${isPro()?'':`, ${FREE} free`}</small></h2><div class="lsr-grid">${rs.map(([r,i])=>card(r,i)).join('')}</div>`;}).join('');
 P.innerHTML=`<div class="phead"><div><h1>Layout &amp; safety rules</h1><p>Spacing, pipe rack, supports, access, safety, HSE, tank and thumb rules for plant and piping layout. Each rule shows what you gain by following it, in green, and what can go wrong if you don't, in red.</p></div></div>
 <div class="lsr-note"><b>Note:</b> these values may change as per project and code editions. Always check your project spec and the latest edition of the code.</div>
 <div class="lsr-bar"><div class="lsr-chips" role="group" aria-label="Rule groups">${['All',...G].map(c=>`<button type="button" data-c="${esc(c)}" aria-pressed="${c===cat}">${esc(c)}</button>`).join('')}</div>
 <input class="lsr-q" id="lsrQ" type="search" placeholder="Search rules, e.g. heater, PSV, ladder" aria-label="Search rules" value="${esc(q)}">
 <div class="lsr-seg" role="group" aria-label="Show outcomes">${[['both','Both'],['ok','If followed'],['bad','If ignored']].map(([k,l])=>`<button type="button" data-s="${k}" aria-pressed="${k===show}">${l}</button>`).join('')}</div></div>
 <div class="lsr-cnt">${n} rule${n===1?'':'s'} shown. Values may change as per project and code editions.</div>
 <div class="${show==='ok'?'hide-bad':show==='bad'?'hide-ok':''}">${out||'<p class="lsr-empty">No rule matches. Try another word or pick All.</p>'}</div>
 <p class="lsr-foot">Typical values for learning and first-pass layout. They come from OISD-118, API, ASME, NFPA, OSHA, ANSI and common EPC practice, and they change between projects, clients and code editions. Your project specification and the current code always govern. Found a value that differs on your project? <a href="contact.html">Tell us</a>.</p>`;
 const qi=P.querySelector('#lsrQ');if(document.activeElement&&document.activeElement.id==='lsrQ'){}
 scrollTo(0,y);
}
P.addEventListener('click',e=>{
 const c=e.target.closest('[data-c]');if(c){cat=c.dataset.c;try{localStorage.setItem('pr_lsr_cat',cat);}catch(x){}render();return;}
 const s=e.target.closest('[data-s]');if(s){show=s.dataset.s;render();return;}
 if(e.target.closest('[data-unlock]')){if(PRO)PRO.gate('Layout & safety rules');else if(window.openProSheet)window.openProSheet({title:'Layout & safety rules'});}
});
P.addEventListener('input',e=>{if(e.target.id!=='lsrQ')return;q=e.target.value;const pos=e.target.selectionStart;render();const n=P.querySelector('#lsrQ');n.focus();try{n.setSelectionRange(pos,pos);}catch(x){}});
window.renderLSR=render;
render();
})();
