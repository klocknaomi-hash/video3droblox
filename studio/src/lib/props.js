// Accessoires et animaux réutilisables : pigeon, chien, nuages, avion, papier, fissure, goutte de sueur, bouffée d'air, chaise, talons.
import * as THREE from 'three';
import { rbox, mesh, std, GOLD } from './body.js';
import { rng } from './textures.js';

// ------------------------------------------------------------ pigeon (≈ 1 unité de haut, échelle humaine)
export function pigeon() {
  const g = new THREE.Group();
  const grey = std('#8a8f99', { roughness: 0.7 }), dark = std('#4a4f5a', { roughness: 0.7 });
  const neck = new THREE.MeshPhysicalMaterial({ color: '#5a6a7a', roughness: 0.35, iridescence: 1, iridescenceIOR: 1.6, sheen: 1, sheenColor: new THREE.Color('#7ad0a0') });
  const body = new THREE.Group(); body.position.y = 0.42; g.add(body);
  body.add(mesh(new THREE.SphereGeometry(0.3, 24, 16), grey, { scale: [0.85, 0.8, 1.25] }));
  for (const sx of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.22, 16, 12), dark, { pos: [sx * 0.2, 0.05, -0.08], scale: [0.35, 0.8, 1.5] })); // ailes
  body.add(mesh(rbox(0.22, 0.05, 0.35, 0.02), dark, { pos: [0, 0.02, -0.48], rot: [0.35, 0, 0] })); // queue
  const head = new THREE.Group(); head.position.set(0, 0.28, 0.28); body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.14, 16, 12), neck, { pos: [0, -0.08, -0.04], scale: [1, 1.3, 1] }));
  head.add(mesh(new THREE.SphereGeometry(0.12, 16, 12), grey, { pos: [0, 0.06, 0.03] }));
  head.add(mesh(new THREE.ConeGeometry(0.03, 0.12, 8), std('#2a2a2a'), { pos: [0, 0.05, 0.17], rot: [Math.PI / 2, 0, 0] }));
  for (const sx of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), std('#e86a20', { roughness: 0.2 }), { pos: [sx * 0.09, 0.09, 0.07] }));
    head.add(mesh(new THREE.SphereGeometry(0.015, 8, 6), std('#000'), { pos: [sx * 0.11, 0.09, 0.08] }));
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(sx * 0.1, 0.32, 0.02); g.add(l); legs.push(l);
    l.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), std('#d86a6a'), { pos: [0, -0.15, 0] }));
    l.add(mesh(rbox(0.1, 0.02, 0.12, 0.01), std('#d86a6a'), { pos: [0, -0.31, 0.04] }));
  }
  return { root: g, head, body, legs,
    // marche avec le hochement de tête typique
    step(t, speed = 1) {
      const ph = t * 7 * speed;
      legs[0].rotation.x = Math.sin(ph) * 0.5; legs[1].rotation.x = -Math.sin(ph) * 0.5;
      head.position.z = 0.28 + Math.max(0, Math.sin(ph * 2)) * 0.09;
      body.position.y = 0.42 + Math.abs(Math.sin(ph)) * 0.02;
    } };
}

// ------------------------------------------------------------ chien (bloc, ≈ 2,2 unités au garrot)
export function dog({ color = '#c98a4a', spot = '#f3e7d3' } = {}) {
  const g = new THREE.Group();
  const fur = std(color, { roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#ffd9a8') }), light = std(spot, { roughness: 0.85 });
  const body = new THREE.Group(); body.position.y = 1.7; g.add(body);
  body.add(mesh(rbox(1.1, 1.0, 2.4, 0.3), fur));
  body.add(mesh(rbox(0.9, 0.5, 1.6, 0.2), light, { pos: [0, -0.32, 0.2] }));
  const head = new THREE.Group(); head.position.set(0, 0.7, 1.35); body.add(head);
  head.add(mesh(rbox(1.0, 0.9, 0.95, 0.3), fur));
  head.add(mesh(rbox(0.62, 0.46, 0.6, 0.18), light, { pos: [0, -0.2, 0.62] }));
  head.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), std('#1a1a1a', { roughness: 0.2, clearcoat: 1 }), { pos: [0, -0.05, 0.94] }));
  for (const sx of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), std('#1a1208', { roughness: 0.1, clearcoat: 1 }), { pos: [sx * 0.24, 0.16, 0.48] }));
    head.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), std('#ffffff'), { pos: [sx * 0.22, 0.2, 0.57] }));
    head.add(mesh(rbox(0.28, 0.55, 0.14, 0.08), std(new THREE.Color(color).multiplyScalar(0.75)), { pos: [sx * 0.55, 0.05, -0.1], rot: [0, 0, sx * 0.25] })); // oreilles
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.42, 0.45); head.add(jaw);
  jaw.add(mesh(rbox(0.5, 0.14, 0.5, 0.06), light, { pos: [0, 0, 0.18] }));
  jaw.add(mesh(rbox(0.3, 0.05, 0.3, 0.03), std('#e86a7a'), { pos: [0, 0.08, 0.25] })); // langue
  const tail = new THREE.Group(); tail.position.set(0, 0.35, -1.15); body.add(tail);
  tail.add(mesh(rbox(0.2, 0.2, 0.8, 0.08), fur, { pos: [0, 0.25, -0.3], rot: [0.7, 0, 0] }));
  const legs = [];
  for (const [x, z] of [[-0.35, 0.85], [0.35, 0.85], [-0.35, -0.85], [0.35, -0.85]]) {
    const l = new THREE.Group(); l.position.set(x, 1.3, z); g.add(l); legs.push(l);
    l.add(mesh(rbox(0.34, 1.3, 0.34, 0.12), fur, { pos: [0, -0.65, 0] }));
    l.add(mesh(rbox(0.38, 0.2, 0.48, 0.08), light, { pos: [0, -1.22, 0.06] }));
  }
  return { root: g, head, jaw, tail, legs, body,
    // trot ; le point d'attache « mouth » sert à porter un objet
    trot(t, speed = 1) {
      const ph = t * 9 * speed;
      legs[0].rotation.x = legs[3].rotation.x = Math.sin(ph) * 0.5;
      legs[1].rotation.x = legs[2].rotation.x = -Math.sin(ph) * 0.5;
      body.position.y = 1.7 + Math.abs(Math.cos(ph)) * 0.08;
      tail.rotation.y = Math.sin(t * 16) * 0.6;
      head.rotation.x = Math.sin(ph * 2) * 0.04;
    } };
}

// ------------------------------------------------------------ nuages
export function cloud({ seed = 1, size = 10 } = {}) {
  const g = new THREE.Group(), r = rng(seed);
  const m = std('#ffffff', { roughness: 1, emissive: '#fff4ea', emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const s = size * (0.35 + r() * 0.35);
    g.add(mesh(new THREE.IcosahedronGeometry(s, 2), m, { pos: [(r() - 0.5) * size * 2.2, (r() - 0.3) * size * 0.5, (r() - 0.5) * size], scale: [1, 0.7, 1], shadow: false }));
  }
  return g;
}
export function cloudLayer(y, { radius = 400, n = 40, seed = 3, size = 26 } = {}) {
  const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const c = cloud({ seed: seed * 31 + i, size: size * (0.6 + r() * 0.8) });
    const a = r() * Math.PI * 2, d = 30 + r() * radius;
    c.position.set(Math.cos(a) * d, y + (r() - 0.5) * size, Math.sin(a) * d);
    g.add(c);
  }
  return g;
}

// ------------------------------------------------------------ avion de ligne (petit, au loin)
export function airplane() {
  const g = new THREE.Group(), w = std('#f4f6f8', { roughness: 0.3, metalness: 0.2 }), b = std('#2a5ab0', { roughness: 0.4 });
  g.add(mesh(new THREE.CapsuleGeometry(0.6, 6, 8, 16), w, { rot: [0, 0, Math.PI / 2] }));
  g.add(mesh(rbox(1.6, 0.12, 7.5, 0.05), w, { pos: [0.3, -0.1, 0] }));
  g.add(mesh(rbox(0.8, 0.1, 2.6, 0.04), w, { pos: [-3.1, 0.2, 0] }));
  g.add(mesh(rbox(1.0, 1.6, 0.1, 0.04), b, { pos: [-3.2, 0.9, 0] }));
  g.add(mesh(rbox(5.5, 0.18, 1.22, 0.05), b, { pos: [0, -0.1, 0] }));
  return g;
}

// ------------------------------------------------------------ feuille de papier qui vole
export function paper() {
  const geo = new THREE.PlaneGeometry(1.2, 1.6, 6, 6);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2) * 0.12);
  geo.computeVertexNormals();
  return mesh(geo, std('#fbfaf5', { side: THREE.DoubleSide, roughness: 0.9 }));
}

// ------------------------------------------------------------ fissure sur la joue (à ajouter dans rig.head)
export function crack(rig, { x = 0.42, y = -0.12, size = 0.38, seed = 2 } = {}) {
  const d = rig.dims, g = new THREE.Group(), r = rng(seed);
  const m = std('#2a1410', { roughness: 0.9 });
  const z = d.headD / 2 + 0.005;
  let px = x, py = y;
  const segs = [];
  for (let i = 0; i < 7; i++) {
    const nx = px + (r() - 0.3) * size * 0.35, ny = py - size * 0.16 + (r() - 0.5) * size * 0.25;
    segs.push([px, py, nx, ny, 0.028 * (1 - i / 9)]);
    if (i === 3) segs.push([nx, ny, nx + size * 0.25, ny + size * 0.12, 0.018]);
    px = nx; py = ny;
  }
  for (const [ax, ay, bx, by, w] of segs) {
    const L = Math.hypot(bx - ax, by - ay);
    g.add(mesh(new THREE.BoxGeometry(L, w, 0.02), m, { pos: [(ax + bx) / 2, (ay + by) / 2, z], rot: [0, 0, Math.atan2(by - ay, bx - ax)], shadow: false }));
  }
  g.visible = false;
  rig.head.add(g);
  return g;
}

// ------------------------------------------------------------ goutte de sueur (style dessin animé)
export function sweatDrop(rig, { x = 0.62, y = 0.45 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', roughness: 0.05, clearcoat: 1, transmission: 0.3, emissive: '#3a8ad0', emissiveIntensity: 0.25 });
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), m, { scale: [1, 1.2, 0.6], shadow: false }));
  g.add(mesh(new THREE.ConeGeometry(0.075, 0.16, 16), m, { pos: [0, 0.14, 0], scale: [1, 1, 0.6], shadow: false }));
  g.position.set(x, y, rig.dims.headD / 2 + 0.06);
  rig.head.add(g);
  return g;
}

// ------------------------------------------------------------ bouffée d'air (petites sphères qui s'échappent)
export function puff(n = 14, seed = 4) {
  const g = new THREE.Group(), r = rng(seed), parts = [];
  const m = std('#ffffff', { transparent: true, opacity: 0.85, roughness: 1 });
  for (let i = 0; i < n; i++) {
    const s = mesh(new THREE.SphereGeometry(1, 12, 8), m.clone(), { shadow: false });
    s.userData.v = new THREE.Vector3((r() - 0.5) * 0.8, 0.4 + r() * 0.8, 0.6 + r() * 0.8);
    s.userData.s = 0.04 + r() * 0.05; g.add(s); parts.push(s);
  }
  g.update = (k) => { // k = 0..1
    for (const s of parts) {
      s.position.copy(s.userData.v).multiplyScalar(k * 0.9);
      s.scale.setScalar(s.userData.s * (0.5 + k * 1.8));
      s.material.opacity = 0.85 * (1 - k);
      s.visible = k > 0 && k < 1;
    }
  };
  g.update(0);
  return g;
}

// ------------------------------------------------------------ chaise (bois, assise ≈ 1,5 unité)
export function chair({ color = '#7a4e30' } = {}) {
  const g = new THREE.Group(), m = std(color, { roughness: 0.6 }), c = std('#b0202a', { roughness: 0.8, sheen: 1 });
  g.add(mesh(rbox(1.5, 0.15, 1.4, 0.05), m, { pos: [0, 1.45, 0] }));
  g.add(mesh(rbox(1.35, 0.14, 1.25, 0.06), c, { pos: [0, 1.58, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.14, 1.45, 0.14, 0.04), m, { pos: [sx * 0.62, 0.72, sz * 0.56] }));
  g.add(mesh(rbox(1.5, 1.8, 0.15, 0.06), m, { pos: [0, 2.4, -0.64] }));
  g.add(mesh(rbox(1.2, 1.3, 0.1, 0.05), c, { pos: [0, 2.45, -0.56] }));
  return g;
}

// ------------------------------------------------------------ talons hauts (15 cm) sous les chaussures d'un rig
export function heels(rig, { color = '#e8486a', h = 0.5 } = {}) {
  const m = std(color, { roughness: 0.25, clearcoat: 1 });
  for (const sd of ['L', 'R']) {
    const L = rig.legs[sd], d = rig.dims;
    L.add(mesh(rbox(d.legW * 0.4, h, d.legW * 0.4, 0.04), m, { pos: [0, -d.legH - h / 2, -d.legD * 0.3] })); // talon
    L.add(mesh(rbox(d.legW * 0.95, 0.12, d.legD * 0.8, 0.05), m, { pos: [0, -d.legH - h * 0.35, d.legD * 0.3], rot: [0.5, 0, 0] })); // semelle inclinée
  }
  return h; // hauteur à ajouter à la position du personnage
}

// ------------------------------------------------------------ lueur chaude (fin émouvante)
export function glow(color = '#ffcf7a') {
  const l = new THREE.PointLight(color, 0, 30, 1.6);
  return l;
}

// Télécommande du temps (épisode 02) : boîtier noir mat, tranche argent brossé, gros bouton ▶▶ argent,
// deux petits boutons sans inscription, liseré lumineux (éteint / bleu au repos / violet à l'appui).
// Repère : longueur sur y, face avant vers +z, centre au milieu. ~0.95 de long (tient dans une main du rig).
export function telecommande() {
  const g = new THREE.Group(); g.name = 'telecommande';
  const L = 0.95, W = 0.34, T = 0.1;
  const black = new THREE.MeshPhysicalMaterial({ color: '#0a0a0c', roughness: 0.78, envMapIntensity: 0.35, clearcoat: 0.05, clearcoatRoughness: 0.7 });
  const silver = new THREE.MeshPhysicalMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.32 });
  const light = new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false });
  const add = (geo, m, pos = [0, 0, 0], rot = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.rotation.set(...rot); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(rbox(W + 0.02, L + 0.02, T * 0.42, 0.06), silver); // tranche argent
  add(rbox(W, L, T, 0.07), black, [0, 0, 0]); // boîtier
  // liseré lumineux le long des deux bords de la face avant
  for (const sx of [-1, 1]) add(rbox(0.016, L * 0.82, 0.012, 0.006), light, [sx * (W / 2 - 0.035), 0, T / 2 + 0.002]);
  add(rbox(W * 0.6, 0.016, 0.012, 0.006), light, [0, -L / 2 + 0.05, T / 2 + 0.002]);
  // gros bouton ▶▶
  const btn = new THREE.Group(); btn.position.set(0, L * 0.18, T / 2); g.add(btn);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.008, 8, 48), light); ring.position.z = 0.004; btn.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 0.04, 48), silver); cap.rotation.x = Math.PI / 2; cap.position.z = 0.02; cap.castShadow = true; btn.add(cap);
  const sh = new THREE.Shape(); sh.moveTo(-0.032, -0.04); sh.lineTo(0.036, 0); sh.lineTo(-0.032, 0.04); sh.closePath();
  const tri = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false });
  const triM = new THREE.MeshPhysicalMaterial({ color: '#1a1a1e', roughness: 0.4 });
  for (const dx of [-0.03, 0.03]) { const t = new THREE.Mesh(tri, triM); t.position.set(dx, 0, 0.04); btn.add(t); }
  // petits boutons
  for (const y of [-0.08, -0.22]) add(new THREE.CylinderGeometry(0.038, 0.04, 0.03, 32), new THREE.MeshPhysicalMaterial({ color: '#1c1c20', roughness: 0.3, clearcoat: 1 }), [0, y, T / 2 + 0.01], [Math.PI / 2, 0, 0]);
  const glowL = new THREE.PointLight('#6a8cff', 0, 2.2, 2); glowL.position.set(0, 0.1, 0.25); g.add(glowL);
  const COL = { off: '#000000', bleu: '#3d7bff', violet: '#a24bff' };
  g.userData.setEtat = (etat = 'off', k = 1) => {
    const c = new THREE.Color(COL[etat] || etat);
    light.color.copy(c).multiplyScalar(etat === 'off' ? 1 : 1.6 * k);
    glowL.color.set(COL[etat] || etat); glowL.intensity = etat === 'off' ? 0 : (etat === 'violet' ? 1.6 : 0.6) * k;
    btn.position.z = T / 2 - (etat === 'violet' ? 0.018 : 0); // bouton enfoncé à l'appui
  };
  g.userData.setEtat('bleu');
  return g;
}

// ============================================================ ÉPISODE 02
// Coffret noir de la télécommande. userData.open(k) : couvercle 0 (fermé) → 1 (ouvert, basculé vers l'arrière).
// Taille : environ 1,3 × 0,5 × 0,8 (unités de rig), posé à y = 0.
export function coffret() {
  const g = new THREE.Group(); g.name = 'coffret';
  const W = 1.3, H = 0.42, D = 0.8;
  const black = new THREE.MeshPhysicalMaterial({ color: '#0d0d10', roughness: 0.55, envMapIntensity: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const silver = new THREE.MeshPhysicalMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.3 });
  const velvet = new THREE.MeshStandardMaterial({ color: '#1c1830', roughness: 0.95 });
  g.add(mesh(rbox(W, H * 0.7, D, 0.04), black, { pos: [0, H * 0.35, 0] }));
  g.add(mesh(rbox(W * 0.92, 0.02, D * 0.88, 0.01), velvet, { pos: [0, H * 0.7 + 0.005, 0] }));
  const lidPiv = new THREE.Group(); lidPiv.position.set(0, H * 0.7, -D / 2); g.add(lidPiv);
  const lid = new THREE.Group(); lid.position.set(0, 0, D / 2); lidPiv.add(lid);
  lid.add(mesh(rbox(W + 0.03, H * 0.32, D + 0.03, 0.04), black, { pos: [0, H * 0.16, 0] }));
  lid.add(mesh(rbox(W + 0.035, 0.03, D + 0.035, 0.01), silver, { pos: [0, 0.02, 0] }));       // liseré argent
  lid.add(mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 32), silver, { pos: [0, H * 0.33, 0], rot: [Math.PI / 2, 0, 0] })); // anneau sur le couvercle
  g.userData.open = (k) => { lidPiv.rotation.x = -k * 1.9; };
  g.userData.cradle = new THREE.Group(); g.userData.cradle.position.set(0, H * 0.7 + 0.06, 0); g.add(g.userData.cradle);
  return g;
}

// Gâteau d'anniversaire avec des bougies chiffres « 1 » et « 8 » (seul texte voulu dans le décor).
export function gateau18() {
  const g = new THREE.Group(); g.name = 'gateau';
  const cream = new THREE.MeshStandardMaterial({ color: '#fbf3ea', roughness: 0.6 });
  const choc = new THREE.MeshStandardMaterial({ color: '#5a3426', roughness: 0.5 });
  const plate = new THREE.MeshPhysicalMaterial({ color: '#f4f4f6', roughness: 0.2, clearcoat: 0.6 });
  const wax = new THREE.MeshStandardMaterial({ color: '#7fb6e8', roughness: 0.4 });
  const flame = new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false });
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 40), plate, { pos: [0, 0.02, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 40), choc, { pos: [0, 0.25, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 40), cream, { pos: [0, 0.48, 0] }));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), cream, { pos: [Math.cos(a) * 0.46, 0.53, Math.sin(a) * 0.46] })); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3; g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#d8324a', roughness: 0.3 }), { pos: [Math.cos(a) * 0.3, 0.54, Math.sin(a) * 0.3] })); }
  // « 1 »
  const one = new THREE.Group(); one.position.set(-0.17, 0.52, 0.05); g.add(one);
  one.add(mesh(rbox(0.07, 0.36, 0.06, 0.02), wax, { pos: [0, 0.18, 0] }));
  one.add(mesh(rbox(0.05, 0.12, 0.06, 0.02), wax, { pos: [-0.05, 0.31, 0], rot: [0, 0, 0.9] }));
  one.add(mesh(rbox(0.16, 0.05, 0.06, 0.02), wax, { pos: [0, 0.02, 0] }));
  // « 8 »
  const eight = new THREE.Group(); eight.position.set(0.14, 0.52, 0.05); g.add(eight);
  eight.add(mesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), wax, { pos: [0, 0.095, 0] }));
  eight.add(mesh(new THREE.TorusGeometry(0.062, 0.03, 10, 24), wax, { pos: [0, 0.26, 0] }));
  for (const [grp, y] of [[one, 0.37], [eight, 0.35]]) {
    grp.add(mesh(rbox(0.008, 0.04, 0.008, 0.002), new THREE.MeshStandardMaterial({ color: '#333' }), { pos: [0, y, 0] }));
    const f = mesh(new THREE.SphereGeometry(0.028, 10, 8), flame, { pos: [0, y + 0.05, 0], shadow: false }); f.scale.set(1, 1.7, 1); grp.add(f);
  }
  const L = new THREE.PointLight('#ffb766', 1.2, 4, 1.8); L.position.set(0, 1.0, 0.1); g.add(L);
  g.userData.flames = g.children.filter(() => false);
  return g;
}

// Téléphone (≈ 0,36 × 0,72) avec un écran dessiné, sans texte lisible.
// ecran : 'noir' | 'jauge' (compte en banque : jauge verte) | 'agenda' (journée chargée) | 'photos' (galerie, un jour vide)
//         'couple' (fond d'écran : un couple de dos au coucher du soleil) | 'notif' (notification vidéo) | 'video' (miniature de la chambre)
function screenCanvas(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  const rr = (X, Y, W, H, r, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(X, Y, W, H, r); x.fill(); };
  x.fillStyle = '#0d0f16'; x.fillRect(0, 0, 256, 512);
  if (kind === 'jauge') {
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#16324a'); g.addColorStop(1, '#0d1a26'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
    rr(28, 120, 200, 26, 13, '#26384a'); rr(28, 120, 176, 26, 13, '#3ad26a');
    for (let i = 0; i < 4; i++) { rr(28, 200 + i * 56, 200, 40, 10, '#1f3446'); rr(40, 212 + i * 56, 70, 16, 8, '#4c6a82'); rr(170, 212 + i * 56, 46, 16, 8, i ? '#4c6a82' : '#3ad26a'); }
    x.fillStyle = '#3ad26a'; x.beginPath(); x.arc(128, 70, 24, 0, 7); x.fill();
  } else if (kind === 'agenda') {
    x.fillStyle = '#f4f2ee'; x.fillRect(0, 0, 256, 512);
    const cols = ['#e86a6a', '#f2b84a', '#6aa8e8', '#9a7ae0', '#e86a6a', '#5cc48a', '#f2b84a'];
    for (let i = 0; i < 9; i++) rr(20, 40 + i * 52, 216, 44, 8, cols[i % cols.length]);
  } else if (kind === 'photos') {
    x.fillStyle = '#111'; x.fillRect(0, 0, 256, 512);
    const cols = ['#d9a066', '#6aa8e8', '#e86a8a', '#5cc48a', '#f2d06a', '#9a7ae0'];
    for (let i = 0; i < 15; i++) { const r = Math.floor(i / 3), cI = i % 3; if (r === 2) continue; x.fillStyle = cols[(i * 7) % 6]; x.fillRect(8 + cI * 82, 20 + r * 82, 78, 78); }
    rr(8, 184, 240, 2, 1, '#444'); // une ligne vide : cette soirée-là
    for (let i = 9; i < 15; i++) { const r = Math.floor(i / 3) + 1, cI = i % 3; x.fillStyle = cols[(i * 5) % 6]; x.fillRect(8 + cI * 82, 20 + r * 82, 78, 78); }
  } else if (kind === 'couple') {
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#f7b26a'); g.addColorStop(0.55, '#e8715a'); g.addColorStop(1, '#5a2e4a'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
    x.fillStyle = '#ffe2a0'; x.beginPath(); x.arc(128, 250, 46, 0, 7); x.fill();
    x.fillStyle = '#2a1828'; x.fillRect(0, 330, 256, 182);
    for (const [cx, h] of [[100, 150], [152, 140]]) { x.fillStyle = '#1a0f1a'; rr(cx - 22, 512 - h - 60, 44, h, 10, '#1a0f1a'); x.beginPath(); x.arc(cx, 512 - h - 78, 22, 0, 7); x.fill(); }
  } else if (kind === 'notif' || kind === 'video') {
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1b2440'); g.addColorStop(1, '#0b0f1c'); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
    // miniature : la chambre (mur bleu-gris, lit, silhouette assise)
    const Y = kind === 'notif' ? 40 : 130, H = kind === 'notif' ? 90 : 230;
    rr(18, Y, 220, H, 14, '#4a5266'); x.fillStyle = '#2b3550'; x.fillRect(18, Y + H * 0.62, 220, H * 0.38);
    x.fillStyle = '#ffc98a'; x.beginPath(); x.arc(46, Y + H * 0.4, 10, 0, 7); x.fill();
    x.fillStyle = '#1a1c24'; x.beginPath(); x.arc(128, Y + H * 0.38, H * 0.1, 0, 7); x.fill(); rr(128 - H * 0.12, Y + H * 0.48, H * 0.24, H * 0.32, 8, '#1a1c24');
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.moveTo(118, Y + H * 0.5 - 14); x.lineTo(144, Y + H * 0.5); x.lineTo(118, Y + H * 0.5 + 14); x.fill();
    if (kind === 'notif') for (let i = 0; i < 3; i++) rr(18, 160 + i * 70, 220, 56, 12, '#ffffff14');
  }
  return c;
}
export function telephone(ecran = 'noir') {
  const g = new THREE.Group(); g.name = 'telephone';
  const W = 0.36, H = 0.72, T = 0.05;
  g.add(mesh(rbox(W, H, T, 0.05), new THREE.MeshPhysicalMaterial({ color: '#1c1d22', roughness: 0.35, metalness: 0.4 })));
  const tex = new THREE.CanvasTexture(screenCanvas(ecran)); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.9, H * 0.92), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  scr.position.z = T / 2 + 0.002; g.add(scr);
  const L = new THREE.PointLight('#bcd2ff', ecran === 'noir' ? 0 : 0.6, 2.5, 2); L.position.z = 0.4; g.add(L);
  g.userData.setEcran = (k) => { const t2 = new THREE.CanvasTexture(screenCanvas(k)); t2.colorSpace = THREE.SRGBColorSpace; scr.material.map = t2; scr.material.needsUpdate = true; L.intensity = k === 'noir' ? 0 : 0.6; };
  return g;
}
// Toque de diplômé (carré noir + calotte + pompon doré).
export function toque() {
  const g = new THREE.Group(); const k = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.7 });
  g.add(mesh(rbox(1.3, 0.06, 1.3, 0.02), k, { pos: [0, 0.32, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.32, 24), k, { pos: [0, 0.16, 0] }));
  const gold = new THREE.MeshStandardMaterial({ color: '#d9a52a', roughness: 0.4, metalness: 0.5 });
  g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), gold, { pos: [0, 0.37, 0] }));
  g.add(mesh(rbox(0.03, 0.4, 0.03, 0.01), gold, { pos: [0.5, 0.17, 0.3] }));
  return g;
}
// Pile de livres (n livres, couleurs variées).
export function livres(n = 3, seed = 2) {
  const g = new THREE.Group(); const cols = ['#c8443e', '#2f5a8a', '#e8b84a', '#3a8a5a', '#7a4a8a'];
  let y = 0;
  for (let i = 0; i < n; i++) { const h = 0.12 + ((seed * 7 + i * 3) % 4) * 0.02; g.add(mesh(rbox(0.7 - i * 0.04, h, 0.5, 0.02), new THREE.MeshStandardMaterial({ color: cols[(seed + i) % 5], roughness: 0.7 }), { pos: [0, y + h / 2, 0], rot: [0, (i % 2 ? 0.12 : -0.08), 0] })); y += h; }
  return g;
}
// Pile de dossiers.
export function dossiers(n = 6) {
  const g = new THREE.Group(); const cols = ['#e8d8a0', '#a8c8e8', '#f2b8a0', '#e8e4d8'];
  for (let i = 0; i < n; i++) g.add(mesh(rbox(0.95, 0.07, 0.7, 0.01), new THREE.MeshStandardMaterial({ color: cols[i % 4], roughness: 0.8 }), { pos: [((i * 37) % 7 - 3) * 0.015, 0.035 + i * 0.075, 0], rot: [0, ((i * 13) % 5 - 2) * 0.04, 0] }));
  return g;
}
// Grappe de ballons de fête.
export function ballons(seed = 1) {
  const g = new THREE.Group(); const cols = ['#e84a6a', '#f2c84a', '#4a9ae8', '#5cc48a', '#b07ae8'];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + seed, p = [Math.cos(a) * 0.35, 3.2 + (i % 3) * 0.35, Math.sin(a) * 0.35];
    const b = mesh(new THREE.SphereGeometry(0.42, 20, 16), new THREE.MeshPhysicalMaterial({ color: cols[(i + seed) % 5], roughness: 0.25, clearcoat: 0.8 }), { pos: p }); b.scale.set(1, 1.18, 1); g.add(b);
    const s = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...p).add(new THREE.Vector3(0, -0.5, 0)), new THREE.Vector3(0, 0, 0)]), new THREE.LineBasicMaterial({ color: '#dddddd' })); g.add(s);
  }
  return g;
}
// Copie d'examen avec une grosse marque rouge (sans chiffre lisible).
export function copie() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 340; const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, 256, 340); x.fillStyle = '#9aa4b0';
  for (let i = 0; i < 12; i++) x.fillRect(24, 90 + i * 20, 150 + ((i * 37) % 60), 4);
  x.strokeStyle = '#d4202a'; x.lineWidth = 9; x.beginPath(); x.ellipse(190, 50, 42, 30, -0.2, 0, 7); x.stroke();
  x.beginPath(); x.moveTo(168, 36); x.lineTo(212, 64); x.moveTo(212, 36); x.lineTo(168, 64); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return mesh(new THREE.PlaneGeometry(0.75, 1.0), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }), { shadow: false });
}
