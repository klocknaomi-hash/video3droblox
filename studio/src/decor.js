// Aperçu d'un décor : chaque cadrage prédéfini rendu en 9:16, côte à côte.
// decor.html?set=D2&w=540  (+ personnages de test placés sur les "spots")
import * as THREE from 'three';
import { makeRenderer } from './lib/studio.js';
import { DECORS } from './lib/sets.js';
import { CATALOGUE } from './lib/characters.js';

const q = new URLSearchParams(location.search);
const id = q.get('set') || 'D2';
const w = +(q.get('w') || 540), h = Math.round(w * 16 / 9);
const CAST = {
  D2: [['lina', 'trottoir_g', 1, 0.6], ['yanis', 'trottoir_d', 1, -1.2]],
  D3: [['kenza', 'seuil', 2.4, 0.2]],
  D4: [['lina', 'coiffeuse', 1, 0.5]],
  D5: [['maire', 'estrade', 1, 0]],
  D5f: [['maire', 'estrade', 1, 0], ['mamie', 'foule', 1, 0.4], ['enfant', 'foule', 1, -0.3]],
};
const r = makeRenderer(w, h);
const scene = new THREE.Scene();
const set = DECORS[id]();
scene.add(set.group); set.light(scene, r);
(CAST[id] || []).forEach(([who, spot, s, ry], i) => {
  const rig = CATALOGUE[who](); rig.root.scale.setScalar(s); rig.root.rotation.y = ry;
  rig.root.position.copy(set.spots[spot]); rig.root.position.x += (i - 1) * (id === 'D5f' && i ? 4 : 0);
  if (id === 'D5f' && i) rig.root.position.z += 4;
  scene.add(rig.root);
});
const names = Object.keys(set.cams);
const sheet = document.createElement('canvas'); sheet.width = w * names.length; sheet.height = h; document.body.appendChild(sheet);
const g = sheet.getContext('2d');
names.forEach((n, i) => {
  const c = set.cams[n]; const cam = new THREE.PerspectiveCamera(c.fov, w / h, 0.1, 4000);
  cam.position.copy(c.pos); cam.lookAt(c.target);
  r.render(scene, cam); g.drawImage(r.domElement, i * w, 0);
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(i * w, 0, 260, 34); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText(id + ' · ' + n, i * w + 10, 24);
});
window.SHEET = sheet.toDataURL('image/jpeg', 0.88); window.DONE = true;
