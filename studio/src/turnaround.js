// Fiche personnage : 4 vues du corps (face, 3/4, profil, dos) + 4 expressions en gros plan.
// Même mise en page que les fiches de référence (1672 x 941).
import * as THREE from 'three';
import { makeRenderer, studioScene, frameCam } from './lib/studio.js';
import { CATALOGUE } from './lib/characters.js';

const q = new URLSearchParams(location.search);
const who = q.get('char') || 'lina';
const exprs = (q.get('expr') || 'neutre,choc,triste,rire').split(',');
const W = 1672, H = 941, top = Math.round(H * 0.6), pw = W / 4;

const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H;
document.body.appendChild(sheet);
const g = sheet.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);

const rr = makeRenderer(Math.round(pw), top);
const scene = studioScene(rr);
const rig = CATALOGUE[who]();
scene.add(rig.root);
rig.root.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(rig.root);
const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());

// rangée du haut : corps entier
[0, -35, -90, 180].forEach((az, i) => {
  const cam = frameCam(pw / top, center, size.y, az, { fov: 22, elev: +(q.get('elev') || 4), margin: 1.08 });
  rr.render(scene, cam); g.drawImage(rr.domElement, i * pw, 0);
});
// rangée du bas : gros plans du visage
const rf = rr; rr.setSize(Math.round(pw), H - top); // même renderer : l'environnement (PMREM) lui appartient
const hp = new THREE.Vector3(); rig.head.getWorldPosition(hp); hp.y -= rig.dims.headH * 0.18;
exprs.forEach((e, i) => {
  rig.setExpression(e);
  const cam = frameCam(pw / (H - top), hp, rig.dims.headH * 1.55, 0, { fov: 18, elev: 2, margin: 1 });
  rf.render(scene, cam); g.drawImage(rf.domElement, i * pw, top);
});
window.SHEET = sheet.toDataURL('image/png');
window.DONE = true;
