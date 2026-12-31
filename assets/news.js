/* What's new: a small card shown once per release, bottom right. Newest first; bump nothing else, the first id is the release. */
(function(){
const NEWS=[
{id:'2026-12-31pidpdf',date:'31 Dec 2026',tag:'Update',title:'P&ID symbols: free printable PDF',text:'All 213 symbols with their names on one A3 sheet, printed on both sides: lines, valves, fittings, instruments, equipment, fire and safety. Free for everyone, no sign-up.',href:'pid-symbols.html'},
{id:'2026-12-30stdc',date:'30 Dec 2026',tag:'New page',title:'Piping standards compared: ASME, EN, IS, JIS',text:'Pick a size and see pipe, elbows, valve lengths and the nearest material grades in each standard. Compare any two flanges: choose the standard, rating and size of each and see the differences, with pressure ratings at your design temperature. Free for everyone. Pro users also see whether the two flanges bolt together, with both bolt patterns drawn to scale.',href:'piping-standards-comparison.html'},
{id:'2026-12-29cmp3d',date:'29 Dec 2026',tag:'New page',title:'Centrifugal compressor in 3D',text:'A barrel compressor in full detail: curved-blade impellers, diaphragms, dry gas seals, bearings and the bundle pull. Around it the suction and discharge piping, anti-surge loop with a surge demo, spring supports, platforms and the maintenance layout. For Pro users.',href:'centrifugal-compressor-3d.html'},
{id:'2026-12-28bft3d',date:'28 Dec 2026',tag:'New page',title:'Butterfly valve types in 3D',text:'One detailed butterfly valve in 3D: switch between concentric, single, double and triple offset, and flanged, lug or wafer bodies. Pull every part apart, cut it open, watch where the seat rubs as the disc turns and see the three offsets from the top. For Pro users.',href:'butterfly-valve-types-3d.html'},
{id:'2026-12-25cvs3d',date:'25 Dec 2026',tag:'New page',title:'Control valve stations in 3D',text:'Five typical control valve station layouts in 3D: bypass beside, U-type with risers, bypass above, no bypass and two valves in parallel. See block valves, drains, reducers, flanges, supports and the space to operate and remove the valve.',href:'control-valve-station-3d.html'},
{id:'2026-12-22mock',date:'22 Dec 2026',tag:'New page',title:'Piping mock interview',text:'Practise a piping interview for your level: fresher (free), junior, mid-level or senior. 15 questions in 20 minutes, no answers until the end, then your rating, weak topics and the best answer to every question. New questions each time.',href:'piping-mock-interview.html'},
{id:'2026-12-18sph3d',date:'18 Dec 2026',tag:'New page',title:'Spherical tank (LPG sphere) in 3D',text:'A typical LPG sphere in 3D: legs with bracing and fireproofing, spiral stair, top platform with safety valves and tail pipes, hinged manholes, bottom nozzle with remote shut-off valve. Cut-away, fill and safety valve animations. For Pro users.',href:'spherical-tank-3d.html'},
{id:'2026-12-15lsr',date:'15 Dec 2026',tag:'New page',title:'Layout & safety rules',text:'42 rules for spacing, pipe racks, supports, access, safety, HSE, tanks and thumb rules. Each one shows what you gain by following it and what can go wrong if you don\'t.',href:'layout-safety-rules.html'},
{id:'2026-12-10fm',date:'10 Dec 2026',tag:'New page',title:'Flow meters',text:'Orifice, Venturi, nozzle, V-cone, wedge, averaging pitot, mag, vortex, Coriolis, turbine and ultrasonic meters with layout dimensions on front and side drawings, Class 150 to 600, plus straight runs.',href:'flow-meters.html'},
{id:'2026-12-10vd',date:'10 Dec 2026',tag:'Pro',title:'Vendor drawing checker',text:'Drop a vendor GA, valve or skid drawing and Pipe Ref flags errors inside it: nozzle table against the views, ratings against design conditions, test pressure, weights and TBA values. Cloud them and download the PDF with comments.',href:'vendor-drawing-checker.html'},
{id:'2026-12-10ik',date:'10 Dec 2026',tag:'Pro',title:'Iso checker',text:'Check an isometric against its P&ID, piping spec, stress iso and previous revision on one screen. Pipe Ref runs the first-pass checks; you work through the checklist and download the report.',href:'iso-checker.html'},
{id:'2026-12-09ac',date:'9 Dec 2026',tag:'New',title:'Air cooled heat exchanger in 3D',text:'Fans push air up through finned tubes while the hot fluid cools in two passes. Change the air temperature and fan speed, trip a fan or foul the fins. In How it works.',href:'air-cooled-heat-exchanger-3d.html'},
{id:'2026-12-09hx',date:'9 Dec 2026',tag:'New',title:'Shell and tube heat exchanger in 3D',text:'Hot oil in the shell, cooling water in the tubes, both coloured by temperature. Change the flows and fouling, compare counterflow and co-current, and watch the duty and LMTD. In How it works.',href:'shell-and-tube-heat-exchanger-3d.html'},
{id:'2026-12-09pc',date:'9 Dec 2026',tag:'New',title:'Progressive cavity pump in 3D',text:'Watch a corkscrew rotor roll in a rubber stator and the cavities carry the liquid. Compare slip for water, oil and paste, and see why it must never run dry. In How it works.',href:'progressive-cavity-pump-3d.html'},
{id:'2026-12-09rp',date:'9 Dec 2026',tag:'New',title:'Piston pump (triplex) in 3D',text:'A triplex plunger pump in motion: crank, plungers and check valves. Compare one cylinder with three, block the discharge and watch the relief valve lift. In How it works.',href:'piston-pump-3d.html'},
{id:'2026-12-09jp',date:'9 Dec 2026',tag:'New',title:'Jet pump (eductor) in 3D',text:'Watch a jet drag in a second liquid with no moving parts. Change the motive and back pressure, see the pressure line, back-flow and cavitation. In How it works.',href:'jet-pump-3d.html'},
{id:'2026-12-08cp',date:'8 Dec 2026',tag:'New',title:'Centrifugal pump in 3D',text:'Start a pump, throttle it along its curve, push it into cavitation, cut it open and pull it apart. In How it works.',href:'centrifugal-pump-3d.html'},
{id:'2026-12-08v3',date:'8 Dec 2026',tag:'New',title:'Valves in 3D: How it works',text:'Gate, globe, swing check, lift check, ball, plug and butterfly valves in 3D. Open and close them, cut them open, watch the flow and pull them apart.',href:'gate-valve-3d.html'},
{id:'2026-12-07tp',date:'7 Dec 2026',tag:'New tool',title:'Hydrotest pack builder',text:'Upload your line list and get test packs grouped by medium, class and area, with the test pressure of each pack. Works with the P&ID line list too.',href:'hydrotest-pack-builder.html'},
{id:'2026-12-07pj',date:'7 Dec 2026',tag:'Pro',title:'Saved projects',text:'Keep a job\'s P&IDs (with revisions), isometrics and piping spec in one project, then load them in every Smart tool without uploading again. Stored in your browser only.',href:'pro.html'},
{id:'2026-12-07l',date:'7 Dec 2026',tag:'New tool',title:'P&ID line list extractor',text:'Drop your P&ID PDFs and get every line number as a line list: size, service, number, class and insulation, with missing numbers and class conflicts flagged.',href:'pid-line-list.html'},
{id:'2026-12-07p',date:'7 Dec 2026',tag:'New tool',title:'P&ID revision compare',text:'Load Rev A and Rev B of your P&IDs and see every change clouded in red and green. Sheets pair by drawing number; changed lines, valves and tags are listed with Pro.',href:'pid-compare.html'},
{id:'2026-12-07a',date:'7 Dec 2026',tag:'New tool',title:'Flange identifier',text:'Measured an old flange? Enter OD, bolt circle, bolt count and hole size to find its ASME B16.5 or B16.47 size and class. With a how-to-measure guide and printable checklist.',href:'flange-identifier.html'},
{id:'2026-12-06r',date:'6 Dec 2026',tag:'Pro',title:'Check isometrics against the P&ID',text:'In P&ID take-off, drop the isometrics for the lines and see size, piping class, valve and tag mismatches line by line.',href:'pid-takeoff.html'},
{id:'2026-12-06q',date:'6 Dec 2026',tag:'New tool',title:'Iso MTO extractor',text:'Drop isometric PDFs or PCF files and get one combined MTO: pipe in metres, fittings, flanges, valves, gaskets and bolts by size, split shop and field.',href:'iso-mto.html'},
{id:'2026-12-06p',date:'6 Dec 2026',tag:'New',title:'Pipe Ref Pro',text:'Everything stays free. Pro adds an Excel calculator pack, a CAD symbol library, Excel reports and saved workspaces for the P&ID take-off, spec assistant and iso compare. ₹199 a month or ₹1,499 a year.',href:'pro.html'},
{id:'2026-12-05s',date:'5 Dec 2026',tag:'New',title:'Secondary steel supports in 3D',text:'Cantilevers, knee braces, wall and vessel brackets, T- and L-posts, sleepers, goal posts, box frames, trapezes and intermediate rack beams, with members, design checks and when to use each.',href:'secondary-steel-supports.html'},
{id:'2026-12-05d',date:'5 Dec 2026',tag:'New',title:'Sample piping project: Unit 100',text:'A complete fictional crude charge and preheat area: interactive P&ID, line list, equipment and piping classes, with the reason behind every design choice.',href:'sample-project.html'},
{id:'2026-12-03n',date:'3 Dec 2026',tag:'New',title:'Industry news, updated daily',text:'Oil and gas, power, renewables and water treatment headlines: new projects, tenders, EPC awards and technology, filtered by topic and region.',href:'industry-news.html'},
{id:'2026-12-03o',date:'3 Dec 2026',tag:'New',title:'Offshore piping section',text:'Materials, topsides layout, supports and loads, compact flanges and hubs, offshore systems and interview Q&A, plus erosional velocity and offshore support load calculators.',href:'offshore-piping.html'},
{id:'2026-11-30a',date:'30 Nov 2026',tag:'New',title:'Four new calculators',text:'Line sizing and pressure drop, NPSH available, flange bolt torque, and insulation heat loss and weight.',href:'line-sizing-pressure-drop.html'},
{id:'2026-11-28d',date:'28 Nov 2026',tag:'New',title:'Discussions are now topic chat rooms',text:'Chat with other engineers about layout, S3D, stress, materials, site work and careers. Messages appear straight away.',href:'discussions.html'},
{id:'2026-11-28b',date:'28 Nov 2026',tag:'New',title:'Engineering books (PDF)',text:'Practical PDF books for engineers and designers, starting with From P&ID to Routed Line. Read the first pages free.',href:'books.html'},
{id:'2026-11-27a',date:'27 Nov 2026',tag:'New',title:'Elbow nozzle calculator',text:'Enter bend length, nozzle length, bend angle and radius to get tangent and arc lengths, developed length and end offsets, with a drawing to scale.',href:'elbow-nozzle.html'},
{id:'2026-11-26a',date:'26 Nov 2026',tag:'New',title:'Piping spec assistant',text:'Open your piping spec PDF and search the gasket, bolting, branch fitting or valve for a class and size. Rows and page numbers, and the PDF never leaves your browser.',href:'piping-spec-assistant.html'},
{id:'2026-11-24c',date:'24 Nov 2026',tag:'New',title:'Control valve station layout types',text:'Nine arrangements drawn in 2D, from bypass beside or above to angle, three-way and self-acting valves, with where each fits and its limits.',href:'control-valve-station-layout-types.html'},
{id:'2026-11-24b',date:'24 Nov 2026',tag:'New',title:'Daily piping challenge',text:'A new piping question on the homepage every day, with the answer, the guide and the tool behind it. Keep your streak going.',href:'./'},
{id:'2026-11-24a',date:'24 Nov 2026',tag:'New',title:'AutoCAD and BricsCAD commands for piping',text:'Searchable commands and aliases, piping workflows for isometrics, P&IDs and take-offs, and a printable cheat sheet.',href:'cad-commands-piping.html'},
{id:'2026-11-23b',date:'23 Nov 2026',tag:'New',title:'Eight instrument and electrical guides',text:'Control valve stations, thermowells, pressure taps, level bridles, instrument tubing, earthing and bonding, insulating flange kits and cable trays on racks.',href:'guides.html'},
{id:'2026-11-23a',date:'23 Nov 2026',tag:'New tool',title:'Instrument tag decoder',text:'Type a tag like FIC-101 or LAHH-3301 and read each letter, the loop number and what the piping layout must allow for.',href:'instrument-tag-decoder.html'},
{id:'2026-11-22d',date:'22 Nov 2026',tag:'New',title:'Two more guides',text:'P&ID valve symbols with drawings, and how to calculate pipe cut length from an isometric.',href:'pid-valve-symbols.html'},
{id:'2026-11-22c',date:'22 Nov 2026',tag:'New',title:'Piping guides',text:'Ten short guides: gate vs globe valves, pipe schedules, weld neck vs slip-on, RF vs RTJ, trunnions, supports, expansion loops, hydrotest, elbows and line blinds.',href:'guides.html'},
{id:'2026-11-22b',date:'22 Nov 2026',tag:'New tool',title:'Hydrotest pressure calculator',text:'B31.3 and B31.1 test pressure with static head at low points, a yield check, the B16.5 flange limit and the water volume.',href:'hydrotest-pressure.html'},
{id:'2026-11-22a',date:'22 Nov 2026',tag:'Update',title:'Where to support',text:'New on the Pipe supports page: typical support arrangements at pumps, exchangers, columns, relief valves, racks, control valve stations, tank nozzles and small-bore branches.',href:'pipe-supports.html#where-to-support'},
{id:'2026-11-21c',date:'21 Nov 2026',tag:'Update',title:'Flange joint: more gaskets, bolting and sizes',text:'Ring joint and kammprofile gaskets, B7M, L7M and B8 Class 2 bolting, lubricant choice, B16.47 large flanges and a full bolt table you can download.',href:'flange-joint.html'},
{id:'2026-11-21c',date:'21 Nov 2026',tag:'New tool',title:'P&ID take-off from PDF',text:'Open a PDF P&ID, teach each symbol once, and get valve, flange and tee counts for every line. The file never leaves your computer.',href:'pid-takeoff.html'},
{id:'2026-11-21b',date:'21 Nov 2026',tag:'New page',title:'Refinery units for piping engineers',text:'Follow a barrel of crude through the refinery, then see each unit with its typical conditions and the piping watch-outs.',href:'refinery-units.html'},
{id:'2026-11-21a',date:'21 Nov 2026',tag:'New page',title:'Piping fundamentals',text:'Learn piping step by step: scroll to build a small piping system, then see how it is designed on a real job. Switch to a normal reading view any time.',href:'piping-basics.html'},
{id:'2026-11-20a',date:'20 Nov 2026',tag:'Update',title:'More pipe supports in 3D',text:'Added the variable spring support (base type), rigid strut and expansion bellows.',href:'pipe-supports.html'},
{id:'2026-11-19a',date:'19 Nov 2026',tag:'New page',title:'Instrument straight runs',text:'Orifice plate straight lengths (ISO 5167-2) in D and mm, plus flowmeters and control valves.',href:'straight-runs.html'},
{id:'2026-11-18d',date:'18 Nov 2026',tag:'New tool',title:'Pipe cut length calculator',text:'Iso dimension minus fitting take-outs and weld gaps, with a cut list you can copy or print.',href:'cut-length.html'},
{id:'2026-11-18b',date:'18 Nov 2026',tag:'New page',title:'Piping glossary',text:'395 piping terms and abbreviations, from FOT and BOP to FFW and PWHT, each linked to its page.',href:'glossary.html'},
{id:'2026-11-18',date:'18 Nov 2026',tag:'Site',title:'Pipe Ref is now piperef.net',text:'Old piperef.site links still work and forward to the same page.',href:null},
{id:'2026-11-17c',date:'17 Nov 2026',tag:'New page',title:'Piping interview questions',text:'106 questions with answers, from fresher to senior, filter by level and topic.',href:'interview-questions.html'},
{id:'2026-11-17b',date:'17 Nov 2026',tag:'New page',title:'Large flanges, ASME B16.47',text:'NPS 26 to 60, Series A and B, with a check that flags where the two series differ.',href:'large-flanges.html'},
{id:'2026-11-17a',date:'17 Nov 2026',tag:'New page',title:'Isometric symbols and conventions',text:'73 iso symbols, how isos are dimensioned and read, and an annotated sample.',href:'isometric-symbols.html'},
{id:'2026-11-16b',date:'16 Nov 2026',tag:'New tool',title:'Branch reinforcement check',text:'ASME B31.3 304.3.3 area replacement with a plain-language result and a section sketch.',href:'branch-reinforcement.html'},
{id:'2026-11-16a',date:'16 Nov 2026',tag:'New pages',title:'Knowledge base, lessons learned and discussions',text:'150 Q&As, rework and safety cases, and a moderated forum.',href:'knowledge-base.html'}
];
const SHOW=4,KEY='piperef_news_seen',latest=NEWS[0].id;
const get=()=>{try{return localStorage.getItem(KEY)}catch(e){return latest}},set=()=>{try{localStorage.setItem(KEY,latest)}catch(e){}};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function css(){if(document.getElementById('news-css'))return;const st=document.createElement('style');st.id='news-css';st.textContent=`
.nw{position:fixed;right:20px;bottom:20px;z-index:60;width:min(370px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 40px));display:flex;flex-direction:column;background:var(--sheet,#fff);color:var(--ink,#0F1B2D);border:1px solid var(--rule-strong,#D5DCE6);border-radius:16px;box-shadow:0 18px 50px rgba(15,27,45,.22);overflow:hidden;animation:nwIn .28s ease-out}
@keyframes nwIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nw{animation:none}}
.nw-h{display:flex;align-items:center;gap:10px;padding:14px 14px 10px 18px}
.nw-h b{font-size:16px;flex:1}.nw-h .dot{width:8px;height:8px;border-radius:50%;background:var(--accent,#1849A9)}
.nw-x{width:32px;height:32px;border:0;border-radius:8px;background:none;color:var(--muted,#5B6B80);font-size:20px;line-height:1;cursor:pointer}
.nw-x:hover{background:rgba(24,73,169,.08)}
.nw-l{list-style:none;margin:0;padding:0 8px;overflow-y:auto}
.nw-i a,.nw-i div.nw-c{display:block;padding:10px 10px 11px;border-radius:10px;color:inherit;text-decoration:none}
.nw-i a:hover,.nw-i a:focus-visible{background:rgba(24,73,169,.06)}
.nw-i+.nw-i{border-top:1px solid var(--rule,#E6EBF2)}
.nw-m{display:flex;gap:8px;align-items:center;font-size:11.5px;color:var(--muted,#5B6B80);margin-bottom:3px}
.nw-t{font-size:11px;font-weight:700;padding:1px 7px;border-radius:99px;background:rgba(24,73,169,.1);color:var(--accent,#1849A9)}
.nw-i strong{display:block;font-size:14px;line-height:1.35}.nw-i span.d{display:block;font-size:13px;line-height:1.45;color:var(--ink-2,#3B4A5E);margin-top:2px}
.nw-i.new strong::after{content:'New';margin-left:6px;font-size:10.5px;font-weight:700;color:#147A4A;vertical-align:1px}
.nw-f{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:10px 14px 14px 18px;border-top:1px solid var(--rule,#E6EBF2)}
.nw-f small{font-size:12px;color:var(--muted,#5B6B80)}
.nw-ok{height:34px;padding:0 16px;border:0;border-radius:8px;background:var(--accent,#1849A9);color:#fff;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
[data-theme=dark] .nw{box-shadow:0 18px 50px rgba(0,0,0,.5)}[data-theme=dark] .nw-i.new strong::after{color:#7ED6A8}
@media (max-width:600px){.nw{right:12px;left:12px;bottom:12px;width:auto;max-height:55vh}.nw-i span.d{display:none}.nw-i a,.nw-i div.nw-c{padding:8px 10px}}
@media print{.nw{display:none}}`;document.head.appendChild(st);}
function show(all){
 if(document.querySelector('.nw'))return;css();
 const seen=get(),idx=NEWS.findIndex(n=>n.id===seen),fresh=idx<0?NEWS.length:idx;
 const list=all?NEWS:NEWS.slice(0,idx<0?SHOW:Math.max(SHOW,Math.min(fresh,6)));
 const here=location.pathname.split('/').pop()||'index.html';
 const el=document.createElement('section');el.className='nw';el.setAttribute('role','dialog');el.setAttribute('aria-modal','false');el.setAttribute('aria-labelledby','nwH');
 el.innerHTML=`<div class="nw-h"><span class="dot" aria-hidden="true"></span><b id="nwH">What's new on Pipe Ref</b><button class="nw-x" type="button" aria-label="Close">×</button></div>
 <ul class="nw-l">${list.map((n,i)=>{const body=`<div class="nw-m"><span class="nw-t">${esc(n.tag)}</span>${esc(n.date)}</div><strong>${esc(n.title)}</strong><span class="d">${esc(n.text)}</span>`;
  const cls='nw-i'+(i<fresh&&idx>=0?' new':'');
  return `<li class="${cls}">${n.href&&n.href!==here?`<a href="${n.href}">${body}</a>`:`<div class="nw-c">${body}</div>`}</li>`;}).join('')}</ul>
 <div class="nw-f"><small>Spot a mistake? <a href="contact.html">Tell us</a></small><button class="nw-ok" type="button">Got it</button></div>`;
 document.body.appendChild(el);
 const close=()=>{set();el.remove();document.removeEventListener('keydown',key);};
 const key=e=>{if(e.key==='Escape')close();};
 el.querySelector('.nw-x').onclick=close;el.querySelector('.nw-ok').onclick=close;
 el.querySelectorAll('a').forEach(a=>a.addEventListener('click',set));
 document.addEventListener('keydown',key);
 if(all)el.querySelector('.nw-ok').focus({preventScroll:true});}
window.showNews=()=>show(true);
const s=get();
if(s!==latest&&!matchMedia('(max-width:760px)').matches&&!/[?&]nonews\b/.test(location.search))setTimeout(()=>show(false),2500);
})();
