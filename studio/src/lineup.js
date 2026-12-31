// Planche « alignement » : plusieurs personnages ou tenues côte à côte, corps entier (3/4) + gros plan.
//   lineup.html?list=louis:varsity,louis:chemise&labels=18 ans,22 ans&expr=neutre
import * as THREE from 'three';
import { makeRenderer, studioScene, frameCam } from './lib/studio.js';
import { CATALOGUE as C1 } from './lib/characters.js';
import { CATALOGUE_EP03 } from './lib/characters_ep03.js';
import { CATALOGUE_EP04 } from './lib/characters_ep04.js';
const CATALOGUE = { ...C1, ...CATALOGUE_EP03, ...CATALOGUE_EP04 };

const q = new URLSearchParams(location.search);
const list = (q.get('list') || 'louis').split(',');
const labels = (q.get('labels') || '').split(',');
const exprs = (q.get('expr') || 'neutre').split(',');
const pw = +(q.get('pw') || 360), top = 640, bot = 340, W = pw * list.length, H = top + bot;
const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; document.body.appendChild(sheet);
const g = sheet.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
const rr = makeRenderer(pw, top);
const scene = studioScene(rr);
list.forEach((item, i) => {
  const [who, spec = ''] = item.split(':'); const [tenue, ...flags] = spec.split(/[+ ]/);
  const rig = CATALOGUE[who]({ ...(tenue ? { tenue } : {}), sac: flags.includes('sac'), fem: flags.includes('f') || tenue === 'f', seed: +(flags.find((x) => /^\d+$/.test(x)) || 1) });
  if (flags.includes('led') && rig.led) rig.led.set(1);
  scene.add(rig.root); rig.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig.root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  rig.setExpression(exprs[i % exprs.length]);
  rr.setSize(pw, top); rr.render(scene, frameCam(pw / top, c, size.y, -25, { fov: 22, elev: 4, margin: 1.08 })); g.drawImage(rr.domElement, i * pw, 0);
  const hp = new THREE.Vector3(); rig.head.getWorldPosition(hp); hp.y -= rig.dims.headH * 0.12;
  rr.setSize(pw, bot); rr.render(scene, frameCam(pw / bot, hp, rig.dims.headH * 1.7, -15, { fov: 18, elev: 2, margin: 1 })); g.drawImage(rr.domElement, i * pw, top);
  if (labels[i]) { g.fillStyle = '#222'; g.font = 'bold 24px sans-serif'; g.fillText(labels[i], i * pw + 14, 34); }
  scene.remove(rig.root);
});
window.SHEET = sheet.toDataURL('image/jpeg', 0.9); window.DONE = true;
