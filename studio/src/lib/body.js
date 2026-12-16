// Corps articulé en blocs (style avatar de jeu), réutilisable pour tous les personnages.
// Repère : y vers le haut, le personnage regarde vers +z, pieds à y = 0.
// Hiérarchie : root > hips > (legL, legR, torso > (neck > head, armL, armR)).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeFaceTexture, S as FACE_S } from './face.js';

export const DEFAULT_DIMS = {
  legH: 1.95, legW: 0.6, legD: 0.62, legGap: 0.02,
  torsoW: 1.25, torsoH: 1.5, torsoD: 0.7,
  armW: 0.46, armL: 1.38,
  headW: 1.85, headH: 1.72, headD: 1.6, headR: 0.62, neck: 0.1,
};

const geoCache = new Map();
export function rbox(w, h, d, r = 0.08, seg = 4) {
  const k = [w, h, d, r, seg].map((v) => v.toFixed(3)).join();
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)));
  return geoCache.get(k);
}

// Tête : boîte arrondie gonflée (joues pleines, sommet rond) comme les avatars de référence.
export function headGeometry(d, inflate = 0.55) {
  const g = new RoundedBoxGeometry(d.headW, d.headH, d.headD, 18, d.headR).clone();
  const p = g.attributes.position, hx = d.headW / 2, hy = d.headH / 2, hz = d.headD / 2;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) / hx, y = p.getY(i) / hy, z = p.getZ(i) / hz;
    const n = Math.pow(Math.pow(Math.abs(x), 3.2) + Math.pow(Math.abs(y), 3.2) + Math.pow(Math.abs(z), 3.2), 1 / 3.2);
    let k = 1 + (1 / n - 1) * inflate;
    // joues : un peu plus larges en bas du visage, menton arrondi
    const cheek = 1 + 0.05 * Math.exp(-Math.pow((y + 0.3) / 0.35, 2));
    p.setXYZ(i, x * hx * k * cheek, y * hy * k, z * hz * k);
  }
  g.computeVertexNormals();
  return g;
}

export function mesh(geo, mat, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}

export function std(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, metalness: 0, ...o });
}
export const GOLD = () => std('#e0a93a', { metalness: 1, roughness: 0.28 });
export const SILVER = () => std('#d6d8dc', { metalness: 1, roughness: 0.25 });

// Peau : légère brillance douce + visage peint projeté sur la face avant de la tête.
export function skinMaterial(color, faceTex, headDims) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd9c0'), clearcoat: 0.08 });
  if (!faceTex) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFace = { value: faceTex };
    sh.uniforms.uHead = { value: new THREE.Vector3(headDims.headW, headDims.headH, headDims.headD) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos; varying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position; vObjN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uFace; uniform vec3 uHead; varying vec3 vObjPos; varying vec3 vObjN;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 fuv = vec2(vObjPos.x / uHead.x + 0.5, vObjPos.y / uHead.y + 0.5);
        float fw = smoothstep(0.05, 0.55, normalize(vObjN).z);
        vec4 fc = texture2D(uFace, fuv);
        diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a * fw);
        faceMask = fc.a * fw;`)
      .replace('void main() {', 'float faceMask = 0.0;\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.25, faceMask * 0.6);');
  };
  return m;
}

// Calotte de cheveux : coque autour de la tête, coupée sous la ligne d'implantation.
// hairline(x, z) → y minimal (coordonnées locales de la tête) au-dessus duquel il y a des cheveux.
export function hairCap(dims, material, { scale = 1.035, front = 0.28, side = -0.05, back = -0.35, part = 0 } = {}) {
  const geo = headGeometry(dims);
  const m = material.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHL = { value: new THREE.Vector4(front, side, back, part) };
    sh.uniforms.uHead = { value: new THREE.Vector3(dims.headW, dims.headH, dims.headD) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uHL; uniform vec3 uHead; varying vec3 vObjPos;')
      .replace('void main() {', `void main() {
        float zf = vObjPos.z / (uHead.z * 0.5);       // -1 derrière, +1 devant
        float xf = abs(vObjPos.x) / (uHead.x * 0.5);
        float fr = mix(uHL.y, uHL.x, smoothstep(0.35, 0.85, zf));      // devant / côtés
        float hl = mix(uHL.z, fr, smoothstep(-0.9, 0.2, zf));           // derrière
        // front : la ligne s'arrondit vers les tempes
        hl -= smoothstep(0.55, 1.0, xf) * smoothstep(0.3, 0.9, zf) * 0.22;
        if (vObjPos.y / (uHead.y * 0.5) < hl) discard;`);
  };
  const c = mesh(geo, m, { scale: [scale, scale, scale] });
  c.castShadow = true;
  return c;
}

// ---------------------------------------------------------------------------
// Construit le squelette nu (peau + volumes neutres). Les tenues s'y ajoutent ensuite.
export function buildRig(opts) {
  const d = { ...DEFAULT_DIMS, ...(opts.dims || {}) };
  const face = makeFaceTexture(opts.face || {}, 'neutre');
  const skin = skinMaterial(opts.skin, null);
  const headSkin = skinMaterial(opts.skin, face.texture, d);

  const root = new THREE.Group(); root.name = opts.name || 'perso';
  const hips = new THREE.Group(); hips.position.y = d.legH; root.add(hips);

  const legs = {};
  for (const side of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(side * (d.legW / 2 + d.legGap / 2), 0, 0);
    hips.add(piv); legs[side < 0 ? 'L' : 'R'] = piv;
  }
  const torso = new THREE.Group(); hips.add(torso);
  const neck = new THREE.Group(); neck.position.y = d.torsoH; torso.add(neck);
  const head = new THREE.Group(); head.position.y = d.neck + d.headH / 2; neck.add(head);

  // tête + nez + oreilles
  const headMesh = mesh(headGeometry(d), headSkin); headMesh.receiveShadow = false; head.add(headMesh); // visage toujours propre
  const noseY = (0.5 - (opts.face?.eyeY ?? 553) / FACE_S - 105 / FACE_S) * d.headH;
  const nose = mesh(new THREE.SphereGeometry(1, 24, 16), skin, { pos: [0, noseY + 0.02, d.headD / 2 - 0.035], scale: [0.07 * (opts.noseW || 1), 0.055, 0.04] });
  head.add(nose);
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(1, 16, 12), skin, { pos: [side * d.headW / 2 * 0.98, -0.12, -0.02], scale: [0.07, 0.17, 0.12] });
    head.add(ear);
  }
  const neckMesh = mesh(rbox(d.headW * 0.42, d.neck + 0.2, d.headD * 0.42, 0.08), skin, { pos: [0, d.neck / 2, 0] });
  neck.add(neckMesh);

  // bras : pivot à l'épaule, bras qui pend
  const arms = {};
  for (const side of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(side * (d.torsoW / 2 + d.armW / 2 + 0.01), d.torsoH - d.armW / 2, 0);
    torso.add(piv); arms[side < 0 ? 'L' : 'R'] = piv;
    const hand = new THREE.Group(); hand.position.y = -d.armL; piv.add(hand);
    // main en moufle : paume + pouce
    hand.add(mesh(rbox(d.armW * 0.92, d.armW * 0.85, d.armW * 0.9, 0.12), skin, { pos: [0, -d.armW * 0.32, 0] }));
    hand.add(mesh(rbox(d.armW * 0.32, d.armW * 0.42, d.armW * 0.34, 0.07), skin, { pos: [-side * d.armW * 0.42, -d.armW * 0.2, d.armW * 0.22], rot: [0, 0, side * 0.35] }));
    piv.userData.hand = hand;
  }

  const rig = {
    root, hips, torso, neck, head, headMesh, legs, arms, face, dims: d, skin, headSkin,
    setExpression(e) { face.set(e); },
    // pose : angles en radians { armL:[x,y,z], armR, legL, legR, head:[x,y,z], torso:[x,y,z] }
    pose(p = {}) {
      const set = (o, a) => a && o.rotation.set(a[0] || 0, a[1] || 0, a[2] || 0);
      set(arms.L, p.armL); set(arms.R, p.armR); set(legs.L, p.legL); set(legs.R, p.legR);
      set(head, p.head); set(torso, p.torso);
    },
  };
  return rig;
}
