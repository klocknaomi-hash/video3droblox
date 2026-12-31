// Rendu image par image d'un épisode : window.renderFrame(n) → JPEG (dataURL).
import * as THREE from 'three';
import { makeRenderer } from './lib/studio.js';
import { DECORS as D1 } from './lib/sets.js';
import { DECORS_EP02 } from './lib/sets_ep02.js';
import { SHOTS as S1 } from './episodes/ep01.js';
import { SHOTS as S2 } from './episodes/ep02.js';
import { SHOTS as S3 } from './episodes/ep03.js';
import { SHOTS as S4 } from './episodes/ep04.js';
import { DECORS_EP04, photoPrete } from './lib/sets_ep04.js';
import { DECORS_EP03 } from './lib/sets_ep03.js';
import { DECORS_EP03B } from './lib/sets_ep03b.js';
const DECORS = { ...D1, ...DECORS_EP02, ...DECORS_EP03, ...DECORS_EP03B, ...DECORS_EP04 };

const q = new URLSearchParams(location.search);
const SHOTS = { '02': S2, '03': S3, '04': S4 }[q.get('ep')] || S1;
const W = +(q.get('w') || 1080), H = Math.round(W * 16 / 9), FPS = 30;
const r = makeRenderer(W, H);
document.body.appendChild(r.domElement);
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 5000);
let cur = null;
const blurCanvas = document.createElement('canvas'); blurCanvas.width = W; blurCanvas.height = H;

function enter(shot) {
  if (cur) cur.scene.traverse((o) => { o.geometry?.dispose?.(); });
  const scene = new THREE.Scene();
  const set = DECORS[shot.set]();
  scene.add(set.group); set.light(scene, r);
  const ctx = {};
  ctx.scene = scene;
  const cast = shot.build(ctx, scene, set) || [];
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
  const draw = (tt) => { shot.update(tt, { cam, set: cur.set, u: (tt - shot.t0) / (shot.t1 - shot.t0), ctx: cur.ctx }); r.render(cur.scene, cam); };
  const b = shot.blur ? shot.blur(t) : 0;
  if (!b) { draw(t); return r.domElement.toDataURL('image/jpeg', 0.92); }
  // accéléré : moyenne de sous-images sur 1/30 s (traînées de mouvement)
  const N = 6, c2 = blurCanvas.getContext('2d');
  c2.globalCompositeOperation = 'copy';
  for (let i = 0; i < N; i++) {
    draw(t - (i / N) / FPS);
    c2.globalAlpha = i === 0 ? 1 : 1 / (i + 1);
    c2.drawImage(r.domElement, 0, 0);
    c2.globalCompositeOperation = 'source-over';
  }
  draw(t);
  return blurCanvas.toDataURL('image/jpeg', 0.92);
};
await photoPrete;   // photo de classe de l'épisode 04, décodée avant le premier rendu
window.READY = true;
