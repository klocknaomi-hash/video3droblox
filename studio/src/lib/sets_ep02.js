// Décors de l'épisode 02 (réutilisables) : appartement de Louis (chambre, séjour + balcon).
// Même contrat que sets.js : { group, light(scene, renderer), cams, spots, parts }.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rbox, mesh, std, SILVER } from './body.js';
import { plaster, planks, skyTexture } from './surfaces.js';
import { rng, canvas } from './textures.js';
import { U, windowUnit, planter, stringLights } from './sets.js';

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

// ------------------------------------------------------------------ mobilier commun (échelle U)
function seat({ color = '#3a3a40', wood = '#6a4a34', back = true, h = 0.46 } = {}) {
  const g = new THREE.Group(), w = std(wood, { roughness: 0.55 }), c = fabricM(color);
  g.add(mesh(rbox(0.46 * U, 0.06 * U, 0.44 * U, 0.02 * U), c, { pos: [0, h * U, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.04 * U, h * U, 0.04 * U, 0.01 * U), w, { pos: [sx * 0.19 * U, h * U / 2, sz * 0.18 * U] }));
  if (back) g.add(mesh(rbox(0.46 * U, 0.45 * U, 0.05 * U, 0.02 * U), c, { pos: [0, (h + 0.25) * U, -0.2 * U] }));
  return g;
}
function table(w, d, { h = 0.75, top = '#c9a77a', leg = '#3a2a1e' } = {}) {
  const g = new THREE.Group();
  g.add(mesh(rbox(w, 0.05 * U, d, 0.01 * U), std(top, { roughness: 0.45 }), { pos: [0, h * U, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.05 * U, h * U, 0.05 * U, 0.01 * U), std(leg, { roughness: 0.5 }), { pos: [sx * (w / 2 - 0.06 * U), h * U / 2, sz * (d / 2 - 0.06 * U)] }));
  return g;
}
function screenTex(seed = 1, { bg = '#1b2433', cols = ['#3d7bff', '#4ac08a', '#f4c842', '#e86a6a'] } = {}) { // écran : barres et blocs abstraits, sans texte
  const c = canvas(256, 160), x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = bg; x.fillRect(0, 0, 256, 160);
  x.fillStyle = '#2a3548'; x.fillRect(0, 0, 256, 18);
  for (let i = 0; i < 6; i++) { x.fillStyle = cols[i % cols.length]; const hh = 20 + r() * 90; x.fillRect(20 + i * 36, 150 - hh, 22, hh); }
  for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(150 + (i % 2) * 6, 30 + i * 12, 60 + r() * 30, 5); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function monitor(seed) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.62 * U, 0.38 * U, 0.03 * U, 0.01 * U), std('#141416', { roughness: 0.3 }), { pos: [0, 0.32 * U, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(0.58 * U, 0.34 * U), new THREE.MeshBasicMaterial({ map: screenTex(seed), toneMapped: false }), { pos: [0, 0.32 * U, 0.017 * U], shadow: false }));
  g.add(mesh(rbox(0.04 * U, 0.14 * U, 0.04 * U, 0.01 * U), std('#2a2a2c'), { pos: [0, 0.07 * U, -0.03 * U] }));
  g.add(mesh(rbox(0.2 * U, 0.015 * U, 0.14 * U, 0.005 * U), std('#2a2a2c'), { pos: [0, 0.008 * U, -0.02 * U] }));
  return g;
}
function mug(color = '#f1ede6') {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.045 * U, 0.04 * U, 0.1 * U, 18), std(color, { roughness: 0.3 }), { pos: [0, 0.05 * U, 0] }));
  g.add(mesh(new THREE.TorusGeometry(0.025 * U, 0.008 * U, 8, 16), std(color, { roughness: 0.3 }), { pos: [0.05 * U, 0.05 * U, 0], rot: [0, 0, 0] }));
  return g;
}
const camsOf = (o) => { const r = {}; for (const k in o) { const [p, t, fov] = o[k]; r[k] = { pos: V(...p.map((v) => v * U)), target: V(...t.map((v) => v * U)), fov }; } return r; };
const spotsOf = (o) => { const r = {}; for (const k in o) r[k] = V(...o[k].map((v) => v * U)); return r; };

// ================================================================== B1 — Chambre d'ado de Louis (chez sa mère)
export function chambreAdo({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 4.2 * U, D = 4 * U, H = 2.5 * U;
  room(g, { W, D, H, wall: '#cfdbe2', floor: '#b48a5e', accent: '#2f4a5e' });
  // lit simple (mur droit)
  const bed = new THREE.Group(); bed.position.set(W / 2 - 0.55 * U, 0, -0.6 * U); g.add(bed);
  bed.add(mesh(rbox(1.0 * U, 0.32 * U, 2.0 * U, 0.04 * U), std('#e9e4dc'), { pos: [0, 0.18 * U, 0] }));
  bed.add(mesh(rbox(1.04 * U, 0.14 * U, 1.4 * U, 0.06 * U), fabricM('#6f7f8f'), { pos: [0, 0.42 * U, 0.3 * U] }));
  bed.add(mesh(rbox(0.6 * U, 0.16 * U, 0.38 * U, 0.07 * U), fabricM('#f2f0ec'), { pos: [0, 0.45 * U, -0.75 * U] }));
  // bureau (mur du fond, gauche) : ordinateur portable, lampe, piles de fiches, gâteau possible
  const desk = table(1.5 * U, 0.65 * U, { top: '#f2efe9', leg: '#f2efe9' }); desk.position.set(-0.9 * U, 0, -D / 2 + 0.36 * U); g.add(desk);
  desk.add(mesh(rbox(0.42 * U, 0.02 * U, 0.3 * U, 0.01 * U), SILVER(), { pos: [-0.25 * U, 0.78 * U, 0.05 * U] }));
  desk.add(mesh(rbox(0.42 * U, 0.28 * U, 0.015 * U, 0.01 * U), SILVER(), { pos: [-0.25 * U, 0.92 * U, -0.1 * U], rot: [-0.25, 0, 0] }));
  desk.add(mesh(new THREE.PlaneGeometry(0.38 * U, 0.24 * U), new THREE.MeshBasicMaterial({ map: screenTex(5), toneMapped: false }), { pos: [-0.25 * U, 0.92 * U, -0.09 * U], rot: [-0.25, 0, 0], shadow: false }));
  const fiches = new THREE.Group(); fiches.position.set(0.35 * U, 0.78 * U, 0.05 * U); desk.add(fiches); // piles de fiches de révision (échelle animable)
  for (let i = 0; i < 3; i++) fiches.add(mesh(rbox(0.16 * U, 0.12 * U, 0.1 * U, 0.003 * U), std(['#f6f1e4', '#f4e7a8', '#cfe6f4'][i]), { pos: [i * 0.18 * U - 0.18 * U, 0.06 * U, 0] }));
  const lp = lamp({ h: 0.35 * U, shade: 0.22 * U, on: mode !== 'jour', power: 10 }); lp.position.set(0.6 * U, 0.78 * U, -0.15 * U); desk.add(lp);
  const ch = seat({ color: '#2a2a30', wood: '#2a2a30' }); ch.position.set(-0.9 * U, 0, -D / 2 + 1.0 * U); ch.rotation.y = Math.PI; g.add(ch);
  // fenêtre (mur gauche), étagère, posters abstraits, ballon
  const win = windowUnit({ w: 1.1 * U, h: 1.2 * U, frame: '#ffffff' }); win.position.set(-W / 2 + 0.06, 1.5 * U, 0.3 * U); win.rotation.y = Math.PI / 2; g.add(win);
  win.children[0].material = std('#cfe6ff', { emissive: mode === 'nuit' ? '#101830' : '#dff0ff', emissiveIntensity: 0.9 });
  const shelf = new THREE.Group(); shelf.position.set(-0.9 * U, 1.65 * U, -D / 2 + 0.12 * U); g.add(shelf);
  shelf.add(mesh(rbox(1.3 * U, 0.03 * U, 0.22 * U, 0.01 * U), std('#f2efe9'))); const r = rng(11);
  for (let i = 0; i < 10; i++) shelf.add(mesh(rbox(0.06 * U, (0.2 + r() * 0.08) * U, 0.16 * U, 0.004 * U), std(['#c8443e', '#2b3550', '#d9a64a', '#4a6a4a'][i % 4]), { pos: [-0.55 * U + i * 0.07 * U, 0.12 * U, 0] }));
  [['#e86a3a', '#2b3550'], ['#4ac08a', '#1b1f3a']].forEach(([a, b], i) => { const f = new THREE.Group(); f.position.set(W / 2 - 0.02, 1.6 * U, 0.4 * U - i * 0.9 * U); f.rotation.y = -Math.PI / 2; g.add(f); f.add(mesh(new THREE.PlaneGeometry(0.6 * U, 0.8 * U), std(b), { shadow: false })); f.add(mesh(new THREE.CircleGeometry(0.18 * U, 3 + i * 3), std(a), { pos: [0, 0.05 * U, 0.005 * U], shadow: false })); });
  g.add(mesh(new THREE.SphereGeometry(0.12 * U, 20, 14), std('#e8722a', { roughness: 0.6 }), { pos: [W / 2 - 1.3 * U, 0.12 * U, 0.9 * U] }));
  g.add(mesh(rbox(1.8 * U, 0.012 * U, 1.2 * U, 0.01 * U), fabricM('#9aa6ae'), { pos: [0, 0.006 * U, 0.4 * U] }));
  const ceil = new THREE.PointLight('#fff0dc', mode === 'nuit' ? 0 : 6, 7 * U, 1.6); ceil.position.set(0, H - 0.3 * U, 0.3 * U); g.add(ceil);
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, mode, { center: V(0, U, 0), size: 3 * U, sunDir: V(-1, 0.6, 0.3) }),
    cams: camsOf({ large: [[0.6, 1.7, 3.8], [-0.3, 0.9, -1.0], 52], bureau: [[0.9, 1.5, -0.2], [-0.9, 0.85, -1.7], 50], porte_anniv: [[-0.6, 1.5, 2.6], [0.2, 1.1, -0.3], 46] }),
    spots: spotsOf({ centre: [0, 0, 0.6], bureau: [-0.9, 0, -0.9], lit: [1.55, 0.45, -0.4], porte: [0.9, 0, 1.4] }),
    parts: { fiches, lamp: lp },
  };
}

// ================================================================== B2 — Cuisine / salle à manger de la mère
// L'étagère porte deux tasses (le souvenir de la nuit passée avec elle) : parts.tasses
export function cuisineMere({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 5.4 * U, D = 4.6 * U, H = 2.6 * U;
  room(g, { W, D, H, wall: '#efe0c8', floor: '#9a6e48' });
  // plan de travail le long du fond
  const cab = std('#6f8a76', { roughness: 0.55 }), top = std('#ece6dc', { roughness: 0.35 });
  g.add(mesh(rbox(3.6 * U, 0.88 * U, 0.62 * U, 0.02 * U), cab, { pos: [-0.6 * U, 0.44 * U, -D / 2 + 0.31 * U] }));
  g.add(mesh(rbox(3.66 * U, 0.05 * U, 0.66 * U, 0.01 * U), top, { pos: [-0.6 * U, 0.9 * U, -D / 2 + 0.33 * U] }));
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.56 * U, 0.78 * U, 0.02 * U, 0.01 * U), std('#7a967f', { roughness: 0.5 }), { pos: [-2.1 * U + i * 0.6 * U, 0.46 * U, -D / 2 + 0.63 * U] }));
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.56 * U, 0.7 * U, 0.34 * U, 0.01 * U), cab, { pos: [-2.1 * U + i * 0.6 * U, 1.95 * U, -D / 2 + 0.17 * U] })); // placards hauts
  g.add(mesh(rbox(0.5 * U, 0.04 * U, 0.4 * U, 0.01 * U), SILVER(), { pos: [-0.3 * U, 0.93 * U, -D / 2 + 0.33 * U] })); // évier
  g.add(mesh(new THREE.TorusGeometry(0.1 * U, 0.015 * U, 8, 20, Math.PI), SILVER(), { pos: [-0.3 * U, 1.05 * U, -D / 2 + 0.12 * U] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.08 * U, 0.08 * U, 0.01 * U, 20), std('#1a1a1c'), { pos: [0.7 * U + sx * 0.12 * U, 0.93 * U, -D / 2 + 0.33 * U + sz * 0.12 * U] })); // plaques
  g.add(mesh(rbox(0.75 * U, 1.9 * U, 0.7 * U, 0.03 * U), std('#e9e9e6', { roughness: 0.3 }), { pos: [W / 2 - 0.45 * U, 0.95 * U, -D / 2 + 0.38 * U] })); // frigo
  // étagère murale avec deux tasses + bocaux
  const tasses = new THREE.Group(); tasses.position.set(1.5 * U - 0.6 * U, 1.45 * U, -D / 2 + 0.12 * U); g.add(tasses);
  tasses.add(mesh(rbox(0.9 * U, 0.03 * U, 0.22 * U, 0.01 * U), std('#6a4a34')));
  const m1 = mug('#e8a07a'); m1.position.set(-0.15 * U, 0.015 * U, 0); tasses.add(m1);
  const m2 = mug('#7aa0c8'); m2.position.set(0.05 * U, 0.015 * U, 0); tasses.add(m2);
  tasses.add(mesh(new THREE.CylinderGeometry(0.06 * U, 0.06 * U, 0.16 * U, 16), std('#f4f0e8', { roughness: 0.2, transparent: true, opacity: 0.7 }), { pos: [0.3 * U, 0.1 * U, 0] }));
  // fenêtre au-dessus de l'évier
  const win = windowUnit({ w: 1.0 * U, h: 0.8 * U, frame: '#ffffff' }); win.position.set(-0.3 * U, 1.75 * U, -D / 2 + 0.04); win.scale.setScalar(0.9); g.add(win);
  win.children[0].material = std('#cfe6ff', { emissive: mode === 'nuit' ? '#0c1428' : mode === 'soir' ? '#e89a5a' : '#dff0ff', emissiveIntensity: 0.9 });
  // table à manger + 4 chaises + nappe + suspension
  const tb = table(1.7 * U, 1.0 * U, { top: '#b0845a', leg: '#5a3e2c' }); tb.position.set(-0.4 * U, 0, 0.6 * U); g.add(tb);
  tb.add(mesh(rbox(0.9 * U, 0.005 * U, 1.02 * U, 0.002 * U), fabricM('#e8dcc8'), { pos: [0, 0.78 * U, 0] }));
  [[-0.45, -0.75, 0], [0.45, -0.75, 0], [-0.45, 0.75, Math.PI], [0.45, 0.75, Math.PI]].forEach(([x, z, ry]) => { const c = seat({ color: '#c9a46a', wood: '#5a3e2c' }); c.position.set(-0.4 * U + x * U, 0, 0.6 * U + z * U); c.rotation.y = ry; g.add(c); });
  const pend = new THREE.Group(); pend.position.set(-0.4 * U, H, 0.6 * U); g.add(pend);
  pend.add(mesh(new THREE.CylinderGeometry(0.005 * U, 0.005 * U, 0.7 * U, 6), std('#222'), { pos: [0, -0.35 * U, 0] }));
  pend.add(mesh(new THREE.SphereGeometry(0.22 * U, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#2f4a3e', { roughness: 0.5, side: THREE.DoubleSide }), { pos: [0, -0.82 * U, 0] }));
  pend.add(mesh(new THREE.SphereGeometry(0.06 * U, 12, 10), std('#fff6e0', { emissive: '#ffd59a', emissiveIntensity: mode === 'jour' ? 0.4 : 2 }), { pos: [0, -0.84 * U, 0], shadow: false }));
  const pl = new THREE.PointLight('#ffd29a', mode === 'jour' ? 4 : mode === 'soir' ? 16 : 12, 6 * U, 1.6); pl.position.set(0, -0.9 * U, 0); pend.add(pl);
  const p2 = planter(33); p2.scale.setScalar(0.5); p2.position.set(-W / 2 + 0.45 * U, 0, D / 2 - 0.7 * U); g.add(p2);
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, mode, { center: V(0, U, 0), size: 3.5 * U, sunDir: V(0.2, 0.7, -1) }),
    cams: camsOf({ large: [[1.2, 1.75, 4.2], [-0.4, 0.95, -1.4], 52], table: [[1.4, 1.35, 2.0], [-0.6, 0.95, 0.4], 46], etagere: [[0.9, 1.5, -0.2], [0.9, 1.45, -2.3], 40] }),
    spots: spotsOf({ table_a: [-0.85, 0, -0.15], table_b: [0.05, 0, 1.35], cuisine: [0.2, 0, -1.4], milieu: [1.2, 0, 0.4] }),
    parts: { tasses },
  };
}

// ================================================================== B3 — Amphithéâtre / salle d'examen
// examen = rangées espacées, copies sur les tables, horloge murale
export function amphi({ examen = false } = {}) {
  const g = new THREE.Group(); const W = 9 * U, D = 9 * U, H = 4.2 * U;
  room(g, { W, D, H, wall: '#e6e0d4', floor: '#8a8f96' });
  // estrade + tableau (lignes abstraites, sans texte) + pupitre, au fond (z négatif)
  g.add(mesh(rbox(5 * U, 0.2 * U, 1.6 * U, 0.02 * U), std('#7a5a40', { roughness: 0.6 }), { pos: [0, 0.1 * U, -D / 2 + 0.8 * U] }));
  const bc = canvas(512, 200), bx = bc.getContext('2d'); bx.fillStyle = '#2f4a3e'; bx.fillRect(0, 0, 512, 200); bx.strokeStyle = 'rgba(255,255,255,0.55)'; bx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { bx.beginPath(); bx.moveTo(30, 30 + i * 26); bx.lineTo(30 + 120 + (i * 37) % 160, 30 + i * 26); bx.stroke(); }
  bx.beginPath(); bx.arc(380, 100, 50, 0, 5); bx.stroke(); bx.beginPath(); bx.moveTo(320, 160); bx.lineTo(450, 40); bx.stroke();
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  g.add(mesh(rbox(4.6 * U, 1.7 * U, 0.06 * U, 0.02 * U), std('#5a3e2c'), { pos: [0, 2.0 * U, -D / 2 + 0.05 * U] }));
  g.add(mesh(new THREE.PlaneGeometry(4.4 * U, 1.55 * U), std('#ffffff', { map: bt, roughness: 0.9 }), { pos: [0, 2.0 * U, -D / 2 + 0.085 * U], shadow: false }));
  g.add(mesh(rbox(0.8 * U, 1.1 * U, 0.5 * U, 0.03 * U), std('#6a4a34'), { pos: [1.4 * U, 0.75 * U, -D / 2 + 1.0 * U] }));
  if (examen) { // horloge
    const ck = new THREE.Group(); ck.position.set(-3.2 * U, 2.9 * U, -D / 2 + 0.06 * U); g.add(ck);
    ck.add(mesh(new THREE.CylinderGeometry(0.32 * U, 0.32 * U, 0.05 * U, 40), std('#f6f4ef'), { rot: [Math.PI / 2, 0, 0] }));
    ck.add(mesh(new THREE.TorusGeometry(0.32 * U, 0.025 * U, 8, 40), std('#1a1a1c')));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ck.add(mesh(rbox(0.02 * U, 0.06 * U, 0.01 * U, 0.004 * U), std('#1a1a1c'), { pos: [Math.sin(a) * 0.26 * U, Math.cos(a) * 0.26 * U, 0.03 * U], rot: [0, 0, -a] })); }
    const hh = new THREE.Group(); hh.position.z = 0.035 * U; ck.add(hh); hh.add(mesh(rbox(0.025 * U, 0.16 * U, 0.01 * U, 0.004 * U), std('#1a1a1c'), { pos: [0, 0.07 * U, 0] }));
    const mm = new THREE.Group(); mm.position.z = 0.04 * U; ck.add(mm); mm.add(mesh(rbox(0.016 * U, 0.24 * U, 0.01 * U, 0.004 * U), std('#c8443e'), { pos: [0, 0.11 * U, 0] }));
    g.userData.clock = { hh, mm };
  }
  // gradins : rangées de bancs + tablettes, qui montent vers la caméra (z positif)
  const rows = examen ? 5 : 7, wood = std('#b08a5e', { roughness: 0.55 }), seatM = fabricM('#8a2f3a');
  const papers = [];
  for (let k = 0; k < rows; k++) {
    const y = k * 0.32 * U, z = -D / 2 + 2.4 * U + k * (examen ? 1.2 : 0.95) * U;
    if (k) g.add(mesh(rbox(W - 0.4 * U, y, 1.0 * U, 0.01 * U), std('#7d828a', { roughness: 0.8 }), { pos: [0, y / 2, z + 0.1 * U] }));
    const n = examen ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (examen ? 1.5 : 0.95) * U;
      g.add(mesh(rbox(examen ? 0.8 * U : 0.85 * U, 0.04 * U, 0.4 * U, 0.01 * U), wood, { pos: [x, y + 0.78 * U, z - 0.2 * U] }));
      g.add(mesh(rbox(0.04 * U, 0.78 * U, 0.04 * U, 0.01 * U), std('#2a2a2c'), { pos: [x, y + 0.39 * U, z - 0.3 * U] }));
      const sm = seat({ color: '#8a2f3a', wood: '#2a2a2c' }); sm.position.set(x, y, z + 0.2 * U); sm.rotation.y = Math.PI; g.add(sm);
      if (examen) { const pp = mesh(rbox(0.3 * U, 0.004 * U, 0.4 * U, 0.001 * U), std('#fbfaf6'), { pos: [x, y + 0.805 * U, z - 0.2 * U], rot: [0, 0.1, 0] }); g.add(pp); papers.push(pp); }
    }
  }
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const wn = windowUnit({ w: 1.2 * U, h: 1.8 * U, frame: '#e8e4de' }); wn.position.set(sx * (W / 2 - 0.06), 2.3 * U, -2 * U + k * 2.4 * U); wn.rotation.y = -sx * Math.PI / 2; g.add(wn); wn.children[0].material = std('#cfe6ff', { emissive: '#e6f2ff', emissiveIntensity: 0.8 }); }
  for (let k = 0; k < 3; k++) { const L = new THREE.PointLight('#fff4e4', 10, 9 * U, 1.6); L.position.set(0, H - 0.4 * U, -D / 2 + 1.5 * U + k * 3 * U); g.add(L); }
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 6 * U, sunDir: V(-1, 0.7, 0.2) }),
    cams: camsOf({ depuis_fond: [[1.2, 3.6, 4.6], [0, 1.2, -3.5], 52], depuis_estrade: [[0.8, 1.8, -3.2], [0, 1.4, 2.5], 54], rangee: [[-2.2, 1.8, -0.6], [0.6, 1.0, -1.4], 46] }),
    spots: { eleve: V(0.47 * U, 0.64 * U, -D / 2 + (2.4 + 2 * (examen ? 1.2 : 0.95) + 0.2) * U), prof: V(0, 0.2 * U, -3.6 * U) },
    parts: { papers },
  };
}

// ================================================================== B4 — Intérieur de bus (fenêtres : ville qui défile, parts.vue.offset.x)
export function bus() {
  const g = new THREE.Group(); const L = 9 * U, Wb = 2.5 * U, H = 2.3 * U;
  g.add(mesh(new THREE.PlaneGeometry(Wb, L), std('#5a5e66', { roughness: 0.8 }), { rot: [-Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.PlaneGeometry(Wb, L), std('#ecebe6'), { pos: [0, H, 0], rot: [Math.PI / 2, 0, 0] }));
  const vt = skylineTexture({ seed: 8 }); vt.wrapS = THREE.RepeatWrapping; vt.repeat.set(2, 1);
  const vue = new THREE.MeshBasicMaterial({ map: vt, toneMapped: false });
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.PlaneGeometry(L, 0.9 * U), std('#d9dbe0'), { pos: [sx * Wb / 2, 0.45 * U, 0], rot: [0, -sx * Math.PI / 2, 0] }));
    g.add(mesh(new THREE.PlaneGeometry(L, 0.35 * U), std('#d9dbe0'), { pos: [sx * Wb / 2, H - 0.17 * U, 0], rot: [0, -sx * Math.PI / 2, 0] }));
    g.add(mesh(new THREE.PlaneGeometry(L, 1.05 * U), vue, { pos: [sx * (Wb / 2 + 0.3 * U), 1.42 * U, 0], rot: [0, -sx * Math.PI / 2, 0], shadow: false }));
    for (let i = 0; i <= 6; i++) g.add(mesh(rbox(0.06 * U, 1.05 * U, 0.08 * U, 0.01 * U), std('#2a2a2c'), { pos: [sx * Wb / 2, 1.42 * U, -L / 2 + i * L / 6] }));
    for (let i = 0; i < 6; i++) { // sièges doubles, face à l'avant (z négatif)
      const z = -L / 2 + 1.2 * U + i * 1.25 * U;
      for (const k of [0.45, 0.93]) {
        const c = new THREE.Group(); c.position.set(sx * k * U, 0, z); g.add(c);
        c.add(mesh(rbox(0.44 * U, 0.12 * U, 0.44 * U, 0.04 * U), fabricM('#2b4a8a'), { pos: [0, 0.48 * U, 0] }));
        c.add(mesh(rbox(0.44 * U, 0.6 * U, 0.1 * U, 0.04 * U), fabricM('#2b4a8a'), { pos: [0, 0.82 * U, 0.22 * U] }));
        c.add(mesh(rbox(0.3 * U, 0.42 * U, 0.3 * U, 0.02 * U), std('#3a3a40'), { pos: [0, 0.21 * U, 0] }));
      }
    }
  }
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.025 * U, 0.025 * U, H, 10), std('#f4c842', { roughness: 0.3, metalness: 0.3 }), { pos: [sx * 0.21 * U, H / 2, -L / 2 + 1.5 * U + i * 2.5 * U] }));
  g.add(mesh(new THREE.CylinderGeometry(0.02 * U, 0.02 * U, L, 8), std('#f4c842', { roughness: 0.3, metalness: 0.3 }), { pos: [0, H - 0.25 * U, 0], rot: [Math.PI / 2, 0, 0] })); // barre de maintien
  for (let i = 0; i < 4; i++) { const Lt = new THREE.PointLight('#f4f8ff', 4, 4 * U, 1.6); Lt.position.set(0, H - 0.2 * U, -L / 2 + 1.2 * U + i * 2.2 * U); g.add(Lt); g.add(mesh(rbox(0.3 * U, 0.02 * U, 1.2 * U, 0.01 * U), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1 }), { pos: [0, H - 0.01 * U, -L / 2 + 1.2 * U + i * 2.2 * U], shadow: false })); }
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 5 * U, sunDir: V(1, 0.8, 0.2) }),
    cams: camsOf({ allee: [[0, 1.6, 4.3], [0, 1.0, -3], 54], siege: [[0.05, 1.5, -0.35], [-0.69, 1.0, 0.45], 50], fenetre: [[0.5, 1.35, 1.1], [-1.4, 1.3, 0.6], 50] }),
    spots: spotsOf({ siege_g: [-0.69, 0.5, 0.45], siege_d: [0.69, 0.5, 0.45], allee: [0, 0, -1.4] }),
    parts: { vue: vt },
  };
}

// ================================================================== B5 — Bureau : open space + salle de réunion vitrée (entretien, tableau de projet)
export function openSpace({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 10 * U, D = 8 * U, H = 2.9 * U;
  room(g, { W, D, H, wall: '#eceae6', floor: '#7d7a76' });
  const sky = skylinePlane(20 * U, 6 * U, mode === 'nuit'); sky.position.set(0, 2 * U, -D / 2 - 6 * U); g.add(sky);
  const back = g.children.find((c) => c.position.z === -D / 2 && c.geometry.type === 'PlaneGeometry'); back.material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.06 });
  for (let i = 0; i <= 8; i++) g.add(mesh(rbox(0.08 * U, H, 0.1 * U, 0.01 * U), std('#2a2a2c'), { pos: [-W / 2 + i * W / 8, H / 2, -D / 2] }));
  // îlots de bureaux (2 x 4 postes)
  let seed = 1;
  for (const cx of [-2.4, 1.0]) for (const cz of [-1.2, 1.2]) {
    const isl = new THREE.Group(); isl.position.set(cx * U, 0, cz * U); g.add(isl);
    isl.add(mesh(rbox(2.6 * U, 0.04 * U, 1.5 * U, 0.01 * U), std('#f4f2ee', { roughness: 0.4 }), { pos: [0, 0.74 * U, 0] }));
    isl.add(mesh(rbox(2.6 * U, 0.35 * U, 0.04 * U, 0.01 * U), fabricM('#7a9a8a'), { pos: [0, 0.94 * U, 0] }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      isl.add(mesh(rbox(0.05 * U, 0.74 * U, 1.4 * U, 0.01 * U), std('#d8d6d2'), { pos: [sx * 1.25 * U, 0.37 * U, 0] }));
      const mo = monitor(seed++); mo.position.set(sx * 0.62 * U, 0.76 * U, sz * 0.4 * U); mo.rotation.y = sz > 0 ? 0 : Math.PI; isl.add(mo);
      const ch = seat({ color: '#2a2a30', wood: '#2a2a30' }); ch.position.set(sx * 0.62 * U, 0, sz * 1.05 * U); ch.rotation.y = sz > 0 ? Math.PI : 0; isl.add(ch);
      if ((seed + sx) % 3 === 0) { const m = mug(['#e86a6a', '#f4c842', '#7aa0c8'][seed % 3]); m.position.set(sx * 0.95 * U, 0.76 * U, sz * 0.35 * U); isl.add(m); }
    }
  }
  // salle vitrée (à droite) : table d'entretien + tableau de projet en post-it (couleurs, sans texte)
  const gx = W / 2 - 1.6 * U;
  g.add(mesh(new THREE.PlaneGeometry(D * 0.6, H), new THREE.MeshPhysicalMaterial({ color: '#dfefff', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide }), { pos: [gx - 1.6 * U, H / 2, -D * 0.2], rot: [0, Math.PI / 2, 0], shadow: false }));
  g.add(mesh(rbox(0.06 * U, H, 0.06 * U, 0.01 * U), std('#2a2a2c'), { pos: [gx - 1.6 * U, H / 2, -D * 0.2 + D * 0.3] }));
  const tb = table(1.4 * U, 0.8 * U, { top: '#ffffff', leg: '#2a2a2c' }); tb.position.set(gx, 0, -1.2 * U); g.add(tb);
  for (const sz of [-1, 1]) { const c = seat({ color: '#d9a64a', wood: '#2a2a2c' }); c.position.set(gx, 0, -1.2 * U + sz * 0.65 * U); c.rotation.y = sz > 0 ? Math.PI : 0; g.add(c); }
  const board = new THREE.Group(); board.position.set(W / 2 - 0.05 * U, 1.5 * U, -1.2 * U); board.rotation.y = -Math.PI / 2; g.add(board);
  board.add(mesh(rbox(2.0 * U, 1.2 * U, 0.04 * U, 0.01 * U), std('#fbfbf8', { roughness: 0.3 })));
  const r = rng(21), notes = [];
  for (let c = 0; c < 4; c++) { board.add(mesh(rbox(0.01 * U, 1.0 * U, 0.01 * U, 0.003 * U), std('#9a9a9a'), { pos: [-0.75 * U + c * 0.5 * U + 0.25 * U, 0, 0.025 * U] })); for (let k = 0; k < 4; k++) if (r() > 0.25) { const n = mesh(rbox(0.16 * U, 0.16 * U, 0.008 * U, 0.002 * U), std(['#f6e27a', '#f2a7b8', '#9ad0e8', '#b8e09a'][Math.floor(r() * 4)], { roughness: 0.9 }), { pos: [-0.75 * U + c * 0.5 * U + (r() - 0.5) * 0.06 * U, 0.35 * U - k * 0.24 * U, 0.03 * U], rot: [0, 0, (r() - 0.5) * 0.12] }); board.add(n); notes.push(n); } }
  for (const [x, z, sd] of [[-W / 2 + 0.6, 3.2, 41], [-0.7, -3.3, 42], [W / 2 - 3.8, 3.3, 43]]) { const p = planter(sd); p.scale.setScalar(0.7); p.position.set(x * U, 0, z * U); g.add(p); }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const Lt = new THREE.PointLight('#fff4e8', 6, 7 * U, 1.6); Lt.position.set(-3 * U + i * 3 * U, H - 0.3 * U, -1.5 * U + k * 3 * U); g.add(Lt); g.add(mesh(rbox(1.2 * U, 0.03 * U, 0.3 * U, 0.01 * U), std('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), { pos: [-3 * U + i * 3 * U, H - 0.02 * U, -1.5 * U + k * 3 * U], shadow: false })); }
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, mode, { center: V(0, U, 0), size: 6 * U, sunDir: V(-0.3, 0.7, -1) }),
    cams: camsOf({ large: [[-1.2, 2.4, 6.0], [0, 1.0, -1.0], 54], poste: [[-0.9, 1.6, 3.7], [0.38, 1.1, 2.0], 44], entretien: [[gx / U - 1.2, 1.5, 0.9], [gx / U + 0.2, 1.0, -1.5], 48], tableau: [[gx / U - 0.6, 1.55, 0.6], [W / 2 / U, 1.5, -1.2], 46] }),
    spots: spotsOf({ poste: [0.38, 0, 2.25], equipe: [-2.2, 0, 3.0], entretien_a: [gx / U, 0, -1.85], entretien_b: [gx / U, 0, -0.55], tableau: [W / 2 / U - 0.9, 0, -0.5] }),
    parts: { notes },
  };
}

// ================================================================== B6 — Terrasse de soirée sur un toit
export function terrasse() {
  const g = new THREE.Group(); const W = 9 * U, D = 7 * U;
  g.add(mesh(new THREE.PlaneGeometry(W + 6 * U, D + 6 * U), mat(withRepeat(planks('#7a5a40'), [5, 5]), { roughness: 0.7 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0, 2 * U] }));
  const fr = std('#1e1e22', { metalness: 0.5, roughness: 0.4 });
  g.add(mesh(rbox(W, 0.05 * U, 0.05 * U, 0.01 * U), fr, { pos: [0, 1.05 * U, -D / 2] }));
  g.add(mesh(new THREE.PlaneGeometry(W, 1.0 * U), new THREE.MeshPhysicalMaterial({ color: '#cfe6ef', transparent: true, opacity: 0.15, side: THREE.DoubleSide }), { pos: [0, 0.52 * U, -D / 2], shadow: false }));
  const sky = skylinePlane(30 * U, 10 * U, true); sky.position.set(0, 2.5 * U, -D / 2 - 10 * U); g.add(sky);
  for (let i = 0; i < 4; i++) g.add(stringLights(V(-W / 2, 2.8 * U, -D / 2 + i * 2 * U), V(W / 2, 2.8 * U, -D / 2 + i * 2 * U + 0.5 * U), { sag: 0.5 * U, n: 22, color: '#ffd27a', bulb: 0.05 * U }));
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.04 * U, 0.04 * U, 2.9 * U, 8), fr, { pos: [sx * W / 2, 1.45 * U, -D / 2 + i * 2 * U] }));
  // canapés lounge + table basse, mange-debout, plantes, lanternes
  const lounge = (x, z, ry) => { const s = new THREE.Group(); s.position.set(x * U, 0, z * U); s.rotation.y = ry; g.add(s); const m = fabricM('#e8dcc4'); s.add(mesh(rbox(1.8 * U, 0.38 * U, 0.8 * U, 0.06 * U), std('#6a4a34'), { pos: [0, 0.19 * U, 0] })); s.add(mesh(rbox(1.75 * U, 0.14 * U, 0.75 * U, 0.06 * U), m, { pos: [0, 0.45 * U, 0] })); s.add(mesh(rbox(1.75 * U, 0.45 * U, 0.16 * U, 0.06 * U), m, { pos: [0, 0.7 * U, -0.33 * U] })); s.add(mesh(rbox(0.4 * U, 0.38 * U, 0.12 * U, 0.06 * U), fabricM('#c8643a'), { pos: [0.5 * U, 0.68 * U, -0.2 * U], rot: [0.2, 0, 0.1] })); };
  lounge(-2.4, -1.4, 0.3); lounge(-0.6, -2.3, 0);
  g.add(mesh(rbox(1.0 * U, 0.35 * U, 0.6 * U, 0.03 * U), std('#6a4a34'), { pos: [-1.4 * U, 0.18 * U, -1.0 * U] }));
  for (const [x, z] of [[1.6, -1.0], [2.8, 0.6]]) { const t = new THREE.Group(); t.position.set(x * U, 0, z * U); g.add(t); t.add(mesh(new THREE.CylinderGeometry(0.3 * U, 0.3 * U, 0.04 * U, 24), std('#2a2a2c'), { pos: [0, 1.05 * U, 0] })); t.add(mesh(new THREE.CylinderGeometry(0.03 * U, 0.03 * U, 1.05 * U, 8), fr, { pos: [0, 0.52 * U, 0] })); t.add(mesh(new THREE.CylinderGeometry(0.03 * U, 0.025 * U, 0.12 * U, 12), std('#f4c842', { transparent: true, opacity: 0.85, roughness: 0.1 }), { pos: [0.1 * U, 1.13 * U, 0] })); }
  for (const [x, z, sd] of [[-W / 2 / U + 0.6, -D / 2 / U + 0.6, 51], [W / 2 / U - 0.6, -D / 2 / U + 0.6, 52], [W / 2 / U - 0.6, 1.5, 53]]) { const p = planter(sd); p.scale.setScalar(0.8); p.position.set(x * U, 0, z * U); g.add(p); }
  for (const [x, z] of [[-1.4, -1.0], [1.6, -1.0]]) { const lt = new THREE.PointLight('#ffb36a', 8, 4 * U, 1.6); lt.position.set(x * U, 1.4 * U, z * U); g.add(lt); }
  const fill = new THREE.PointLight('#ffcf8a', 14, 10 * U, 1.5); fill.position.set(0, 2.6 * U, 0.5 * U); g.add(fill);
  return {
    group: g, light: (sc, rr) => interiorLight(sc, rr, 'nuit', { center: V(0, U, 0), size: 6 * U, sunDir: V(0.4, 0.8, -1) }),
    cams: camsOf({ large: [[1.5, 2.3, 5.5], [-0.6, 1.0, -2.0], 54], lounge: [[0.2, 1.35, 0.6], [-1.6, 0.8, -1.6], 48], rambarde: [[1.0, 1.6, -0.4], [-0.5, 1.2, -6], 52] }),
    spots: spotsOf({ lounge: [-0.6, 0.45, -2.1], debout: [1.6, 0, -0.4], rambarde: [0.2, 0, -3.0], groupe: [2.6, 0, 1.2] }),
  };
}

export const DECORS_EP02 = {
  B5n: () => openSpace({ mode: 'nuit' }), A2s: () => appartSejour({ mode: 'soir' }), B3j: () => amphi({ examen: true }),
  A1: () => appartChambre({ mode: 'nuit' }), A1j: () => appartChambre({ mode: 'jour' }),
  A2: () => appartSejour({ mode: 'jour' }), A2v: () => appartSejour({ mode: 'jour', vide: true }), A2n: () => appartSejour({ mode: 'soir' }),
  B1: () => chambreAdo({ mode: 'jour' }), B1n: () => chambreAdo({ mode: 'nuit' }),
  B2: () => cuisineMere({ mode: 'jour' }), B2n: () => cuisineMere({ mode: 'nuit' }),
  B3: () => amphi(), B3e: () => amphi({ examen: true }), B4: bus,
  B5: () => openSpace({ mode: 'jour' }), B6: terrasse,
};

// Briques partagées avec les décors des épisodes suivants.
export { room, lamp, seat, table, monitor, mug, camsOf, spotsOf, skylinePlane, fabricM, mat, withRepeat, cardboardBox };
