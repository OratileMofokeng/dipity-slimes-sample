/* Dipity Slimes: 3D Studio Explorer. A dollhouse model of the studio (drip counter, brick and tin walls,
   paper flowers, pine tables). Each station is an experience; tap one and the camera flies to it. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('s3d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

scene.add(new THREE.HemisphereLight(0xffffff, 0xf2d4e6, 0.9));
const sun = new THREE.DirectionalLight(0xfff4ea, 1.7); sun.position.set(7, 11, 8); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
scene.add(sun);

/* ---------- helpers ---------- */
const std = (c, r = 0.75, extra = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r }, extra));
const phys = (c, extra = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.3, clearcoat: 0.6 }, extra));
function mesh(g, m, x = 0, y = 0, z = 0, parent = scene) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
const cyl = (rt, rb, h, m, x, y, z, p, seg = 32) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
const sph = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 32, 24), m, x, y, z, p);
function canvasTex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- textures ---------- */
const brick = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#ead8cd'; c.fillRect(0, 0, w, h); const B = ['#b8644c', '#a95a44', '#c27358', '#9e4f3c', '#b06a52']; for (let y = 0, r = 0; y < h; y += 32, r++) for (let x = (r % 2) * -48; x < w; x += 96) { c.fillStyle = B[Math.floor(rnd() * B.length)]; c.fillRect(x + 3, y + 3, 90, 26); } }, 2.2, 1.6);
const tin = canvasTex(256, 256, (c, w, h) => { for (let x = 0; x < w; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, '#eef1f4'); g.addColorStop(0.5, '#a9b0b8'); g.addColorStop(1, '#eef1f4'); c.fillStyle = g; c.fillRect(x, 0, 32, h); } }, 6, 1);
const wood = canvasTex(512, 256, (c, w, h) => { const P = ['#6e3f26', '#5d3420', '#7d4a2d', '#63391f']; for (let y = 0, i = 0; y < h; y += 42, i++) { c.fillStyle = P[i % 4]; c.fillRect(0, y, w, 40); c.strokeStyle = 'rgba(255,170,90,.25)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, y + 6 + k * 6); c.bezierCurveTo(w * .3, y + 2 + k * 6 + rnd() * 6, w * .6, y + 10 + k * 6, w, y + 6 + k * 6); c.stroke(); } } }, 3, 1);
const counterFront = canvasTex(1024, 384, (c, w, h) => {
  c.fillStyle = '#fff4ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#c2185b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 150);
  for (let x = w; x > 0;) { const hw = 22 + rnd() * 26, gap = 30 + rnd() * 60, L = 190 + rnd() * 150; const cx = x - gap - hw; if (cx < 20) break; c.lineTo(cx + hw, 150); c.quadraticCurveTo(cx + hw * .7, 160, cx + hw * .7, L - hw * .7); c.arc(cx, L - hw * .7, hw * .7, 0, Math.PI); c.quadraticCurveTo(cx - hw * .7, 160, cx - hw, 150); x = cx - hw; }
  c.lineTo(0, 150); c.closePath(); c.fill();
  c.fillStyle = '#fff4ea'; c.font = '700 64px Fredoka, sans-serif'; c.textAlign = 'center'; c.fillText('DIPITY SLIMES', w / 2, 100);
});
const rugTex = canvasTex(512, 512, (c, w, h) => { const g = c.createRadialGradient(256, 256, 10, 256, 256, 256); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffd0e8'); g.addColorStop(.6, '#ffe9d6'); g.addColorStop(.8, '#d2f4f6'); g.addColorStop(1, '#f7c6e2'); c.fillStyle = g; c.fillRect(0, 0, w, h); });

/* ---------- room ---------- */
const room = new THREE.Group(); scene.add(room);
box(12.4, 0.3, 9.4, std(0xe3dbe0, 0.9), 0, -0.15, 0, room);
box(6.3, 4.4, 0.3, std(0xffffff, 0.95, { map: brick }), -3.05, 2.2, -4.55, room);
const tinM = std(0xffffff, 0.45, { map: tin, metalness: 0.35 });
box(6.1, 2.8, 0.3, tinM, 3.05, 3.0, -4.55, room);
box(6.1, 1.6, 0.3, std(0xffffff, 0.8, { map: wood }), 3.05, 0.8, -4.55, room);
const sideBrick = brick.clone(); sideBrick.repeat.set(3.2, 1.6); sideBrick.needsUpdate = true;
box(0.3, 4.4, 9.4, std(0xffffff, 0.95, { map: sideBrick }), -6.05, 2.2, 0, room);
// doorway with daylight
const frameM = std(0x5a3220, 0.8);
box(1.8, 3.2, 0.1, std(0xf4fbff, 1, { emissive: 0xeaf7ff, emissiveIntensity: 0.9 }), -3.6, 1.6, -4.38, room);
box(0.16, 3.3, 0.22, frameM, -4.55, 1.65, -4.34, room); box(0.16, 3.3, 0.22, frameM, -2.65, 1.65, -4.34, room); box(2.06, 0.18, 0.22, frameM, -3.6, 3.3, -4.34, room);
box(0.08, 3.1, 0.06, frameM, -3.6, 1.55, -4.3, room);
const dl = new THREE.PointLight(0xdff2ff, 6, 9); dl.position.set(-3.6, 2, -3.4); scene.add(dl);
// rug
const rug = mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.03, 64), std(0xffffff, 1, { map: rugTex }), 1.6, 0.02, 1.2, room); rug.scale.z = 0.8;

/* paper flowers */
function flower(r, color, x, y, z, ry = 0, parent = room) {
  const g = new THREE.Group(); const pm = std(color, 0.9, { side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.48, 20, 12), pm); p.scale.set(1, 0.55, 0.18); p.position.set(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, i % 2 * 0.02); p.rotation.z = a; p.castShadow = true; g.add(p); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 16, 10), pm); p.scale.set(1, 0.6, 0.25); p.position.set(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, 0.06); p.rotation.z = a; g.add(p); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.14, 16, 10), std(0xfff1b8, 0.8)); c.position.z = 0.1; g.add(c);
  g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); return g;
}
flower(0.7, 0xc9b6ff, 0.6, 3.4, -4.32); flower(0.55, 0xffb3d6, 1.6, 3.0, -4.32); flower(0.5, 0xffffff, 2.5, 3.6, -4.32); flower(0.6, 0xffc9e3, 4.6, 3.2, -4.32); flower(0.45, 0xd7c8ff, 5.4, 3.8, -4.32);
flower(0.5, 0xffffff, -5.82, 3.3, 2.2, Math.PI / 2); flower(0.42, 0xffb3d6, -5.82, 3.7, 3.2, Math.PI / 2);

const pine = std(0xe2c290, 0.7), white = phys(0xffffff, { roughness: 0.4 });
function table(w, d, h, x, z, parent) { const g = new THREE.Group(); g.position.set(x, 0, z); box(w, 0.08, d, pine, 0, h, 0, g); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => box(0.08, h, 0.08, pine, a * (w / 2 - 0.08), h / 2, b * (d / 2 - 0.08), g)); box(w - 0.2, 0.05, d - 0.2, pine, 0, 0.25, 0, g); for (let i = 0; i < 6; i++) box(0.12, 0.02, d - 0.25, pine, -w / 2 + 0.25 + i * (w - 0.5) / 5, 0.29, 0, g); parent.add(g); return g; }
const SC = [0xff7cc8, 0x46d3dd, 0xa45ad8, 0xffa98a, 0x9fdf57, 0xffe066, 0xb98cff, 0xff9fd3];
function jar(x, y, z, col, parent, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 28), phys(0xffffff, { transmission: 0.92, roughness: 0.04, thickness: 0.15, ior: 1.45, clearcoat: 1 }), 0, 0.15, 0, g);
  const sl = mesh(new THREE.SphereGeometry(0.12, 24, 16), phys(col, { roughness: 0.25, clearcoat: 1 }), 0, 0.25, 0, g); sl.scale.y = 0.75;
  cyl(0.11, 0.11, 0.18, phys(col, { roughness: 0.3 }), 0, 0.12, 0, g);
  parent.add(g); return g;
}

/* ---------- stations ---------- */
const stations = [];
function station(i, x, z, anchorY, cam) { const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.i = i; scene.add(g); stations[i] = { g, anchor: new THREE.Vector3(x, anchorY, z), cam }; return g; }

// 0: Slime Bar, the drip counter with awning
{ const g = station(0, -2.6, 1.3, 3.15, [4.2, 3.0, 5.6]);
  const front = [std(0xffffff, 0.6), std(0xffffff, 0.6), std(0xfff4ea, 0.4), std(0xffffff, 0.6), std(0xffffff, 0.6, { map: counterFront }), std(0xfff4ea, 0.6)];
  mesh(new THREE.BoxGeometry(3.0, 1.1, 1.1), front, 0, 0.55, 0, g);
  box(3.15, 0.08, 1.25, white, 0, 1.14, 0, g);
  for (let k = 0; k < 7; k++) jar(-1.2 + k * 0.4, 1.18, -0.15, SC[k], g);
  // mixer
  const mx = std(0xf2f2f2, 0.3, { metalness: 0.4 }); box(0.42, 0.1, 0.3, mx, 1.15, 1.24, 0.25, g); box(0.12, 0.55, 0.12, mx, 1.3, 1.5, 0.25, g); const hd = mesh(new THREE.CapsuleGeometry(0.1, 0.35, 6, 16), mx, 1.15, 1.8, 0.25, g); hd.rotation.z = Math.PI / 2; cyl(0.15, 0.1, 0.2, std(0xdddddd, 0.15, { metalness: 0.9 }), 1.05, 1.38, 0.25, g);
  // awning
  [[-1.45, -0.5], [1.45, -0.5]].forEach(([a, b]) => cyl(0.04, 0.04, 2.6, white, a, 1.3 + 1.3, b, g, 12));
  const aw = box(3.4, 0.08, 1.7, std(0xffe7d6, 0.7), 0, 2.62, 0.25, g); aw.rotation.x = 0.12;
  for (let k = 0; k < 13; k++) { const s = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 24, 1, false, 0, Math.PI), std(0xfff6ef, 0.7), -1.56 + k * 0.26, 2.52, 1.12, g); s.rotation.set(Math.PI / 2, 0, Math.PI); }
}
// 1: Slime making from scratch, pine table with activator bottles and colour bins
{ const g = station(1, 0.7, -3.2, 2.0, [3.5, 3.2, 5.0]); table(2.6, 1.0, 0.95, 0, 0, g);
  for (let k = 0; k < 5; k++) { const b = cyl(0.09, 0.1, 0.36, phys(0xffffff, { transmission: 0.5, roughness: 0.2, thickness: 0.1 }), -1.0 + k * 0.22, 1.17, -0.25, g, 20); cyl(0.02, 0.02, 0.12, std(0xffffff, 0.4), -1.0 + k * 0.22, 1.41, -0.25, g, 8); }
  for (let k = 0; k < 6; k++) cyl(0.08, 0.08, 0.12, phys(SC[k], { roughness: 0.4 }), 0.1 + (k % 3) * 0.22, 1.05, -0.1 + Math.floor(k / 3) * 0.24, g, 20);
  [[0xffb3d6, -0.7], [0x9ee6ef, 0], [0xb9f0a6, 0.7]].forEach(([c, x]) => { box(0.6, 0.22, 0.6, phys(0xffffff, { transmission: 0.6, roughness: 0.2, thickness: 0.1 }), x, 0.42, 0, g); box(0.5, 0.12, 0.5, std(c, 0.9), x, 0.4, 0, g); });
  [[1.6, 0xc9b6ff, 0.45], [1.9, 0xffb3d6, 0.38], [-1.65, 0xffffff, 0.4]].forEach(([x, c, r], k) => { cyl(0.02, 0.02, 2.1 + k * 0.2, std(0x7aa36b, 0.8), x, 1.05 + k * 0.1, 0.1, g, 8); flower(r, c, x, 2.1 + k * 0.2, 0.1, 0.3, g); });
}
// 2: Slime designing, pine table with sprinkle and charm trays
{ const g = station(2, 3.7, -1.0, 2.0, [3.2, 3.4, 4.6]); table(2.4, 1.1, 0.95, 0, 0, g);
  const trayM = phys(0xffffff, { transmission: 0.7, roughness: 0.15, thickness: 0.1 });
  for (let t = 0; t < 2; t++) { box(1.0, 0.06, 0.6, trayM, -0.55 + t * 1.1, 1.02, 0, g);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.04, 0.11), std(0xffffff, 0.6), 24); const m4 = new THREE.Matrix4();
    for (let k = 0; k < 24; k++) { m4.setPosition(-0.55 + t * 1.1 - 0.42 + (k % 6) * 0.17, 1.07, -0.2 + Math.floor(k / 6) * 0.13); inst.setMatrixAt(k, m4); inst.setColorAt(k, new THREE.Color(SC[(k + t * 3) % SC.length])); }
    inst.castShadow = true; g.add(inst); }
  for (let k = 0; k < 5; k++) jar(-1.0 + k * 0.5, 0.99, 0.38, SC[k + 2], g, 0.8);
}
// 3: Taba squishies, shelves on the brick wall
{ const g = station(3, -5.55, -1.8, 2.9, [4.6, 2.6, 2.6]);
  for (let s = 0; s < 3; s++) box(0.6, 0.06, 2.2, white, 0, 0.9 + s * 0.65, 0, g);
  box(0.06, 2.3, 0.06, white, 0.25, 1.15, 1.05, g); box(0.06, 2.3, 0.06, white, 0.25, 1.15, -1.05, g);
  const eyeM = std(0x2a1633, 0.3);
  for (let s = 0; s < 3; s++) for (let k = 0; k < 4; k++) { const c = [0xffc4de, 0xb8eef3, 0xffe7a8, 0xd8c8ff, 0xc8f2c0][(s * 4 + k) % 5]; const z = -0.8 + k * 0.53; const y = 0.93 + s * 0.65; const sq = sph(0.2, phys(c, { roughness: 0.6, clearcoat: 0.2, sheen: 1, sheenColor: new THREE.Color(0xffffff) }), 0.02, y + 0.15, z, g); sq.scale.set(1, 0.78, 1);
    sph(0.022, eyeM, 0.2, y + 0.19, z - 0.06, g); sph(0.022, eyeM, 0.2, y + 0.19, z + 0.06, g); }
}
// 4: Comfort Corner, beanbag, lamp, side table
{ const g = station(4, 4.1, 2.6, 2.1, [-3.2, 2.6, 4.2]);
  const bb = sph(0.8, std(0xf3a6c8, 1), 0, 0.46, 0, g); bb.scale.set(1, 0.6, 1.05); bb.rotation.z = 0.2;
  const bb2 = sph(0.55, std(0xd8c8ff, 1), 0.85, 0.32, -0.7, g); bb2.scale.set(1, 0.55, 1);
  cyl(0.03, 0.03, 1.9, std(0xdfc6a0, 0.4, { metalness: 0.5 }), -1.0, 0.95, -0.6, g, 12); cyl(0.25, 0.3, 0.06, std(0xdfc6a0, 0.4), -1.0, 0.03, -0.6, g);
  const shade = mesh(new THREE.CylinderGeometry(0.2, 0.4, 0.38, 32, 1, true), std(0xfff3e0, 0.9, { emissive: 0xffc58a, emissiveIntensity: 0.6, side: THREE.DoubleSide }), -1.0, 1.95, -0.6, g); shade.castShadow = false;
  const lamp = new THREE.PointLight(0xffb070, 5, 4.5); lamp.position.set(-1.0, 1.75, -0.6); g.add(lamp);
  cyl(0.35, 0.35, 0.05, white, 1.0, 0.6, 0.6, g); cyl(0.05, 0.05, 0.6, white, 1.0, 0.3, 0.6, g, 12); jar(1.0, 0.63, 0.6, 0xa45ad8, g, 0.9);
  flower(0.35, 0xffffff, 0.2, 0.06, 1.0, 0, g).rotation.x = -Math.PI / 2;
}
// 5: Slime making + Comfort Corner, a kids' round table next to the corner
{ const g = station(5, 1.0, 2.1, 1.8, [2.0, 3.0, 4.6]);
  cyl(0.65, 0.65, 0.07, white, 0, 0.72, 0, g, 48); cyl(0.08, 0.2, 0.7, white, 0, 0.35, 0, g, 16);
  [[0.95, 0, 0x46d3dd], [-0.95, 0, 0xff9fd3], [0, 0.95, 0xffe066]].forEach(([x, z, c]) => cyl(0.24, 0.2, 0.45, phys(c, { roughness: 0.4 }), x, 0.225, z, g, 24));
  for (let k = 0; k < 3; k++) jar(-0.3 + k * 0.3, 0.76, (k % 2) * 0.2 - 0.1, SC[k * 2], g, 0.9);
}

/* floating sparkles */
const spk = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06), phys(0xffffff, { metalness: 1, roughness: 0.1, iridescence: 1 }), 30);
const spkP = []; for (let i = 0; i < 30; i++) spkP.push([rnd() * 11 - 5.5, 1 + rnd() * 3, rnd() * 8 - 4, rnd() * 6]); scene.add(spk);

/* ---------- camera ---------- */
const OV = { pos: new THREE.Vector3(11, 9.5, 13), tgt: new THREE.Vector3(0, 0.6, -0.4) };
const cur = { pos: OV.pos.clone(), tgt: OV.tgt.clone() }, want = { pos: OV.pos.clone(), tgt: OV.tgt.clone() };
let sel = -1, az = 0, el = 0, dragAz = 0, dragEl = 0;
function setWant() {
  let pos, tgt;
  if (sel < 0) { pos = OV.pos.clone(); tgt = OV.tgt.clone(); }
  else { const s = stations[sel]; tgt = s.anchor.clone(); tgt.y = 0.9; pos = tgt.clone().add(new THREE.Vector3(...s.cam).multiplyScalar(0.68)); }
  const off = pos.clone().sub(tgt); const r = off.length(); const sph = new THREE.Spherical().setFromVector3(off);
  sph.theta += az + dragAz; sph.phi = Math.min(1.4, Math.max(0.35, sph.phi - el - dragEl)); sph.radius = r * (host.clientWidth < 700 ? 1.25 : 1);
  want.pos.copy(tgt).add(new THREE.Vector3().setFromSpherical(sph)); want.tgt.copy(tgt);
}
window.STUDIO = { focus(i) { sel = i; dragAz = dragEl = 0; } };

let down = null, moved = false;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
host.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, az: dragAz, el: dragEl }; moved = false; try { host.setPointerCapture(e.pointerId); } catch (err) { } });
host.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 5) moved = true; dragAz = Math.max(-0.9, Math.min(0.9, down.az - dx * 0.005)); dragEl = Math.max(-0.4, Math.min(0.4, down.el - dy * 0.004)); });
host.addEventListener('pointerup', e => {
  if (down && !moved) { const b = host.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(stations.map(s => s.g), true)[0]; if (h) { let o = h.object; while (o && o.userData.i === undefined) o = o.parent; if (o) window.dispatchEvent(new CustomEvent('station', { detail: o.userData.i })); } }
  down = null;
});

/* ---------- loop ---------- */
const hsEls = () => [...document.querySelectorAll('#hss .hs')];
function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.9 ? 42 : 30; if (w > 820) camera.setViewOffset(w, h, -Math.min(200, w * 0.14), 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(host); resize();
let vis = false; new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(host);
const V = new THREE.Vector3(), M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1);
let t = 0; const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()); if (!vis) return; if (!still) t += dt;
  az = sel < 0 && !down && !still ? Math.sin(t * 0.15) * 0.18 : az * 0.95;
  setWant();
  const k = still ? 1 : 0.055; cur.pos.lerp(want.pos, k); cur.tgt.lerp(want.tgt, k);
  camera.position.copy(cur.pos); camera.lookAt(cur.tgt);
  for (let i = 0; i < spkP.length; i++) { const p = spkP[i]; V.set(p[0], p[1] + Math.sin(t + p[3]) * 0.2, p[2]); QQ.setFromEuler(new THREE.Euler(t + p[3], t * 0.7, 0)); M4.compose(V, QQ, S); spk.setMatrixAt(i, M4); }
  spk.instanceMatrix.needsUpdate = true;
  renderer.render(scene, camera);
  const w = host.clientWidth, h = host.clientHeight;
  hsEls().forEach(el => { const s = stations[+el.dataset.i]; if (!s) return; V.copy(s.anchor); V.y += Math.sin(t * 2 + +el.dataset.i) * 0.06; V.project(camera); const off = V.z > 1 || V.x < -1.1 || V.x > 1.1 || V.y < -1.1 || V.y > 1.1; el.style.transform = `translate(${(V.x * 0.5 + 0.5) * w}px,${(-V.y * 0.5 + 0.5) * h}px)`; el.classList.toggle('off', off || (sel >= 0 && +el.dataset.i !== sel)); });
}
frame();
window.__studio3d = true; document.getElementById('explorer').classList.remove('no3d');
document.fonts && document.fonts.ready.then(() => { /* label font for counter */ });
