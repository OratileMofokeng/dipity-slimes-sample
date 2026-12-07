/* Dipity Slimes: 3D Slime Lab hero. A deformable slime in a branded tub.
   Drag the slime to stretch it, tap to poke it, drag the background to spin the tub. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const stage = document.getElementById('stage');
const LAB = window.LAB;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
camera.position.set(0, 1.1, 7.4);
const LOOK = new THREE.Vector3(0, -0.35, 0);
camera.lookAt(LOOK);

const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 4); scene.add(key);
const rimP = new THREE.PointLight(0xff6fbf, 14, 14); rimP.position.set(3, 1.5, -2.5); scene.add(rimP);
const rimA = new THREE.PointLight(0x3fd3dc, 10, 14); rimA.position.set(-3.5, 0, -1.5); scene.add(rimA);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));

const rig = new THREE.Group(); scene.add(rig);
const SX = 1.18, SY = 0.8;

/* ---------- slime ---------- */
const geo = new THREE.SphereGeometry(1, 150, 110);
const P = geo.attributes.position, N = P.count;
const dirs = new Float32Array(N * 3);
for (let i = 0; i < N; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i).normalize(); dirs[i * 3] = v.x; dirs[i * 3 + 1] = v.y; dirs[i * 3 + 2] = v.z; }
geo.attributes.position.setUsage(THREE.DynamicDrawUsage);

const COLS = LAB.COL;
const PRE = {
  Cloud: { rough: 0.92, trans: 0, clear: 0, sheen: 1, thick: 0 },
  Icing: { rough: 0.3, trans: 0, clear: 0.8, sheen: 0.15, thick: 0 },
  Clear: { rough: 0.03, trans: 1, clear: 1, sheen: 0, thick: 1.4 },
  Clay: { rough: 0.72, trans: 0, clear: 0.1, sheen: 0.4, thick: 0 },
  Jelly: { rough: 0.1, trans: 0.78, clear: 1, sheen: 0, thick: 1.8 }
};
const mat = new THREE.MeshPhysicalMaterial({ color: COLS[LAB.col], roughness: 0.9, transmission: 0, thickness: 0, ior: 1.35, clearcoat: 0, clearcoatRoughness: 0.08, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.5, attenuationColor: new THREE.Color(COLS[LAB.col]), attenuationDistance: 1.4 });
const slime = new THREE.Mesh(geo, mat); rig.add(slime);
const tgtCol = new THREE.Color(COLS[LAB.col]);

/* deformation state */
let T = 0;
const pokes = [];
const pull = { x: 1, y: 0, z: 0, amt: 0, vel: 0, target: 0 };
let squashV = 0, squash = 0, drop = 1;

function radius(dx, dy, dz) {
  let r = 1 + 0.022 * Math.sin(dx * 3.1 + T * 1.3) * Math.cos(dz * 2.7 - T * 1.1) + 0.018 * Math.sin(dy * 4 + T * 1.7);
  for (let k = 0; k < pokes.length; k++) {
    const p = pokes[k]; const c = dx * p.x + dy * p.y + dz * p.z; if (c < 0.3) continue;
    r -= p.s * Math.exp((c - 1) * 9) * Math.exp(-p.age * 2.6) * Math.cos(p.age * 13);
  }
  if (Math.abs(pull.amt) > 0.001) {
    const c = dx * pull.x + dy * pull.y + dz * pull.z; const k = 5 + Math.max(0, pull.amt) * 4;
    r += pull.amt * Math.exp((c - 1) * k) - pull.amt * 0.05;
  }
  return r;
}
const OUT = new THREE.Vector3();
function place(dx, dy, dz, r, out) {
  const sq = 1 + squash;
  let x = dx * r * SX / Math.sqrt(sq), y = dy * r * SY * sq, z = dz * r * SX / Math.sqrt(sq);
  if (y < -0.15) {
    const t = Math.min(1, (-0.15 - y) / 0.35), rr = Math.hypot(x, z) || 1e-6;
    const tr = rr + (1.08 - rr) * (t * t * (3 - 2 * t));
    x *= tr / rr; z *= tr / rr; y = Math.max(y, -0.5);
  }
  return out.set(x * drop, (y + 0.5) * drop - 0.5, z * drop);
}
function deform() {
  const a = P.array;
  for (let i = 0; i < N; i++) {
    const dx = dirs[i * 3], dy = dirs[i * 3 + 1], dz = dirs[i * 3 + 2];
    place(dx, dy, dz, radius(dx, dy, dz), OUT);
    a[i * 3] = OUT.x; a[i * 3 + 1] = OUT.y; a[i * 3 + 2] = OUT.z;
  }
  P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
}

/* ---------- surface decorations ---------- */
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
const randDir = minY => { for (;;) { const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); const l = v.length(); if (l > 0.2 && l < 1) { v.divideScalar(l); if (v.y > minY) return v; } } };
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), NRM = new THREE.Vector3(), TAN = new THREE.Vector3();
function surfNormal(p) { return NRM.set(p.x / (SX * SX), p.y / (SY * SY), p.z / (SX * SX)).normalize(); }

const SPR = 90;
const sprM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.022, 0.09, 4, 8), new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1 }), SPR);
const sprD = [], sprA = [];
const SPC = ['#ffffff', '#ffe066', '#3fd3dc', '#ff6fbf', '#b98cff', '#7ee08a'];
for (let i = 0; i < SPR; i++) { sprD.push(randDir(-0.25)); sprA.push(randDir(-1)); sprM.setColorAt(i, new THREE.Color(SPC[i % SPC.length])); }
rig.add(sprM);

const GL = 220;
const glM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 6), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [200, 900] }), GL);
const glD = [], glA = [];
for (let i = 0; i < GL; i++) { glD.push(randDir(-0.3)); glA.push(randDir(-1)); }
rig.add(glM);

const BUB = 26;
const bubM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0.1, envMapIntensity: 2 }), BUB);
const bubD = [], bubU = [], bubS = [];
for (let i = 0; i < BUB; i++) { bubD.push(randDir(-0.1)); bubU.push(0.25 + rnd() * 0.6); bubS.push(0.015 + rnd() * 0.05); }
rig.add(bubM);

const hs = new THREE.Shape(); hs.moveTo(0, -0.3); hs.bezierCurveTo(-0.55, 0.05, -0.35, 0.5, 0, 0.22); hs.bezierCurveTo(0.35, 0.5, 0.55, 0.05, 0, -0.3);
const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 6, curveSegments: 24 }); hg.center();
const charm = new THREE.Group();
const hOut = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 1 }));
const hIn = new THREE.Mesh(hg, new THREE.MeshPhysicalMaterial({ color: 0xff4fae, roughness: 0.2, clearcoat: 1 })); hIn.scale.setScalar(0.66); hIn.position.z = 0.06;
charm.add(hOut, hIn); charm.scale.setScalar(0.55); rig.add(charm);
const charmD = new THREE.Vector3(0.38, 0.82, 0.45).normalize();

function decorate() {
  const sp = LAB.add.has('Sprinkles'), gl = LAB.add.has('Glitter'), ch = LAB.add.has('Charm'), bb = PRE[LAB.base].trans > 0.3;
  sprM.visible = sp; glM.visible = gl; charm.visible = ch; bubM.visible = bb;
  if (sp) { for (let i = 0; i < SPR; i++) { const d = sprD[i]; place(d.x, d.y, d.z, radius(d.x, d.y, d.z) * 0.995, OUT); const n = surfNormal(OUT); TAN.crossVectors(n, sprA[i]).normalize(); Q.setFromUnitVectors(Y, TAN); M.compose(OUT, Q, S1); sprM.setMatrixAt(i, M); } sprM.instanceMatrix.needsUpdate = true; }
  if (gl) { for (let i = 0; i < GL; i++) { const d = glD[i]; place(d.x, d.y, d.z, radius(d.x, d.y, d.z) * 0.998, OUT); const n = surfNormal(OUT).clone().lerp(glA[i], 0.45).normalize(); Q.setFromUnitVectors(Y, n); M.compose(OUT, Q, S1); glM.setMatrixAt(i, M); } glM.instanceMatrix.needsUpdate = true; }
  if (bb) { for (let i = 0; i < BUB; i++) { const d = bubD[i]; place(d.x, d.y, d.z, radius(d.x, d.y, d.z) * bubU[i], OUT); M.compose(OUT, Q.identity(), new THREE.Vector3().setScalar(bubS[i])); bubM.setMatrixAt(i, M); } bubM.instanceMatrix.needsUpdate = true; }
  if (ch) { const d = charmD; place(d.x, d.y, d.z, radius(d.x, d.y, d.z) * 1.0, OUT); charm.position.copy(OUT); const n = surfNormal(OUT); charm.quaternion.setFromUnitVectors(Z, n); charm.rotateZ(Math.sin(T * 1.4) * 0.15 - 0.3); charm.translateZ(0.02); }
}

/* ---------- tub, label, lid ---------- */
const prof = [[0, -1.55], [0.86, -1.55], [0.9, -1.52], [0.995, -0.52], [1.045, -0.47], [1.05, -0.43], [1.0, -0.42], [0.96, -0.5], [0.5, -0.5], [0, -0.5]].map(p => new THREE.Vector2(p[0], p[1]));
const tub = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.1, sheen: 0.3, sheenColor: new THREE.Color(0xffd6ec) }));
rig.add(tub);
const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 256;
const ltex = new THREE.CanvasTexture(lc); ltex.colorSpace = THREE.SRGBColorSpace; ltex.wrapS = THREE.RepeatWrapping; ltex.repeat.x = 2; ltex.anisotropy = 8;
const logo = new Image(); logo.src = 'photos/logo.png'; logo.onload = drawLabel;
function drawLabel() {
  const c = lc.getContext('2d'); const g = c.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#ffe3f3'); g.addColorStop(0.5, '#e2fbfc'); g.addColorStop(1, '#ffe3f3');
  c.fillStyle = g; c.fillRect(0, 0, 1024, 256);
  c.fillStyle = '#ff6fbf'; for (let x = 0; x < 1024; x += 64) { c.beginPath(); c.arc(x + 32, 0, 26, 0, Math.PI); c.fill(); }
  if (logo.complete && logo.naturalWidth) c.drawImage(logo, 200, 70, 190, 190 * logo.naturalHeight / logo.naturalWidth);
  c.fillStyle = '#2a1633'; c.font = '600 44px Fredoka, sans-serif'; c.textBaseline = 'middle';
  c.fillText(`${LAB.col} ${LAB.base}`, 410, 125, 400);
  c.font = '500 24px "DM Sans", sans-serif'; c.fillStyle = '#7d6283'; const adds = [...LAB.add];
  c.fillText(adds.length ? 'with ' + adds.join(' + ').toLowerCase() : 'made fresh at Dipity', 412, 175, 400);
  ltex.needsUpdate = true;
}
const label = new THREE.Mesh(new THREE.CylinderGeometry(0.99, 0.928, 0.62, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: ltex, roughness: 0.35, clearcoat: 0.6, side: THREE.FrontSide }));
label.position.y = -0.98; label.rotation.y = -Math.PI / 2; rig.add(label);

const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.07, 1.07, 0.16, 96), new THREE.MeshPhysicalMaterial({ color: 0xff8fcf, roughness: 0.25, clearcoat: 1 }));
lid.position.set(1.9, -1.2, -1.4); lid.rotation.set(1.15, 0.2, 0.35); scene.add(lid);

const floaters = [];
[[-2.2, 0.9, -1.2, 0.16, '#3fd3dc'], [2.1, 1.1, -0.6, 0.11, '#ffe066'], [-1.8, -1.3, 0.6, 0.12, '#ff6fbf'], [2.4, -0.2, 0.8, 0.08, '#b98cff'], [-2.6, -0.2, -2, 0.22, '#ff9fd3']].forEach(f => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(f[3], 32, 24), new THREE.MeshPhysicalMaterial({ color: f[4], roughness: 0.15, clearcoat: 1 }));
  m.position.set(f[0], f[1], f[2]); m.userData.y = f[1]; scene.add(m); floaters.push(m);
});

const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const c = sc.getContext('2d'); const g = c.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(120,30,110,.45)'); g.addColorStop(1, 'rgba(120,30,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.57; scene.add(shadow);

/* ---------- interaction ---------- */
const proxy = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ visible: false })); proxy.scale.set(SX, SY, SX); rig.add(proxy);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), camDir = new THREE.Vector3();
let mode = null, sx = 0, sy = 0, lx = 0, moved = false, spin = 0, hinted = false, tiltX = 0, tiltY = 0;
const sfx = t => window.dispatchEvent(new CustomEvent('squish', { detail: t }));
function setNdc(e) { const b = stage.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function localDir(world) { const v = rig.worldToLocal(world.clone()); v.y += 0.0; v.x /= SX; v.y /= SY; v.z /= SX; return v; }
stage.addEventListener('dragstart', e => e.preventDefault());
stage.addEventListener('pointerdown', e => {
  e.preventDefault(); setNdc(e); sx = lx = e.clientX; sy = e.clientY; moved = false;
  const h = ray.intersectObject(proxy)[0];
  if (h) { mode = 'pull'; const d = localDir(h.point).normalize(); Object.assign(pull, { x: d.x, y: d.y, z: d.z }); }
  else mode = 'spin';
  try { stage.setPointerCapture(e.pointerId); } catch (err) { }
  if (!hinted) { hinted = true; document.getElementById('hint').style.opacity = 0; }
});
stage.addEventListener('pointermove', e => {
  const b = stage.getBoundingClientRect(); tiltX = ((e.clientX - b.left) / b.width - 0.5); tiltY = ((e.clientY - b.top) / b.height - 0.5);
  if (!mode) return;
  if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
  if (mode === 'spin') { spin += (e.clientX - lx) * 0.0004; rig.rotation.y += (e.clientX - lx) * 0.01; lx = e.clientX; return; }
  setNdc(e); camera.getWorldDirection(camDir); plane.setFromNormalAndCoplanarPoint(camDir.negate(), rig.getWorldPosition(new THREE.Vector3()));
  if (ray.ray.intersectPlane(plane, hit)) { const v = localDir(hit); const len = v.length(); if (len > 0.001) { v.divideScalar(len); pull.x += (v.x - pull.x) * 0.3; pull.y += (v.y - pull.y) * 0.3; pull.z += (v.z - pull.z) * 0.3; const l = Math.hypot(pull.x, pull.y, pull.z); pull.x /= l; pull.y /= l; pull.z /= l; pull.target = Math.max(0, Math.min(1.5, (len - 0.9) * 0.9)); } }
});
function release() {
  if (mode === 'pull') { if (!moved) { pokes.push({ x: pull.x, y: pull.y, z: pull.z, s: 0.22, age: 0 }); squashV -= 0.05; sfx('poke'); } else { pull.target = 0; if (pull.amt > 0.25) sfx('snap'); } }
  pull.target = 0; mode = null;
}
stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
stage.addEventListener('pointerleave', () => { tiltX = tiltY = 0; });

window.addEventListener('lab', () => { tgtCol.set(COLS[LAB.col]); drawLabel(); pokes.push({ x: 0, y: 1, z: 0, s: 0.12, age: 0 }); squashV -= 0.06; if (pokes.length > 6) pokes.shift(); });

/* ---------- loop ---------- */
function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 38 : 30; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();
let vis = true; new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(stage);
const clock = new THREE.Clock(); let start = 0;
drop = 0.001;
function frame() {
  requestAnimationFrame(frame);
  if (!vis) { clock.getDelta(); return; }
  const dt = Math.min(0.05, clock.getDelta()); start += dt;
  if (!still) T += dt;
  // drop-in: grow then splat
  if (start < 1.4) { const t = Math.max(0, (start - 0.2) / 0.9); drop = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 8) * (1 - t); drop = Math.max(0.001, drop); if (start > 0.85 && !rig.userData.splat) { rig.userData.splat = 1; squashV -= 0.25; sfx('poke'); } } else drop = 1;
  for (let i = pokes.length - 1; i >= 0; i--) { pokes[i].age += dt; if (pokes[i].age > 2.6) pokes.splice(i, 1); }
  const kSp = mode === 'pull' ? 0.14 : 0.09, damp = mode === 'pull' ? 0.72 : 0.86;
  pull.vel = (pull.vel + (pull.target - pull.amt) * kSp) * damp; pull.amt += pull.vel;
  squashV = (squashV - squash * 0.12) * 0.9; squash += squashV;
  const pr = PRE[LAB.base], f = 0.08;
  mat.roughness += (pr.rough - mat.roughness) * f; mat.transmission += (pr.trans - mat.transmission) * f; mat.thickness += (pr.thick - mat.thickness) * f; mat.clearcoat += (pr.clear - mat.clearcoat) * f; mat.sheen += (pr.sheen - mat.sheen) * f;
  if (mat.transmission < 0.01 && pr.trans === 0) mat.transmission = 0;
  mat.color.lerp(tgtCol, 0.08); mat.attenuationColor.copy(mat.color);
  if (!mode && !still) rig.rotation.y += 0.0025 + spin; spin *= 0.95;
  rig.rotation.x += ((tiltY * 0.25) - rig.rotation.x) * 0.05;
  camera.position.x += (tiltX * 0.8 - camera.position.x) * 0.04; camera.lookAt(LOOK);
  floaters.forEach((m, i) => { m.position.y = m.userData.y + Math.sin(T * 0.8 + i) * 0.12; });
  lid.position.y = -1.2 + Math.sin(T * 0.7) * 0.06; lid.rotation.z = 0.35 + Math.sin(T * 0.5) * 0.04;
  deform(); decorate();
  renderer.render(scene, camera);
}
frame();
window.__hero3d = true; stage.classList.remove('no3d'); stage.querySelectorAll('.fb').forEach(i => i.remove());
document.fonts && document.fonts.ready.then(drawLabel);
