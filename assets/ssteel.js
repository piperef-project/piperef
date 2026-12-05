/* Secondary steel supports: 3D gallery of support steel types. Loaded only on secondary-steel-supports.html. */

import * as THREE from './three/three.module.min.js';
import {OrbitControls} from './three/OrbitControls.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';
const panel=document.getElementById('p-ssup');
if(!document.getElementById('ss-css')){const st=document.createElement('style');st.id='ss-css';st.textContent='#p-ssup{--sp-stage:radial-gradient(120% 90% at 50% 15%,#FFFFFF 0%,#EEF2F7 65%,#E2E8F0 100%)}\n:root[data-theme="dark"] #p-ssup{--sp-stage:radial-gradient(120% 90% at 50% 15%,#22324D 0%,#152238 65%,#0E1828 100%)}\n#p-ssup .sp-chips{display:flex;flex-wrap:wrap;gap:6px}\n#p-ssup .sp-chips button{border:1px solid var(--rule);background:var(--sheet);border-radius:999px;padding:6px 12px;font-size:13px;color:var(--ink-2)}\n#p-ssup .sp-chips button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:550}\n#p-ssup .sp-viewer{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(300px,1fr);border:1px solid var(--rule);border-radius:14px;overflow:hidden;background:var(--sheet)}\n#p-ssup .sp-stage{position:relative;background:var(--sp-stage);min-height:460px;overflow:hidden}#p-ssup .sp-viewer{min-width:0}#p-ssup .sp-stage,#p-ssup .sp-info{min-width:0}\n#p-ssup .sp-poster{position:absolute;inset:8% 6%;width:88%;height:84%;object-fit:contain;pointer-events:none}\n#p-ssup .sp-stage canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;cursor:grab;touch-action:none}\n#p-ssup .sp-stage canvas:active{cursor:grabbing}\n#p-ssup .sp-tools{position:absolute;left:12px;bottom:12px;display:flex;gap:6px;flex-wrap:wrap}\n#p-ssup .sp-tools button{display:flex;align-items:center;gap:6px;height:32px;padding:0 11px;border:1px solid var(--rule);border-radius:8px;background:color-mix(in srgb,var(--sheet) 88%,transparent);backdrop-filter:blur(6px);font-size:12.5px;color:var(--ink-2)}\n#p-ssup .sp-tools button[aria-pressed="true"]{color:var(--accent);border-color:var(--accent-line);background:var(--accent-soft)}\n#p-ssup .sp-tools svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n#p-ssup .sp-hint{position:absolute;right:14px;bottom:18px;font-size:12px;color:var(--muted);pointer-events:none}\n#p-ssup .sp-nav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%;border:1px solid var(--rule);background:color-mix(in srgb,var(--sheet) 85%,transparent);display:grid;place-items:center;z-index:2}\n#p-ssup .sp-nav svg{width:18px;height:18px;fill:none;stroke:var(--ink-2);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}\n#p-ssup .sp-nav.sp-prev{left:12px}\n#p-ssup .sp-nav.sp-next{right:12px}\n#p-ssup .sp-info{padding:24px 24px 22px;display:flex;flex-direction:column;gap:16px;border-left:1px solid var(--rule)}\n#p-ssup .sp-kicker{font-size:12.5px;color:var(--muted)}\n#p-ssup .sp-info h3{font-size:22px;line-height:1.2;margin-top:4px}\n#p-ssup .sp-tag{display:inline-block;font-size:12px;font-weight:550;padding:3px 8px;border-radius:6px;background:var(--accent-soft);color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent-line)}\n#p-ssup .sp-tag.sp-fab{background:var(--paper-2);color:var(--muted);box-shadow:inset 0 0 0 1px var(--rule)}\n#p-ssup .sp-fn{font-size:15.5px;line-height:1.55;color:var(--ink-2)}\n#p-ssup .sp-dirs{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}\n#p-ssup .sp-dir{display:flex;flex-direction:column;align-items:center;gap:3px;padding:10px 4px 8px;border-radius:10px;border:1px solid var(--rule);font-size:12px;color:var(--muted);text-align:center}\n#p-ssup .sp-dir svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\n#p-ssup .sp-dir b{font-weight:550;font-size:11.5px}\n#p-ssup .sp-dir.R{background:var(--accent-soft);border-color:var(--accent-line);color:var(--accent)}\n#p-ssup .sp-dir.P{color:var(--hi-ink);background:var(--hi);border-color:transparent}\n#p-ssup .sp-key{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:7px}\n#p-ssup .sp-key i{width:22px;height:3px;border-radius:2px;background:var(--accent)}\n#p-ssup .sp-use{font-size:13.5px;color:var(--ink-2);padding-top:14px;border-top:1px solid var(--rule);margin-top:auto}\n#p-ssup .sp-use b{color:var(--ink);font-weight:600}\n#p-ssup .sp-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-top:18px}\n#p-ssup .sp-tile{display:flex;flex-direction:column;border:1px solid var(--rule);border-radius:12px;background:var(--sheet);overflow:hidden;text-align:left;padding:0;transition:border-color .15s,box-shadow .15s}\n#p-ssup .sp-tile:hover{border-color:var(--accent-line)}\n#p-ssup .sp-tile[aria-current="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent-soft)}\n#p-ssup .sp-tile .sp-th{aspect-ratio:4/3;background:var(--sp-stage);display:block}\n#p-ssup .sp-tile img{width:100%;height:100%;object-fit:cover;display:block}\n#p-ssup .sp-tile .sp-tx{padding:10px 12px 12px;display:grid;gap:2px}\n#p-ssup .sp-tile b{font-size:13.5px;font-weight:600;color:var(--ink)}\n#p-ssup .sp-tile small{font-size:12px;color:var(--muted)}\n#p-ssup .sp-note{margin-top:22px;font-size:12.5px;color:var(--muted);max-width:80ch}\n#p-ssup .sp-fallback{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:var(--muted)}\n@media (max-width:900px){#p-ssup .sp-viewer{grid-template-columns:minmax(0,1fr)}#p-ssup .sp-info{border-left:0;border-top:1px solid var(--rule)}#p-ssup .sp-stage{min-height:0;height:340px}}\n@media (max-width:520px){#p-ssup .sp-gal{grid-template-columns:repeat(2,1fr);gap:8px}#p-ssup .sp-info{padding:18px 16px}#p-ssup .sp-hint{display:none}#p-ssup .sp-dir{padding:8px 2px}#p-ssup .sp-tools button span{display:none}}\n@media (prefers-reduced-motion:reduce){#p-ssup .sp-tile{transition:none}}\n#p-ssup .ss-dl{display:grid;gap:10px;margin:0}#p-ssup .ss-dl div{display:grid;gap:2px}#p-ssup .ss-dl dt{font-size:12px;color:var(--muted);font-weight:600}#p-ssup .ss-dl dd{margin:0;font-size:14px;line-height:1.5;color:var(--ink-2)}#p-ssup .ss-link{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px solid var(--rule);background:var(--sheet);border-radius:12px;padding:12px 16px;margin:0 0 16px;font-size:14px}#p-ssup .ss-link a{font-weight:600}';document.head.appendChild(st);}
panel.innerHTML=`<div class="phead"><div><h1>Secondary steel supports</h1><p>The small steel that carries pipe where there is no rack beam: brackets, posts, frames and hangers. Drag a model to turn it.</p></div><div class="ctrls"><div class="sp-chips" id="sp-chips" role="group" aria-label="Filter types"></div></div></div>
<div class="ss-link"><span>Looking for shoes, guides, stops, hangers and springs?</span><a href="pipe-supports.html">Pipe support functions →</a></div>
<section class="sp-viewer" aria-label="Support steel viewer">
    <div class="sp-stage" id="sp-stage">
      <button class="sp-nav sp-prev" id="sp-prev" aria-label="Previous type"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button class="sp-nav sp-next" id="sp-next" aria-label="Next type"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
      <div class="sp-tools">
        <button id="sp-tArrows" aria-pressed="true" aria-label="Show load arrows"><svg viewBox="0 0 24 24"><path d="M12 3v15M6 12l6 6 6-6"/></svg><span>Loads</span></button>
        <button id="sp-tSpin" aria-pressed="true" aria-label="Auto rotate"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg><span>Rotate</span></button>
        <button id="sp-tReset" aria-label="Reset view"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg><span>Reset</span></button>
      </div>
      <div class="sp-hint">Drag to turn · scroll or pinch to zoom</div>
    </div>
    <div class="sp-info" id="sp-info"></div>
  </section>
  <div class="sp-gal" id="sp-gal"></div>
  <p class="sp-note">Models are simplified illustrations, not to scale. Member sizes come from the support steel calculation or the project's standard support drawings, and the civil or structural team checks loads on the main structure, foundations and anchor bolts.</p>`;
/* ============================================================ catalogue: secondary steel support types (generic, not to scale) */
const GROUPS={cant:'Cantilevers & brackets',post:'Posts from floor',frame:'Frames',hang:'Hung & rack'};
const SUP=[
 {id:'cant',g:'cant',name:'Cantilever bracket',mem:'One channel, angle or small I-section, welded or bolted to the face of a column or beam.',att:'Steel column or beam',fn:'A single member sticking out from existing steel, with the pipe resting near its end. The simplest and cheapest secondary steel.',chk:'Bending and shear at the root, tip deflection, the weld or bolts at the root, and twisting of the host column or beam.',when:'Use for one or two light lines running alongside a column or beam. Avoid long reaches and heavy lines: the root moment grows with the reach, so use a knee brace instead.'},
 {id:'knee',g:'cant',name:'Knee-braced bracket',mem:'Channel or I-section arm with an angle brace from the arm back down to the column.',att:'Steel column',fn:'A cantilever with a diagonal brace underneath. The brace turns most of the bending into axial load, so the arm can reach further or carry more.',chk:'Arm bending between the column and the brace, brace buckling in compression, and both end connections.',when:'Use when a plain cantilever is too long or too heavy, typically for reaches beyond about a metre or several lines. Keep the brace clear of the pipe and of access.'},
 {id:'wall',g:'cant',name:'Wall bracket on base plate',mem:'Channel or angle arm welded to a base plate fixed with anchor bolts.',att:'Concrete wall, column or building face',fn:'A cantilever fixed to concrete instead of steel. The base plate and anchor bolts carry the root moment into the wall.',chk:'Arm bending, base plate thickness, anchor bolt tension and shear, and edge distances in the concrete.',when:'Use along buildings, walls and concrete columns. Check anchor bolt capacity and edge distance with the civil team; fix to cast-in plates where possible.'},
 {id:'vessel',g:'cant',name:'Vessel bracket on clip',mem:'Channel or angle bracket bolted to clips (cleats) welded to the vessel shell by the vessel fabricator.',att:'Vessel or column shell, through clips',fn:'Carries vertical lines that run down the side of a tall vessel. The pipe hangs from a riser clamp sitting on the bracket.',chk:'Bracket bending, bolts to the clip, and the clip load on the shell, which the vessel engineer must check for local stress.',when:'Use for lines running down towers and tall vessels. Clip positions must be given to the vessel vendor early: no welding to the shell after it is built and stress relieved.'},
 {id:'tpost',g:'post',name:'T-post',mem:'Single I-section or square tube post with a short cross beam on top, on a base plate with anchor bolts.',att:'Paving, foundation or platform',fn:'A post standing on the floor with a cross arm on top, carrying one line or a small group on each side.',chk:'Post buckling, base plate and anchor bolts, and the unbalanced moment if lines are on one side only.',when:'Use for lines near grade or on platforms where there is no overhead steel. Balance the lines either side of the post where possible.'},
 {id:'lpost',g:'post',name:'L-post',mem:'Single post with one arm to the side, on a base plate with anchor bolts.',att:'Paving, foundation or platform',fn:'Like a T-post but with the arm on one side only, so the post can stand clear of the pipe, for example next to a pump or an access way.',chk:'The post takes the full moment from the arm: post bending, base plate and anchor bolt tension.',when:'Use when the post cannot stand under the line. Prefer a T-post or goal post when space allows, because they carry load more directly.'},
 {id:'stanch',g:'post',name:'Pipe post (stanchion)',mem:'A short length of pipe or tube as the post, with a cap plate on top and a base plate below.',att:'Paving, foundation or platform',fn:'A simple post under a single line, often at pump suction or discharge or under a low elbow.',chk:'Post buckling, base plate, anchor bolts, and lateral load if the line is guided on it.',when:'Use for single lines close to grade. Where the height must be adjusted on site, use an adjustable base support instead.'},
 {id:'sleeper',g:'post',name:'Concrete sleeper',mem:'Low concrete beam at grade with a steel angle or plate cast into the top.',att:'Ground (its own foundation)',fn:'Carries groups of lines a short height above grade in pipeways and offsites. The embedded steel gives a surface for shoes to slide on and for guides and stops to be welded.',chk:'Embedded plate anchorage, friction loads from the lines, and settlement of the foundation.',when:'Use in pipeways, tank farms and long offsite runs. Keep enough height under the lines for drains and inspection.'},
 {id:'goal',g:'frame',name:'Goal post (portal)',mem:'Two posts and a cross beam, usually I-sections, on base plates.',att:'Paving, foundation or platform',fn:'A small portal frame with the lines resting on the top beam. Stiffer and stronger than a single post for several lines.',chk:'Beam bending, post buckling, frame sway under lateral load, and base plates.',when:'Use for groups of lines where there is no rack or overhead steel. Add a knee brace or fixed bases if lateral loads are large.'},
 {id:'tier',g:'frame',name:'Two-tier goal post',mem:'Two posts with two cross beams at different heights.',att:'Paving, foundation or platform',fn:'A goal post with a second level, so two layers of lines share one frame, much like a small pipe rack bent.',chk:'Each beam, the posts for combined load, and frame sway.',when:'Use for many lines in a tight area. Keep enough vertical space between tiers for shoes, insulation and maintenance.'},
 {id:'box',g:'frame',name:'Closed (box) frame',mem:'Two posts with a bottom and a top beam forming a closed ring around the pipe.',att:'Paving, platform or between steel',fn:'Surrounds the pipe so it can be guided or held down in every direction across the line.',chk:'All four members in bending, and the connections for uplift and lateral load.',when:'Use where the stress engineer needs a guide or hold-down and there is nothing above to fix to, or where uplift is expected.'},
 {id:'trapeze',g:'hang',name:'Trapeze on rods',mem:'A channel or angle cross member hung on two threaded rods from steel above.',att:'Beam or slab overhead',fn:'Hangs one or several lines from overhead steel. The rods only take tension, so the trapeze can swing sideways.',chk:'Rod tension, cross member bending, and the beam clamp or lug on the overhead steel.',when:'Use for light lines under racks, platforms and buildings. Not suitable where the line needs a guide or must resist lateral or uplift loads.'},
 {id:'hframe',g:'hang',name:'Inverted goal post (rigid hanger)',mem:'Two angle or channel drops welded or bolted to the steel above, with a cross member at the bottom.',att:'Beam overhead',fn:'A rigid frame hanging from the steel above. Unlike a trapeze it does not swing, so it can take sideways loads and act as a guide.',chk:'Drop members in bending and tension, the connections to the overhead beam, and sway.',when:'Use instead of a trapeze when the line must be guided or carries lateral loads from wind, surge or relief valves.'},
 {id:'inter',g:'hang',name:'Intermediate beam on a rack',mem:'Small I-section or channel spanning between two longitudinal beams (stringers) of the rack.',att:'Pipe rack stringers',fn:'Gives small-bore lines an extra support halfway between rack bents, because small pipe cannot span the full bent spacing.',chk:'Beam bending, connections to the stringers, and the extra load on the stringers.',when:'Use when small lines on a rack need shorter spans than the bent spacing. Group the small lines together so one intermediate beam serves them all.'},
];

/* ============================================================ renderer and scene */
const stage=document.getElementById('sp-stage');
let renderer=null,no3d=false;
const poster=document.createElement('img');poster.className='sp-poster';poster.alt='';poster.setAttribute('aria-hidden','true');stage.prepend(poster);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(32,1,0.1,200);
let controls;
const key=new THREE.DirectionalLight(0xffffff,1.7);key.position.set(6,12,8);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-10,right:10,top:10,bottom:-10});key.shadow.bias=-0.0005;key.shadow.radius=5;
const fill=new THREE.HemisphereLight(0xffffff,0x7d8b9a,.5);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:.15}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
scene.add(key,fill,ground);
function setupRenderer(r){r.setPixelRatio(Math.min(devicePixelRatio,2));r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;}
function init3D(){if(renderer||no3d)return;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){no3d=true;stage.insertAdjacentHTML('beforeend','<div class="sp-fallback">3D view needs WebGL, which this browser has turned off.</div>');return;}
 setupRenderer(renderer);stage.prepend(renderer.domElement);
 const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
 controls=new OrbitControls(camera,renderer.domElement);Object.assign(controls,{enableDamping:true,dampingFactor:.08,autoRotate:false,autoRotateSpeed:1.1,minDistance:4,maxDistance:60,maxPolarAngle:Math.PI*.9});
 startLoop();show(cur);poster.remove();}

/* ============================================================ materials */
const mat=(c,m=.3,r=.55,x={})=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,...x});
const M={pipe:mat(0x8f99a4,.7,.38),clad:mat(0xe4e9ee,.9,.16),steel:mat(0x45678a,.35,.5),steel2:mat(0x3a5672,.35,.55),
 galv:mat(0xb3bcc6,.85,.32),zinc:mat(0x9ba6b1,.8,.38),ptfe:mat(0xf6f3ec,0,.55),ss:mat(0xe2e7ec,.95,.15),
 spring:mat(0xd9741c,.25,.42),puf:mat(0xe8c43a,0,.8),concrete:mat(0xc1bcb2,0,.95),red:mat(0xc2412a,.2,.5),
 scale:mat(0xf7f6f0,0,.5),weld:mat(0x2e3a46,.5,.6),can:mat(0x2d6db0,.35,.42,{side:THREE.DoubleSide}),snub:mat(0xc9a43c,.55,.32)};
const AC=new THREE.MeshBasicMaterial({color:0x1d5bd6,transparent:true,opacity:.95,depthTest:false});

/* ============================================================ geometry helpers. Pipe axis X, up Y, rack beam along Z */
const R=1,V=(x,y,z)=>new THREE.Vector3(x,y,z);
const add=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;o.add(x);return x;};
function along(geo,axis,len){geo.translate(0,0,-len/2);if(axis==='x')geo.rotateY(Math.PI/2);if(axis==='y')geo.rotateX(-Math.PI/2);return geo;}
const ext=(shape,len,axis)=>along(new THREE.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false,curveSegments:56}),axis,len);
function ring(ro,ri){const s=new THREE.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);const h=new THREE.Path();h.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(h);return s;}
function sector(ro,ri,a0,a1){const s=new THREE.Shape();s.absarc(0,0,ro,a0,a1,false);s.absarc(0,0,ri,a1,a0,true);s.closePath();return s;}
function pipe(o,len,{r=R,x=0,y=0,z=0,axis='x',t=.12}={}){const m=add(ext(ring(r,r-t),len,axis),M.pipe,o);m.position.set(x,y,z);return m;}
function insul(o,x0,x1,y,t=.42){const m=add(ext(ring(R+t,R+.01),x1-x0,'x'),M.clad,o);m.position.set((x0+x1)/2,y,0);
 for(const xx of [x0+.15,x1-.15]){const b=add(ext(ring(R+t+.018,R+t-.01),.06,'x'),M.galv,o);b.position.set(xx,y,0);}}
function box(o,w,h,d,m,x,y,z){const b=add(new THREE.BoxGeometry(w,h,d),m,o);b.position.set(x,y,z);return b;}
function cyl(o,r,h,m,x,y,z,axis='y',seg=40){const g=new THREE.CylinderGeometry(r,r,h,seg);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);const c=add(g,m,o);c.position.set(x,y,z);return c;}
function ibeam(o,len,{h=1.1,b=1.0,tf=.12,tw=.08,y=0,x=0,z=0,axis='z'}={}){
 const s=new THREE.Shape(),hb=b/2,hh=h/2;
 [[-hb,-hh],[hb,-hh],[hb,-hh+tf],[tw/2,-hh+tf],[tw/2,hh-tf],[hb,hh-tf],[hb,hh],[-hb,hh],[-hb,hh-tf],[-tw/2,hh-tf],[-tw/2,-hh+tf],[-hb,-hh+tf]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();
 const m=add(ext(s,len,axis),M.steel,o);m.position.set(x,y-hh,z);return m;}      /* y = top of top flange */
const nut=(o,x,y,z,r=.13,h=.1,axis='y')=>cyl(o,r,h,M.zinc,x,y,z,axis,6);
function bolt(o,x,y,z,len,axis='z',r=.055){cyl(o,r,len,M.zinc,x,y,z,axis,16);const d=len/2-.04,off=axis==='z'?[0,0,d]:axis==='x'?[d,0,0]:[0,d,0];
 nut(o,x+off[0],y+off[1],z+off[2],r*2.2,r*1.7,axis);nut(o,x-off[0],y-off[1],z-off[2],r*2.2,r*1.7,axis);}
const rod=(o,x,y0,y1,z=0,r=.075)=>cyl(o,r,Math.abs(y1-y0),M.galv,x,(y0+y1)/2,z,'y',20);
function helix(o,x,y0,y1,rad,turns,wire){const pts=[],n=turns*32;for(let i=0;i<=n;i++){const a=i/32*Math.PI*2;pts.push(V(x+Math.cos(a)*rad,y0+(y1-y0)*i/n,Math.sin(a)*rad));}
 return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,wire,12,false),M.spring,o);}
const band=(o,ro,ri,a0,a1,w,m,x,y,z=0,axis='x')=>{const b=add(ext(sector(ro,ri,a0,a1),w,axis),m,o);b.position.set(x,y,z);return b;};
function tShoe(o,{len=2.4,h=.62,base=1.1,y=0}={}){box(o,len,.1,base,M.steel2,0,y+.05,0);box(o,len,h-.16,.1,M.steel2,0,y+.1+(h-.16)/2,0);box(o,len,.06,.5,M.steel2,0,y+h-.03,0);return y+h;}
function insulatedPipe(o,yc,gap=1.45,len=6.4){pipe(o,len,{y:yc});insul(o,-len/2+.3,-gap,yc);insul(o,gap,len/2-.3,yc);}
function pipeClamp(o,x,yc,axis='x'){band(o,R+.12,R,-Math.PI/2,Math.PI/2,.34,M.steel,x,yc,0,axis);band(o,R+.12,R,Math.PI/2,Math.PI*1.5,.34,M.steel,x,yc,0,axis);
 for(const s of [-1,1])box(o,.34,.95,.1,M.steel,x,yc+R+.5,s*.12);bolt(o,x,yc+R+.78,0,.62,'z');bolt(o,x,yc+R+.28,0,.62,'z',.045);}
function clampedShoe(o){                     /* T-shoe welded to the lower halves of two bolted pipe clamps */
 box(o,2.2,.1,1.1,M.steel2,0,.05,0);box(o,2.2,.5,.1,M.steel2,0,.35,0);
 const yc=.6+.08+R;pipe(o,6.4,{y:yc});
 for(const x of [-.72,.72]){band(o,R+.08,R,Math.PI,2*Math.PI,.34,M.steel,x,yc);band(o,R+.08,R,0,Math.PI,.34,M.steel,x,yc);
  for(const s of [-1,1]){box(o,.34,.07,.36,M.steel,x,yc+.05,s*(R+.24));box(o,.34,.07,.36,M.steel,x,yc-.05,s*(R+.24));bolt(o,x,yc,s*(R+.27),.62,'y',.05);}}
 box(o,1.7,.08,.12,M.steel2,0,.62,0);
 return yc;}
function weldBead(o,x,y,z,len,axis='x'){cyl(o,.05,len,M.weld,x,y,z,axis,8);}

/* restraint arrows */
function arrow(o,from,to,both=true,r=.075){const dir=V().subVectors(to,from),L=dir.length();dir.normalize();const g=new THREE.Group();
 const head=.5,shaft=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L-(both?2:1)*head,12),AC);shaft.position.y=both?0:-head/2;g.add(shaft);
 const cone=()=>new THREE.Mesh(new THREE.ConeGeometry(r*3.2,head,20),AC);const c1=cone();c1.position.y=L/2-head/2;g.add(c1);
 if(both){const c2=cone();c2.position.y=-L/2+head/2;c2.rotation.z=Math.PI;g.add(c2);}
 g.position.copy(from).add(to).multiplyScalar(.5);g.quaternion.setFromUnitVectors(V(0,1,0),dir);g.traverse(m=>m.renderOrder=10);o.add(g);}
function rotArrow(o,c,rad){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.TorusGeometry(rad,.065,10,64,Math.PI*1.5),AC));
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.21,.5,18),AC);cone.position.set(rad,-.2,0);g.add(cone);g.rotation.y=Math.PI/2;g.position.copy(c);g.traverse(m=>m.renderOrder=10);o.add(g);}

/* ============================================================ models: BUILD[id](parts group, arrows group) */
const VIEW={vessel:[V(1.3,.55,1.0),1.0,0],inter:[V(1.0,.9,1.2),.95,0],sleeper:[V(1.0,.7,1.3),.95,0]};
function sec(kind,h=.8,b=.7,t=.1){const s=new THREE.Shape(),hb=b/2,hh=h/2;let P;
 if(kind==='I')P=[[-hb,-hh],[hb,-hh],[hb,-hh+t],[t/2,-hh+t],[t/2,hh-t],[hb,hh-t],[hb,hh],[-hb,hh],[-hb,hh-t],[-t/2,hh-t],[-t/2,-hh+t],[-hb,-hh+t]];
 else if(kind==='C')P=[[-hb,-hh],[hb,-hh],[hb,-hh+t],[-hb+t,-hh+t],[-hb+t,hh-t],[hb,hh-t],[hb,hh],[-hb,hh]];
 else if(kind==='L')P=[[-hb,-hh],[hb,-hh],[hb,-hh+t],[-hb+t,-hh+t],[-hb+t,hh],[-hb,hh]];
 else P=[[-hb,-hh],[hb,-hh],[hb,hh],[-hb,hh]];
 P.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return s;}
/* member from point p to point q with a section; roll turns the section about its axis */
function mem(o,p,q,kind='I',h=.8,b=.7,roll=0,m=M.steel){const d=V().subVectors(q,p),L=d.length();const g=new THREE.ExtrudeGeometry(sec(kind,h,b,kind==='L'?.09:.1),{depth:L,bevelEnabled:false});
 g.rotateZ(roll);const x=add(g,m,o);x.position.copy(p);x.quaternion.setFromUnitVectors(V(0,0,1),d.normalize());return x;}
function basePlate(o,x,z,w=1.5,conc=true){if(conc)box(o,w+1.1,.6,w+1.1,M.concrete,x,.3,z);box(o,w,.1,w,M.steel2,x,(conc?.6:0)+.05,z);
 const y=(conc?.6:0)+.13;for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){cyl(o,.05,.22,M.zinc,x+dx*w*.36,y+.03,z+dz*w*.36,'y',12);nut(o,x+dx*w*.36,y,z+dz*w*.36,.1,.08);}return (conc?.6:0)+.1;}
function shoePipe(o,y,z=0,r=R,len=6){const sh=Math.max(.35,r*.45);box(o,1.6,.08,.8,M.steel2,0,y+.04,z);box(o,1.6,sh-.08,.08,M.steel2,0,y+.08+(sh-.08)/2,z);const yc=y+sh+r;pipe(o,len,{y:yc,z,r,t:Math.min(.12,r*.12)});return yc;}
const down=(a,x,y,z=0,len=2.2)=>arrow(a,V(x,y+len,z),V(x,y+.15,z),false);
const side=(a,x,y,z0,z1)=>arrow(a,V(x,y,z0),V(x,y,z1));
const BUILD={
 cant(o,a){const H=8,zc=-3.2;basePlate(o,0,zc,1.6);mem(o,V(0,.7,zc),V(0,H,zc),'I',1.0,.9,0);
  const yt=5;mem(o,V(0,yt-.35,zc+.5),V(0,yt-.35,1.6),'C',.7,.45,0);box(o,.5,.7,.05,M.weld,0,yt-.35,zc+.5);
  const yc=shoePipe(o,yt,0);down(a,0,yc+R,0);},
 knee(o,a){const H=8,zc=-3.2;basePlate(o,0,zc,1.6);mem(o,V(0,.7,zc),V(0,H,zc),'I',1.0,.9,0);
  const yt=5.4;mem(o,V(0,yt-.35,zc+.5),V(0,yt-.35,2.6),'C',.7,.45,0);mem(o,V(0,2.6,zc+.5),V(0,yt-.7,1.6),'L',.5,.5,Math.PI/4);
  const yc=shoePipe(o,yt,-.4);const yc2=shoePipe(o,yt,1.8,.65,5.6);down(a,0,yc+R,-.4);down(a,0,yc2+.65,1.8);},
 wall(o,a){const zw=-3.4;box(o,7,8,1.2,M.concrete,0,4,zw-.6);box(o,1.4,1.6,.1,M.steel2,0,4.6,zw+.05);
  for(const [dx,dy] of [[-.5,-.6],[.5,-.6],[-.5,.6],[.5,.6]])nut(o,dx,4.6+dy,zw+.14,.1,.08,'z');
  const yt=5;mem(o,V(0,yt-.35,zw+.1),V(0,yt-.35,1.6),'C',.7,.45,0);
  mem(o,V(0,3.9,zw+.1),V(0,yt-.7,.4),'L',.45,.45,Math.PI/4);const yc=shoePipe(o,yt,0);down(a,0,yc+R,0);},
 vessel(o,a){const vr=7,vz=-vr-1.9;const sh=new THREE.CylinderGeometry(vr,vr,11,96,1,true,-0.4,.8);const v=add(sh,mat(0xbfc7cf,.6,.35,{side:THREE.DoubleSide}),o);v.position.set(0,5.5,vz);
  for(const s of [-1,1]){box(o,.08,1.0,.7,M.steel2,s*1.2,6.2,-1.6);mem(o,V(s*1.0,6.2,-2.0),V(s*1.0,6.2,1.1),'C',.6,.4,s>0?Math.PI:0);bolt(o,s*1.1,6.2,-1.55,.45,'x',.05);}
  pipe(o,9,{axis:'y',y:5.5,r:.65,t:.08});for(const z of [-.78,.78])box(o,2.9,.22,.18,M.galv,0,6.61,z);for(const s of [-1,1])box(o,.2,.3,.25,M.steel2,s*.72,6.98,0);
  down(a,2.0,6.9,0,2.4);},
 tpost(o,a){const y0=basePlate(o,0,0,1.5);const yt=4.6;mem(o,V(0,y0,0),V(0,yt-.7,0),'I',.8,.8,0);mem(o,V(0,yt-.35,-2.4),V(0,yt-.35,2.4),'C',.7,.45,0);
  const a1=shoePipe(o,yt,-1.4,.7,5.6),a2=shoePipe(o,yt,1.4,.7,5.6);down(a,0,a1+.7,-1.4);down(a,0,a2+.7,1.4);},
 lpost(o,a){const y0=basePlate(o,0,-2.2,1.5);const yt=4.6;mem(o,V(0,y0,-2.2),V(0,yt,-2.2),'I',.8,.8,0);mem(o,V(0,yt-.35,-2.6),V(0,yt-.35,1.4),'C',.7,.45,0);
  const yc=shoePipe(o,yt,.3);down(a,0,yc+R,.3);},
 stanch(o,a){const y0=basePlate(o,0,0,1.3);const yt=3.2;pipe(o,yt-y0-.06,{axis:'y',y:(yt+y0)/2-.03,r:.42,t:.06});box(o,1.1,.06,1.1,M.steel2,0,yt-.03,0);
  const yc=shoePipe(o,yt,0);down(a,0,yc+R,0);},
 sleeper(o,a){box(o,3.2,1.2,7.4,M.concrete,0,.6,0);box(o,3.2,.08,.6,M.steel2,0,1.24,0);
  const zs=[-2.3,0,2.4],rs=[.75,1,.6];zs.forEach((z,i)=>{const yc=shoePipe(o,1.28,z,rs[i],6);down(a,0,yc+rs[i],z);});},
 goal(o,a){const w=2.8;for(const s of [-1,1]){const y0=basePlate(o,0,s*w,1.4);mem(o,V(0,y0,s*w),V(0,5,s*w),'I',.8,.8,0);}
  mem(o,V(0,5.4,-w-.4),V(0,5.4,w+.4),'I',.8,.8,0);const p=[[-1.4,.8],[1.2,1]];p.forEach(([z,r])=>{const yc=shoePipe(o,5.8,z,r,5.8);down(a,0,yc+r,z);});},
 tier(o,a){const w=2.8;for(const s of [-1,1]){const y0=basePlate(o,0,s*w,1.4);mem(o,V(0,y0,s*w),V(0,8.2,s*w),'I',.8,.8,0);}
  for(const y of [4.2,8.6])mem(o,V(0,y,-w-.4),V(0,y,w+.4),'I',.8,.8,0);
  [[-1.4,.8,4.6],[1.2,.9,4.6],[-1.2,.7,9.0],[1.2,.7,9.0]].forEach(([z,r,y])=>{const yc=shoePipe(o,y,z,r,5.6);down(a,0,yc+r,z,1.6);});},
 box(o,a){const w=2.2;for(const s of [-1,1]){const y0=basePlate(o,0,s*w,1.3);mem(o,V(0,y0,s*w),V(0,5.6,s*w),'I',.7,.7,0);}
  mem(o,V(0,2.2,-w-.35),V(0,2.2,w+.35),'I',.7,.7,0);mem(o,V(0,5.95,-w-.35),V(0,5.95,w+.35),'I',.7,.7,0);
  const yc=shoePipe(o,2.55,0);for(const s of [-1,1])box(o,1.0,.5,.08,M.steel,0,2.8,s*.55);
  down(a,0,yc+R,0,1.6);side(a,1.8,yc,-2.0,2.0);arrow(a,V(-1.8,yc-.6,0),V(-1.8,yc+1.8,0));},
 trapeze(o,a){const yb=9;mem(o,V(-1.8,yb,-3.4),V(-1.8,yb,3.4),'I',1.0,.9,0);mem(o,V(1.8,yb,-3.4),V(1.8,yb,3.4),'I',1.0,.9,0);
  const yt=3.6;mem(o,V(0,yt-.3,-2.3),V(0,yt-.3,2.3),'C',.6,.4,0);
  for(const s of [-1,1]){mem(o,V(-1.8,yb-.5,s*2),V(1.8,yb-.5,s*2),'L',.4,.4,Math.PI/4,M.steel2);rod(o,0,yt-.6,yb-.5,s*2,.08);nut(o,0,yt-.62,s*2,.13,.1);nut(o,0,yt+.02,s*2,.13,.1);}
  const a1=shoePipe(o,yt,-.9,.7,5.6),a2=shoePipe(o,yt,.9,.6,5.6);down(a,0,a1+.7,-.9,1.6);down(a,0,a2+.6,.9,1.6);},
 hframe(o,a){const yb=9;mem(o,V(0,yb-.5,-3.6),V(0,yb-.5,3.6),'I',1.0,.9,0);const yt=3.6;
  for(const s of [-1,1])mem(o,V(0,yb-1.0,s*2.1),V(0,yt-.6,s*2.1),'L',.55,.55,s>0?Math.PI:Math.PI/2);
  mem(o,V(0,yt-.3,-2.4),V(0,yt-.3,2.4),'C',.6,.4,0);for(const s of [-1,1])box(o,1.0,.45,.08,M.steel,0,yt+.22,s*.95);
  const yc=shoePipe(o,yt,0,.75,5.6);down(a,0,yc+.75,0,1.6);side(a,1.8,yc,-2.0,2.0);},
 inter(o,a){for(const x of [-4,4])mem(o,V(x,6.35,-3.4),V(x,6.35,3.4),'I',1.0,.9,0);for(const z of [-2.6,2.6])mem(o,V(-3.55,6.35,z),V(3.55,6.35,z),'I',.7,.6,0);
  mem(o,V(0,6.55,-2.3),V(0,6.55,2.3),'C',.6,.4,0);
  [-1.2,0,1.2].forEach(z=>{pipe(o,10,{y:6.85+.38,z,r:.38,t:.05});});down(a,0,7.6,0,1.8);},
};

/* ============================================================ display */
let cur=0,model=null,arrowsOn=true,spinOn=!matchMedia('(prefers-reduced-motion: reduce)').matches,filter='all';
function build(id){const o=new THREE.Group(),parts=new THREE.Group(),arr=new THREE.Group();arr.name='arrows';BUILD[id](parts,arr);o.add(parts,arr);
 const b=new THREE.Box3().setFromObject(parts),c=b.getCenter(V());o.position.set(-c.x,-b.min.y,-c.z);
 const ba=new THREE.Box3().setFromObject(o);o.userData={id,h:b.max.y-b.min.y,c:ba.getCenter(V()),r:ba.getBoundingSphere(new THREE.Sphere()).radius};return o;}
function frame(o,cam,ctl,k=1){const vw=VIEW[o.userData.id];if(vw){k*=vw[1];}const t=o.userData.c.clone().add(V(0,vw?vw[2]:0,0)),d=o.userData.r/Math.sin(THREE.MathUtils.degToRad(cam.fov/2))*1.0*k;
 const aspect=cam.aspect<1?1/cam.aspect:1;cam.position.copy(t).add((vw?vw[0]:V(1,.6,1.3)).clone().normalize().multiplyScalar(d*Math.min(aspect,1.5)));
 if(ctl){ctl.target.copy(t);ctl.update();}else cam.lookAt(t);}
function dispose(o){o.traverse(m=>m.geometry&&m.geometry.dispose());}
function show(i){cur=(i+SUP.length)%SUP.length;const s=SUP[cur];
 if(renderer){if(model){scene.remove(model);dispose(model);}model=build(s.id);model.getObjectByName('arrows').visible=arrowsOn;scene.add(model);frame(model,camera,controls);controls.autoRotate=spinOn&&awake;need=3;}
if(!renderer)poster.src='assets/img/ssup/'+s.id+'.webp';
 renderInfo(s);document.querySelectorAll('#p-ssup .sp-tile').forEach(t=>t.setAttribute('aria-current',String(t.dataset.id===s.id)));}
const ICON={Down:'<path d="M12 4v15M6 13l6 6 6-6"/>',Up:'<path d="M12 20V5M6 11l6-6 6 6"/>',Sideways:'<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',Along:'<path d="M5 19L19 5M19 5h-6M19 5v6M5 19h6M5 19v-6"/>',Turning:'<path d="M20 12a8 8 0 1 1-3-6.2M20 4v4h-4"/>'};
const DN=['Down','Up','Sideways','Along','Turning'],ST={R:'Held',P:'Slides',F:'Free'};
function renderInfo(s){const vis=visible();
 document.getElementById('sp-info').innerHTML=`<div><div class="sp-kicker">${GROUPS[s.g]} · ${vis.indexOf(cur)+1} of ${vis.length}</div><h3>${s.name}</h3></div>
 <p class="sp-fn">${s.fn}</p>
 <dl class="ss-dl"><div><dt>Typical members</dt><dd>${s.mem}</dd></div><div><dt>Attached to</dt><dd>${s.att}</dd></div><div><dt>Design checks</dt><dd>${s.chk}</dd></div></dl>
 <p class="sp-key"><i></i>Blue arrows show the pipe loads the steel carries.</p>
 <p class="sp-use"><b>When to use or avoid:</b> ${s.when}</p>`;}
let need=3,awake=false;
function resize(){if(!renderer)return;need=3;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(model)frame(model,camera,controls);}
let nf=0;
function startLoop(){new ResizeObserver(resize).observe(stage);resize();
 let onScreen=true,slow=0;new IntersectionObserver(e=>{onScreen=e[0].isIntersecting;need=3;}).observe(stage);
 const poke=()=>{need=3;};['click','keydown','pointermove'].forEach(t=>document.getElementById('p-ssup').addEventListener(t,poke));
 let drag=false;controls.addEventListener('start',()=>{drag=true;});controls.addEventListener('end',()=>{drag=false;need=40;});
 let last=0;(function loop(now){requestAnimationFrame(loop);if(!onScreen||document.hidden){last=0;return;}controls.update();if(!controls.autoRotate&&!drag&&!need){last=0;return;}if(need)need--;
  renderer.render(scene,camera);
  if(controls.autoRotate&&nf<20){if(last){nf++;if(nf>4)slow+=now-last;if(nf===20&&slow/15>60){spinOn=false;controls.autoRotate=false;need=3;document.getElementById('sp-tSpin').setAttribute('aria-pressed','false');}}last=now;}})();
 controls.addEventListener('start',()=>{if(spinOn){spinOn=false;controls.autoRotate=false;document.getElementById('sp-tSpin').setAttribute('aria-pressed','false');}});}
/* the 3D view starts on the first interaction; until then a pre-rendered picture stands in */
const WAKE=['pointermove','pointerdown','touchstart','wheel','scroll','keydown'];
const wake=()=>{WAKE.forEach(t=>removeEventListener(t,wake,true));awake=true;init3D();if(controls&&spinOn&&nf<20){controls.autoRotate=true;need=3;}};
WAKE.forEach(t=>addEventListener(t,wake,{capture:true,passive:true}));

/* thumbnails: one offscreen renderer draws every model once */
let IMGS={};
const visible=()=>SUP.map((s,i)=>i).filter(i=>filter==='all'||SUP[i].g===filter);
function gallery(){document.getElementById('sp-gal').innerHTML=visible().map(i=>{const s=SUP[i];return `<button class="sp-tile" data-i="${i}" data-id="${s.id}" aria-current="${i===cur}"><span class="sp-th"><img alt="${s.name}, 3D model" src="assets/img/ssup/${s.id}.webp" width="480" height="360" loading="lazy" decoding="async"></span><span class="sp-tx"><b>${s.name}</b><small>${GROUPS[s.g]}</small></span></button>`;}).join('');}
document.getElementById('sp-gal').onclick=e=>{const t=e.target.closest('.sp-tile');if(!t)return;show(+t.dataset.i);if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'start'});};
const chips=document.getElementById('sp-chips');
chips.innerHTML=[['all','All'],...Object.entries(GROUPS)].map(([k,v])=>`<button data-g="${k}" aria-pressed="${k==='all'}">${v}</button>`).join('');
chips.onclick=e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.g;chips.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 const v=visible();gallery();show(v.includes(cur)?cur:v[0]);};
const step=d=>{const v=visible();show(v[(v.indexOf(cur)+d+v.length)%v.length]);};
document.getElementById('sp-prev').onclick=()=>step(-1);document.getElementById('sp-next').onclick=()=>step(1);
document.getElementById('sp-tArrows').onclick=e=>{arrowsOn=!arrowsOn;e.currentTarget.setAttribute('aria-pressed',String(arrowsOn));if(model)model.getObjectByName('arrows').visible=arrowsOn;};
document.getElementById('sp-tSpin').onclick=e=>{spinOn=!spinOn;if(controls)controls.autoRotate=spinOn;e.currentTarget.setAttribute('aria-pressed',String(spinOn));};
document.getElementById('sp-tReset').onclick=()=>{if(model)frame(model,camera,controls);};
document.getElementById('sp-tSpin').setAttribute('aria-pressed',String(spinOn));
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea,[contenteditable]')||document.getElementById('cmdk')&&!document.getElementById('cmdk').hidden)return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);});
show(0);gallery();


