// Épisode 04 « L'élève en trop » : Sacha, ses camarades, les deux maîtresses et les élèves de la classe.
// Règle de couleur : SACHA est le seul élève en rouge (comme sa chaise). Aucun autre élève n'en porte.
import * as THREE from 'three';
import { buildRig, rbox, mesh, std, hairCap, GOLD } from './body.js';
import { fabric, denim, ribbed, stripes, rng } from './textures.js';
import { sleeve, pantLeg, sneaker, bareArm, bareLeg } from './outfit.js';
import { curlVolume, onEllipsoid, lock as meche } from './hair.js';
import { hairShell, topBlock, waist, relaxedArms, MAT as M } from './characters.js';
import { adulte } from './characters_ep03.js';

// Mèche : on retourne les triangles de hair.js (orientés vers l'intérieur), sinon la mèche sort grise.
function lock(...a) {
  const m = meche(...a), ix = m.geometry.index;
  for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); }
  return m;
}

const tissu = (c, seed, o = {}) => M(null, fabric(c, { grain: 0.09, seed }), { roughness: 0.92, ...o });
// Cheveux : reflet de la même teinte (pas de mèches grises), visibles des deux côtés.
const cheveux = (c) => new THREE.MeshPhysicalMaterial({
  color: c, roughness: 0.55, sheen: 0.6, sheenRoughness: 0.45, side: THREE.DoubleSide,
  sheenColor: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.25),
});

// Lunettes rondes posées sur les yeux (texture du visage : yeux à ±226/1024 et 556/1024).
function lunettes(rig, c = '#2a2420', { r = 0.27, tube = 0.024 } = {}) {
  const d = rig.dims, z = d.headD / 2 + 0.045, y = -0.043 * d.headH, m = std(c, { roughness: 0.35 });
  for (const sx of [-1, 1]) {
    rig.head.add(mesh(new THREE.TorusGeometry(r, tube, 10, 40), m, { pos: [sx * 0.221 * d.headW, y, z - 0.03], rot: [0, sx * 0.2, 0] }));
    const br = new THREE.CatmullRomCurve3([[0.221 * d.headW + r, y + 0.04, z - 0.09], [d.headW * 0.468, y + 0.05, d.headD * 0.3], [d.headW * 0.5, y + 0.05, 0]].map(([a, b, c]) => new THREE.Vector3(sx * a, b, c)));
    rig.head.add(mesh(new THREE.TubeGeometry(br, 20, tube * 0.8, 8), m));
  }
  rig.head.add(mesh(rbox(0.2, 0.035, 0.03, 0.012), m, { pos: [0, y + 0.03, z + 0.02] }));
}

// Coiffures d'enfants. Chacune pose la calotte puis le volume.
const calotte = (rig, m, o = {}) => rig.head.add(hairCap(rig.dims, m, { front: 0.6, side: 0.02, back: -0.72, scale: 1.02, ...o }));
const dome = (rig, m, { y = 0.32, h = 0.25, w = 0.525, z = 0.535 } = {}) => rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), m, { pos: [0, rig.dims.headH * y, -0.05], scale: [rig.dims.headW * w, rig.dims.headH * h, rig.dims.headD * z] }));
const COIFFES = {
  // frange en mèches, un peu en bataille
  bataille(rig, c) {
    const m = cheveux(c); calotte(rig, m); dome(rig, m, { h: 0.27 });
    [[-0.62, -0.05, 0.4], [-0.32, 0.02, 0.34], [0.02, 0.1, 0.36], [0.34, 0.14, 0.32], [0.56, 0.06, 0.42]].forEach(([x, dx, y]) => rig.head.add(lock([[x, 0.86, 0.3], [x + dx * 0.4, 0.74, 0.66], [x + dx, 0.56, 0.78], [x + dx * 1.6, y, 0.79]], 0.2, m, { flat: 0.42, tip: 0.3 })));
    [[-0.4, 0.3], [0.05, -0.1], [0.42, 0.22]].forEach(([x, z], i) => rig.head.add(lock([[x, 0.82, z], [x + 0.06, 1.0, z + 0.05], [x + (i - 1) * 0.16, 1.12, z + 0.14]], 0.17, m, { flat: 0.6, tip: 0.2 })));
  },
  // court et net, raie sur le côté
  court(rig, c) {
    const m = cheveux(c); calotte(rig, m, { front: 0.62, side: 0.12, back: -0.55 }); dome(rig, m, { h: 0.22 });
    rig.head.add(lock([[-0.6, 0.78, 0.5], [-0.1, 0.92, 0.62], [0.42, 0.82, 0.6], [0.72, 0.62, 0.52]], 0.2, m, { flat: 0.42, tip: 0.5 }));
  },
  // coupe au bol
  bol(rig, c) {
    const m = cheveux(c), d = rig.dims; calotte(rig, m, { front: 0.5, side: -0.05, back: -0.6, scale: 1.03 }); dome(rig, m, { h: 0.27, w: 0.54, z: 0.55 });
    for (let i = 0; i < 6; i++) { const x = -0.66 + i * 0.264; rig.head.add(lock([[x, 0.8, 0.5], [x * 1.02, 0.62, 0.76], [x * 1.04, 0.3, 0.8 - Math.abs(x) * 0.06]], 0.17, m, { flat: 0.36, tip: 0.85 })); }
    for (const sx of [-1, 1]) rig.head.add(lock([[sx * 0.7, 0.72, 0.2], [sx * d.headW * 0.52, 0.4, 0.2], [sx * d.headW * 0.525, -0.02, 0.2]], 0.24, m, { flat: 0.5, tip: 0.8 }));
  },
  boucles(rig, c) {
    const d = rig.dims, m = cheveux(c); calotte(rig, m, { side: 0.15 }); dome(rig, m, { h: 0.26 });
    const c0 = new THREE.Vector3(0, d.headH * 0.31, -0.06), keep = (v) => v.y > 0.05 + (v.z > 0.35 ? 0.25 : 0) || (v.z < -0.2 && v.y > -0.4);
    rig.head.add(curlVolume(onEllipsoid(c0, new THREE.Vector3(d.headW * 0.56, d.headH * 0.39, d.headD * 0.58), keep, 0.2), { count: 700, size: 0.17, tube: 0.36, turns: 1.8, height: 0.55, color: c, sheen: new THREE.Color(c).lerp(new THREE.Color('#d79a5a'), 0.4), sheenK: 0.3, seed: 61, variety: 0.35 }));
  },
  // longs et lisses, frange droite, serre-tête
  longs(rig, c, { bandeau = null } = {}) {
    const m = cheveux(c), d = rig.dims; calotte(rig, m, { front: 0.6, side: -0.3, back: -0.95, scale: 1.03 }); dome(rig, m, { h: 0.27, w: 0.54, z: 0.55 });
    rig.head.add(hairShell(d, m, { y0: 0.5, y1: -1.35, r0: 1.05, r1: 1.02, open: 1.05, flare: 0.04, zs: 0.98 }));
    for (const sx of [-1, 1]) rig.head.add(lock([[sx * 0.62, 0.8, 0.45], [sx * 0.9, 0.45, 0.5], [sx * 0.93, -0.2, 0.46], [sx * 0.86, -1.1, 0.42]], 0.2, m, { flat: 0.5, tip: 0.5 }));
    for (let i = 0; i < 5; i++) { const x = -0.54 + i * 0.27; rig.head.add(lock([[x, 0.84, 0.45], [x * 1.05, 0.64, 0.76], [x * 1.08, 0.36, 0.8 - Math.abs(x) * 0.05]], 0.165, m, { flat: 0.34, tip: 0.8 })); }
    if (bandeau) rig.head.add(mesh(new THREE.TorusGeometry(1, 0.055, 10, 48, Math.PI), std(bandeau, { roughness: 0.5 }), { pos: [0, 0.32, 0.02], rot: [0.12, 0, 0], scale: [d.headW * 0.545, d.headH * 0.4, 1.4] }));
  },
  // deux chignons hauts
  macarons(rig, c, { elastique = '#f4c842' } = {}) {
    const m = cheveux(c), d = rig.dims; calotte(rig, m, { front: 0.62, side: -0.05, back: -0.8 }); dome(rig, m, { h: 0.23 });
    for (const sx of [-1, 1]) {
      rig.head.add(mesh(new THREE.SphereGeometry(0.33, 24, 18), m, { pos: [sx * 0.6, d.headH * 0.58, -0.1] }));
      rig.head.add(mesh(new THREE.TorusGeometry(0.2, 0.055, 10, 24), std(elastique, { roughness: 0.6 }), { pos: [sx * 0.51, d.headH * 0.47, -0.08], rot: [Math.PI / 2 - 0.15, sx * 0.45, 0] }));
      rig.head.add(lock([[sx * 0.05, 0.86, 0.5], [sx * 0.4, 0.74, 0.7], [sx * 0.74, 0.44, 0.7], [sx * 0.84, 0.1, 0.62]], 0.13, m, { flat: 0.4, tip: 0.35 }));
    }
  },
  // queue de cheval
  queue(rig, c, { elastique = '#6cc3b5' } = {}) {
    const m = cheveux(c), d = rig.dims; calotte(rig, m, { front: 0.62, side: -0.05, back: -0.75 }); dome(rig, m, { h: 0.23 });
    rig.head.add(mesh(new THREE.TorusGeometry(0.17, 0.06, 10, 24), std(elastique, { roughness: 0.6 }), { pos: [0, d.headH * 0.36, -d.headD * 0.56], rot: [0.5, 0, 0] }));
    rig.head.add(lock([[0, d.headH * 0.36, -d.headD * 0.5], [0, d.headH * 0.32, -d.headD * 0.68], [0, -0.2, -d.headD * 0.72], [0, -0.95, -d.headD * 0.6]], 0.28, m, { flat: 0.7, tip: 0.3 }));
    rig.head.add(lock([[-0.3, 0.86, 0.5], [0.1, 0.8, 0.7], [0.55, 0.58, 0.76], [0.84, 0.22, 0.62]], 0.17, m, { flat: 0.4, tip: 0.35 }));
  },
};

// Enfant de l'épisode : proportions communes, haut, bas, chaussures, coiffure.
function ecolier({ name, skin, face = {}, dims = {}, haut, manches = 'long', poignet = null, bas, jupe = false, chaussures = {}, coiffe, couleur, coiffeOpt = {} }) {
  const rig = buildRig({
    name, skin,
    dims: { legH: 1.22, legW: 0.5, legD: 0.52, torsoW: 1.05, torsoH: 1.12, torsoD: 0.6, armW: 0.39, armL: 1.02, headW: 1.78, headH: 1.68, headD: 1.54, ...dims },
    face: { lashes: 'short', liner: false, wing: 0, lipsNatural: true, lipGloss: 0.2, eyeW: 154, eyeH: 144, browThick: 28, blush: 'rgba(230,110,90,0.32)', ...face },
  });
  const d = rig.dims;
  topBlock(rig, haut, { h: 1, w: 1.06, d: 1.08 });
  for (const sd of ['L', 'R']) {
    if (manches === 'court') { sleeve(rig, sd, haut, { w: 1.22, len: d.armL * 0.45 }); bareArm(rig, sd, d.armL * 0.38); }
    else sleeve(rig, sd, haut, { w: 1.24, len: d.armL - 0.1 });
  }
  if (poignet) {
    rig.torso.add(mesh(rbox(d.torsoW * 1.08, 0.15, d.torsoD * 1.1, 0.06), poignet, { pos: [0, 0.07, 0] }));
    rig.torso.add(mesh(rbox(d.headW * 0.42 + 0.14, 0.14, Math.min(d.headD * 0.42 + 0.14, d.torsoD * 1.3), 0.06), poignet, { pos: [0, d.torsoH + 0.02, 0] }));
  }
  if (jupe) { rig.hips.add(mesh(rbox(d.torsoW * 1.1, 0.72, d.torsoD * 1.2, 0.13), bas, { pos: [0, -0.24, 0] })); for (const sd of ['L', 'R']) bareLeg(rig, sd, 0.55, 0.2); }
  else { waist(rig, bas, 0.26); for (const sd of ['L', 'R']) pantLeg(rig, sd, bas, { w: 1.1, bottom: 0.2 }); }
  for (const sd of ['L', 'R']) sneaker(rig, sd, { upper: '#f4f4f2', sole: '#ffffff', ...chaussures });
  COIFFES[coiffe](rig, couleur, coiffeOpt);
  relaxedArms(rig);
  return rig;
}

// =========================================================== SACHA (11 ans), le seul en rouge
export function sacha({ sac = false } = {}) {
  const rouge = tissu('#d8322a', 101);
  const rig = ecolier({
    name: 'Sacha', skin: '#f0c4a2', dims: { legH: 1.28 },
    face: { skinShade: '#c08a68', brow: '#2e1c12', iris: '#4f6f3c', irisLight: '#a6c078', lips: '#d08a7a', lipsDark: '#9a5648', freckles: 0.5 },
    haut: rouge, poignet: M(null, ribbed('#b32620', { ribs: 26 }), { roughness: 0.95 }),
    bas: M(null, denim('#3f5577', { seed: 102 }), { roughness: 0.9 }),
    chaussures: { accent: '#d8322a', sole: '#8a8f98' }, coiffe: 'bataille', couleur: '#3a2418',
  });
  const d = rig.dims;
  // bande crème sur la poitrine
  rig.torso.add(mesh(rbox(d.torsoW * 1.075, 0.15, d.torsoD * 1.1, 0.04), tissu('#f3ead8', 103), { pos: [0, d.torsoH * 0.56, 0] }));
  if (sac) {
    const bleu = tissu('#2b3a5c', 104, { roughness: 0.85 });
    rig.torso.add(mesh(rbox(d.torsoW * 0.86, d.torsoH * 0.86, 0.42, 0.14), bleu, { pos: [0, d.torsoH * 0.52, -d.torsoD * 0.5 - 0.24] }));
    rig.torso.add(mesh(rbox(d.torsoW * 0.6, 0.36, 0.14, 0.08), bleu, { pos: [0, d.torsoH * 0.3, -d.torsoD * 0.5 - 0.5] }));
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.11, d.torsoH * 0.98, d.torsoD * 1.2, 0.03), std('#1c2740', { roughness: 0.7 }), { pos: [sx * d.torsoW * 0.28, d.torsoH * 0.54, 0] }));
  }
  return rig;
}

// =========================================================== CAMARADES
export const ines = () => ecolier({
  name: 'Inès', skin: '#c8925f', face: { skinShade: '#93603d', lashes: 'long', brow: '#1c100a', iris: '#4a2814', irisLight: '#a06a3a', lips: '#c4706a', lipsDark: '#8a4440' },
  haut: tissu('#8a5cc8', 111), bas: tissu('#4a3a78', 112), jupe: true, chaussures: { upper: '#f4c842' },
  coiffe: 'longs', couleur: '#1c120c', coiffeOpt: { bandeau: '#f4c842' },
});
export const tom = () => ecolier({
  name: 'Tom', skin: '#f4cfb2', face: { skinShade: '#c8957a', brow: '#a8793e', iris: '#3a78b0', irisLight: '#9ad0f0', freckles: 1, lips: '#d8907e', lipsDark: '#a05e50' },
  haut: M(null, stripes('#2f6fd0', '#f2f4f8', { n: 7, repeat: [1, 1.4] }), { roughness: 0.92 }), manches: 'court',
  bas: tissu('#c9a878', 114), chaussures: { upper: '#ffffff', accent: '#2f6fd0' }, coiffe: 'court', couleur: '#d9a850',
});
export const malo = () => ecolier({
  name: 'Malo', skin: '#7a4a2c', face: { skinShade: '#54301c', brow: '#140c08', iris: '#3a2210', irisLight: '#8a5a30', lips: '#a0604e', lipsDark: '#6a3a30' },
  haut: tissu('#f08a24', 116), manches: 'court', bas: M(null, denim('#5f7fae', { seed: 117 }), { roughness: 0.9 }),
  chaussures: { upper: '#2a2a2e', accent: '#f08a24' }, coiffe: 'boucles', couleur: '#1a100a',
});
export const jade = () => ecolier({
  name: 'Jade', skin: '#f2cfae', face: { skinShade: '#c4946e', lashes: 'long', brow: '#17100c', iris: '#2e1c12', irisLight: '#7a5230', lips: '#d0787a', lipsDark: '#964c50', eyeTilt: 0.1 },
  haut: tissu('#2fa36a', 118), poignet: M(null, ribbed('#268a59', { ribs: 26 }), { roughness: 0.95 }),
  bas: tissu('#e8e2d4', 119), chaussures: { upper: '#2fa36a' }, coiffe: 'macarons', couleur: '#15110f',
});
// Basile : très pâle, cernes, lunettes, tout en gris. Le coupable idéal.
export function basile() {
  const rig = ecolier({
    name: 'Basile', skin: '#f3dccb', dims: { torsoW: 0.98, torsoH: 1.06, legH: 1.16 },
    face: { skinShade: '#c8a894', brow: '#8a7a68', iris: '#7a8894', irisLight: '#c4d0da', eyeshadow: 'rgba(110,90,130,0.42)', lips: '#cfa294', lipsDark: '#9a7468', blush: 'rgba(200,140,140,0.12)' },
    haut: tissu('#8f959e', 121), poignet: M(null, ribbed('#7b818a', { ribs: 26 }), { roughness: 0.95 }),
    bas: tissu('#4c5058', 122), chaussures: { upper: '#5a5e66', sole: '#d8d8d8', laces: '#d8d8d8' }, coiffe: 'bol', couleur: '#b7a88e',
  });
  lunettes(rig, '#3a3432');
  return rig;
}

// Élèves de la classe, variés par une graine. Jamais de rouge.
export function eleve({ seed = 1 } = {}) {
  const r = rng(seed * 13 + 5); for (let i = 0; i < 4; i++) r();
  const pick = (a) => a[Math.floor(r() * a.length)];
  const fille = seed % 2 === 0;
  const skin = pick(['#f4d2b6', '#f0c4a2', '#d9a47c', '#b87a52', '#8a5634', '#6a3e22']);
  const fonce = ['#8a5634', '#6a3e22'].includes(skin);
  const couleur = fonce ? pick(['#140d09', '#1c120c']) : pick(['#1c120c', '#3a2418', '#6a4224', '#b07c3c', '#d9b060']);
  const teinte = ['#3a8ae8', '#2fb3a0', '#f4c842', '#9a6ad8', '#6a9ad0', '#8ab84a', '#e89ab8', '#5a6a8a'][(seed * 3) % 8];
  const jupe = fille && r() > 0.5;
  const rig = ecolier({
    name: 'Élève ' + seed, skin,
    face: { brow: new THREE.Color(couleur).multiplyScalar(0.8).getStyle(), lashes: fille ? 'long' : 'short', iris: pick(['#5a3216', '#3a6a8a', '#4e6a3a', '#3a2210']), freckles: r() > 0.6 ? 0.8 : 0 },
    haut: tissu(teinte, seed + 200), manches: r() > 0.5 ? 'court' : 'long',
    bas: jupe ? tissu(pick(['#33415c', '#5a4a78', '#4a6a5a']), seed + 230) : M(null, denim(pick(['#5f7fae', '#3f5577', '#6a6e78']), { seed: seed + 260 }), { roughness: 0.9 }), jupe,
    chaussures: { upper: pick(['#f4f4f2', '#2a2a2e', '#e8d9b8']) },
    coiffe: fille ? pick(['longs', 'queue', 'macarons', 'queue']) : (fonce ? pick(['boucles', 'court']) : pick(['bataille', 'court', 'bol'])), couleur,
  });
  if (seed % 7 === 3) lunettes(rig, '#2a4a6a');
  return rig;
}

// =========================================================== LES MAÎTRESSES
// n° 1 : chignon serré, tailleur anthracite, lunettes fines. Douce et froide.
export function maitresse() {
  const rig = adulte({
    name: 'La maîtresse', skin: '#efcdb4', fem: true,
    face: { skinShade: '#c09a80', brow: '#2a2220', iris: '#5e7484', irisLight: '#b4c8d4', eyeshadow: 'rgba(90,80,110,0.4)', lips: '#a8424c', lipsDark: '#702a34', lipGloss: 0.4, wing: 0.9, blush: 'rgba(200,110,110,0.14)' },
    top: tissu('#39414f', 131, { roughness: 0.85 }), bottom: tissu('#2b313c', 132, { roughness: 0.85 }), skirt: true,
    shoes: { upper: '#17181c', sole: '#0c0c0e', laces: '#17181c', sw: 0.95 },
    hair: (rig, d) => {
      const m = cheveux('#2c2320');
      rig.head.add(hairCap(d, m, { front: 0.66, side: 0.02, back: -0.8, scale: 1.025 }));
      rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), m, { pos: [0, d.headH * 0.33, -0.05], scale: [d.headW * 0.515, d.headH * 0.22, d.headD * 0.525] }));
      rig.head.add(mesh(new THREE.SphereGeometry(0.42, 28, 20), m, { pos: [0, d.headH * 0.44, -d.headD * 0.46] }));
      rig.head.add(mesh(new THREE.TorusGeometry(0.33, 0.07, 10, 32), std('#14100e', { roughness: 0.6 }), { pos: [0, d.headH * 0.36, -d.headD * 0.38], rot: [0.9, 0, 0] }));
    },
  });
  const d = rig.dims, creme = tissu('#efe9dc', 133);
  rig.torso.add(mesh(rbox(0.34, d.torsoH * 0.62, 0.05, 0.02), creme, { pos: [0, d.torsoH * 0.68, d.torsoD * 0.535] }));        // chemisier
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.2, 0.68, 0.06, 0.02), tissu('#444d5d', 134), { pos: [sx * 0.24, d.torsoH * 0.68, d.torsoD * 0.55], rot: [0, 0, sx * 0.2] })); // revers
  rig.torso.add(mesh(new THREE.SphereGeometry(0.065, 16, 12), GOLD(), { pos: [0, d.torsoH * 0.93, d.torsoD * 0.58] }));     // broche
  lunettes(rig, '#1d1d22', { r: 0.26, tube: 0.016 });
  return rig;
}
// n° 2 (la boucle) : même allure, autres couleurs. Cheveux roux, gilet moutarde.
export function maitresse2() {
  const rig = adulte({
    name: 'La maîtresse n° 2', skin: '#f3d3bc', fem: true,
    face: { skinShade: '#c89c84', brow: '#8a4a24', iris: '#4a7a4a', irisLight: '#a8d098', lips: '#c86a5a', lipsDark: '#8a3e34', lipGloss: 0.5, freckles: 0.7 },
    top: tissu('#d9a032', 141, { roughness: 0.9 }), bottom: tissu('#6a4a3a', 142, { roughness: 0.9 }), skirt: true,
    shoes: { upper: '#6a4030', sole: '#3a241a', laces: '#6a4030', sw: 0.95 },
    hair: (rig, d) => {
      const m = cheveux('#a8502a');
      rig.head.add(hairCap(d, m, { front: 0.62, side: -0.25, back: -0.9, scale: 1.03 }));
      rig.head.add(hairShell(d, m, { y0: 0.55, y1: -0.75, r0: 1.05, r1: 1.12, open: 1.0, flare: 0.06, zs: 0.96 }));
      rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), m, { pos: [0, d.headH * 0.33, -0.05], scale: [d.headW * 0.53, d.headH * 0.24, d.headD * 0.54] }));
      rig.head.add(lock([[-0.4, 0.9, 0.35], [0.1, 0.86, 0.66], [0.6, 0.62, 0.78], [0.88, 0.2, 0.62]], 0.2, m, { flat: 0.4, tip: 0.4 }));
    },
  });
  const d = rig.dims;
  rig.torso.add(mesh(rbox(0.34, d.torsoH * 0.94, 0.05, 0.02), tissu('#f6efe2', 143), { pos: [0, d.torsoH * 0.5, d.torsoD * 0.535] }));
  return rig;
}

export const CATALOGUE_EP04 = { sacha, ines, tom, malo, jade, basile, eleve, maitresse, maitresse2 };
