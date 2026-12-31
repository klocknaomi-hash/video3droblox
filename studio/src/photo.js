// Photo de classe de l'épisode 04 : 24 élèves en trois rangs, SANS Sacha. Rendue une fois → src/assets/photo_classe.jpg
import * as THREE from 'three';
import { makeRenderer } from './lib/studio.js';
import { CATALOGUE_EP04 as C } from './lib/characters_ep04.js';
import { interiorLight } from './lib/sets_ep02.js';
import { mesh, std } from './lib/body.js';
export const CLASSE = ['ines', 'tom', 'malo', 'jade', 'basile'];
const w = 1360, h = 880, rr = makeRenderer(w, h), sc = new THREE.Scene();
interiorLight(sc, rr, 'jour', { center: new THREE.Vector3(0, 3, 0), size: 14, sunDir: new THREE.Vector3(-0.4, 0.9, 0.9) });
sc.add(mesh(new THREE.PlaneGeometry(60, 30), std('#8fb4c4'), { pos: [0, 10, -5] }), mesh(new THREE.PlaneGeometry(60, 40), std('#b9a888'), { rot: [-Math.PI / 2, 0, 0] }));
for (const [k, y] of [[1, 1.75], [2, 3.5]]) sc.add(mesh(new THREE.BoxGeometry(20, y, 1.9), std('#a07a52'), { pos: [0, y / 2, 2 - k * 1.9 - 0.1] })); // gradins
const eleves = [...CLASSE.map((n) => C[n]()), ...[...Array(19)].map((_, i) => C.eleve({ seed: i + 1 }))];
const ordre = [5, 0, 6, 7, 2, 8, 9, 10, 11, 12, 1, 13, 3, 14, 15, 16, 17, 18, 19, 4, 20, 21, 22, 23];
ordre.forEach((k, i) => {
  const r = eleves[k], rang = Math.floor(i / 8), x = ((i % 8) - 3.5) * 2.25 + (rang === 1 ? 0.5 : rang === 2 ? -0.2 : 0);
  r.root.position.set(x, rang * 1.75, 2 - rang * 1.9); r.setExpression(['sourire', 'sourire', 'rire', 'fier'][(k * 3) % 4]); if (k === 4) r.setExpression('neutre'); sc.add(r.root);
});
const cam = new THREE.PerspectiveCamera(20, w / h, 0.1, 200); cam.position.set(0, 5.6, 36); cam.lookAt(0, 4.1, 0);
rr.render(sc, cam); window.SHEET = rr.domElement.toDataURL('image/jpeg', 0.92); window.DONE = true;
