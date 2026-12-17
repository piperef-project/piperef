/* Christmas greeting, in real 3D (three.js): Santa on his sleigh pulled by two reindeer.
   They fly in small from a random edge far away, come close to the centre (big), turn side-on and
   Santa waves "Happy Christmas!", then they fly off and away to the opposite side, sprinkling stars.
   About 9 seconds, once a day per browser (first page opened), until 26 December.
   A transparent full-screen canvas that never blocks the page; removed and freed when done.
   Close with × or Esc. Skipped for reduced motion or without WebGL. Original model made for Pipe Ref. */
import * as THREE from './three/three.module.min.js';
import {RoomEnvironment} from './three/RoomEnvironment.js';

const now = new Date(), mo = now.getMonth(), day = now.getDate();
const force = /[?&]xmas=1/.test(location.search) || window.__xmForce;
let run = force || (mo === 11 && day <= 26);
const today = now.getFullYear() + '-' + (mo + 1) + '-' + day;
try { if (!force && localStorage.getItem('pr_xmas_day') === today) run = false; } catch (e) {}
if (!force && matchMedia('(prefers-reduced-motion: reduce)').matches) run = false;
if (run) { try { if (!force) localStorage.setItem('pr_xmas_day', today); } catch (e) {} setTimeout(start, force ? 200 : 1500); }
window.playSanta = () => { document.querySelectorAll('.xm3').forEach(e => e.remove()); start(); };

function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'}); } catch (e) { return; }
  const W = innerWidth, H = innerHeight, mobile = W <= 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;

  const wrap = document.createElement('div'); wrap.className = 'xm3';
  wrap.innerHTML = `<style>
.xm3{position:fixed;inset:0;z-index:9000;pointer-events:none}
.xm3 canvas{width:100%!important;height:100%!important;display:block}
.xm3-say{position:fixed;left:0;top:0;background:#fff;color:#B42318;font:700 20px/1.2 var(--f-body,system-ui,sans-serif);padding:10px 16px;border-radius:16px;white-space:nowrap;box-shadow:0 8px 22px rgba(11,31,77,.25);opacity:0;transition:opacity .3s;pointer-events:none}
.xm3-say::after{content:"";position:absolute;left:24px;bottom:-8px;border:8px solid transparent;border-top-color:#fff;border-bottom:0}
.xm3-say small{display:block;font-weight:500;font-size:13px;color:#0B1F4D;margin-top:2px}
.xm3-x{position:fixed;right:16px;top:72px;width:36px;height:36px;border-radius:50%;border:0;background:#0B1F4D;color:#fff;font:600 18px/1 system-ui,sans-serif;cursor:pointer;pointer-events:auto;box-shadow:0 4px 12px rgba(0,0,0,.25)}
@media(max-width:600px){.xm3-say{font-size:16px;padding:8px 12px}}
@media print{.xm3{display:none}}</style>
<div class="xm3-say" role="status">Happy Christmas! 🎄<small>from Pipe Ref</small></div><button class="xm3-x" type="button" aria-label="Close the Christmas greeting">×</button>`;
  wrap.prepend(renderer.domElement); document.body.appendChild(wrap);
  const say = wrap.querySelector('.xm3-say');

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(new RoomEnvironment(), .04); scene.environment = envRT.texture;
  const key = new THREE.DirectionalLight(0xfff3e0, 2.2); key.position.set(4, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ec5ff, 1.6); rim.position.set(-6, 3, -6); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, .6));
  const cam = new THREE.PerspectiveCamera(35, W / H, .1, 200);
  const camZ = mobile ? 22 : 16; cam.position.set(0, 2.2, camZ); cam.lookAt(0, 1, 0);

  /* ---------- materials ---------- */
  const M = (c, r = .45, m = 0, e) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, ...(e ? {emissive: e, emissiveIntensity: 1.6} : {})});
  const red = M(0xd21f33, .38), darkRed = M(0x8f1222, .5), gold = M(0xf2b632, .28, .85), white = M(0xf8f8f8, .8), skin = M(0xf3c4a2, .6),
    black = M(0x1b1f27, .5), brown = M(0x9a6233, .6), tan = M(0xd9b98a, .6), sack = M(0x8b5a2b, .85), dark = M(0x2a1a10, .6),
    noseR = M(0xff2a2a, .3, 0, 0xff1010), green = M(0x1f8a4c, .4), blue = M(0x1849a9, .4), pink = M(0xe8907a, .5);
  const keep = [];
  const mesh = (g, m, p, r, s, parent) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.set(...s); (parent || scene).add(o); keep.push(g); return o; };
  const tube = (pts, r, m, parent) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 48, r, 10, false), m, null, null, null, parent);
  const cyl = (a, b, r, m, parent) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const o = mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m, null, null, null, parent); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };

  /* ---------- the model: faces +x ---------- */
  const team = new THREE.Group(); scene.add(team);
  const rig = new THREE.Group(); team.add(rig); rig.position.x = -1.4; // centre the team on its middle
  const sleigh = new THREE.Group(); rig.add(sleigh);
  // sleigh body: extruded side profile with bevel and a front scroll
  const sh = new THREE.Shape();
  sh.moveTo(-1.25, 1.05); sh.bezierCurveTo(-1.45, .7, -1.4, .2, -1.05, .05); sh.lineTo(.85, .05);
  sh.bezierCurveTo(1.35, .1, 1.55, .45, 1.45, .85); sh.bezierCurveTo(1.4, 1.1, 1.1, 1.12, 1.08, .9); sh.bezierCurveTo(1.06, .75, 1.22, .74, 1.22, .86);
  sh.bezierCurveTo(1.0, .62, .8, .55, .55, .58); sh.lineTo(-.55, .62); sh.bezierCurveTo(-.8, .66, -1.0, .9, -1.25, 1.05);
  const bodyG = new THREE.ExtrudeGeometry(sh, {depth: 1.0, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 4, curveSegments: 28}); bodyG.translate(0, 0, -.5);
  mesh(bodyG, red, [0, .35, 0], null, null, sleigh);
  for (const z of [-.58, .58]) tube([[-1.24, 1.38, z], [-.9, 1.05, z], [-.5, .98, z], [.5, .94, z], [1.0, 1.0, z], [1.35, 1.25, z]], .035, gold, sleigh);
  for (const z of [-.58, .58]) tube([[-1.1, .5, z], [0, .45, z], [.9, .45, z]], .03, gold, sleigh);
  mesh(new THREE.BoxGeometry(1.1, .12, .9), darkRed, [-.05, .98, 0], null, null, sleigh);
  for (const z of [-.42, .42]) { tube([[-1.35, -.05, z], [-.6, -.12, z], [.9, -.12, z], [1.55, .02, z], [1.75, .35, z], [1.58, .55, z], [1.45, .42, z]], .055, gold, sleigh);
    for (const x of [-.8, .1, .9]) cyl([x, -.1, z], [x, .4, z], .04, gold, sleigh); }
  // sack of presents
  const sk = new THREE.Group(); sk.position.set(-.9, 1.35, 0); sleigh.add(sk);
  mesh(new THREE.SphereGeometry(.42, 24, 18), sack, [0, 0, 0], null, [1, 1.15, 1], sk);
  mesh(new THREE.ConeGeometry(.18, .3, 16), sack, [0, .55, 0], null, null, sk);
  mesh(new THREE.TorusGeometry(.12, .035, 8, 20), gold, [0, .42, 0], [Math.PI / 2, 0, 0], null, sk);
  mesh(new THREE.BoxGeometry(.32, .32, .32), green, [.2, .38, .22], [.3, .5, .2], null, sk);
  mesh(new THREE.BoxGeometry(.28, .28, .28), blue, [.1, .4, -.25], [-.2, .3, .4], null, sk);
  // Santa
  const santa = new THREE.Group(); santa.position.set(.05, .95, 0); sleigh.add(santa);
  mesh(new THREE.SphereGeometry(.5, 28, 20), red, [0, .45, 0], null, [1, 1.08, 1], santa);
  mesh(new THREE.CylinderGeometry(.5, .5, .1, 28), black, [0, .32, 0], null, null, santa);
  mesh(new THREE.BoxGeometry(.08, .16, .2), gold, [.5, .32, 0], null, null, santa);
  cyl([.47, -.1, 0], [.47, .9, 0], .045, white, santa);
  const head = new THREE.Group(); head.position.set(.05, 1.12, 0); santa.add(head);
  mesh(new THREE.SphereGeometry(.3, 28, 20), skin, [0, 0, 0], null, null, head);
  mesh(new THREE.SphereGeometry(.31, 24, 18, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), white, [.07, -.06, 0], null, [1.05, 1.25, 1.05], head);
  mesh(new THREE.SphereGeometry(.07, 14, 10), white, [.28, -.04, .07], null, [1, .6, 1.4], head); mesh(new THREE.SphereGeometry(.07, 14, 10), white, [.28, -.04, -.07], null, [1, .6, 1.4], head);
  mesh(new THREE.SphereGeometry(.06, 14, 10), pink, [.31, .02, 0], null, null, head);
  for (const z of [.1, -.1]) { mesh(new THREE.SphereGeometry(.035, 10, 8), black, [.27, .1, z], null, null, head); mesh(new THREE.BoxGeometry(.04, .03, .1), white, [.27, .17, z], null, null, head); }
  const hat = new THREE.Group(); hat.position.set(-.02, .2, 0); hat.rotation.z = .35; head.add(hat);
  mesh(new THREE.TorusGeometry(.29, .075, 12, 30), white, [0, 0, 0], [Math.PI / 2, 0, 0], null, hat);
  mesh(new THREE.ConeGeometry(.28, .62, 24), red, [-.05, .3, 0], [0, 0, .3], null, hat);
  mesh(new THREE.SphereGeometry(.09, 14, 10), white, [-.2, .6, 0], null, null, hat);
  const armW = new THREE.Group(); armW.position.set(.05, .7, .48); santa.add(armW);
  mesh(new THREE.CapsuleGeometry(.1, .42, 6, 12), red, [0, .26, 0], null, null, armW); mesh(new THREE.SphereGeometry(.12, 14, 10), black, [0, .58, 0], null, null, armW);
  mesh(new THREE.TorusGeometry(.1, .035, 8, 16), white, [0, .48, 0], [Math.PI / 2, 0, 0], null, armW);
  armW.rotation.set(-.4, 0, -1.2);
  const armR = new THREE.Group(); armR.position.set(.1, .65, -.46); santa.add(armR);
  mesh(new THREE.CapsuleGeometry(.1, .42, 6, 12), red, [.26, 0, 0], [0, 0, Math.PI / 2], null, armR); mesh(new THREE.SphereGeometry(.12, 14, 10), black, [.55, 0, 0], null, null, armR);
  armR.rotation.z = -.3;

  // reindeer
  const legs = [];
  function deer(x, lead) {
    const g = new THREE.Group(); g.position.set(x, .25, 0); rig.add(g);
    const b = new THREE.Group(); g.add(b);
    mesh(new THREE.CapsuleGeometry(.3, .75, 8, 16), brown, [0, 1.0, 0], [0, 0, Math.PI / 2], [1, 1, .85], b);
    mesh(new THREE.SphereGeometry(.26, 16, 12), tan, [.05, .86, 0], null, [1.6, .55, .8], b);
    cyl([.4, 1.1, 0], [.62, 1.55, 0], .14, brown, b);
    const hd = new THREE.Group(); hd.position.set(.7, 1.62, 0); b.add(hd);
    mesh(new THREE.CapsuleGeometry(.15, .26, 6, 12), brown, [.1, 0, 0], [0, 0, Math.PI / 2 - .25], null, hd);
    mesh(new THREE.SphereGeometry(.12, 14, 10), tan, [.3, -.06, 0], null, [1.1, .9, 1], hd);
    mesh(new THREE.SphereGeometry(lead ? .085 : .06, 14, 10), lead ? noseR : dark, [.42, -.04, 0], null, null, hd);
    for (const z of [.1, -.1]) { mesh(new THREE.SphereGeometry(.035, 10, 8), black, [.17, .08, z], null, null, hd);
      mesh(new THREE.ConeGeometry(.05, .16, 8), brown, [-.04, .14, z * 1.4], [z > 0 ? .9 : -.9, 0, -.4], null, hd);
      tube([[-.02, .12, z * .9], [-.06, .4, z * 1.6], [-.16, .62, z * 2.4], [-.3, .74, z * 2.8]], .028, tan, hd);
      tube([[-.06, .4, z * 1.6], [.08, .58, z * 2.1], [.12, .72, z * 2.2]], .022, tan, hd);
      tube([[-.16, .62, z * 2.4], [-.1, .8, z * 3]], .02, tan, hd); }
    mesh(new THREE.SphereGeometry(.08, 10, 8), white, [-.5, 1.12, 0], null, null, b);
    mesh(new THREE.TorusGeometry(.33, .04, 10, 28), red, [.15, 1.0, 0], [0, Math.PI / 2, 0], [1, 1, .9], b);
    for (const a of [-.9, -.3, .3, .9]) mesh(new THREE.SphereGeometry(.045, 10, 8), gold, [.15, 1.0 - Math.cos(a) * .33, Math.sin(a) * .3], null, null, b);
    for (const [lx, lz, ph] of [[.35, .15, 0], [.35, -.15, Math.PI], [-.35, .15, Math.PI], [-.35, -.15, 0]]) {
      const p = new THREE.Group(); p.position.set(lx, .85, lz); b.add(p);
      mesh(new THREE.CapsuleGeometry(.065, .45, 4, 10), brown, [0, -.32, 0], null, null, p);
      mesh(new THREE.CylinderGeometry(.07, .08, .08, 10), dark, [0, -.62, 0], null, null, p);
      legs.push({p, ph: ph + x});
    }
    return b;
  }
  const d1 = deer(3.9, true), d2 = deer(2.4, false);
  tube([[.75, 1.6, -.46], [1.6, 1.5, -.3], [2.55, 1.22, -.2]], .015, gold, rig);
  tube([[.75, 1.6, -.46], [2.4, 1.6, -.28], [4.05, 1.22, -.2]], .015, gold, rig);
  tube([[1.4, .9, 0], [2.0, 1.05, 0], [2.55, 1.2, 0]], .025, dark, rig);
  tube([[2.0, 1.05, .25], [3.2, 1.15, .2], [4.0, 1.2, 0]], .02, dark, rig);

  /* ---------- stars ---------- */
  const N = 160, starG = new THREE.OctahedronGeometry(.07, 0); keep.push(starG);
  const starM = new THREE.MeshBasicMaterial({color: 0xffd84a});
  const stars = new THREE.InstancedMesh(starG, starM, N); stars.instanceMatrix.setUsage(THREE.DynamicDrawUsage); stars.frustumCulled = false; scene.add(stars);
  const sp = Array.from({length: N}, () => ({life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0}));
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler(), jit = new THREE.Vector3();
  let si = 0;
  const emit = pos => { const s = sp[si = (si + 1) % N]; s.life = 1; s.p.copy(pos).add(jit.set((Math.random() - .5) * .5, (Math.random() - .5) * .4, (Math.random() - .5) * .6)); s.v.set((Math.random() - .5) * .6, -.4 - Math.random() * .6, (Math.random() - .5) * .6); s.r = Math.random() * 6; };

  /* ---------- flight path ---------- */
  const fovT = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const edge = (depthZ, a, k) => { const dist = camZ - depthZ, hh = fovT * dist, hw = hh * cam.aspect; return new THREE.Vector3(Math.cos(a) * hw * k, 1 + Math.sin(a) * hh * k, depthZ); };
  const ang = Math.random() * Math.PI * 2;
  const S = edge(-26, ang, 1.15), E = edge(-30, ang + Math.PI + (Math.random() - .5) * .8, 1.2), C = new THREE.Vector3(0, mobile ? .6 : .2, mobile ? -1 : 1.5);
  const T1 = 3200, T2 = 2600, T3 = 3200;
  const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  const up = new THREE.Vector3(0, 1, 0), zero = new THREE.Vector3();
  const bez = (a, b, k, lift, out) => out.copy(a).lerp(b, k).addScaledVector(up, Math.sin(k * Math.PI) * lift);
  const pos = new THREE.Vector3(), prev = S.clone(), vel = new THREE.Vector3(), look = new THREE.Quaternion(), target = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  const faceCam = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.55, 0)); // side-on, turned a little toward the viewer
  const back = new THREE.Vector3(), headW = new THREE.Vector3(), proj = new THREE.Vector3();
  team.position.copy(S); let first = true;

  let done = false, raf = 0, t0 = 0, last = 0, T = 0;
  const close = () => { if (done) return; done = true; cancelAnimationFrame(raf); wrap.style.transition = 'opacity .4s'; wrap.style.opacity = '0';
    setTimeout(() => { keep.forEach(g => g.dispose()); scene.traverse(o => o.material && o.material.dispose && o.material.dispose()); envRT.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss(); wrap.remove(); }, 450); };
  wrap.querySelector('.xm3-x').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  addEventListener('resize', close, {once: true});

  function frame(nowT) {
    if (done) return; if (!t0) { t0 = nowT; last = nowT; }
    const t = nowT - t0, dt = Math.min(.05, Math.max(.001, (nowT - last) / 1000)); last = nowT; T += dt;
    let waving = false;
    if (t < T1) bez(S, C, ease(t / T1), 2.5, pos);
    else if (t < T1 + T2) { const k = (t - T1) / T2; pos.copy(C); pos.x += Math.sin(k * Math.PI * 2) * .25; pos.y += Math.sin(k * Math.PI * 4) * .15; waving = true; }
    else if (t < T1 + T2 + T3) bez(C, E, ease((t - T1 - T2) / T3), 3, pos);
    else return close();
    team.position.copy(pos);
    vel.copy(pos).sub(prev); prev.copy(pos);
    if (waving) target.copy(faceCam);
    else if (vel.lengthSq() > 1e-7) { mtx.lookAt(zero, vel, up); target.setFromRotationMatrix(mtx).multiply(turn); }
    if (first) { look.copy(target); first = false; }
    look.slerp(target, Math.min(1, dt * 4)); team.quaternion.copy(look);
    team.rotateZ(Math.sin(T * 2.2) * .04); team.rotateX(Math.sin(T * 1.7) * .05);
    const gal = waving ? 0 : Math.min(1, vel.length() / dt / 6);
    for (const l of legs) l.p.rotation.z = Math.sin(T * 14 + l.ph) * .7 * gal;
    d1.position.y = Math.abs(Math.sin(T * 7)) * .12 * gal; d2.position.y = Math.abs(Math.sin(T * 7 + 1.5)) * .12 * gal;
    armW.rotation.z += ((waving ? -2.3 : -1.2) - armW.rotation.z) * Math.min(1, dt * 6); armW.rotation.x = waving ? -.2 : -.4; // hand raised and held still
    team.updateMatrixWorld();
    if (!waving || Math.random() < .3) { back.set(-1.3, .8, 0).applyMatrix4(rig.matrixWorld); emit(back); emit(back); }
    for (let i = 0; i < N; i++) { const s = sp[i];
      if (s.life <= 0) tmpS.setScalar(0);
      else { s.life -= dt * .8; s.p.addScaledVector(s.v, dt); s.r += dt * 4; tmpS.setScalar(Math.max(0, s.life) * (1.2 + Math.sin(T * 20 + i) * .3)); }
      tmpQ.setFromEuler(tmpE.set(s.r, s.r * .7, 0)); tmpM.compose(s.p, tmpQ, tmpS); stars.setMatrixAt(i, tmpM); }
    stars.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
    if (waving) { head.getWorldPosition(headW); proj.copy(headW).project(cam);
      const x = (proj.x + 1) / 2 * W, y = (1 - proj.y) / 2 * H; say.style.transform = `translate(${Math.min(W - 230, Math.max(8, x - 30))}px,${Math.max(8, y - 120)}px)`; say.style.opacity = '1'; }
    else say.style.opacity = '0';
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
