// Catalogue des personnages. Chaque fonction renvoie un rig prêt à poser dans une scène.
// Personnages réutilisables d'un épisode à l'autre : changer la tenue ou la coiffure = changer quelques lignes.
import * as THREE from 'three';
import { buildRig, rbox, mesh, std, GOLD, SILVER, hairCap, headGeometry } from './body.js';
import { shade } from './face.js';
import { fabric, denim, ribbed, hairStrands, cableKnit, stripes, tartan } from './textures.js';
import { sleeve, pantLeg, sneaker, hoops, button, bareArm, bareLeg, chain } from './outfit.js';
import { boxBraids, curlVolume, onEllipsoid, lock, rope, hairMat } from './hair.js';

const M = (color, tex, o = {}) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.85, ...tex, ...o, ...(tex ? {} : { color }) });

// =========================================================== LINA
export function lina() {
  const skin = '#b8784c';
  const rig = buildRig({
    name: 'Lina', skin,
    face: {
      skinShade: '#8e5a37', brow: '#24150d',
      lashes: 'long', liner: true, wing: 1, lips: '#d4877c', lipsDark: '#8a3f3c', lipGloss: 1, iris: '#5c3218', irisLight: '#b9793f',
      blush: 'rgba(230,100,75,0.45)', freckles: 1, eyeshadow: 'rgba(120,70,40,0.35)',
      babyHair: { y: 128, color: '#1e120b' },
    },
  });
  const d = rig.dims;
  const denimT = denim('#6a83a8');
  const jean = M(null, denimT, { roughness: 0.9 });
  const white = M(null, ribbed('#f1efea'), { roughness: 0.9 });
  const beige = M(null, fabric('#c3a57b', { grain: 0.12 }), { roughness: 0.92 });

  // torse : crop top blanc côtelé + ventre
  rig.torso.add(mesh(rbox(d.torsoW * 0.96, d.torsoH * 0.62, d.torsoD * 0.96, 0.14), white, { pos: [0, d.torsoH * 0.69, 0] }));
  rig.torso.add(mesh(rbox(d.torsoW * 0.9, d.torsoH * 0.42, d.torsoD * 0.88, 0.14), rig.skin, { pos: [0, d.torsoH * 0.22, 0] }));
  rig.torso.add(mesh(new THREE.SphereGeometry(0.025, 10, 8), std('#7a4a2e'), { pos: [0, d.torsoH * 0.17, d.torsoD * 0.44] })); // nombril
  // veste en jean ouverte, oversize
  const J = new THREE.Group(); rig.torso.add(J);
  const jH = d.torsoH * 0.8, jy = d.torsoH * 0.6, jW = d.torsoW * 1.16, jD = d.torsoD * 1.18;
  J.add(mesh(rbox(jW, jH, 0.2, 0.09), jean, { pos: [0, jy, -jD / 2 + 0.1] })); // dos
  for (const s of [-1, 1]) {
    J.add(mesh(rbox(0.2, jH, jD, 0.09), jean, { pos: [s * (jW / 2 - 0.1), jy, 0] })); // côtés
    J.add(mesh(rbox(jW * 0.3, jH, 0.18, 0.08), jean, { pos: [s * jW * 0.36, jy, jD / 2 - 0.06], rot: [0, -s * 0.14, 0] })); // pans avant
    J.add(mesh(rbox(jW * 0.2, 0.13, 0.06, 0.03), jean, { pos: [s * jW * 0.36, jy + jH * 0.2, jD / 2 + 0.05], rot: [0.15, -s * 0.14, 0] })); // rabat de poche
    J.add(mesh(rbox(jW * 0.18, 0.2, 0.03, 0.02), jean, { pos: [s * jW * 0.36, jy + jH * 0.1, jD / 2 + 0.035], rot: [0, -s * 0.14, 0] })); // poche
    button(J, [s * jW * 0.36, jy + jH * 0.15, jD / 2 + 0.085], { r: 0.03 });
    J.add(mesh(rbox(jW * 0.2, 0.08, 0.36, 0.035), jean, { pos: [s * jW * 0.27, d.torsoH + 0.1, 0.18], rot: [0.1, -s * 0.35, s * 0.35] })); // col
    J.add(mesh(rbox(jW * 0.46, 0.2, jD, 0.09), jean, { pos: [s * jW * 0.28, d.torsoH * 0.98, 0] })); // épaules
    J.add(mesh(rbox(jW * 0.32, 0.15, 0.2, 0.06), jean, { pos: [s * jW * 0.36, jy - jH / 2 + 0.06, jD / 2 - 0.04], rot: [0, -s * 0.14, 0] })); // ceinture de veste
    for (let k = 0; k < 2; k++) button(J, [s * jW * 0.24, jy - jH * 0.08 - k * 0.3, jD / 2 + 0.03], { r: 0.035 });
  }
  J.add(mesh(rbox(jW + 0.02, 0.15, 0.22, 0.06), jean, { pos: [0, jy - jH / 2 + 0.06, -jD / 2 + 0.1] }));
  for (const s of ['L', 'R']) sleeve(rig, s, jean, { w: 1.45, len: d.armL - 0.14, flare: 1.12, cuff: jean, cuffH: 0.2 });
  rig.pose({ armL: [0, 0, -0.1], armR: [0, 0, 0.1] });
  // pantalon cargo large
  rig.hips.add(mesh(rbox(d.torsoW * 0.98, 0.26, d.torsoD * 1.02, 0.08), beige, { pos: [0, 0.02, 0] }));
  for (const s of ['L', 'R']) {
    pantLeg(rig, s, beige, { w: 1.14, bottom: 0.16, flare: 1.16 });
    const sx = s === 'L' ? -1 : 1, pk = new THREE.Group(); pk.position.set(sx * d.legW * 0.62, -d.legH * 0.52, 0.02); rig.legs[s].add(pk);
    pk.add(mesh(rbox(0.13, 0.56, 0.48, 0.06), beige)); // poche cargo
    pk.add(mesh(rbox(0.15, 0.14, 0.5, 0.05), beige, { pos: [sx * 0.02, 0.27, 0], rot: [0, 0, sx * 0.08] })); // rabat
    rig.legs[s].add(mesh(rbox(d.legW * 1.3, 0.2, d.legD * 1.3, 0.09), beige, { pos: [0, -d.legH + 0.3, 0] })); // bas qui tombe sur la chaussure
    sneaker(rig, s, { upper: '#f5f3ef', sole: '#ffffff', laces: '#efefef', sw: 1.05 });
  }
  hoops(rig, { r: 0.07 });
  // cheveux : calotte + tresses
  const hm = hairMat('#2a1810');
  const capMat = std('#1e120b', { roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#4a3020') });
  rig.head.add(hairCap(d, capMat, { front: 0.74, side: 0.1, back: -0.55, scale: 1.02 }));
  rig.head.add(boxBraids(d, headGeometry(d), { color: '#22140d', length: 2.9, cuffs: 0.18, r: 0.082 }));
  rig.hairMat = hm;
  return rig;
}


// =========================================================== LOUIS (épisode 02 : 18 ans, veste varsity)
// tenue : 'varsity' (fiche de référence). D'autres tenues (bureau, maison, manteau du double) s'ajoutent ici.
function patchN(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.font = `900 ${size * 0.92}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.11; g.strokeStyle = '#f4f2ee'; g.strokeText('N', size / 2, size * 0.54);
  g.lineWidth = size * 0.05; g.strokeStyle = '#1b1f3a'; g.strokeText('N', size / 2, size * 0.54);
  g.fillStyle = '#f4f2ee'; g.fillText('N', size / 2, size * 0.54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function louis({ tenue = 'varsity', age = null } = {}) {
  age = age ?? ({ varsity: 18, chemise: 22 }[tenue] || 25);
  const rig = buildRig({
    name: 'Louis', skin: '#c98a56',
    face: {
      skinShade: '#9a6238', brow: '#1a100a', browThick: 50, lashes: 'short', liner: true, wing: 0.25,
      eyeW: 150, eyeH: 104, iris: '#4a2814', irisLight: '#a8703c', lipsNatural: true, lips: '#a8664c', lipsDark: '#7a4532', lipGloss: 0,
      blush: 'rgba(200,90,60,0.10)', browGap: 165, mole: [318, 700],
    },
  });
  const d = rig.dims;
  rig.tenue = tenue; rig.age = age;
  const navy = M(null, fabric('#141627', { grain: 0.14, seed: 21 }), { roughness: 0.95, sheen: 0.35, sheenColor: new THREE.Color('#3e4470') });
  const band = M(null, stripes('#1b1f3a', '#efede8', { n: 6, repeat: [1, 1] }), { roughness: 0.9 });
  const rib = M(null, ribbed('#1c203b', { ribs: 28 }), { roughness: 0.95 });
  const hood = M(null, fabric('#f1efeb', { grain: 0.1, seed: 23 }), { roughness: 0.95, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') });
  const jeanT = fabric('#30333a', { grain: 0.16, seed: 25, repeat: [4, 4] });
  const jean = M(null, jeanT, { roughness: 0.92 });
  const strap = std('#141416', { roughness: 0.6 });

  const hoodie = () => {
    topBlock(rig, hood, { h: 0.96, w: 1.0, d: 1.02, y0: d.torsoH * 0.04 });
    rig.torso.add(mesh(new THREE.TorusGeometry(0.5, 0.15, 16, 32), hood, { pos: [0, d.torsoH + 0.02, -0.08], rot: [Math.PI / 2 - 0.3, 0, 0], scale: [1.18, 1, 0.8] })); // capuche autour du cou
    rig.torso.add(mesh(rbox(d.torsoW * 0.92, 0.62, 0.36, 0.16), hood, { pos: [0, d.torsoH - 0.02, -d.torsoD * 0.66], rot: [0.28, 0, 0] })); // capuche (dos)
    for (const sx of [-1, 1]) {
      rig.torso.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), std('#e6e4df'), { pos: [sx * 0.13, d.torsoH * 0.8, d.torsoD * 0.53] })); // cordons
      rig.torso.add(mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 10), SILVER(), { pos: [sx * 0.13, d.torsoH * 0.8 - 0.28, d.torsoD * 0.53] }));
    }
  };
  const pendant = (depth = 0.55) => {
    chain(rig.torso, { y: d.torsoH * 0.99, depth: d.torsoD * depth, width: 0.52, drop: 0.3, links: 26, mat: SILVER(), r: 0.022 });
    rig.torso.add(mesh(rbox(0.1, 0.15, 0.03, 0.015), SILVER(), { pos: [0, d.torsoH * 0.99 - 0.38, d.torsoD * (depth + 0.01)] })); // pendentif rectangulaire
  };
  // veste / chemise / manteau ouvert : dos, côtés, pans avant, épaules ; long = descend sur les cuisses (accroché aux hanches)
  const openTop = (mat, { w = 1.16, dd = 1.18, h = 0.86, panel = 0.29, lapel = null, long = 0, hem = null } = {}) => {
    const G = new THREE.Group(); rig.torso.add(G);
    const jH = d.torsoH * h, jy = d.torsoH - jH / 2 + 0.02, jW = d.torsoW * w, jD = d.torsoD * dd;
    G.add(mesh(rbox(jW, jH, 0.2, 0.09), mat, { pos: [0, jy, -jD / 2 + 0.1] }));
    for (const s of [-1, 1]) {
      G.add(mesh(rbox(0.2, jH, jD, 0.09), mat, { pos: [s * (jW / 2 - 0.1), jy, 0] }));
      G.add(mesh(rbox(jW * panel, jH, 0.18, 0.08), mat, { pos: [s * jW * (0.5 - panel / 2 - 0.01), jy, jD / 2 - 0.06], rot: [0, -s * 0.08, 0] }));
      G.add(mesh(rbox(jW * 0.46, 0.2, jD, 0.09), mat, { pos: [s * jW * 0.28, d.torsoH * 0.97, 0] }));
      if (lapel) G.add(mesh(rbox(jW * 0.12, jH * 0.5, 0.06, 0.03), lapel, { pos: [s * jW * (0.5 - panel - 0.02), d.torsoH - jH * 0.25, jD / 2 + 0.01], rot: [0, -s * 0.25, -s * 0.18] }));
      else G.add(mesh(rbox(jW * 0.16, 0.08, 0.34, 0.035), mat, { pos: [s * jW * 0.24, d.torsoH + 0.09, 0.2], rot: [0.1, -s * 0.4, s * 0.35] })); // col
    }
    if (long) for (const sd of ['L', 'R']) { // pans longs : suivent chaque jambe
      const sx = sd === 'L' ? -1 : 1, lg = rig.legs[sd];
      lg.add(mesh(rbox(d.legW * 1.28, long, d.legD * 1.6, 0.08), mat, { pos: [sx * 0.1, -long / 2 + 0.1, -0.02] }));
      if (hem) lg.add(mesh(rbox(d.legW * 1.52, 0.04, d.legD * 1.67, 0.02), hem, { pos: [sx * 0.1, -long + 0.12, -0.02] }));
    }
    return { G, jW, jD, jH, jy };
  };

  if (tenue === 'varsity') {
  hoodie(); pendant();
  // --- veste varsity ouverte
    const J = new THREE.Group(); rig.torso.add(J);
    const jH = d.torsoH * 0.86, jy = d.torsoH * 0.55, jW = d.torsoW * 1.18, jD = d.torsoD * 1.2;
    J.add(mesh(rbox(jW, jH, 0.22, 0.1), navy, { pos: [0, jy, -jD / 2 + 0.11] })); // dos
    for (const s of [-1, 1]) {
      J.add(mesh(rbox(0.22, jH, jD, 0.1), navy, { pos: [s * (jW / 2 - 0.11), jy, 0] })); // côtés
      J.add(mesh(rbox(jW * 0.29, jH, 0.2, 0.09), navy, { pos: [s * jW * 0.36, jy, jD / 2 - 0.07], rot: [0, -s * 0.1, 0] })); // pans avant
      J.add(mesh(rbox(jW * 0.46, 0.22, jD, 0.1), navy, { pos: [s * jW * 0.28, d.torsoH * 0.97, 0] })); // épaules
      J.add(mesh(rbox(jW * 0.08, 0.16, 0.36, 0.05), rib, { pos: [s * jW * 0.25, d.torsoH + 0.08, 0.16], rot: [0.15, -s * 0.45, s * 0.2] })); // col côtelé
      J.add(mesh(rbox(0.05, jH - 0.2, 0.06, 0.02), rib, { pos: [s * jW * 0.225, jy + 0.06, jD / 2 + 0.01], rot: [0, -s * 0.1, 0] })); // bord de fermeture côtelé
      for (let k = 0; k < 3; k++) J.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 18), SILVER(), { pos: [s * jW * 0.27, jy + jH * 0.32 - k * 0.36, jD / 2 + 0.035], rot: [Math.PI / 2, 0, 0] })); // pressions
      J.add(mesh(rbox(0.04, 0.3, 0.05, 0.02), rib, { pos: [s * jW * 0.36, jy - jH * 0.12, jD / 2 + 0.035], rot: [0, -s * 0.1, s * 0.25] })); // poche passepoilée
      J.add(mesh(rbox(jW * 0.31, 0.2, 0.22, 0.07), band, { pos: [s * jW * 0.355, jy - jH / 2 + 0.06, jD / 2 - 0.06], rot: [0, -s * 0.1, 0] })); // bord rayé devant
      J.add(mesh(rbox(0.24, 0.2, jD + 0.02, 0.07), band, { pos: [s * (jW / 2 - 0.11), jy - jH / 2 + 0.06, 0] }));
    }
    J.add(mesh(rbox(jW + 0.02, 0.2, 0.24, 0.07), band, { pos: [0, jy - jH / 2 + 0.06, -jD / 2 + 0.11] }));
    // écusson N, poitrine côté droit de l'image
    const pm = new THREE.MeshPhysicalMaterial({ map: patchN(), transparent: true, roughness: 0.95, alphaTest: 0.3 });
    J.add(mesh(new THREE.PlaneGeometry(0.34, 0.34), pm, { pos: [jW * 0.32, jy + jH * 0.18, jD / 2 + 0.04], rot: [0, -0.1, 0], shadow: false }));
    for (const sd of ['L', 'R']) sleeve(rig, sd, navy, { w: 1.5, len: d.armL - 0.12, flare: 1.1, cuff: band, cuffH: 0.2 });

    // --- sac à dos : bretelles + sac
    for (const sx of [-1, 1]) {
      J.add(mesh(rbox(0.16, 0.08, jD * 0.9, 0.03), strap, { pos: [sx * jW * 0.4, d.torsoH + 0.1, -0.02] })); // sur l'épaule
      J.add(mesh(rbox(0.16, jH * 0.8, 0.07, 0.03), strap, { pos: [sx * jW * 0.47, jy + 0.12, jD / 2 + 0.02], rot: [0, -sx * 0.1, 0] }));
      J.add(mesh(rbox(0.2, 0.1, 0.08, 0.02), std('#2c2c30', { metalness: 0.4, roughness: 0.4 }), { pos: [sx * jW * 0.47, jy - 0.05, jD / 2 + 0.07], rot: [0, -sx * 0.1, 0] })); // boucle
    }
    J.add(mesh(rbox(jW * 0.85, jH * 0.85, 0.42, 0.16), std('#18181b', { roughness: 0.75 }), { pos: [0, jy + 0.05, -jD / 2 - 0.2] }));
    J.add(mesh(rbox(jW * 0.6, jH * 0.35, 0.12, 0.08), std('#18181b', { roughness: 0.75 }), { pos: [0, jy - 0.12, -jD / 2 - 0.45] }));

    // --- jean cargo noir délavé, large
    waist(rig, jean);
    for (const sd of ['L', 'R']) {
      const sx = sd === 'L' ? -1 : 1;
      pantLeg(rig, sd, jean, { w: 1.22, bottom: 0.2, flare: 1.14 });
      const pk = new THREE.Group(); pk.position.set(sx * d.legW * 0.68, -d.legH * 0.5, 0.02); rig.legs[sd].add(pk);
      pk.add(mesh(rbox(0.12, 0.52, 0.44, 0.05), jean));
      pk.add(mesh(rbox(0.14, 0.13, 0.46, 0.04), jean, { pos: [sx * 0.02, 0.25, 0], rot: [0, 0, sx * 0.08] }));
      button(pk, [sx * 0.085, 0.23, 0], { r: 0.025, mat: SILVER() }); pk.children[pk.children.length - 1].rotation.set(0, 0, Math.PI / 2);
      rig.legs[sd].add(mesh(rbox(d.legW * 1.45, 0.24, d.legD * 1.45, 0.1), jean, { pos: [0, -d.legH + 0.34, 0] })); // bas qui s'empile
      sneaker(rig, sd, { upper: '#f6f6f4', sole: '#ffffff', laces: '#f2f2f2', sw: 1.08 });
    }
  } else if (tenue === 'chemise') { // ~22 ans : surchemise ouverte + t-shirt, jean droit
    const tee = M(null, fabric('#f3f1ec', { grain: 0.08, seed: 41 }), { roughness: 0.95 });
    const shirt = M(null, fabric('#6f7656', { grain: 0.18, seed: 42 }), { roughness: 0.95 });
    const jeanB = M(null, fabric('#3d5270', { grain: 0.18, seed: 43, repeat: [4, 4] }), { roughness: 0.92 });
    topBlock(rig, tee, { h: 1.0, w: 1.02, d: 1.04 });
    rig.torso.add(mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 24), tee, { pos: [0, d.torsoH + 0.02, 0.05], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.3, 1, 1] }));
    const { G, jW, jD, jy, jH } = openTop(shirt, { w: 1.12, dd: 1.14, h: 0.98, panel: 0.27 });
    for (const sx of [-1, 1]) { for (let k = 0; k < 4; k++) button(G, [sx * jW * 0.25, jy + jH * 0.38 - k * 0.34, jD / 2 + 0.03], { r: 0.026, mat: std('#2a2a2a') }); G.add(mesh(rbox(0.3, 0.26, 0.03, 0.03), shirt, { pos: [sx * jW * 0.36, jy + jH * 0.22, jD / 2 + 0.04], rot: [0, -sx * 0.08, 0] })); }
    for (const sd of ['L', 'R']) sleeve(rig, sd, shirt, { w: 1.34, len: d.armL - 0.12, flare: 1.04, cuff: shirt, cuffH: 0.16 });
    waist(rig, jeanB);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, jeanB, { w: 1.1, bottom: 0.2, flare: 1.03 }); sneaker(rig, sd, { upper: '#f6f6f4', sole: '#ffffff', sw: 1.04 }); }
    pendant(0.53);
  } else if (tenue === 'bureau') { // ~25 ans : chemise bleu clair rentrée, pantalon marine, ceinture
    const shirt = M(null, fabric('#b9cfe6', { grain: 0.08, seed: 51 }), { roughness: 0.85 });
    const pant = M(null, fabric('#1e2435', { grain: 0.1, seed: 52 }), { roughness: 0.9 });
    topBlock(rig, shirt, { h: 1.0, w: 1.04, d: 1.06 });
    rig.torso.add(mesh(rbox(0.05, d.torsoH * 0.86, 0.03, 0.015), shirt, { pos: [0, d.torsoH * 0.47, d.torsoD * 0.54] })); // patte de boutonnage
    for (let k = 0; k < 4; k++) button(rig.torso, [0, d.torsoH * 0.82 - k * 0.3, d.torsoD * 0.56], { r: 0.022, mat: std('#f4f4f4') });
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.3, 0.06, 0.24, 0.025), shirt, { pos: [sx * 0.16, d.torsoH + 0.06, d.torsoD * 0.38], rot: [0.5, -sx * 0.35, sx * 0.5] })); // col
    rig.torso.add(mesh(rbox(d.torsoW * 0.5, 0.14, d.torsoD * 0.5, 0.05), shirt, { pos: [0, d.torsoH + 0.04, -0.05] }));
    for (const sd of ['L', 'R']) sleeve(rig, sd, shirt, { w: 1.22, len: d.armL - 0.1, cuff: shirt, cuffH: 0.14 });
    waist(rig, pant, 0.3);
    rig.hips.add(mesh(rbox(d.torsoW * 1.02, 0.1, d.torsoD * 1.06, 0.03), std('#3a2418', { roughness: 0.5 }), { pos: [0, 0.1, 0] })); // ceinture
    rig.hips.add(mesh(rbox(0.14, 0.11, 0.03, 0.02), SILVER(), { pos: [0, 0.1, d.torsoD * 0.54] }));
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, pant, { w: 1.06, bottom: 0.18 }); sneaker(rig, sd, { upper: '#4a2c1c', sole: '#2a1a12', laces: '#3a2216', sw: 1.0 }); }
  } else if (tenue === 'maison') { // ~25 ans, l'original : t-shirt gris, jogging, chaussettes
    const tee = M(null, fabric('#8d8f94', { grain: 0.14, seed: 61 }), { roughness: 0.95 });
    const jog = M(null, fabric('#2c2e33', { grain: 0.12, seed: 62 }), { roughness: 0.95 });
    topBlock(rig, tee, { h: 1.0, w: 1.04, d: 1.06 });
    rig.torso.add(mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 24), tee, { pos: [0, d.torsoH + 0.02, 0.05], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.3, 1, 1] }));
    for (const sd of ['L', 'R']) { sleeve(rig, sd, tee, { w: 1.2, len: d.armL * 0.42 }); bareArm(rig, sd, d.armL * 0.36); }
    waist(rig, jog);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, jog, { w: 1.1, bottom: 0.22, cuff: jog }); sneaker(rig, sd, { upper: '#b8b8bc', sole: '#a8a8ac', laces: '#b8b8bc', sw: 0.98 }); }
  } else if (tenue === 'manteau') { // le double : long manteau bleu nuit sur le sweat blanc de ses 18 ans
    const coat = M(null, fabric('#11142a', { grain: 0.12, seed: 71 }), { roughness: 0.92, sheen: 0.3, sheenColor: new THREE.Color('#353c66') });
    const pant = M(null, fabric('#18191d', { grain: 0.1, seed: 72 }), { roughness: 0.92 });
    hoodie(); pendant();
    const { G, jW, jD, jy, jH } = openTop(coat, { w: 1.2, dd: 1.22, h: 0.98, panel: 0.3, lapel: coat, long: 1.0 });
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) button(G, [sx * jW * 0.3, jy - k * 0.36, jD / 2 + 0.04], { r: 0.04, mat: std('#0a0a0c', { roughness: 0.3 }) });
    for (const sd of ['L', 'R']) sleeve(rig, sd, coat, { w: 1.5, len: d.armL - 0.06, flare: 1.04 });
    waist(rig, pant);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, pant, { w: 1.06, bottom: 0.2 }); sneaker(rig, sd, { upper: '#141416', sole: '#0c0c0e', laces: '#141416', high: true }); }
  }

  // --- cheveux bruns bouclés, mèches sur le front
  const hc = '#1a100a', sheen = '#4a3020';
  const capM = std('#160d07', { roughness: 0.85 });
  rig.head.add(hairCap(d, capM, { front: 0.5, side: 0.02, back: -0.8, scale: 1.02 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), capM, { pos: [0, d.headH * 0.3, -0.1], scale: [d.headW * 0.54, d.headH * 0.32, d.headD * 0.56] }));
  // placement sur une coque autour du crâne, en coordonnées de la tête
  const shell = (R, keep) => (rand) => {
    for (let k = 0; k < 400; k++) {
      const u = rand() * 2 - 1, th = rand() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      const n = new THREE.Vector3(q * Math.cos(th), u, q * Math.sin(th));
      const pp = new THREE.Vector3(n.x * R.x, n.y * R.y + 0.12, n.z * R.z - 0.06).multiplyScalar(1 - rand() * 0.06);
      if (keep(pp)) return { p: pp, n };
    }
    return { p: new THREE.Vector3(0, 0.9, 0), n: new THREE.Vector3(0, 1, 0) };
  };
  // coupe plus courte avec l'âge : 18 ans = volume de la fiche, 22 = un peu plus court, 25 = court et net
  const k = age >= 25 ? 0.8 : age >= 22 ? 0.9 : 1, sh = (x, y, z) => new THREE.Vector3(0.93 + (x - 0.93) * k, 0.8 + (y - 0.8) * k, 0.8 + (z - 0.8) * k);
  const backMin = age >= 25 ? -0.15 : age >= 22 ? -0.32 : -0.5, sideMin = age >= 25 ? 0.18 : age >= 22 ? 0.08 : 0.0;
  const zone = (p) => !(p.z > 0.25 && p.y < 0.6) && (p.y > 0.3 || (p.z < -0.05 && p.y > backMin) || (Math.abs(p.x) > 0.75 && p.y > sideMin && p.z < 0.3));
  rig.head.add(curlVolume(shell(sh(1.04, 0.92, 0.94), zone), { count: Math.round(460 * k), size: 0.24 * k, tube: 0.5, turns: 1.6, height: 0.55, color: hc, sheen, sheenK: 0.25, seed: 31, variety: 0.4 }));
  rig.head.add(curlVolume(shell(sh(1.0, 0.88, 0.9), zone), { count: 1000, size: 0.15 * (0.5 + k / 2), tube: 0.42, turns: 1.8, height: 0.7, color: '#130b06', sheen, sheenK: 0.2, seed: 32 }));
  // frange bouclée : une rangée de boucles au bord du front + quelques mèches qui tombent
  rig.head.add(curlVolume(shell(sh(0.98, 0.9, 0.95), (p) => p.z > 0.3 && p.y > 0.45 + (1 - k) * 0.6 && p.y < 0.75 + (1 - k) * 0.3 && Math.abs(p.x) < 0.85), { count: Math.round(160 * k), size: 0.2 * k, tube: 0.5, turns: 1.6, height: 0.55, color: hc, sheen, sheenK: 0.25, seed: 33 }));
  const hm = std(hc, { roughness: 0.72, sheen: 0.3, sheenColor: new THREE.Color('#6a4a34') });
  const F = [[-0.5, 0.26, 0.36], [-0.18, 0.3, 0.26], [0.16, 0.26, 0.34], [0.46, 0.2, 0.44]];
  F.forEach(([x, sw, tipY]) => {
    tipY += (1 - k) * 0.8; sw *= k;
    rig.head.add(lock([[x - 0.06, 0.86, 0.3], [x + sw * 0.25, 0.74, 0.7], [x + sw * 0.6, 0.56, 0.82], [x + sw * 0.9, tipY + 0.06, 0.84], [x + sw, tipY, 0.83]], 0.2, hm, { flat: 0.38, tip: 0.45 }));
  });
  for (const sx of [-1, 1]) { // créoles
    rig.head.add(mesh(new THREE.TorusGeometry(0.055, 0.013, 8, 24), SILVER(), { pos: [sx * (d.headW / 2 + 0.03), -0.3, 0.02], rot: [0, Math.PI / 2, 0] })); // petites créoles
  }
  relaxedArms(rig);
  return rig;
}

// Coque de cheveux sculptée (carré, rideau) : cylindre ouvert devant pour le visage. y0 haut, y1 bas (repère de la tête).
function hairShell(d, mat, { y0 = 0.55, y1 = -0.8, r0 = 1.0, r1 = 1.06, open = 0.8, flare = 0, zs = 0.9, zOff = -0.05 } = {}) {
  const h = y0 - y1;
  const g = new THREE.CylinderGeometry(r0, r1, h, 64, 8, true, open, Math.PI * 2 - open * 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (y0 - (p.getY(i) + h / 2 + y1)) / h; const k = 1 + flare * t * t; p.setX(i, p.getX(i) * (d.headW / 2) * k); p.setZ(i, p.getZ(i) * (d.headD / 2) * zs * k); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.position.set(0, (y0 + y1) / 2, zOff); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// =========================================================== LA MÈRE DE LOUIS (~50 ans)
export function mere() {
  const rig = buildRig({
    name: 'Mère', skin: '#c48b60',
    dims: { legH: 1.8, torsoW: 1.26, torsoH: 1.48 },
    face: {
      skinShade: '#93603d', brow: '#2a1a10', browThick: 30, lashes: 'long', liner: true, wing: 0.5,
      eyeW: 146, eyeH: 120, iris: '#4a2814', irisLight: '#a06a3a', eyeshadow: 'rgba(120,70,50,0.4)',
      lips: '#b8605a', lipsDark: '#7e3a36', lipGloss: 0.5, wrinkles: 0.35, blush: 'rgba(210,100,80,0.3)',
    },
  });
  const d = rig.dims;
  const knit = M(null, cableKnit('#d8c3a2'), { roughness: 0.95 });
  const blouse = std('#f3ede4', { roughness: 0.85 });
  const pant = M(null, fabric('#4a3a30', { grain: 0.1, seed: 81 }), { roughness: 0.9 });
  topBlock(rig, knit, { h: 1.0, w: 1.06, d: 1.08 });
  rig.torso.add(mesh(rbox(d.torsoW * 1.08, 0.2, d.torsoD * 1.1, 0.08), M(null, ribbed('#cdb894'), { roughness: 0.95 }), { pos: [0, 0.1, 0] }));
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.26, 0.08, 0.2, 0.03), blouse, { pos: [sx * 0.15, d.torsoH + 0.04, d.torsoD * 0.42], rot: [0.2, -sx * 0.3, sx * 0.4] })); // col de chemisier
  chain(rig.torso, { y: d.torsoH * 0.97, depth: d.torsoD * 0.56, width: 0.5, drop: 0.22, links: 22, mat: GOLD(), r: 0.02 });
  rig.torso.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), GOLD(), { pos: [0, d.torsoH * 0.97 - 0.25, d.torsoD * 0.58] }));
  for (const sd of ['L', 'R']) sleeve(rig, sd, knit, { w: 1.36, len: d.armL - 0.12, cuff: M(null, ribbed('#cdb894'), { roughness: 0.95 }), cuffH: 0.16 });
  waist(rig, pant);
  for (const sd of ['L', 'R']) { pantLeg(rig, sd, pant, { w: 1.1, bottom: 0.2, flare: 1.04 }); sneaker(rig, sd, { upper: '#e9dccb', sole: '#c9b8a2', laces: '#e9dccb', sw: 0.96 }); } // chaussons
  // carré brun foncé sculpté, au menton, une mèche grise
  const hc = '#2b1a10', hm = hairMat(hc, { sheen: '#8a6a50', extra: { side: THREE.DoubleSide } });
  rig.head.add(hairCap(d, std('#24160d', { roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#6a4a34') }), { front: 0.62, side: -0.2, back: -0.9, scale: 1.04, part: 0.25 }));
  rig.head.add(hairShell(d, hm, { y0: 0.62, y1: -0.82, r0: 1.04, r1: 1.14, open: 0.95, flare: 0.08 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), hm, { pos: [0, 0.62, -0.05], scale: [d.headW * 0.52, d.headH * 0.24, d.headD * 0.5] }));
  rig.head.add(lock([[0.55, 0.85, 0.3], [0.9, 0.5, 0.5], [1.0, 0.0, 0.45], [1.0, -0.6, 0.38]], 0.1, hairMat('#5e554f', { extra: { side: THREE.DoubleSide } }), { flat: 0.4, tip: 0.6 })); // mèche grise
  rig.head.add(lock([[-0.1, 0.9, 0.2], [0.25, 0.82, 0.62], [0.6, 0.6, 0.8], [0.85, 0.3, 0.72]], 0.22, hm, { flat: 0.4, tip: 0.4 })); // mèche balayée
  for (const sx of [-1, 1]) rig.head.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), GOLD(), { pos: [sx * (d.headW / 2 + 0.03), -0.28, 0.02] }));
  relaxedArms(rig);
  return rig;
}

// =========================================================== LA PETITE AMIE (~24 ans, preppy)
export function petiteAmie() {
  const rig = buildRig({
    name: 'Petite amie', skin: '#e2b08a',
    dims: { legH: 1.85, torsoW: 1.18, torsoH: 1.45 },
    face: {
      skinShade: '#b27e5c', brow: '#4a2c1a', browThick: 30, lashes: 'long', liner: true, wing: 1.1,
      iris: '#5a7a3a', irisLight: '#a8c070', eyeshadow: 'rgba(200,120,110,0.4)',
      lips: '#d9707a', lipsDark: '#9a3a46', lipGloss: 1, blush: 'rgba(240,110,110,0.45)', freckles: 0.6,
    },
  });
  const d = rig.dims;
  const vest = M(null, cableKnit('#efe4cf'), { roughness: 0.95 });
  const shirt = std('#ffffff', { roughness: 0.8 });
  const plaid = M(null, tartan(), { roughness: 0.9 });
  topBlock(rig, shirt, { h: 1.0, w: 1.0, d: 1.02 });
  topBlock(rig, vest, { h: 0.82, w: 1.06, d: 1.08, y0: d.torsoH * 0.02 });
  rig.torso.add(mesh(rbox(d.torsoW * 1.08, 0.16, d.torsoD * 1.1, 0.06), M(null, ribbed('#e6d9c0'), { roughness: 0.95 }), { pos: [0, 0.08, 0] }));
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.3, 0.07, 0.22, 0.03), shirt, { pos: [sx * 0.16, d.torsoH + 0.05, d.torsoD * 0.4], rot: [0.3, -sx * 0.35, sx * 0.45] })); // col claudine
  for (const sd of ['L', 'R']) sleeve(rig, sd, shirt, { w: 1.24, len: d.armL - 0.12, puff: 1.06, cuff: shirt, cuffH: 0.14 });
  // jupe plissée écossaise
  const sk = new THREE.CylinderGeometry(0.7, 0.9, 0.9, 48, 4, false); { const p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.04 * Math.abs(Math.sin(a * 14)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.6); } sk.computeVertexNormals(); }
  rig.hips.add(mesh(sk, plaid, { pos: [0, -0.32, 0] }));
  for (const sd of ['L', 'R']) {
    bareLeg(rig, sd, 0.7, 0.75);
    rig.legs[sd].add(mesh(rbox(d.legW * 0.86, 0.58, d.legD * 0.86, 0.12), M(null, ribbed('#f6f4f0', { ribs: 20 }), { roughness: 0.95 }), { pos: [0, -d.legH + 0.47, 0] })); // chaussettes hautes
    const g = sneaker(rig, sd, { upper: '#1a1412', sole: '#0e0a08', laces: '#1a1412', sw: 0.95 }); // mocassins
    g.add(mesh(rbox(0.3, 0.05, 0.05, 0.02), GOLD(), { pos: [0, 0.32, 0.3] }));
  }
  // longs cheveux châtains ondulés, raie sur le côté, serre-tête bleu marine
  const hc = '#6b4024', hm = hairMat(hc, { sheen: '#e0b080', extra: { side: THREE.DoubleSide } });
  rig.head.add(hairCap(d, std('#5e381f', { roughness: 0.5, sheen: 0.7, sheenColor: new THREE.Color('#c08a5a') }), { front: 0.66, side: -0.1, back: -0.9, scale: 1.035, part: 0.3 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), std('#5e381f', { roughness: 0.5 }), { pos: [0, 0.05, -0.25], scale: [d.headW * 0.56, d.headH * 0.58, d.headD * 0.46] }));
  const wave = (x, z, len, ph) => { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([x * (1 + 0.12 * t) + Math.sin(t * 7 + ph) * 0.08, 0.8 - t * len, z + Math.cos(t * 7 + ph) * 0.05 - t * 0.05]); } return pts; };
  rig.head.add(hairShell(d, hm, { y0: 0.5, y1: -2.2, r0: 1.04, r1: 0.95, open: 1.35, flare: 0.0, zs: 0.9, zOff: -0.12 }));
  for (let i = 0; i < 9; i++) { const a = -0.3 - (i / 8) * (Math.PI - 0.6); const x = Math.cos(a) * 1.0, z = Math.sin(a) * 0.85; rig.head.add(lock(wave(x, z, 2.9, i), 0.3, hm, { flat: 0.45, tip: 0.5 })); }
  for (const sx of [-1, 1]) rig.head.add(lock(wave(sx * 1.0, 0.35, 2.4, sx), 0.22, hm, { flat: 0.5, tip: 0.45 })); // mèches devant les épaules
  rig.head.add(lock([[-0.3, 0.92, 0.3], [0.1, 0.86, 0.7], [0.5, 0.7, 0.78], [0.82, 0.45, 0.66], [0.94, 0.1, 0.5]], 0.2, hm, { flat: 0.4, tip: 0.5 })); // mèche de côté
  rig.head.add(mesh(new THREE.TorusGeometry(0.98, 0.05, 10, 48, Math.PI), std('#1f2a4a', { roughness: 0.5 }), { pos: [0, 0.38, 0.0], rot: [0.25, 0, 0], scale: [1.02, 0.62, 1] })); // serre-tête
  for (const sx of [-1, 1]) rig.head.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), std('#fbf6ee', { roughness: 0.2, clearcoat: 1 }), { pos: [sx * (d.headW / 2 + 0.02), -0.28, 0.04] })); // perles
  relaxedArms(rig, 0.05);
  return rig;
}

// Helpers communs -----------------------------------------------------------
function topBlock(rig, mat, { h = 1, w = 1.02, d = 1.04, y0 = 0 } = {}) {
  const D = rig.dims;
  rig.torso.add(mesh(rbox(D.torsoW * w, D.torsoH * h, D.torsoD * d, 0.16), mat, { pos: [0, y0 + (D.torsoH * h) / 2, 0] }));
}
function waist(rig, mat, h = 0.26) { const D = rig.dims; rig.hips.add(mesh(rbox(D.torsoW * 0.98, h, D.torsoD * 1.02, 0.08), mat, { pos: [0, 0.02, 0] })); }
const relaxedArms = (rig, a = 0.08) => rig.pose({ armL: [0, 0, -a], armR: [0, 0, a] });

// =========================================================== YANIS (17 ans)
export function yanis() {
  const rig = buildRig({
    name: 'Yanis', skin: '#a3653d',
    face: {
      skinShade: '#7a4a2a', brow: '#150c08', browThick: 42, lashes: 'short', liner: false, wing: 0,
      eyeW: 140, eyeH: 112, iris: '#4e2c16', irisLight: '#9a6a3c', lipsNatural: true, lips: '#a2604b', lipsDark: '#6e3a2c', lipGloss: 0,
      blush: 'rgba(200,90,60,0.12)', browGap: 170,
    },
  });
  const d = rig.dims;
  const sage = M(null, fabric('#7f8f78', { grain: 0.12, seed: 4 }), { roughness: 0.95 });
  const sageRib = M(null, ribbed('#768670', { ribs: 30 }), { roughness: 0.95 });
  const grey = M(null, fabric('#9b9b9b', { grain: 0.12, seed: 8 }), { roughness: 0.95 });
  const tee = std('#f2f0ec', { roughness: 0.9 });
  // sweat à capuche ample
  topBlock(rig, sage, { h: 0.9, w: 1.12, d: 1.16, y0: d.torsoH * 0.12 });
  rig.torso.add(mesh(rbox(d.torsoW * 1.14, 0.2, d.torsoD * 1.18, 0.08), sageRib, { pos: [0, d.torsoH * 0.12, 0] })); // bas côtelé
  rig.torso.add(mesh(rbox(d.torsoW * 1.06, 0.12, d.torsoD * 1.1, 0.05), tee, { pos: [0, d.torsoH * 0.02, 0] })); // t-shirt qui dépasse
  rig.torso.add(mesh(rbox(d.torsoW * 0.62, 0.42, 0.08, 0.05), sage, { pos: [0, d.torsoH * 0.36, d.torsoD * 0.6] })); // poche kangourou
  rig.torso.add(mesh(new THREE.TorusGeometry(0.42, 0.17, 14, 28), sage, { pos: [0, d.torsoH + 0.05, -0.08], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.25, 1, 1] })); // capuche
  rig.torso.add(mesh(rbox(d.torsoW * 0.9, 0.55, 0.32, 0.14), sage, { pos: [0, d.torsoH - 0.05, -d.torsoD * 0.62], rot: [0.25, 0, 0] })); // capuche (dos)
  for (const sx of [-1, 1]) rig.torso.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), std('#c8cdc4'), { pos: [sx * 0.14, d.torsoH * 0.82, d.torsoD * 0.6] })); // cordons
  chain(rig.torso, { y: d.torsoH * 0.98, depth: d.torsoD * 0.6, width: 0.6, drop: 0.2, links: 24, mat: SILVER(), r: 0.026 });
  for (const sd of ['L', 'R']) sleeve(rig, sd, sage, { w: 1.4, len: d.armL - 0.12, flare: 1.08, cuff: sageRib, cuffH: 0.16 });
  // jogging gris large + baskets montantes
  waist(rig, grey);
  for (const sd of ['L', 'R']) { pantLeg(rig, sd, grey, { w: 1.12, bottom: 0.22, flare: 1.06 }); rig.legs[sd].add(mesh(rbox(d.legW * 1.22, 0.24, d.legD * 1.22, 0.1), grey, { pos: [0, -d.legH + 0.36, 0] })); sneaker(rig, sd, { upper: '#f3f3f3', accent: '#151515', high: true, sole: '#ffffff' }); }
  // cheveux : dessus bouclé, dégradé court sur les côtés
  rig.head.add(hairCap(d, std('#2a1c14', { roughness: 0.9 }), { front: 0.62, side: 0.05, back: -0.72, scale: 1.012 }));
  const hc = new THREE.Vector3(0, d.headH * 0.36, -0.05);
  rig.head.add(curlVolume(onEllipsoid(hc, new THREE.Vector3(d.headW * 0.54, d.headH * 0.33, d.headD * 0.56), (v) => v.y > -0.15 + (v.z > 0.3 ? 0.1 : 0), 0.25), { count: 1100, size: 0.14, tube: 0.34, color: '#0f0a07', sheen: '#5a4232', seed: 11 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), std('#0f0a07', { roughness: 0.8 }), { pos: [hc.x, hc.y, hc.z], scale: [d.headW * 0.5, d.headH * 0.28, d.headD * 0.52] }));
  relaxedArms(rig);
  return rig;
}

// =========================================================== KENZA (30 ans)
export function kenza() {
  const rig = buildRig({
    name: 'Kenza', skin: '#c48b60',
    face: {
      skinShade: '#93603d', brow: '#2c1a10', browThick: 34, lashes: 'long', liner: true, wing: 1.4,
      iris: '#4f2b15', irisLight: '#a8703c', eyeshadow: 'rgba(80,40,25,0.6)',
      lips: '#7a1f2c', lipsDark: '#4a0f18', lipGloss: 0.8, mole: [600, 860], blush: 'rgba(210,95,75,0.35)',
    },
  });
  const d = rig.dims;
  const satin = std('#5c1823', { roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#c0485a'), sheenRoughness: 0.35 });
  // robe longue : bustier + jupe jusqu'au sol (couvre les jambes)
  rig.torso.add(mesh(rbox(d.torsoW * 0.98, d.torsoH * 0.78, d.torsoD * 1.0, 0.16), satin, { pos: [0, d.torsoH * 0.39, 0] }));
  rig.torso.add(mesh(rbox(d.torsoW * 0.92, d.torsoH * 0.3, d.torsoD * 0.9, 0.14), rig.skin, { pos: [0, d.torsoH * 0.84, 0] })); // épaules nues
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.07, 0.34, d.torsoD * 1.02, 0.03), satin, { pos: [sx * d.torsoW * 0.3, d.torsoH * 0.86, 0] })); // bretelles
  rig.torso.add(mesh(rbox(d.torsoW * 1.02, 0.14, d.torsoD * 1.06, 0.05), GOLD(), { pos: [0, d.torsoH * 0.08, 0] })); // ceinture dorée
  const skirtH = d.legH + 0.05;
  const sk = rbox(d.torsoW * 1.0, skirtH, d.torsoD * 1.1, 0.18, 5).clone();
  { const p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / skirtH; const k = 1 + 0.22 * t * t; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (1 + 0.15 * t)); } sk.computeVertexNormals(); }
  rig.hips.add(mesh(sk, satin, { pos: [0, -skirtH / 2 + 0.08, 0] }));
  for (const sd of ['L', 'R']) {
    bareArm(rig, sd, 0);
    for (const k of [0, 1]) rig.arms[sd].add(mesh(new THREE.TorusGeometry(d.armW * 0.55, 0.025, 8, 24), GOLD(), { pos: [0, -d.armL + 0.12 + k * 0.08, 0], rot: [Math.PI / 2, 0, 0] }));
    sneaker(rig, sd, { upper: '#c9a058', sole: '#b08840', laces: '#c9a058', sw: 0.9 });
  }
  hoops(rig, { r: 0.13, tube: 0.02 });
  // chignon haut volumineux, mèches qui encadrent le visage
  const hm = hairMat('#4a2a1a', { sheen: '#c08a6a' });
  rig.head.add(hairCap(d, M(null, hairStrands('#4a2a1a', { repeat: [6, 1], contrast: 0.4 }), { roughness: 0.5, sheen: 0.8, sheenColor: new THREE.Color('#8a5a40') }), { front: 0.56, side: 0.0, back: -0.78, scale: 1.04 }));
  const bun = new THREE.Group(); bun.position.set(0, d.headH * 0.5, -0.12); bun.scale.setScalar(1.55); rig.head.add(bun);
  for (let k = 0; k < 5; k++) {
    const r = 0.5 - k * 0.07, y = k * 0.13;
    const pts = []; for (let a = 0; a < 6.28; a += 0.5) pts.push([Math.cos(a) * r, y + Math.sin(a * 3) * 0.03, Math.sin(a) * r * 0.9]);
    bun.add(rope(pts, 0.14 - k * 0.012, hm, { twists: 9 }));
  }
  bun.add(mesh(new THREE.SphereGeometry(0.42, 24, 16), hm, { pos: [0, 0.22, 0] }));
  bun.add(mesh(rbox(0.3, 0.06, 0.08, 0.02), GOLD(), { pos: [0, 0.05, 0.52] }));
  for (const sx of [-1, 1]) {
    rig.head.add(lock([[sx * 0.62, 0.62, 0.62], [sx * 0.86, 0.2, 0.62], [sx * 0.8, -0.2, 0.7], [sx * 0.92, -0.6, 0.6], [sx * 0.86, -0.95, 0.66]], 0.07, hm, { flat: 0.8 }));
    rig.head.add(lock([[sx * 0.8, 0.4, 0.3], [sx * 1.0, 0.0, 0.3], [sx * 0.98, -0.45, 0.4], [sx * 1.04, -0.85, 0.32]], 0.06, hm, { flat: 0.8 }));
  }
  relaxedArms(rig);
  return rig;
}

// =========================================================== LE MAIRE (65 ans)
export function maire() {
  const rig = buildRig({
    name: 'Le maire', skin: '#d99c7c',
    face: {
      skinShade: '#a8705a', brow: '#8b8b8b', browThick: 62, lashes: 'short', liner: false, wing: 0,
      eyeW: 136, eyeH: 112, iris: '#4a2c18', irisLight: '#8a5a32', lipsNatural: true, lips: '#b06a5e', lipsDark: '#7e4a40', lipGloss: 0,
      blush: 'rgba(220,110,90,0.25)', wrinkles: 1, browGap: 160,
    },
  });
  const d = rig.dims;
  const navy = M(null, fabric('#1f2a44', { grain: 0.08, seed: 6 }), { roughness: 0.75, sheen: 0.3, sheenColor: new THREE.Color('#5a6a90') });
  const shirt = std('#f4f3ef', { roughness: 0.8 });
  // veste de costume + gilet + chemise + cravate
  topBlock(rig, navy, { h: 1.0, w: 1.12, d: 1.14 });
  rig.torso.add(mesh(rbox(0.4, 0.62, 0.06, 0.03), shirt, { pos: [0, d.torsoH * 0.78, d.torsoD * 0.58] }));
  rig.torso.add(mesh(rbox(0.12, 0.6, 0.05, 0.02), std('#b0202a', { roughness: 0.5 }), { pos: [0, d.torsoH * 0.72, d.torsoD * 0.62] }));
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.16, 0.7, 0.06, 0.03), navy, { pos: [sx * 0.24, d.torsoH * 0.76, d.torsoD * 0.6], rot: [0, 0, sx * 0.32] })); // revers
  for (let k = 0; k < 3; k++) button(rig.torso, [0.03, d.torsoH * (0.42 - k * 0.12), d.torsoD * 0.6], { r: 0.035 });
  // écharpe tricolore en bandoulière
  const sash = new THREE.Group(); sash.position.set(0, d.torsoH * 0.55, 0); sash.rotation.z = -0.62; rig.torso.add(sash);
  ['#24429a', '#f6f6f6', '#d02a30'].forEach((c, i) => sash.add(mesh(rbox(0.1, d.torsoH * 1.9, d.torsoD * 1.22, 0.03), std(c, { roughness: 0.55, sheen: 0.4 }), { pos: [(i - 1) * 0.1, 0, 0] })));
  rig.torso.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 24), GOLD(), { pos: [d.torsoW * 0.36, d.torsoH * 0.12, d.torsoD * 0.64], rot: [Math.PI / 2, 0, 0] })); // médaille
  rig.torso.add(mesh(new THREE.ConeGeometry(0.07, 0.3, 12), GOLD(), { pos: [d.torsoW * 0.36, -0.05, d.torsoD * 0.64], rot: [Math.PI, 0, 0] })); // gland
  chain(rig.torso, { y: d.torsoH * 0.45, depth: d.torsoD * 0.6, width: 0.6, drop: 0.12, links: 18, mat: GOLD(), r: 0.022 });
  for (const sd of ['L', 'R']) { sleeve(rig, sd, navy, { w: 1.22, len: d.armL - 0.1, cuff: shirt, cuffH: 0.08 }); }
  waist(rig, navy);
  for (const sd of ['L', 'R']) {
    pantLeg(rig, sd, navy, { w: 1.06, bottom: 0.16 });
    const g = sneaker(rig, sd, { upper: '#0c0c0e', sole: '#141414', laces: '#0c0c0e' });
    g.traverse((o) => { if (o.material) { o.material = std('#0a0a0c', { roughness: 0.15, clearcoat: 1 }); } });
  }
  // cheveux gris ondulés en volume, moustache en guidon
  const gm = hairMat('#9c9ca0', { sheen: '#ffffff' });
  rig.head.add(hairCap(d, M(null, hairStrands('#8e8e92', { repeat: [5, 1], contrast: 0.35 }), { roughness: 0.55 }), { front: 0.66, side: 0.1, back: -0.35, scale: 1.04 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), gm, { pos: [0, d.headH * 0.3, -0.12], scale: [d.headW * 0.53, d.headH * 0.32, d.headD * 0.55] }));
  rig.head.add(curlVolume(onEllipsoid(new THREE.Vector3(0, d.headH * 0.3, -0.12), new THREE.Vector3(d.headW * 0.56, d.headH * 0.36, d.headD * 0.6), (v) => !(v.z > 0.55 && v.y < 0.35) && v.y > -0.6, 0.1), { count: 260, size: 0.3, tube: 0.42, turns: 1.1, height: 0.6, color: '#9a9a9e', sheen: '#ffffff', sheenK: 0.4, seed: 51, variety: 0.35 }));
  const mm = hairMat('#8e8e92', { sheen: '#ffffff' });
  const my = -0.36, mz = d.headD / 2 + 0.05;
  for (const sx of [-1, 1]) rig.head.add(lock([[sx * 0.02, my + 0.02, mz + 0.02], [sx * 0.2, my - 0.02, mz], [sx * 0.36, my - 0.1, mz - 0.06], [sx * 0.48, my + 0.04, mz - 0.12], [sx * 0.52, my + 0.14, mz - 0.14]], 0.12, mm, { tip: 0.15, flat: 0.6, rootTaper: false }));
  relaxedArms(rig);
  return rig;
}

// =========================================================== ENFANT (7 ans)
export function enfant() {
  const rig = buildRig({
    name: 'Enfant', skin: '#9a5e38',
    dims: { legH: 1.25, legW: 0.52, legD: 0.54, torsoW: 1.08, torsoH: 1.15, torsoD: 0.62, armW: 0.4, armL: 1.05, headW: 1.8, headH: 1.7, headD: 1.56 },
    face: {
      skinShade: '#6e4024', brow: '#2a170c', browThick: 30, lashes: 'long', liner: false, wing: 0.3,
      eyeW: 150, eyeH: 140, iris: '#3e2210', irisLight: '#8a5a30', lips: '#b06a5a', lipsDark: '#7a3e34', lipGloss: 0.5, lipW: 1.0, lipFull: 1.6,
      blush: 'rgba(220,90,70,0.4)', freckles: 0.7, babyHair: { y: 128, color: '#1a0f08', lobes: 3 },
    },
  });
  const d = rig.dims;
  const yellow = M(null, denim('#d9a028', { seed: 12 }), { roughness: 0.9 });
  const tee = M(null, stripes('#f4f2ee', '#1f2c4f', { n: 10 }), { roughness: 0.9 });
  topBlock(rig, tee, { h: 1.0, w: 1.04, d: 1.04 });
  rig.torso.add(mesh(rbox(d.torsoW * 0.78, d.torsoH * 0.6, 0.08, 0.04), yellow, { pos: [0, d.torsoH * 0.32, d.torsoD * 0.54] })); // bavette
  rig.torso.add(mesh(rbox(d.torsoW * 0.3, 0.2, 0.04, 0.03), yellow, { pos: [0, d.torsoH * 0.4, d.torsoD * 0.6] })); // poche
  for (const sx of [-1, 1]) {
    rig.torso.add(mesh(rbox(0.13, d.torsoH * 0.62, 0.05, 0.02), yellow, { pos: [sx * d.torsoW * 0.3, d.torsoH * 0.78, d.torsoD * 0.55] })); // bretelles
    button(rig.torso, [sx * d.torsoW * 0.3, d.torsoH * 0.6, d.torsoD * 0.6], { r: 0.035 });
  }
  for (const sd of ['L', 'R']) { sleeve(rig, sd, tee, { w: 1.15, len: d.armL * 0.42 }); bareArm(rig, sd, d.armL * 0.3); }
  waist(rig, yellow, 0.3);
  for (const sd of ['L', 'R']) { pantLeg(rig, sd, yellow, { w: 1.1, bottom: 0.22 }); rig.legs[sd].add(mesh(rbox(d.legW * 1.22, 0.18, d.legD * 1.22, 0.07), yellow, { pos: [0, -d.legH + 0.3, 0] })); sneaker(rig, sd, { upper: '#f5f5f5', accent: '#1f2c4f', laces: '#1f2c4f' }); }
  // deux puffs afro + chouchous jaunes
  rig.head.add(hairCap(d, std('#1a0f08', { roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#5a3a28') }), { front: 0.74, side: 0.1, back: -0.78, scale: 1.015 }));
  rig.head.add(mesh(rbox(0.02, 0.6, 0.02, 0.008), rig.skin, { pos: [0, d.headH * 0.47, 0.3], rot: [-0.9, 0, 0] })); // raie
  for (const sx of [-1, 1]) {
    const c = new THREE.Vector3(sx * 0.62, d.headH * 0.55, -0.1);
    rig.head.add(curlVolume(onEllipsoid(c, new THREE.Vector3(0.48, 0.46, 0.46), () => true, 0.3), { count: 600, size: 0.13, tube: 0.34, color: '#1c110a', sheen: '#6a4a36', seed: 20 + sx }));
    rig.head.add(mesh(new THREE.SphereGeometry(0.42, 20, 14), std('#1c100a', { roughness: 0.8 }), { pos: [c.x, c.y, c.z] }));
    const scr = new THREE.TorusGeometry(0.26, 0.08, 10, 40); { const p = scr.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); const k = 1 + 0.18 * Math.sin(a * 14); p.setZ(i, p.getZ(i) * k); } scr.computeVertexNormals(); }
    rig.head.add(mesh(scr, std('#f2b81c', { roughness: 0.75, sheen: 1, sheenColor: new THREE.Color('#ffe08a') }), { pos: [sx * 0.46, d.headH * 0.4, -0.05], rot: [Math.PI / 2 - 0.3, sx * 0.7, 0] }));
    rig.head.add(curlVolume(onEllipsoid(new THREE.Vector3(sx * 0.9, -0.15, 0.35), new THREE.Vector3(0.06, 0.35, 0.06), () => true), { count: 12, size: 0.1, color: '#24150c', seed: 30 + sx }));
  }
  hoops(rig, { r: 0.05, tube: 0.012 });
  relaxedArms(rig);
  return rig;
}

// =========================================================== GRAND-MÈRE (75 ans)
export function mamie() {
  const rig = buildRig({
    name: 'Mamie', skin: '#d6a07c',
    dims: { legH: 1.55, torsoW: 1.32, torsoH: 1.45, torsoD: 0.74 },
    face: {
      skinShade: '#a8705a', brow: '#9a9490', browThick: 26, lashes: 'long', liner: false, wing: 0.4,
      eyeW: 140, eyeH: 124, iris: '#4a2a16', irisLight: '#9a6a3c', eyeshadow: 'rgba(170,120,190,0.55)',
      lips: '#d9746a', lipsDark: '#a0483f', lipGloss: 0.6, lipW: 1.1, lipFull: 1.6, wrinkles: 0.8, blush: 'rgba(235,120,110,0.45)',
    },
  });
  const d = rig.dims;
  const lav = M(null, cableKnit('#a990c8'), { roughness: 0.95 });
  const cream = std('#f2e6cf', { roughness: 0.8 });
  const skirt = M(null, fabric('#77706c', { grain: 0.08 }), { roughness: 0.9 });
  topBlock(rig, cream, { h: 1.0, w: 0.98, d: 1.0 });
  // gilet ouvert
  for (const sx of [-1, 1]) {
    rig.torso.add(mesh(rbox(d.torsoW * 0.44, d.torsoH * 0.95, d.torsoD * 1.16, 0.14), lav, { pos: [sx * d.torsoW * 0.32, d.torsoH * 0.48, 0] }));
    for (let k = 0; k < 4; k++) button(rig.torso, [sx * d.torsoW * 0.13, d.torsoH * (0.78 - k * 0.18), d.torsoD * 0.6], { r: 0.035 });
    rig.torso.add(mesh(rbox(0.24, 0.1, 0.18, 0.04), cream, { pos: [sx * 0.16, d.torsoH + 0.02, d.torsoD * 0.42], rot: [0, -sx * 0.3, sx * 0.35] })); // col
  }
  rig.torso.add(mesh(rbox(d.torsoW * 1.06, d.torsoH * 0.95, 0.18, 0.08), lav, { pos: [0, d.torsoH * 0.48, -d.torsoD * 0.5] }));
  for (let i = 0; i < 22; i++) { const t = i / 21, x = (t - 0.5) * 0.62, y = d.torsoH * 0.97 - 0.16 * (1 - Math.pow((t - 0.5) * 2, 2)); rig.torso.add(mesh(new THREE.SphereGeometry(0.032, 12, 8), std('#fbf6ee', { roughness: 0.2, clearcoat: 1 }), { pos: [x, y, d.torsoD * 0.56] })); }
  for (const sd of ['L', 'R']) sleeve(rig, sd, lav, { w: 1.32, len: d.armL - 0.14, cuff: lav, cuffH: 0.12 });
  // jupe plissée
  const sk = new THREE.CylinderGeometry(0.72, 0.86, 1.0, 48, 4, false); { const p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + 0.035 * Math.sign(Math.sin(a * 16)) * Math.abs(Math.sin(a * 16)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.62); } sk.computeVertexNormals(); }
  rig.hips.add(mesh(sk, skirt, { pos: [0, -0.4, 0] }));
  for (const sd of ['L', 'R']) {
    bareLeg(rig, sd, 0.6, 0.2);
    const g = sneaker(rig, sd, { upper: '#4a2c1e', sole: '#2a1810', laces: '#4a2c1e' });
    g.add(mesh(rbox(0.22, 0.04, 0.04, 0.015), GOLD(), { pos: [0, 0.3, 0.32] }));
  }
  // carré bouclé volumineux gris-blanc
  rig.head.add(hairCap(d, std('#cfcac6', { roughness: 0.6 }), { front: 0.7, side: -0.3, back: -0.6, scale: 1.04 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), std('#c9c5c2', { roughness: 0.6 }), { pos: [0, 0.12, -0.15], scale: [d.headW * 0.58, d.headH * 0.58, d.headD * 0.5] }));
  rig.head.add(curlVolume(onEllipsoid(new THREE.Vector3(0, 0.1, -0.08), new THREE.Vector3(d.headW * 0.62, d.headH * 0.64, d.headD * 0.6), (v) => !(v.z > 0.35 && v.y < 0.62) && v.y > -0.55, 0.15), { count: 300, size: 0.3, tube: 0.42, turns: 1.1, height: 0.6, color: '#d4d0cd', sheen: '#ffffff', sheenK: 0.3, seed: 40, variety: 0.35 }));
  // lunettes rondes dorées
  const st = rig.face.style, gz = d.headD / 2 + 0.06;
  const ex = (st.eyeX / 1024) * d.headW, ey = (0.5 - st.eyeY / 1024) * d.headH;
  for (const sx of [-1, 1]) {
    rig.head.add(mesh(new THREE.TorusGeometry(0.27, 0.022, 10, 40), GOLD(), { pos: [sx * ex, ey, gz] }));
    rig.head.add(mesh(new THREE.CircleGeometry(0.27, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.05, thickness: 0.01, transparent: true, opacity: 0.25 }), { pos: [sx * ex, ey, gz], shadow: false }));
    rig.head.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, d.headD * 0.55, 6), GOLD(), { pos: [sx * (ex + 0.27), ey, gz - d.headD * 0.27], rot: [Math.PI / 2, 0, 0] }));
    rig.head.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), std('#fbf6ee', { roughness: 0.2, clearcoat: 1 }), { pos: [sx * (d.headW / 2 + 0.02), -0.28, 0.02] }));
  }
  rig.head.add(mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI), GOLD(), { pos: [0, ey + 0.02, gz] }));
  relaxedArms(rig);
  return rig;
}

export const CATALOGUE = { louis, mere, petiteAmie, lina, yanis, kenza, maire, enfant, mamie, figurant };


// =========================================================== FIGURANTS
// Passants génériques, variés par une graine. type : 'homme' | 'femme' | 'ado' | 'serveur'
const SKINS = ['#f1c7a5', '#e0a982', '#c48b60', '#a3653d', '#7a4a2c', '#d99c7c', '#5c3620'];
const HAIRS = ['#1a120c', '#3a2416', '#6a4426', '#a8743c', '#d8b26a', '#2a1c14'];
const TOPS = ['#e8486a', '#4a8ae8', '#f4c842', '#6ac87a', '#f2f0ec', '#2f2f35', '#c8443e', '#8a6a9a', '#f29a5a', '#3e6a74'];
const BOTTOMS = ['#2c3e5c', '#4a4a50', '#c3a57b', '#6a83a8', '#1f1f22', '#7a5a3a'];
export function figurant({ seed = 1, type = 'homme' } = {}) {
  const r = (() => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
  const pick = (a) => a[Math.floor(r() * a.length)];
  const fem = type === 'femme';
  const skin = pick(SKINS), hair = pick(HAIRS), top = type === 'serveur' ? '#f6f4ef' : pick(TOPS), bottom = type === 'serveur' ? '#1f1f22' : pick(BOTTOMS);
  const rig = buildRig({
    name: type + seed, skin,
    face: fem
      ? { lashes: 'long', liner: true, wing: 0.8, lips: pick(['#d4877c', '#c0485a', '#a0485a', '#e08a7a']), iris: pick(['#5c3218', '#3a6a8a', '#4e6a3a']), blush: 'rgba(230,100,90,0.4)', brow: shade(hair, -0.1) }
      : { lashes: 'short', liner: false, wing: 0, lipsNatural: true, lips: '#b06a5e', lipsDark: '#7e4a40', lipGloss: 0, eyeW: 140, eyeH: 116, browThick: 44, blush: 'rgba(200,90,60,0.12)', iris: pick(['#5c3218', '#3a6a8a', '#4e2c16']), brow: shade(hair, -0.1) },
  });
  const d = rig.dims;
  const topM = M(null, fabric(top, { grain: 0.1, seed }), { roughness: 0.9 });
  const botM = type === 'femme' && r() > 0.5 ? null : M(null, bottom === '#6a83a8' ? denim(bottom) : fabric(bottom, { grain: 0.1, seed: seed + 1 }), { roughness: 0.9 });
  topBlock(rig, topM, { h: 1, w: 1.04, d: 1.06 });
  for (const sd of ['L', 'R']) { sleeve(rig, sd, topM, { w: 1.18, len: fem ? d.armL * 0.45 : d.armL - 0.12 }); if (fem) bareArm(rig, sd, d.armL * 0.35); }
  if (type === 'serveur') {
    rig.torso.add(mesh(rbox(d.torsoW * 0.9, d.torsoH * 0.62, 0.06, 0.03), std('#1f1f22', { roughness: 0.8 }), { pos: [0, d.torsoH * 0.31, d.torsoD * 0.56] })); // tablier
    rig.torso.add(mesh(rbox(0.3, 0.12, 0.05, 0.02), std('#1f1f22'), { pos: [0, d.torsoH * 0.96, d.torsoD * 0.55] })); // nœud papillon
  }
  if (botM) {
    waist(rig, botM);
    for (const sd of ['L', 'R']) pantLeg(rig, sd, botM, { w: 1.08, bottom: 0.18 });
  } else { // jupe
    const sk = M(null, fabric(bottom, { grain: 0.1, seed: seed + 2 }), { roughness: 0.9 });
    rig.hips.add(mesh(rbox(d.torsoW * 1.04, 1.2, d.torsoD * 1.1, 0.12), sk, { pos: [0, -0.45, 0] }));
    for (const sd of ['L', 'R']) bareLeg(rig, sd, 1.05, 0.2);
  }
  const shoeC = type === 'ado' ? { upper: '#ffffff', accent: pick(['#e8486a', '#4a8ae8', '#f4c842', '#151515']), high: true, sole: '#ffffff' } : { upper: pick(['#f3f3f3', '#2a2a2e', '#7a4a2c', '#c8c0b0']), sole: '#e8e4dc' };
  for (const sd of ['L', 'R']) sneaker(rig, sd, shoeC);
  // cheveux
  if (fem) {
    rig.head.add(hairCap(d, std(hair, { roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(shade(hair, 0.25)) }), { front: 0.66, side: 0.0, back: -0.8, scale: 1.035 }));
    const hm = hairMat(hair);
    if (r() > 0.5) rig.head.add(mesh(new THREE.SphereGeometry(0.42, 20, 14), hm, { pos: [0, d.headH * 0.42, -d.headD * 0.42] })); // chignon
    else for (const sx of [-1, 1]) rig.head.add(lock([[sx * 0.7, 0.6, 0.2], [sx * 0.96, 0.1, 0.0], [sx * 0.98, -0.5, -0.1], [sx * 0.9, -1.1, -0.1]], 0.2, hm, { flat: 0.5, tip: 0.5 })); // cheveux longs
  } else if (r() > 0.4) {
    rig.head.add(hairCap(d, std(hair, { roughness: 0.75 }), { front: 0.6, side: 0.05, back: -0.65, scale: 1.03 }));
    rig.head.add(mesh(new THREE.SphereGeometry(1, 24, 14), std(hair, { roughness: 0.8 }), { pos: [0, d.headH * 0.32, -0.05], scale: [d.headW * 0.52, d.headH * 0.24, d.headD * 0.53] }));
  } else {
    rig.head.add(hairCap(d, std(hair, { roughness: 0.9 }), { front: 0.6, side: 0.05, back: -0.7, scale: 1.012 }));
    rig.head.add(curlVolume(onEllipsoid(new THREE.Vector3(0, d.headH * 0.36, -0.05), new THREE.Vector3(d.headW * 0.52, d.headH * 0.28, d.headD * 0.54), (v) => v.y > -0.1, 0.25), { count: 700, size: 0.13, tube: 0.34, color: hair, seed }));
  }
  relaxedArms(rig);
  return rig;
}
export { hairShell, topBlock, waist, relaxedArms, M as MAT };
