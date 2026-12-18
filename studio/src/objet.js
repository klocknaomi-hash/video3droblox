// Planche d'un accessoire : la télécommande sous plusieurs états + en main de Louis.
import * as THREE from 'three';
import { makeRenderer, studioScene, frameCam } from './lib/studio.js';
import { telecommande } from './lib/props.js';
import { louis } from './lib/characters.js';

const W = 1600, H = 900, pw = W / 4;
const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; document.body.appendChild(sheet);
const g = sheet.getContext('2d');
const rr = makeRenderer(pw, H);
const scene = studioScene(rr, { bg: '#2a2a32' });
const r = telecommande(); r.position.set(0, 1.2, 0); scene.add(r);
const c = new THREE.Vector3(0, 1.2, 0);
const panels = [['off', 'éteinte', 0, 0], ['bleu', 'au repos', -25, 0.35], ['violet', 'appui', 30, -0.3]];
panels.forEach(([e, label, az, ry], i) => {
  r.userData.setEtat(e); r.rotation.set(-0.35, ry, 0);
  const cam = frameCam(pw / H, c, 1.25, az, { fov: 20, elev: 12, margin: 1.15 });
  rr.render(scene, cam); g.drawImage(rr.domElement, i * pw, 0);
  g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText(label, i * pw + 16, 40);
});
// en main
scene.remove(r);
const lo = louis(); scene.add(lo.root);
lo.pose({ armR: [-1.15, 0, 0.12], head: [0.25, 0, 0] }); lo.setExpression('intrigue');
const hand = lo.arms.R.userData.hand; const r2 = telecommande(); r2.userData.setEtat('violet');
r2.position.set(0, -0.32, 0.36); r2.rotation.set(-Math.PI / 2 + 0.15, 0, 0); r2.scale.setScalar(0.85); hand.add(r2);
lo.root.updateMatrixWorld(true);
const hp = new THREE.Vector3(); r2.getWorldPosition(hp);
const cam = frameCam(pw / H, hp.clone().add(new THREE.Vector3(0, 1.1, 0)), 4.4, 25, { fov: 22, elev: 14, margin: 1 });
rr.render(scene, cam); g.drawImage(rr.domElement, 3 * pw, 0);
g.fillStyle = '#fff'; g.fillText('en main', 3 * pw + 16, 40);
window.SHEET = sheet.toDataURL('image/jpeg', 0.9); window.DONE = true;
