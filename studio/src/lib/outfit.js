// Pièces de vêtements réutilisables, posées sur le squelette (buildRig).
import * as THREE from 'three';
import { rbox, mesh, std, GOLD } from './body.js';

// Manche : couvre le bras depuis l'épaule ; option poignet retroussé.
export function sleeve(rig, side, mat, { len, w = 1.12, cuff = null, cuffH = 0.14, puff = 1, flare = 1 } = {}) {
  const d = rig.dims, piv = rig.arms[side];
  const L = len ?? d.armL - d.armW * 0.15;
  const geo = rbox(d.armW * w * puff, L, d.armW * w * puff, 0.16, 5).clone();
  if (flare !== 1) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / L; const k = 1 + (flare - 1) * Math.sin(Math.PI * Math.min(1, t * 1.15)) ; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); }
  piv.add(mesh(geo, mat, { pos: [0, -L / 2 + d.armW * 0.18, 0] }));
  if (cuff) piv.add(mesh(rbox(d.armW * w * puff + 0.06, cuffH, d.armW * w * puff + 0.06, 0.06), cuff, { pos: [0, -L + d.armW * 0.18 + cuffH / 2 - 0.02, 0] }));
}

// Bras nu (peau) : remplit le bras sous une manche courte ou sans manche.
export function bareArm(rig, side, from = 0) {
  const d = rig.dims, piv = rig.arms[side];
  const L = d.armL - from;
  piv.add(mesh(rbox(d.armW * 0.92, L, d.armW * 0.92, 0.12), rig.skin, { pos: [0, -from - L / 2 + 0.05, 0] }));
}

// Jambe de pantalon (droite ou large), du bassin à la cheville.
export function pantLeg(rig, side, mat, { w = 1.05, bottom = 0.22, flare = 1, cuff = null } = {}) {
  const d = rig.dims, piv = rig.legs[side];
  const L = d.legH - bottom;
  const geo = rbox(d.legW * w, L, d.legD * w, 0.1, 4).clone();
  if (flare !== 1) { // évase vers le bas
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / L; const k = 1 + (flare - 1) * Math.max(0, t); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    geo.computeVertexNormals();
  }
  piv.add(mesh(geo, mat, { pos: [0, -L / 2, 0] }));
  if (cuff) piv.add(mesh(rbox(d.legW * w * flare + 0.04, 0.14, d.legD * w * flare + 0.04, 0.06), cuff, { pos: [0, -L + 0.06, 0] }));
}

export function bareLeg(rig, side, from = 0, to = 0.2) {
  const d = rig.dims, piv = rig.legs[side];
  const L = d.legH - from - to;
  piv.add(mesh(rbox(d.legW * 0.82, L, d.legD * 0.82, 0.14), rig.skin, { pos: [0, -from - L / 2, 0] }));
}

// Basket épaisse.
export function sneaker(rig, side, { upper = '#f4f2ee', sole = '#ffffff', accent = null, high = false, laces = '#ffffff', sw = 1 } = {}) {
  const d = rig.dims, piv = rig.legs[side];
  const g = new THREE.Group(); g.position.set(0, -d.legH, 0.06); piv.add(g);
  const W = d.legW * 1.02 * sw, Ln = d.legD * 1.45, H = high ? 0.42 : 0.3;
  g.add(mesh(rbox(W, H, Ln, 0.13), std(upper, { roughness: 0.55 }), { pos: [0, 0.06 + H / 2, 0.04] }));
  g.add(mesh(rbox(W + 0.04, 0.12, Ln + 0.06, 0.05), std(sole, { roughness: 0.6 }), { pos: [0, 0.06, 0.05] }));
  if (accent) {
    g.add(mesh(rbox(W + 0.012, H * 0.45, Ln * 0.55, 0.08), std(accent, { roughness: 0.5 }), { pos: [0, 0.2, -Ln * 0.18] }));
    g.add(mesh(rbox(W + 0.012, H * 0.35, Ln * 0.28, 0.08), std(accent, { roughness: 0.5 }), { pos: [0, 0.16, Ln * 0.33] }));
  }
  // lacets
  for (let k = 0; k < 3; k++) g.add(mesh(rbox(W * 0.55, 0.03, 0.05, 0.012), std(laces), { pos: [0, 0.06 + H - 0.01 - k * 0.012, Ln * 0.05 + k * 0.1], rot: [-0.25, 0, 0] }));
  return g;
}

// Créole dorée à l'oreille.
export function hoops(rig, { r = 0.09, tube = 0.016 } = {}) {
  const d = rig.dims;
  for (const s of [-1, 1]) rig.head.add(mesh(new THREE.TorusGeometry(r, tube, 10, 32), GOLD(), { pos: [s * (d.headW / 2 + 0.03), -0.2 - r, 0.02], rot: [0, Math.PI / 2, 0] }));
}

// Bouton (rond plat).
export function button(parent, pos, { r = 0.04, mat = GOLD() } = {}) {
  parent.add(mesh(new THREE.CylinderGeometry(r, r, 0.025, 20), mat, { pos, rot: [Math.PI / 2, 0, 0] }));
}

// Chaîne fine (collier) : maillons le long d'un arc devant le torse.
export function chain(parent, { y, depth, width, drop = 0.18, links = 26, mat, r = 0.025 }) {
  for (let i = 0; i <= links; i++) {
    const t = i / links, x = (t - 0.5) * width, yy = y - drop * (1 - Math.pow((t - 0.5) * 2, 2));
    parent.add(mesh(new THREE.TorusGeometry(r, r * 0.35, 6, 12), mat, { pos: [x, yy, depth], rot: [0, i % 2 ? Math.PI / 2 : 0, Math.atan2(-drop * 2 * (t - 0.5) * 4, width)] , shadow: false }));
  }
}
