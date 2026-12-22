// Épisode 03 « Les parents à l'essai » : Noé et les parents parfaits.
// Réutilisables : noe({ tenue }), parfaiteMere({ led }), parfaitPere({ led }).
// La version « révélation » des parents n'ajoute qu'un petit voyant bleu sous une mèche (rig.userData.led).
import * as THREE from 'three';
import { buildRig, rbox, mesh, std, GOLD } from './body.js';
import { fabric, denim, ribbed, cableKnit, canvas, tex, rng } from './textures.js';
import { sleeve, pantLeg, sneaker, button, bareArm, chain } from './outfit.js';
import { curlVolume, onEllipsoid, lock, rope, hairMat } from './hair.js';
import { hairCap } from './body.js';
import { hairShell, topBlock, waist, relaxedArms, MAT as M } from './characters.js';

// Pyjama bleu nuit à petites étoiles jaunes.
function starsTex(base = '#1d2a52', star = '#f2c94c', { size = 256, n = 9, seed = 7 } = {}) {
  const c = canvas(size); const g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.fillStyle = star;
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size, s = 11 + r() * 6;
    g.beginPath();
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  return { map: tex(c, { repeat: [1.5, 1.5] }) };
}

// Petit voyant bleu (éteint par défaut) : rig.userData.led.set(k) avec k entre 0 et 1.
function addLed(rig, pos) {
  const mat = new THREE.MeshStandardMaterial({ color: '#0a1a33', emissive: '#3fb6ff', emissiveIntensity: 0, roughness: 0.3 });
  const led = mesh(new THREE.SphereGeometry(0.045, 16, 12), mat, { pos, shadow: false });
  const glow = new THREE.PointLight('#3fb6ff', 0, 0.9, 2);
  glow.position.set(...pos);
  rig.head.add(led, glow);
  rig.userData.led = { set: (k) => { mat.emissiveIntensity = 3.5 * k; glow.intensity = 0.6 * k; led.visible = k > 0.001; } };
  rig.userData.led.set(0);
}

// =========================================================== NOÉ (9 ans)
export function noe({ tenue = 'sweat', sac = false } = {}) {
  const rig = buildRig({
    name: 'Noé', skin: '#d9a47c',
    dims: { legH: 1.25, legW: 0.52, legD: 0.54, torsoW: 1.08, torsoH: 1.15, torsoD: 0.62, armW: 0.4, armL: 1.05, headW: 1.8, headH: 1.7, headD: 1.56 },
    face: {
      skinShade: '#a8724e', brow: '#4a2a14', browThick: 30, lashes: 'short', liner: false, wing: 0,
      eyeW: 156, eyeH: 146, iris: '#5a3216', irisLight: '#b07a40', lipsNatural: true, lips: '#c07a66', lipsDark: '#8a4a3c', lipGloss: 0.2,
      blush: 'rgba(230,110,90,0.35)', freckles: 0.8,
    },
  });
  const d = rig.dims;
  if (tenue === 'pyjama') {
    const pj = M(null, starsTex(), { roughness: 0.95 });
    const pjRib = M(null, ribbed('#16213f', { ribs: 20 }), { roughness: 0.95 });
    topBlock(rig, pj, { h: 1.0, w: 1.06, d: 1.06 });
    rig.torso.add(mesh(rbox(d.torsoW * 0.5, 0.08, 0.06, 0.03), pjRib, { pos: [0, d.torsoH - 0.02, d.torsoD * 0.52] }));
    for (const sd of ['L', 'R']) sleeve(rig, sd, pj, { w: 1.2, len: d.armL - 0.1, cuff: pjRib, cuffH: 0.1 });
    waist(rig, pj, 0.26);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, pj, { w: 1.12, bottom: 0.14, cuff: pjRib }); rig.legs[sd].add(mesh(rbox(d.legW * 0.92, 0.2, d.legD * 1.6, 0.09), std('#e8c9a6', { roughness: 0.8 }), { pos: [0, -d.legH + 0.08, 0.1] })); } // pieds nus
  } else {
    const mustard = M(null, fabric('#d79a2b', { grain: 0.12, seed: 31 }), { roughness: 0.95 });
    const mustRib = M(null, ribbed('#c98c22', { ribs: 26 }), { roughness: 0.95 });
    const jean = M(null, denim('#5f7fae', { seed: 33 }), { roughness: 0.9 });
    topBlock(rig, mustard, { h: 0.92, w: 1.1, d: 1.12, y0: d.torsoH * 0.1 });
    rig.torso.add(mesh(rbox(d.torsoW * 1.12, 0.18, d.torsoD * 1.14, 0.07), mustRib, { pos: [0, d.torsoH * 0.1, 0] }));
    rig.torso.add(mesh(rbox(d.torsoW * 0.6, 0.36, 0.07, 0.05), mustard, { pos: [0, d.torsoH * 0.34, d.torsoD * 0.58] })); // poche kangourou
    rig.torso.add(mesh(new THREE.TorusGeometry(0.36, 0.15, 14, 28), mustard, { pos: [0, d.torsoH + 0.04, -0.06], rot: [Math.PI / 2 - 0.2, 0, 0], scale: [1.25, 1, 1] })); // capuche
    for (const sx of [-1, 1]) rig.torso.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8), std('#f4efe4'), { pos: [sx * 0.12, d.torsoH * 0.82, d.torsoD * 0.58] }));
    for (const sd of ['L', 'R']) sleeve(rig, sd, mustard, { w: 1.3, len: d.armL - 0.1, flare: 1.05, cuff: mustRib, cuffH: 0.12 });
    waist(rig, jean, 0.28);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, jean, { w: 1.1, bottom: 0.22 }); sneaker(rig, sd, { upper: '#f4f4f2', accent: '#e0483c', laces: '#f4f4f2' }); }
    if (sac) {
      const blue = M(null, fabric('#2f6fd0', { grain: 0.1, seed: 34 }), { roughness: 0.85 });
      rig.torso.add(mesh(rbox(d.torsoW * 0.86, d.torsoH * 0.82, 0.42, 0.14), blue, { pos: [0, d.torsoH * 0.52, -d.torsoD * 0.5 - 0.22] }));
      rig.torso.add(mesh(rbox(d.torsoW * 0.6, 0.34, 0.14, 0.08), blue, { pos: [0, d.torsoH * 0.3, -d.torsoD * 0.5 - 0.48] }));
      for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.1, d.torsoH * 0.95, d.torsoD * 1.18, 0.03), std('#1f3f80', { roughness: 0.7 }), { pos: [sx * d.torsoW * 0.27, d.torsoH * 0.55, 0] }));
    }
  }
  // boucles châtain clair, en désordre
  const hc = '#6a3d1c', sheen = '#d79a5a';
  rig.head.add(hairCap(d, std('#6a3d1c', { roughness: 0.75, sheen: 0.4, sheenColor: new THREE.Color('#d79a5a') }), { front: 0.55, side: 0.2, back: -0.6, scale: 1.02 }));
  const c0 = new THREE.Vector3(0, d.headH * 0.3, -0.06);
  const keep = (v) => v.y > 0.05 + (v.z > 0.35 ? 0.25 : 0) || (v.z < -0.2 && v.y > -0.45);
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), std('#6a3d1c', { roughness: 0.75 }), { pos: [c0.x, c0.y, c0.z], scale: [d.headW * 0.52, d.headH * 0.32, d.headD * 0.54] }));
  rig.head.add(curlVolume(onEllipsoid(c0, new THREE.Vector3(d.headW * 0.56, d.headH * 0.4, d.headD * 0.58), keep, 0.2), { count: 900, size: 0.16, tube: 0.36, turns: 1.8, height: 0.55, color: hc, sheen, sheenK: 0.35, seed: 41, variety: 0.35 }));
  rig.head.add(curlVolume(onEllipsoid(c0, new THREE.Vector3(d.headW * 0.53, d.headH * 0.37, d.headD * 0.55), keep, 0.2), { count: 1200, size: 0.11, tube: 0.34, turns: 2, height: 0.6, color: '#5a3216', sheen, sheenK: 0.25, seed: 42 }));
  const hm = std(hc, { roughness: 0.7, sheen: 0.4, sheenColor: new THREE.Color(sheen) });
  [[-0.45, 0.22, 0.42], [-0.1, 0.26, 0.36], [0.3, 0.18, 0.46]].forEach(([x, sw, tipY]) => rig.head.add(lock([[x - 0.05, 0.84, 0.3], [x + sw * 0.3, 0.72, 0.68], [x + sw * 0.7, 0.56, 0.8], [x + sw, tipY, 0.8]], 0.17, hm, { flat: 0.4, tip: 0.45 })));
  relaxedArms(rig);
  return rig;
}

// =========================================================== PARENTS PARFAITS
// Très soignés, tenues pastel, coiffures impeccables. Rien de robotique à l'image avant la révélation.
export function parfaiteMere({ tenue = 'jour' } = {}) {
  const rig = buildRig({
    name: 'Mère parfaite', skin: '#efc4a2',
    dims: { legH: 1.85, torsoW: 1.2, torsoH: 1.45 },
    face: {
      skinShade: '#c8957a', brow: '#7a5232', browThick: 26, lashes: 'long', liner: true, wing: 0.9,
      eyeW: 150, eyeH: 122, iris: '#4a7aa8', irisLight: '#9cc6e8', eyeshadow: 'rgba(200,150,170,0.45)',
      lips: '#d9707a', lipsDark: '#a04650', lipGloss: 1, lipW: 1.0, lipFull: 1.5, blush: 'rgba(240,130,130,0.4)',
    },
  });
  const d = rig.dims;
  if (tenue === 'nuit') {
    const silk = std('#d9d2ea', { roughness: 0.35, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
    topBlock(rig, silk, { h: 1.0, w: 1.04, d: 1.06 });
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.32, 0.06, 0.24, 0.02), std('#c6bddc', { roughness: 0.35 }), { pos: [sx * 0.17, d.torsoH + 0.02, d.torsoD * 0.42], rot: [0.25, -sx * 0.35, sx * 0.45] }));
    for (const sd of ['L', 'R']) sleeve(rig, sd, silk, { w: 1.3, len: d.armL - 0.1 });
    waist(rig, silk);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, silk, { w: 1.14, bottom: 0.18, flare: 1.06 }); sneaker(rig, sd, { upper: '#f2eef8', sole: '#d8d0e6', laces: '#f2eef8', sw: 0.95 }); }
  } else {
    const lilac = M(null, cableKnit('#cdb8e6'), { roughness: 0.95 });
    const blouse = std('#fbfaf7', { roughness: 0.8 });
    const pant = M(null, fabric('#f3efe6', { grain: 0.06, seed: 51 }), { roughness: 0.85 });
    topBlock(rig, blouse, { h: 1.0, w: 1.0, d: 1.02 });
    // cardigan ouvert lilas
    for (const sx of [-1, 1]) {
      rig.torso.add(mesh(rbox(d.torsoW * 0.4, d.torsoH * 0.96, d.torsoD * 1.14, 0.12), lilac, { pos: [sx * d.torsoW * 0.33, d.torsoH * 0.49, 0] }));
      for (let k = 0; k < 3; k++) button(rig.torso, [sx * d.torsoW * 0.15, d.torsoH * (0.7 - k * 0.2), d.torsoD * 0.59], { r: 0.03, mat: std('#fbf6ee', { roughness: 0.2, clearcoat: 1 }) });
      rig.torso.add(mesh(rbox(0.26, 0.07, 0.2, 0.03), blouse, { pos: [sx * 0.15, d.torsoH + 0.04, d.torsoD * 0.42], rot: [0.2, -sx * 0.3, sx * 0.4] }));
    }
    rig.torso.add(mesh(rbox(d.torsoW * 1.06, d.torsoH * 0.96, 0.16, 0.08), lilac, { pos: [0, d.torsoH * 0.49, -d.torsoD * 0.5] }));
    chain(rig.torso, { y: d.torsoH * 0.97, depth: d.torsoD * 0.55, width: 0.42, drop: 0.16, links: 24, mat: std('#fbf6ee', { roughness: 0.15, clearcoat: 1 }), r: 0.026 }); // collier de perles
    for (const sd of ['L', 'R']) sleeve(rig, sd, lilac, { w: 1.34, len: d.armL - 0.12, cuff: M(null, ribbed('#c2acdc'), { roughness: 0.95 }), cuffH: 0.14 });
    waist(rig, pant);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, pant, { w: 1.12, bottom: 0.18, flare: 1.05 }); const g = sneaker(rig, sd, { upper: '#d8b89a', sole: '#a88a6c', laces: '#d8b89a', sw: 0.95 }); g.add(mesh(rbox(0.26, 0.04, 0.04, 0.015), GOLD(), { pos: [0, 0.3, 0.3] })); }
  }
  // blond miel, lisse et brillant, raie sur le côté, chignon bas impeccable
  const hc = '#c79a5c', hm = hairMat(hc, { sheen: '#fff0c8', extra: { side: THREE.DoubleSide } });
  rig.head.add(hairCap(d, std('#b98c50', { roughness: 0.45, sheen: 0.8, sheenColor: new THREE.Color('#ffe8b0') }), { front: 0.64, side: -0.15, back: -0.85, scale: 1.035, part: 0.3 }));
  rig.head.add(hairShell(d, hm, { y0: 0.62, y1: -0.45, r0: 1.04, r1: 1.07, open: 1.1, zs: 0.92 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), hm, { pos: [0, 0.62, -0.06], scale: [d.headW * 0.52, d.headH * 0.24, d.headD * 0.5] }));
  rig.head.add(lock([[-0.2, 0.92, 0.25], [0.2, 0.88, 0.62], [0.6, 0.66, 0.78], [0.92, 0.3, 0.6], [1.0, -0.1, 0.35]], 0.22, hm, { flat: 0.4, tip: 0.5 })); // mèche balayée
  rig.head.add(lock([[-0.6, 0.8, 0.45], [-0.9, 0.45, 0.55], [-1.0, 0.05, 0.4]], 0.14, hm, { flat: 0.45, tip: 0.5 }));
  rig.head.add(rope([[0, -0.3, -0.98], [0.32, -0.42, -1.05], [0, -0.56, -1.12], [-0.32, -0.42, -1.05]], 0.2, hm, { twists: 4, strands: 3 })); // chignon
  rig.head.add(mesh(new THREE.SphereGeometry(0.3, 20, 14), hm, { pos: [0, -0.43, -1.04], scale: [1.1, 0.8, 0.7] }));
  for (const sx of [-1, 1]) rig.head.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), std('#fbf6ee', { roughness: 0.15, clearcoat: 1 }), { pos: [sx * (d.headW / 2 + 0.02), -0.28, 0.04] }));
  addLed(rig, [d.headW * 0.5 + 0.005, 0.32, 0.34]); // tempe droite, sous la mèche balayée
  relaxedArms(rig, 0.05);
  return rig;
}

export function parfaitPere({ tenue = 'jour' } = {}) {
  const rig = buildRig({
    name: 'Père parfait', skin: '#e9bc98',
    dims: { legH: 1.95, torsoW: 1.36, torsoH: 1.55 },
    face: {
      skinShade: '#c08c6c', brow: '#6a4426', browThick: 36, lashes: 'short', liner: false, wing: 0,
      eyeW: 140, eyeH: 112, iris: '#4a7aa8', irisLight: '#9cc6e8', lipsNatural: true, lips: '#c2786a', lipsDark: '#8a4a40', lipGloss: 0.1,
      blush: 'rgba(220,120,100,0.15)', browGap: 170,
    },
  });
  const d = rig.dims;
  if (tenue === 'nuit') {
    const pj = M(null, fabric('#9fb4cf', { grain: 0.05, seed: 61 }), { roughness: 0.7 });
    topBlock(rig, pj, { h: 1.0, w: 1.04, d: 1.06 });
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.32, 0.07, 0.24, 0.02), std('#8ea2be', { roughness: 0.6 }), { pos: [sx * 0.18, d.torsoH + 0.03, d.torsoD * 0.42], rot: [0.25, -sx * 0.35, sx * 0.45] }));
    for (let k = 0; k < 4; k++) button(rig.torso, [0, d.torsoH * (0.82 - k * 0.2), d.torsoD * 0.54], { r: 0.03, mat: std('#ffffff', { roughness: 0.3 }) });
    for (const sd of ['L', 'R']) sleeve(rig, sd, pj, { w: 1.3, len: d.armL - 0.1 });
    waist(rig, pj);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, pj, { w: 1.12, bottom: 0.18 }); sneaker(rig, sd, { upper: '#2e3a52', sole: '#1e2638', laces: '#2e3a52' }); }
  } else {
    const polo = M(null, fabric('#a8c8e8', { grain: 0.06, seed: 62 }), { roughness: 0.85 });
    const knit = M(null, cableKnit('#f1e6d2'), { roughness: 0.95 });
    const chino = M(null, fabric('#cdb48e', { grain: 0.08, seed: 63 }), { roughness: 0.88 });
    topBlock(rig, polo, { h: 1.0, w: 1.02, d: 1.04 });
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.32, 0.08, 0.24, 0.03), polo, { pos: [sx * 0.18, d.torsoH + 0.04, d.torsoD * 0.42], rot: [0.25, -sx * 0.3, sx * 0.4] }));
    for (let k = 0; k < 2; k++) button(rig.torso, [0, d.torsoH * (0.9 - k * 0.12), d.torsoD * 0.54], { r: 0.03, mat: std('#ffffff', { roughness: 0.3 }) });
    // pull noué sur les épaules
    rig.torso.add(mesh(rbox(d.torsoW * 1.1, 0.22, d.torsoD * 1.16, 0.1), knit, { pos: [0, d.torsoH - 0.06, -0.02] }));
    for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.2, 0.62, 0.16, 0.08), knit, { pos: [sx * 0.2, d.torsoH * 0.72, d.torsoD * 0.6], rot: [0, 0, sx * 0.3] }));
    for (const sd of ['L', 'R']) { sleeve(rig, sd, polo, { w: 1.28, len: d.armL * 0.42 }); bareArm(rig, sd, d.armL * 0.38); }
    waist(rig, std('#5a3a24', { roughness: 0.5 }), 0.2);
    for (const sd of ['L', 'R']) { pantLeg(rig, sd, chino, { w: 1.08, bottom: 0.2 }); sneaker(rig, sd, { upper: '#6a4026', sole: '#3a2214', laces: '#6a4026' }); }
  }
  // châtain clair, raie sur le côté, coiffé en arrière, net
  const hc = '#8a6038', hm = hairMat(hc, { sheen: '#e8c48a', extra: { side: THREE.DoubleSide } });
  rig.head.add(hairCap(d, std('#7a5230', { roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#e0b880') }), { front: 0.6, side: 0.12, back: -0.62, scale: 1.03, part: -0.35 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), hm, { pos: [0.05, 0.6, -0.05], scale: [d.headW * 0.53, d.headH * 0.27, d.headD * 0.53] }));
  for (let i = 0; i < 5; i++) { const x = -0.55 + i * 0.28; rig.head.add(lock([[x - 0.25, 0.86, 0.5], [x, 0.98, 0.3], [x + 0.25, 0.96, -0.1], [x + 0.35, 0.82, -0.5]], 0.2, hm, { flat: 0.35, tip: 0.6 })); }
  rig.head.add(lock([[-0.45, 0.82, 0.55], [-0.05, 1.0, 0.62], [0.45, 0.95, 0.5], [0.85, 0.72, 0.3]], 0.22, hm, { flat: 0.4, tip: 0.5 })); // houppe
  addLed(rig, [d.headW * 0.5 + 0.005, 0.32, 0.34]);
  relaxedArms(rig);
  return rig;
}

export const CATALOGUE_EP03 = { noe, parfaiteMere, parfaitPere };
