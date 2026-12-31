// Épisode 03 « Les parents à l'essai » : Noé et les parents parfaits.
// Réutilisables : noe({ tenue }), parfaiteMere({ led }), parfaitPere({ led }).
// La version « révélation » des parents n'ajoute qu'un petit voyant bleu sous une mèche (rig.led).
import * as THREE from 'three';
import { buildRig, rbox, mesh, std, GOLD } from './body.js';
import { fabric, denim, ribbed, cableKnit, canvas, tex, rng } from './textures.js';
import { sleeve, pantLeg, sneaker, button, bareArm, bareLeg, chain } from './outfit.js';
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

// Petit voyant bleu (éteint par défaut) : rig.led.set(k) avec k entre 0 et 1.
function addLed(rig, pos) {
  const mat = new THREE.MeshStandardMaterial({ color: '#0a1a33', emissive: '#1e8fff', emissiveIntensity: 0, roughness: 0.3 });
  const led = mesh(new THREE.SphereGeometry(0.045, 16, 12), mat, { pos, shadow: false });
  const glow = new THREE.PointLight('#3fb6ff', 0, 0.45, 2);
  glow.position.set(...pos);
  rig.head.add(led, glow);
  rig.led = { set: (k) => { mat.emissiveIntensity = 1.8 * k; glow.intensity = 0.12 * k; led.visible = k > 0.001; } };
  rig.led.set(0);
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
  addLed(rig, [0.8, 0.28, 0.6]); // tempe, juste sous la mèche balayée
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
  for (let i = 0; i < 5; i++) { const x = -0.55 + i * 0.28; rig.head.add(lock([[x - 0.2, 0.88, 0.5], [x, 0.93, 0.2], [x + 0.15, 0.9, -0.2], [x + 0.2, 0.78, -0.55]], 0.16, hm, { flat: 0.3, tip: 0.6 })); }
  rig.head.add(lock([[-0.45, 0.82, 0.55], [-0.05, 1.0, 0.62], [0.45, 0.95, 0.5], [0.85, 0.72, 0.3]], 0.22, hm, { flat: 0.4, tip: 0.5 })); // houppe
  addLed(rig, [0.8, 0.3, 0.6]);
  relaxedArms(rig);
  return rig;
}


// =========================================================== PERSONNAGES SECONDAIRES
// Adulte générique : peau, visage, haut, bas, chaussures, cheveux. Base des vrais parents, de la dame du Bureau, des familles testées.
export function adulte({ name, skin, fem, face = {}, dims = {}, top, topSleeve = 'long', bottom, skirt = false, shoes, hair }) {
  const rig = buildRig({
    name, skin, dims: { legH: fem ? 1.85 : 1.95, torsoW: fem ? 1.2 : 1.36, torsoH: fem ? 1.45 : 1.55, ...dims },
    face: fem
      ? { lashes: 'long', liner: true, wing: 0.6, blush: 'rgba(230,110,100,0.35)', ...face }
      : { lashes: 'short', liner: false, wing: 0, lipsNatural: true, lipGloss: 0, eyeW: 140, eyeH: 114, browThick: 40, blush: 'rgba(200,90,60,0.12)', browGap: 170, ...face },
  });
  const d = rig.dims;
  topBlock(rig, top, { h: 1, w: 1.04, d: 1.06 });
  for (const sd of ['L', 'R']) {
    if (topSleeve === 'court') { sleeve(rig, sd, top, { w: 1.24, len: d.armL * 0.42 }); bareArm(rig, sd, d.armL * 0.36); }
    else sleeve(rig, sd, top, { w: 1.26, len: d.armL - 0.1 });
  }
  if (skirt) { rig.hips.add(mesh(rbox(d.torsoW * 1.06, 1.25, d.torsoD * 1.12, 0.14), bottom, { pos: [0, -0.48, 0] })); for (const sd of ['L', 'R']) bareLeg(rig, sd, 1.1, 0.2); }
  else { waist(rig, bottom); for (const sd of ['L', 'R']) pantLeg(rig, sd, bottom, { w: 1.08, bottom: 0.18 }); }
  for (const sd of ['L', 'R']) sneaker(rig, sd, shoes);
  hair(rig, d);
  relaxedArms(rig);
  return rig;
}
const capOf = (rig, d, c, o) => rig.head.add(hairCap(d, std(c, { roughness: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#ffffff').lerp(new THREE.Color(c), 0.6) }), o));
const bun = (rig, d, c, { y = 0.42, z = -0.42, r = 0.4, messy = false } = {}) => {
  const hm = hairMat(c);
  rig.head.add(mesh(new THREE.SphereGeometry(r, 20, 14), hm, { pos: [0, d.headH * y, d.headD * z] }));
  if (messy) for (let i = 0; i < 5; i++) { const a = i * 1.26; rig.head.add(mesh(new THREE.SphereGeometry(r * 0.45, 14, 10), hm, { pos: [Math.cos(a) * r * 0.7, d.headH * y + r * 0.35, d.headD * z + Math.sin(a) * r * 0.6] })); }
};

// Vraie mère de Noé : infirmière de nuit, chignon défait, fatiguée (cernes).
export function vraieMere() {
  return adulte({
    name: 'Vraie mère', skin: '#d9a47c', fem: true,
    face: { skinShade: '#a8724e', brow: '#3a2414', iris: '#5a3216', irisLight: '#b07a40', eyeshadow: 'rgba(110,90,110,0.45)', lips: '#c0786a', lipsDark: '#8a4a3c', lipGloss: 0.2, freckles: 0.4 },
    top: M(null, fabric('#8fc3d8', { grain: 0.06, seed: 71 }), { roughness: 0.85 }), topSleeve: 'court',
    bottom: M(null, fabric('#8fc3d8', { grain: 0.06, seed: 72 }), { roughness: 0.85 }),
    shoes: { upper: '#f2f2f2', sole: '#e0e0e0', laces: '#f2f2f2' },
    hair: (rig, d) => {
      capOf(rig, d, '#3a2212', { front: 0.64, side: -0.05, back: -0.8, scale: 1.03 });
      bun(rig, d, '#3a2212', { messy: true });
      const hm = hairMat('#3a2212', { extra: { side: THREE.DoubleSide } });
      for (const sx of [-1, 1]) rig.head.add(lock([[sx * 0.55, 0.8, 0.5], [sx * 0.8, 0.45, 0.68], [sx * 0.86, 0.05, 0.66]], 0.13, hm, { flat: 0.55, tip: 0.5 })); // mèches échappées
    },
  });
}
// Vrai père de Noé : t-shirt gris, tablier, boucles châtain (même couleur que Noé).
export function vraiPere() {
  const rig = adulte({
    name: 'Vrai père', skin: '#d9a47c', fem: false,
    face: { skinShade: '#a8724e', brow: '#4a2a14', iris: '#5a3216', irisLight: '#b07a40', lips: '#b87264', lipsDark: '#80463a', eyeshadow: 'rgba(110,90,100,0.3)' },
    top: M(null, fabric('#8d8f94', { grain: 0.1, seed: 73 }), { roughness: 0.92 }), topSleeve: 'court',
    bottom: M(null, denim('#3f5577', { seed: 74 }), { roughness: 0.9 }),
    shoes: { upper: '#3a3a3e', sole: '#e8e4dc', laces: '#3a3a3e' },
    hair: (rig, d) => {
      capOf(rig, d, '#5a3216', { front: 0.6, side: 0.1, back: -0.65, scale: 1.02 });
      const c0 = new THREE.Vector3(0, d.headH * 0.34, -0.05);
      rig.head.add(curlVolume(onEllipsoid(c0, new THREE.Vector3(d.headW * 0.53, d.headH * 0.3, d.headD * 0.55), (v) => v.y > 0.05 + (v.z > 0.4 ? 0.2 : 0), 0.2), { count: 900, size: 0.14, tube: 0.36, color: '#5a3216', sheen: '#d79a5a', seed: 75 }));
      rig.head.add(mesh(new THREE.SphereGeometry(1, 24, 14), std('#5a3216', { roughness: 0.8 }), { pos: [c0.x, c0.y, c0.z], scale: [d.headW * 0.5, d.headH * 0.24, d.headD * 0.52] }));
    },
  });
  const d = rig.dims;
  rig.torso.add(mesh(rbox(d.torsoW * 0.8, d.torsoH * 0.9, 0.05, 0.03), M(null, fabric('#c84a3a', { grain: 0.08, seed: 76 }), { roughness: 0.9 }), { pos: [0, d.torsoH * 0.42, d.torsoD * 0.56] })); // tablier
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.07, d.torsoH * 0.2, 0.04, 0.02), std('#c84a3a', { roughness: 0.9 }), { pos: [sx * 0.24, d.torsoH * 0.95, d.torsoD * 0.55], rot: [0, 0, -sx * 0.3] }));
  return rig;
}
// La dame du Bureau des Familles : carré net, tailleur vert.
export function dameBureau() {
  const rig = adulte({
    name: 'Dame du Bureau', skin: '#b87a52', fem: true,
    face: { skinShade: '#8a5434', brow: '#1a100a', iris: '#3a2210', irisLight: '#8a5a30', lips: '#b84a5a', lipsDark: '#7a2a38', lipGloss: 0.8, wing: 1.0 },
    top: M(null, fabric('#2f7a5a', { grain: 0.06, seed: 77 }), { roughness: 0.8 }),
    bottom: M(null, fabric('#2f7a5a', { grain: 0.06, seed: 78 }), { roughness: 0.8 }), skirt: true,
    shoes: { upper: '#1a1a1a', sole: '#0a0a0a', laces: '#1a1a1a', sw: 0.95 },
    hair: (rig, d) => {
      capOf(rig, d, '#141010', { front: 0.66, side: -0.25, back: -0.9, scale: 1.035, part: 0 });
      const hm = hairMat('#141010', { sheen: '#6a6a7a', extra: { side: THREE.DoubleSide } });
      rig.head.add(hairShell(d, hm, { y0: 0.6, y1: -0.7, r0: 1.04, r1: 1.1, open: 0.95, flare: 0.05 }));
      rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 20), hm, { pos: [0, 0.6, -0.05], scale: [d.headW * 0.52, d.headH * 0.24, d.headD * 0.5] }));
      rig.head.add(lock([[-0.82, 0.72, 0.5], [-0.3, 0.86, 0.74], [0.3, 0.86, 0.74], [0.82, 0.72, 0.5]], 0.15, hm, { flat: 0.3, tip: 0.95 })); // frange droite
    },
  });
  const d = rig.dims;
  for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.3, 0.6, 0.06, 0.02), std('#296a4e', { roughness: 0.7 }), { pos: [sx * 0.2, d.torsoH * 0.72, d.torsoD * 0.56], rot: [0, 0, sx * 0.35] })); // revers
  rig.torso.add(mesh(rbox(0.22, 0.14, 0.03, 0.02), std('#f4f1ea'), { pos: [0.34, d.torsoH * 0.78, d.torsoD * 0.58] })); // badge (sans texte)
  return rig;
}
// Les sportifs : tenues fluo, bandeaux, sourire XXL.
export function sportif({ fem = false } = {}) {
  const neon = fem ? '#ff4fa3' : '#b8f23a';
  const rig = adulte({
    name: fem ? 'Sportive' : 'Sportif', skin: fem ? '#f0c8a8' : '#8a5634', fem,
    face: fem ? { brow: '#6a4a2a', iris: '#3a6a8a', irisLight: '#8ac0e0', lips: '#e06a7a', lipsDark: '#a03a4a', lipGloss: 0.9 } : { brow: '#120a06', iris: '#3a2210', irisLight: '#8a5a30', lips: '#9a5a48', lipsDark: '#6a3a2c' },
    top: M(null, fabric(neon, { grain: 0.05, seed: 79 }), { roughness: 0.5 }), topSleeve: 'court',
    bottom: M(null, fabric('#1a1a20', { grain: 0.05, seed: 80 }), { roughness: 0.6 }),
    shoes: { upper: neon, sole: '#ffffff', accent: '#1a1a20', laces: '#ffffff' },
    hair: (rig, d) => {
      const c = fem ? '#e0b060' : '#120a06';
      capOf(rig, d, c, { front: 0.6, side: 0.05, back: -0.7, scale: 1.02 });
      if (fem) { const hm = hairMat(c); rig.head.add(lock([[0, d.headH * 0.4, -d.headD * 0.48], [0, d.headH * 0.2, -d.headD * 0.62], [0, -0.4, -d.headD * 0.58], [0, -1.0, -d.headD * 0.5]], 0.22, hm, { flat: 0.6, tip: 0.3 })); } // queue de cheval
      else rig.head.add(mesh(new THREE.SphereGeometry(1, 24, 14), std(c, { roughness: 0.9 }), { pos: [0, d.headH * 0.32, -0.05], scale: [d.headW * 0.51, d.headH * 0.2, d.headD * 0.52] }));
      rig.head.add(mesh(new THREE.CylinderGeometry(1, 1, 0.16, 48, 1, true), std('#ffffff', { roughness: 0.8, side: THREE.DoubleSide }), { pos: [0, d.headH * 0.3, -0.02], scale: [d.headW * 0.53, 1, d.headD * 0.54] })); // bandeau
    },
  });
  return rig;
}
// Les artistes : salopette tachée de peinture / robe colorée et foulard.
function splatTex(base, { seed = 3, size = 256 } = {}) {
  const c = canvas(size); const g = c.getContext('2d'); const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  const cols = ['#e8483c', '#f4c842', '#3a8ae8', '#2fb36a', '#ffffff', '#b84ae8'];
  for (let i = 0; i < 40; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); g.arc(r() * size, r() * size, 2 + r() * 7, 0, 7); g.fill(); }
  return { map: tex(c, { repeat: [2, 2] }) };
}
export function artiste({ fem = false } = {}) {
  const rig = adulte({
    name: fem ? 'Artiste (femme)' : 'Artiste (homme)', skin: fem ? '#c48b60' : '#e2b08a', fem,
    face: fem ? { brow: '#2a1a10', iris: '#4a2814', irisLight: '#a06a3a', lips: '#c04a3a', lipsDark: '#80302a', lipGloss: 0.6, eyeshadow: 'rgba(60,140,150,0.5)' } : { brow: '#7a5030', iris: '#4e6a3a', irisLight: '#9ab070', lips: '#b87264', lipsDark: '#80463a' },
    top: fem ? M(null, splatTex('#f2a03a', { seed: 81 }), { roughness: 0.9 }) : M(null, fabric('#efe8dc', { grain: 0.08, seed: 82 }), { roughness: 0.9 }),
    topSleeve: fem ? 'court' : 'long',
    bottom: fem ? M(null, splatTex('#2f6f8a', { seed: 83 }), { roughness: 0.9 }) : M(null, splatTex('#4a6a9a', { seed: 84 }), { roughness: 0.9 }), skirt: fem,
    shoes: fem ? { upper: '#c84a3a', sole: '#f2e6cf', laces: '#c84a3a' } : { upper: '#f2e6cf', sole: '#f2e6cf', accent: '#e8483c', laces: '#f2e6cf', high: true },
    hair: (rig, d) => {
      if (fem) {
        capOf(rig, d, '#1a100a', { front: 0.64, side: -0.1, back: -0.85, scale: 1.035 });
        bun(rig, d, '#1a100a', { y: 0.55, z: -0.1, r: 0.48, messy: true });
        rig.head.add(mesh(new THREE.TorusGeometry(0.96, 0.12, 10, 48, Math.PI), M(null, splatTex('#e8483c', { seed: 85 }), { roughness: 0.9 }), { pos: [0, 0.4, 0.02], rot: [0.25, 0, 0], scale: [1.02, 0.62, 1] })); // foulard
      } else {
        capOf(rig, d, '#a8743c', { front: 0.6, side: 0.05, back: -0.7, scale: 1.02 });
        rig.head.add(mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), M(null, ribbed('#e8483c', { ribs: 30 }), { roughness: 0.95 }), { pos: [0, 0.42, -0.08], scale: [d.headW * 0.545, d.headH * 0.5, d.headD * 0.56] })); // bonnet
      }
    },
  });
  if (!fem) { const d = rig.dims; const bib = M(null, splatTex('#4a6a9a', { seed: 84 }), { roughness: 0.9 }); rig.torso.add(mesh(rbox(d.torsoW * 0.7, d.torsoH * 0.55, 0.06, 0.03), bib, { pos: [0, d.torsoH * 0.3, d.torsoD * 0.56] })); for (const sx of [-1, 1]) rig.torso.add(mesh(rbox(0.12, d.torsoH * 0.6, 0.05, 0.02), bib, { pos: [sx * d.torsoW * 0.28, d.torsoH * 0.75, d.torsoD * 0.55] })); }
  return rig;
}
// Enfant figurant (files du Bureau, grande famille) : varié par une graine.
export function enfantFigurant({ seed = 1 } = {}) {
  const r = rng(seed * 7 + 3); const pick = (a) => a[Math.floor(r() * a.length)];
  const skin = pick(['#f0c8a8', '#d9a47c', '#b87a52', '#8a5634', '#6a3e22']);
  const rig = buildRig({
    name: 'Enfant ' + seed, skin,
    dims: { legH: 1.2, legW: 0.5, legD: 0.52, torsoW: 1.04, torsoH: 1.1, torsoD: 0.6, armW: 0.38, armL: 1.0, headW: 1.75, headH: 1.65, headD: 1.52 },
    face: { lashes: r() > 0.5 ? 'long' : 'short', liner: false, wing: 0, lipsNatural: true, eyeW: 152, eyeH: 142, iris: pick(['#5a3216', '#3a6a8a', '#4e6a3a']), blush: 'rgba(230,110,90,0.35)', freckles: r() * 0.6 },
  });
  const d = rig.dims;
  const top = M(null, fabric(pick(['#e8483c', '#3a8ae8', '#2fb36a', '#f4c842', '#b84ae8', '#ff8a3a']), { grain: 0.1, seed }), { roughness: 0.9 });
  const bot = M(null, denim(pick(['#5f7fae', '#3f5577', '#7a7a80']), { seed: seed + 1 }), { roughness: 0.9 });
  topBlock(rig, top, { h: 1, w: 1.06, d: 1.06 });
  for (const sd of ['L', 'R']) { sleeve(rig, sd, top, { w: 1.2, len: d.armL * 0.45 }); bareArm(rig, sd, d.armL * 0.38); }
  waist(rig, bot, 0.26);
  for (const sd of ['L', 'R']) { pantLeg(rig, sd, bot, { w: 1.1, bottom: 0.2 }); sneaker(rig, sd, { upper: pick(['#f4f4f2', '#2a2a2e', '#e8483c']), sole: '#ffffff' }); }
  const hc = pick(['#1a100a', '#5a3216', '#a8743c', '#e0b060', '#3a2212']);
  rig.head.add(hairCap(d, std(hc, { roughness: 0.7 }), { front: 0.6, side: 0.05, back: -0.72, scale: 1.02 }));
  rig.head.add(mesh(new THREE.SphereGeometry(1, 24, 14), std(hc, { roughness: 0.75 }), { pos: [0, d.headH * 0.32, -0.05], scale: [d.headW * 0.52, d.headH * 0.24, d.headD * 0.53] }));
  if (r() > 0.5) for (const sx of [-1, 1]) rig.head.add(mesh(new THREE.SphereGeometry(0.3, 16, 12), std(hc, { roughness: 0.75 }), { pos: [sx * 0.75, d.headH * 0.2, -0.3] })); // couettes
  relaxedArms(rig);
  return rig;
}

export const CATALOGUE_EP03 = { noe, parfaiteMere, parfaitPere, vraieMere, vraiPere, dameBureau, sportif, artiste, enfantFigurant };
