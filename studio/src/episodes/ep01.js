// Épisode 01 · Les compliments — 58 plans, coupes calées sur les mots de la voix (words.json).
// Chaque plan : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene) → rigs, update(t, {cam, set, u, ctx}) }.
import * as THREE from 'three';
import WORDS from '../../../episodes/01-les-compliments/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE } from '../lib/characters.js';
import { idle, walk, face, sit, growScale, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';
import { pigeon, dog, cloudLayer, airplane, paper, crack, sweatDrop, puff, chair, heels, glow } from '../lib/props.js';

export const FPS = 30;
export const DURATION = 101.0;
export const w = (i) => WORDS[i].s;   // début du mot n° i
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = (who, opts) => (who === 'figurant' ? CATALOGUE.figurant(opts) : CATALOGUE[who]());
const place = (rig, p, ry = 0, s = 1) => { rig.root.position.copy(p); rig.root.rotation.y = ry; rig.root.scale.setScalar(s); return rig; };
const M = 1 / 1.65;                    // échelle d'un rig pour 1 m de haut
const HEAD = 4.41;                     // hauteur du centre de la tête d'un rig à l'échelle 1
const headOf = (rig) => rig.root.position.clone().add(V(0, HEAD * rig.root.scale.y, 0));
export const LINA_S = 0.3 * M;
const SIDE = -(3 * U + 1.6 * U), CURB = 0.15 * U; // trottoir gauche de la rue (D2)

// --- tailles qui évoluent au fil de l'histoire
export const linaScale = (t) => (t < w(292) ? growScale(t, w(155), 0.3 * M, 0.4 * M, 0.45) : growScale(t, w(292), 0.4 * M, 1.4 * M, 0.9));
const step = (t, t0, a, b, d = 0.45) => lerp(a, b, ease.inOut(clamp((t - t0) / d)));
export function maireScale(t) {
  let m = 200;
  if (t > w(213)) m = step(t, w(213), 200, 190, 1.5);
  if (t > w(220)) m = step(t, w(220), 190, 100);
  if (t > w(221)) m = step(t, w(221), 100, 10);
  if (t > w(222)) m = step(t, w(222), 10, 0.3, 0.6);
  if (t > w(300)) m = 0.3;
  let s = m * M;
  if (t > w(307)) s = growScale(t, w(307), 0.3 * M, 0.4 * M, 0.45);
  return s;
}

// --- caméra : interpolation entre deux cadrages + légère caméra à l'épaule
function camMove(cam, u, a, b, { e = ease.inOut, shake = 0.03, roll = 0, t = 0 } = {}) {
  const k = e(clamp(u));
  cam.position.copy(vlerp(a.pos, b.pos, k));
  cam.fov = lerp(a.fov, b.fov, k); cam.updateProjectionMatrix();
  const tg = vlerp(a.target, b.target, k);
  const sh = shake * a.pos.distanceTo(a.target) * 0.05;
  tg.x += wobble(t * 2.2, 1) * sh; tg.y += wobble(t * 2.2, 2) * sh;
  cam.lookAt(tg);
  if (roll) cam.rotateZ(roll);
}
// Avancée lente vers un point, depuis une direction donnée.
function push(cam, u, t, target, dir, dist, fov = 40, k = 0.85, extra = {}) {
  const d = dir.clone().normalize();
  camMove(cam, u, { pos: target.clone().addScaledVector(d, dist), target, fov }, { pos: target.clone().addScaledVector(d, dist * k), target, fov }, { t, ...extra });
}

// --- poses
function kneel(rig) { rig.pose({ legL: [Math.PI / 2, 0, 0], legR: [Math.PI / 2, 0, 0] }); rig.root.position.y -= (rig.dims.legH - rig.dims.legD / 2) * rig.root.scale.y; }
function cheer(rig, t, seed = 0) { rig.pose({ armL: [-2.7 + Math.sin(t * 6 + seed) * 0.25, 0, -0.3], armR: [-2.7 + Math.cos(t * 6 + seed) * 0.25, 0, 0.3] }); }
function megaphone(rig) { rig.pose({ armL: [-1.9, 0.5, -0.9], armR: [-1.9, -0.5, 0.9] }); }

// --- foule : n figurants autour d'une zone, tournés vers un point
function crowd(ctx, n, center, spread, lookAt, seed = 100, depth = spread) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i * 2.399) % (Math.PI * 2), r = Math.sqrt((i + 0.5) / n);
    const p = center.clone().add(V(Math.cos(a) * r * spread, 0, Math.sin(a) * r * depth));
    const rig = P('figurant', { seed: seed + i, type: ['homme', 'femme', 'ado', 'femme', 'homme'][i % 5] });
    place(rig, p); faceTowards(rig, lookAt); out.push(rig);
  }
  ctx.crowd = out;
  return out;
}
const crowdIdle = (ctx, t, expr = 'neutre', o = {}) => ctx.crowd.forEach((r, i) => {
  idle(r, t, { seed: i, headAmp: 0.6 });
  if (o.up) r.head.rotation.x = -0.45; if (o.down) r.head.rotation.x = 0.35;
  face(r, Array.isArray(expr) ? expr[i % expr.length] : expr, t, { blinkSeed: i, talk: o.talk && i % 2 === 0 });
  if (o.cheer && i % 3 === 0) cheer(r, t, i);
});

// --- Lina et le maire tels qu'ils sont au temps t
function linaRig(ctx, p, ry, t, o = {}) {
  const l = P('lina'); place(l, p, ry, linaScale(t)); if (o.heels) ctx.heelH = heels(l); ctx.lina = l; return l;
}
const MAIRE_POS = V(0, 0, -150);
function maireRig(ctx, p = MAIRE_POS, ry = 0, t = 0) { const m = P('maire'); place(m, p, ry, maireScale(t)); ctx.maire = m; ctx.crack = crack(m); return m; }
const noShadow = (rig) => rig.root.traverse((o) => { o.castShadow = false; });
// plans avec le maire géant : brume repoussée loin, sinon il disparaît dans le voile
const farFog = (scene) => { if (scene.fog) { scene.fog.near = 900; scene.fog.far = 4000; } };
const headW = (rig) => { rig.root.updateMatrixWorld(true); return rig.head.getWorldPosition(new THREE.Vector3()).add(V(0, 0.9 * rig.root.scale.y, 0)); };
// masque les éléments de décor (lampadaires, bacs…) placés entre la caméra et le sujet
function clearView(scene, min, max) {
  const box = new THREE.Box3(min, max), b = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isGroup && o.parent && o.parent.parent === scene && b.setFromObject(o).intersectsBox(box) && b.getSize(new THREE.Vector3()).x < 12) o.visible = false; });
}
const kneelDrop = (rig) => V(0, -(rig.dims.legH - rig.dims.legD / 2) * rig.root.scale.y, 0);
const clouds = (scene, y = 445, o = {}) => { const c = cloudLayer(y, { radius: 300, n: 40, size: 24, ...o }); c.position.z = -150; scene.add(c); return c; };

// ============================================================================ PLANS
export const SHOTS = [
  // 1 — La ville vue du ciel, arrivée avec roulis
  { a: 0, b: 3, set: 'D1', build() {}, update(t, { cam, set, u }) {
    const c = set.cams.ciel;
    camMove(cam, u, { pos: c.pos.clone().multiplyScalar(1.35).add(V(-80, 40, 0)), target: V(-30, 0, 0), fov: 55 }, { pos: c.pos, target: c.target, fov: 50 }, { e: ease.out, roll: lerp(0.25, 0, ease.out(u)), shake: 0 });
  } },
  // 2 — Une passante complimente un passant
  { a: 3, b: 8, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 3, type: 'femme' }), V(-1.4, 0, 0), Math.PI / 2 - 0.35);
      ctx.b = place(P('figurant', { seed: 7, type: 'homme' }), V(1.4, 0, 0), -Math.PI / 2 + 0.35);
      ctx.bg = [place(P('figurant', { seed: 12, type: 'homme' }), V(-6, 0, -14), 0), place(P('figurant', { seed: 15, type: 'femme' }), V(5, 0, -22), Math.PI)];
      return [ctx.a, ctx.b, ...ctx.bg];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.a, t, { seed: 1 }); face(ctx.a, 'sourire', t, { talk: true, blinkSeed: 1 }); ctx.a.pose({ armR: [-0.9, 0, 0.2] });
      idle(ctx.b, t, { seed: 2 }); face(ctx.b, t > w(5) ? 'rire' : 'sourcil', t, { blinkSeed: 2 });
      ctx.bg.forEach((r, i) => walk(r, t, { from: V(i ? 5 : -6, 0, i ? -22 : -14), dir: V(0, 0, i ? -1 : 1), speed: 3.5, seed: i }));
      camMove(cam, u, { pos: V(-2.5, 3.6, 15.5), target: V(-0.3, 3.0, 0), fov: 40 }, { pos: V(1.5, 3.6, 14), target: V(0.3, 3.0, 0), fov: 39 }, { t });
  } },
  // 3 — Le passant grandit (+10 cm sur « dix »)
  { a: 8, b: 14, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 3, type: 'femme' }), V(-1.7, 0, 0), Math.PI / 2);
      ctx.b = place(P('figurant', { seed: 7, type: 'homme' }), V(1.7, 0, 0), -Math.PI / 2 + 0.5);
      return [ctx.a, ctx.b];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.a, t, { seed: 1 }); face(ctx.a, t > w(12) ? 'choc' : 'sourire', t, { blinkSeed: 1 });
      ctx.b.root.scale.setScalar(growScale(t, w(12), 1, 1.09, 0.4));
      idle(ctx.b, t, { seed: 2, arms: t > w(12) ? 0.35 : 0.08 }); face(ctx.b, t > w(12) ? 'rire' : 'sourire', t, { blinkSeed: 2 });
      camMove(cam, u, { pos: V(2.2, 1.0, 10.5), target: V(1.5, 3.8, 0), fov: 44 }, { pos: V(1.9, 1.3, 7.8), target: V(1.6, 4.4, 0), fov: 42 }, { t });
  } },
  // 4 — Lina, 30 cm, au milieu des chaussures géantes (plongée)
  { a: 14, b: 19, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 4 * U);
      linaRig(ctx, ctx.sp, 0.2, 0);
      ctx.walkers = [0, 1, 2, 3].map((i) => P('figurant', { seed: 30 + i, type: ['homme', 'femme', 'ado', 'femme'][i] }));
      return [ctx.lina, ...ctx.walkers];
    }, update(t, { cam, u, ctx }) {
      const sp = ctx.sp;
      idle(ctx.lina, t, { seed: 3, headAmp: 0.4 }); ctx.lina.head.rotation.x = -0.1; ctx.lina.head.rotation.y = 0;
      face(ctx.lina, 'blase', t, { blinkSeed: 3, look: [0, -16] });
      const W = [[V(-4.6, 0, -1.3), V(1, 0, 0)], [V(4.2, 0, -2.6), V(-1, 0, 0)], [V(-8.5, 0, -3.8), V(1, 0, 0.04)], [V(9.5, 0, -1.6), V(-1, 0, 0)]];
      ctx.walkers.forEach((r, i) => walk(r, t - w(14), { from: sp.clone().add(W[i][0]), dir: W[i][1], speed: 4.2, seed: i * 0.7 }));
      const head = sp.clone().add(V(0, 1.0, 0));
      camMove(cam, u, { pos: head.clone().add(V(0.15, 1.35, 1.7)), target: head.clone().add(V(0, -0.5, -0.5)), fov: 60 }, { pos: head.clone().add(V(0.1, 1.1, 1.35)), target: head.clone().add(V(0, -0.45, -0.45)), fov: 58 }, { shake: 0.008, t });
  } },
  // 5 — Sur la place, tout le monde se complimente
  { a: 19, b: 25, set: 'D5', build(ctx) {
      ctx.people = [];
      [[-7, 4], [0, 8], [7, 3], [-4, 15], [5, 14]].forEach(([x, z], i) => {
        ctx.people.push(place(P('figurant', { seed: 50 + i * 2, type: i % 2 ? 'homme' : 'femme' }), V(x - 1.5, 0, z), Math.PI / 2 - 0.7));
        ctx.people.push(place(P('figurant', { seed: 51 + i * 2, type: i % 3 ? 'homme' : 'femme' }), V(x + 1.5, 0, z), -Math.PI / 2 + 0.7));
      });
      return ctx.people;
    }, update(t, { cam, u, ctx }) {
      ctx.people.forEach((r, i) => { idle(r, t, { seed: i }); face(r, i % 2 ? 'rire' : 'sourire', t, { talk: i % 2 === 0, blinkSeed: i }); if (i % 2 === 0) r.pose({ armR: [-0.8 - Math.sin(t * 4 + i) * 0.2, 0, 0.2] }); });
      camMove(cam, u, { pos: V(2, 6, 34), target: V(0, 3.5, 6), fov: 45 }, { pos: V(1.5, 5.2, 27), target: V(0, 3.5, 6), fov: 44 }, { t });
  } },
  // 6 — Terrasse du café : le serveur complimente une cliente
  { a: 25, b: 28, set: 'D2', build(ctx) {
      const tbl = V(-(3 * U + 1.6 * U * 0.9) - 0.2, CURB, -8 * U + 2 * 2.2 * U); ctx.tbl = tbl;
      const a = 2.6, chairP = tbl.clone().add(V(Math.cos(a) * 0.6 * U, 0, Math.sin(a) * 0.6 * U));
      ctx.cl = place(P('figurant', { seed: 61, type: 'femme' }), chairP, 0); faceTowards(ctx.cl, tbl);
      const cd = V(Math.cos(a), 0, Math.sin(a)), pp = V(-Math.sin(a), 0, Math.cos(a)); ctx.cd = cd; ctx.pp = pp;
      ctx.sv = place(P('figurant', { seed: 62, type: 'serveur' }), chairP.clone().addScaledVector(pp, -2.4).addScaledVector(cd, -0.4), 0);
      faceTowards(ctx.sv, ctx.cl.root.position);
      return [ctx.cl, ctx.sv];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.cl, t, { seed: 5 }); sit(ctx.cl, ctx.tbl.y + 0.46 * U); face(ctx.cl, 'rire', t); ctx.cl.head.rotation.y = 0.5;
      idle(ctx.sv, t, { seed: 6 }); face(ctx.sv, 'sourire', t, { talk: true }); ctx.sv.pose({ armL: [-1.3, 0, -0.1] });
      const c = ctx.tbl.clone(), mid = ctx.cl.root.position.clone().addScaledVector(ctx.pp, -1.1); mid.y = c.y + 3.3;
      const cp = c.clone().addScaledVector(ctx.cd, -8).addScaledVector(ctx.pp, -1.0); cp.y = c.y + 3.6;
      camMove(cam, u, { pos: cp, target: mid, fov: 42 }, { pos: cp.clone().addScaledVector(ctx.cd, 1.0), target: mid, fov: 40 }, { t });
  } },
  // 7 — « Jolie coiffure ! » : une femme grandit
  { a: 28, b: 32, set: 'D2', build(ctx) {
      ctx.w = place(P('figurant', { seed: 71, type: 'femme' }), V(SIDE, CURB, 10 * U), 0.5);
      ctx.m = place(P('figurant', { seed: 72, type: 'homme' }), V(SIDE + 3.2, CURB, 12 * U), -2.2);
      return [ctx.w, ctx.m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.w, t, { seed: 7 }); ctx.w.root.scale.setScalar(growScale(t, w(31), 1, 1.09, 0.4));
      face(ctx.w, t > w(31) ? 'rire' : t > w(29) ? 'fier' : 'sourire', t);
      if (t > w(29)) ctx.w.pose({ armR: [-2.6, 0, 0.6] });
      idle(ctx.m, t, { seed: 8 }); face(ctx.m, 'sourire', t, { talk: t < w(30) });
      const p = ctx.w.root.position;
      camMove(cam, u, { pos: p.clone().add(V(1.4, 1.3, 7.5)), target: p.clone().add(V(0, 4.4, 0)), fov: 42 }, { pos: p.clone().add(V(0.9, 1.6, 5.6)), target: p.clone().add(V(0, 4.8, 0)), fov: 40 }, { t });
  } },
  // 8 — Les baskets neuves d'un ado, remontée, il grandit
  { a: 32, b: 38, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 81, type: 'ado' }), V(SIDE, CURB, 2 * U), 0.25);
      return [ctx.a];
    }, update(t, { cam, ctx }) {
      idle(ctx.a, t, { seed: 9 });
      ctx.a.root.scale.setScalar(growScale(t, w(37), 1, 1.09, 0.4));
      face(ctx.a, t > w(37) ? 'fier' : 'sourire', t);
      const p = ctx.a.root.position, k = ease.inOut(clamp((t - w(32) - 0.3) / 1.2));
      cam.position.copy(p.clone().add(V(0.4, lerp(0.7, 3.9, k), lerp(4.0, 6.2, k))));
      cam.fov = lerp(40, 44, k); cam.updateProjectionMatrix();
      cam.lookAt(p.clone().add(V(0, lerp(0.35, 4.2, k) + wobble(t * 3) * 0.03, 0)));
  } },
  // 9 — Kenza, 4 m ; Lina minuscule au premier plan
  { a: 38, b: 44, set: 'D3', build(ctx) {
      ctx.k = place(P('kenza'), V(1.4 * U, 0, 2.4 * U), -0.15, 4 * M);
      ctx.l = linaRig(ctx, V(0.2 * U, 0, 6.4 * U), Math.PI - 0.3, 0);
      return [ctx.k, ctx.l];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.k, t, { seed: 10 }); face(ctx.k, t > w(42) ? 'fier' : 'sourire', t); ctx.k.head.rotation.x = 0.25;
      idle(ctx.l, t, { seed: 11 }); ctx.l.head.rotation.x = -0.12; face(ctx.l, 'blase', t);
      const l = ctx.l.root.position;
      camMove(cam, u, { pos: l.clone().add(V(0.6, 0.35, 2.4)), target: l.clone().add(V(0, 0.8, -1)), fov: 55 }, { pos: l.clone().add(V(1.2, 1.0, 8.5)), target: V(1.0 * U, 6.6, 2.4 * U), fov: 62 }, { t });
  } },
  // 10 — Kenza passe sa porte à genoux
  { a: 44, b: 50, set: 'D3', build(ctx) {
      ctx.k = place(P('kenza'), V(0, 0, 3.2 * U), Math.PI, 4 * M);
      return [ctx.k];
    }, update(t, { cam, u, ctx }) {
      const k = ease.inOut(clamp(u * 1.1));
      ctx.k.root.position.set(0, 0, lerp(3.2 * U, 0.6 * U, k)); ctx.k.root.rotation.y = Math.PI;
      idle(ctx.k, t, { seed: 12 }); kneel(ctx.k); ctx.k.torso.rotation.x = 0.35; ctx.k.head.rotation.x = 0.2;
      ctx.k.pose({ armL: [-0.6, 0, -0.2], armR: [-0.6, 0, 0.2] });
      face(ctx.k, 'gene', t);
      camMove(cam, u, { pos: V(5.5 * U, 2.6 * U, 6.5 * U), target: V(0, 2.2 * U, 1.5 * U), fov: 48 }, { pos: V(4.6 * U, 2.4 * U, 5.6 * U), target: V(0, 2.3 * U, 0.8 * U), fov: 46 }, { t });
  } },
  // 11 — Une jambe de pantalon géante au milieu de la place
  { a: 50, b: 56, set: 'D5', build(ctx, scene) {
      const m = maireRig(ctx, V(30, 0, -110), 0.3, 0); noShadow(m); farFog(scene);
      crowd(ctx, 14, V(0, 0, 18), 14, V(20, 60, -40), 200);
      return [m, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.3, { seed: 1, headAmp: 0.2 });
      crowdIdle(ctx, t, ['sourire', 'rire'], { up: true });
      camMove(cam, u, { pos: V(-6, 3.2, 52), target: V(20, 40, -90), fov: 58 }, { pos: V(-4, 3.2, 44), target: V(22, 48, -94), fov: 57 }, { t });
  } },
  // 12 — La foule crie vers le haut
  { a: 56, b: 63, set: 'D5', build(ctx) {
      crowd(ctx, 12, V(0, 0, 10), 9, V(0, 60, -150), 220, 6);
      return ctx.crowd;
    }, update(t, { cam, u, ctx }) {
      crowdIdle(ctx, t, ['rire', 'sourire'], { up: true, talk: true, cheer: true });
      camMove(cam, u, { pos: V(2, 1.6, -4), target: V(0, 5, 14), fov: 52 }, { pos: V(1.5, 1.4, -1), target: V(0, 5.4, 14), fov: 50 }, { t });
  } },
  // 13 — Panoramique rapide le long du maire, jusqu'aux nuages
  { a: 63, b: 67, set: 'D5', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene);
      return [m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.3, { seed: 1, headAmp: 0.2 }); face(ctx.maire, 'fier', t);
      const k = ease.inOut(clamp(u * 1.05));
      cam.position.set(120, lerp(8, 300, k), 520); cam.fov = 50; cam.updateProjectionMatrix();
      cam.lookAt(V(0, lerp(20, 520, k), -150));
  } },
  // 14 — Sa tête est dans les nuages ; un avion passe
  { a: 67, b: 73, set: 'D5', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene);
      clouds(scene, 445, { radius: 380, n: 60 });
      ctx.plane = airplane(); ctx.plane.scale.setScalar(3); scene.add(ctx.plane);
      return [m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.4, { seed: 1, headAmp: 0.3 }); face(ctx.maire, 'fier', t, { look: [12, -4] });
      const h = headOf(ctx.maire);
      ctx.plane.position.set(lerp(-260, 300, u), h.y + 150, -330);
      camMove(cam, u, { pos: h.clone().add(V(220, -60, 720)), target: h.clone().add(V(0, 20, 0)), fov: 42 }, { pos: h.clone().add(V(180, -50, 620)), target: h.clone().add(V(0, 30, 0)), fov: 42 }, { t });
  } },
  // 15 — Quand il parle, sa voix résonne
  { a: 73, b: 80, set: 'D5', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene);
      clouds(scene);
      return [m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.4, { seed: 1, headAmp: 0.2 }); face(ctx.maire, 'fier', t, { talk: t < w(79) + 0.3 });
      const h = headOf(ctx.maire).add(V(0, -40, 0));
      push(cam, u, t, h, V(0.15, 0.05, 1), 480, 40, 0.75);
  } },
  // 16 — Insert : un frigo vide
  { a: 80, b: 85, set: 'D6', build() {}, update(t, { cam, set, u }) {
      const c = set.cams;
      camMove(cam, u, c.face, { pos: c.citron.pos.clone().lerp(c.face.pos, 0.35), target: c.citron.target, fov: 40 }, { t, shake: 0.01 });
  } },
  // 17 — « Moi, c'est Lina. »
  { a: 85, b: 88, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 0), 0.25, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 4 }); face(ctx.lina, 'fier', t); ctx.lina.pose({ armR: [0, 0, 0.9], armL: [-0.3, 0, -0.2] });
      push(cam, u, t, headOf(ctx.lina).add(V(0, -0.15, 0)), V(0.25, 0.05, 1), 2.6, 38, 0.82);
  } },
  // 18 — Zéro compliment (moue)
  { a: 88, b: 92, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 0), 0.1, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 5 }); face(ctx.lina, 'blase', t, { extra: { mouth: 'flat', smile: -0.35 } });
      push(cam, u, t, headOf(ctx.lina).add(V(0, 0.05, 0)), V(-0.1, 0.05, 1), 2.0, 38, 0.86);
  } },
  // 19 — Elle se regarde dans une vitrine : elle est jolie
  { a: 92, b: 98, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE + 1.2, CURB, -8), -Math.PI / 2, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 6 }); face(ctx.lina, t > w(96) ? 'sourcil' : 'neutre', t, { look: [-6, 0] });
      if (t > w(95)) ctx.lina.pose({ armR: [-2.4, 0, 0.5] });
      const h = headOf(ctx.lina);
      camMove(cam, u, { pos: h.clone().add(V(-1.9, 0.1, 0.5)), target: h, fov: 36 }, { pos: h.clone().add(V(-1.6, 0.08, 0.35)), target: h, fov: 35 }, { t });
  } },
  // 20 — Plongée verticale : la foule passe sans baisser les yeux
  { a: 98, b: 105, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 0);
      linaRig(ctx, ctx.sp, 0, 0);
      ctx.walkers = [0, 1, 2, 3, 4, 5].map((i) => P('figurant', { seed: 300 + i, type: ['homme', 'femme', 'ado', 'femme', 'homme', 'femme'][i] }));
      return [ctx.lina, ...ctx.walkers];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 7 }); face(ctx.lina, 'blase', t, { look: [0, -20] });
      const L = [[-1.6, -8, 1], [1.5, 7, -1], [-0.7, -16, 1], [2.0, -13, 1], [-2.2, 14, -1], [0.9, 20, -1]];
      ctx.walkers.forEach((r, i) => walk(r, t - w(98), { from: ctx.sp.clone().add(V(L[i][0], 0, L[i][1])), dir: V(0, 0, L[i][2]), speed: 4.4, seed: i }));
      const s = ctx.sp.clone();
      camMove(cam, u, { pos: s.clone().add(V(0, 7, 0.3)), target: s, fov: 55 }, { pos: s.clone().add(V(0, 4.4, 0.3)), target: s, fov: 55 }, { t, shake: 0, roll: 0.3 * u });
  } },
  // 21 — Une semelle géante passe au-dessus d'elle
  { a: 105, b: 108, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 0);
      linaRig(ctx, ctx.sp, 0, 0);
      ctx.wk = P('figurant', { seed: 320, type: 'homme' });
      return [ctx.lina, ctx.wk];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 8 }); face(ctx.lina, 'choc', t, { look: [0, -24] }); ctx.lina.head.rotation.x = -0.15;
      walk(ctx.wk, t - w(105), { from: ctx.sp.clone().add(V(0.35, 0, -3.5)), dir: V(0, 0, 1), speed: 4.0 });
      const s = ctx.sp.clone();
      camMove(cam, u, { pos: s.clone().add(V(0.2, 0.25, 2.0)), target: s.clone().add(V(0, 2.6, -0.6)), fov: 70 }, { pos: s.clone().add(V(0.2, 0.25, 1.8)), target: s.clone().add(V(0, 2.8, -0.6)), fov: 70 }, { t });
  } },
  // 22 — Un pigeon la double sur le trottoir
  { a: 108, b: 116, set: 'D2', build(ctx, scene) {
      ctx.sp = V(SIDE + 1.5, CURB, 0);
      clearView(scene, ctx.sp.clone().add(V(0.6, 0, -3)), ctx.sp.clone().add(V(6, 6, 5)));
      linaRig(ctx, ctx.sp, 0, 0);
      ctx.pg = pigeon(); scene.add(ctx.pg.root);
      return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      const k = t - w(108);
      walk(ctx.lina, k, { from: ctx.sp.clone(), dir: V(0, 0, 1), speed: 0.55, scale: 0.18 });
      face(ctx.lina, t > w(110) ? 'choc' : 'determine', t);
      if (t > w(110)) ctx.lina.head.rotation.y = 0.5;
      ctx.pg.root.position.copy(ctx.sp).add(V(0.7, 0, -1.2 + k * 1.6)); ctx.pg.step(k, 1.2);
      const c = ctx.lina.root.position.clone().add(V(0.45, 0.55, 0));
      camMove(cam, u, { pos: c.clone().add(V(3.6, 0.1, 0.4)), target: c, fov: 50 }, { pos: c.clone().add(V(3.4, 0.1, 0.8)), target: c.clone().add(V(0, 0, 0.6)), fov: 50 }, { t });
  } },
  // 23 — « Alors j'ai tout essayé. » (avancée rapide)
  { a: 116, b: 120, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 2), 0, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 9 }); face(ctx.lina, 'determine', t); ctx.lina.pose({ armR: [-1.5, 0, 0.3] });
      const h = headOf(ctx.lina).add(V(0, -0.1, 0));
      camMove(cam, clamp(u * 3), { pos: h.clone().add(V(0, 0.05, 3.2)), target: h, fov: 40 }, { pos: h.clone().add(V(0, 0.03, 1.5)), target: h, fov: 40 }, { e: ease.out, t });
  } },
  // 24 — Trois heures de tresses (accéléré, sur la coiffeuse)
  { a: 120, b: 124, set: 'D4', build(ctx) {
      linaRig(ctx, V(-1.92, 2.59, -5.12), 0.35, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 10 });
      const f = Math.sin(t * 40);
      ctx.lina.pose({ armL: [-2.6 + f * 0.3, 0, -0.5], armR: [-2.6 - f * 0.3, 0, 0.5] });
      face(ctx.lina, 'determine', t);
      const h = headOf(ctx.lina);
      camMove(cam, u, { pos: h.clone().add(V(1.3, 0.5, 2.6)), target: h.clone().add(V(0, -0.35, 0)), fov: 44 }, { pos: h.clone().add(V(1.05, 0.4, 2.1)), target: h.clone().add(V(0, -0.35, 0)), fov: 44 }, { t });
  } },
  // 25 — Elle pose fièrement, personne ne regarde
  { a: 124, b: 129, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 0);
      linaRig(ctx, ctx.sp, 0.3, 0);
      ctx.walkers = [0, 1, 2].map((i) => P('figurant', { seed: 340 + i, type: ['femme', 'homme', 'ado'][i] }));
      return [ctx.lina, ...ctx.walkers];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 11 }); face(ctx.lina, 'fier', t); ctx.lina.pose({ armR: [0, 0, 0.9], armL: [-2.5, 0, -0.4] });
      const L = [[-2.6, -10, 1], [-3.6, 9, -1], [-4.4, 16, -1]];
      ctx.walkers.forEach((r, i) => walk(r, t - w(124), { from: ctx.sp.clone().add(V(L[i][0], 0, L[i][1])), dir: V(0, 0, L[i][2]), speed: 4.2, seed: i }));
      const s = ctx.sp.clone().add(V(0, 0.7, 0));
      camMove(cam, u, { pos: s.clone().add(V(1.6, 0.4, 5)), target: s, fov: 42 }, { pos: s.clone().add(V(1.3, 0.35, 4.2)), target: s, fov: 42 }, { t });
  } },
  // 26 — Des talons de 15 cm (très gros plan, remontée)
  { a: 129, b: 134, set: 'D2', build(ctx) {
      const l = linaRig(ctx, V(SIDE, CURB, 0), 0.2, 0, { heels: true });
      l.root.position.y += ctx.heelH * l.root.scale.y; return [l];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 12 }); face(ctx.lina, 'fier', t);
      const p = ctx.lina.root.position.clone();
      const k = ease.inOut(clamp((u - 0.15) / 0.7));
      const g = V(p.x, CURB, p.z);
      cam.position.copy(g.clone().add(V(0.15, lerp(0.1, 0.75, k), lerp(1.0, 2.3, k))));
      cam.fov = 42; cam.updateProjectionMatrix();
      cam.lookAt(g.clone().add(V(0, lerp(0.08, 0.85, k), 0)));
  } },
  // 27 — Un chien l'emporte par sa veste
  { a: 134, b: 141, set: 'D2', build(ctx, scene) {
      ctx.dg = dog(); scene.add(ctx.dg.root);
      clearView(scene, V(SIDE - 2, 0, -14), V(SIDE + 12, 8, 40));
      linaRig(ctx, V(0, 0, 0), 0, 0);
      return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      const k = t - w(134), d = ctx.dg;
      const p0 = V(SIDE - 1, CURB, -10);
      d.root.position.copy(p0).add(V(0, 0, k * 5.5)); d.trot(k, 1);
      d.root.updateMatrixWorld(true);
      const m = new THREE.Vector3(0, -0.5, 0.75); d.head.localToWorld(m);
      ctx.lina.root.position.copy(m).add(V(0, -HEAD * ctx.lina.root.scale.y * 0.95, 0));
      ctx.lina.root.rotation.set(Math.sin(k * 9) * 0.12, Math.PI / 2, 0);
      ctx.lina.pose({ armL: [-0.3 + Math.sin(k * 12) * 0.6, 0, -0.6], armR: [-0.3 - Math.sin(k * 12) * 0.6, 0, 0.6], legL: [Math.sin(k * 14) * 0.5, 0, 0], legR: [-Math.sin(k * 14) * 0.5, 0, 0] });
      face(ctx.lina, 'choc', t);
      const c = d.root.position.clone().add(V(0, 2.0, 1.2));
      camMove(cam, u, { pos: c.clone().add(V(9, 0.6, 3)), target: c, fov: 40 }, { pos: c.clone().add(V(8, 0.6, 4)), target: c, fov: 40 }, { t });
  } },
  // 28 — Yanis, à genoux devant Lina, transpire
  { a: 141, b: 149, set: 'D2', build(ctx, scene) {
      ctx.sp = V(SIDE, CURB, 0);
      linaRig(ctx, ctx.sp, 0, 0);
      ctx.y = place(P('yanis'), ctx.sp.clone().add(V(0, 0, 3.0)), Math.PI, 1);
      ctx.drop = sweatDrop(ctx.y);
      clearView(scene, ctx.sp.clone().add(V(0.5, 0, -6)), ctx.sp.clone().add(V(7, 8, 2)));
      return [ctx.lina, ctx.y];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 13 }); face(ctx.lina, 'intrigue', t, { look: [0, -14] });
      ctx.y.root.position.copy(ctx.sp).add(V(0, 0, 3.0)); idle(ctx.y, t, { seed: 14 });
      ctx.y.torso.rotation.x = 0.25; ctx.y.head.rotation.x = 0.4;
      face(ctx.y, 'gene', t);
      ctx.drop.position.y = 0.45 - ((t * 0.6) % 0.5);
      camMove(cam, u, { pos: ctx.sp.clone().add(V(6, 2.6, -4.5)), target: ctx.sp.clone().add(V(0, 2.2, 1.4)), fov: 50 }, { pos: ctx.sp.clone().add(V(5.3, 2.5, -4)), target: ctx.sp.clone().add(V(0, 2.2, 1.4)), fov: 49 }, { t });
  } },
  // 29 — « Lina… t'es… trop… »
  { a: 149, b: 152, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 0);
      ctx.y = place(P('yanis'), ctx.sp.clone().add(V(0, 0, 3.0)), Math.PI, 1);
      ctx.drop = sweatDrop(ctx.y); return [ctx.y];
    }, update(t, { cam, u, ctx }) {
      ctx.y.root.position.copy(ctx.sp).add(V(0, 0, 3.0)); idle(ctx.y, t, { seed: 14 });
      ctx.y.torso.rotation.x = 0.25; ctx.y.head.rotation.x = 0.4;
      const speaking = [149, 150, 151].some((i) => t > w(i) && t < w(i) + 0.45);
      face(ctx.y, 'gene', t, { talk: speaking });
      ctx.drop.position.y = 0.45 - ((t * 0.6) % 0.5);
      push(cam, u, t, headOf(ctx.y).add(V(0, -0.3, -0.5)), V(0.2, -0.45, -1), 4.5, 38, 0.88);
  } },
  // 30 — « belle ? » : Lina incrédule
  { a: 152, b: 153, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 0), 0, 0); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 15 }); face(ctx.lina, 'incredule', t, { look: [0, -14] });
      push(cam, u, t, headOf(ctx.lina), V(0, 0.55, 1), 1.9, 40, 0.9);
  } },
  // 31 — Lina grandit un peu (+10 cm)
  { a: 153, b: 157, set: 'D2', build(ctx) {
      ctx.sp = V(SIDE, CURB, 0);
      linaRig(ctx, ctx.sp, 0.2, w(153)); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      ctx.lina.root.scale.setScalar(linaScale(t));
      idle(ctx.lina, t, { seed: 16 }); face(ctx.lina, t > w(155) ? 'sourire' : 'incredule', t);
      const s = ctx.sp.clone();
      camMove(cam, u, { pos: s.clone().add(V(0.6, 0.2, 3.0)), target: s.clone().add(V(0, 0.8, 0)), fov: 42 }, { pos: s.clone().add(V(0.5, 0.2, 2.6)), target: s.clone().add(V(0, 0.95, 0)), fov: 42 }, { t });
  } },
  // 32 — Elle tend l'oreille
  { a: 157, b: 163, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 0), 0, w(157)); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 17 }); face(ctx.lina, 'intrigue', t); ctx.lina.head.rotation.z = 0.15;
      push(cam, u, t, headOf(ctx.lina), V(0.3, 0.05, 1), 2.2, 38, 0.86);
  } },
  // 33 — Pouf (gros plan sur son bras, indice 2)
  { a: 163, b: 167, set: 'D2', build(ctx) {
      linaRig(ctx, V(SIDE, CURB, 0), 0, w(163));
      ctx.pf = puff(); ctx.pf.scale.setScalar(4); ctx.lina.arms.R.add(ctx.pf); ctx.pf.position.set(0.3, -0.7, 0.2);
      return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 18 }); face(ctx.lina, 'choc', t);
      ctx.pf.update(clamp((t - w(163)) / 0.7));
      ctx.lina.root.updateMatrixWorld(true);
      const a = new THREE.Vector3(0, -0.7, 0); ctx.lina.arms.R.localToWorld(a);
      const h = headOf(ctx.lina), mid = a.clone().lerp(h, 0.4);
      camMove(cam, u, { pos: mid.clone().add(V(0.9, 0.15, 1.6)), target: mid, fov: 38 }, { pos: mid.clone().add(V(0.75, 0.12, 1.35)), target: mid, fov: 38 }, { t });
  } },
  // 34 — Yanis gêné siffle en regardant ailleurs
  { a: 167, b: 173, set: 'D2', build(ctx) {
      ctx.y = place(P('yanis'), V(SIDE, CURB, 3), 0.3, 1); ctx.drop = sweatDrop(ctx.y); return [ctx.y];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.y, t, { seed: 19 }); ctx.y.head.rotation.y = 0.6; ctx.y.head.rotation.x = -0.15;
      face(ctx.y, 'gene', t, { extra: { mouth: 'o', open: 0.2 } });
      ctx.drop.position.y = 0.45 - ((t * 0.6) % 0.5);
      push(cam, u, t, headOf(ctx.y), V(-0.2, 0, 1), 6.5, 38, 0.88);
  } },
  // 35 — Samedi, la fête des compliments (vue aérienne)
  { a: 173, b: 179, set: 'D5f', build(ctx) {
      crowd(ctx, 24, V(0, 0, 14), 18, V(0, 4, -26), 400, 12); return ctx.crowd;
    }, update(t, { cam, u, ctx }) {
      crowdIdle(ctx, t, ['sourire', 'rire'], { cheer: true });
      camMove(cam, u, { pos: V(30, 60, 70), target: V(0, 5, -14), fov: 48 }, { pos: V(18, 42, 52), target: V(0, 6, -18), fov: 46 }, { t, e: ease.out });
  } },
  // 36 — Toute la foule face au maire géant
  { a: 179, b: 185, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene);
      crowd(ctx, 20, V(0, 0, 10), 16, V(0, 300, -150), 430, 10); return [m, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.3, { seed: 1, headAmp: 0.2 }); face(ctx.maire, 'fier', t);
      crowdIdle(ctx, t, ['sourire', 'rire'], { up: true, cheer: true });
      camMove(cam, u, { pos: V(6, 2.5, 46), target: V(0, 260, -150), fov: 66 }, { pos: V(5, 2.3, 40), target: V(0, 300, -150), fov: 66 }, { t });
  } },
  // 37 — Un homme crie, les mains en porte-voix
  { a: 185, b: 191, set: 'D5f', build(ctx) {
      ctx.h = place(P('figurant', { seed: 460, type: 'homme' }), V(0, 0, 12), Math.PI);
      crowd(ctx, 8, V(0, 0, 18), 7, V(0, 30, -150), 470, 5); return [ctx.h, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      crowdIdle(ctx, t, 'sourire', { up: true });
      idle(ctx.h, t, { seed: 3 }); megaphone(ctx.h); ctx.h.head.rotation.x = -0.4;
      face(ctx.h, 'rire', t, { talk: true, extra: { mouth: 'o', open: 1.0 } });
      const h = headOf(ctx.h);
      camMove(cam, u, { pos: h.clone().add(V(2.4, -0.6, -6)), target: h.clone().add(V(0, 0.2, 0)), fov: 42 }, { pos: h.clone().add(V(2.0, -0.6, -5)), target: h.clone().add(V(0, 0.2, 0)), fov: 42 }, { t });
  } },
  // 38 — Le maire, flatté, sourire énorme
  { a: 191, b: 200, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene); clouds(scene);
      return [m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.4, { seed: 1, headAmp: 0.2 }); face(ctx.maire, t > w(195) ? 'rire' : 'fier', t);
      push(cam, u, t, headOf(ctx.maire), V(0.2, -0.1, 1), 650, 38, 0.85);
  } },
  // 39 — Crac : une fissure sur sa joue (avancée brusque)
  { a: 200, b: 203, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); farFog(scene); clouds(scene);
      return [m];
    }, update(t, { cam, ctx }) {
      idle(ctx.maire, t * 0.4, { seed: 1, headAmp: 0.1 });
      ctx.crack.visible = t > w(202);
      face(ctx.maire, t > w(202) ? 'choc' : 'rire', t);
      const s = maireScale(t), h = headOf(ctx.maire).add(V(0.35 * s, -0.1 * s, 0));
      camMove(cam, clamp((t - w(202) + 0.1) / 0.25), { pos: h.clone().add(V(60, 0, 620)), target: h, fov: 38 }, { pos: h.clone().add(V(35, 0, 400)), target: h, fov: 38 }, { e: ease.out, t });
  } },
  // 40 — L'air s'échappe, il grimace
  { a: 203, b: 213, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, 0); noShadow(m); ctx.crack.visible = true;
      ctx.pf = puff(24, 9); ctx.pf.scale.setScalar(2.5); ctx.pf.position.set(0.5, -0.2, 0.75); m.head.add(ctx.pf);
      farFog(scene); clouds(scene);
      return [m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t * 0.4, { seed: 1, headAmp: 0.1 }); face(ctx.maire, 'grimace', t);
      ctx.maire.root.rotation.y = Math.sin(t * 30) * 0.01;
      ctx.pf.update((t * 1.6) % 1);
      push(cam, u, t, headOf(ctx.maire), V(0.25, -0.1, 1), 480, 40, 0.92);
  } },
  // 41 — Il se dégonfle comme une énorme bouée
  { a: 213, b: 217, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, MAIRE_POS, 0, w(213)); noShadow(m); farFog(scene); ctx.crack.visible = true;
      crowd(ctx, 20, V(0, 0, 10), 16, V(0, 300, -150), 430, 10); return [m, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      const s = maireScale(t), q = Math.sin(t * 9) * 0.08;
      ctx.maire.root.scale.set(s * (1 + q), s * (1 - q), s * (1 + q));
      idle(ctx.maire, t, { seed: 1 }); face(ctx.maire, 'grimace', t);
      ctx.maire.root.rotation.z = Math.sin(t * 5) * 0.05;
      crowdIdle(ctx, t, 'choc', { up: true });
      camMove(cam, u, { pos: V(12, 4, 70), target: V(0, 290, -150), fov: 68 }, { pos: V(10, 4, 66), target: V(0, 270, -150), fov: 68 }, { t });
  } },
  // 42 — Deux cents mètres. Cent. Dix.
  { a: 217, b: 222, set: 'D5f', build(ctx, scene) {
      const m = maireRig(ctx, V(0, 0, -50), 0, w(217)); noShadow(m); farFog(scene); ctx.crack.visible = true;
      return [m];
    }, update(t, { cam, ctx }) {
      const s = maireScale(t), q = Math.sin(t * 11) * 0.06;
      ctx.maire.root.scale.set(s * (1 + q), s * (1 - q), s * (1 + q));
      idle(ctx.maire, t, { seed: 1 }); face(ctx.maire, 'choc', t);
      const top = HEAD * s;
      cam.position.set(14, 2.2 + Math.min(top * 0.25, 60), 40 + top * 1.1); cam.fov = 60; cam.updateProjectionMatrix();
      cam.lookAt(V(0, Math.max(4, top * 0.6), -50));
  } },
  // 43 — Jusqu'à… trente centimètres. La foule regarde vers le bas
  { a: 222, b: 225, set: 'D5f', build(ctx) {
      const m = maireRig(ctx, V(0, 0, 0), 0, w(222)); ctx.crack.visible = true;
      crowd(ctx, 10, V(0, 0, 0), 7, V(0, 0, 0), 500, 7);
      ctx.crowd.forEach((r) => { const p = r.root.position; if (p.length() < 3.5) p.setLength(3.5); faceTowards(r, V(0, 0, 0)); });
      return [m, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      ctx.maire.root.scale.setScalar(maireScale(t));
      idle(ctx.maire, t, { seed: 1 }); face(ctx.maire, 'triste', t);
      crowdIdle(ctx, t, 'choc', { down: true });
      camMove(cam, u, { pos: V(1.5, 12, 8), target: V(0, 1, 0), fov: 55 }, { pos: V(0.8, 4.2, 3.4), target: V(0, 0.4, 0), fov: 55 }, { t });
  } },
  // 44 — Face à face au ras du sol avec Lina
  { a: 225, b: 228, set: 'D5f', build(ctx) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(225)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(225));
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); face(ctx.maire, 'triste', t);
      idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, 'choc', t);
      camMove(cam, u, { pos: V(0.4, 0.75, 3.4), target: V(0, 0.75, 0), fov: 42 }, { pos: V(0.3, 0.72, 2.8), target: V(0, 0.75, 0), fov: 42 }, { t });
  } },
  // 45 — Visages choqués (panoramique)
  { a: 228, b: 233, set: 'D5f', build(ctx) {
      ctx.row = [0, 1, 2, 3, 4].map((i) => place(P('figurant', { seed: 520 + i, type: ['femme', 'homme', 'ado', 'femme', 'homme'][i] }), V(i * 2.6 - 5.2, 0, 4 - Math.abs(i - 2) * 0.5), Math.PI));
      return ctx.row;
    }, update(t, { cam, u, ctx }) {
      ctx.row.forEach((r, i) => { idle(r, t, { seed: i }); r.head.rotation.x = 0.3; face(r, i % 2 ? 'choc' : 'inquiet', t, { blinkSeed: i }); });
      camMove(cam, u, { pos: V(-6.5, 4.0, -3.5), target: V(-5.2, 4.2, 4), fov: 40 }, { pos: V(6.5, 4.0, -3.5), target: V(5.2, 4.2, 4), fov: 40 }, { t, shake: 0.01 });
  } },
  // 46 — Yanis se touche la poitrine, inquiet
  { a: 233, b: 244, set: 'D5f', build(ctx) {
      ctx.y = place(P('yanis'), V(0, 0, 6), 0.15, 1); return [ctx.y];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.y, t, { seed: 20 }); ctx.y.pose({ armR: [-1.4, 0.6, 0.9] }); ctx.y.head.rotation.x = 0.3;
      face(ctx.y, 'inquiet', t, { look: [0, 12] });
      push(cam, u, t, headOf(ctx.y).add(V(0, -0.6, 0)), V(0.2, 0.0, 1), 6.5, 40, 0.85);
  } },
  // 47 — Kenza tape sur son bras : Bong. Creux.
  { a: 244, b: 252, set: 'D5f', build(ctx) {
      ctx.k = place(P('kenza'), V(0, 0, 8), 0, 4 * M); return [ctx.k];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.k, t, { seed: 21 });
      const knock = t > w(246) && t < w(251) ? Math.abs(Math.sin((t - w(246)) * 9)) : 0;
      ctx.k.pose({ armL: [-1.2, 0.9, -0.3], armR: [-0.9 - knock * 0.25, -0.7, 0.4] });
      face(ctx.k, t > w(250) ? 'inquiet' : 'intrigue', t, { look: [-10, 10] });
      const h = headOf(ctx.k).add(V(0, -2.2, 0));
      push(cam, u, t, h, V(0.25, 0.05, 1), 16, 42, 0.88);
  } },
  // 48 — Silence : la foule immobile, un papier qui vole
  { a: 252, b: 256, set: 'D5f', build(ctx, scene) {
      crowd(ctx, 22, V(0, 0, 12), 16, V(0, 2, 0), 560, 10);
      ctx.pp = paper(); scene.add(ctx.pp);
      return ctx.crowd;
    }, update(t, { cam, u, ctx }) {
      crowdIdle(ctx, t * 0.3, 'inquiet', { down: true });
      ctx.pp.position.set(lerp(-14, 10, u), 2.5 + Math.sin(u * 9) * 1.2, 30 + Math.sin(u * 4) * 2); ctx.pp.rotation.set(u * 6, u * 4, u * 3);
      camMove(cam, u, { pos: V(0, 6, 44), target: V(0, 3, 6), fov: 44 }, { pos: V(0, 5.8, 41), target: V(0, 3, 6), fov: 44 }, { t, shake: 0.005 });
  } },
  // 49 — Le maire, triste, se tourne vers Lina
  { a: 256, b: 260, set: 'D5f', build(ctx) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(256)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(256));
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); ctx.maire.root.rotation.y = -Math.PI / 2 + 0.6; ctx.maire.head.rotation.x = lerp(0.35, 0, ease.inOut(clamp(u * 1.3)));
      face(ctx.maire, 'triste', t);
      idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, 'inquiet', t);
      push(cam, u, t, headOf(ctx.maire), V(0.35, 0.05, 1), 1.6, 40, 0.88);
  } },
  // 50 — Champ-contrechamp au ras du sol
  { a: 260, b: 269, set: 'D5f', build(ctx) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(260)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(260));
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); face(ctx.maire, 'emue', t);
      idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, t > w(264) ? 'emue' : 'neutre', t);
      const onLina = t > w(264);
      const tg = headOf(onLina ? ctx.lina : ctx.maire);
      const from = onLina ? V(1.0, 0, 0.75) : V(-1.0, 0, 0.75);
      push(cam, onLina ? (t - w(264)) / (w(269) - w(264)) : (t - w(260)) / (w(264) - w(260)), t, tg, from, 1.7, 40, 0.9);
  } },
  // 51 — « Tes tresses… elles sont magnifiques. » (sincère)
  { a: 269, b: 278, set: 'D5f', build(ctx) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(269)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(269));
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, 'emue', t);
      const speaking = t > w(273) && t < w(277) + 0.6;
      face(ctx.maire, 'emue', t, { talk: speaking });
      push(cam, u, t, headOf(ctx.maire), V(-0.45, 0.02, 1), 1.5, 38, 0.86);
  } },
  // 52 — Lina émue, une larme
  { a: 278, b: 285, set: 'D5f', build(ctx) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(278)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(278)); return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); face(ctx.maire, 'emue', t);
      idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, 'emue', t, { extra: { tears: clamp(u * 1.5) } });
      push(cam, u, t, headOf(ctx.lina), V(1, 0.02, 0.5), 1.5, 38, 0.86);
  } },
  // 53 — « Et il le pensait. » La lumière chaude monte
  { a: 285, b: 289, set: 'D5f', build(ctx, scene) {
      maireRig(ctx, V(0.38, 0, 0), -Math.PI / 2 + 0.6, w(285)); ctx.crack.visible = true;
      linaRig(ctx, V(-0.38, 0, 0), Math.PI / 2 - 0.6, w(285));
      ctx.gl = glow(); ctx.gl.position.set(0.2, 1.4, 1.2); scene.add(ctx.gl);
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.maire, t, { seed: 2 }); face(ctx.maire, 'sourire', t);
      idle(ctx.lina, t, { seed: 3 }); face(ctx.lina, 'emue', t, { extra: { tears: 1 } });
      ctx.gl.intensity = lerp(0, 6, ease.inOut(u));
      push(cam, u, t, headOf(ctx.lina), V(1, 0.05, 0.6), 1.5, 38, 0.8);
  } },
  // 54 — Elle prend un mètre d'un coup ; la foule recule
  { a: 289, b: 295, set: 'D5f', build(ctx, scene) {
      linaRig(ctx, V(0, 0, 0), 0, w(289));
      crowd(ctx, 14, V(0, 0, 0), 9, V(0, 0, 0), 600, 9);
      ctx.crowd.forEach((r) => { const p = r.root.position; if (p.length() < 4.5) p.setLength(4.5); if (p.z > 3 && Math.abs(p.x) < 4) p.x += 5 * Math.sign(p.x || 1); faceTowards(r, V(0, 0, 0)); r.p0 = p.clone(); });
      ctx.gl = glow(); ctx.gl.position.set(0, 2, 3); ctx.gl.intensity = 8; scene.add(ctx.gl);
      return [ctx.lina, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      ctx.lina.root.scale.setScalar(linaScale(t));
      idle(ctx.lina, t, { seed: 4 }); face(ctx.lina, t > w(292) ? 'rire' : 'emue', t);
      const back = ease.out(clamp((t - w(292)) / 0.8));
      ctx.crowd.forEach((r) => { r.root.position.copy(r.p0).multiplyScalar(1 + back * 0.35); });
      crowdIdle(ctx, t, t > w(292) ? 'choc' : 'inquiet', { down: t < w(292) + 0.3 });
      camMove(cam, u, { pos: V(1.2, 0.6, 9.5), target: V(0, 2.2, 0), fov: 50 }, { pos: V(1.0, 0.6, 8.8), target: V(0, 3.0, 0), fov: 50 }, { t });
  } },
  // 55 — Elle tape sur son bras : Plein.
  { a: 295, b: 301, set: 'D5f', build(ctx) {
      linaRig(ctx, V(0, 0, 0), 0, w(295)); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 5 });
      const knock = t > w(296) && t < w(300) + 0.3 ? Math.abs(Math.sin((t - w(296)) * 9)) : 0;
      ctx.lina.pose({ armL: [-1.2, 0.9, -0.3], armR: [-0.9 - knock * 0.25, -0.7, 0.4] });
      face(ctx.lina, t > w(300) ? 'rire' : 'sourire', t, { look: [-8, 8] });
      push(cam, u, t, headOf(ctx.lina).add(V(0, -0.4, 0)), V(0.2, 0.05, 1), 5.2, 40, 0.88);
  } },
  // 56 — Le lendemain : le maire, tout petit sur une chaise, prend 10 cm
  { a: 301, b: 309, set: 'D5', build(ctx, scene) {
      ctx.ch = chair(); ctx.ch.position.set(0, 3.84, -24); scene.add(ctx.ch);
      maireRig(ctx, V(0, 3.84 + 1.65, -24.1), 0, w(301));
      return [ctx.maire];
    }, update(t, { cam, u, ctx }) {
      ctx.maire.root.scale.setScalar(maireScale(t));
      idle(ctx.maire, t, { seed: 6 }); face(ctx.maire, t > w(307) ? 'rire' : 'sourire', t);
      const c = V(0, 3.84 + 1.65 + 0.6, -24.1);
      camMove(cam, u, { pos: c.clone().add(V(0.8, 0.5, 4.6)), target: c, fov: 40 }, { pos: c.clone().add(V(0.6, 0.4, 3.8)), target: c, fov: 40 }, { t });
  } },
  // 57 — Lina et le maire côte à côte, elle lui sourit
  { a: 309, b: 320, set: 'D5', build(ctx, scene) {
      ctx.ch = chair(); ctx.ch.position.set(0.9, 3.84, -24); scene.add(ctx.ch);
      maireRig(ctx, V(0.9, 3.84 + 1.65, -24.1), 0, w(309));
      linaRig(ctx, V(-1.8, 3.84, -23.6), 0.5, w(309));
      return [ctx.maire, ctx.lina];
    }, update(t, { cam, u, ctx }) {
      ctx.maire.root.scale.setScalar(maireScale(t));
      idle(ctx.maire, t, { seed: 6 }); face(ctx.maire, 'sourire', t, { look: [-14, -8] });
      idle(ctx.lina, t, { seed: 7 }); ctx.lina.head.rotation.x = 0.12; face(ctx.lina, 'sourire', t);
      const c = V(-0.4, 3.84 + 2.4, -23.8);
      camMove(cam, u, { pos: c.clone().add(V(1.5, 0.8, 10)), target: c, fov: 42 }, { pos: c.clone().add(V(1.2, 0.6, 8.2)), target: c, fov: 42 }, { t });
  } },
  // 58 — « Et toi… ton dernier compliment, tu le pensais vraiment ? » (regard caméra)
  { a: 320, b: 'fin', set: 'D5', build(ctx) {
      linaRig(ctx, V(-1.8, 3.84, -23.6), 0, w(320)); return [ctx.lina];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.lina, t, { seed: 8, headAmp: 0.5 });
      face(ctx.lina, t > w(327) ? 'sourcil' : 'neutre', t, { look: [0, 0] });
      push(cam, u, t, headOf(ctx.lina).add(V(0, -0.1, 0)), V(0, 0.03, 1), 4.2, 36, 0.78);
  } },
];
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = s.b === 'fin' ? DURATION : w(s.b); }
