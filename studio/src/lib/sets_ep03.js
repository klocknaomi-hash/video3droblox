// Décors de l'épisode 03 « Les parents à l'essai » (réutilisables).
// Même contrat : { group, light(scene, renderer), cams, spots, parts }.
//   C1 Bureau des Familles · C2 maison parfaite (extérieur, cuisine, séjour, chambre de Noé, chambre des parents)
//   mode 'jour' | 'nuit' (nuit d'orage : pluie à la fenêtre, parts.eclair.set(k) pour l'éclair)
import * as THREE from 'three';
import { rbox, mesh, std, SILVER, GOLD } from './body.js';
import { plaster, grass, skyTexture } from './surfaces.js';
import { rng, canvas } from './textures.js';
import { U, windowUnit, planter, tree, lightRig } from './sets.js';
import { interiorLight, room, lamp, seat, table, monitor, mug, camsOf, spotsOf, skylinePlane, fabricM, mat, withRepeat } from './sets_ep02.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const glass = (o = 0.1, c = '#ffffff') => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: 0.05 });

// ------------------------------------------------------------------ orage
// Pluie : traits clairs derrière une vitre ; éclair : flash bleuté (lumière + fond émissif).
function rainSheet(w, h, seed = 1) {
  const c = canvas(256, 512), x = c.getContext('2d'), r = rng(seed);
  x.clearRect(0, 0, 256, 512); x.strokeStyle = 'rgba(200,215,255,0.55)'; x.lineWidth = 1.4;
  for (let i = 0; i < 140; i++) { const px = r() * 256, py = r() * 512, l = 18 + r() * 30; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 3, py + l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / (2 * U), h / (3 * U));
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
}
function storm(g, { pos, target, w = 3 * U, h = 2.5 * U, rainPos }) {
  const rain = rainSheet(w, h); rain.position.copy(rainPos); g.add(rain);
  const flash = new THREE.SpotLight('#cfe0ff', 0, 14 * U, 0.9, 0.6, 1.2); flash.position.copy(pos); flash.target.position.copy(target); g.add(flash, flash.target);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(w * 3, h * 2.5), new THREE.MeshBasicMaterial({ color: '#0c1224', toneMapped: false }));
  sky.position.copy(rainPos).add(V(0, 0, -1.5 * U)); g.add(sky);
  const set = (k) => { flash.intensity = 260 * k; sky.material.color.set('#0c1224').lerp(new THREE.Color('#c8d8ff'), k); };
  set(0);
  return { set, rain };
}

// ================================================================== C1 — Bureau des Familles
// Grand hall coloré : guichets (dame au centre), bornes tactiles, files d'enfants, rangées de chaises. Aucun texte.
export function bureauFamilles() {
  const g = new THREE.Group(); const W = 10 * U, D = 8 * U, H = 4 * U;
  room(g, { W, D, H, wall: '#f4efe6', floor: '#d9cbb4' });
  // sol : grands carreaux clairs et bandes colorées (chemins vers les guichets)
  g.add(mesh(new THREE.PlaneGeometry(W, D), std('#ece6dc', { roughness: 0.35 }), { pos: [0, 0.004, 0], rot: [-Math.PI / 2, 0, 0] }));
  ['#f2a65a', '#6cc3b5', '#e87a9a'].forEach((c, i) => g.add(mesh(new THREE.PlaneGeometry(0.5 * U, D * 0.7), std(c, { roughness: 0.5 }), { pos: [(-2.6 + i * 2.6) * U, 0.008, 0.6 * U], rot: [-Math.PI / 2, 0, 0], shadow: false })));
  // mur du fond : grandes formes colorées (maison, cœur, soleil) en relief, sans texte
  const deco = new THREE.Group(); deco.position.set(0, 2.9 * U, -D / 2 + 0.05 * U); g.add(deco);
  const houseShape = new THREE.Shape(); houseShape.moveTo(-0.6, 0); houseShape.lineTo(0.6, 0); houseShape.lineTo(0.6, 0.7); houseShape.lineTo(0, 1.2); houseShape.lineTo(-0.6, 0.7); houseShape.closePath();
  const ex = (s, c, x, y, sc) => deco.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), std(c, { roughness: 0.5 }), { pos: [x * U, y * U, 0], scale: [sc * U, sc * U, U] }));
  const heart = new THREE.Shape(); heart.moveTo(0, 0.25); heart.bezierCurveTo(0, 0.5, -0.5, 0.55, -0.5, 0.2); heart.bezierCurveTo(-0.5, -0.1, 0, -0.3, 0, -0.5); heart.bezierCurveTo(0, -0.3, 0.5, -0.1, 0.5, 0.2); heart.bezierCurveTo(0.5, 0.55, 0, 0.5, 0, 0.25);
  ex(houseShape, '#f2a65a', -1.6, -0.6, 0.9); ex(heart, '#e87a9a', 0, -0.2, 1.0); ex(houseShape, '#6cc3b5', 1.6, -0.6, 0.9);
  for (let i = 0; i < 3; i++) deco.add(mesh(new THREE.CircleGeometry(0.22 * U, 32), std(['#f4c842', '#9ac8f0', '#b8e08a'][i]), { pos: [(-3.6 + i * 0.6) * U, 0.5 * U - i * 0.25 * U, 0.02 * U] }));
  // guichets : comptoir arrondi avec 3 postes (vitre, écran), la dame au centre
  const desk = new THREE.Group(); desk.position.set(0, 0, -D / 2 + 1.5 * U); g.add(desk);
  const wood = std('#e2c89e', { roughness: 0.45 }), white = std('#fbf9f5', { roughness: 0.3 });
  for (let i = -1; i <= 1; i++) {
    const p = new THREE.Group(); p.position.set(i * 2.6 * U, 0, 0); desk.add(p);
    p.add(mesh(rbox(2.2 * U, 1.05 * U, 0.7 * U, 0.12 * U), white, { pos: [0, 0.52 * U, 0] }));
    p.add(mesh(rbox(2.3 * U, 0.06 * U, 0.85 * U, 0.03 * U), wood, { pos: [0, 1.08 * U, 0.05 * U] }));
    p.add(mesh(rbox(2.0 * U, 0.16 * U, 0.04 * U, 0.02 * U), std(['#f2a65a', '#6cc3b5', '#e87a9a'][i + 1], { roughness: 0.5 }), { pos: [0, 0.82 * U, 0.37 * U] }));
    p.add(mesh(new THREE.PlaneGeometry(1.6 * U, 0.7 * U), glass(0.12, '#e8f4ff'), { pos: [0, 1.5 * U, 0.3 * U], shadow: false }));
    const m = monitor(30 + i); m.position.set(0.5 * U, 1.1 * U, -0.15 * U); m.rotation.y = Math.PI; p.add(m);
    const ch = seat({ color: '#5a6a80', wood: '#2a2a2c' }); ch.position.set(0, 0, -0.75 * U); ch.rotation.y = 0; p.add(ch);
  }
  // tampon + encreur sur le guichet central, plantes aux extrémités
  const tampon = new THREE.Group(); tampon.position.set(-0.55 * U, 1.11 * U, 0.15 * U); desk.add(tampon);
  tampon.add(mesh(rbox(0.22 * U, 0.04 * U, 0.16 * U, 0.01 * U), std('#c84a3a', { roughness: 0.5 }), { pos: [0, 0.02 * U, 0] }));
  tampon.add(mesh(new THREE.CylinderGeometry(0.035 * U, 0.05 * U, 0.12 * U, 16), std('#6a4a34', { roughness: 0.4 }), { pos: [0.3 * U, 0.06 * U, 0] }));
  tampon.add(mesh(new THREE.SphereGeometry(0.05 * U, 16, 12), std('#6a4a34', { roughness: 0.4 }), { pos: [0.3 * U, 0.14 * U, 0] }));
  for (const sx of [-1, 1]) { const pl = planter(40 + sx); pl.scale.setScalar(0.9); pl.position.set(sx * (W / 2 - 0.7 * U), 0, -D / 2 + 1.0 * U); g.add(pl); }
  // bornes tactiles (gauche) : écran clair incliné
  for (let i = 0; i < 2; i++) {
    const b = new THREE.Group(); b.position.set(-W / 2 + 1.0 * U, 0, -0.4 * U + i * 1.5 * U); b.rotation.y = Math.PI / 2; g.add(b);
    b.add(mesh(rbox(0.55 * U, 1.3 * U, 0.3 * U, 0.08 * U), white, { pos: [0, 0.65 * U, 0] }));
    b.add(mesh(rbox(0.5 * U, 0.34 * U, 0.04 * U, 0.02 * U), std('#141416'), { pos: [0, 1.3 * U, 0.12 * U], rot: [-0.4, 0, 0] }));
    b.add(mesh(new THREE.PlaneGeometry(0.44 * U, 0.28 * U), new THREE.MeshBasicMaterial({ color: '#bfe8ff', toneMapped: false }), { pos: [0, 1.31 * U, 0.146 * U], rot: [-0.4, 0, 0], shadow: false }));
    b.add(mesh(new THREE.CircleGeometry(0.06 * U, 24), new THREE.MeshBasicMaterial({ color: '#e87a9a', toneMapped: false }), { pos: [0, 1.32 * U, 0.15 * U], rot: [-0.4, 0, 0], shadow: false }));
  }
  // rangées de chaises (droite) : chaises coque colorées sur une barre
  const cols = ['#f2a65a', '#6cc3b5', '#e87a9a', '#f4c842', '#9ac8f0'];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
    const c = seat({ color: cols[(i + row) % 5], wood: '#9a9a9e', h: 0.44 }); c.position.set(W / 2 - 3.6 * U + i * 0.55 * U, 0, 0.6 * U + row * 1.3 * U); c.rotation.y = Math.PI; g.add(c);
  }
  // suspensions rondes
  for (let i = -1; i <= 1; i++) {
    const p = new THREE.Group(); p.position.set(i * 2.6 * U, H, -D / 2 + 1.6 * U); g.add(p);
    p.add(mesh(new THREE.CylinderGeometry(0.005 * U, 0.005 * U, 0.8 * U, 6), std('#333'), { pos: [0, -0.4 * U, 0] }));
    p.add(mesh(new THREE.SphereGeometry(0.28 * U, 24, 16), std('#fff6e4', { emissive: '#ffe2b0', emissiveIntensity: 1.2 }), { pos: [0, -0.95 * U, 0], shadow: false }));
  }
  const ceil = new THREE.PointLight('#fff2dc', 22, 14 * U, 1.5); ceil.position.set(0, H - 0.6 * U, 0); g.add(ceil);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 6 * U, sunDir: V(0.4, 0.8, 0.6) }),
    cams: camsOf({
      large: [[1.6, 2.6, 4.6], [0, 1.1, -2.6], 60],
      guichet: [[0.4, 1.35, -0.6], [0, 1.4, -3.0], 44],      // face à la dame, par-dessus le comptoir
      contrechamp: [[-0.2, 1.75, -3.5], [0.1, 0.9, -0.6], 46], // depuis la dame vers Noé et ses parents
      file: [[3.6, 1.2, 3.0], [0.5, 0.8, -0.5], 50],
    }),
    spots: spotsOf({ dame: [0, 0, -3.25], noe: [0.15, 0, -1.6], parentA: [-0.9, 0, -1.25], parentB: [1.15, 0, -1.25], file: [-2.6, 0, 0.2], chaises: [2.2, 0.45, 0.6] }),
    parts: { tampon },
  };
}

// ================================================================== C2 — maison parfaite
// Blanc, bois clair, grandes baies, touches pastel. Tout est un peu trop net.
const P = { blanc: '#f7f5f1', bois: '#d9bf98', gris: '#c9c6c0', sauge: '#b9cbb5', lilas: '#cdbfe2', ciel: '#bcd6ec' };

export function maisonExterieur({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const nuit = mode === 'nuit';
  g.add(mesh(new THREE.PlaneGeometry(60 * U, 60 * U), mat(withRepeat(grass('#86b85a'), [20, 20]), { roughness: 0.9 }), { rot: [-Math.PI / 2, 0, 0] }));
  // allée dallée
  for (let i = 0; i < 7; i++) g.add(mesh(rbox(1.3 * U, 0.04 * U, 0.6 * U, 0.02 * U), std('#e4ded2', { roughness: 0.7 }), { pos: [0, 0.02 * U, 6.5 * U - i * 0.85 * U] }));
  // corps de maison : deux volumes blancs décalés, toit plat, baies
  const white = std(P.blanc, { roughness: 0.6 }), wood = std(P.bois, { roughness: 0.6 });
  const house = new THREE.Group(); g.add(house);
  house.add(mesh(rbox(9 * U, 3.2 * U, 6 * U, 0.05 * U), white, { pos: [0, 1.6 * U, -3 * U] }));
  house.add(mesh(rbox(5.5 * U, 2.8 * U, 5.5 * U, 0.05 * U), white, { pos: [1.6 * U, 4.6 * U, -3.3 * U] }));
  house.add(mesh(rbox(9.3 * U, 0.15 * U, 6.3 * U, 0.03 * U), std('#4a4a4e'), { pos: [0, 3.25 * U, -3 * U] }));
  house.add(mesh(rbox(5.8 * U, 0.15 * U, 5.8 * U, 0.03 * U), std('#4a4a4e'), { pos: [1.6 * U, 6.05 * U, -3.3 * U] }));
  house.add(mesh(rbox(2.4 * U, 3.0 * U, 0.1 * U, 0.02 * U), wood, { pos: [-1.2 * U, 1.5 * U, 0.02 * U] })); // bardage bois autour de la porte
  // porte d'entrée + auvent
  house.add(mesh(rbox(1.1 * U, 2.2 * U, 0.1 * U, 0.02 * U), std('#3a3a3e', { roughness: 0.4 }), { pos: [-1.2 * U, 1.1 * U, 0.08 * U] }));
  house.add(mesh(rbox(0.05 * U, 0.6 * U, 0.06 * U, 0.02 * U), GOLD(), { pos: [-0.8 * U, 1.1 * U, 0.16 * U] }));
  house.add(mesh(rbox(2.2 * U, 0.1 * U, 1.2 * U, 0.02 * U), white, { pos: [-1.2 * U, 2.6 * U, 0.6 * U] }));
  // baies (rez et étage) : lumière chaude la nuit
  const winM = std(nuit ? '#ffcf8a' : '#cfe3ef', { roughness: 0.1, emissive: nuit ? '#ffb860' : '#000000', emissiveIntensity: nuit ? 1.1 : 0, metalness: nuit ? 0 : 0.2 });
  const frame = std('#2a2a2c', { roughness: 0.4, metalness: 0.4 });
  [[2.4, 1.5, 0, 3.6, 2.2], [1.6, 4.6, -0.5, 4.2, 1.8]].forEach(([x, y, z, w, h]) => {
    house.add(mesh(rbox(w, h, 0.06 * U, 0.01 * U), winM, { pos: [x * U, y * U, z * U + 0.04 * U] }));
    house.add(mesh(rbox(w + 0.1 * U, h + 0.1 * U, 0.04 * U, 0.01 * U), frame, { pos: [x * U, y * U, z * U + 0.01 * U] }));
    for (let k = 1; k < 3; k++) house.add(mesh(rbox(0.05 * U, h, 0.08 * U, 0.01 * U), frame, { pos: [x * U - w / 2 + (k * w) / 3, y * U, z * U + 0.06 * U] }));
  });
  // garage (droite)
  house.add(mesh(rbox(3.2 * U, 2.6 * U, 6 * U, 0.05 * U), white, { pos: [6.2 * U, 1.3 * U, -3 * U] }));
  const garage = new THREE.Group(); garage.position.set(6.2 * U, 0, 0.04 * U); house.add(garage);
  for (let k = 0; k < 6; k++) garage.add(mesh(rbox(2.6 * U, 0.34 * U, 0.06 * U, 0.02 * U), std('#e8e4dc', { roughness: 0.5 }), { pos: [0, 0.2 * U + k * 0.36 * U, 0] }));
  // haie, arbres, buissons taillés en boule, boîte aux lettres
  for (let i = 0; i < 12; i++) g.add(mesh(rbox(1.0 * U, 0.9 * U, 0.7 * U, 0.2 * U), std('#4e8a3c', { roughness: 0.9 }), { pos: [(-8 + i * 1.0 + (i > 6 ? 2 : 0)) * U, 0.45 * U, 7.4 * U] }));
  for (const [x, z] of [[-2.6, 0.9], [0.2, 0.9], [-4.4, 0.9]]) g.add(mesh(new THREE.SphereGeometry(0.45 * U, 20, 14), std('#5a9a46', { roughness: 0.85 }), { pos: [x * U, 0.42 * U, z * U] }));
  for (const [x, z, s] of [[-7, -1, 2], [9.5, 1.5, 3]]) { const t = tree({ h: 5 * U, r: 2 * U, seed: s }); t.position.set(x * U, 0, z * U); g.add(t); }
  const bal = new THREE.Group(); bal.position.set(1.1 * U, 0, 6.9 * U); g.add(bal);
  bal.add(mesh(rbox(0.08 * U, 1.0 * U, 0.08 * U, 0.02 * U), std('#2a2a2c'), { pos: [0, 0.5 * U, 0] }));
  bal.add(mesh(rbox(0.4 * U, 0.3 * U, 0.5 * U, 0.06 * U), std('#f7f5f1'), { pos: [0, 1.1 * U, 0] }));
  // lampes de jardin (allumées la nuit)
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const lx = sx * 0.95 * U, lz = (6.2 - i * 2) * U;
    g.add(mesh(new THREE.CylinderGeometry(0.05 * U, 0.06 * U, 0.5 * U, 10), std('#2a2a2c'), { pos: [lx, 0.25 * U, lz] }));
    g.add(mesh(new THREE.CylinderGeometry(0.08 * U, 0.08 * U, 0.12 * U, 12), std('#fff2d8', { emissive: '#ffd08a', emissiveIntensity: nuit ? 2 : 0.2 }), { pos: [lx, 0.55 * U, lz], shadow: false }));
    if (nuit) { const l = new THREE.PointLight('#ffcf8a', 6, 3 * U, 1.8); l.position.set(lx, 0.7 * U, lz); g.add(l); }
  }
  const parts = {};
  if (nuit) {
    const rain = rainSheet(30 * U, 14 * U, 5); rain.position.set(0, 5 * U, 4 * U); g.add(rain);
    const flash = new THREE.DirectionalLight('#cfe0ff', 0); flash.position.set(-10 * U, 20 * U, 10 * U); g.add(flash);
    parts.eclair = { set: (k) => { flash.intensity = 6 * k; } };
  }
  return {
    group: g,
    light: (sc, rr) => {
      const L = lightRig(sc, rr, nuit ? 'fete' : 'jour', { size: 14 * U, center: V(0, 0, 0) });
      if (nuit) { sc.background = skyTexture('#05070f', '#141c33', '#24304e'); L.sun.intensity = 0.25; L.sun.color.set('#7f96d0'); L.hemi.intensity = 0.35; L.hemi.color.set('#4a5a8a'); sc.fog = new THREE.Fog('#141c33', 20 * U, 60 * U); }
    },
    cams: camsOf({
      large: [[3.5, 2.6, 13.0], [0.8, 2.4, -2.0], 50],
      allee: [[0.4, 1.0, 8.0], [-0.6, 1.1, 1.5], 46],
      contreplongee: [[-0.4, 0.4, 3.6], [-0.6, 3.6, -1.0], 60],
      garage: [[4.6, 1.2, 4.2], [6.2, 0.9, 0.2], 50],
    }),
    spots: spotsOf({ porte: [-1.2, 0, 1.0], allee: [0, 0, 4.0], allee_loin: [0, 0, 6.0], garage: [6.2, 0, 1.4] }),
    parts,
  };
}

// Cuisine design : îlot blanc en marbre, tabourets, crédence vert sauge, verrière sur le jardin.
export function maisonCuisine({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 6 * U, D = 5 * U, H = 2.8 * U; const nuit = mode === 'nuit';
  room(g, { W, D, H, wall: P.blanc, floor: '#d8c4a4' });
  const white = std('#fbfaf7', { roughness: 0.25 }), marble = std('#f3f1ee', { roughness: 0.15, clearcoat: 1 });
  // meubles bas + hauts (fond)
  g.add(mesh(rbox(4.4 * U, 0.88 * U, 0.62 * U, 0.02 * U), white, { pos: [-0.6 * U, 0.44 * U, -D / 2 + 0.31 * U] }));
  g.add(mesh(rbox(4.46 * U, 0.05 * U, 0.66 * U, 0.01 * U), marble, { pos: [-0.6 * U, 0.9 * U, -D / 2 + 0.33 * U] }));
  g.add(mesh(new THREE.PlaneGeometry(4.4 * U, 0.6 * U), std(P.sauge, { roughness: 0.3 }), { pos: [-0.6 * U, 1.22 * U, -D / 2 + 0.01 * U] })); // crédence
  for (let i = 0; i < 7; i++) g.add(mesh(rbox(0.6 * U, 0.75 * U, 0.34 * U, 0.01 * U), white, { pos: [-2.4 * U + i * 0.62 * U, 1.95 * U, -D / 2 + 0.17 * U] }));
  for (let i = 0; i < 7; i++) g.add(mesh(rbox(0.3 * U, 0.015 * U, 0.015 * U, 0.005 * U), GOLD(), { pos: [-2.4 * U + i * 0.62 * U, 1.62 * U, -D / 2 + 0.35 * U] }));
  g.add(mesh(rbox(0.8 * U, 1.95 * U, 0.7 * U, 0.03 * U), std('#e8e6e2', { roughness: 0.2, metalness: 0.4 }), { pos: [W / 2 - 0.5 * U, 0.98 * U, -D / 2 + 0.38 * U] })); // frigo inox
  // îlot central + 3 tabourets
  const ilot = new THREE.Group(); ilot.position.set(-0.3 * U, 0, 0.1 * U); g.add(ilot);
  ilot.add(mesh(rbox(2.4 * U, 0.88 * U, 0.95 * U, 0.03 * U), std(P.bois, { roughness: 0.5 }), { pos: [0, 0.44 * U, 0] }));
  ilot.add(mesh(rbox(2.6 * U, 0.06 * U, 1.1 * U, 0.02 * U), marble, { pos: [0, 0.91 * U, 0] }));
  for (let i = -1; i <= 1; i++) {
    const t = new THREE.Group(); t.position.set(i * 0.75 * U, 0, 0.85 * U); ilot.add(t);
    t.add(mesh(new THREE.CylinderGeometry(0.2 * U, 0.2 * U, 0.06 * U, 24), fabricM(P.lilas), { pos: [0, 0.72 * U, 0] }));
    t.add(mesh(new THREE.CylinderGeometry(0.02 * U, 0.02 * U, 0.7 * U, 8), GOLD(), { pos: [0, 0.35 * U, 0] }));
    t.add(mesh(new THREE.TorusGeometry(0.15 * U, 0.012 * U, 6, 24), GOLD(), { pos: [0, 0.3 * U, 0], rot: [Math.PI / 2, 0, 0] }));
  }
  // corbeille de fruits impeccable, 2 suspensions dorées
  const fruits = new THREE.Group(); fruits.position.set(0.7 * U, 0.95 * U, -0.1 * U); ilot.add(fruits);
  fruits.add(mesh(new THREE.SphereGeometry(0.2 * U, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#f7f5f1', { roughness: 0.2, side: THREE.DoubleSide }), { pos: [0, 0.18 * U, 0] }));
  const r = rng(5); for (let i = 0; i < 6; i++) fruits.add(mesh(new THREE.SphereGeometry(0.07 * U, 14, 10), std(['#e8483c', '#f4c842', '#7ab83a'][i % 3], { roughness: 0.35 }), { pos: [(r() - 0.5) * 0.18 * U, 0.08 * U + (i > 3 ? 0.07 * U : 0), (r() - 0.5) * 0.18 * U] }));
  for (const sx of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(-0.3 * U + sx * 0.7 * U, H, 0.1 * U); g.add(p);
    p.add(mesh(new THREE.CylinderGeometry(0.005 * U, 0.005 * U, 0.8 * U, 6), GOLD(), { pos: [0, -0.4 * U, 0] }));
    p.add(mesh(new THREE.SphereGeometry(0.16 * U, 24, 16), std('#fff8ea', { emissive: '#ffe2b0', emissiveIntensity: nuit ? 1.6 : 0.5, transparent: true, opacity: 0.9 }), { pos: [0, -0.9 * U, 0], shadow: false }));
    const l = new THREE.PointLight('#ffdca8', nuit ? 10 : 3, 5 * U, 1.6); l.position.set(0, -1.0 * U, 0); p.add(l);
  }
  // verrière (mur gauche) sur le jardin
  g.children.filter((c) => c.geometry?.type === 'PlaneGeometry' && Math.abs(c.position.x + W / 2) < 0.01).forEach((c) => g.remove(c));
  const fr = std('#1e1e20', { roughness: 0.4, metalness: 0.5 });
  g.add(mesh(new THREE.PlaneGeometry(D, 0.4 * U), mat(withRepeat(plaster(P.blanc), [3, 1])), { pos: [-W / 2, H - 0.2 * U, 0], rot: [0, Math.PI / 2, 0] }));
  for (let i = 0; i <= 4; i++) g.add(mesh(rbox(0.05 * U, H - 0.4 * U, 0.05 * U, 0.01 * U), fr, { pos: [-W / 2, (H - 0.4 * U) / 2, -D / 2 + (i * D) / 4] }));
  for (const y of [1.0, H / U - 0.42]) g.add(mesh(rbox(0.05 * U, 0.05 * U, D, 0.01 * U), fr, { pos: [-W / 2, y * U, 0] }));
  const out = new THREE.Group(); out.position.set(-W / 2 - 4 * U, 0, 0); g.add(out);
  out.add(mesh(new THREE.PlaneGeometry(10 * U, 16 * U), mat(withRepeat(grass('#86b85a'), [4, 6])), { rot: [-Math.PI / 2, 0, 0], pos: [1 * U, -0.01, 0] }));
  for (const [z, s] of [[-3, 6], [2.5, 7]]) { const t = tree({ h: 4 * U, r: 1.6 * U, seed: s }); t.position.set(-1 * U, 0, z * U); out.add(t); }
  out.add(mesh(new THREE.PlaneGeometry(0.1, 0.1), std('#000'))); // ancre
  const parts = {};
  if (nuit) {
    const st = storm(g, { pos: V(-W / 2 - 3 * U, 3 * U, 0), target: V(0, 0, 0), w: D, h: H, rainPos: V(-W / 2 - 0.3 * U, H / 2, 0) });
    st.rain.rotation.y = Math.PI / 2; parts.eclair = st;
    out.visible = false;
  }
  return {
    group: g,
    light: (sc, rr) => { interiorLight(sc, rr, nuit ? 'nuit' : 'jour', { center: V(0, U, 0), size: 4 * U, sunDir: V(-1, 0.7, 0.2) }); if (!nuit) sc.background = new THREE.Color('#dfeaf2'); },
    cams: camsOf({
      large: [[1.8, 1.9, 4.6], [-0.5, 0.95, -1.0], 54],
      ilot: [[-0.3, 1.45, 2.4], [-0.3, 1.0, -0.2], 44],          // Noé au tabouret, parents derrière l'îlot
      parents: [[-0.2, 1.25, 1.3], [-0.4, 1.35, -1.2], 40],
      assiettes: [[0.6, 1.65, 1.1], [0.4, 0.95, 0.0], 30],        // insert sur l'îlot
    }),
    spots: spotsOf({ tabouret: [-0.3, 0.75, 0.95], tabouret_g: [-1.05, 0.75, 0.95], mere: [-0.8, 0, -0.95], pere: [0.4, 0, -0.95], frigo: [2.2, 0, -1.3] }),
    parts,
  };
}

// Séjour : grand canapé crème, très grand écran (jeu vidéo), tapis rond, baie sur le jardin.
function gameScreenTex(seed = 2) { // jeu vidéo coloré sans texte
  const c = canvas(512, 288), x = c.getContext('2d'), r = rng(seed);
  const sky = x.createLinearGradient(0, 0, 0, 288); sky.addColorStop(0, '#6ab0ff'); sky.addColorStop(1, '#c8e8ff'); x.fillStyle = sky; x.fillRect(0, 0, 512, 288);
  x.fillStyle = '#5ac85a'; x.fillRect(0, 220, 512, 68);
  for (let i = 0; i < 6; i++) { x.fillStyle = ['#f4c842', '#e8483c', '#b84ae8'][i % 3]; x.fillRect(40 + i * 80, 150 - r() * 60, 40, 40); }
  x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(60 + i * 130, 50 + r() * 20, 22, 0, 7); x.arc(85 + i * 130, 45 + r() * 20, 26, 0, 7); x.fill(); }
  x.fillStyle = '#e8483c'; x.fillRect(120, 180, 30, 40); x.fillStyle = '#3a8ae8'; x.fillRect(340, 180, 30, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function maisonSejour({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 6.4 * U, D = 5 * U, H = 2.8 * U; const nuit = mode === 'nuit';
  room(g, { W, D, H, wall: P.blanc, floor: '#d8c4a4' });
  // grand écran mural (fond)
  g.add(mesh(rbox(3.2 * U, 0.06 * U, 0.4 * U, 0.02 * U), std(P.bois, { roughness: 0.5 }), { pos: [0, 0.45 * U, -D / 2 + 0.25 * U] }));
  g.add(mesh(rbox(3.0 * U, 0.4 * U, 0.38 * U, 0.02 * U), std('#fbfaf7', { roughness: 0.3 }), { pos: [0, 0.22 * U, -D / 2 + 0.24 * U] }));
  g.add(mesh(rbox(3.0 * U, 1.7 * U, 0.06 * U, 0.02 * U), std('#0c0c0e', { roughness: 0.2 }), { pos: [0, 1.5 * U, -D / 2 + 0.05 * U] }));
  const screenMat = new THREE.MeshBasicMaterial({ map: gameScreenTex(), toneMapped: false });
  const screen = mesh(new THREE.PlaneGeometry(2.9 * U, 1.6 * U), screenMat, { pos: [0, 1.5 * U, -D / 2 + 0.085 * U], shadow: false }); g.add(screen);
  const glow = new THREE.RectAreaLight ? new THREE.PointLight('#a8d0ff', nuit ? 14 : 2, 5 * U, 1.6) : null; glow.position.set(0, 1.4 * U, -D / 2 + 0.8 * U); g.add(glow);
  // canapé d'angle crème + coussins pastel + plaid
  const sofa = new THREE.Group(); sofa.position.set(0, 0, 0.9 * U); g.add(sofa);
  const sm = fabricM('#efe6d8');
  sofa.add(mesh(rbox(3.0 * U, 0.42 * U, 1.0 * U, 0.1 * U), sm, { pos: [0, 0.25 * U, 0] }));
  sofa.add(mesh(rbox(3.0 * U, 0.55 * U, 0.25 * U, 0.1 * U), sm, { pos: [0, 0.62 * U, 0.4 * U] }));
  for (const sx of [-1, 1]) sofa.add(mesh(rbox(0.26 * U, 0.6 * U, 1.0 * U, 0.1 * U), sm, { pos: [sx * 1.4 * U, 0.33 * U, 0] }));
  [P.lilas, P.sauge, P.ciel].forEach((c, i) => sofa.add(mesh(rbox(0.42 * U, 0.4 * U, 0.14 * U, 0.08 * U), fabricM(c), { pos: [(-0.9 + i * 0.9) * U, 0.75 * U, 0.22 * U], rot: [0.18, 0, (i - 1) * 0.12] })));
  // tapis rond + table basse ronde + manettes
  g.add(mesh(new THREE.CylinderGeometry(1.6 * U, 1.6 * U, 0.015 * U, 48), fabricM('#ece4d8'), { pos: [0, 0.008 * U, -0.4 * U] }));
  g.add(mesh(new THREE.CylinderGeometry(0.55 * U, 0.55 * U, 0.05 * U, 40), std(P.bois, { roughness: 0.4 }), { pos: [0, 0.38 * U, -0.3 * U] }));
  g.add(mesh(new THREE.CylinderGeometry(0.08 * U, 0.12 * U, 0.36 * U, 16), GOLD(), { pos: [0, 0.18 * U, -0.3 * U] }));
  const manettes = new THREE.Group(); manettes.position.set(0, 0.41 * U, -0.3 * U); g.add(manettes);
  for (const sx of [-1, 1]) {
    const m = new THREE.Group(); m.position.set(sx * 0.18 * U, 0, 0); m.rotation.y = sx * 0.3; manettes.add(m);
    m.add(mesh(rbox(0.2 * U, 0.04 * U, 0.1 * U, 0.03 * U), std(sx < 0 ? '#e8483c' : '#3a8ae8', { roughness: 0.4 }), { pos: [0, 0.02 * U, 0] }));
    for (const gx of [-1, 1]) m.add(mesh(new THREE.SphereGeometry(0.035 * U, 12, 8), std(sx < 0 ? '#e8483c' : '#3a8ae8', { roughness: 0.4 }), { pos: [gx * 0.09 * U, 0.015 * U, 0.04 * U] }));
  }
  // baie (mur droit) + plantes + lampadaire arc
  const fr = std('#1e1e20', { roughness: 0.4, metalness: 0.5 });
  const baie = new THREE.Group(); baie.position.set(W / 2 - 0.02, 0, 0); g.add(baie);
  baie.add(mesh(new THREE.PlaneGeometry(3.6 * U, 2.3 * U), std(nuit ? '#0c1224' : '#d8ecff', { emissive: nuit ? '#0c1224' : '#cfe6ff', emissiveIntensity: nuit ? 0.2 : 0.7 }), { pos: [-0.01, 1.2 * U, 0], rot: [0, -Math.PI / 2, 0] }));
  for (let i = 0; i <= 3; i++) baie.add(mesh(rbox(0.06 * U, 2.3 * U, 0.06 * U, 0.01 * U), fr, { pos: [-0.03, 1.2 * U, -1.8 * U + i * 1.2 * U] }));
  for (const sz of [-1, 1]) { const pl = planter(50 + sz); pl.scale.setScalar(0.6); pl.position.set(W / 2 - 0.5 * U, 0, sz * 2.1 * U); g.add(pl); }
  const fl = lamp({ h: 1.6 * U, shade: 0.4 * U, on: nuit, power: 16, floor: true }); fl.position.set(-W / 2 + 0.6 * U, 0, 1.5 * U); g.add(fl);
  const parts = { ecran: screenMat, manettes };
  if (nuit) { const st = storm(g, { pos: V(W / 2 + 3 * U, 3 * U, 0), target: V(0, 0, 0), w: 3.6 * U, h: 2.3 * U, rainPos: V(W / 2 + 0.3 * U, 1.2 * U, 0) }); st.rain.rotation.y = -Math.PI / 2; parts.eclair = st; }
  const ceil = new THREE.PointLight('#fff0dc', nuit ? 2 : 5, 9 * U, 1.6); ceil.position.set(0, H - 0.4 * U, 0.4 * U); g.add(ceil);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, nuit ? 'nuit' : 'jour', { center: V(0, U, 0), size: 4 * U, sunDir: V(1, 0.7, 0.2) }),
    cams: camsOf({
      large: [[1.8, 1.8, 4.4], [-0.2, 1.0, -1.6], 56],
      dos: [[0.3, 1.5, 2.8], [0, 1.2, -2.4], 50],           // dans le dos du canapé, vers l'écran
      visages: [[-0.4, 1.2, -1.4], [0, 1.0, 0.9], 46],      // depuis l'écran vers les joueurs
    }),
    spots: spotsOf({ canape_g: [-0.75, 0.47, 0.75], canape_c: [0, 0.47, 0.75], canape_d: [0.75, 0.47, 0.75], debout: [1.6, 0, -0.6] }),
    parts,
  };
}

// Chambre de Noé : lit cabane, étoiles phosphorescentes, veilleuse, fenêtre. Version nuit d'orage.
export function chambreNoe({ mode = 'jour' } = {}) {
  const g = new THREE.Group(); const W = 4.4 * U, D = 4.2 * U, H = 2.6 * U; const nuit = mode === 'nuit';
  room(g, { W, D, H, wall: '#e6eef4', floor: '#d8c4a4', accent: '#bcd6ec' });
  // lit cabane (fond gauche)
  const bed = new THREE.Group(); bed.position.set(-0.8 * U, 0, -D / 2 + 1.0 * U); g.add(bed);
  const bw = std('#f2ede4', { roughness: 0.6 });
  bed.add(mesh(rbox(1.2 * U, 0.3 * U, 2.0 * U, 0.04 * U), bw, { pos: [0, 0.2 * U, 0] }));
  bed.add(mesh(rbox(1.1 * U, 0.16 * U, 1.9 * U, 0.06 * U), std('#ffffff', { roughness: 0.95 }), { pos: [0, 0.42 * U, 0] }));
  bed.add(mesh(rbox(1.16 * U, 0.12 * U, 1.3 * U, 0.06 * U), fabricM('#f4c842'), { pos: [0, 0.54 * U, 0.3 * U] })); // couette jaune
  bed.add(mesh(rbox(0.62 * U, 0.16 * U, 0.36 * U, 0.08 * U), fabricM('#ffffff'), { pos: [0, 0.58 * U, -0.7 * U], rot: [-0.2, 0, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bed.add(mesh(rbox(0.07 * U, 1.7 * U, 0.07 * U, 0.02 * U), bw, { pos: [sx * 0.6 * U, 0.85 * U, sz * 1.0 * U] }));
  for (const sz of [-1, 1]) { bed.add(mesh(rbox(0.07 * U, 0.07 * U, 0.95 * U, 0.02 * U), bw, { pos: [0, 2.1 * U, sz * 0.5 * U], rot: [sz * 0.95, 0, 0] })); }
  for (const sx of [-1, 1]) bed.add(mesh(rbox(0.07 * U, 0.07 * U, 2.0 * U, 0.02 * U), bw, { pos: [sx * 0.6 * U, 1.7 * U, 0] }));
  bed.add(mesh(rbox(0.07 * U, 0.07 * U, 2.0 * U, 0.02 * U), bw, { pos: [0, 2.42 * U, 0] }));
  // table de nuit + veilleuse lune + verre d'eau
  const ns = new THREE.Group(); ns.position.set(-0.8 * U + 0.95 * U, 0, -D / 2 + 0.4 * U); g.add(ns);
  ns.add(mesh(rbox(0.5 * U, 0.5 * U, 0.4 * U, 0.04 * U), bw, { pos: [0, 0.25 * U, 0] }));
  const vm = std('#fff4d6', { emissive: '#ffd890', emissiveIntensity: nuit ? 1.6 : 0.3 });
  ns.add(mesh(new THREE.SphereGeometry(0.12 * U, 24, 16), vm, { pos: [0, 0.63 * U, 0], shadow: false }));
  const veilleuse = new THREE.PointLight('#ffd890', nuit ? 3 : 0, 3 * U, 1.8); veilleuse.position.set(0, 0.7 * U, 0.1 * U); ns.add(veilleuse);
  // bureau + dessin punaisé au mur + étoiles au plafond
  const desk = table(1.2 * U, 0.6 * U, { top: '#f2ede4', leg: '#d9bf98' }); desk.position.set(W / 2 - 0.5 * U, 0, -0.4 * U); desk.rotation.y = Math.PI / 2; g.add(desk);
  const ch = seat({ color: '#f4c842', wood: '#d9bf98' }); ch.position.set(W / 2 - 1.05 * U, 0, -0.4 * U); ch.rotation.y = -Math.PI / 2; g.add(ch);
  const starM = std('#fff8c0', { emissive: '#f4f08a', emissiveIntensity: nuit ? 1.2 : 0.1 });
  const sr = rng(9); for (let i = 0; i < 18; i++) g.add(mesh(new THREE.CircleGeometry(0.05 * U, 5), starM, { pos: [(sr() - 0.5) * W * 0.9, H - 0.01, (sr() - 0.5) * D * 0.9], rot: [Math.PI / 2, 0, sr() * 6], shadow: false }));
  // étagère : ballon, voiture, peluche
  const sh = new THREE.Group(); sh.position.set(-W / 2 + 0.2 * U, 1.3 * U, 0.4 * U); g.add(sh);
  sh.add(mesh(rbox(0.3 * U, 0.04 * U, 1.2 * U, 0.01 * U), std('#d9bf98')));
  sh.add(mesh(new THREE.SphereGeometry(0.14 * U, 20, 14), std('#e8483c', { roughness: 0.5 }), { pos: [0, 0.16 * U, -0.35 * U] }));
  sh.add(mesh(rbox(0.16 * U, 0.1 * U, 0.3 * U, 0.03 * U), std('#3a8ae8', { roughness: 0.4 }), { pos: [0, 0.07 * U, 0.1 * U] }));
  sh.add(mesh(new THREE.SphereGeometry(0.12 * U, 18, 12), fabricM('#b48a5e'), { pos: [0, 0.14 * U, 0.42 * U] }));
  // fenêtre (fond droite) : jardin le jour, orage la nuit
  const win = windowUnit({ w: 1.2 * U, h: 1.3 * U, frame: '#ffffff' }); win.position.set(1.0 * U, 1.45 * U, -D / 2 + 0.06); g.add(win);
  win.children[0].material = glass(0.1);
  const parts = { veilleuse };
  if (nuit) parts.eclair = storm(g, { pos: V(1.0 * U, 2.6 * U, -D / 2 - 2 * U), target: V(-0.6 * U, 0, 0.8 * U), w: 2.4 * U, h: 2.4 * U, rainPos: V(1.0 * U, 1.45 * U, -D / 2 - 0.3 * U) });
  else { const sky = skylinePlane(8 * U, 3 * U, false); sky.position.set(1.0 * U, 1.2 * U, -D / 2 - 3 * U); g.add(sky); }
  const ceil = new THREE.PointLight('#fff0dc', nuit ? 0 : 5, 7 * U, 1.6); ceil.position.set(0, H - 0.3 * U, 0.3 * U); g.add(ceil);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, nuit ? 'nuit' : 'jour', { center: V(0, U, 0), size: 3 * U, sunDir: V(0.3, 0.6, -1) }),
    cams: camsOf({
      large: [[1.2, 1.8, 3.6], [-0.6, 0.8, -1.0], 56],
      lit: [[0.5, 1.3, 0.8], [-0.8, 0.7, -1.2], 46],
      porte: [[-1.0, 1.2, -0.6], [0.8, 1.0, 2.2], 52],
    }),
    spots: spotsOf({ lit: [-0.8, 0.5, -1.0], lit_bord: [-0.15, 0.4, -0.7], milieu: [0.4, 0, 0.6], porte: [0.9, 0, 1.9] }),
    parts,
  };
}

// Chambre des parents (nuit d'orage) : grand lit blanc, deux lampes éteintes. Les parents assis, yeux ouverts.
export function chambreParents({ mode = 'nuit' } = {}) {
  const g = new THREE.Group(); const W = 5 * U, D = 4.6 * U, H = 2.7 * U; const nuit = mode === 'nuit';
  room(g, { W, D, H, wall: '#ece7e0', floor: '#cdb898', accent: '#cfc6dc' });
  const bed = new THREE.Group(); bed.position.set(0, 0, -D / 2 + 1.15 * U); g.add(bed);
  bed.add(mesh(rbox(2.0 * U, 0.3 * U, 2.2 * U, 0.04 * U), std('#e8e2d8', { roughness: 0.6 }), { pos: [0, 0.18 * U, 0] }));
  bed.add(mesh(rbox(1.94 * U, 0.2 * U, 2.1 * U, 0.08 * U), std('#ffffff', { roughness: 0.95 }), { pos: [0, 0.42 * U, 0] }));
  bed.add(mesh(rbox(2.0 * U, 0.1 * U, 1.3 * U, 0.05 * U), fabricM('#f4f1ec'), { pos: [0, 0.55 * U, 0.42 * U] })); // couette parfaitement tirée
  bed.add(mesh(rbox(2.1 * U, 1.2 * U, 0.16 * U, 0.06 * U), fabricM('#dcd2e6'), { pos: [0, 0.7 * U, -1.12 * U] }));
  for (const sx of [-1, 1]) bed.add(mesh(rbox(0.75 * U, 0.2 * U, 0.4 * U, 0.08 * U), fabricM('#ffffff'), { pos: [sx * 0.48 * U, 0.62 * U, -0.75 * U], rot: [-0.2, 0, 0] }));
  for (const sx of [-1, 1]) {
    const ns = new THREE.Group(); ns.position.set(sx * 1.45 * U, 0, -D / 2 + 0.35 * U); g.add(ns);
    ns.add(mesh(rbox(0.55 * U, 0.5 * U, 0.42 * U, 0.03 * U), std('#f2ede4', { roughness: 0.5 }), { pos: [0, 0.25 * U, 0] }));
    const lp = lamp({ h: 0.4 * U, on: !nuit, power: 8 }); lp.position.y = 0.5 * U; ns.add(lp);
    if (sx > 0) { // la fiche, posée sur la table de nuit (révélation)
      const f = new THREE.Group(); f.name = 'fiche'; f.position.set(-0.05 * U, 0.505 * U, 0.05 * U); ns.add(f);
    }
  }
  const fiche = g.getObjectByName('fiche');
  const win = windowUnit({ w: 1.6 * U, h: 1.4 * U, frame: '#ffffff' }); win.position.set(-W / 2 + 0.06, 1.45 * U, 0.4 * U); win.rotation.y = Math.PI / 2; g.add(win);
  win.children[0].material = glass(0.1);
  const parts = { fiche };
  if (nuit) { const st = storm(g, { pos: V(-W / 2 - 2 * U, 2.6 * U, 0.4 * U), target: V(0.4 * U, 0.6 * U, -1.0 * U), w: 2.4 * U, h: 2.2 * U, rainPos: V(-W / 2 - 0.3 * U, 1.45 * U, 0.4 * U) }); st.rain.rotation.y = Math.PI / 2; parts.eclair = st; }
  // lumière du couloir quand la porte s'ouvre (parts.couloir.intensity)
  const couloir = new THREE.SpotLight('#ffd9a0', 0, 8 * U, 0.5, 0.7, 1.4); couloir.position.set(0.6 * U, 1.9 * U, D / 2 + 0.8 * U); couloir.target.position.set(0, 0.5 * U, -1.0 * U); g.add(couloir, couloir.target);
  parts.couloir = couloir;
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, nuit ? 'nuit' : 'jour', { center: V(0, U, 0), size: 3.5 * U, sunDir: V(-1, 0.6, 0.2) }),
    cams: camsOf({
      porte: [[0.5, 1.35, 2.6], [0, 0.95, -1.0], 48],        // depuis la porte : le couple assis dans le noir
      couple: [[0, 1.15, 0.6], [0, 1.05, -1.2], 42],
      lit_bord: [[1.0, 0.95, 0.2], [-0.2, 1.0, -1.0], 40],
      table_nuit: [[1.2, 1.1, -0.9], [1.45, 0.55, -1.95], 34], // insert : la fiche
    }),
    spots: spotsOf({ mere: [-0.45, 0.5, -0.95], pere: [0.45, 0.5, -0.95], bord: [0.75, 0.5, -0.2], porte: [0.4, 0, 1.8] }),
    parts,
  };
}

export const DECORS_EP03 = {
  C1: bureauFamilles,
  C2e: () => maisonExterieur({ mode: 'jour' }), C2en: () => maisonExterieur({ mode: 'nuit' }),
  C2c: () => maisonCuisine({ mode: 'jour' }), C2cn: () => maisonCuisine({ mode: 'nuit' }),
  C2s: () => maisonSejour({ mode: 'jour' }), C2sn: () => maisonSejour({ mode: 'nuit' }),
  C2n: () => chambreNoe({ mode: 'jour' }), C2nn: () => chambreNoe({ mode: 'nuit' }),
  C2p: () => chambreParents({ mode: 'nuit' }),
};
