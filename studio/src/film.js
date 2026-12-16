// Rendu image par image d'un épisode : window.renderFrame(n) → JPEG (dataURL).
import * as THREE from 'three';
import { makeRenderer } from './lib/studio.js';
import { DECORS } from './lib/sets.js';
import { SHOTS } from './episodes/ep01.js';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9), FPS = 30;
const r = makeRenderer(W, H);
document.body.appendChild(r.domElement);
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 5000);
let cur = null;

function enter(shot) {
  if (cur) cur.scene.traverse((o) => { o.geometry?.dispose?.(); });
  const scene = new THREE.Scene();
  const set = DECORS[shot.set]();
  scene.add(set.group); set.light(scene, r);
  const ctx = {};
  const cast = shot.build(ctx, scene) || [];
  cast.forEach((c) => { scene.add(c.root); if (c.root.scale.x < 0.5) c.root.traverse((o) => { o.receiveShadow = false; o.castShadow = false; }); });
  cur = { shot, scene, set, ctx };
}
window.shotAt = (t) => SHOTS.findIndex((s) => t >= s.t0 && t < s.t1);
window.SHOTS_MID = (k = 0.6) => SHOTS.map((s) => Math.round((s.t0 + (s.t1 - s.t0) * k) * FPS));
window.renderFrame = (n) => {
  const t = n / FPS;
  const i = window.shotAt(t);
  if (i < 0) return null;
  const shot = SHOTS[i];
  if (!cur || cur.shot !== shot) enter(shot);
  const u = (t - shot.t0) / (shot.t1 - shot.t0);
  shot.update(t, { cam, set: cur.set, u, ctx: cur.ctx });
  r.render(cur.scene, cam);
  return r.domElement.toDataURL('image/jpeg', 0.92);
};
window.READY = true;
