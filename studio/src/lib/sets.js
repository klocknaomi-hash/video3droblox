// Décors réutilisables. Échelle : 1 m = U unités (un adulte ≈ 5,3 unités ≈ 1,65 m).
// Chaque décor renvoie { group, light(scene, renderer), cams, spots } :
//  - cams : cadrages prêts à l'emploi { pos, target, fov }
//  - spots : positions où poser les personnages
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rbox, mesh, std, GOLD } from './body.js';
import { cobble, bricks, plaster, planks, roofTiles, grass, asphalt, slabs, wallpaper, skyTexture, signTexture } from './surfaces.js';
import { rng, canvas } from './textures.js';

export const U = 3.2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (tx, o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...tx, ...o });
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: '#2d4a63', roughness: 0.08, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.6 });
const cloneTex = (t, repeat) => { const c = t.clone(); c.repeat.set(...repeat); c.needsUpdate = true; return c; };
function withRepeat(set, repeat) { const o = {}; for (const k in set) o[k] = cloneTex(set[k], repeat); return o; }

// ------------------------------------------------------------------ lumière
// preset : 'jour' (soleil chaud), 'dore' (fin d'après-midi), 'fete' (soir doré), 'chambre', 'frigo'
export function lightRig(scene, renderer, preset = 'jour', { size = 40, center = V(0, 0, 0) } = {}) {
  const P = {
    jour: { sky: ['#6fa8e0', '#cfe3f0', '#fbe6c8'], sun: '#ffe2b8', si: 3.0, dir: V(-0.5, 0.85, 0.6), hemi: ['#dbe9ff', '#c9b48f', 1.0], env: 0.5, exp: 0.95, fog: '#e8dccb' },
    dore: { sky: ['#5f8fd0', '#f3c99a', '#ffb878'], sun: '#ffc27a', si: 3.4, dir: V(-0.8, 0.45, 0.5), hemi: ['#c9d6f0', '#a8865c', 0.8], env: 0.45, exp: 0.95, fog: '#f0c79c' },
    fete: { sky: ['#2c3e74', '#b56a7a', '#ffb070'], sun: '#ffb46a', si: 2.2, dir: V(-0.7, 0.4, 0.6), hemi: ['#8fa0d8', '#8a5a3a', 0.6], env: 0.35, exp: 1.05, fog: '#c48a7a' },
    chambre: { sky: ['#f1d6c2', '#f1d6c2', '#f1d6c2'], sun: '#fff0d8', si: 1.6, dir: V(0.6, 0.6, 0.5), hemi: ['#fff1e0', '#b08a6a', 0.7], env: 0.6, exp: 1.0, fog: null },
    frigo: { sky: ['#20262c', '#20262c', '#20262c'], sun: '#e6f3ff', si: 0.6, dir: V(0.2, 1, 0.4), hemi: ['#eef7ff', '#7d93a8', 0.6], env: 0.5, exp: 0.9, fog: null },
  }[preset];
  scene.background = skyTexture(...P.sky);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = P.env;
  renderer.toneMappingExposure = P.exp;
  if (P.fog) scene.fog = new THREE.Fog(P.fog, size * 1.2, size * 4);
  const hemi = new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]); scene.add(hemi);
  const sun = new THREE.DirectionalLight(P.sun, P.si);
  sun.position.copy(center).addScaledVector(P.dir.clone().normalize(), size * 1.5); sun.target.position.copy(center);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.blurSamples = 12; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: size * 4 });
  scene.add(sun, sun.target);
  return { sun, hemi };
}

// ------------------------------------------------------------------ éléments
export function windowUnit({ w = 1.1 * U, h = 1.45 * U, frame = '#f4efe6', shutters = null, flowers = false, balcony = false, lit = false } = {}) {
  const g = new THREE.Group();
  const fm = std(frame, { roughness: 0.6 });
  g.add(mesh(new THREE.PlaneGeometry(w, h), lit ? std('#ffd9a0', { emissive: '#ffb860', emissiveIntensity: 0.8 }) : glassMat(), { pos: [0, 0, -0.08], shadow: false }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.16, h + 0.16, 0.2, 0.04), fm, { pos: [sx * w / 2, 0, 0] }));
  for (const sy of [-1, 1]) g.add(mesh(rbox(w + 0.16, 0.16, 0.2, 0.04), fm, { pos: [0, sy * h / 2, 0] }));
  g.add(mesh(rbox(0.08, h, 0.12, 0.02), fm, { pos: [0, 0, -0.02] }));
  g.add(mesh(rbox(w, 0.08, 0.12, 0.02), fm, { pos: [0, h * 0.18, -0.02] }));
  g.add(mesh(rbox(w + 0.5, 0.14, 0.5, 0.04), std('#e8e1d4', { roughness: 0.8 }), { pos: [0, -h / 2 - 0.1, 0.15] })); // appui
  if (shutters) {
    const sm = std(shutters, { roughness: 0.7 });
    for (const sx of [-1, 1]) {
      const s = new THREE.Group(); s.position.set(sx * (w / 2 + w * 0.27), 0, 0.06); g.add(s);
      s.add(mesh(rbox(w * 0.5, h + 0.1, 0.1, 0.03), sm));
      for (let k = 0; k < 9; k++) s.add(mesh(rbox(w * 0.42, 0.07, 0.06, 0.02), std(new THREE.Color(shutters).multiplyScalar(0.85), { roughness: 0.7 }), { pos: [0, -h / 2 + (k + 0.8) * h / 10, 0.07], rot: [0.5, 0, 0] }));
    }
  }
  if (flowers) {
    g.add(mesh(rbox(w * 0.95, 0.35, 0.4, 0.05), std('#b55a3a'), { pos: [0, -h / 2 + 0.12, 0.35] }));
    const r = rng(Math.floor(w * 100));
    for (let i = 0; i < 12; i++) g.add(mesh(new THREE.SphereGeometry(0.14 + r() * 0.08, 10, 8), std(['#e8486a', '#f4c842', '#ffffff', '#e86aa8'][i % 4], { roughness: 0.6 }), { pos: [(r() - 0.5) * w * 0.85, -h / 2 + 0.35 + r() * 0.15, 0.35 + (r() - 0.5) * 0.2] }));
    for (let i = 0; i < 8; i++) g.add(mesh(new THREE.SphereGeometry(0.17, 8, 6), std('#4f8a3a'), { pos: [(r() - 0.5) * w * 0.9, -h / 2 + 0.28, 0.4], scale: [1.4, 0.7, 1] }));
  }
  if (balcony) {
    const bm = std('#2b2b2e', { roughness: 0.4, metalness: 0.6 });
    g.add(mesh(rbox(w + 0.8, 0.15, 0.9, 0.03), std('#e8e1d4'), { pos: [0, -h / 2 - 0.08, 0.45] }));
    g.add(mesh(rbox(w + 0.8, 0.06, 0.06, 0.02), bm, { pos: [0, -h / 2 + 1.2, 0.86] }));
    for (let i = 0; i <= 10; i++) g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 6), bm, { pos: [-(w + 0.8) / 2 + i * (w + 0.8) / 10, -h / 2 + 0.6, 0.86] }));
  }
  return g;
}

export function door({ w = 1.1 * U, h = 2.2 * U, color = '#2f5a4a', arch = false, glass = true } = {}) {
  const g = new THREE.Group();
  const dm = std(color, { roughness: 0.5, clearcoat: 0.4 });
  g.add(mesh(rbox(w + 0.5, h + 0.3, 0.3, 0.05), std('#e9e2d6', { roughness: 0.7 }), { pos: [0, h / 2 + 0.05, -0.05] }));
  g.add(mesh(rbox(w, h, 0.25, 0.04), dm, { pos: [0, h / 2, 0.05] }));
  for (const sx of [-1, 1]) for (const sy of [0.28, 0.72]) {
    if (glass && sy > 0.5) g.add(mesh(new THREE.PlaneGeometry(w * 0.36, h * 0.3), glassMat(), { pos: [sx * w * 0.22, h * sy, 0.19], shadow: false }));
    else g.add(mesh(rbox(w * 0.36, h * 0.32, 0.06, 0.03), dm, { pos: [sx * w * 0.22, h * sy, 0.2] }));
  }
  g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), GOLD(), { pos: [w * 0.38, h * 0.48, 0.28] }));
  if (arch) g.add(mesh(new THREE.CylinderGeometry(w / 2 + 0.25, w / 2 + 0.25, 0.3, 32, 1, false, -Math.PI / 2, Math.PI), std('#e9e2d6'), { pos: [0, h + 0.1, -0.05], rot: [Math.PI / 2, 0, 0] }));
  g.add(mesh(rbox(w + 0.9, 0.25, 0.9, 0.04), std('#cfc6b8'), { pos: [0, 0.12, 0.35] })); // marche
  return g;
}

export function awning(w, { a = '#c8443e', b = '#f6efe4', depth = 1.4 * U, drop = 0.9 } = {}) {
  const g = new THREE.Group(), n = 12;
  for (let i = 0; i < n; i++) {
    const m = std(i % 2 ? a : b, { roughness: 0.85, side: THREE.DoubleSide });
    const p = mesh(new THREE.PlaneGeometry(w / n, depth), m, { pos: [-w / 2 + (i + 0.5) * w / n, -drop / 2, depth / 2], rot: [-Math.PI / 2 + Math.atan2(drop, depth), 0, 0] });
    g.add(p);
    const fr = mesh(new THREE.CylinderGeometry(w / n / 2, w / n / 2, 0.06, 12, 1, false, 0, Math.PI), m, { pos: [-w / 2 + (i + 0.5) * w / n, -drop - 0.25, depth], rot: [0, 0, Math.PI / 2] });
    fr.scale.set(5, 1, 1); g.add(fr);
  }
  return g;
}

// Immeuble / maison de ville : façade avant détaillée (z+), volumes simples ailleurs.
export function building({ w = 7 * U, floors = 3, floorH = 3 * U, d = 8 * U, wall = '#efd9b4', roof = '#c0603e', shutters = '#4f7d9a', shop = null, flowers = true, seed = 1, doorColor = '#2f5a4a', base = 'stone' } = {}) {
  const g = new THREE.Group(), H = floors * floorH;
  const wm = mat(withRepeat(plaster(wall, { seed }), [w / 10, H / 10]));
  g.add(mesh(new THREE.BoxGeometry(w, H, d), wm, { pos: [0, H / 2, -d / 2] }));
  // soubassement
  const bm = base === 'brick' ? mat(withRepeat(bricks('#a95b43'), [w / 8, 0.4])) : std('#d6ccbb', { roughness: 0.9 });
  g.add(mesh(rbox(w + 0.1, 0.9 * U, 0.3, 0.04), bm, { pos: [0, 0.45 * U, 0.05] }));
  // corniches entre étages
  for (let f = 1; f <= floors; f++) g.add(mesh(rbox(w + 0.4, 0.3, 0.5, 0.06), std('#f5efe4', { roughness: 0.8 }), { pos: [0, f * floorH - 0.1, 0.1] }));
  // toit en pente
  const rt = withRepeat(roofTiles(roof), [w / 6, d / 8]);
  const rh = 2.2 * U;
  for (const s of [-1, 1]) {
    const L = Math.hypot(d / 2, rh);
    const p = mesh(new THREE.BoxGeometry(w + 0.8, 0.3, L + 0.6), mat(rt, { roughness: 0.8 }), { pos: [0, H + rh / 2, -d / 2 + s * d / 4], rot: [s * Math.atan2(rh, d / 2), 0, 0] });
    g.add(p);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rh)]);
  for (const s of [-1, 1]) g.add(mesh(new THREE.ShapeGeometry(gable), wm, { pos: [s * w / 2, H, -d / 2], rot: [0, s * Math.PI / 2, 0] }));
  g.add(mesh(rbox(0.8 * U, 1.6 * U, 0.8 * U, 0.05), mat(withRepeat(bricks('#9a4e3a'), [0.5, 1])), { pos: [w * 0.3, H + rh * 0.8, -d * 0.35] })); // cheminée
  // fenêtres
  const r = rng(seed * 7 + 3);
  const cols = Math.max(2, Math.round(w / (2.6 * U)));
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + (c + 0.5) * w / cols;
    if (f === 0 && shop) continue;
    if (f === 0 && c === Math.floor(cols / 2)) { const dd = door({ color: doorColor }); dd.position.set(x, 0, 0.05); g.add(dd); continue; }
    const wu = windowUnit({ shutters, flowers: flowers && r() > 0.45, balcony: f > 0 && r() > 0.65, lit: false });
    wu.position.set(x, f * floorH + floorH * 0.52, 0.12); g.add(wu);
  }
  if (shop) {
    const sh = new THREE.Group(); sh.position.set(0, 0, 0.1); g.add(sh);
    const sw = w * 0.9, shH = floorH * 0.82;
    sh.add(mesh(rbox(sw + 0.4, shH + 0.3, 0.3, 0.05), std(shop.color || '#2d4a3e', { roughness: 0.5, clearcoat: 0.3 }), { pos: [0, shH / 2 + 0.1, 0] }));
    sh.add(mesh(new THREE.PlaneGeometry(sw * 0.6, shH * 0.62), shop.lit === false ? glassMat() : std('#ffe2b0', { emissive: '#ffbe6e', emissiveIntensity: 0.55, roughness: 0.3 }), { pos: [-sw * 0.15, shH * 0.38, 0.17], shadow: false }));
    const dd = door({ color: shop.color || '#2d4a3e', w: 0.95 * U, h: shH * 0.75 }); dd.position.set(sw * 0.32, 0, 0.1); sh.add(dd);
    sh.add(mesh(new THREE.PlaneGeometry(sw * 0.9, 0.9 * U * 0.8), std('#ffffff', { map: signTexture(shop.name, { bg: shop.color || '#2d4a3e', fg: shop.fg || '#f6e7c1' }), roughness: 0.5 }), { pos: [0, shH * 0.9, 0.2] }));
    if (shop.awning) { const aw = awning(sw * 0.66, shop.awning); aw.position.set(-sw * 0.15, shH * 0.78, 0.2); sh.add(aw); }
    if (shop.display) shop.display(sh, sw, shH);
  }
  return g;
}

export function tree({ h = 5 * U, r = 2.2 * U, seed = 1, color = '#5d9a45' } = {}) {
  const g = new THREE.Group(), rr = rng(seed);
  g.add(mesh(new THREE.CylinderGeometry(0.25 * U, 0.35 * U, h * 0.55, 10), std('#6b4a32', { roughness: 0.95 }), { pos: [0, h * 0.27, 0] }));
  const lm = std(color, { roughness: 0.85 }), lm2 = std(new THREE.Color(color).offsetHSL(0.02, 0.05, 0.08), { roughness: 0.85 });
  for (let i = 0; i < 9; i++) {
    const a = rr() * 6.28, d = rr() * r * 0.6;
    g.add(mesh(new THREE.IcosahedronGeometry(r * (0.45 + rr() * 0.25), 1), i % 3 ? lm : lm2, { pos: [Math.cos(a) * d, h * 0.62 + rr() * r * 0.7, Math.sin(a) * d] }));
  }
  return g;
}
export function streetLamp(h = 4.2 * U) {
  const g = new THREE.Group(), m = std('#24302c', { roughness: 0.4, metalness: 0.6 });
  g.add(mesh(new THREE.CylinderGeometry(0.05 * U, 0.08 * U, h, 10), m, { pos: [0, h / 2, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.16 * U, 0.08 * U, 0.45 * U, 6), m, { pos: [0, h + 0.3 * U, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.13 * U, 0.07 * U, 0.34 * U, 6), std('#fff2c8', { emissive: '#ffcf80', emissiveIntensity: 0.6 }), { pos: [0, h + 0.2 * U, 0] }));
  return g;
}
export function bench() {
  const g = new THREE.Group(), wm = std('#8a5a36', { roughness: 0.8 }), im = std('#2a2c2e', { metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(1.8 * U, 0.06 * U, 0.12 * U, 0.03), wm, { pos: [0, 0.45 * U, (i - 1) * 0.14 * U] }));
  for (let i = 0; i < 2; i++) g.add(mesh(rbox(1.8 * U, 0.1 * U, 0.04 * U, 0.03), wm, { pos: [0, (0.62 + i * 0.16) * U, -0.22 * U], rot: [-0.2, 0, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.06 * U, 0.85 * U, 0.5 * U, 0.03), im, { pos: [sx * 0.8 * U, 0.42 * U, -0.05 * U] }));
  return g;
}
export function cafeTable() {
  const g = new THREE.Group(), m = std('#2a2c2e', { metalness: 0.7, roughness: 0.35 });
  g.add(mesh(new THREE.CylinderGeometry(0.35 * U, 0.35 * U, 0.04 * U, 24), std('#e9e5dc', { roughness: 0.3 }), { pos: [0, 0.75 * U, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.03 * U, 0.03 * U, 0.75 * U, 8), m, { pos: [0, 0.37 * U, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.2 * U, 0.22 * U, 0.03 * U, 16), m, { pos: [0, 0.015 * U, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.05 * U, 0.04 * U, 0.1 * U, 12), std('#ffffff', { roughness: 0.2 }), { pos: [0.1 * U, 0.82 * U, 0] }));
  for (const a of [0.6, 2.6]) {
    const c = new THREE.Group(); c.position.set(Math.cos(a) * 0.6 * U, 0, Math.sin(a) * 0.6 * U); c.rotation.y = -a - Math.PI / 2; g.add(c);
    c.add(mesh(new THREE.CylinderGeometry(0.2 * U, 0.2 * U, 0.04 * U, 16), std('#c8443e', { roughness: 0.6 }), { pos: [0, 0.46 * U, 0] }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.add(mesh(new THREE.CylinderGeometry(0.015 * U, 0.015 * U, 0.46 * U, 6), m, { pos: [sx * 0.13 * U, 0.23 * U, sz * 0.13 * U] }));
    c.add(mesh(rbox(0.36 * U, 0.35 * U, 0.03 * U, 0.02), m, { pos: [0, 0.68 * U, -0.18 * U] }));
  }
  return g;
}
export function planter(seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  g.add(mesh(rbox(0.8 * U, 0.6 * U, 0.8 * U, 0.06), std('#9a5a3c', { roughness: 0.85 }), { pos: [0, 0.3 * U, 0] }));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.IcosahedronGeometry(0.28 * U, 1), std(i % 2 ? '#4e8a3c' : '#62a24a'), { pos: [(r() - 0.5) * 0.4 * U, 0.75 * U + r() * 0.3 * U, (r() - 0.5) * 0.4 * U] }));
  return g;
}
// Guirlande d'ampoules entre deux points (fête).
export function stringLights(a, b, { sag = 1.2 * U, n = 18, color = '#ffd27a', bulb = 0.09 * U } = {}) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag;
  const c = new THREE.QuadraticBezierCurve3(a, mid, b);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.025 * U, 5), std('#222')));
  const bm = std(color, { emissive: color, emissiveIntensity: 2.2, roughness: 0.3 });
  for (let i = 1; i < n; i++) g.add(mesh(new THREE.SphereGeometry(bulb, 10, 8), bm, { pos: c.getPoint(i / n).toArray(), shadow: false }));
  return g;
}
export function bunting(a, b, { sag = 0.9 * U, n = 14, colors = ['#24429a', '#f6f6f6', '#d02a30', '#f4c842'] } = {}) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag;
  const c = new THREE.QuadraticBezierCurve3(a, mid, b);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.02 * U, 5), std('#eee')));
  const tri = new THREE.Shape([new THREE.Vector2(-0.22 * U, 0), new THREE.Vector2(0.22 * U, 0), new THREE.Vector2(0, -0.5 * U)]);
  for (let i = 1; i < n; i++) {
    const p = c.getPoint(i / n), t = c.getTangent(i / n);
    const f = mesh(new THREE.ShapeGeometry(tri), std(colors[i % colors.length], { side: THREE.DoubleSide, roughness: 0.8 }), { pos: p.toArray() });
    f.rotation.y = -Math.atan2(t.z, t.x); g.add(f);
  }
  return g;
}

// ================================================================== D2 — Rue commerçante
export function rueCommercante() {
  const g = new THREE.Group();
  const roadW = 6 * U, walkW = 3.2 * U, L = 80 * U;
  g.add(mesh(new THREE.PlaneGeometry(roadW, L), mat(withRepeat(cobble('#b3a083'), [roadW / 4, L / 4])), { pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0] }));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(walkW, 0.15 * U, L), mat(withRepeat(slabs('#d4cbbd'), [walkW / 4, L / 4])), { pos: [s * (roadW / 2 + walkW / 2), 0.075 * U, 0] }));
    g.add(mesh(new THREE.BoxGeometry(0.25 * U, 0.17 * U, L), std('#bdb3a3', { roughness: 0.8 }), { pos: [s * (roadW / 2 + 0.12 * U), 0.085 * U, 0] }));
  }
  const shops = [
    { name: 'Café du Coin', color: '#2d4a3e', awning: { a: '#2d6a4f', b: '#f6efe4' }, display: null },
    { name: 'Boulangerie', color: '#7a3b2e', awning: { a: '#c8443e', b: '#f6efe4' } },
    { name: 'Fleurs', color: '#4a4f7a', awning: { a: '#e3a8b6', b: '#fbf3f1' } },
    { name: 'Coiffure', color: '#2f2f35', awning: { a: '#2f2f35', b: '#e9d7b0' } },
    null, null,
  ];
  const walls = ['#efd9b4', '#f2c6a8', '#e9e2cf', '#d9e2d0', '#f3d7c4', '#e8d1a8', '#dfe3ea'];
  const shutt = ['#4f7d9a', '#6f8f5a', '#a2493a', '#3e6a74', '#8a6a9a'];
  for (const s of [-1, 1]) {
    let z = -L / 2 + 4 * U, i = s > 0 ? 2 : 0;
    while (z < L / 2 - 4 * U) {
      const w = (6 + (i * 37 % 3)) * U, floors = 3 + (i % 2);
      const b = building({ w, floors, wall: walls[i % walls.length], shutters: shutt[i % shutt.length], shop: shops[i % shops.length], seed: i + 1, roof: i % 3 ? '#b9583a' : '#8c4a3a' });
      b.position.set(s * (roadW / 2 + walkW), 0.15 * U, z + w / 2); b.rotation.y = -s * Math.PI / 2; g.add(b);
      z += w + 0.05; i++;
    }
    for (let k = 0; k < 5; k++) {
      const lp = streetLamp(); lp.position.set(s * (roadW / 2 + 0.6 * U), 0.15 * U, -30 * U + k * 15 * U); g.add(lp);
      const t = planter(k + (s > 0 ? 10 : 0)); t.position.set(s * (roadW / 2 + 1.0 * U), 0.15 * U, -22 * U + k * 15 * U); g.add(t);
    }
  }
  // terrasse du café (côté gauche, devant)
  for (let k = 0; k < 3; k++) { const t = cafeTable(); t.position.set(-(roadW / 2 + walkW * 0.45), 0.15 * U, -8 * U + k * 2.2 * U); g.add(t); }
  const bc = bench(); bc.position.set(roadW / 2 + walkW * 0.55, 0.15 * U, 6 * U); bc.rotation.y = -Math.PI / 2; g.add(bc);
  return {
    group: g, light: (scene, r) => lightRig(scene, r, 'jour', { size: 30 * U / 3.2 * 3 }),
    cams: {
      large: { pos: V(2 * U, 2.4 * U, 22 * U), target: V(-1 * U, 1.6 * U, 0), fov: 50 },
      ras_du_sol: { pos: V(0.5 * U, 0.12 * U, 6 * U), target: V(0, 0.4 * U, 0), fov: 60 },
      trottoir: { pos: V(-2 * U, 1.7 * U, 10 * U), target: V(-roadW / 2 - walkW * 0.5, 1.2 * U, 0), fov: 40 },
    },
    spots: { centre: V(0, 0, 0), trottoir_g: V(-(roadW / 2 + walkW * 0.5), 0.15 * U, 0), trottoir_d: V(roadW / 2 + walkW * 0.5, 0.15 * U, 0), terrasse: V(-(roadW / 2 + walkW * 0.45), 0.15 * U, -6 * U) },
  };
}

// ================================================================== D3 — Entrée de l'immeuble de Kenza
export function entreeImmeuble() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.PlaneGeometry(60 * U, 40 * U), mat(withRepeat(slabs('#d4cbbd'), [15, 10])), { rot: [-Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(60 * U, 12 * U), mat(withRepeat(asphalt(), [12, 3])), { pos: [0, 0.01, 12 * U], rot: [-Math.PI / 2, 0, 0] }));
  // immeuble haussmannien clair, 5 étages, porte cochère très haute (Kenza = 4 m)
  const W = 16 * U, floorH = 3.2 * U, floors = 5, H = floors * floorH;
  const wm = mat(withRepeat(plaster('#efe3cc', { seed: 4 }), [W / 10, H / 10]));
  g.add(mesh(new THREE.BoxGeometry(W, H, 10 * U), wm, { pos: [0, H / 2, -5 * U] }));
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(W, 0.04 * U, 0.06, 0.01), std('#e3d6bd'), { pos: [0, i * 0.5 * U + 0.5 * U, 0.02] })); // refends (bossage)
  for (let f = 1; f <= floors; f++) g.add(mesh(rbox(W + 0.4, 0.35, 0.6, 0.06), std('#f4eddf'), { pos: [0, f * floorH, 0.15] }));
  const doorW = 1.9 * U, doorH = 2.7 * U;
  const big = door({ w: doorW, h: doorH, color: '#1f3b34', arch: false, glass: true }); big.position.set(0, 0, 0.1); g.add(big);
  g.add(mesh(new THREE.PlaneGeometry(1.4 * U, 0.4 * U), std('#ffffff', { map: signTexture('N° 12', { bg: '#1f3b34', fg: '#e0c27a', w: 512, h: 160, font: 'bold 110px Georgia, serif' }) }), { pos: [0, doorH + 0.32 * U, 0.22] }));
  for (const sx of [-1, 1]) {
    for (let f = 0; f < floors; f++) {
      for (const k of [1, 2]) {
        if (f === 0 && k === 1) continue;
        const wu = windowUnit({ w: 1.2 * U, h: 2.0 * U, balcony: f === 1 || f === 4, flowers: f > 1 && (k + f) % 2 === 0 });
        wu.position.set(sx * (k * 3.6 * U + 0.4 * U), f * floorH + floorH * 0.5, 0.15); g.add(wu);
      }
    }
    const p = planter(sx > 0 ? 3 : 4); p.position.set(sx * 2.6 * U, 0, 1.2 * U); g.add(p);
    const pl = mesh(rbox(0.18 * U, 0.28 * U, 0.05 * U, 0.02), GOLD(), { pos: [sx * 1.4 * U, 1.3 * U, 0.15] }); if (sx > 0) g.add(pl); // interphone
  }
  const lp = streetLamp(); lp.position.set(-7 * U, 0, 6 * U); g.add(lp);
  const tr = tree({ seed: 5 }); tr.position.set(9 * U, 0, 7 * U); g.add(tr);
  return {
    group: g, light: (scene, r) => lightRig(scene, r, 'jour', { size: 22 * U / 3.2 * 3 }),
    cams: {
      porte: { pos: V(3 * U, 2.0 * U, 16 * U), target: V(0, 3.0 * U, 0), fov: 55 },
      contre_plongee: { pos: V(2.5 * U, 0.3 * U, 9 * U), target: V(0, 3.5 * U, 2 * U), fov: 60 },
    },
    spots: { seuil: V(2.6 * U, 0, 2.4 * U), porte: V(0, 0, 1.2 * U), trottoir: V(2 * U, 0, 6 * U) },
  };
}

// ================================================================== D4 — Chambre de Lina
export function chambre() {
  const g = new THREE.Group();
  const W = 4.2 * U, D = 3.8 * U, H = 2.7 * U;
  g.add(mesh(new THREE.PlaneGeometry(W, D), mat(withRepeat(planks('#c08a58'), [2, 2]), { roughness: 0.55 }), { rot: [-Math.PI / 2, 0, 0] }));
  const wp = wallpaper('#f4dcd8', '#e6b4b0');
  const wallM = mat(withRepeat(wp, [4, 3]));
  g.add(mesh(new THREE.PlaneGeometry(W, H), wallM, { pos: [0, H / 2, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), wallM, { pos: [-W / 2, H / 2, 0], rot: [0, Math.PI / 2, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), wallM, { pos: [W / 2, H / 2, 0], rot: [0, -Math.PI / 2, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(W, D), std('#fbf4ee'), { pos: [0, H, 0], rot: [Math.PI / 2, 0, 0] }));
  for (const [x, z, ry, len] of [[0, -D / 2 + 0.05, 0, W], [-W / 2 + 0.05, 0, Math.PI / 2, D], [W / 2 - 0.05, 0, -Math.PI / 2, D]]) g.add(mesh(rbox(len, 0.12 * U, 0.04 * U, 0.01), std('#ffffff'), { pos: [x, 0.06 * U, z], rot: [0, ry, 0] }));
  // fenêtre (lumière du jour) sur le mur gauche
  const win = windowUnit({ w: 1.1 * U, h: 1.3 * U, frame: '#ffffff' }); win.position.set(-W / 2 + 0.06, 1.5 * U, -0.3 * U); win.rotation.y = Math.PI / 2; g.add(win);
  win.children[0].material = std('#cfe6ff', { emissive: '#dff0ff', emissiveIntensity: 0.9 });
  for (const s of [-1, 1]) g.add(mesh(rbox(0.04 * U, 1.7 * U, 0.4 * U, 0.02), std('#f4c6cf', { roughness: 0.9 }), { pos: [-W / 2 + 0.12, 1.35 * U, -0.3 * U + s * 0.75 * U] })); // rideaux
  // lit
  const bed = new THREE.Group(); bed.position.set(W / 2 - 1.05 * U, 0, -D / 2 + 1.1 * U); g.add(bed);
  bed.add(mesh(rbox(1.5 * U, 0.35 * U, 2.1 * U, 0.05), std('#e9dccb'), { pos: [0, 0.2 * U, 0] }));
  bed.add(mesh(rbox(1.45 * U, 0.22 * U, 2.0 * U, 0.12 * U), std('#ffffff', { roughness: 0.95 }), { pos: [0, 0.48 * U, 0] }));
  bed.add(mesh(rbox(1.5 * U, 0.16 * U, 1.35 * U, 0.08 * U), std('#f2a7b8', { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffd6e0') }), { pos: [0, 0.6 * U, 0.33 * U] }));
  bed.add(mesh(rbox(1.6 * U, 1.1 * U, 0.12 * U, 0.05), std('#e9dccb'), { pos: [0, 0.55 * U, -1.05 * U] }));
  for (const sx of [-1, 1]) bed.add(mesh(rbox(0.6 * U, 0.2 * U, 0.4 * U, 0.08 * U), std('#ffffff', { roughness: 0.95 }), { pos: [sx * 0.36 * U, 0.68 * U, -0.75 * U] }));
  bed.add(mesh(rbox(0.4 * U, 0.4 * U, 0.15 * U, 0.08 * U), std('#f6d36b', { roughness: 0.9 }), { pos: [0, 0.82 * U, -0.62 * U], rot: [-0.2, 0, 0] }));
  // coiffeuse + miroir à ampoules (contre le mur du fond, à gauche)
  const vt = new THREE.Group(); vt.position.set(-0.6 * U, 0, -D / 2 + 0.3 * U); g.add(vt);
  const wm = std('#fbf6f2', { roughness: 0.4 });
  vt.add(mesh(rbox(1.3 * U, 0.06 * U, 0.5 * U, 0.02), wm, { pos: [0, 0.78 * U, 0] }));
  for (const sx of [-1, 1]) vt.add(mesh(rbox(0.4 * U, 0.75 * U, 0.48 * U, 0.02), wm, { pos: [sx * 0.43 * U, 0.38 * U, 0] }));
  for (const sx of [-1, 1]) vt.add(mesh(new THREE.SphereGeometry(0.03 * U, 10, 8), GOLD(), { pos: [sx * 0.43 * U, 0.55 * U, 0.25 * U] }));
  vt.add(mesh(rbox(1.0 * U, 1.0 * U, 0.06 * U, 0.04), wm, { pos: [0, 1.4 * U, -0.2 * U] }));
  vt.add(mesh(new THREE.PlaneGeometry(0.86 * U, 0.86 * U), new THREE.MeshPhysicalMaterial({ color: '#cfdde6', metalness: 0.35, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.6 }), { pos: [0, 1.4 * U, -0.16 * U], shadow: false }));
  const bulb = std('#fff6e0', { emissive: '#ffe4b0', emissiveIntensity: 1.6 });
  for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) vt.add(mesh(new THREE.SphereGeometry(0.045 * U, 12, 8), bulb, { pos: [sx * 0.47 * U, 1.04 * U + i * 0.24 * U, -0.14 * U], shadow: false }));
  for (let i = 0; i < 4; i++) vt.add(mesh(new THREE.CylinderGeometry(0.03 * U, 0.03 * U, 0.12 * U, 10), std(['#e86a8a', '#d4a24a', '#7a4ac8', '#ffffff'][i], { roughness: 0.3 }), { pos: [-0.4 * U + i * 0.12 * U, 0.87 * U, 0.05 * U] }));
  // tabouret, tapis, posters, plantes, guirlande lumineuse
  g.add(mesh(new THREE.CylinderGeometry(0.22 * U, 0.22 * U, 0.45 * U, 20), std('#f2a7b8', { roughness: 0.9, sheen: 1 }), { pos: [-0.6 * U, 0.22 * U, -D / 2 + 0.95 * U] }));
  g.add(mesh(new THREE.CylinderGeometry(1.0 * U, 1.0 * U, 0.02 * U, 40), std('#f7efe6', { roughness: 1 }), { pos: [0, 0.01 * U, 0.3 * U], scale: [1.3, 1, 1] }));
  const posters = [['RÊVE', '#f2a7b8', '#5a2a3a'], ['★', '#9ac4e8', '#ffffff'], ['GLOW', '#f6d36b', '#5a3a1a']];
  posters.forEach(([t, bg, fg], i) => g.add(mesh(new THREE.PlaneGeometry(0.55 * U, 0.75 * U), std('#ffffff', { map: signTexture(t, { bg, fg, w: 512, h: 700, font: 'bold 160px Arial', border: '#ffffff' }) }), { pos: [W / 2 - 0.02, 1.75 * U, -0.6 * U + i * 0.75 * U], rot: [0, -Math.PI / 2, 0] })));
  g.add(stringLights(V(-W / 2 + 0.1, 2.45 * U, -D / 2 + 0.05), V(W / 2 - 0.1, 2.45 * U, -D / 2 + 0.05), { sag: 0.35 * U, n: 26, color: '#ffe1a6', bulb: 0.035 * U }));
  const pl = planter(7); pl.scale.setScalar(0.7); pl.position.set(-W / 2 + 0.5 * U, 0, D / 2 - 0.9 * U); g.add(pl);
  const lamp = new THREE.PointLight('#ffcf8a', 18, 6 * U, 1.6); lamp.position.set(0, 2.2 * U, 0); lamp.castShadow = false;
  const day = new THREE.PointLight('#e8f1ff', 10, 6 * U, 1.6); day.position.set(-W / 2 + 0.5 * U, 1.6 * U, -0.3 * U);
  g.add(lamp, day);
  return {
    group: g, light: (scene, r) => lightRig(scene, r, 'chambre', { size: 4 * U, center: V(0, 0, 0) }),
    cams: {
      piece: { pos: V(1.6 * U, 1.6 * U, D / 2 - 0.1 * U), target: V(-0.6 * U, 0.8 * U, -D / 2 + 0.6 * U), fov: 64 },
      miroir: { pos: V(-0.2 * U, 1.45 * U, 0.9 * U), target: V(-0.6 * U, 1.1 * U, -D / 2), fov: 48 },
    },
    spots: { coiffeuse: V(-0.6 * U, 0, -D / 2 + 1.1 * U), lit: V(W / 2 - 1.05 * U, 0.65 * U, -D / 2 + 1.1 * U), centre: V(0, 0, 0.3 * U) },
  };
}

// ================================================================== D5 — Place de la mairie (jour / fête)
export function placeMairie({ fete = false } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.PlaneGeometry(90 * U, 90 * U), mat(withRepeat(cobble('#c4b293', { seed: 8 }), [64, 64])), { rot: [-Math.PI / 2, 0, 0] }));
  // mairie : façade à colonnes, fronton, horloge, drapeaux
  const M = new THREE.Group(); M.position.set(0, 0, -22 * U); g.add(M);
  const MW = 30 * U, MH = 13 * U;
  const wm = mat(withRepeat(plaster('#f1e6cf', { seed: 12 }), [MW / 12, MH / 12]));
  M.add(mesh(new THREE.BoxGeometry(MW, MH, 12 * U), wm, { pos: [0, MH / 2 + 1.5 * U, -6 * U] }));
  for (let i = 0; i < 5; i++) M.add(mesh(new THREE.BoxGeometry(MW * 0.5 + i * 2 * U, 0.3 * U, 1.2 * U), std('#e5dccb', { roughness: 0.85 }), { pos: [0, 0.15 * U + i * 0.3 * U, (5 - i) * 1.2 * U - 0.6 * U] })); // escalier
  const colM = std('#f7f1e4', { roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const x = -7.5 * U + i * 3 * U;
    M.add(mesh(new THREE.CylinderGeometry(0.55 * U, 0.6 * U, 8 * U, 24), colM, { pos: [x, 1.5 * U + 4 * U, 1.5 * U] }));
    M.add(mesh(rbox(1.5 * U, 0.4 * U, 1.5 * U, 0.05), colM, { pos: [x, 1.5 * U + 8.2 * U, 1.5 * U] }));
    M.add(mesh(rbox(1.5 * U, 0.4 * U, 1.5 * U, 0.05), colM, { pos: [x, 1.7 * U, 1.5 * U] }));
  }
  M.add(mesh(rbox(18 * U, 1.0 * U, 2.6 * U, 0.08), colM, { pos: [0, 10.1 * U, 1.2 * U] })); // entablement
  const ped = new THREE.Shape([new THREE.Vector2(-9.4 * U, 0), new THREE.Vector2(9.4 * U, 0), new THREE.Vector2(0, 3.2 * U)]);
  M.add(mesh(new THREE.ExtrudeGeometry(ped, { depth: 2.4 * U, bevelEnabled: false }), colM, { pos: [0, 10.6 * U, 0] }));
  M.add(mesh(new THREE.CylinderGeometry(1.0 * U, 1.0 * U, 0.3 * U, 40), std('#f6f1e2', { roughness: 0.3 }), { pos: [0, 11.8 * U, 2.5 * U], rot: [Math.PI / 2, 0, 0] }));
  M.add(mesh(new THREE.TorusGeometry(1.0 * U, 0.1 * U, 8, 40), GOLD(), { pos: [0, 11.8 * U, 2.6 * U] }));
  for (const [len, a] of [[0.6, 0.9], [0.85, -1.4]]) M.add(mesh(rbox(0.08 * U, len * U, 0.05 * U, 0.01), std('#222'), { pos: [Math.sin(a) * len * U / 2, 11.8 * U + Math.cos(a) * len * U / 2, 2.72 * U], rot: [0, 0, -a] }));
  M.add(mesh(new THREE.PlaneGeometry(9 * U, 1.0 * U), std('#ffffff', { map: signTexture('HÔTEL DE VILLE', { bg: '#f7f1e4', fg: '#6a5a3a', font: 'bold 120px Georgia, serif' }) }), { pos: [0, 9.6 * U, 2.52 * U] }));
  const dd = door({ w: 2.6 * U, h: 4.4 * U, color: '#3a2a20', arch: true, glass: false }); dd.position.set(0, 1.5 * U, 0.05); M.add(dd);
  for (const sx of [-1, 1]) for (let k = 1; k <= 2; k++) for (let f = 0; f < 2; f++) {
    const wu = windowUnit({ w: 1.6 * U, h: 2.6 * U, frame: '#f7f1e4', balcony: f === 1 });
    wu.position.set(sx * (9.5 * U + k * 2.4 * U), 4.5 * U + f * 5 * U, 0.1); M.add(wu);
  }
  for (const sx of [-1, 1]) {
    M.add(mesh(new THREE.CylinderGeometry(0.06 * U, 0.06 * U, 4 * U, 8), std('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), { pos: [sx * 2.2 * U, 12.5 * U, 2.8 * U], rot: [0, 0, -sx * 0.5] }));
    const fl = new THREE.Group(); fl.position.set(sx * 3.2 * U, 13.6 * U, 2.8 * U); fl.rotation.z = -sx * 0.5; M.add(fl);
    ['#24429a', '#f6f6f6', '#d02a30'].forEach((c, i) => fl.add(mesh(new THREE.PlaneGeometry(0.7 * U, 1.4 * U, 6, 1), std(c, { side: THREE.DoubleSide, roughness: 0.8 }), { pos: [sx * (0.35 + i * 0.7) * U - sx * 0.7 * U, -0.8 * U, 0] })));
  }
  // estrade (scène) devant les marches
  const st = new THREE.Group(); st.position.set(0, 0, -8 * U); g.add(st);
  st.add(mesh(rbox(12 * U, 1.2 * U, 6 * U, 0.08), std('#7a4e30', { roughness: 0.7 }), { pos: [0, 0.6 * U, 0] }));
  st.add(mesh(rbox(12.2 * U, 0.5 * U, 0.1 * U, 0.02), std('#b0202a', { roughness: 0.8, sheen: 1 }), { pos: [0, 0.6 * U, 3.02 * U] }));
  st.add(mesh(new THREE.PlaneGeometry(2.2 * U, 9 * U), std('#b0202a', { roughness: 0.9 }), { pos: [0, 0.02 * U, 7.5 * U], rot: [-Math.PI / 2, 0, 0] })); // tapis rouge
  st.add(mesh(new THREE.CylinderGeometry(0.03 * U, 0.03 * U, 1.3 * U, 8), std('#222', { metalness: 0.7 }), { pos: [1.2 * U, 1.85 * U, 1.8 * U] }));
  st.add(mesh(new THREE.SphereGeometry(0.1 * U, 12, 10), std('#333', { roughness: 0.5 }), { pos: [1.2 * U, 2.55 * U, 1.8 * U] }));
  // arbres, bancs, lampadaires, bâtiments autour
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 3; k++) { const t = tree({ seed: k + (sx > 0 ? 9 : 2) }); t.position.set(sx * (16 + k * 1.5) * U, 0, (-6 + k * 9) * U); g.add(t); }
    for (let k = 0; k < 2; k++) { const lp = streetLamp(); lp.position.set(sx * 9 * U, 0, (2 + k * 10) * U); g.add(lp); }
    const b = bench(); b.position.set(sx * 12 * U, 0, 6 * U); b.rotation.y = sx * Math.PI / 2 * -1; g.add(b);
    for (let k = 0; k < 3; k++) {
      const bd = building({ w: 9 * U, floors: 4, wall: ['#efd9b4', '#f2c6a8', '#e9e2cf'][k], seed: 20 + k + (sx > 0 ? 5 : 0), shutters: ['#4f7d9a', '#6f8f5a', '#a2493a'][k] });
      bd.position.set(sx * 28 * U, 0, (-8 + k * 9.5) * U); bd.rotation.y = -sx * Math.PI / 2; g.add(bd);
    }
  }
  if (fete) {
    const banner = mesh(new THREE.PlaneGeometry(10 * U, 1.6 * U), std('#ffffff', { map: signTexture('FÊTE DES COMPLIMENTS', { bg: '#f4c842', fg: '#b0202a', font: 'bold 130px Arial Black, Arial', border: '#ffffff' }), side: THREE.DoubleSide }), { pos: [0, 5.6 * U, -11.2 * U] });
    g.add(banner);
    for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.08 * U, 0.08 * U, 7 * U, 8), std('#ddd', { metalness: 0.6 }), { pos: [sx * 5.2 * U, 3.0 * U, -11.2 * U] }));
    for (let k = 0; k < 3; k++) {
      g.add(stringLights(V(-10 * U, 6.5 * U, (-4 + k * 7) * U), V(10 * U, 6.5 * U, (-2 + k * 7) * U), { sag: 1.0 * U, n: 26, bulb: 0.07 * U }));
      g.add(bunting(V(-10 * U, 6.2 * U, (-1 + k * 7) * U), V(10 * U, 6.2 * U, (-3 + k * 7) * U), { sag: 0.8 * U }));
    }
    const r = rng(99);
    for (let i = 0; i < 26; i++) {
      const b = new THREE.Group(); b.position.set((r() - 0.5) * 16 * U, 1.2 * U + r() * 1.5 * U, -5.2 * U + (r() - 0.5) * 0.5 * U);
      if (i % 2) b.position.x = (i % 4 < 2 ? -1 : 1) * (6.2 * U + r() * 0.6 * U);
      else continue;
      b.add(mesh(new THREE.SphereGeometry(0.4 * U, 16, 12), std(['#e8486a', '#f4c842', '#4a8ae8', '#ffffff', '#6ac87a'][i % 5], { roughness: 0.25, clearcoat: 1 }), { scale: [1, 1.15, 1] }));
      g.add(b);
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
      const bl = new THREE.Group(); bl.position.set(sx * (6.4 + (k % 2) * 0.6) * U, 2.1 * U + k * 0.55 * U, -5.3 * U); g.add(bl);
      bl.add(mesh(new THREE.SphereGeometry(0.42 * U, 16, 12), std(['#e8486a', '#f4c842', '#4a8ae8', '#ffffff'][k], { roughness: 0.25, clearcoat: 1 }), { scale: [1, 1.15, 1] }));
      bl.add(mesh(new THREE.CylinderGeometry(0.008 * U, 0.008 * U, 2 * U, 4), std('#eee'), { pos: [0, -1.4 * U, 0] }));
    }
  }
  return {
    group: g, light: (scene, r) => lightRig(scene, r, fete ? 'fete' : 'jour', { size: 30 * U / 3.2 * 3.2, center: V(0, 0, -8 * U) }),
    cams: {
      place: { pos: V(4 * U, 3 * U, 22 * U), target: V(0, 4.5 * U, -12 * U), fov: 55 },
      estrade: { pos: V(0, 2.2 * U, 4 * U), target: V(0, 3.0 * U, -9 * U), fov: 52 },
      foule: { pos: V(-6 * U, 1.8 * U, 10 * U), target: V(2 * U, 1.6 * U, -4 * U), fov: 50 },
    },
    spots: { estrade: V(0, 1.2 * U, -8 * U), foule: V(0, 0, 0), devant_estrade: V(0, 0, -3.5 * U) },
  };
}

// ================================================================== D6 — Intérieur du frigo vide
export function frigo() {
  const g = new THREE.Group();
  const W = 1.0 * U * 1.6, H = 1.0 * U * 1.6, D = 0.7 * U * 1.6;
  const pm = std('#f4f8fb', { roughness: 0.35, clearcoat: 0.6 });
  g.add(mesh(new THREE.PlaneGeometry(W, H), pm, { pos: [0, H / 2, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), pm, { pos: [-W / 2, H / 2, 0], rot: [0, Math.PI / 2, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), pm, { pos: [W / 2, H / 2, 0], rot: [0, -Math.PI / 2, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(W, D), pm, { pos: [0, 0, 0], rot: [-Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(W, D), pm, { pos: [0, H, 0], rot: [Math.PI / 2, 0, 0] }));
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) g.add(mesh(rbox(0.02, 0.04, D * 0.9, 0.01), pm, { pos: [sx * (W / 2 - 0.01), 0.3 + i * H / 6, 0] })); // rails
  const glass = new THREE.MeshPhysicalMaterial({ color: '#e8f6ff', transmission: 0.9, roughness: 0.05, thickness: 0.02, transparent: true, opacity: 0.55 });
  for (const y of [H * 0.36, H * 0.68]) {
    g.add(mesh(new THREE.BoxGeometry(W - 0.04, 0.03, D - 0.05), glass, { pos: [0, y, 0], shadow: false }));
    g.add(mesh(rbox(W - 0.02, 0.05, 0.05, 0.01), std('#cfd8de', { roughness: 0.3 }), { pos: [0, y, D / 2 - 0.05] }));
  }
  g.add(mesh(rbox(W - 0.1, H * 0.22, D * 0.8, 0.05), new THREE.MeshPhysicalMaterial({ color: '#d9eef8', transmission: 0.7, roughness: 0.15, transparent: true, opacity: 0.7 }), { pos: [0, H * 0.12, -0.05], shadow: false })); // bac à légumes
  // un demi-citron, seul
  const lemon = new THREE.Group(); lemon.position.set(W * 0.08, H * 0.36 + 0.015, 0.12); lemon.scale.setScalar(1.5); g.add(lemon);
  lemon.add(mesh(new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#f2cf2e', { roughness: 0.45 }), { pos: [0, 0.17, 0], rot: [-Math.PI / 2 - 0.25, 0, 0], scale: [1.15, 1, 1] }));
  const pulp = canvas(256), px = pulp.getContext('2d'); px.fillStyle = '#fff6c6'; px.fillRect(0, 0, 256, 256); px.fillStyle = '#f7e06a';
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; px.beginPath(); px.moveTo(128, 128); px.arc(128, 128, 104, a + 0.06, a + Math.PI * 2 / 9 - 0.06); px.closePath(); px.fill(); }
  const pt = new THREE.CanvasTexture(pulp); pt.colorSpace = THREE.SRGBColorSpace;
  lemon.add(mesh(new THREE.CircleGeometry(0.2, 32), std('#ffffff', { map: pt, roughness: 0.25, clearcoat: 1 }), { pos: [0, 0.17, 0.001], rot: [-0.25, 0, 0], scale: [1.15, 1, 1] }));
  const rim = std('#dfe5ea', { roughness: 0.3 }), seal = std('#9aa4ac', { roughness: 0.6 });
  for (const sx of [-1, 1]) { g.add(mesh(rbox(0.14, H + 0.28, 0.14, 0.04), rim, { pos: [sx * (W / 2 + 0.07), H / 2, D / 2] })); g.add(mesh(rbox(0.04, H, 0.05, 0.02), seal, { pos: [sx * (W / 2 - 0.01), H / 2, D / 2 - 0.05] })); }
  for (const y of [-0.07, H + 0.07]) g.add(mesh(rbox(W + 0.28, 0.14, 0.14, 0.04), rim, { pos: [0, y, D / 2] }));
  const bulb = new THREE.PointLight('#dff0ff', 4, 4, 1.5); bulb.position.set(0, H - 0.15, 0.1); g.add(bulb);
  g.add(mesh(rbox(0.25, 0.08, 0.15, 0.03), std('#ffffff', { emissive: '#eaf6ff', emissiveIntensity: 2 }), { pos: [0, H - 0.04, -D * 0.2] }));
  return {
    group: g, light: (scene, r) => lightRig(scene, r, 'frigo', { size: 3 }),
    cams: { face: { pos: V(0, H * 0.52, D * 2.6), target: V(0, H * 0.48, 0), fov: 40 }, citron: { pos: V(0.1, H * 0.5, D * 0.95), target: V(W * 0.08, H * 0.4, 0.1), fov: 40 } },
    spots: {},
  };
}

// ================================================================== D1 — La ville vue du ciel
export function villeAerienne() {
  const g = new THREE.Group();
  const S = 0.18; // maisons miniatures vues de très haut : on garde l'échelle U mais on regarde de loin
  g.add(mesh(new THREE.CircleGeometry(900, 64), mat(withRepeat(grass('#86b452'), [60, 60])), { rot: [-Math.PI / 2, 0, 0] }));
  const road = mat(withRepeat(asphalt('#6b6a6e'), [1, 40]));
  const N = 7, block = 34 * U * S * 4.5, rw = 9 * U * S * 3;
  const span = N * block;
  for (let i = 0; i <= N; i++) {
    const p = -span / 2 + i * block;
    g.add(mesh(new THREE.PlaneGeometry(rw, span + rw), road, { pos: [p, 0.05, 0], rot: [-Math.PI / 2, 0, 0] }));
    g.add(mesh(new THREE.PlaneGeometry(span + rw, rw), road, { pos: [0, 0.06, p], rot: [-Math.PI / 2, 0, 0] }));
  }
  const walls = ['#efd9b4', '#f2c6a8', '#e9e2cf', '#d9e2d0', '#f3d7c4', '#e8d1a8', '#f6e2a0', '#e8c4c4'];
  const roofs = ['#c0603e', '#a94e34', '#8c4a3a', '#d27a4e', '#6a6f7a'];
  const r = rng(42);
  const houseGeos = {}, roofGeos = {};
  for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
    const cx = -span / 2 + (bi + 0.5) * block, cz = -span / 2 + (bj + 0.5) * block;
    if (bi === 3 && bj === 3) { // place de la mairie au centre
      g.add(mesh(new THREE.PlaneGeometry(block - rw, block - rw), mat(withRepeat(cobble('#c4b293'), [8, 8])), { pos: [cx, 0.08, cz], rot: [-Math.PI / 2, 0, 0] }));
      const mh = mesh(rbox(block * 0.55, 9, block * 0.25, 0.3), std('#f3ead6'), { pos: [cx, 4.5, cz - block * 0.25] }); g.add(mh);
      g.add(mesh(new THREE.BoxGeometry(block * 0.58, 1.2, block * 0.28), std('#5d6c7e'), { pos: [cx, 9.6, cz - block * 0.25] }));
      g.add(mesh(rbox(5, 14, 5, 0.3), std('#f3ead6'), { pos: [cx, 7, cz - block * 0.25] }));
      g.add(mesh(new THREE.ConeGeometry(4, 6, 4), std('#5d6c7e'), { pos: [cx, 17, cz - block * 0.25], rot: [0, Math.PI / 4, 0] }));
      for (let k = 0; k < 6; k++) { const t = tree({ h: 9, r: 3.5, seed: k }); t.position.set(cx - block * 0.35 + (k % 3) * block * 0.35, 0, cz + block * 0.12 + Math.floor(k / 3) * block * 0.22); g.add(t); }
      continue;
    }
    if ((bi + bj * 3) % 11 === 5) { // parc
      g.add(mesh(new THREE.PlaneGeometry(block - rw, block - rw), mat(withRepeat(grass('#6fa244', { seed: 4 }), [4, 4])), { pos: [cx, 0.08, cz], rot: [-Math.PI / 2, 0, 0] }));
      for (let k = 0; k < 7; k++) { const t = tree({ h: 9 + r() * 4, r: 3.5 + r() * 1.5, seed: k + bi }); t.position.set(cx + (r() - 0.5) * block * 0.7, 0, cz + (r() - 0.5) * block * 0.7); g.add(t); }
      continue;
    }
    const per = 3;
    for (let a = 0; a < per; a++) for (let b = 0; b < per; b++) {
      if (a === 1 && b === 1) continue; // cour intérieure
      const hw = (block - rw) / per * 0.86, hh = 7 + Math.floor(r() * 4) * 3.2, hd = hw * (0.8 + r() * 0.2);
      const x = cx - (block - rw) / 2 + (a + 0.5) * (block - rw) / per, z = cz - (block - rw) / 2 + (b + 0.5) * (block - rw) / per;
      const wc = walls[Math.floor(r() * walls.length)], rc = roofs[Math.floor(r() * roofs.length)];
      const hb = new THREE.BoxGeometry(hw, hh, hd); hb.translate(x, hh / 2, z);
      (houseGeos[wc] ||= []).push(hb);
      const rf = new THREE.ConeGeometry(Math.max(hw, hd) * 0.74, 4 + r() * 2, 4); rf.rotateY(Math.PI / 4); rf.scale(hw / Math.max(hw, hd), 1, hd / Math.max(hw, hd)); rf.translate(x, hh + 2.4, z);
      (roofGeos[rc] ||= []).push(rf);
      // fenêtres : petites bandes sombres
      for (let f = 0; f < Math.floor(hh / 3.2); f++) {
        const wb = new THREE.BoxGeometry(hw * 1.005, 0.9, hd * 0.6); wb.translate(x, 2 + f * 3.2, z);
        (houseGeos['#3a4a5e'] ||= []).push(wb);
      }
    }
    for (let k = 0; k < 2; k++) { const t = tree({ h: 7, r: 2.6, seed: bi * 9 + bj + k }); t.position.set(cx + (k ? 1 : -1) * 3, 0, cz); g.add(t); }
  }
  for (const [c, geos] of Object.entries(houseGeos)) g.add(mesh(mergeGeometries(geos), std(c, { roughness: c === '#3a4a5e' ? 0.2 : 0.85 })));
  const rt = roofTiles('#c0603e');
  for (const [c, geos] of Object.entries(roofGeos)) g.add(mesh(mergeGeometries(geos), std(c, { roughness: 0.75, normalMap: rt.normalMap })));
  // collines au loin
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, d = 420 + r() * 120;
    g.add(mesh(new THREE.SphereGeometry(110 + r() * 80, 24, 12), std(i % 2 ? '#6f9e48' : '#7caa52', { roughness: 1 }), { pos: [Math.cos(a) * d, -40, Math.sin(a) * d], scale: [1.6, 0.6, 1] }));
  }
  return {
    group: g, light: (scene, rr) => lightRig(scene, rr, 'dore', { size: span * 0.65 }),
    cams: {
      ciel: { pos: V(span * 0.42, span * 0.55, span * 0.62), target: V(0, 0, 0), fov: 50 },
      plongee: { pos: V(0, span * 0.9, span * 0.25), target: V(0, 0, 0), fov: 45 },
    },
    spots: { mairie: V(0, 0, 0) },
  };
}

export const DECORS = {
  D1: villeAerienne, D2: rueCommercante, D3: entreeImmeuble, D4: chambre,
  D5: () => placeMairie({ fete: false }), D5f: () => placeMairie({ fete: true }), D6: frigo,
};
