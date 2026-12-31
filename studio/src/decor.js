// Aperçu d'un décor : chaque cadrage prédéfini rendu en 9:16, côte à côte.
// decor.html?set=D2&w=540  (+ personnages de test placés sur les "spots")
import * as THREE from 'three';
import { makeRenderer } from './lib/studio.js';
import { DECORS as D1 } from './lib/sets.js';
import { DECORS_EP02 } from './lib/sets_ep02.js';
import { DECORS_EP03 } from './lib/sets_ep03.js';
import { DECORS_EP03B } from './lib/sets_ep03b.js';
import { DECORS_EP04, places, photoPrete } from './lib/sets_ep04.js';
const DECORS = { ...DECORS_EP04, ...D1, ...DECORS_EP02, ...DECORS_EP03, ...DECORS_EP03B };
import { CATALOGUE as C1 } from './lib/characters.js';
import { CATALOGUE_EP03 } from './lib/characters_ep03.js';
import { CATALOGUE_EP04 } from './lib/characters_ep04.js';
const CATALOGUE = { ...C1, ...CATALOGUE_EP03, ...CATALOGUE_EP04 };

const q = new URLSearchParams(location.search);
const id = q.get('set') || 'D2';
const w = +(q.get('w') || 540), h = Math.round(w * 16 / 9);
const CAST = {
  D2: [['lina', 'trottoir_g', 1, 0.6], ['yanis', 'trottoir_d', 1, -1.2]],
  D3: [['kenza', 'seuil', 2.4, 0.2]],
  D4: [['lina', 'coiffeuse', 1, 0.5]],
  D5: [['maire', 'estrade', 1, 0]],
  D5f: [['maire', 'estrade', 1, 0], ['mamie', 'foule', 1, 0.4], ['enfant', 'foule', 1, -0.3]],
  A1: [['louis:maison', 'gauche', 1, 0.6], ['louis:manteau', 'droite', 1, -0.6]],
  A1j: [['louis:bureau', 'bureau', 1, 1.2]],
  A2: [['louis:chemise', 'balcon', 1, 2.8]],
  A2v: [['louis:chemise', 'centre', 1, -0.4]],
  A2n: [['petiteAmie', 'centre', 1, 0.2]],
  B1: [['louis:varsity', 'centre', 1, 0.3], ['mere', 'porte', 1, -0.5]],
  B2: [['mere', 'cuisine', 1, 0.2], ['louis:chemise', 'milieu', 1, -0.8]],
  B3: [['louis:varsity', 'prof', 1, 0]], B3e: [['louis:varsity', 'prof', 1, 0]],
  B4: [['louis:varsity', 'allee', 1, Math.PI]],
  B5: [['louis:bureau', 'poste', 1, 0.4], ['petiteAmie', 'equipe', 1, -0.3]],
  B6: [['petiteAmie', 'debout', 1, 0.4], ['louis:chemise', 'groupe', 1, -0.6]],
  C1: [['dameBureau', 'dame', 1, 0], ['noe:sweat', 'noe', 1, Math.PI], ['vraieMere', 'parentA', 1, Math.PI + 0.3], ['vraiPere', 'parentB', 1, Math.PI - 0.3]],
  C2e: [['noe:sweat', 'allee', 1, Math.PI + 0.2], ['parfaiteMere', 'porte', 1, 0.2], ['parfaitPere', 'garage', 1, -0.3]],
  C2en: [['noe:pyjama', 'allee', 1, Math.PI]],
  C2c: [['noe:sweat', 'tabouret', 1, Math.PI], ['parfaiteMere', 'mere', 1, 0], ['parfaitPere', 'pere', 1, 0]],
  C2cn: [['parfaiteMere:nuit', 'mere', 1, 0]],
  C2s: [['noe:sweat', 'canape_g', 1, Math.PI], ['parfaitPere', 'canape_d', 1, Math.PI]],
  C2sn: [['noe:pyjama', 'canape_c', 1, Math.PI]],
  C2n: [['noe:sweat', 'milieu', 1, 0.4]],
  C2nn: [['noe:pyjama', 'lit_bord', 1, 0.5]],
  C2p: [['parfaiteMere:nuit', 'mere', 1, 0], ['parfaitPere:nuit', 'pere', 1, 0], ['noe:pyjama', 'porte', 1, Math.PI]],
};
await photoPrete;
const r = makeRenderer(w, h);
const scene = new THREE.Scene();
const set = DECORS[id]();
scene.add(set.group); set.light(scene, r);
(CAST[id] || []).forEach(([who, spot, s, ry], i) => {
  const [nm, tn] = who.split(':'); const rig = CATALOGUE[nm](tn ? { tenue: tn } : {}); rig.root.scale.setScalar(s); rig.root.rotation.y = ry;
  rig.root.position.copy(set.spots[spot]); rig.root.position.x += (i - 1) * (id === 'D5f' && i ? 4 : 0);
  if (set.spots[spot].y > 0.5 && id.startsWith('C')) { rig.pose({ legL: [-Math.PI / 2, 0, 0.05], legR: [-Math.PI / 2, 0, -0.05] }); rig.root.position.y = set.spots[spot].y - rig.hips.position.y * s; }
  if (id === 'D5f' && i) rig.root.position.z += 4;
  scene.add(rig.root);
});
// Classe de l'épisode 04 : 24 élèves assis, Sacha au fond, la maîtresse au tableau
if (/^S[12]/.test(id)) {
  const L = id === 'S2' ? [...Array(24)].map((_, i) => ['eleve', i + 40]) : [['eleve', 1], ['ines'], ['tom'], ['eleve', 2], ['malo'], ['eleve', 3], ['eleve', 4], ['jade'], ...[...Array(15)].map((_, i) => ['eleve', i + 5]), ['basile']];
  const pose = (k, p, seed) => { const g = CATALOGUE[k]({ seed }); g.pose({ legL: [-Math.PI / 2, 0, 0.03], legR: [-Math.PI / 2, 0, -0.03], armL: [-0.75, 0, 0.1], armR: [-0.75, 0, -0.1] }); g.root.position.set(p.x, p.y - g.hips.position.y + 0.3, p.z); g.root.rotation.y = Math.PI; scene.add(g.root); return g; };
  places().forEach((p, i) => pose(L[i][0], new THREE.Vector3(...p).multiplyScalar(3.2), L[i][1]));
  pose('sacha', set.spots.sacha).setExpression('sourire');
  const m = CATALOGUE[id === 'S2' ? 'maitresse2' : 'maitresse'](); m.root.position.copy(set.spots.maitresse); scene.add(m.root);
}
if (id === 'S3') for (const [sp, ry] of [['milieu', Math.PI], ['bout', Math.PI]]) { const s = CATALOGUE.sacha({ sac: true }); s.root.position.copy(set.spots[sp]); s.root.rotation.y = ry; scene.add(s.root); }
const only = q.get('cams'); const names = only ? only.split(',') : Object.keys(set.cams);
const sheet = document.createElement('canvas'); sheet.width = w * names.length; sheet.height = h; document.body.appendChild(sheet);
const g = sheet.getContext('2d');
names.forEach((n, i) => {
  const c = set.cams[n]; const cam = new THREE.PerspectiveCamera(c.fov, w / h, 0.1, 4000);
  cam.position.copy(c.pos); cam.lookAt(c.target);
  r.render(scene, cam); g.drawImage(r.domElement, i * w, 0);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(i * w, 0, 260, 34); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText(id + ' · ' + n, i * w + 10, 24);
});
window.SHEET = sheet.toDataURL('image/jpeg', 0.88); window.DONE = true;
