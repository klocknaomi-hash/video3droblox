// Décors secondaires de l'épisode 03 (réutilisables) : même contrat { group, light, cams, spots, parts }.
//   C3 cuisine des sportifs · C4 loft des artistes (soir, bougies) · C5 école au crépuscule · C6 maison de la grande famille
import * as THREE from 'three';
import { rbox, mesh, std, SILVER, GOLD } from './body.js';
import { plaster, bricks, asphalt, slabs, skyTexture } from './surfaces.js';
import { rng } from './textures.js';
import { U, windowUnit, planter, tree, lightRig } from './sets.js';
import { interiorLight, room, lamp, seat, table, camsOf, spotsOf, fabricM, mat, withRepeat } from './sets_ep02.js';
import { toile, potPeinture } from './props_ep03.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ C3 cuisine des sportifs (blanche, accents fluo)
export function cuisineSport() {
  const g = new THREE.Group(); const W = 5.4 * U, D = 4.6 * U, H = 2.7 * U;
  room(g, { W, D, H, wall: '#f6f7f4', floor: '#d9d2c4', accent: '#d8f4e8' });
  const white = std('#ffffff', { roughness: 0.25 }), neon = std('#b8f23a', { roughness: 0.4 });
  g.add(mesh(rbox(4.2 * U, 0.9 * U, 0.6 * U, 0.02 * U), white, { pos: [-0.3 * U, 0.45 * U, -D / 2 + 0.3 * U] }));
  g.add(mesh(rbox(4.26 * U, 0.05 * U, 0.64 * U, 0.01 * U), std('#2a2a2e', { roughness: 0.2 }), { pos: [-0.3 * U, 0.92 * U, -D / 2 + 0.32 * U] }));
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.66 * U, 0.7 * U, 0.34 * U, 0.01 * U), white, { pos: [-1.95 * U + i * 0.68 * U, 1.95 * U, -D / 2 + 0.17 * U] }));
  g.add(mesh(rbox(4.2 * U, 0.06 * U, 0.02 * U, 0.01 * U), neon, { pos: [-0.3 * U, 1.58 * U, -D / 2 + 0.35 * U] }));
  // mixeur + bananes sur le plan de travail
  const mix = new THREE.Group(); mix.position.set(0.8 * U, 0.95 * U, -D / 2 + 0.3 * U); g.add(mix);
  mix.add(mesh(rbox(0.2 * U, 0.14 * U, 0.2 * U, 0.03 * U), std('#2a2a2e'), { pos: [0, 0.07 * U, 0] }));
  mix.add(mesh(new THREE.CylinderGeometry(0.09 * U, 0.07 * U, 0.32 * U, 20), std('#6a9a2a', { transparent: true, opacity: 0.85, roughness: 0.1 }), { pos: [0, 0.3 * U, 0] }));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(0.12 * U, 0.03 * U, 8, 16, 2.2), std('#f4d84a', { roughness: 0.5 }), { pos: [-1.0 * U + i * 0.06 * U, 0.98 * U, -D / 2 + 0.35 * U], rot: [Math.PI / 2, 0, i * 0.3] }));
  // table haute blanche + 2 tabourets, tapis de yoga, haltères
  const tb = table(1.6 * U, 0.8 * U, { h: 0.78, top: '#ffffff', leg: '#c8c8cc' }); tb.position.set(0, 0, 0.2 * U); g.add(tb);
  for (const sx of [-1, 1]) { const s = seat({ color: '#b8f23a', wood: '#d8d8dc', back: false, h: 0.5 }); s.position.set(sx * 0.55 * U, 0, 0.85 * U); g.add(s); }
  g.add(mesh(rbox(0.7 * U, 0.015 * U, 1.8 * U, 0.01 * U), std('#ff4fa3', { roughness: 0.8 }), { pos: [1.85 * U, 0.008 * U, 0.5 * U] }));
  for (let i = 0; i < 3; i++) {
    const hd = new THREE.Group(); hd.position.set(-2.2 * U, 0.12 * U, (0.2 + i * 0.4) * U); g.add(hd);
    hd.add(mesh(new THREE.CylinderGeometry(0.02 * U, 0.02 * U, 0.4 * U, 8), SILVER(), { rot: [Math.PI / 2, 0, 0] }));
    for (const sz of [-1, 1]) hd.add(mesh(new THREE.CylinderGeometry(0.1 * U, 0.1 * U, 0.08 * U, 16), std(['#3a8ae8', '#ff4fa3', '#b8f23a'][i], { roughness: 0.4 }), { pos: [0, 0, sz * 0.18 * U], rot: [Math.PI / 2, 0, 0] }));
  }
  const win = windowUnit({ w: 1.6 * U, h: 1.4 * U, frame: '#ffffff' }); win.position.set(W / 2 - 0.06, 1.45 * U, 0.2 * U); win.rotation.y = -Math.PI / 2; g.add(win);
  const ceil = new THREE.PointLight('#fff6ea', 6, 9 * U, 1.6); ceil.position.set(0, H - 0.3 * U, 0.4 * U); g.add(ceil);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 4 * U, sunDir: V(1, 0.7, 0.3) }),
    cams: camsOf({ large: [[0.4, 1.9, 4.2], [0, 1.0, -0.8], 58], table: [[0.6, 1.25, 1.9], [0, 1.0, 0.2], 40] }),
    spots: spotsOf({ a: [-0.9, 0, -0.7], b: [0.9, 0, -0.7], noe: [0, 0, 0.95], reveil: [-0.2, 0.81, 0.1] }),
    parts: {},
  };
}

// ------------------------------------------------------------------ C4 loft des artistes (soir : bougies, guirlande)
export function loftArtistes() {
  const g = new THREE.Group(); const W = 6.4 * U, D = 5 * U, H = 3.2 * U;
  room(g, { W, D, H, wall: '#e9dccb', floor: '#7a5434' });
  const back = g.children.find((c) => c.position.z === -D / 2 && c.geometry.type === 'PlaneGeometry');
  back.material = mat(withRepeat(bricks('#b0603e'), [5, 3]));
  // toiles sur chevalets, pots de peinture, taches au sol
  [[-1.9, -1.2, 0.5, 2], [1.9, -1.4, -0.4, 5], [0.2, -1.9, 0, 7]].forEach(([x, z, ry, s]) => { const t = toile(s); t.scale.setScalar(0.42 * U / 1.0); t.position.set(x * U, 0, z * U); t.rotation.y = ry; g.add(t); });
  ['#3a8ae8', '#e8483c', '#f4c842', '#7ab83a', '#b05ae0'].forEach((c, i) => { const p = potPeinture(c); p.scale.setScalar(0.3 * U); p.position.set((-2.4 + i * 0.35) * U, 0, (0.9 + (i % 2) * 0.3) * U); g.add(p); });
  const r = rng(4);
  for (let i = 0; i < 26; i++) g.add(mesh(new THREE.CircleGeometry((0.05 + r() * 0.12) * U, 12), std(['#3a8ae8', '#e8483c', '#f4c842', '#7ab83a', '#b05ae0', '#ffffff'][i % 6], { roughness: 0.3 }), { pos: [(r() - 0.5) * W * 0.85, 0.004 * U + i * 0.0002, (r() - 0.5) * D * 0.85], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  // table basse avec saladier, coussins au sol, guirlande lumineuse
  const tb = table(1.6 * U, 0.9 * U, { h: 0.42, top: '#5a3a24', leg: '#3a2414' }); tb.position.set(0, 0, 0.4 * U); g.add(tb);
  [['#ff8a3c', -0.95], ['#6cc3b5', 0.95]].forEach(([c, x]) => g.add(mesh(rbox(0.6 * U, 0.2 * U, 0.6 * U, 0.1 * U), fabricM(c), { pos: [x * U, 0.1 * U, 0.4 * U] })));
  const bulbs = [];
  for (let i = 0; i < 16; i++) {
    const x = -W / 2 + 0.3 * U + i * (W - 0.6 * U) / 15, y = H - 0.35 * U - Math.sin(i / 15 * Math.PI) * 0.4 * U;
    g.add(mesh(new THREE.SphereGeometry(0.06 * U, 10, 8), std('#fff0c8', { emissive: '#ffcf7a', emissiveIntensity: 2.2 }), { pos: [x, y, -D / 2 + 0.3 * U], shadow: false }));
    if (i % 4 === 1) { const l = new THREE.PointLight('#ffc27a', 3, 4 * U, 1.8); l.position.set(x, y - 0.1 * U, -D / 2 + 0.6 * U); g.add(l); bulbs.push(l); }
  }
  const fl = lamp({ h: 1.6 * U, shade: 0.45 * U, on: true, power: 14, floor: true }); fl.position.set(2.5 * U, 0, 1.2 * U); g.add(fl);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, 'soir', { center: V(0, U, 0), size: 4 * U, sunDir: V(0.4, 0.7, 1) }),
    cams: camsOf({ large: [[0.3, 2.0, 4.6], [0, 1.1, -1.0], 58], table: [[0.5, 1.2, 2.0], [0, 0.7, 0.4], 44] }),
    spots: spotsOf({ peintre: [1.6, 0, -0.8], musicienne: [-1.4, 0, -0.5], noe: [0, 0, 1.05], table: [0, 0.45, 0.4] }),
    parts: {},
  };
}

// ------------------------------------------------------------------ C5 école au crépuscule (portail fermé, lampadaire)
export function ecole() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.PlaneGeometry(40 * U, 40 * U), mat(withRepeat(asphalt('#4f4e54'), [10, 10])), { rot: [-Math.PI / 2, 0, 0] }));
  g.add(mesh(rbox(30 * U, 0.12 * U, 2.4 * U, 0.02 * U), mat(withRepeat(slabs('#bdb4a6'), [12, 1])), { pos: [0, 0.06 * U, 1.4 * U] }));
  // bâtiment de l'école (crème, fenêtres sombres), cour derrière la grille
  const bat = new THREE.Group(); bat.position.set(0, 0, -7 * U); g.add(bat);
  bat.add(mesh(rbox(16 * U, 5 * U, 4 * U, 0.05 * U), std('#efe2c6', { roughness: 0.8 }), { pos: [0, 2.5 * U, 0] }));
  bat.add(mesh(rbox(16.4 * U, 0.4 * U, 4.4 * U, 0.05 * U), std('#b0603e'), { pos: [0, 5.2 * U, 0] }));
  for (let i = 0; i < 7; i++) for (const y of [1.5, 3.6]) bat.add(mesh(rbox(1.2 * U, 1.1 * U, 0.06 * U, 0.02 * U), std('#2a3448', { roughness: 0.2 }), { pos: [(-6.6 + i * 2.2) * U, y * U, 2.02 * U] }));
  bat.add(mesh(rbox(1.6 * U, 2.2 * U, 0.08 * U, 0.02 * U), std('#3a6a8a'), { pos: [0, 1.1 * U, 2.04 * U] }));
  // muret + grille + portail fermé (chaîne)
  const bar = std('#2e3a4a', { roughness: 0.4, metalness: 0.6 });
  g.add(mesh(rbox(30 * U, 0.5 * U, 0.3 * U, 0.03 * U), std('#d8cbb4', { roughness: 0.8 }), { pos: [0, 0.25 * U, 0] }));
  for (let i = -40; i <= 40; i++) { if (Math.abs(i) < 4) continue; g.add(mesh(rbox(0.04 * U, 1.4 * U, 0.04 * U, 0.01 * U), bar, { pos: [i * 0.18 * U, 1.2 * U, 0] })); }
  g.add(mesh(rbox(30 * U, 0.05 * U, 0.05 * U, 0.01 * U), bar, { pos: [0, 1.85 * U, 0] }));
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.25 * U, 2.4 * U, 0.25 * U, 0.03 * U), std('#d8cbb4'), { pos: [sx * 0.8 * U, 1.2 * U, 0] }));
    for (let i = 0; i < 4; i++) g.add(mesh(rbox(0.04 * U, 1.9 * U, 0.04 * U, 0.01 * U), bar, { pos: [sx * (0.12 + i * 0.16) * U, 1.0 * U, 0.02 * U] }));
    for (const y of [0.15, 1.9]) g.add(mesh(rbox(0.66 * U, 0.05 * U, 0.05 * U, 0.01 * U), bar, { pos: [sx * 0.36 * U, y * U, 0.02 * U] }));
  }
  g.add(mesh(new THREE.TorusGeometry(0.08 * U, 0.02 * U, 6, 12), SILVER(), { pos: [0, 1.0 * U, 0.06 * U], rot: [0, 0, 0] }));
  g.add(mesh(rbox(0.12 * U, 0.16 * U, 0.06 * U, 0.02 * U), GOLD(), { pos: [0, 0.88 * U, 0.08 * U] }));
  for (const x of [-6, 6]) { const t = tree({ h: 4 * U, r: 1.5 * U, seed: x + 20 }); t.position.set(x * U, 0, -2.5 * U); g.add(t); }
  // lampadaire (s'allume : parts.lampadaire.set(k))
  const lp = new THREE.Group(); lp.position.set(1.8 * U, 0, 1.0 * U); g.add(lp);
  lp.add(mesh(new THREE.CylinderGeometry(0.06 * U, 0.08 * U, 3.6 * U, 10), std('#2a2a2c', { metalness: 0.5 }), { pos: [0, 1.8 * U, 0] }));
  lp.add(mesh(rbox(0.7 * U, 0.06 * U, 0.06 * U, 0.02 * U), std('#2a2a2c'), { pos: [-0.3 * U, 3.6 * U, 0] }));
  const bulbM = std('#fff2d0', { emissive: '#ffcf7a', emissiveIntensity: 0 });
  lp.add(mesh(new THREE.ConeGeometry(0.22 * U, 0.25 * U, 16, 1, true), std('#2a2a2c', { side: THREE.DoubleSide }), { pos: [-0.6 * U, 3.5 * U, 0] }));
  lp.add(mesh(new THREE.SphereGeometry(0.1 * U, 12, 8), bulbM, { pos: [-0.6 * U, 3.42 * U, 0], shadow: false }));
  const sp = new THREE.SpotLight('#ffcf8a', 0, 9 * U, 0.75, 0.6, 1.3); sp.position.set(-0.6 * U, 3.4 * U, 0); sp.target.position.set(-0.8 * U, 0, 0.4 * U); lp.add(sp, sp.target);
  sp.castShadow = true;
  const lampadaire = { set: (k) => { sp.intensity = 140 * k; bulbM.emissiveIntensity = 3 * k; } };
  return {
    group: g,
    light: (sc, rr) => {
      const L = lightRig(sc, rr, 'fete', { size: 12 * U, center: V(0, 0, 0) });
      sc.background = skyTexture('#1c2448', '#5a4a78', '#e08a6a'); L.sun.intensity = 0.9; L.hemi.intensity = 0.45;
    },
    cams: camsOf({ large: [[0.3, 1.6, 7.5], [0, 1.2, 0], 50], noe: [[0.6, 1.0, 3.6], [0, 0.9, 0.6], 40] }),
    spots: spotsOf({ noe: [-0.1, 0.12, 0.7] }),
    parts: { lampadaire },
  };
}

// ------------------------------------------------------------------ C6 maison de la grande famille (longue table, porte de salle de bain)
export function grandeFamille() {
  const g = new THREE.Group(); const W = 7 * U, D = 5 * U, H = 2.7 * U;
  room(g, { W, D, H, wall: '#f2d9a0', floor: '#a87a4e', accent: '#e8b878' });
  const tb = table(4.2 * U, 1.1 * U, { h: 0.75, top: '#b8865a', leg: '#5a3a24' }); tb.position.set(0, 0, 0); g.add(tb);
  g.add(mesh(rbox(4.0 * U, 0.01 * U, 1.0 * U, 0.005 * U), std('#f4f0e6', { roughness: 0.9 }), { pos: [0, 0.78 * U, 0] })); // nappe
  const cols = ['#e8483c', '#3a8ae8', '#f4c842', '#7ab83a', '#b05ae0', '#ff8a3c', '#6cc3b5', '#e87a9a'];
  for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) { const s = seat({ color: cols[(i * 2 + (sz > 0)) % 8], back: true, h: 0.46 }); s.position.set((-1.6 + i * 0.8) * U, 0, sz * 0.8 * U); s.rotation.y = sz > 0 ? Math.PI : 0; g.add(s); }
  // vaisselle : assiettes, verres, plats, pain
  const r = rng(6);
  for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.17 * U, 0.14 * U, 0.025 * U, 24), std('#ffffff', { roughness: 0.2 }), { pos: [(-1.6 + i * 0.8) * U, 0.8 * U, sz * 0.3 * U] }));
    g.add(mesh(new THREE.SphereGeometry(0.07 * U, 12, 8), std(['#f4e2a0', '#e8a07a', '#7ab83a'][Math.floor(r() * 3)], { roughness: 0.8 }), { pos: [(-1.6 + i * 0.8) * U, 0.83 * U, sz * 0.3 * U], scale: [1, 0.55, 1] }));
    g.add(mesh(new THREE.CylinderGeometry(0.04 * U, 0.035 * U, 0.12 * U, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.05 }), { pos: [(-1.4 + i * 0.8) * U, 0.84 * U, sz * 0.18 * U] }));
  }
  for (const x of [-0.8, 0.8]) g.add(mesh(new THREE.CylinderGeometry(0.22 * U, 0.18 * U, 0.1 * U, 24), std('#e8e0d0', { roughness: 0.3 }), { pos: [x * U, 0.83 * U, 0] }));
  // suspensions chaudes
  for (const x of [-1.2, 1.2]) { const l = lamp({ h: 0.01 * U, shade: 0.35 * U, on: true, power: 10 }); l.position.set(x * U, H - 0.9 * U, 0); l.rotation.x = Math.PI; g.add(l); const pl = new THREE.PointLight('#ffd9a0', 6, 5 * U, 1.6); pl.position.set(x * U, H - 1.0 * U, 0); g.add(pl); }
  // porte de la salle de bain (mur droit) + tableau d'enfants + cadres
  const door = new THREE.Group(); door.position.set(W / 2 - 0.04 * U, 0, -1.2 * U); door.rotation.y = -Math.PI / 2; g.add(door);
  door.add(mesh(rbox(0.95 * U, 2.05 * U, 0.06 * U, 0.02 * U), std('#ffffff', { roughness: 0.5 }), { pos: [0, 1.03 * U, 0] }));
  door.add(mesh(new THREE.SphereGeometry(0.04 * U, 10, 8), GOLD(), { pos: [0.36 * U, 1.0 * U, 0.06 * U] }));
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.4 * U, 0.3 * U, 0.03 * U, 0.01 * U), std(cols[i], { roughness: 0.7 }), { pos: [(-2.4 + i * 0.6) * U, (1.6 + (i % 2) * 0.35) * U, -D / 2 + 0.02 * U] }));
  const win = windowUnit({ w: 1.4 * U, h: 1.3 * U, frame: '#ffffff' }); win.position.set(-W / 2 + 0.06, 1.45 * U, 0.4 * U); win.rotation.y = Math.PI / 2; g.add(win);
  return {
    group: g,
    light: (sc, rr) => interiorLight(sc, rr, 'soir', { center: V(0, U, 0), size: 4 * U, sunDir: V(-1, 0.6, 0.3) }),
    cams: camsOf({ large: [[0.2, 2.6, 3.8], [0, 0.8, -0.2], 58], couloir: [[1.2, 1.4, 1.9], [3.3, 1.0, -1.2], 46] }),
    spots: spotsOf({ porte: [3.1, 0, -1.2] }),
    parts: { door },
  };
}

export const DECORS_EP03B = { C3: cuisineSport, C4: loftArtistes, C5: ecole, C6: grandeFamille };
