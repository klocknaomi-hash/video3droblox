// Décors de l'épisode 02 (réutilisables) : appartement de Louis (chambre, séjour + balcon).
// Même contrat que sets.js : { group, light(scene, renderer), cams, spots, parts }.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rbox, mesh, std, SILVER } from './body.js';
import { plaster, planks, skyTexture } from './surfaces.js';
import { rng, canvas } from './textures.js';
import { U, windowUnit, planter } from './sets.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (tx, o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...tx, ...o });
function withRepeat(set, repeat) { const o = {}; for (const k in set) { const c = set[k].clone(); c.repeat.set(...repeat); c.needsUpdate = true; o[k] = c; } return o; }
const fabricM = (c, o = {}) => std(c, { roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.4), ...o });

// ------------------------------------------------------------------ lumière d'intérieur
// 'jour' : lumière douce de fenêtre ; 'soir' : lampes chaudes ; 'nuit' : bleu sombre, seule la lampe éclaire.
export function interiorLight(scene, renderer, mode = 'jour', { center = V(0, 0, 0), size = 5 * U, sunDir = V(-0.4, 0.7, -0.6) } = {}) {
  const P = {
    jour: { bg: '#e9e2d8', env: 0.55, exp: 1.0, hemi: ['#fff3e4', '#a89078', 0.8], sun: '#fff1dc', si: 1.8 },
    soir: { bg: '#3a2c2a', env: 0.3, exp: 1.0, hemi: ['#ffd9b0', '#5a4030', 0.45], sun: '#ffb070', si: 0.8 },
    nuit: { bg: '#0b1020', env: 0.16, exp: 1.1, hemi: ['#5a6c9a', '#2a2228', 0.5], sun: '#8aa4e0', si: 0.35 },
  }[mode];
  scene.background = new THREE.Color(P.bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = P.env;
  renderer.toneMappingExposure = P.exp;
  scene.add(new THREE.HemisphereLight(...P.hemi));
  const sun = new THREE.DirectionalLight(P.sun, P.si);
  sun.position.copy(center).addScaledVector(sunDir.clone().normalize(), size * 2); sun.target.position.copy(center);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 8; sun.shadow.blurSamples = 12; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: size * 5 });
  scene.add(sun, sun.target);
  return { sun };
}

// ------------------------------------------------------------------ ville vue par la fenêtre (sans texte)
export function skylineTexture({ nuit = false, seed = 4, w = 2048, h = 768 } = {}) {
  const c = canvas(w, h), x = c.getContext('2d'), r = rng(seed);
  const g = x.createLinearGradient(0, 0, 0, h);
  if (nuit) { g.addColorStop(0, '#060a1c'); g.addColorStop(0.6, '#16204a'); g.addColorStop(1, '#3a3260'); }
  else { g.addColorStop(0, '#7fb2e6'); g.addColorStop(0.65, '#cfe2f2'); g.addColorStop(1, '#f6dcc0'); }
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (nuit) for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.5})`; x.fillRect(r() * w, r() * h * 0.45, 2, 2); }
  for (const layer of [0, 1]) { // deux plans d'immeubles
    let px = -20;
    while (px < w) {
      const bw = 70 + r() * 150, bh = h * (layer ? 0.25 + r() * 0.35 : 0.35 + r() * 0.45), top = h - bh;
      x.fillStyle = nuit ? (layer ? '#0c1124' : '#151b36') : (layer ? '#8a97ad' : '#a7b3c4');
      x.fillRect(px, top, bw, bh);
      for (let wy = top + 14; wy < h - 10; wy += 22) for (let wx = px + 10; wx < px + bw - 12; wx += 18) {
        const on = r();
        x.fillStyle = nuit ? (on > 0.55 ? `rgba(255,${200 + r() * 40 | 0},${120 + r() * 60 | 0},${0.6 + r() * 0.4})` : 'rgba(30,40,70,0.8)') : `rgba(220,235,250,${0.25 + on * 0.35})`;
        x.fillRect(wx, wy, 9, 12);
      }
      px += bw + 6 + r() * 30;
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function skylinePlane(width, height, nuit) {
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: skylineTexture({ nuit }), toneMapped: false, color: nuit ? '#ffffff' : '#f2f2f2' }));
}

// Pièce : sol, 3 ou 4 murs, plafond, plinthes. Renvoie le groupe et les dimensions.
function room(g, { W, D, H, wall = '#dcd4c8', floor = '#a77a52', accent = null, front = false }) {
  g.add(mesh(new THREE.PlaneGeometry(W, D), mat(withRepeat(planks(floor), [2, 2]), { roughness: 0.55 }), { rot: [-Math.PI / 2, 0, 0] }));
  const wm = mat(withRepeat(plaster(wall), [3, 2]));
  const am = accent ? mat(withRepeat(plaster(accent), [3, 2])) : wm;
  g.add(mesh(new THREE.PlaneGeometry(W, H), am, { pos: [0, H / 2, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), wm, { pos: [-W / 2, H / 2, 0], rot: [0, Math.PI / 2, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(D, H), wm, { pos: [W / 2, H / 2, 0], rot: [0, -Math.PI / 2, 0] }));
  if (front) g.add(mesh(new THREE.PlaneGeometry(W, H), wm, { pos: [0, H / 2, D / 2], rot: [0, Math.PI, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(W, D), std('#f6f2ec'), { pos: [0, H, 0], rot: [Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(W, 4 * U), mat(withRepeat(planks(floor), [2, 2]), { roughness: 0.55 }), { pos: [0, -0.002, D / 2 + 2 * U], rot: [-Math.PI / 2, 0, 0] })); // sol prolongé (caméras hors champ du 4e mur)
  for (const [x, z, ry, len] of [[0, -D / 2 + 0.05, 0, W], [-W / 2 + 0.05, 0, Math.PI / 2, D], [W / 2 - 0.05, 0, -Math.PI / 2, D]]) g.add(mesh(rbox(len, 0.1 * U, 0.04 * U, 0.01), std('#f4f1ec'), { pos: [x, 0.05 * U, z], rot: [0, ry, 0] }));
}

// Lampe de chevet / lampadaire : abat-jour émissif + lumière ponctuelle.
function lamp({ h = 0.55 * U, shade = 0.32 * U, on = true, color = '#ffc98a', power = 14, floor = false } = {}) {
  const g = new THREE.Group();
  const base = std('#2a2622', { roughness: 0.4, metalness: 0.5 });
  g.add(mesh(new THREE.CylinderGeometry(0.09 * U, 0.11 * U, 0.04 * U, 24), base, { pos: [0, 0.02 * U, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.015 * U, 0.015 * U, h, 10), base, { pos: [0, h / 2, 0] }));
  const sm = std('#f3e6cf', { roughness: 0.9, emissive: on ? '#ffcf96' : '#000000', emissiveIntensity: on ? 1.2 : 0, side: THREE.DoubleSide });
  g.add(mesh(new THREE.CylinderGeometry(shade * 0.42, shade * 0.6, shade * 0.75, 28, 1, true), sm, { pos: [0, h + shade * 0.2, 0], shadow: false }));
  const L = new THREE.PointLight(color, on ? power : 0, floor ? 7 * U : 5 * U, 1.7); L.position.set(0, h + shade * 0.05, 0); g.add(L);
  g.userData.light = L; g.userData.shade = sm;
  return g;
}

function cardboardBox(w, h, d, seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  const cm = std(new THREE.Color('#b98a56').offsetHSL(0, 0, (r() - 0.5) * 0.06), { roughness: 0.95 });
  g.add(mesh(rbox(w, h, d, 0.01 * U), cm, { pos: [0, h / 2, 0] }));
  g.add(mesh(rbox(w * 1.002, 0.012 * U, d * 0.2, 0.004 * U), std('#d8c49a', { roughness: 0.4 }), { pos: [0, h + 0.002, 0] })); // scotch
  return g;
}

// ================================================================== Appartement : chambre (lieu de la confrontation)
// mode : 'jour' | 'soir' | 'nuit'. Repères : lampe de chevet à GAUCHE (côté de l'original), porte à DROITE (côté du double).
export function appartChambre({ mode = 'nuit' } = {}) {
  const g = new THREE.Group();
  const W = 4.6 * U, D = 4.6 * U, H = 2.6 * U;
  room(g, { W, D, H, wall: '#d6cfc6', floor: '#9a7250', accent: '#4a5266' });
  const nuit = mode === 'nuit';
  // lit (tête contre le mur du fond, au centre-gauche)
  const bed = new THREE.Group(); bed.position.set(-0.45 * U, 0, -D / 2 + 1.1 * U); g.add(bed);
  bed.add(mesh(rbox(1.6 * U, 0.3 * U, 2.1 * U, 0.04 * U), std('#5a3e2c', { roughness: 0.6 }), { pos: [0, 0.17 * U, 0] }));
  bed.add(mesh(rbox(1.52 * U, 0.2 * U, 2.0 * U, 0.08 * U), std('#f3f1ee', { roughness: 0.95 }), { pos: [0, 0.4 * U, 0] }));
  bed.add(mesh(rbox(1.58 * U, 0.14 * U, 1.4 * U, 0.07 * U), fabricM('#2b3550'), { pos: [0, 0.52 * U, 0.33 * U], rot: [0.02, 0, 0] })); // couette bleu nuit
  bed.add(mesh(rbox(1.6 * U, 0.06 * U, 0.35 * U, 0.03 * U), fabricM('#c9c1b4'), { pos: [0, 0.6 * U, 0.85 * U] })); // plaid
  bed.add(mesh(rbox(1.7 * U, 1.0 * U, 0.16 * U, 0.06 * U), fabricM('#8a8f9a'), { pos: [0, 0.6 * U, -1.07 * U] })); // tête de lit capitonnée
  for (const sx of [-1, 1]) bed.add(mesh(rbox(0.62 * U, 0.18 * U, 0.38 * U, 0.08 * U), fabricM('#eeece8'), { pos: [sx * 0.38 * U, 0.6 * U, -0.75 * U], rot: [-0.25, 0, 0] }));
  // table de chevet + lampe (gauche) et réveil
  const ns = new THREE.Group(); ns.position.set(-0.45 * U - 1.15 * U, 0, -D / 2 + 0.35 * U); g.add(ns);
  ns.add(mesh(rbox(0.5 * U, 0.5 * U, 0.42 * U, 0.03 * U), std('#5a3e2c', { roughness: 0.6 }), { pos: [0, 0.25 * U, 0] }));
  ns.add(mesh(rbox(0.42 * U, 0.015 * U, 0.02 * U, 0.005 * U), std('#3a2a1e'), { pos: [0, 0.32 * U, 0.215 * U] }));
  const lp = lamp({ h: 0.4 * U, on: mode !== 'jour', power: nuit ? 22 : 12 }); lp.position.y = 0.5 * U; ns.add(lp);
  ns.add(mesh(rbox(0.12 * U, 0.08 * U, 0.06 * U, 0.02 * U), std('#1a1a1c'), { pos: [0.13 * U, 0.54 * U, 0.08 * U] }));
  // fenêtre (fond, à droite du lit) + ville
  const win = windowUnit({ w: 1.2 * U, h: 1.4 * U, frame: '#e8e4de' }); win.position.set(1.1 * U, 1.45 * U, -D / 2 + 0.06); g.add(win);
  win.children[0].material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 0, transparent: true, opacity: 0.12, roughness: 0.05 });
  const sky = skylinePlane(8 * U, 3 * U, nuit || mode === 'soir'); sky.position.set(1.1 * U, 1.3 * U, -D / 2 - 3 * U); g.add(sky);
  for (const s of [-1, 1]) g.add(mesh(rbox(0.26 * U, 2.1 * U, 0.06 * U, 0.02 * U), fabricM('#8a8f9a'), { pos: [1.1 * U + s * 0.78 * U, 1.35 * U, -D / 2 + 0.15 * U] })); // rideaux
  // bureau sous la fenêtre ? non : bureau contre le mur gauche + chaise
  const desk = new THREE.Group(); desk.position.set(-W / 2 + 0.4 * U, 0, 0.55 * U); desk.rotation.y = Math.PI / 2; g.add(desk);
  desk.add(mesh(rbox(1.3 * U, 0.04 * U, 0.6 * U, 0.01 * U), std('#d9cbb4', { roughness: 0.5 }), { pos: [0, 0.75 * U, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) desk.add(mesh(rbox(0.04 * U, 0.75 * U, 0.04 * U, 0.01 * U), std('#2a2a2c', { metalness: 0.5, roughness: 0.4 }), { pos: [sx * 0.6 * U, 0.375 * U, sz * 0.26 * U] }));
  desk.add(mesh(rbox(0.5 * U, 0.02 * U, 0.34 * U, 0.01 * U), SILVER(), { pos: [-0.2 * U, 0.78 * U, 0.05 * U] })); // ordinateur fermé
  desk.add(mesh(rbox(0.08 * U, 0.12 * U, 0.08 * U, 0.02 * U), std('#f1ede6'), { pos: [0.4 * U, 0.83 * U, -0.1 * U] })); // tasse
  // armoire (mur droit, au fond)
  const ward = new THREE.Group(); ward.position.set(W / 2 - 0.32 * U, 0, -D / 2 + 0.95 * U); g.add(ward);
  ward.add(mesh(rbox(0.6 * U, 2.1 * U, 1.1 * U, 0.02 * U), std('#ece6dd', { roughness: 0.6 }), { pos: [0, 1.05 * U, 0] }));
  for (const sz of [-1, 1]) ward.add(mesh(rbox(0.02 * U, 0.4 * U, 0.03 * U, 0.01 * U), std('#2a2a2c', { metalness: 0.6, roughness: 0.3 }), { pos: [-0.31 * U, 1.1 * U, sz * 0.06 * U] }));
  // porte (mur droit, devant) : pivot animable parts.door
  const doorPiv = new THREE.Group(); doorPiv.position.set(W / 2 - 0.03 * U, 0, 0.55 * U); g.add(doorPiv);
  g.add(mesh(rbox(0.1 * U, 2.2 * U, 1.05 * U, 0.01 * U), std('#f1ede6'), { pos: [W / 2 - 0.02 * U, 1.1 * U, 0.55 * U + 0.47 * U] }));
  const leaf = new THREE.Group(); leaf.position.set(0, 0, 0.47 * U); doorPiv.add(leaf);
  leaf.add(mesh(rbox(0.06 * U, 2.05 * U, 0.88 * U, 0.01 * U), std('#6e5846', { roughness: 0.5 }), { pos: [-0.04 * U, 1.025 * U, 0] }));
  leaf.add(mesh(new THREE.SphereGeometry(0.035 * U, 12, 10), std('#2a2a2c', { metalness: 0.6, roughness: 0.3 }), { pos: [-0.1 * U, 1.0 * U, 0.34 * U] }));
  const hall = new THREE.PointLight('#c9d6ff', 0, 4 * U, 1.6); hall.position.set(W / 2 + 0.8 * U, 1.8 * U, 0.55 * U + 0.47 * U); g.add(hall); // couloir (allumé quand la porte s'ouvre)
  g.add(mesh(new THREE.PlaneGeometry(1.0 * U, 2.2 * U), std('#2e3446', { roughness: 0.9 }), { pos: [W / 2 + 1.2 * U, 1.1 * U, 0.55 * U + 0.47 * U], rot: [0, -Math.PI / 2, 0] })); // fond du couloir
  // tapis, plante, cadres (sans texte : à-plats colorés)
  g.add(mesh(rbox(2.2 * U, 0.015 * U, 1.5 * U, 0.01 * U), fabricM('#b9b1a6'), { pos: [-0.2 * U, 0.008 * U, 0.75 * U] }));
  const pl = planter(12); pl.scale.setScalar(0.55); pl.position.set(W / 2 - 0.45 * U, 0, D / 2 - 0.6 * U); g.add(pl);
  [['#c9a46a', '#2b3550'], ['#8a5a4a', '#e8d8c0']].forEach(([a, b], i) => {
    const f = new THREE.Group(); f.position.set(-0.45 * U - 0.45 * U + i * 0.9 * U, 1.85 * U, -D / 2 + 0.03 * U); g.add(f);
    f.add(mesh(rbox(0.6 * U, 0.45 * U, 0.03 * U, 0.005 * U), std('#1a1a1c'), {}));
    f.add(mesh(new THREE.PlaneGeometry(0.5 * U, 0.35 * U), std(b), { pos: [0, 0, 0.017 * U], shadow: false }));
    f.add(mesh(new THREE.CircleGeometry(0.1 * U, 24), std(a), { pos: [0.06 * U, 0.02 * U, 0.018 * U], shadow: false }));
  });
  // plafonnier (jour/soir seulement)
  const ceil = new THREE.PointLight('#fff0dc', mode === 'nuit' ? 0 : mode === 'soir' ? 8 : 5, 7 * U, 1.6); ceil.position.set(0, H - 0.3 * U, 0.3 * U); g.add(ceil);
  // clair de lune par la fenêtre
  const moon = new THREE.SpotLight('#7f9ce8', nuit ? 30 : 0, 9 * U, 0.6, 0.8, 1.5); moon.position.set(1.1 * U, 2.2 * U, -D / 2 - 0.6 * U); moon.target.position.set(0.4 * U, 0, 0.8 * U); g.add(moon, moon.target);
  return {
    group: g,
    light: (scene, r) => interiorLight(scene, r, mode, { center: V(0, 1 * U, 0), size: 3 * U, sunDir: V(0.3, 0.6, -1) }),
    cams: {
      large: { pos: V(0.9 * U, 1.9 * U, D / 2 + 2.0 * U), target: V(-0.2 * U, 0.85 * U, -0.6 * U), fov: 50 },
      face_a_face: { pos: V(0, 1.5 * U, D / 2 + 1.8 * U), target: V(0, 1.15 * U, 0.8 * U), fov: 42 },
      vers_porte: { pos: V(-1.5 * U, 1.55 * U, 2.2 * U), target: V(1.0 * U, 1.05 * U, 0.8 * U), fov: 44 },
      vers_lampe: { pos: V(1.5 * U, 1.55 * U, 2.2 * U), target: V(-1.0 * U, 1.0 * U, 0.6 * U), fov: 44 },
    },
    spots: {
      gauche: V(-0.6 * U, 0, 0.8 * U), droite: V(0.6 * U, 0, 0.8 * U), porte: V(W / 2 - 0.6 * U, 0, 1.02 * U),
      lit_bord: V(-0.45 * U, 0.42 * U, -D / 2 + 1.6 * U), bureau: V(-W / 2 + 0.95 * U, 0, 0.55 * U),
    },
    parts: { door: doorPiv, hall, lamp: lp, moon },
  };
}

// ================================================================== Appartement : séjour + balcon
// vide = emménagement (cartons, pas de meubles) ; mode 'jour' | 'soir' | 'nuit'
export function appartSejour({ mode = 'jour', vide = false } = {}) {
  const g = new THREE.Group();
  const W = 5.2 * U, D = 4.4 * U, H = 2.6 * U;
  room(g, { W, D, H, wall: '#e2dbd0', floor: '#a77a52' });
  const nuit = mode !== 'jour';
  // baie vitrée (mur du fond) : 3 grands panneaux
  const fr = std('#2a2a2c', { metalness: 0.5, roughness: 0.4 });
  const gw = 3.4 * U, gh = 2.2 * U, gx = 0.6 * U;
  const back = g.children.find((c) => c.position.z === -D / 2 && c.geometry.type === 'PlaneGeometry'); g.remove(back);
  const wm = mat(withRepeat(plaster('#e2dbd0'), [3, 2]));
  g.add(mesh(new THREE.PlaneGeometry((W / 2 + gx - gw / 2), H), wm, { pos: [-W / 2 + (W / 2 + gx - gw / 2) / 2, H / 2, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(W / 2 - gx - gw / 2, H), wm, { pos: [gx + gw / 2 + (W / 2 - gx - gw / 2) / 2, H / 2, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(gw, H - gh), wm, { pos: [gx, gh + (H - gh) / 2, -D / 2] }));
  for (let i = 0; i <= 3; i++) g.add(mesh(rbox(0.06 * U, gh, 0.08 * U, 0.01), fr, { pos: [gx - gw / 2 + (i * gw) / 3, gh / 2, -D / 2] }));
  g.add(mesh(rbox(gw, 0.06 * U, 0.08 * U, 0.01), fr, { pos: [gx, gh, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, roughness: 0.05 }), { pos: [gx, gh / 2, -D / 2 - 0.02], shadow: false }));
  // balcon : dalle, garde-corps en verre, plantes, deux chaises, ville
  const bz = -D / 2 - 0.8 * U;
  g.add(mesh(rbox(gw + 1.2 * U, 0.12 * U, 1.6 * U, 0.02 * U), std('#cfc8bd', { roughness: 0.8 }), { pos: [gx, -0.06 * U, bz] }));
  g.add(mesh(rbox(gw + 1.2 * U, 0.05 * U, 0.05 * U, 0.01 * U), fr, { pos: [gx, 1.05 * U, bz - 0.78 * U] }));
  g.add(mesh(new THREE.PlaneGeometry(gw + 1.2 * U, 1.0 * U), new THREE.MeshPhysicalMaterial({ color: '#cfe6ef', transparent: true, opacity: 0.18, roughness: 0.1, side: THREE.DoubleSide }), { pos: [gx, 0.52 * U, bz - 0.78 * U], shadow: false }));
  for (const sx of [-1, 1]) { const p = planter(20 + sx); p.scale.setScalar(0.5); p.position.set(gx + sx * (gw / 2 + 0.2 * U), 0, bz - 0.4 * U); g.add(p); }
  const sky = skylinePlane(16 * U, 6 * U, nuit); sky.position.set(gx, 1.2 * U, bz - 6 * U); g.add(sky);
  if (!vide) {
    // canapé (face à la télé, dos à la caméra large) bleu-gris
    const sofa = new THREE.Group(); sofa.position.set(-0.6 * U, 0, 0.6 * U); g.add(sofa);
    const sm = fabricM('#5f6f82');
    sofa.add(mesh(rbox(2.2 * U, 0.42 * U, 0.95 * U, 0.08 * U), sm, { pos: [0, 0.25 * U, 0] }));
    sofa.add(mesh(rbox(2.2 * U, 0.5 * U, 0.22 * U, 0.08 * U), sm, { pos: [0, 0.62 * U, 0.38 * U] }));
    for (const sx of [-1, 1]) sofa.add(mesh(rbox(0.22 * U, 0.58 * U, 0.95 * U, 0.08 * U), sm, { pos: [sx * 1.0 * U, 0.33 * U, 0] }));
    for (const sx of [-1, 0, 1]) sofa.add(mesh(rbox(0.66 * U, 0.12 * U, 0.7 * U, 0.06 * U), fabricM('#6c7c8f'), { pos: [sx * 0.67 * U, 0.5 * U, -0.08 * U] }));
    sofa.add(mesh(rbox(0.45 * U, 0.4 * U, 0.14 * U, 0.08 * U), fabricM('#d9a64a'), { pos: [0.7 * U, 0.72 * U, 0.2 * U], rot: [0.2, 0, 0.15] }));
    // table basse + tapis
    g.add(mesh(rbox(2.6 * U, 0.015 * U, 1.8 * U, 0.01 * U), fabricM('#d6cdbf'), { pos: [-0.6 * U, 0.008 * U, -0.4 * U] }));
    g.add(mesh(rbox(1.1 * U, 0.06 * U, 0.6 * U, 0.03 * U), std('#6a4a34', { roughness: 0.5 }), { pos: [-0.6 * U, 0.4 * U, -0.45 * U] }));
    for (const sx of [-1, 1]) g.add(mesh(rbox(0.06 * U, 0.38 * U, 0.5 * U, 0.01 * U), std('#2a2a2c'), { pos: [-0.6 * U + sx * 0.48 * U, 0.19 * U, -0.45 * U] }));
    // meuble télé + écran éteint (mur gauche)
    g.add(mesh(rbox(0.45 * U, 0.45 * U, 1.9 * U, 0.02 * U), std('#ece6dd', { roughness: 0.6 }), { pos: [-W / 2 + 0.25 * U, 0.23 * U, -0.4 * U] }));
    g.add(mesh(rbox(0.05 * U, 0.75 * U, 1.3 * U, 0.01 * U), std('#0c0c0e', { roughness: 0.2, metalness: 0.3 }), { pos: [-W / 2 + 0.06 * U, 1.25 * U, -0.4 * U] }));
    // étagère + livres (dos colorés, sans texte)
    const sh = new THREE.Group(); sh.position.set(W / 2 - 0.2 * U, 0, -0.6 * U); g.add(sh);
    for (let k = 0; k < 4; k++) sh.add(mesh(rbox(0.35 * U, 0.03 * U, 1.0 * U, 0.01 * U), std('#6a4a34'), { pos: [0, 0.4 * U + k * 0.45 * U, 0] }));
    const r = rng(7);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) sh.add(mesh(rbox(0.24 * U, (0.25 + r() * 0.1) * U, 0.07 * U, 0.005 * U), std(['#8a3a3a', '#2b3550', '#d9a64a', '#4a6a4a', '#e8e0d0'][Math.floor(r() * 5)]), { pos: [-0.02 * U, 0.55 * U + k * 0.45 * U, -0.4 * U + i * 0.1 * U] }));
    // lampadaire
    const fl = lamp({ h: 1.5 * U, shade: 0.42 * U, on: mode !== 'jour', power: 18, floor: true }); fl.position.set(-1.95 * U, 0, 1.2 * U); g.add(fl);
    const pl = planter(9); pl.scale.setScalar(0.7); pl.position.set(W / 2 - 0.5 * U, 0, D / 2 - 0.8 * U); g.add(pl);
  } else {
    // emménagement : cartons empilés, matelas debout, lampe nue au plafond
    const r = rng(3);
    for (let i = 0; i < 9; i++) {
      const b = cardboardBox((0.45 + r() * 0.25) * U, (0.35 + r() * 0.2) * U, (0.4 + r() * 0.2) * U, i);
      b.position.set((-1.6 + (i % 3) * 0.7) * U + r() * 0.1 * U, i >= 6 ? 0.55 * U : 0, (0.2 + Math.floor(i / 3) % 2 * 0.65) * U); b.rotation.y = (r() - 0.5) * 0.4; g.add(b);
    }
    g.add(mesh(rbox(1.4 * U, 1.9 * U, 0.2 * U, 0.08 * U), std('#f2f0ec', { roughness: 0.95 }), { pos: [W / 2 - 0.4 * U, 0.95 * U, -0.6 * U], rot: [0, -Math.PI / 2 + 0.15, 0.08] }));
    g.add(mesh(new THREE.SphereGeometry(0.06 * U, 12, 10), std('#fff6e0', { emissive: '#ffe4b0', emissiveIntensity: 2 }), { pos: [0, H - 0.25 * U, 0.3 * U], shadow: false }));
  }
  const ceil = new THREE.PointLight('#fff0dc', mode === 'jour' ? 6 : mode === 'soir' ? 10 : 3, 9 * U, 1.6); ceil.position.set(0, H - 0.35 * U, 0.3 * U); g.add(ceil);
  return {
    group: g,
    light: (scene, r) => interiorLight(scene, r, mode, { center: V(0, 1 * U, 0), size: 4 * U, sunDir: V(0.4, 0.7, -1) }),
    cams: {
      large: { pos: V(1.4 * U, 1.7 * U, D / 2 - 0.2 * U), target: V(-0.6 * U, 0.8 * U, -D / 2 + 0.8 * U), fov: 64 },
      canape: { pos: V(-0.2 * U, 1.45 * U, -1.6 * U), target: V(-0.6 * U, 0.8 * U, 0.6 * U), fov: 54 },
      balcon: { pos: V(gx - 0.9 * U, 1.55 * U, bz + 0.55 * U), target: V(gx + 0.4 * U, 1.25 * U, bz - 4 * U), fov: 56 },
    },
    spots: { canape: V(-0.6 * U, 0.48 * U, 0.55 * U), centre: V(0.6 * U, 0, -0.2 * U), balcon: V(gx, 0, bz - 0.2 * U), baie: V(gx, 0, -D / 2 + 0.5 * U) },
  };
}

export const DECORS_EP02 = {
  A1: () => appartChambre({ mode: 'nuit' }), A1j: () => appartChambre({ mode: 'jour' }),
  A2: () => appartSejour({ mode: 'jour' }), A2v: () => appartSejour({ mode: 'jour', vide: true }), A2n: () => appartSejour({ mode: 'soir' }),
};
