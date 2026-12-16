// Cheveux en 3D : tresses, boucles serrées, cordes (chignon), mèches ondulées effilées.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './textures.js';

// Tube qui suit une courbe avec un rayon variable r(t) (0..1) et une section éventuellement aplatie.
export function sweep(curve, radiusFn, { segs = 120, radial = 10, flat = 1, twist = 0 } = {}) {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos = [], nor = [], uv = [], idx = [];
  const P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; curve.getPointAt(t, P);
    const r = radiusFn(t);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2 + twist * t;
      N.copy(frames.normals[i]); B.copy(frames.binormals[i]);
      V.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * flat);
      pos.push(P.x + V.x * r, P.y + V.y * r, P.z + V.z * r);
      V.normalize(); nor.push(V.x, V.y, V.z);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const taper = (r0, tip = 0.25) => (t) => r0 * (1 - (1 - tip) * Math.pow(t, 2.2)) * Math.min(1, 0.6 + t * 6);

// --------------------------------------------------------------- tresses
// Une tresse = 3 mèches entrelacées autour d'une courbe centrale.
export function braidGeometry(curve, r, { segs = 160, links = 26 } = {}) {
  const parts = [];
  const frames = curve.computeFrenetFrames(segs, false);
  for (let k = 0; k < 3; k++) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; const P = curve.getPointAt(t);
      const ph = t * links * Math.PI * 2 + (k * Math.PI * 2) / 3;
      const rr = r * (1 - 0.35 * Math.pow(t, 3));
      const off = new THREE.Vector3().addScaledVector(frames.normals[i], Math.cos(ph) * rr * 0.55).addScaledVector(frames.binormals[i], Math.sin(2 * ph) * rr * 0.28);
      pts.push(P.add(off));
    }
    const c = new THREE.CatmullRomCurve3(pts);
    parts.push(sweep(c, (t) => r * 0.62 * (1 - 0.35 * Math.pow(t, 3)), { segs: segs * 2, radial: 7 }));
  }
  return mergeGeometries(parts);
}

// Projection sur la surface réelle de la tête (lancer de rayon vers le centre).
export function headSurface(headGeo) {
  const m = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const rc = new THREE.Raycaster();
  return (dir, off = 0) => {
    const d = dir.clone().normalize();
    rc.set(d.clone().multiplyScalar(10), d.clone().negate());
    const h = rc.intersectObject(m)[0];
    if (!h) return d.multiplyScalar(0.9);
    return h.point.clone().addScaledVector(h.face.normal, off);
  };
}
const sph = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

// Tête couverte de tresses (box braids). Les racines sont sur le crâne, la raie au milieu ;
// les tresses suivent le crâne puis tombent devant (côtés) ou derrière (arrière) les épaules.
export function boxBraids(dims, headGeo, { color = '#24150e', length = 2.6, n = 64, cuffs = 0.3, r = 0.075, seed = 3, frontZ = 0.62, backZ = -0.62 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#5a3a28'), sheenRoughness: 0.45 });
  const surf = headSurface(headGeo);
  const rand = rng(seed);
  const geos = [], cuffList = [];
  const hy = dims.headH / 2;
  // racines en rangées sur le crâne : de la raie (haut) vers la nuque
  const roots = [];
  const rows = [[1.32, 5], [1.05, 8], [0.78, 10], [0.5, 10], [0.22, 7]];
  for (const [el, k] of rows) for (let j = 0; j < k; j++) for (const side of [-1, 1]) {
    const lo = el > 0.6 ? 0.06 : 1.25; // les rangées basses ne passent pas devant le visage
    const az = side * (lo + ((j + 0.5) / k) * (3.1 - lo));
    roots.push([side, az, el]);
  }
  for (const [side, az0, elr] of roots) {
    const az = az0 + (rand() - 0.5) * 0.06, el0 = elr + (rand() - 0.5) * 0.06;
    // point de sortie (bord de la tête)
    const front = Math.abs(az) < 1.45;
    const azE = front ? side * THREE.MathUtils.lerp(0.95, 1.4, rand()) : az;
    const elE = front ? -0.05 - rand() * 0.15 : -0.35 - rand() * 0.15;
    const layer = 0.9 + Math.max(0, el0 - 0.2) * 1.1; // les racines hautes passent par-dessus
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      // d'abord le long du dessus du crâne vers le côté, puis descente (ne croise jamais le visage)
      const ta = THREE.MathUtils.smoothstep(t, 0, 0.6), te = THREE.MathUtils.smoothstep(t, 0.4, 1);
      let a = THREE.MathUtils.lerp(az, azE, ta), e = THREE.MathUtils.lerp(el0, elE, te);
      if (Math.abs(a) < 1.0) e = Math.max(e, 0.86 + (1.0 - Math.abs(a)) * 0.2);
      pts.push(surf(sph(a, e), r * THREE.MathUtils.lerp(0.95, layer, t)));
    }
    const ex = pts[pts.length - 1];
    const len = length * (0.85 + rand() * 0.25) * (front ? 0.92 : 1);
    const zT = front ? frontZ + rand() * 0.15 : backZ - rand() * 0.25 + Math.cos(az) * 0.0;
    const xT = front ? side * (0.86 + rand() * 0.14) : ex.x * 0.95;
    pts.push(new THREE.Vector3(THREE.MathUtils.lerp(ex.x, xT, 0.6), ex.y - 0.45, THREE.MathUtils.lerp(ex.z, zT, 0.7)));
    pts.push(new THREE.Vector3(xT + (rand() - 0.5) * 0.08, ex.y - len * 0.55, zT));
    pts.push(new THREE.Vector3(xT + (rand() - 0.5) * 0.1, ex.y - len, zT + (rand() - 0.5) * 0.1));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const L = curve.getLength();
    geos.push(braidGeometry(curve, r, { links: Math.round(L * 5.5), segs: Math.round(L * 60) }));
    if (rand() < cuffs) { const t = 0.4 + rand() * 0.4; cuffList.push({ P: curve.getPointAt(t), T: curve.getTangentAt(t) }); }
  }
  const hm = new THREE.Mesh(mergeGeometries(geos), mat); hm.castShadow = true; hm.receiveShadow = true; g.add(hm);
  const cm = new THREE.MeshPhysicalMaterial({ color: '#e8b04a', metalness: 1, roughness: 0.22 });
  const cuffGeo = new THREE.CylinderGeometry(r * 1.4, r * 1.4, r * 2.4, 16, 1, false);
  const ringGeo = new THREE.TorusGeometry(r * 1.42, r * 0.14, 6, 20);
  for (const { P, T } of cuffList) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), T.normalize());
    const c = new THREE.Mesh(cuffGeo, cm); c.position.copy(P); c.quaternion.copy(q); c.castShadow = true; g.add(c);
    for (const dy of [-0.55, 0.55]) {
      const rg = new THREE.Mesh(ringGeo, cm); rg.position.copy(P).addScaledVector(T, dy * r);
      rg.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))); g.add(rg);
    }
  }
  return g;
}

// --------------------------------------------------------------- boucles serrées
// Ressort : géométrie d'une boucle (spirale).
function coilGeometry(r, h, turns, tube) {
  const pts = [];
  for (let i = 0; i <= turns * 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, (i / (turns * 16)) * h, Math.sin(a) * r)); }
  return sweep(new THREE.CatmullRomCurve3(pts), () => tube, { segs: Math.ceil(turns * 24), radial: 8 });
}

// Volume bouclé : des centaines de boucles posées sur une surface (ellipsoïde ou fonction).
// place(rand) → {p: Vector3, n: Vector3} renvoie un point et sa normale sur la surface.
export function curlVolume(place, { count = 500, color = '#16100c', size = 0.1, seed = 5, sheen = '#6b5040', variety = 0.4, tube = 0.24, turns = 2.2, sheenK = 0.5, height = 1.2 } = {}) {
  const geo = coilGeometry(size * 0.55, size * height, turns, size * tube);
  geo.translate(0, -size * 0.3, 0);
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, sheen: sheenK, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.4 });
  const im = new THREE.InstancedMesh(geo, mat, count); im.castShadow = true; im.receiveShadow = false;
  const rand = rng(seed); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const { p, n } = place(rand);
    Q.setFromUnitVectors(up, n.clone().normalize());
    tilt.setFromEuler(new THREE.Euler((rand() - 0.5) * 1.2, rand() * 6.28, (rand() - 0.5) * 1.2)); Q.multiply(tilt);
    const s = 1 + (rand() - 0.5) * variety; Sc.set(s, s, s);
    M.compose(p, Q, Sc); im.setMatrixAt(i, M);
  }
  return im;
}

// Placement uniforme sur un ellipsoïde (centre c, rayons a), restreint par un filtre.
export function onEllipsoid(c, a, filter = () => true, inset = 0) {
  return (rand) => {
    for (let k = 0; k < 200; k++) {
      const u = rand() * 2 - 1, th = rand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const dir = new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th));
      if (!filter(dir)) continue;
      const depth = 1 - rand() * inset;
      const p = new THREE.Vector3(dir.x * a.x * depth, dir.y * a.y * depth, dir.z * a.z * depth).add(c);
      const n = new THREE.Vector3(dir.x / a.x, dir.y / a.y, dir.z / a.z).normalize();
      return { p, n };
    }
    return { p: c.clone(), n: new THREE.Vector3(0, 1, 0) };
  };
}

// --------------------------------------------------------------- mèches et cordes
// Mèche effilée qui suit des points (pour vagues, mèches qui encadrent le visage, moustache).
export function lock(points, r0, mat, { tip = 0.15, flat = 0.65, segs = 60, rootTaper = true } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const f = (t) => r0 * (1 - (1 - tip) * Math.pow(t, 1.6)) * (rootTaper ? Math.min(1, 0.55 + t * 5) : 1);
  const m = new THREE.Mesh(sweep(c, f, { segs, radial: 12, flat }), mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// Corde torsadée (cheveux enroulés en chignon).
export function rope(points, r, mat, { twists = 8, strands = 3, segs = 140 } = {}) {
  const base = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true);
  const frames = base.computeFrenetFrames(segs, true);
  const geos = [];
  for (let k = 0; k < strands; k++) {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const t = i / segs, a = t * twists * Math.PI * 2 + (k * 2 * Math.PI) / strands;
      pts.push(base.getPointAt(t).addScaledVector(frames.normals[i], Math.cos(a) * r * 0.45).addScaledVector(frames.binormals[i], Math.sin(a) * r * 0.45));
    }
    geos.push(sweep(new THREE.CatmullRomCurve3(pts, true), () => r * 0.6, { segs: segs * 2, radial: 8 }));
  }
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function hairMat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color(o.sheen || '#ffffff').multiplyScalar(0.35), sheenRoughness: 0.35, ...o.extra });
}
