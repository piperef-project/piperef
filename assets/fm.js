/* Flow meters page: 11 meter types (differential pressure and inline electronic) with preliminary layout dimensions.
   Standard values where a standard fixes them (ASME B16.36, ISO 13359, ISO 5167-2/3/4, EN 12261, ASME B16.5 / B16.47 Series A);
   otherwise a safe-side envelope, rounded up, with the working shown. Straight runs from ISO 5167 tables and typical vendor guidance.
   Globals from app.js: U, SEL, setSel, store, seg, bindSeg, tbl, DN, FL, flRow, RF, PIPEMAP. window.B1647 from b1647.js. */
(function(){
const P=document.getElementById('p-fm');if(!P)return;
const V='20261211a';
if(!window.B1647){P.innerHTML='<p class="note">Loading flange data…</p>';import('./b1647.js?v='+V).then(()=>start()).catch(()=>start());return;}
start();
function start(){
if(!document.getElementById('fm-css')){const st=document.createElement('style');st.id='fm-css';st.textContent=`
#p-fm .ctrls{margin:16px 0 14px}
#p-fm .ctrls select{height:36px;border:1px solid var(--rule-strong);border-radius:var(--r);padding:0 30px 0 10px;font:inherit;font-size:14px;background:var(--sheet);color:var(--ink);min-width:120px;max-width:100%}
#p-fm .fm-box{border:1px solid var(--rule);border-radius:14px;overflow:hidden;background:var(--sheet)}
#p-fm .fm-views{display:grid;grid-template-columns:1.25fr 1fr;background:#F7F9FC;background-image:linear-gradient(rgba(24,73,169,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(24,73,169,.05) 1px,transparent 1px);background-size:20px 20px}
#p-fm .fm-views figure{margin:0;padding:12px 14px 6px;min-width:0}
#p-fm .fm-views figure+figure{border-left:1px dashed #C9D3DF}
#p-fm .fm-views figcaption,#p-fm .fm-run figcaption{font-size:12.5px;font-weight:600;color:#3A4A5E;margin:0 0 2px 4px}
#p-fm .fm-run{margin:0;padding:10px 14px 8px;border-top:1px dashed #C9D3DF;background:#F7F9FC}
#p-fm .fm-sum{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;padding:14px 20px;border-top:1px solid var(--rule);font-size:13.5px;color:var(--ink-2)}
#p-fm .fm-sum b{color:var(--ink);font-size:15px}
#p-fm .fm-out{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px;margin-top:16px;align-items:start}
#p-fm .fm-out td:nth-child(2),#p-fm .fm-out th:nth-child(2){text-align:left;white-space:normal}
#p-fm .fm-side{border:1px solid var(--rule);border-radius:12px;background:var(--sheet);padding:16px 18px}
#p-fm .fm-side h3{font-size:14px;margin:0 0 6px}
#p-fm .fm-side p{margin:0 0 12px;font-size:13.5px;line-height:1.55;color:var(--ink-2)}
#p-fm .fm-side ul{margin:0 0 12px;padding-left:18px;font-size:13.5px;line-height:1.5;color:var(--ink-2)}
#p-fm .fm-side li+li{margin-top:4px}
#p-fm .fm-src{margin:4px 0 0;font-size:12.5px;color:var(--muted)}
#p-fm .fm-src a{color:var(--muted)}
#p-fm .fm-calc{margin-top:16px;border:1px solid var(--rule);border-radius:10px;padding:10px 14px;background:var(--sheet)}
#p-fm .fm-calc summary{cursor:pointer;font-weight:600;font-size:14px}
#p-fm .fm-calc table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}
#p-fm .fm-calc th{text-align:left;vertical-align:top;padding:6px 10px 6px 0;white-space:nowrap;width:1%}
#p-fm .fm-calc td{padding:6px 0;border-top:1px solid var(--rule);line-height:1.45}
#p-fm .fm-calc tr:first-child td{border-top:0}
#p-fm .fm-calc p{margin:8px 0 0;font-size:12.5px;color:var(--muted)}
#p-fm .tg{font-size:11.5px;font-weight:600;padding:1px 6px;border-radius:6px;white-space:nowrap}
#p-fm .tg.s{background:rgba(24,73,169,.1);color:#1849A9}#p-fm .tg.r{background:rgba(70,90,110,.12);color:#3A4A5E}#p-fm .tg.e{background:rgba(183,121,31,.12);color:#8A5A12}
[data-theme=dark] #p-fm .tg.s{color:#9DBBF2}[data-theme=dark] #p-fm .tg.r{color:#C3CDD8}[data-theme=dark] #p-fm .tg.e{color:#F2C46D}
#p-fm .fm-warn{margin:-4px 0 12px;padding:9px 12px;border-radius:10px;background:rgba(183,121,31,.1);color:#8A5A12;font-size:13px;line-height:1.5}
[data-theme=dark] #p-fm .fm-warn{color:#F2C46D;background:rgba(242,196,109,.1)}
.fm-svg{display:block;width:100%;height:auto;font-family:inherit}
.fm-svg text{font-family:inherit}
#p-fm .fm-front{margin:0;padding:12px 14px 4px;background:#F7F9FC;background-image:linear-gradient(rgba(24,73,169,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(24,73,169,.05) 1px,transparent 1px);background-size:20px 20px;border-bottom:1px dashed #C9D3DF}
#p-fm .fm-front figcaption{font-size:12.5px;font-weight:600;color:#3A4A5E;margin:0 0 2px 4px}
#p-fm .fm-views{grid-template-columns:1fr 1fr}
.d2 .d2-cl{stroke:#7A8797;stroke-width:.8;stroke-dasharray:14 3 2 3;fill:none}
.d2 .d2-dim{stroke:#1849A9;stroke-width:1;fill:none}.d2 .d2-ah{fill:#1849A9}
.d2 .d2-ext{stroke:#7A8797;stroke-width:.7;fill:none}
.d2 .d2-t{fill:#1849A9;font-family:var(--f-mono,ui-monospace,monospace);font-size:12px;font-weight:600}
.d2 .d2-tm{fill:#3A4A5E;font-size:10.5px}
.d2 .d2-lbg{fill:#F7F9FC;opacity:.92}
.d2 .d2-ld{stroke:#1849A9;stroke-width:.8;fill:none}.d2 .d2-dot{fill:#1849A9}
.d2 .d2-out{fill:#FFFFFF;stroke:#1F2933;stroke-width:1.1;stroke-linejoin:round}
.d2 .d2-body{fill:#EAF0F7;stroke:#1F2933;stroke-width:1.1}
.d2 .d2-in{fill:#F7F9FC;stroke:#1F2933;stroke-width:1}
.d2 .d2-rf{fill:none;stroke:#1F2933;stroke-width:.9}
.d2 .d2-hole{fill:#F7F9FC;stroke:#1F2933;stroke-width:.9}
.d2 .d2-holecut{fill:#F7F9FC;stroke:#1F2933;stroke-width:.7}
.d2 .d2-cut{stroke:#1F2933;stroke-width:1.1;stroke-linejoin:round}
.d2 .d2-hbg{fill:#FFFFFF}.d2 .d2-hbg2{fill:#FBF3DC}.d2 .d2-hl{stroke:#6B7785;stroke-width:.7}
.d2 .d2-gsk{fill:#3A4650;stroke:#1F2933;stroke-width:.5}
.d2 .d2-plate{fill:#FBF3DC;stroke:#1F2933;stroke-width:1}
.d2 .d2-hid,.d2 .d2-hidr,.d2 .d2-hidc{stroke:#4A5563;stroke-width:.8;stroke-dasharray:4 3;fill:none}
.d2 .d2-brk{fill:none;stroke:#1F2933;stroke-width:.9}
.d2 .d2-weld{fill:#1F2933}
.d2 .d2-stud,.d2 .d2-nut{fill:#FFFFFF;stroke:#1F2933;stroke-width:.8}
.d2 .d2-studh,.d2 .d2-nuth{fill:none;stroke:#4A5563;stroke-width:.7;stroke-dasharray:3 2}
.d2 .d2-tube{fill:none;stroke:#1F2933;stroke-width:1.6}
.d2 .d2-liner{stroke:#1F7A4D;stroke-width:2.4;fill:none}
.d2 .d2-flow{stroke:#1F7A4D;stroke-width:1.6;fill:none}
.fm-svg .cl{stroke:#7A8797;stroke-width:.9;stroke-dasharray:16 4 2 4;fill:none}
.fm-svg .ct{fill:#7A8797;font-size:10px}
.fm-svg .ex{stroke:#1849A9;stroke-width:.7;fill:none;opacity:.55}
.fm-svg .dl{stroke:#1849A9;stroke-width:1.1;fill:none}
.fm-svg .dh{fill:#1849A9}
.fm-svg .dt{fill:#1849A9;font-size:13.5px;font-weight:650;paint-order:stroke;stroke:#F7F9FC;stroke-width:5px}
.fm-svg .dv{fill:#0B1F3A;font-weight:600}
.fm-svg .nt{fill:#3A4A5E;font-size:10.5px;paint-order:stroke;stroke:#F7F9FC;stroke-width:4px}
.fm-svg .hd{stroke:#39434E;stroke-width:.9;stroke-dasharray:5 3;fill:none}
.fm-svg .ld{stroke:#7A8797;stroke-width:.8;fill:none}
.fm-svg .clr{fill:rgba(24,73,169,.06);stroke:#1849A9;stroke-width:.8;stroke-dasharray:4 3}
@media (max-width:900px){#p-fm .fm-out{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){#p-fm .fm-views{grid-template-columns:1fr}#p-fm .fm-views figure+figure{border-left:0;border-top:1px dashed #C9D3DF}}
`;document.head.appendChild(st);}

/* ------------------------------------------------------------ helpers */
const NUM=n=>String(n).split('-').reduce((a,x)=>a+(x.includes('/')?x.split('/')[0]/x.split('/')[1]:+x),0);
const up=(x,s)=>{const v=Math.ceil(x/s-1e-9)*s;return v===0?0:v;},q=x=>Math.round(x*10)/10;
const DNm=n=>DN[n]||Math.round(NUM(n)*25);
function fl(n,c){ /* flange O, tf, Y (length through hub), R (raised face dia), all mm */
 if(NUM(n)<=24){const r=flRow(c,n);if(!r)return null;return {O:r.O*25.4,tf:r.tf*25.4,Y:r.Y*25.4,R:(RF[n]||r.O*.6)*25.4,BC:r.BC*25.4,src:'b165'};}
 const D=window.B1647;const r=D&&D.A&&D.A[c]&&D.A[c].find(x=>x[0]===+n);if(!r)return null;
 return {O:r[1]*25.4,tf:r[2]*25.4,Y:r[6]*25.4,R:r[4]*25.4,BC:r[7]*25.4,src:'b1647'};}
function pipe(n){const p=PIPEMAP[n];if(!p)return null;const sc=p[2],k=sc.STD!=null?'STD':sc['40']!=null?'40':Object.keys(sc)[0];const od=p[1]*25.4,wt=sc[k]*25.4;return {od,wt,id:od-2*wt,sch:k};}
/* growth of the face-to-face with rating: the meter flanges get longer hubs; Class 600 Y excludes the 7 mm raised face, so both faces add 7 */
function dY(n,c,base='150'){const a=fl(n,c),b=fl(n,base);if(!a||!b)return 0;return 2*(a.Y-b.Y)+(c==='600'&&base!=='600'?12.8:0);}
const dYtxt=(n,c,base='150')=>{const a=fl(n,c),b=fl(n,base);return `2 × (Y${c} − Y${base}) ${c==='600'&&base!=='600'?'+ 2 × 6.4 raised face ':''}= 2 × (${q(a.Y)} − ${q(b.Y)})${c==='600'&&base!=='600'?' + 12.8':''} = ${q(dY(n,c,base))}`;};

/* ------------------------------------------------------------ published data */
/* ASME B16.36 welding neck orifice flanges, mm: [O, T min, H length through hub] */
const B36={
 '300':{'1':[125,36.6,81],'1-1/2':[155,36.6,84],'2':[165,36.6,84],'2-1/2':[190,36.6,87],'3':[210,36.6,87],'4':[255,36.6,90],'6':[320,36.6,98],'8':[380,39.7,110],'10':[445,46.1,116],'12':[520,49.3,129],'14':[585,52.4,141],'16':[650,55.6,144],'18':[710,58.8,157],'20':[775,62.0,160],'24':[915,68.3,167]},
 '600':{'1':[125,36.6,81],'1-1/2':[155,36.6,84],'2':[165,36.6,84],'2-1/2':[190,36.6,87],'3':[210,36.6,87],'4':[275,38.1,102],'6':[355,47.7,117],'8':[420,55.6,133],'10':[510,63.5,152],'12':[560,66.7,156],'14':[605,69.9,165],'16':[685,76.2,178],'18':[745,82.6,184],'20':[815,88.9,190],'24':[940,101.6,203]}};
/* ISO 13359 flanged electromagnetic flowmeter overall length L, mm, DN15–DN400 */
const ISO13359={'1/2':200,'3/4':200,'1':200,'1-1/2':200,'2':200,'2-1/2':200,'3':200,'4':250,'5':250,'6':300,'8':350,'10':450,'12':500,'14':550,'16':600};
/* Rosemount 8800D vortex, flanged, face-to-face A, mm [Class 150, 300, 600] */
const R8800={'1/2':[173,183,196],'1':[191,203,216],'1-1/2':[208,221,236],'2':[234,246,267]};
/* Micro Motion ELITE (CMF) sensors, ASME B16.5 WN RF, face-to-face A, mm [Class 150, 300, 600, model] (largest model offered for the line size) */
const CMF={'1/2':[202,211,224,'CMF050'],'1':[235,248,260,'CMF100'],'1-1/2':[581,594,606,'CMF200'],'3':[856,875,894,'CMF300'],'4':[1021,1041,1084,'CMF400'],'6':[1087,1107,1157,'CMFHC2'],'8':[1111,1131,1187,'CMFHC3'],'10':[1213,1244,1327,'CMFHC4'],'12':[1238,1270,1333,'CMFHC4']};
/* McCrometer VM V-Cone, flanged Class 150 / 300, overall length L, mm */
const VMC={'2':305,'3':356,'4':406,'6':559,'8':660,'10':711,'12':762,'14':762,'16':762,'18':813,'20':914,'24':1219};

const DOC={
 b1636:['ASME B16.36 orifice flanges (wermac tables)','https://wermac.org/flanges/dimensions_rf-orifice-welding-neck-flanges_class-300.html'],
 b165:['ASME B16.5 flanges','flanges.html'],b1647:['ASME B16.47 Series A','large-flanges.html'],
 iso5167:['ISO 5167-2/-3/-4 (straight lengths and geometry)','straight-runs.html'],
 iso13359:['ISO 13359:1998 magmeter lengths','https://standards.iteh.ai/catalog/standards/iso/77c96e1a-adf1-4d29-9b41-7d5d19c27415/iso-13359-1998'],
 r8800:['Rosemount 8800D vortex data sheet','https://s1-live.emerson.com/documents/automation/product-data-sheet-rosemount-8800d-vortex-flowmeter-en-73468.pdf'],
 cmf:['Micro Motion ELITE data sheet','https://s1-live.emerson.com/documents/automation/technical-data-sheet-micro-motion-elite-coriolis-flow-density-meters-en-64390.pdf'],
 vcone:['McCrometer VM V-Cone spec sheet','https://www.crossco.com/wp-content/uploads/2020/02/vm-v-cone-spec-sheet.pdf'],
 en12261:['EN 12261 turbine gas meters','https://standards.iteh.ai/catalog/standards/cen/e09b6fc5-ef71-4e78-a06a-a85348cc6822/en-12261-2024'],
 sr:['Pipe Ref straight runs','straight-runs.html']};

/* straight lengths. ISO 5167-2:2003 Table 3 (orifice), ISO 5167-4:2003 Table 1 (Venturi); others typical vendor guidance (multiples of D) */
const BETA=[0.20,0.40,0.50,0.60,0.67,0.75];
const FT=[
 ['b1','Single 90° bend',[6,16,22,42,44,44]],
 ['s1','Two 90° bends, same plane, S-configuration, 30D ≥ S > 10D',[10,10,18,30,44,44]],
 ['s2','Two 90° bends, same plane, S ≤ 10D',[10,10,22,42,44,44]],
 ['p1','Two 90° bends, perpendicular planes, 30D ≥ S ≥ 5D',[19,44,44,44,44,44]],
 ['p2','Two 90° bends, perpendicular planes, S < 5D',[34,50,75,65,60,75]],
 ['tee','Single 90° tee',[3,9,19,29,36,44]],
 ['b45','Single 45° bend',[7,30,30,30,44,44]],
 ['red','Concentric reducer 2D to D',[5,5,8,9,12,13]],
 ['exp','Concentric expander 0.5D to D',[6,12,20,26,28,36]],
 ['vlv','Full bore ball or gate valve, fully open',[12,12,12,14,18,24]],
 ['abr','Abrupt symmetrical reduction',[30,30,30,30,30,30]]];
const DOWN=[4,6,6,7,7,8];
const VBETA=[0.30,0.40,0.50,0.60,0.70,0.75];
const VFT=[
 ['b1','Single 90° bend',[8,8,9,10,14,16]],
 ['b2','Two or more 90° bends',[8,8,10,10,18,22]],
 ['r133','Reducer 1.33D to D',[4,4,4,4,4,4]],
 ['e067','Expander 0.67D to D',[4,4,5,6,7,7]],
 ['r3','Reducer 3D to D',[2.5,2.5,5.5,8.5,10.5,11.5]],
 ['e075','Expander 0.75D to D',[2.5,2.5,2.5,3.5,5.5,6.5]],
 ['vlv','Full bore ball or gate valve, fully open',[2.5,2.5,3.5,4.5,5.5,5.5]]];
const DIST=[['b1','Single 90° bend or tee'],['b2s','Two 90° bends, same plane'],['b2p','Two 90° bends, different planes'],['red','Concentric reducer'],['exp','Concentric expander'],['vlv','Full bore valve, fully open'],['cv','Control valve or partly open valve'],['pump','Pump discharge']];
const RUN={
 mag:[{b1:5,b2s:5,b2p:5,red:5,exp:5,vlv:5,cv:10,pump:10},2],
 vortex:[{b1:20,b2s:25,b2p:40,red:15,exp:20,vlv:20,cv:50,pump:25},5],
 turbine:[{b1:20,b2s:20,b2p:25,red:20,exp:20,vlv:20,cv:30,pump:25},5],
 us:[{b1:10,b2s:10,b2p:10,red:10,exp:10,vlv:10,cv:20,pump:10},3],
 annubar:[{b1:10,b2s:11,b2p:16,red:8,exp:18,vlv:10,cv:24,pump:16},4],
 vcone:[{b1:3,b2s:3,b2p:3,red:3,exp:3,vlv:3,cv:3,pump:3},1],
 wedge:[{b1:10,b2s:15,b2p:20,red:10,exp:15,vlv:10,cv:20,pump:15},5],
 coriolis:[{b1:0,b2s:0,b2p:0,red:0,exp:0,vlv:0,cv:0,pump:0},0]};

/* ------------------------------------------------------------ size ranges */
const SZ_ALL=['1/2','3/4','1','1-1/2','2','2-1/2','3','4','6','8','10','12','14','16','18','20','24','26','28','30','32','34','36','38','40','42','44','46','48'];
const rng=(a,b)=>SZ_ALL.filter(n=>NUM(n)>=NUM(a)&&NUM(n)<=NUM(b));

/* ------------------------------------------------------------ the meter types */
const DP_TXM=(fo)=>({v:up(fo+450,50),w:`0.5 × ØF + 450 (tap nipples and root valves 150, 5-valve manifold 100, DP transmitter 200) = ${q(fo)} + 450 = ${q(fo+450)} → <b>${up(fo+450,50)}</b> (up to 50)`});
const T={};
T.orifice={n:'Orifice plate',cat:'dp',std:'ASME B16.36 / ISO 5167-2',ends:[['fl','Orifice flanges (WN)']],cls:['150','300','600'],sizes:Object.keys(B36['300']),beta:BETA,run:'iso2',
 desc:'A thin plate with a bored hole, held between a pair of B16.36 welding neck orifice flanges. Pressure taps are drilled through the flange rims, 1 inch either side of the plate.',
 tips:['Gas: taps on top or at 45° up, transmitter above. Liquid and steam: taps at the side or 45° down, transmitter below.','Leave room to spread the flanges with jack screws and lift the plate out.','Keep the run horizontal where possible; vents and drains in the plate for wet gas or dirty liquid.'],
 get(n,c,o){const cf=c==='150'?'300':c,[O,Tk,H]=B36[cf][n],p=pipe(n),rf=cf==='600'&&NUM(n)>=4?12.8:0,E=NUM(n)<=6?3.2:NUM(n)<=16?6.4:9.5,L=up(2*H+rf+E+9,5),tx=DP_TXM(O/2),Rd=fl(n,cf).R,clr=up(Rd/2+150,50),d=o.beta*p.id;
  return {L:[L,'std'],'ØF':[O,'std'],H1:[tx.v,'safe'],H2:[q(O/2),'std'],W:[up(Math.max(O/2,150),10),'safe'],
   _x:[['Flange thickness T (each)',Tk,'std'],['Orifice bore d = β × D (for reference)',q(d),'calc'],['Clear space above the flanges to lift the plate out',clr,'safe'],['Horizontal taps: pipe CL to end of root valves',up(O/2+250,10),'safe']],
   _c:[['L',`2 × H + ${rf?'2 × 6.4 raised face + ':''}plate ${E} + 2 gaskets × 4.5 = 2 × ${H}${rf?' + 12.8':''} + ${E} + 9 = ${q(2*H+rf+E+9)} → <b>${L}</b> (up to 5)`],
    ['ØF, H2',`ASME B16.36 Class ${cf}, NPS ${n}: O = <b>${O}</b>; H2 = O ÷ 2 = <b>${q(O/2)}</b>${c==='150'?' (B16.36 starts at Class 300, so Class 150 lines use Class 300 orifice flanges)':''}`],
    ['H1',tx.w],['W',`Larger of 0.5 × ØF and 150 (transmitter body) → <b>${up(Math.max(O/2,150),10)}</b> (up to 10)`],
    ['Plate',`Lift-out clearance = half the plate (raised face Ø ${q(Rd)}) + 150 for the handle and hands = ${q(Rd/2+150)} → <b>${clr}</b> (up to 50)`]],
   src:['b1636','iso5167'],eff:cf};}};
T.venturi={n:'Venturi tube',cat:'dp',std:'ISO 5167-4 (classical)',ends:[['fl','Flanged'],['we','Weld ends']],cls:['150','300','600'],sizes:rng('2','48'),beta:VBETA,run:'iso4',
 desc:'Classical Venturi tube: inlet cylinder, 21° convergent, throat and a 7° to 15° divergent that recovers most of the pressure. Lower permanent loss than an orifice.',
 tips:['Long and heavy: support it on both sides, not on the transmitter tubing.','Pressure taps are on the inlet cylinder and the throat; reach to the transmitter from grade or a platform.','Fabricated tubes (above about DN 250) are made for β 0.40 to 0.70.'],
 get(n,c,o,end){const p=pipe(n),D=p.id,b=o.beta,d=b*D,Lc=(D-d)/2/Math.tan(10.5*Math.PI/180),Ld=(D-d)/2/Math.tan(3.5*Math.PI/180),Lw=D+Lc+d+Ld,f=fl(n,c);
  const fla=end!=='we',L=fla?up(Lw+2*f.Y+(c==='600'?12.8:0),10):up(Lw,10),tx=DP_TXM(fla?f.O/2:p.od/2);
  const r={L:[L,'calc'],H1:[tx.v,'safe'],H2:[q(fla?f.O/2:p.od/2),'std'],W:[up(Math.max(fla?f.O/2:p.od/2,150),10),'safe'],
   _x:[['Inlet cylinder (at least D)',up(D,5),'calc'],['Convergent, 21°',up(Lc,5),'calc'],['Throat d = β × D (length = d)',q(d),'calc'],['Divergent, 7° (longest allowed)',up(Ld,5),'calc']],
   _c:[['D, d',`Pipe ID (Sch ${p.sch}) D = ${q(D)}; throat d = β × D = ${b} × ${q(D)} = ${q(d)}`],
    ['Body',`D + (D − d) ÷ (2 tan 10.5°) + d + (D − d) ÷ (2 tan 3.5°) = ${q(D)} + ${q(Lc)} + ${q(d)} + ${q(Ld)} = ${q(Lw)}`],
    ['L',fla?`Body + 2 × flange Y ${c==='600'?'+ 2 × 6.4 raised face ':''}= ${q(Lw)} + 2 × ${q(f.Y)}${c==='600'?' + 12.8':''} = ${q(Lw+2*f.Y+(c==='600'?12.8:0))} → <b>${L}</b> (up to 10). Safe side: the 7° divergent is the longest ISO 5167-4 allows and the flanges are added outside the inlet cylinder.`:`Body = ${q(Lw)} → <b>${L}</b> (up to 10), weld bevel to weld bevel`],
    ['H1',tx.w]],src:['iso5167',fla?f.src:'b165']};
  if(fla)r['ØF']=[q(f.O),'std'];else r['ØP']=[q(p.od),'std'];
  if(NUM(n)>10&&b>0.7)r._warn='Fabricated Venturi tubes (about DN 250 and up) are limited to β 0.40 to 0.70 in ISO 5167-4. Pick β 0.70 or less.';
  return r;}};
T.nozzle={n:'Flow nozzle',cat:'dp',std:'ISO 5167-3 (ISA 1932)',ends:[['fl','Between flanges']],cls:['150','300','600'],sizes:rng('2','20'),beta:BETA.filter(x=>x>=0.3),run:'iso3',
 desc:'ISA 1932 nozzle held between a pair of welding neck flanges on a carrier ring with corner taps. Common on steam and high-velocity water.',
 tips:['The nozzle sticks out about 0.6 d into the downstream flange: keep that flange and pipe straight and free of branches.','Taps at the side for steam and liquid, with the transmitter below; on top for gas.','Weld-in nozzles (in a spool) avoid the flange joint at high temperature.'],
 get(n,c,o){const p=pipe(n),f=fl(n,c),D=p.id,d=o.beta*D,ring=up(0.1*D+10,5),L=up(2*f.Y+(c==='600'?12.8:0)+ring+9,5),tx=DP_TXM(f.O/2);
  return {L:[L,'safe'],'ØF':[q(f.O),'std'],H1:[tx.v,'safe'],H2:[q(f.O/2),'std'],W:[up(Math.max(f.O/2,150),10),'safe'],
   _x:[['Throat d = β × D',q(d),'calc'],['Nozzle reach into the downstream flange (about 0.604 d)',up(0.6041*d,5),'calc'],['Carrier ring thickness allowance',ring,'safe']],
   _c:[['Ring',`Carrier ring with corner taps, allowance 0.1 × D + 10 = 0.1 × ${q(D)} + 10 = ${q(0.1*D+10)} → <b>${ring}</b> (up to 5)`],
    ['L',`2 × flange Y ${c==='600'?'+ 2 × 6.4 raised face ':''}+ ring + 2 gaskets × 4.5 = 2 × ${q(f.Y)}${c==='600'?' + 12.8':''} + ${ring} + 9 = ${q(2*f.Y+(c==='600'?12.8:0)+ring+9)} → <b>${L}</b> (up to 5), weld end to weld end of the flange pair`],
    ['H1',tx.w]],src:['iso5167',f.src]};}};
T.vcone={n:'V-cone',cat:'dp',std:'Vendor (McCrometer type)',ends:[['fl','Flanged']],cls:['150','300','600'],sizes:rng('1/2','24'),beta:null,run:'vcone',
 desc:'A cone held on the centreline of a meter tube. Flow is measured from the pressure before the cone and at its downstream face. Needs very short straight runs.',
 tips:['About 0 to 3 D upstream and 0 to 1 D downstream: good where space is tight.','Transmitter on top for gas, below for liquid and steam.','The cone is welded in: the whole tube comes out for inspection.'],
 get(n,c){const ref=VMC[n]||VMC[SZ_ALL.find(x=>NUM(x)>=Math.max(2,NUM(n))&&VMC[x])],f=fl(n,c),g=c==='600'?dY(n,'600','300'):0,L=up(1.1*ref+g,50),tx=DP_TXM(f.O/2);
  return {L:[L,'safe'],'ØF':[q(f.O),'std'],H1:[tx.v,'safe'],H2:[q(f.O/2),'std'],W:[up(Math.max(f.O/2,150),10),'safe'],_x:[],
   _c:[['L',`Reference McCrometer VM length ${VMC[n]?`NPS ${n}`:`(next larger listed size, NPS ${SZ_ALL.find(x=>NUM(x)>=Math.max(2,NUM(n))&&VMC[x])})`} = ${ref}; × 1.1${g?` + Class 600 hub growth ${dYtxt(n,'600','300')}`:''} = ${q(1.1*ref+g)} → <b>${L}</b> (up to 50)`],['H1',tx.w]],src:['vcone',f.src]};}};
T.wedge={n:'Wedge',cat:'dp',std:'ISO 5167-6 / vendor',ends:[['fl','Flanged']],cls:['150','300','600'],sizes:rng('1','24'),beta:null,run:'wedge',
 desc:'A V-shaped wedge across the top of the meter tube. No sharp edge to wear, so it suits slurries, viscous and dirty liquids. Often with remote diaphragm seals.',
 tips:['Remote seals on both taps for plugging or hot service: room for capillaries to the transmitter.','Can measure both directions (symmetrical wedge).','Mount the tube so solids do not settle at the wedge.'],
 get(n,c){const p=pipe(n),f=fl(n,c),Dn=DNm(n),g=dY(n,c),base=Math.max(450,5*Dn),L=up(base+g,50),tx=DP_TXM(f.O/2);
  return {L:[L,'safe'],'ØF':[q(f.O),'std'],H1:[tx.v,'safe'],H2:[q(f.O/2),'std'],W:[up(Math.max(f.O/2,150),10),'safe'],_x:[],
   _c:[['L',`Larger of 450 and 5 × DN = 5 × ${Dn} = ${5*Dn} → ${base}${g?`; + rating growth ${dYtxt(n,c)}`:''} = ${q(base+g)} → <b>${L}</b> (up to 50)`],['H1',tx.w]],src:[f.src]};}};
T.annubar={n:'Averaging pitot (Annubar type)',cat:'dp',std:'Vendor',ends:[['ins','Insertion, flanged branch']],cls:['150','300','600'],sizes:rng('2','48'),beta:null,run:'annubar',
 desc:'A multi-port sensor bar inserted through a branch across the full pipe. Very low pressure loss and cheap to fit in big lines. The rating is that of the mounting flange.',
 tips:['Leave headroom above the head to pull the sensor out.','Opposite-side support on large or high-velocity lines: keep the bottom of the pipe clear.','Mount in the horizontal plane or vertically down for liquids, vertically up for gas.'],
 get(n,c){const p=pipe(n),R=p.od/2,h1=up(R+600,50),h2=up(R+150,10),pull=up(p.od+300,50);
  return {'ØP':[q(p.od),'std'],H1:[h1,'safe'],H2:[h2,'safe'],W:[up(Math.max(R,150),10),'safe'],
   _x:[['Mounting branch','1-1/2" to 2" Class '+c+' flanged (by vendor)','txt'],['Headroom above H1 to withdraw the sensor bar',pull,'safe']],
   _c:[['H1',`0.5 × pipe OD + 600 (branch 150, isolation valve or Flange-Lok 200, head, manifold and transmitter 250) = ${q(R)} + 600 = ${q(R+600)} → <b>${h1}</b> (up to 50)`],
    ['H2',`0.5 × pipe OD + 150 for the opposite-side support = ${q(R)} + 150 → <b>${h2}</b> (up to 10)`],
    ['Withdrawal',`Sensor bar length ≈ pipe OD + 300 = ${q(p.od)} + 300 → <b>${pull}</b> (up to 50)`]],src:['b165']};}};
T.mag={n:'Electromagnetic (mag)',cat:'el',std:'ISO 13359',ends:[['fl','Flanged'],['wf','Wafer']],cls:['150','300','600'],sizes:rng('1/2','48'),wsizes:rng('1/2','8'),run:'mag',
 desc:'Coils make a magnetic field across a lined tube; conductive liquid flowing through it makes a voltage at the electrodes. No moving parts and no pressure loss.',
 tips:['The pipe must run full: vertical upflow is best, never at a high point.','Electrodes horizontal (meter axis level side to side).','Earthing rings or grounding electrodes on lined or plastic pipe.'],
 get(n,c,o,end){const f=fl(n,c),Dn=DNm(n);let L,fl_,cl;
  if(end==='wf'){L=up(80+0.6*Dn,10);fl_='safe';cl=`Wafer: 80 + 0.6 × DN = 80 + 0.6 × ${Dn} = ${q(80+0.6*Dn)} → <b>${L}</b> (up to 10). Wafer lengths vary widely by maker.`;}
  else if(ISO13359[n]){const b=ISO13359[n],g=c==='600'?dY(n,'600','300'):0;L=c==='600'?up(b+g,10):b;fl_=c==='600'?'safe':'std';cl=c==='600'?`ISO 13359 length ${b}; Class 600 bodies are longer: + ${dYtxt(n,'600','300')} = ${q(b+g)} → <b>${L}</b> (up to 10)`:`ISO 13359 overall length, DN ${Dn} = <b>${b}</b>`;}
  else{const b=Math.max(600,1.1*Dn),g=c!=='150'?dY(n,c):0;L=up(b+g,50);fl_='safe';cl=`Above DN 400 there is no ISO 13359 length. Larger of 600 and 1.1 × DN = ${q(b)}${g?`; + rating growth ${dYtxt(n,c)}`:''} → <b>${L}</b> (up to 50)`;}
  const fo=f.O/2,h1=up(fo+300,50);
  return {L:[L,fl_],'ØF':[q(f.O),'std'],H1:[h1,'safe'],H2:[up(fo,10),'safe'],W:[up(Math.max(fo,150),10),'safe'],_x:[],
   _c:[['L',cl],['H1',`0.5 × ØF + 300 (housing neck and transmitter head) = ${q(fo)} + 300 → <b>${h1}</b> (up to 50)`],['H2, W',`The coil housing is no bigger than the flange: 0.5 × ØF = ${q(fo)} → <b>${up(fo,10)}</b>; W at least 150`]],
   src:[end==='wf'?f.src:ISO13359[n]?'iso13359':f.src,f.src],ff:end==='wf'?'Mating line flange':null};}};
T.vortex={n:'Vortex',cat:'el',std:'Vendor',ends:[['fl','Flanged'],['wf','Wafer']],cls:['150','300','600'],sizes:rng('1/2','12'),wsizes:rng('1/2','8'),run:'vortex',
 desc:'A bluff body sheds vortices whose frequency is proportional to velocity. Good for steam, gas and clean liquids. Needs long straight runs.',
 tips:['Keep control valves downstream; long upstream runs (20 D or more).','Liquids: avoid high points so the meter runs full; for steam, mount the head to the side.','Vortex meters are often one size smaller than the line, with reducers.'],
 get(n,c,o,end){const f=fl(n,c),x=NUM(n),Dn=DNm(n);let L,fl_,cl;
  if(end==='wf'){L=up(60+0.4*Dn,10);fl_='safe';cl=`Wafer: 60 + 0.4 × DN = 60 + 0.4 × ${Dn} = ${q(60+0.4*Dn)} → <b>${L}</b> (up to 10)`;}
  else{const b=260+40*x,g=dY(n,c);L=up(b+g,10);fl_='safe';const r=R8800[n];cl=`260 + 40 × NPS = 260 + 40 × ${x} = ${q(b)}${g?`; + rating growth ${dYtxt(n,c)}`:''} = ${q(b+g)} → <b>${L}</b> (up to 10).${r?` Check: Rosemount 8800D, NPS ${n}, Class ${c} = ${r[['150','300','600'].indexOf(c)]}.`:''}`;}
  const fo=f.O/2,h1=up(Math.max(fo,80)+300,50);
  return {L:[L,fl_],'ØF':[q(f.O),'std'],H1:[h1,'safe'],H2:[q(fo),'std'],W:[up(Math.max(fo,150),10),'safe'],_x:[],
   _c:[['L',cl],['H1',`0.5 × ØF + 300 (neck and housing) = ${q(fo)} + 300 → <b>${h1}</b> (up to 50)`]],src:R8800[n]&&end!=='wf'?['r8800',f.src]:[f.src],ff:end==='wf'?'Mating line flange':null};}};
T.coriolis={n:'Coriolis',cat:'el',std:'Vendor',ends:[['fl','Flanged']],cls:['150','300','600'],sizes:rng('1/2','12'),run:'coriolis',
 desc:'Vibrating tubes twist in proportion to mass flow; the same tubes give density. Bent-tube sensors are long and deep; straight-tube ones are shorter but less sensitive.',
 tips:['No straight run needed, but support the pipe on both sides and keep it stress-free.','Liquids: tubes down (sensor below the pipe). Gas: tubes up. Slurry: vertical, flow upward.','Leave a block and bypass for zero checks without stopping the plant.'],
 get(n,c){const f=fl(n,c),i=['150','300','600'].indexOf(c),key=CMF[n]?n:SZ_ALL.find(x=>NUM(x)>=NUM(n)&&CMF[x]),r=CMF[key],ref=r[i],L=up(1.1*ref,50),h2=up(0.8*ref,50),fo=f.O/2,h1=up(fo+300,50);
  return {L:[L,'safe'],'ØF':[q(f.O),'std'],H1:[h1,'safe'],H2:[h2,'safe'],W:[up(Math.max(fo,0.2*ref,150),10),'safe'],_x:[],
   _c:[['L',`Micro Motion ${r[3]}${key!==n?` (next listed line size, NPS ${key})`:''}, Class ${c} = ${ref}; × 1.1 = ${q(1.1*ref)} → <b>${L}</b> (up to 50)`],
    ['H2',`Bent-tube loop below the pipe: 0.8 × ${ref} = ${q(0.8*ref)} → <b>${h2}</b> (up to 50)`],
    ['H1',`0.5 × ØF + 300 (transmitter on the case) = ${q(fo)} + 300 → <b>${h1}</b> (up to 50)`],['W',`Larger of 0.5 × ØF, 0.2 × ${ref} and 150 → <b>${up(Math.max(fo,0.2*ref,150),10)}</b>`]],src:['cmf',f.src]};}};
T.turbine={n:'Turbine',cat:'el',std:'EN 12261 / ISO 9951',ends:[['fl','Flanged']],cls:['150','300','600'],sizes:rng('1/2','24'),run:'turbine',
 desc:'A bladed rotor spins in proportion to velocity; a pickup counts the blades. Used for clean gas (custody transfer) and light liquids.',
 tips:['Strainer upstream for liquids; flow conditioner and 10 D for gas meters per AGA 7.','Keep the register or pickup on top and readable.','Mount horizontal unless the maker allows vertical.'],
 get(n,c){const f=fl(n,c),Dn=DNm(n),std=Dn>=50,L=std?3*Dn:200,fo=f.O/2,h1=up(fo+250,50);
  return {L:[L,std?'std':'safe'],'ØF':[q(f.O),'std'],H1:[h1,'safe'],H2:[q(fo),'std'],W:[up(Math.max(fo,150),10),'safe'],_x:[],
   _c:[['L',std?`EN 12261 overall length 3 × DN = 3 × ${Dn} = <b>${L}</b>`:`Below DN 50 EN 12261 has no length; allowance <b>200</b>`],['H1',`0.5 × ØF + 250 (register or preamplifier) = ${q(fo)} + 250 → <b>${h1}</b> (up to 50)`]],src:[std?'en12261':f.src,f.src]};}};
T.us={n:'Ultrasonic, in-line',cat:'el',std:'Vendor (AGA 9 / ISO 17089 meters)',ends:[['fl','Flanged']],cls:['150','300','600'],sizes:rng('2','36'),run:'us',
 desc:'Transducer pairs send sound pulses with and against the flow; the time difference gives velocity. Multipath meters are used for gas and liquid custody transfer.',
 tips:['Gas custody transfer: flow conditioner and about 10 D upstream, 3 to 5 D downstream (AGA 9).','Transducers stick out at the sides: keep them clear of supports and walkways.','No pressure loss; good for large lines.'],
 get(n,c){const f=fl(n,c),Dn=DNm(n),g=dY(n,c),b=Math.max(400,3.5*Dn),L=up(b+g,50),fo=f.O/2,p=pipe(n),w=up(Math.max(fo,p.od/2+250),10),h1=up(fo+300,50);
  return {L:[L,'safe'],'ØF':[q(f.O),'std'],H1:[h1,'safe'],H2:[q(fo),'std'],W:[w,'safe'],_x:[],
   _c:[['L',`Larger of 400 and 3.5 × DN (gas multipath meters are about 3 D) = ${q(b)}${g?`; + rating growth ${dYtxt(n,c)}`:''} → <b>${L}</b> (up to 50)`],
    ['W',`Transducer housings at the sides: 0.5 × pipe OD + 250 = ${q(p.od/2+250)}, at least 0.5 × ØF → <b>${w}</b> (up to 10)`],['H1',`0.5 × ØF + 300 (electronics on top) = ${q(fo)} + 300 → <b>${h1}</b> (up to 50)`]],src:[f.src]};}};
const CATS=[['dp','Differential pressure'],['el','Inline electronic']];
const KEYS={dp:['orifice','venturi','nozzle','vcone','wedge','annubar'],el:['mag','vortex','coriolis','turbine','us']};

/* ------------------------------------------------------------ drawings (2D, drawn to scale) */
let VALS={},NID=0;
const f1=n=>Math.round(n*10)/10;
/* run-strip dimension (fixed px drawing) */
function dim(x1,y1,x2,y2,label,lx,ly,anchor='middle'){
 const v=label in VALS?VALS[label]:null;
 return `<path class="d2-dim" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" marker-start="url(#fmA)" marker-end="url(#fmA)"/><text class="d2-t" x="${f1(lx)}" y="${f1(ly)}" text-anchor="${anchor}">${label}${v!=null?' '+v:''}</text>`;}
const ARROW=`<marker id="fmA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" class="d2-ah"/></marker>`;
const HATCH=id=>`<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" class="d2-hbg"/><line x1="0" y1="0" x2="0" y2="5" class="d2-hl"/></pattern><pattern id="${id}b" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="4" height="4" class="d2-hbg2"/><line x1="0" y1="0" x2="0" y2="4" class="d2-hl"/></pattern>`;

/* drawing context: mm → px. y is up from the pipe centreline. */
function Ctx(x0,x1,y0,y1,VW,maxH,ml,mr,mt,mb){
 const kx=(VW-ml-mr)/(x1-x0),ky=(maxH-mt-mb)/(y1-y0),k=Math.min(kx,ky);
 const VH=Math.round(mt+mb+(y1-y0)*k),ox=ml+((VW-ml-mr)-(x1-x0)*k)/2;
 const c={k,VW,VH,X:x=>+(ox+(x-x0)*k).toFixed(2),Y:y=>+(mt+(y1-y)*k).toFixed(2),s:[],id:'d'+(NID++)};
 c.add=t=>{c.s.push(t);return c;};
 c.poly=(pts,cls,ex='')=>c.add(`<polygon class="${cls}" points="${pts.map(([x,y])=>c.X(x)+','+c.Y(y)).join(' ')}"${ex}/>`);
 c.pl=(pts,cls)=>c.add(`<polyline class="${cls}" points="${pts.map(([x,y])=>c.X(x)+','+c.Y(y)).join(' ')}"/>`);
 c.ln=(xa,ya,xb,yb,cls)=>c.add(`<line class="${cls}" x1="${c.X(xa)}" y1="${c.Y(ya)}" x2="${c.X(xb)}" y2="${c.Y(yb)}"/>`);
 c.rect=(xa,ya,xb,yb,cls,rx=0)=>c.add(`<rect class="${cls}" x="${Math.min(c.X(xa),c.X(xb))}" y="${Math.min(c.Y(ya),c.Y(yb))}" width="${Math.abs(c.X(xb)-c.X(xa)).toFixed(2)}" height="${Math.abs(c.Y(yb)-c.Y(ya)).toFixed(2)}" rx="${rx*k}"/>`);
 c.hrect=(xa,ya,xb,yb,alt='')=>c.poly([[xa,ya],[xb,ya],[xb,yb],[xa,yb]],'d2-cut',` fill="url(#${c.id}h${alt})"`);
 c.circ=(x,y,r,cls)=>c.add(`<circle class="${cls}" cx="${c.X(x)}" cy="${c.Y(y)}" r="${Math.max(r*k,.6).toFixed(2)}"/>`);
 return c;}
const TW=s=>String(s).length*6.6+8;
function lab(x,y,s,anchor='middle'){const w=TW(s),bx=anchor==='middle'?x-w/2:anchor==='end'?x-w:x;return `<rect class="d2-lbg" x="${f1(bx)}" y="${f1(y-11)}" width="${f1(w)}" height="15" rx="2"/><text class="d2-t" x="${f1(anchor==='middle'?x:anchor==='end'?x-4:x+4)}" y="${f1(y)}" text-anchor="${anchor}">${s}</text>`;}
/* horizontal dimension between mm x positions, dim line at px y; extension lines from px yFrom */
function dH(c,xa,xb,y,s,yFa,yFb,row=0,pos='below'){const A=c.X(xa),B=c.X(xb),w=TW(s),narrow=B-A<w+4;let t=`<line class="d2-ext" x1="${A}" y1="${yFa}" x2="${A}" y2="${y+4}"/><line class="d2-ext" x1="${B}" y1="${yFb}" x2="${B}" y2="${y+4}"/><line class="d2-dim" x1="${A}" y1="${y}" x2="${B}" y2="${y}" marker-start="url(#fmA)" marker-end="url(#fmA)"/>`;
 if(!narrow)t+=lab((A+B)/2,y-4,s);else if(pos==='left')t+=`<line class="d2-ext" x1="${A-14}" y1="${y}" x2="${A}" y2="${y}"/>`+lab(A-14,y+4,s,'end');else if(pos==='right')t+=`<line class="d2-ext" x1="${B}" y1="${y}" x2="${B+14}" y2="${y}"/>`+lab(B+14,y+4,s,'start');else if(pos==='above')t+=`<line class="d2-ext" x1="${(A+B)/2}" y1="${y}" x2="${(A+B)/2}" y2="${y-10-row*15}"/>`+lab((A+B)/2,y-14-row*15,s);else t+=`<line class="d2-ext" x1="${(A+B)/2}" y1="${y}" x2="${(A+B)/2}" y2="${y+10+row*15}"/>`+lab((A+B)/2,y+22+row*15,s);return c.add(t);}
function dV(c,ya,yb,x,s,xF,side=1){const A=c.Y(ya),B=c.Y(yb);let t=`<line class="d2-ext" x1="${xF}" y1="${A}" x2="${x+side*4}" y2="${A}"/><line class="d2-ext" x1="${xF}" y1="${B}" x2="${x+side*4}" y2="${B}"/><line class="d2-dim" x1="${x}" y1="${A}" x2="${x}" y2="${B}" marker-start="url(#fmA)" marker-end="url(#fmA)"/>`;
 const m=(A+B)/2,w=TW(s);t+=Math.abs(B-A)>Math.min(w+4,60)?`<g transform="rotate(-90 ${f1(x)} ${f1(m)})">${lab(x,m-4,s)}</g>`:lab(x-6,Math.min(A,B)-10,s,'start');return c.add(t);}
function ldr(c,x,y,tx,ty,s,anchor='start'){return c.add(`<circle class="d2-dot" cx="${x}" cy="${y}" r="2"/><polyline class="d2-ld" points="${x},${y} ${tx},${ty} ${tx+(anchor==='end'?-8:8)},${ty}"/>`+lab(tx+(anchor==='end'?-8:8),ty+4,s,anchor));}
const svgWrap=(c,aria,extra='')=>`<svg class="fm-svg d2" viewBox="0 0 ${c.VW} ${c.VH}" role="img" aria-label="${aria}"><defs>${ARROW}${HATCH(c.id+'h')}</defs>${extra}${c.s.join('')}</svg>`;

/* flange data incl. bolting (mm) */
function flx(n,c){const f=fl(n,c);if(!f)return null;
 if(NUM(n)<=24){const r=flRow(c,n);f.n=r.n;f.bd=r.dv*25.4;f.hole=(r.dv+.125)*25.4;f.X=r.X*25.4;f.bdin=r.d;}
 else{const r=window.B1647.A[c].find(x=>x[0]===+n);f.n=r[8];f.hole=r[9]*25.4;f.bd=(r[9]-.125)*25.4;f.X=r[5]*25.4;f.bdin=String(+(r[9]-.125).toFixed(3));}
 f.incl=+c<=300;f.h=f.incl?1.6:6.4;return f;}
const GT=4.5;
function studL(F,grip){const tpi=F.bd<=25.4?({12.7:13,15.875:11,19.05:10,22.225:9,25.4:8})[+F.bd.toFixed(3)]||8:8,pitch=25.4/tpi,raw=grip+2*F.bd+2*3*pitch;return {v:up(raw,5),w:`grip ${q(grip)} + 2 nuts × ${q(F.bd)} + 2 × 3 threads × ${q(pitch)} = ${q(raw)}`};}
const bdTxt=F=>{const v=+F.bdin;const m={0.5:'1/2',0.625:'5/8',0.75:'3/4',0.875:'7/8',1:'1',1.125:'1-1/8',1.25:'1-1/4',1.375:'1-3/8',1.5:'1-1/2',1.625:'1-5/8',1.75:'1-3/4',1.875:'1-7/8',2:'2',2.25:'2-1/4',2.5:'2-1/2',2.75:'2-3/4',3:'3',3.25:'3-1/4',3.5:'3-1/2',3.75:'3-3/4',4:'4'};return (m[v]||String(F.bdin))+'"';};

/* geometry of the selected meter, in mm. rows = detail dimensions that also appear on the drawings */
function geo(k,n,c,o,end,d){
 const p=pipe(n),cf=k==='orifice'&&c==='150'?'300':c,F=flx(n,cf),D=p.id,g={k,n,c:cf,p,F,D,end,rows:[],tx:['orifice','venturi','nozzle','vcone','wedge','annubar'].includes(k)?'dp':'el',H1:d.H1[0],H2:d.H2[0],W:d.W[0]};
 const R=(key,label,v,tag,txt)=>g.rows.push([key,label,v,tag,txt]);
 if(k==='orifice'){const [O,T,H]=B36[cf][n],ex=!F.incl&&NUM(n)>=4,h=ex?6.4:1.6,E=NUM(n)<=6?3.2:NUM(n)<=16?6.4:9.5,dd=o.beta*D,e=Math.min(E,Math.max(.005*D,Math.min(.02*D,E))),pod=F.BC-F.hole;
  Object.assign(g,{O,T,H,h,ex,E,d:dd,e,pod,Lx:2*H+(ex?2*h:0)+E+2*GT});
  const st=studL(F,2*T+(ex?2*h:0)+E+2*GT);g.stud=st.v;
  R('T','Orifice flange thickness (B16.36 minimum)',T,'std');R('H','Length through hub, each orifice flange',H,'std');R('h',`Raised face height${ex?' (not included in T and H)':' (included in T and H)'}`,h,'std');
  R('E','Orifice plate thickness',E,'safe');R('e','Bore edge (land) thickness, 0.005D to 0.02D',q(e),'calc');R('α','Downstream bevel, when E > e','45°','txt');
  R('d','Orifice bore d = β × D',q(dd),'calc');R('ØPL','Plate outside diameter (fits inside the bolts) = BC − hole',q(pod),'calc');
  R('G','Gasket thickness, each (spiral wound, uncompressed)',GT,'safe');R('a','Flange tap centre from plate face (1 inch)',25.4,'std');R('TAP','Flange taps','1/2" NPT, 2 pairs at 180° or 1 pair','txt');
  R('ØR','Raised face diameter',q(F.R),'std');R('BC','Bolt circle',q(F.BC),'std');R('N','Bolting',`${F.n} × ${bdTxt(F)} studs, holes Ø${q(F.hole)}`,'txt');R('S','Stud length, 2 heavy nuts',st.v,'calc');
  g.studW=st.w;}
 else if(k==='nozzle'){const ring=up(0.1*D+10,5),dd=o.beta*D,st=studL(F,2*F.tf+(F.incl?0:2*F.h)+ring+2*GT);Object.assign(g,{ring,d:dd,reach:0.6041*dd,stud:st.v});
  R('tf','Flange thickness',q(F.tf),'std');R('Y','Length through hub, each flange',q(F.Y),'std');R('h','Raised face height',F.h,'std');
  R('RG','Carrier ring thickness',ring,'safe');R('d','Throat d = β × D',q(dd),'calc');R('r','Nozzle reach from the ring face (0.604 d)',up(.6041*dd,5),'calc');
  R('G','Gasket thickness, each',GT,'safe');R('ØR','Raised face diameter',q(F.R),'std');R('BC','Bolt circle',q(F.BC),'std');R('N','Bolting',`${F.n} × ${bdTxt(F)} studs, holes Ø${q(F.hole)}`,'txt');R('S','Stud length, 2 heavy nuts',st.v,'calc');g.studW=st.w;}
 else if(k==='venturi'){const dd=o.beta*D,Lc=(D-dd)/2/Math.tan(10.5*Math.PI/180),Ld=(D-dd)/2/Math.tan(3.5*Math.PI/180),fla=end!=='we';Object.assign(g,{d:dd,Lin:D,Lc,Lt:dd,Ld,fla,t:p.wt});
  if(fla){R('tf','Flange thickness',q(F.tf),'std');R('Y','Length through hub, each flange',q(F.Y),'std');}
  R('Li','Inlet cylinder (at least D)',up(D,5),'calc');R('Lc','Convergent, 21°',up(Lc,5),'calc');R('Lt','Throat length (= d)',up(dd,5),'calc');R('Ld','Divergent, 7°',up(Ld,5),'calc');
  R('d','Throat diameter d = β × D',q(dd),'calc');R('a1','Inlet taps, upstream of the convergent (0.5 D)',up(.5*D,5),'std');R('a2','Throat taps, from the throat start (0.5 d)',up(.5*dd,5),'std');R('t','Wall (pipe Sch '+p.sch+')',q(p.wt),'calc');
  if(fla){const st=studL(F,2*F.tf+(F.incl?0:2*F.h)+GT);g.stud=st.v;g.studW=st.w;R('ØR','Raised face diameter',q(F.R),'std');R('BC','Bolt circle',q(F.BC),'std');R('N','Bolting, each end',`${F.n} × ${bdTxt(F)} studs, holes Ø${q(F.hole)}`,'txt');R('S','Stud length to the mating flange',st.v,'calc');}}
 else if(k==='annubar'){const B=flx('2',c);Object.assign(g,{B});R('BR','Branch flange (NPS 2, typical)',`Class ${c}, Ø${q(B.O)} × ${q(B.tf)}`,'txt');R('PR','Sensor bar width (typical)','25 to 50','txt');}
 else{ /* vendor bodies between B16.5 / B16.47 meter flanges, or wafer between line flanges */
  const wf=end==='wf',Lm=d.L[0],grip=wf?2*F.tf+(F.incl?0:2*F.h)+Lm+2*GT:2*F.tf+(F.incl?0:2*F.h)+GT,st=studL(F,grip);g.stud=st.v;g.studW=st.w;g.wf=wf;g.L=Lm;
  R('tf',wf?'Line flange thickness':'Meter flange thickness (to ASME)',q(F.tf),'std');R('h','Raised face height',F.h,'std');R('G','Gasket thickness, each',GT,'safe');
  R('ØR','Raised face diameter',q(F.R),'std');R('BC','Bolt circle',q(F.BC),'std');R('N','Bolting',`${F.n} × ${bdTxt(F)} studs, holes Ø${q(F.hole)}`,'txt');
  R('S',wf?'Stud length through both line flanges and the wafer':'Stud length to the mating flange',st.v,'calc');
  if(wf)R('ØB','Wafer body OD (inside the bolts) = BC − hole − 6',q(F.BC-F.hole-6),'calc');
  if(k==='mag')R('LN','Liner','over the bore and the flange faces','txt');}
 return g;}

/* -------- front elevation */
const WN=(F,xf,dir,T,H,A,hx,ex)=>{ /* weld neck flange profile, face at xf, body toward dir (−1 left, +1 right); upper half, bore line at y=bore */
 const xb=xf+dir*((ex?hx:0)+T),xe=xf+dir*(H+(ex?hx:0)),xt=xe-dir*Math.min(Math.abs(xe-xb)*.2,A*.3);
 return {xb,xe,pts:(bore)=>[[xf,bore],[xf,F.R/2],[xf+dir*(ex?hx:0),F.R/2],[xf+dir*(ex?hx:0),F.O/2],[xb,F.O/2],[xb,F.X/2],[xt,A/2],[xe,A/2],[xe,bore]]};};
function frontSvg(g,d){
 const {k,p,F,D}=g,dp=g.tx==='dp',A=p.od;
 /* layout in mm */
 let x0,x1,parts=[];const S=Math.max(.6*A,80);
 const top=g.H1,bot=-g.H2;
 if(k==='annubar'){x0=-Math.max(2*A,500)/2;x1=-x0;}
 else{const Lv=g.Lx||d.L[0];const outF=['orifice','nozzle'].includes(k)||(k==='venturi'&&!g.fla)?0:(F.Y+GT);x0=-outF-S;x1=Lv+outF+S;}
 const c=Ctx(x0,x1,bot,top,720,560,86,118,24,96);const X=c.X,Y=c.Y,hid=c.id+'h';
 c.ln(x0-10/c.k,0,x1+10/c.k,0,'d2-cl');
 const pipeSeg=(xa,xb,sec=true)=>{c.rect(xa,-A/2,xb,0,'d2-out');c.rect(xa,0,xb,A/2,'d2-out');if(sec){c.add(`<rect x="${Math.min(X(xa),X(xb))}" y="${Y(A/2)}" width="${Math.abs(X(xb)-X(xa))}" height="${((A-D)/2*c.k).toFixed(2)}" fill="url(#${hid})" class="d2-cut"/>`);}c.ln(xa,-D/2,xb,-D/2,'d2-hid');if(!sec)c.ln(xa,D/2,xb,D/2,'d2-hid');};
 const brk=(x)=>c.add(`<path class="d2-brk" d="M${X(x)} ${Y(A/2)-2}q-6 ${(A/4*c.k).toFixed(1)} 0 ${(A/2*c.k).toFixed(1)}t0 ${(A/2*c.k).toFixed(1)}"/>`);
 const weld=(x)=>[1,-1].forEach(s=>c.add(`<path class="d2-weld" d="M${X(x)-4} ${Y(s*A/2)}L${X(x)} ${Y(s*A/2)-s*5}L${X(x)+4} ${Y(s*A/2)}Z"/>`));
 /* line flange (outside view) with face at xf facing dir */
 const lineFl=(xf,dir)=>{const w=WN(F,xf,dir,F.tf,F.Y,A,F.h,!F.incl);c.poly(w.pts(0),'d2-out');c.poly(w.pts(0).map(([x,y])=>[x,-y]),'d2-out');return w;};
 const studs=(xa,xb)=>{if(!c.sp)c.sp=[xa,xb];[-1,1].forEach(s=>{const y=s*F.BC/2;c.rect(xa,y-F.bd/2,xb,y+F.bd/2,s<0?'d2-stud':'d2-studh');[xa,xb].forEach((x,i)=>c.rect(i?x:x-F.bd,y-.8*F.bd,i?x+F.bd:x,y+.8*F.bd,s<0?'d2-nut':'d2-nuth'));});};
 let tapsX=[],bodyTop=0,lastX=0;
 if(k==='orifice'){
  const ex=g.ex,h=g.h,xfL=g.H+(ex?h:0),xp=xfL+GT,xfR=xp+g.E+GT,Lx=xfR+g.H+(ex?h:0);lastX=Lx;
  const L1=WN(F,xfL,-1,g.T,g.H,A,h,ex),R1=WN(F,xfR,1,g.T,g.H,A,h,ex);
  /* upper: section */
  [L1,R1].forEach(w=>{c.poly(w.pts(D/2),'d2-cut',` fill="url(#${hid})"`);c.poly(w.pts(0).map(([x,y])=>[x,-y]),'d2-out');});
  /* bolt holes cut and studs */
  studs(-0+L1.xb,R1.xb);
  [[L1.xb,xfL],[xfR,R1.xb]].forEach(([a,b])=>c.rect(a,F.BC/2-F.hole/2,b,F.BC/2+F.hole/2,'d2-holecut'));
  /* taps (section, upper) */
  const ta=xp-25.4,tb=xp+g.E+25.4;tapsX=[ta,tb];[ta,tb].forEach(x=>{c.rect(x-3.2,D/2,x+3.2,F.O/2,'d2-holecut');c.rect(x-10.7,F.O/2-18,x+10.7,F.O/2,'d2-holecut');});
  /* gaskets */
  [xfL,xp+g.E].forEach(x=>{c.rect(x,D/2,x+GT,(F.BC-F.hole)/2,'d2-gsk');c.rect(x,-D/2,x+GT,-(F.BC-F.hole)/2,'d2-gsk');});
  /* plate (section upper, outside lower), with tab */
  const pe=[[xp,g.d/2],[xp,g.pod/2],[xp+g.E,g.pod/2],[xp+g.E,g.d/2+(g.E-g.e)],[xp+g.e,g.d/2]];
  c.poly(pe,'d2-cut',` fill="url(#${hid}b)"`);c.rect(xp,-g.d/2,xp+g.E,-g.pod/2,'d2-plate');
  c.rect(xp,g.pod/2,xp+g.E,F.O/2+60,'d2-plate');
  pipeSeg(-S,0);pipeSeg(Lx,Lx+S);brk(-S);brk(Lx+S);weld(0);weld(Lx);
  bodyTop=F.O/2;
  /* dimensions */
  const yb=Y(bot)+14;dH(c,0,xfL,yb,`H ${fmt(g.H)}`,Y(-A/2)+3,Y(-F.O/2)+3,0,'left');dH(c,xfL,xfR,yb,`E+2G ${fmt(q(xfR-xfL))}`,Y(-F.O/2)+3,Y(-F.O/2)+3,0);dH(c,xfR,Lx,yb,`H ${fmt(g.H)}`,Y(-F.O/2)+3,Y(-A/2)+3,0,'right');
  dH(c,0,Lx,yb+52,`L ${fmt(d.L[0])}`,Y(-A/2)+3,Y(-A/2)+3);
  ldr(c,X(xp+g.E/2),Y(F.O/2+45),X(0)-20,Y(F.O/2+45)-6,'Plate tab, E '+fmt(g.E),'end');
  ldr(c,X(xfR+g.T*.5),Y(F.O/2-6),X(Lx)+20,Y(F.O/2)-4,'T '+fmt(g.T));
 }
 else if(k==='nozzle'){
  const xfL=F.Y+(F.incl?0:F.h),xr=xfL+GT,xfR=xr+g.ring+GT,Lx=xfR+F.Y+(F.incl?0:F.h);lastX=Lx;
  const L1=WN(F,xfL,-1,F.tf,F.Y,A,F.h,!F.incl),R1=WN(F,xfR,1,F.tf,F.Y,A,F.h,!F.incl);
  [L1,R1].forEach(w=>{c.poly(w.pts(D/2),'d2-cut',` fill="url(#${hid})"`);c.poly(w.pts(0).map(([x,y])=>[x,-y]),'d2-out');});
  studs(L1.xb,R1.xb);[[L1.xb,xfL],[xfR,R1.xb]].forEach(([a,b])=>c.rect(a,F.BC/2-F.hole/2,b,F.BC/2+F.hole/2,'d2-holecut'));
  [xfL,xr+g.ring].forEach(x=>{c.rect(x,D/2,x+GT,(F.BC-F.hole)/2,'d2-gsk');c.rect(x,-D/2,x+GT,-(F.BC-F.hole)/2,'d2-gsk');});
  const ro=(F.BC-F.hole)/2,dd=g.d,th=Math.max(3,.04*dd),rch=g.reach;
  /* ring + nozzle, upper section */
  const pts=[[xr,D/2],[xr,ro],[xr+g.ring,ro],[xr+g.ring,dd/2+th],[xr+rch,dd/2+th],[xr+rch,dd/2],[xr+.3*rch,dd/2]];for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;pts.push([xr+.3*rch-.3*rch*Math.sin(a),dd/2+(D/2-dd/2)*(1-Math.cos(a))]);}
  c.poly(pts,'d2-cut',` fill="url(#${hid}b)"`);c.rect(xr,-D/2,xr+g.ring,-ro,'d2-plate');c.ln(xr+g.ring,-(dd/2+th),xr+rch,-(dd/2+th),'d2-hid');
  tapsX=[xr+g.ring*.25,xr+g.ring*.75];tapsX.forEach(x=>c.rect(x-2.5,D/2,x+2.5,ro,'d2-holecut'));
  pipeSeg(-S,0);pipeSeg(Lx,Lx+S);brk(-S);brk(Lx+S);weld(0);weld(Lx);bodyTop=ro;
  const yb=Y(bot)+14;dH(c,0,xfL,yb,`Y ${fmt(q(F.Y))}`,Y(-A/2)+3,Y(-F.O/2)+3,0,'left');dH(c,xfL,xfR,yb,`RG+2G ${fmt(q(xfR-xfL))}`,Y(-F.O/2)+3,Y(-F.O/2)+3);dH(c,xfR,Lx,yb,`Y ${fmt(q(F.Y))}`,Y(-F.O/2)+3,Y(-A/2)+3,0,'right');
  dH(c,0,Lx,yb+52,`L ${fmt(d.L[0])}`,Y(-A/2)+3,Y(-A/2)+3);
  ldr(c,X(xr+rch*.8),Y(dd/2+th/2),X(Lx)+20,Y(dd/2)+30,'Nozzle, d '+fmt(q(dd)));
 }
 else if(k==='venturi'){
  const fl_=g.fla,ex=!F.incl,hx=ex?F.h:0,xs=fl_?F.Y+hx:0,dd=g.d,t=g.t,a=xs+g.Lin,b=a+g.Lc,cth=b+g.Lt,e=cth+g.Ld,Lx=e+(fl_?F.Y+hx:0);lastX=Lx;
  const inner=[[xs,D/2],[a,D/2],[b,dd/2],[cth,dd/2],[e,D/2]],outer=inner.map(([x,y])=>[x,y+t]).reverse();
  c.poly([...inner,...outer],'d2-cut',` fill="url(#${hid})"`);c.poly([...inner,...outer].map(([x,y])=>[x,-y]),'d2-out');
  c.pl(inner.map(([x,y])=>[x,-y]),'d2-hid');
  if(fl_){const L1=WN(F,0,1,F.tf,F.Y,A,F.h,ex),R1=WN(F,Lx,-1,F.tf,F.Y,A,F.h,ex);
   [L1,R1].forEach(w=>{c.poly(w.pts(D/2),'d2-cut',` fill="url(#${hid})"`);c.poly(w.pts(0).map(([x,y])=>[x,-y]),'d2-out');});
   const Lf=lineFl(-GT,-1),Rf=lineFl(Lx+GT,1);studs(Lf.xb,L1.xb);studs(R1.xb,Rf.xb);
   [[-GT,0],[Lx,Lx+GT]].forEach(([a,b])=>{c.rect(a,D/2,b,(F.BC-F.hole)/2,'d2-gsk');c.rect(a,-D/2,b,-(F.BC-F.hole)/2,'d2-gsk');});
   pipeSeg(Lf.xe-S,Lf.xe,false);pipeSeg(Rf.xe,Rf.xe+S,false);brk(Lf.xe-S);brk(Rf.xe+S);weld(Lf.xe);weld(Rf.xe);weld(xs);weld(e);}
  else{pipeSeg(-S,0);pipeSeg(Lx,Lx+S);brk(-S);brk(Lx+S);weld(0);weld(Lx);}
  tapsX=[a-.5*D,b+.5*dd];g.tapTop=[D/2+t,dd/2+t];tapsX.forEach((x,i)=>{const yy=i?dd/2:D/2;c.rect(x-2.5,yy,x+2.5,yy+t,'d2-holecut');});
  bodyTop=fl_?F.O/2:D/2+t;
  const yb=Y(bot)+14,ys=[[xs,a,'Li',g.Lin],[a,b,'Lc',g.Lc],[b,cth,'Lt',g.Lt],[cth,e,'Ld',g.Ld]];
  if(fl_)dH(c,0,xs,yb,`Y ${fmt(q(F.Y))}`,Y(-A/2)+3,Y(-A/2)+3,0,'left');
  ys.forEach(([p_,q_,kk,v],i)=>dH(c,p_,q_,yb,`${kk} ${fmt(up(v,5))}`,Y(-(i===2||i===3?dd/2:D/2)-t)+3,Y(-(i===1||i===2?dd/2:D/2)-t)+3,i%2));
  if(fl_)dH(c,e,Lx,yb,`Y ${fmt(q(F.Y))}`,Y(-A/2)+3,Y(-A/2)+3,0,'right');
  dH(c,0,Lx,yb+50,`L ${fmt(d.L[0])}`,Y(-A/2)+3,Y(-A/2)+3);
  dV(c,dd/2,-dd/2,X((b+cth)/2),`d ${fmt(q(dd))}`,X((b+cth)/2));
  c.add(`<text class="d2-tm" x="${X((a+b)/2)}" y="${Y(dd/2+t)-8}" text-anchor="middle">21°</text><text class="d2-tm" x="${X((cth+e)/2)}" y="${Y(D/2+t)+16}" text-anchor="middle">7°</text>`);
 }
 else if(k==='annubar'){
  const B=g.B,yb0=A/2,ywo=yb0+60;lastX=0;
  pipeSeg(x0+20/c.k,x1-20/c.k,false);brk(x0+20/c.k);brk(x1-20/c.k);
  c.poly([[-45,yb0-5],[-30,ywo],[30,ywo],[45,yb0-5]],'d2-out');
  c.rect(-B.O/2,ywo,B.O/2,ywo+B.tf,'d2-out');c.rect(-B.O/2,ywo+B.tf+GT,B.O/2,ywo+2*B.tf+GT,'d2-out');c.rect(-B.O/2,ywo+B.tf,B.O/2,ywo+B.tf+GT,'d2-gsk');
  c.rect(-12,-A/2,12,ywo,'d2-hidr');c.rect(-25,-g.H2,25,-A/2,'d2-out');
  bodyTop=ywo+2*B.tf+GT;tapsX=[-15,15];
  ldr(c,X(0),Y(ywo+B.tf),X(B.O/2)+50,Y(ywo+B.tf)-10,'NPS 2 branch flange');ldr(c,X(6),Y(0),X(A)+10,Y(-A/4),'Sensor bar');ldr(c,X(0),Y(-g.H2+20),X(60)+30,Y(-g.H2)+10,'Opposite-side support');
 }
 else{ /* vendor flanged or wafer */
  const L=d.L[0],wf=g.wf,ex=!F.incl,hx=ex?F.h:0;lastX=L;
  if(wf){const Lf=lineFl(-GT,-1),Rf=lineFl(L+GT,1),bo=(F.BC-F.hole-6)/2;studs(Lf.xb,Rf.xb);
   [[-GT,0],[L,L+GT]].forEach(([a,b])=>{c.rect(a,D/2,b,(F.BC-F.hole)/2,'d2-gsk');c.rect(a,-D/2,b,-(F.BC-F.hole)/2,'d2-gsk');});
   c.rect(0,-bo,L,bo,'d2-body',4);c.ln(0,D/2,L,D/2,'d2-hid');c.ln(0,-D/2,L,-D/2,'d2-hid');bodyTop=bo;
   pipeSeg(Lf.xe-S,Lf.xe,false);pipeSeg(Rf.xe,Rf.xe+S,false);brk(Lf.xe-S);brk(Rf.xe+S);weld(Lf.xe);weld(Rf.xe);}
  else{
   /* meter end flanges (disc + raised face) */
   [[0,1],[L,-1]].forEach(([xf,dir])=>{c.rect(xf,-F.R/2,xf+dir*hx||xf+dir*.01,F.R/2,'d2-out');c.rect(xf+dir*hx,-F.O/2,xf+dir*(hx+F.tf),F.O/2,'d2-out');});
   const xa=hx+F.tf,xb=L-hx-F.tf,fo=F.O/2;let br=A/2+10;
   if(k==='mag'){br=.92*fo;c.rect(xa,-br,xb,br,'d2-body',14);c.ln(0,D/2,L,D/2,'d2-hid');c.ln(0,-D/2,L,-D/2,'d2-hid');c.add(`<path class="d2-liner" d="M${X(0)} ${Y(D/2)}V${Y(F.R/2)}M${X(L)} ${Y(D/2)}V${Y(F.R/2)}M${X(0)} ${Y(-D/2)}V${Y(-F.R/2)}M${X(L)} ${Y(-D/2)}V${Y(-F.R/2)}"/>`);c.circ(L/2,0,Math.max(4,D*.05),'d2-hidc');ldr(c,X(L),Y(-F.R/2*.8),X(L)+50,Y(-fo)+30,'Liner over the faces');}
   else if(k==='vortex'){br=Math.min(fo*.8,A/2+20);c.rect(xa,-br,xb,br,'d2-body',3);c.rect(L/2-.13*D,-D/2,L/2+.13*D,D/2,'d2-hidr');c.ln(xa,D/2,xb,D/2,'d2-hid');c.ln(xa,-D/2,xb,-D/2,'d2-hid');}
   else if(k==='turbine'){br=Math.min(fo*.85,A/2+18);c.rect(xa,-br,xb,br,'d2-body',3);c.ln(xa,D/2,xb,D/2,'d2-hid');c.ln(xa,-D/2,xb,-D/2,'d2-hid');const xm=L/2;for(let i=-2;i<=2;i++)c.ln(xm-.12*D,i*D/6,xm+.12*D,i*D/6+.08*D,'d2-hid');c.rect(xa+.05*L,-D*.15,xa+.2*L,D*.15,'d2-hidr');c.rect(xb-.2*L,-D*.15,xb-.05*L,D*.15,'d2-hidr');}
   else if(k==='us'){br=A/2+8;c.rect(xa,-br,xb,br,'d2-body',2);c.ln(xa,D/2,xb,D/2,'d2-hid');c.ln(xa,-D/2,xb,-D/2,'d2-hid');[[L/2-.45*D,1],[L/2+.45*D,-1]].forEach(([x])=>{c.circ(x,0,Math.max(18,.09*D),'d2-out');c.circ(x,0,Math.max(9,.045*D),'d2-out');});c.ln(L/2-.45*D,D/2*.9,L/2+.45*D,-D/2*.9,'d2-hid');ldr(c,X(L/2-.45*D),Y(0),X(L/2-.45*D)-20,Y(-br)+26,'Transducer ports, both sides','end');}
   else if(k==='coriolis'){br=A/2+15;c.rect(xa,-br,xb,br,'d2-body',3);const ca=.2*L,cb=.8*L,dep=g.H2,w_=Math.max(.12*L,A*.6);c.add(`<path class="d2-out" d="M${X(ca)} ${Y(-br)}V${Y(-dep+w_)}Q${X(ca)} ${Y(-dep)} ${X(ca+w_)} ${Y(-dep)}H${X(cb-w_)}Q${X(cb)} ${Y(-dep)} ${X(cb)} ${Y(-dep+w_)}V${Y(-br)}"/>`);c.add(`<path class="d2-hid" d="M${X(ca+.06*L)} ${Y(-br)}V${Y(-dep+w_*1.4)}Q${X(ca+.06*L)} ${Y(-dep+.05*L)} ${X(ca+w_)} ${Y(-dep+.05*L)}H${X(cb-w_)}Q${X(cb-.06*L)} ${Y(-dep+.05*L)} ${X(cb-.06*L)} ${Y(-dep+w_*1.4)}V${Y(-br)}"/>`);ldr(c,X(cb),Y(-dep/2),X(L)+30,Y(-dep/2),'Tube case');}
   else if(k==='vcone'){br=A/2;c.rect(xa,-br,xb,br,'d2-body',0);c.ln(xa,D/2,xb,D/2,'d2-hid');c.ln(xa,-D/2,xb,-D/2,'d2-hid');const xc=.55*L,rc=.6*D/2;c.pl([[xc-.9*rc,0],[xc,rc],[xc+.25*rc,0],[xc,-rc],[xc-.9*rc,0]],'d2-hid');c.ln(xc+.25*rc,0,xc+.8*rc,D/2,'d2-hid');ldr(c,X(xc),Y(rc*.3),X(xc)+20,Y(-br)+30,'Cone (β by vendor)');}
   else if(k==='wedge'){br=A/2;c.rect(xa,-br,xb,br,'d2-body',0);c.ln(xa,D/2,xb,D/2,'d2-hid');c.ln(xa,-D/2,xb,-D/2,'d2-hid');c.pl([[L/2-.25*D,D/2],[L/2,0],[L/2+.25*D,D/2]],'d2-hid');ldr(c,X(L/2),Y(.25*D),X(L/2)+30,Y(-br)+30,'Wedge (H/D by vendor)');}
   bodyTop=k==='mag'?br:br;
   const Lf=lineFl(-GT,-1),Rf=lineFl(L+GT,1);studs(Lf.xb,hx+F.tf);studs(L-hx-F.tf,Rf.xb);
   [[-GT,0],[L,L+GT]].forEach(([a,b])=>{c.rect(a,D/2,b,(F.BC-F.hole)/2,'d2-gsk');c.rect(a,-D/2,b,-(F.BC-F.hole)/2,'d2-gsk');});
   pipeSeg(Lf.xe-S,Lf.xe,false);pipeSeg(Rf.xe,Rf.xe+S,false);brk(Lf.xe-S);brk(Rf.xe+S);weld(Lf.xe);weld(Rf.xe);
   if(k==='vcone'||k==='wedge')tapsX=[L*.3,L*.7];
   ldr(c,X(hx+F.tf/2),Y(F.O/2-4),X(hx+F.tf)+24,Y(F.O/2)-20,`tf ${fmt(q(F.tf))}`);}
  const yb=Y(bot)+14;dH(c,0,L,yb,`L ${fmt(L)}`,Y(-(wf?(F.BC-F.hole-6)/2:F.O/2))+3,Y(-(wf?(F.BC-F.hole-6)/2:F.O/2))+3);
 }
 /* transmitter (2D, to scale) */
 const xm=k==='annubar'?0:tapsX.length?(tapsX[0]+tapsX[1])/2:lastX/2,hb=g.H1;
 if(dp){const yMb=hb-300,yMt=hb-200,ySt=hb-120;
  const tx=tapsX.length?tapsX:[xm-30,xm+30];
  tx.forEach((x,i)=>{const px=xm+(i?30:-30),t0=(g.tapTop||[bodyTop,bodyTop])[i];c.pl([[x,t0],[x,yMb-60],[px,yMb-40],[px,yMb]],'d2-tube');c.rect(x-14,t0+50,x+14,t0+85,'d2-out');});
  c.rect(xm-55,yMb,xm+55,yMt,'d2-out',4);c.rect(xm-45,yMt,xm+45,ySt,'d2-out',6);c.rect(xm-70,ySt,xm+70,hb,'d2-out',18);c.circ(xm,(ySt+hb)/2,34,'d2-out');
  ldr(c,X(xm+55),Y((yMb+yMt)/2),X(xm+55)+26,Y((yMb+yMt)/2),'5-valve manifold');if(k==='venturi')ldr(c,X(tx[0]-14),Y(g.tapTop[0]+68),X(tx[0]-14)-26,Y(g.tapTop[0]+68)+2,'Root valves','end');else ldr(c,X(tx[1]+14),Y((g.tapTop||[bodyTop,bodyTop])[1]+68),X(tx[1]+14)+26,Y((g.tapTop||[bodyTop,bodyTop])[1]+68)+2,'Root valves');}
 else{const yH=hb-140;c.rect(xm-30,bodyTop,xm+30,yH,'d2-out');c.rect(xm-85,yH,xm+85,hb,'d2-out',16);c.circ(xm,(yH+hb)/2,40,'d2-out');ldr(c,X(xm+85),Y((yH+hb)/2),X(xm+85)+26,Y((yH+hb)/2),'Transmitter');}
 /* vertical dims right, diameters left */
 const xr=c.VW-70;c.ln(xm,hb,xm,hb,'d2-ext');
 dV(c,hb,0,xr,`H1 ${fmt(g.H1)}`,X(xm+(dp?70:85))+4);dV(c,0,-g.H2,xr,`H2 ${fmt(g.H2)}`,c.X(xm)+4);
 const xl=c.X(x0)+0;
 if(k==='annubar'||(k==='venturi'&&!g.fla))dV(c,A/2,-A/2,26,`ØP ${fmt(q(A))}`,X(x0)+4,-1);
 else{const Ox=k==='orifice'?g.O:F.O;dV(c,Ox/2,-Ox/2,26,`${k==='orifice'?'ØF':g.wf?'ØF':'ØF'} ${fmt(q(Ox))}`,X(k==='orifice'||k==='nozzle'||(k==='venturi')?0:-GT)-2,-1);if(D*c.k>=70)dV(c,D/2,-D/2,58,`D ${fmt(q(D))}`,X(x0)+4,-1);}
 c.add(`<path d="M${X(x0)+8} ${c.VH-18}h40" class="d2-flow" marker-end="url(#fmA)"/><text class="d2-tm" x="${X(x0)+8}" y="${c.VH-24}">Flow</text>`);
 c.add(`<text class="d2-tm" x="${c.VW-6}" y="${c.VH-6}" text-anchor="end">${['orifice','nozzle','venturi'].includes(k)?'Drawn to scale · upper half in section':'Drawn to scale · meter body is an outline (shape by vendor)'}</text>`);
 return svgWrap(c,`${T[k].n}, front elevation, half section, drawn to scale`);}

/* -------- end view */
function sideSvg(g,d){
 const {k,p,F,D}=g,A=p.od,dp=g.tx==='dp',isP=k==='annubar'||(k==='venturi'&&!g.fla),O=k==='orifice'?g.O:F.O,Ro=isP?A/2:O/2;
 const wR=Math.max(g.W,Ro),top=g.H1,bot=-g.H2;
 const c=Ctx(-wR-30,wR+30,bot,top,420,520,96,80,24,70);const X=c.X,Y=c.Y;
 c.ln(-wR-20,0,wR+20,0,'d2-cl');c.ln(0,bot-20,0,top+10,'d2-cl');
 if(isP){c.circ(0,0,A/2,'d2-out');c.circ(0,0,D/2,'d2-in');}
 else{c.circ(0,0,O/2,'d2-out');c.circ(0,0,F.R/2,'d2-rf');c.add(`<circle class="d2-cl" cx="${X(0)}" cy="${Y(0)}" r="${(F.BC/2*c.k).toFixed(2)}" fill="none"/>`);
  for(let i=0;i<F.n;i++){const a=(i+.5)*2*Math.PI/F.n;c.circ(F.BC/2*Math.sin(a),F.BC/2*Math.cos(a),F.hole/2,'d2-hole');}c.circ(0,0,D/2,'d2-in');}
 if(k==='orifice')c.rect(-15,g.pod/2,15,O/2+60,'d2-plate');
 if(k==='us'){[-1,1].forEach(s=>{c.rect(s*A/2,-14,s*(g.W-20),14,'d2-out');c.rect(s*(g.W-20),-22,s*g.W,22,'d2-out',3);});}
 if(k==='coriolis'){const w_=Math.max(.06*g.L,40);c.rect(-w_,-g.H2,w_,-(A/2+15),'d2-out',w_*.6);}
 if(k==='annubar'){const B=g.B,ywo=A/2+60;c.poly([[-45,A/2-5],[-30,ywo],[30,ywo],[45,A/2-5]],'d2-out');c.rect(-B.O/2,ywo,B.O/2,ywo+2*B.tf+GT,'d2-out');c.rect(-25,-g.H2,25,-A/2,'d2-out');}
 const bt=k==='annubar'?A/2+60+2*g.B.tf+GT:k==='orifice'?O/2:isP?A/2:k==='mag'?.92*F.O/2:A/2+10;
 if(dp){const yMb=top-300,yMt=top-200,ySt=top-120;c.pl([[0,bt],[0,yMb]],'d2-tube');c.rect(-40,yMb,40,yMt,'d2-out',4);c.rect(-45,yMt,45,ySt,'d2-out',6);c.rect(-70,ySt,70,top,'d2-out',18);}
 else{const yH=top-140;c.rect(-30,bt,30,yH,'d2-out');c.rect(-85,yH,85,top,'d2-out',16);}
 const yb=Y(bot)+18;dH(c,0,g.W,yb,`W ${fmt(g.W)}`,Y(0),Y(0));
 dV(c,top,0,c.VW-30,`H1 ${fmt(g.H1)}`,X(70)+2);
 if(!isP){ldr(c,X((F.BC/2)*Math.sin(Math.PI/F.n)),Y((F.BC/2)*Math.cos(Math.PI/F.n)),X(-O/2)-10,Y(O/2)+2,`${F.n} × Ø${fmt(q(F.hole))}`,'end');
  ldr(c,X(-F.BC/2*.707),Y(-F.BC/2*.707),X(-O/2)-10,Y(-O/2*.55),`BC ${fmt(q(F.BC))}`,'end');
  ldr(c,X(-F.R/2*.97),Y(-F.R/2*.25),X(-O/2)-10,Y(-O/2*.15),`ØR ${fmt(q(F.R))}`,'end');
  ldr(c,X(-O/2*.97),Y(-O/2*.25)+12,X(-O/2)-10,Y(-O/2*.95)+8,`ØF ${fmt(q(O))}`,'end');
  if(g.stud){const an=Math.PI+Math.PI/F.n;ldr(c,X(F.BC/2*Math.sin(an)),Y(F.BC/2*Math.cos(an)),X(-O/2)-10,Y(-O/2)+28,`Studs S ${fmt(g.stud)}`,'end');}}
 else ldr(c,X(-A/2*.7),Y(-A/2*.7),X(-A/2)-12,Y(-A/2)+4,`ØP ${fmt(q(A))}`,'end');
 return svgWrap(c,`${T[k].n}, end view looking downstream, drawn to scale`);}

/* -------- Detail A: plate / ring / flange joint, enlarged */
function detailSvg(g,d){
 const {k,p,F,D}=g;if(k==='annubar'||(k==='venturi'&&!g.fla))return '';
 let c,X,Y,hid,cap;const ML=120,MR=120;
 const L_=(px,py,ty,s)=>ldr(c,px,py,ML-14,ty,s,'end'),R_=(px,py,ty,s)=>ldr(c,px,py,c.VW-MR+14,ty,s,'start');
 if(k==='orifice'){
  const ex=g.ex,h=g.h,E=g.E,xfL=-GT,xfR=E+GT,ya=Math.min(g.d/2-12,D/2-20),yb=Math.min(F.R/2+8,D/2+60),w=E/2+GT+36;
  c=Ctx(-w,E+w,ya,yb,440,440,ML,MR,62,58);X=c.X;Y=c.Y;hid=c.id+'h';
  const rfY=Math.min(F.R/2,yb);
  c.hrect(-w,D/2,xfL,rfY);c.hrect(xfR,D/2,E+w,rfY);
  if(F.R/2<yb){c.hrect(-w,F.R/2,xfL-h,yb);c.hrect(xfR+h,F.R/2,E+w,yb);}
  [-25.4,E+25.4].forEach(x=>c.rect(x-3.2,D/2,x+3.2,yb,'d2-holecut'));
  c.rect(xfL,D/2,0,yb,'d2-gsk');c.rect(E,D/2,xfR,yb,'d2-gsk');
  c.poly([[0,g.d/2],[0,yb],[E,yb],[E,g.d/2+(E-g.e)],[g.e,g.d/2]],'d2-cut',` fill="url(#${hid}b)"`);
  c.ln(-w,D/2,-w,yb,'d2-brk');
  const t0=Y(yb)-10;dH(c,0,E,t0-30,`E ${fmt(E)}`,Y(yb),Y(yb),0,'above');dH(c,-GT,0,t0,`G ${fmt(GT)}`,Y(yb),Y(yb),0,'left');dH(c,E,E+GT,t0,`G ${fmt(GT)}`,Y(yb),Y(yb),0,'right');
  const yl=Y(ya)+20;dH(c,-25.4,0,yl,`a ${fmt(25.4)}`,Y(D/2),Y(g.d/2));dH(c,E,E+25.4,yl,`a ${fmt(25.4)}`,Y(g.d/2),Y(D/2));
  L_(X(-25.4),Y(D/2+(yb-D/2)*.55),Y(D/2+(yb-D/2)*.55),'½" NPT tap');
  L_(X(-w*.6),Y(D/2+(yb-D/2)*.2),Y(D/2+(yb-D/2)*.2)+18,'Flange');
  L_(X(xfL),Y(D/2),Y(D/2)+40,`D ${fmt(q(D))}`);
  L_(X(g.e/2),Y(g.d/2),Y(g.d/2)+2,`d ${fmt(q(g.d))}`);
  if(g.E>g.e)R_(X(E-(E-g.e)/2),Y(g.d/2+(E-g.e)/2),Y(g.d/2)-6,`45°, e ${fmt(q(g.e))}`);
  R_(X(E/2),Y((D/2+yb)/2+ (yb-D/2)*.15),Y((D/2+yb)/2),'Orifice plate');
  R_(X(E+GT/2),Y(yb-6),Y(yb)+10,'Gasket');
  cap=`Detail A: orifice plate, gaskets and taps (enlarged)`;}
 else if(k==='nozzle'){
  const ring=g.ring,ro=(F.BC-F.hole)/2,dd=g.d,th=Math.max(3,.04*dd),rch=g.reach,ya=dd/2-15,yb=Math.min(ro,D/2+50),w=36,xr=ring+GT+Math.max(w,rch-ring+20);
  c=Ctx(-GT-w,xr,ya,yb,440,440,ML,MR,62,58);X=c.X;Y=c.Y;hid=c.id+'h';
  c.hrect(-GT-w,D/2,-GT,yb);c.hrect(ring+GT,D/2,xr,yb);
  c.rect(-GT,D/2,0,yb,'d2-gsk');c.rect(ring,D/2,ring+GT,yb,'d2-gsk');
  const pts=[[0,D/2],[0,yb],[ring,yb],[ring,dd/2+th],[rch,dd/2+th],[rch,dd/2],[.3*rch,dd/2]];for(let i=1;i<=6;i++){const a=i/6*Math.PI/2;pts.push([.3*rch-.3*rch*Math.sin(a),dd/2+(D/2-dd/2)*(1-Math.cos(a))]);}
  c.poly(pts,'d2-cut',` fill="url(#${hid}b)"`);
  const t0=Y(yb)-10;dH(c,0,ring,t0-30,`RG ${fmt(ring)}`,Y(yb),Y(yb),0,'above');dH(c,-GT,0,t0,`G ${fmt(GT)}`,Y(yb),Y(yb),0,'left');
  dH(c,0,rch,Y(ya)+20,`r ${fmt(up(rch,5))}`,Y(D/2),Y(dd/2));
  L_(X(-GT-w*.5),Y((D/2+yb)/2),Y((D/2+yb)/2),'Flange');L_(X(-GT),Y(D/2),Y(D/2)+30,`D ${fmt(q(D))}`);
  R_(X(rch*.6),Y(dd/2),Y(dd/2)+12,`d ${fmt(q(dd))}`);R_(X(ring*.5),Y((D/2+yb)/2),Y((D/2+yb)/2)-10,'Carrier ring');R_(X(ring+GT/2),Y(yb-6),Y(yb)+8,'Gasket');
  cap='Detail A: nozzle and carrier ring (enlarged)';}
 else{
  const ex=!F.incl,h=F.h,wf=g.wf,ya=Math.max(D/2-10,F.R/2-60),yb=F.O/2+8,w=F.tf+(ex?h:0)+F.bd+12;
  c=Ctx(-GT-w,w,ya,yb,440,440,ML,MR,62,58);X=c.X;Y=c.Y;hid=c.id+'h';
  const side=(xf,dir)=>{const xb=xf+dir*((ex?h:0)+F.tf);c.poly([[xf,ya],[xf,F.R/2],[xf+dir*(ex?h:0),F.R/2],[xf+dir*(ex?h:0),F.O/2],[xb,F.O/2],[xb,ya]],'d2-cut',` fill="url(#${hid})"`);c.rect(xf+dir*(ex?h:0),F.BC/2-F.hole/2,xb,F.BC/2+F.hole/2,'d2-holecut');return xb;};
  const xbL=side(-GT,-1);let xbR;
  if(wf){const bo=(F.BC-F.hole-6)/2;c.rect(0,ya,w,bo,'d2-body');c.rect(-GT-(ex?h:0)-F.tf,F.BC/2-F.hole/2,w,F.BC/2+F.hole/2,'d2-holecut');xbR=w;}
  else xbR=side(0,1);
  c.rect(-GT,ya,0,(F.BC-F.hole)/2,'d2-gsk');
  /* stud and heavy hex nuts, in full */
  const sx0=xbL-F.bd,sx1=wf?w:xbR+F.bd;c.rect(sx0-3,F.BC/2-F.bd/2,sx1+(wf?0:3),F.BC/2+F.bd/2,'d2-stud');c.rect(xbL-F.bd,F.BC/2-.8*F.bd,xbL,F.BC/2+.8*F.bd,'d2-nut');if(!wf)c.rect(xbR,F.BC/2-.8*F.bd,xbR+F.bd,F.BC/2+.8*F.bd,'d2-nut');
  c.ln(-GT-w,ya,-GT-w,yb,'d2-brk');
  const t0=Y(yb)-10;dH(c,xbL,-GT-(ex?h:0),t0,`tf ${fmt(q(F.tf))}`,Y(F.O/2),Y(F.O/2),0,'left');dH(c,-GT,0,t0-30,`G ${fmt(GT)}`,Y(F.R/2),Y(F.R/2),0,'above');
  if(!wf)dH(c,0,xbR,t0,`tf ${fmt(q(F.tf))}`,Y(F.O/2),Y(F.O/2),0,'right');
  L_(X(-GT-h/2),Y(F.R/2),Y(F.R/2)+14,`RF h ${fmt(h)}`);L_(X(xbL-F.bd/2),Y(F.BC/2),Y(F.BC/2)-16,`Stud S ${fmt(g.stud)}`);
  L_(X((xbL-GT)/2),Y(ya+(F.R/2-ya)*.4),Y(ya)-4,'Line flange');
  R_(X(w*.5),Y(ya+(F.R/2-ya)*.4),Y(ya)-4,wf?'Wafer body':'Meter flange');R_(X(-GT/2),Y(F.R/2-6),Y(F.R/2)+18,'Gasket');
  R_(X(Math.min(xbR,w)-2),Y(F.BC/2),Y(F.BC/2)-16,`BC ${fmt(q(F.BC))}`);
  cap=wf?'Detail A: wafer between line flanges (enlarged)':'Detail A: flange joint at the meter face (enlarged)';}
 c.add(`<text class="d2-tm" x="${c.VW-6}" y="${c.VH-6}" text-anchor="end">Enlarged, to scale</text>`);
 return `<figure><figcaption>${cap}</figcaption>${svgWrap(c,cap)}</figure>`;}

function runSvg(o){const y=40,x1=60,xm=560,xm2=640,x2=900;
 return `<svg class="fm-svg d2" viewBox="0 0 960 100" role="img" aria-label="Straight runs upstream and downstream of the meter"><defs>${ARROW}</defs>
 <path class="d2-out" d="M20 ${y-9}H${x2+20}V${y+9}H20Z"/><path class="d2-cl" d="M10 ${y}H${x2+30}"/>
 <rect class="d2-gsk" x="${x1-6}" y="${y-14}" width="6" height="28"/><rect class="d2-gsk" x="${x2-46}" y="${y-14}" width="6" height="28"/>
 <rect class="d2-body" x="${xm}" y="${y-15}" width="${xm2-xm}" height="30" rx="3"/><text x="${(xm+xm2)/2}" y="${y+4}" text-anchor="middle" class="d2-tm">METER</text>
 <path class="d2-ext" d="M${x1-3} ${y+16}V${y+44}M${xm} ${y+16}V${y+44}M${xm2} ${y+16}V${y+44}M${x2-43} ${y+16}V${y+44}"/>
 ${dim(x1-3,y+38,xm,y+38,'U',(x1+xm)/2,y+33)}${dim(xm2,y+38,x2-43,y+38,'Dn',(xm2+x2)/2-20,y+33)}
 <text class="d2-tm" x="${x1-6}" y="${y-20}">${o.fit}</text><text class="d2-tm" x="${x2-40}" y="${y-20}" text-anchor="end">Next fitting</text></svg>`;}

/* ------------------------------------------------------------ state */
const ld=(k,d)=>{try{const v=store.get(k,d);return v==null?d:v}catch(e){return d}},sv=(k,v)=>{try{store.set(k,v)}catch(e){}};
let S=Object.assign({cat:'dp',t:'orifice',end:{},c:'300',beta:'0.6',f:'b1',vf:'b1',d:'b1'},(()=>{try{return JSON.parse(ld('fmst','{}')||'{}')}catch(e){return {}}})());
if(!T[S.t])S.t='orifice';if(!S.end||typeof S.end!=='object')S.end={};
const save=()=>sv('fmst',JSON.stringify(S));

/* ------------------------------------------------------------ format */
const LU=()=>U==='mm'?'mm':'in';
const fmt=x=>x==null?'—':U==='mm'?(Number.isInteger(x)?x.toLocaleString('en-US'):x.toFixed(1)):(x/25.4).toFixed(2);
const TAG={std:'<span class="tg s">standard</span>',calc:'<span class="tg s">from standard geometry</span>',safe:'<span class="tg e">safe-side</span>',ref:'<span class="tg r">vendor</span>'};
const WHAT={L:'Face-to-face of the meter','ØF':'Meter flange outside diameter','ØP':'Pipe outside diameter',H1:'Pipe centreline to top of transmitter',H2:'Pipe centreline to lowest point',W:'Pipe centreline to furthest side point (side view)'};
const WHAT_BY={orifice:{L:'Weld end to weld end of the orifice flange pair, with plate and gaskets','ØF':'Orifice flange outside diameter'},nozzle:{L:'Weld end to weld end of the flange pair, with nozzle ring and gaskets'},venturi:{L:'Overall length of the Venturi tube'},coriolis:{H2:'Pipe centreline to bottom of the tube case'},annubar:{H2:'Pipe centreline to bottom of the opposite-side support'}};

function render(){
 const t=T[S.t];if(t.cat!==S.cat)S.cat=t.cat;
 const ends=t.ends,end=(ends.find(e=>e[0]===S.end[S.t])||ends[0])[0];
 if(!t.cls.includes(S.c))S.c=t.cls[0];
 const sizes=end==='wf'&&t.wsizes?t.wsizes:t.sizes;
 let n=SEL;const inR=sizes.includes(n);if(!inR){const x=NUM(SEL),i=sizes.findIndex(s=>NUM(s)>=x);n=sizes[i<0?sizes.length-1:i];}
 const betas=t.beta;let beta=+S.beta;if(betas&&!betas.includes(beta))beta=betas.reduce((a,b)=>Math.abs(b-beta)<Math.abs(a-beta)?b:a);
 const o={beta:betas?beta:0.6,end};
 const d=t.get(n,S.c,o,end),p=pipe(n),D=p.id;
 /* straight runs */
 let up_,dn_,fit,rsrc,rnote='';
 if(t.run==='iso2'||t.run==='iso3'){const i=BETA.findIndex(x=>o.beta<=x+1e-9),f=FT.find(x=>x[0]===S.f)||FT[0];up_=f[2][i];dn_=DOWN[i];fit=f[1];rsrc=t.run==='iso2'?'ISO 5167-2:2003 Table 3, zero additional uncertainty':'ISO 5167-2:2003 Table 3 used for the nozzle (it is equal to or longer than the ISO 5167-3 table)';}
 else if(t.run==='iso4'){const i=VBETA.findIndex(x=>o.beta<=x+1e-9),f=VFT.find(x=>x[0]===S.vf)||VFT[0];up_=f[2][i];dn_=+(4*o.beta).toFixed(1);fit=f[1];rsrc='ISO 5167-4:2003 Table 1; downstream 4 throat diameters';}
 else{const r=RUN[t.run],dk=DIST.find(x=>x[0]===S.d)||DIST[0];up_=r[0][dk[0]];dn_=r[1];fit=dk[1];rsrc='Typical vendor guidance; confirm with the meter maker';}
 const upmm=up(up_*D,10),dnmm=up(dn_*D,10);
 const lettersRow=['L','ØF','ØP','H1','H2','W'].filter(k=>d[k]);
 VALS={};lettersRow.forEach(k=>VALS[k]=fmt(d[k][0]));VALS.U=up_?`${up_}D = ${fmt(upmm)}`:'none needed';VALS.Dn=dn_?`${dn_}D = ${fmt(dnmm)}`:'none needed';
 const what=k=>(k==='ØF'&&d.ff)?d.ff+' outside diameter':((WHAT_BY[S.t]||{})[k]||(k==='L'&&end==='wf'?'Wafer body length (between the line flanges)':WHAT[k]));
 const rows=lettersRow.map(k=>`<tr><td><b>${k}</b></td><td>${what(k)} ${TAG[d[k][1]]||''}</td><td>${fmt(d[k][0])} ${LU()}</td></tr>`);
 const g=geo(S.t,n,S.c,o,end,d),DUPX={orifice:[0,1],nozzle:[0,1,2],venturi:[0,1,2,3],annubar:[0]}[S.t]||[];
 const gr=g.rows.map(([kk,lb,v,tg])=>`<tr><td><b>${kk}</b></td><td>${lb} ${TAG[tg]||''}</td><td>${tg==='txt'?v:`${fmt(v)} ${LU()}`}</td></tr>`);
 const xr=d._x.filter((x,i)=>!DUPX.includes(i)).map(([lb,v,fl])=>`<tr><td></td><td>${lb} ${TAG[fl]||''}</td><td>${fl==='txt'?v:`${fmt(v)} ${LU()}`}</td></tr>`);
 const rr=[`<tr><td><b>U</b></td><td>Straight run upstream, from: ${fit} <span class="tg ${t.run.startsWith('iso')?'s':'r'}">${t.run.startsWith('iso')?'standard':'typical'}</span></td><td>${up_} D = ${fmt(upmm)} ${LU()}</td></tr>`,
  `<tr><td><b>Dn</b></td><td>Straight run downstream</td><td>${dn_} D = ${fmt(dnmm)} ${LU()}</td></tr>`];
 const srcs=[...new Set([...(d.src||[]),'sr'])].filter(k=>DOC[k]).map(k=>`<a href="${DOC[k][1]}"${DOC[k][1].startsWith('http')?' target="_blank" rel="noopener"':''}>${DOC[k][0]}</a>`).join(' · ');
 const fitSel=t.run==='iso4'?VFT.map(x=>[x[0],x[1]]):t.run.startsWith('iso')?FT.map(x=>[x[0],x[1]]):DIST,fitKey=t.run==='iso4'?'vf':t.run.startsWith('iso')?'f':'d';
 const clsLbl=c=>t===T.annubar?`Class ${c} branch`:`Class ${c}`;
 P.innerHTML=`<div class="phead"><div><h1>Flow meters</h1><p>Pick a meter type, end connection, rating and size. Every dimension is filled for early layout: standard values where a standard fixes them, otherwise a safe-side envelope rounded up, with the working shown. Values in ${U==='mm'?'mm':'inches'}.</p></div></div>
 <div class="ctrls">
  <label class="ctrl"><span class="lbl">Meter family</span>${seg('fmcat',CATS,S.cat)}</label>
  <label class="ctrl"><span class="lbl">Meter type</span>${seg('fmt',KEYS[S.cat].map(k=>[k,T[k].n]),S.t)}</label>
  ${ends.length>1?`<label class="ctrl"><span class="lbl">Ends</span>${seg('fmend',ends,end)}</label>`:''}
  <label class="ctrl"><span class="lbl">${end==='wf'?'Line flange rating':'Rating'}</span>${seg('fmcls',t.cls.map(c=>[c,clsLbl(c)]),S.c)}</label>
  <label class="ctrl"><span class="lbl">Line size</span><select id="fmSize">${sizes.map(x=>`<option value="${x}"${x===n?' selected':''}>NPS ${x} (DN ${DNm(x)})</option>`).join('')}</select></label>
  ${betas?`<label class="ctrl"><span class="lbl">β = d / D</span><select id="fmBeta">${betas.map(b=>`<option value="${b}"${b===o.beta?' selected':''}>${b.toFixed(2)}</option>`).join('')}</select></label>`:''}
  <label class="ctrl"><span class="lbl">Upstream fitting</span><select id="fmFit">${fitSel.map(([k,l])=>`<option value="${k}"${k===S[fitKey]?' selected':''}>${l}</option>`).join('')}</select></label>
 </div>
 ${inR?'':`<p class="fm-warn">NPS ${SEL} is outside the ${t.n.toLowerCase()} range here (NPS ${sizes[0]} to ${sizes[sizes.length-1]}), so NPS ${n} is shown.</p>`}
 ${d._warn?`<p class="fm-warn">${d._warn}</p>`:''}
 ${S.t==='orifice'&&S.c==='150'?`<p class="fm-warn">ASME B16.36 starts at Class 300. Class 150 lines take Class 300 orifice flanges, so the Class 300 values are shown.</p>`:''}
 <div class="fm-box"><figure class="fm-front"><figcaption>Front elevation, flow left to right (drawn to scale)</figcaption>${frontSvg(g,d)}</figure>${(()=>{const dt=detailSvg(g,d);return `<div class="fm-views"${dt?'':' style="grid-template-columns:1fr"'}><figure><figcaption>End view, looking downstream</figcaption>${sideSvg(g,d)}</figure>${dt}</div>`;})()}
  <figure class="fm-run"><figcaption>Straight runs</figcaption>${runSvg({fit})}</figure>
  <div class="fm-sum"><b>${t.n}</b><span>${t.std} · NPS ${n} (DN ${DNm(n)}) · ${end==='wf'?'wafer between ':''}${clsLbl(d.eff||S.c)}${end==='wf'?' flanges':''}${betas?` · β ${o.beta.toFixed(2)}`:''} · pipe ID ${fmt(q(D))} ${LU()} (Sch ${p.sch})</span><button class="chat-b" id="fmChat" type="button">Copy for chat</button></div></div>
 <div class="fm-out"><div>${tbl(['Dim.','What it is','Value'],[...rows,...gr,...xr,...rr])}
  <p class="fm-src">Sources: ${srcs}</p>
  <details class="fm-calc" open><summary>How these values were worked out (NPS ${n}, ${clsLbl(d.eff||S.c)}, in mm)</summary>
   <table><tbody>${d._c.map(([k,x])=>`<tr><th>${k}</th><td>${x}</td></tr>`).join('')}${d['ØF']&&!/ØF/.test(d._c.map(x=>x[0]).join())?`<tr><th>ØF</th><td>${NUM(n)>24?'ASME B16.47 Series A':'ASME B16.5'} ${d.ff?d.ff.toLowerCase():'flange'} OD, Class ${d.eff||S.c} = <b>${d['ØF'][0]}</b></td></tr>`:''}
   <tr><th>U, Dn</th><td>${up_} D × ${q(D)} = ${q(up_*D)} → <b>${upmm}</b>; ${dn_} D × ${q(D)} = ${q(dn_*D)} → <b>${dnmm}</b> (up to 10). ${rsrc}.</td></tr></tbody></table>
   <p>"Up to 50" means rounded up to the next 50 mm, so every safe-side value errs on the large side. D is the inside diameter of Sch ${p.sch} pipe.</p></details></div>
  <div class="fm-side"><h3>About this meter</h3><p>${t.desc}</p><h3>Layout points</h3><ul>${t.tips.map(x=>`<li>${x}</li>`).join('')}</ul>
  <h3>Value tags</h3><ul><li>${TAG.std} taken directly from the standard.</li><li>${TAG.calc} worked out from the geometry the standard fixes.</li><li>${TAG.safe} a generous allowance so the layout still fits the meter you buy.</li></ul>
  <p class="note" style="margin-top:4px">Preliminary values for layout. Replace them with the vendor's certified drawing once the meter is bought; meter size can differ from line size.</p></div></div>`;
 bind(fitKey);
 const cb=P.querySelector('#fmChat');if(cb&&window.shareChat)cb.onclick=()=>window.shareChat({title:`Flow meter, ${t.n}`,sub:`NPS ${n} · ${clsLbl(d.eff||S.c)}${end==='wf'?' · wafer':''}${betas?` · β ${o.beta}`:''}`,rows:[...lettersRow.map(k=>[`${k}, ${what(k)}`,`${fmt(d[k][0])} ${LU()}`]),...g.rows.map(([kk,lb,v,tg])=>[`${kk}, ${lb}`,tg==='txt'?v:`${fmt(v)} ${LU()}`]),...d._x.filter((x,i)=>!DUPX.includes(i)).map(([lb,v,fl])=>[lb,fl==='txt'?v:`${fmt(v)} ${LU()}`]),[`U, upstream (${fit})`,`${up_} D = ${fmt(upmm)} ${LU()}`],['Dn, downstream',`${dn_} D = ${fmt(dnmm)} ${LU()}`]],note:'Preliminary layout values (standard or safe-side). Confirm with the vendor drawing.'});
}
function keep(f){const y=scrollY;f();save();render();scrollTo(0,y);}
function bind(fitKey){
 bindSeg('fmcat',x=>keep(()=>{S.cat=x;S.t=KEYS[x].includes(S.t)?S.t:KEYS[x][0];}));
 bindSeg('fmt',x=>keep(()=>{S.t=x;}));
 bindSeg('fmend',x=>keep(()=>{S.end[S.t]=x;}));
 bindSeg('fmcls',x=>keep(()=>{S.c=x;}));
 const s=P.querySelector('#fmSize');s.onchange=()=>{const y=scrollY;if(typeof setSel==='function')setSel(s.value);else{SEL=s.value;render();}scrollTo(0,y);};
 const b=P.querySelector('#fmBeta');if(b)b.onchange=()=>keep(()=>{S.beta=b.value;});
 const f=P.querySelector('#fmFit');if(f)f.onchange=()=>keep(()=>{S[fitKey]=f.value;});
}
render();
window.renderFM=()=>{const y=scrollY;render();scrollTo(0,y);};
window.__FM_T=T;window.__FM_SET=o=>{Object.assign(S,o);render();};
}
})();
