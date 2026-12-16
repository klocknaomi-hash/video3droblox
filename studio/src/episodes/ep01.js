// Épisode 01 · Les compliments — plans 3D, calés sur la voix finale (secondes de voix_finale.wav).
// Chaque plan : { t0, t1, build() → { scene-setup }, update(t, ctx) } où t est le temps global.
import * as THREE from 'three';
import { DECORS, U } from '../lib/sets.js';
import { CATALOGUE } from '../lib/characters.js';
import { idle, walk, face, sit, growScale, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = (who, opts) => (who === 'figurant' ? CATALOGUE.figurant(opts) : CATALOGUE[who]());
const ADULT = 5.3; // hauteur d'un adulte en unités (1,65 m)
export const LINA_S = 0.3 / 1.65;

// Caméra : interpolation entre deux cadrages + légère caméra à l'épaule.
function camMove(cam, t, a, b, { e = ease.inOut, shake = 0.04, roll = 0 } = {}) {
  const k = e(clamp(t));
  cam.position.copy(vlerp(a.pos, b.pos, k));
  cam.fov = lerp(a.fov, b.fov, k); cam.updateProjectionMatrix();
  const tg = vlerp(a.target, b.target, k);
  tg.x += wobble(t * 3, 1) * shake; tg.y += wobble(t * 3, 2) * shake;
  cam.lookAt(tg);
  if (roll) cam.rotateZ(roll);
}
const place = (rig, p, ry = 0, s = 1) => { rig.root.position.copy(p); rig.root.rotation.y = ry; rig.root.scale.setScalar(s); return rig; };

export const SHOTS = [
  // 1 — La ville vue du ciel, arrivée avec roulis
  { t0: 0.0, t1: 1.06, set: 'D1', build(ctx) {}, update(t, { cam, set, u }) {
    const c = set.cams.ciel;
    camMove(cam, u, { pos: c.pos.clone().multiplyScalar(1.35).add(V(-80, 40, 0)), target: V(-30, 0, 0), fov: 55 }, { pos: c.pos, target: c.target, fov: 50 }, { e: ease.out, roll: lerp(0.25, 0, ease.out(u)), shake: 0 });
  } },

  // 2 — Une passante complimente un passant (rue commerçante)
  { t0: 1.06, t1: 2.24, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 3, type: 'femme' }), V(-1.4, 0, 0), Math.PI / 2 - 0.35);
      ctx.b = place(P('figurant', { seed: 7, type: 'homme' }), V(1.4, 0, 0), -Math.PI / 2 + 0.35);
      ctx.bg = [place(P('figurant', { seed: 12, type: 'homme' }), V(-6, 0, -14), 0), place(P('figurant', { seed: 15, type: 'femme' }), V(5, 0, -22), Math.PI)];
      return [ctx.a, ctx.b, ...ctx.bg];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.a, t, { seed: 1 }); face(ctx.a, 'sourire', t, { talk: true, blinkSeed: 1 });
      ctx.a.pose({ armR: [-0.9, 0, 0.2] });
      idle(ctx.b, t, { seed: 2 }); face(ctx.b, t > 1.7 ? 'rire' : 'sourcil', t, { blinkSeed: 2 });
      ctx.bg.forEach((r, i) => walk(r, t, { from: V(i ? 5 : -6, 0, i ? -22 : -14), dir: V(0, 0, i ? -1 : 1), speed: 3.5, seed: i }));
      camMove(cam, u, { pos: V(-2.5, 3.6, 15.5), target: V(-0.3, 3.0, 0), fov: 40 }, { pos: V(1.5, 3.6, 14), target: V(0.3, 3.0, 0), fov: 39 });
  } },

  // 3 — Le passant grandit (+10 cm sur « dix »)
  { t0: 2.24, t1: 4.44, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 3, type: 'femme' }), V(-1.7, 0, 0), Math.PI / 2);
      ctx.b = place(P('figurant', { seed: 7, type: 'homme' }), V(1.7, 0, 0), -Math.PI / 2 + 0.5);
      return [ctx.a, ctx.b];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.a, t, { seed: 1 }); face(ctx.a, 'choc', t, { blinkSeed: 1 });
      const s = growScale(t, 3.14, 1, 1.09, 0.4);
      ctx.b.root.scale.setScalar(s);
      idle(ctx.b, t, { seed: 2, arms: t > 3.2 ? 0.35 : 0.08 }); face(ctx.b, t > 3.14 ? 'rire' : 'sourire', t, { blinkSeed: 2 });
      camMove(cam, u, { pos: V(2.2, 1.0, 10.5), target: V(1.5, 3.8, 0), fov: 44 }, { pos: V(1.9, 1.3, 7.8), target: V(1.6, 4.4, 0), fov: 42 });
  } },

  // 4 — Lina, 30 cm, au milieu des chaussures géantes (plongée)
  { t0: 4.44, t1: 6.28, set: 'D2', build(ctx) {
      const sp = V(-(3 * U + 1.6 * U), 0.15 * U, 4 * U); ctx.sp = sp;
      ctx.lina = place(P('lina'), sp, 0.2, LINA_S);
      ctx.walkers = [0, 1, 2, 3].map((i) => P('figurant', { seed: 30 + i, type: ['homme', 'femme', 'ado', 'femme'][i] }));
      return [ctx.lina, ...ctx.walkers];
    }, update(t, { cam, u, ctx }) {
      const sp = ctx.sp;
      idle(ctx.lina, t, { seed: 3, headAmp: 0.4 }); ctx.lina.head.rotation.x = -0.1; ctx.lina.head.rotation.y = 0;
      face(ctx.lina, 'blase', t, { blinkSeed: 3, look: [0, -16] }); // les tresses suivent la tête : on lève les yeux, pas la tête
      const W = [[V(-4.6, 0, -1.3), V(1, 0, 0)], [V(4.2, 0, -2.6), V(-1, 0, 0)], [V(-8.5, 0, -3.8), V(1, 0, 0.04)], [V(9.5, 0, -1.6), V(-1, 0, 0)]]; // ils passent derrière elle
      ctx.walkers.forEach((r, i) => walk(r, t - 4.44, { from: sp.clone().add(W[i][0]), dir: W[i][1], speed: 4.2, seed: i * 0.7 }));
      const head = sp.clone().add(V(0, 1.0, 0));
      camMove(cam, u, { pos: head.clone().add(V(0.15, 1.35, 1.7)), target: head.clone().add(V(0, -0.5, -0.5)), fov: 60 }, { pos: head.clone().add(V(0.1, 1.1, 1.35)), target: head.clone().add(V(0, -0.45, -0.45)), fov: 58 }, { shake: 0.008 });
  } },

  // 5 — Sur la place, tout le monde se complimente
  { t0: 6.28, t1: 7.92, set: 'D5', build(ctx) {
      ctx.people = [];
      const pairs = [[-7, 4], [0, 8], [7, 3], [-4, 15], [5, 14]];
      pairs.forEach(([x, z], i) => {
        const a = place(P('figurant', { seed: 50 + i * 2, type: i % 2 ? 'homme' : 'femme' }), V(x - 1.5, 0, z), Math.PI / 2 - 0.7);
        const b = place(P('figurant', { seed: 51 + i * 2, type: i % 3 ? 'homme' : 'femme' }), V(x + 1.5, 0, z), -Math.PI / 2 + 0.7);
        ctx.people.push(a, b);
      });
      return ctx.people;
    }, update(t, { cam, u, ctx }) {
      ctx.people.forEach((r, i) => { idle(r, t, { seed: i }); face(r, i % 2 ? 'rire' : 'sourire', t, { talk: i % 2 === 0, blinkSeed: i }); if (i % 2 === 0) r.pose({ armR: [-0.8 - Math.sin(t * 4 + i) * 0.2, 0, 0.2] }); });
      camMove(cam, u, { pos: V(2, 6, 34), target: V(0, 3.5, 6), fov: 45 }, { pos: V(1.5, 5.2, 27), target: V(0, 3.5, 6), fov: 44 });
  } },

  // 6 — Terrasse du café : le serveur complimente une cliente
  { t0: 7.92, t1: 8.66, set: 'D2', build(ctx) {
      const tbl = V(-(3 * U + 1.6 * U * 0.9) - 0.2, 0.15 * U, -8 * U + 2 * 2.2 * U); ctx.tbl = tbl;
      const a = 2.6, chair = tbl.clone().add(V(Math.cos(a) * 0.6 * U, 0, Math.sin(a) * 0.6 * U));
      ctx.cl = place(P('figurant', { seed: 61, type: 'femme' }), chair, 0);
      faceTowards(ctx.cl, tbl);
      const cd = V(Math.cos(a), 0, Math.sin(a)), pp = V(-Math.sin(a), 0, Math.cos(a)); ctx.cd = cd; ctx.pp = pp;
      ctx.sv = place(P('figurant', { seed: 62, type: 'serveur' }), chair.clone().addScaledVector(pp, -2.4).addScaledVector(cd, -0.4), 0);
      faceTowards(ctx.sv, ctx.cl.root.position);
      return [ctx.cl, ctx.sv];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.cl, t, { seed: 5 }); sit(ctx.cl, ctx.tbl.y + 0.46 * U); ctx.cl.root.rotation.y += 0; face(ctx.cl, 'rire', t);
      ctx.cl.head.rotation.y = 0.5;
      idle(ctx.sv, t, { seed: 6 }); face(ctx.sv, 'sourire', t, { talk: true }); ctx.sv.pose({ armL: [-1.3, 0, -0.1] });
      const c = ctx.tbl.clone(), mid = ctx.cl.root.position.clone().addScaledVector(ctx.pp, -1.1); mid.y = c.y + 3.3;
      const cp = c.clone().addScaledVector(ctx.cd, -8).addScaledVector(ctx.pp, -1.0); cp.y = c.y + 3.6;
      camMove(cam, u, { pos: cp, target: mid, fov: 42 }, { pos: cp.clone().addScaledVector(ctx.cd, 1.0), target: mid, fov: 40 });
  } },

  // 7 — « Jolie coiffure ! » : une femme grandit (contre-plongée)
  { t0: 8.66, t1: 10.6, set: 'D2', build(ctx) {
      ctx.w = place(P('figurant', { seed: 71, type: 'femme' }), V(-(3 * U + 1.6 * U), 0.15 * U, 10 * U), 0.5);
      ctx.m = place(P('figurant', { seed: 72, type: 'homme' }), V(-(3 * U + 1.6 * U) + 3.2, 0.15 * U, 12 * U), -2.2);
      return [ctx.w, ctx.m];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.w, t, { seed: 7 }); ctx.w.root.scale.setScalar(growScale(t, 10.1, 1, 1.09, 0.4));
      face(ctx.w, t > 10.1 ? 'rire' : t > 9.2 ? 'fier' : 'sourire', t);
      if (t > 9.2) ctx.w.pose({ armR: [-2.6, 0, 0.6] }); // main dans les cheveux
      idle(ctx.m, t, { seed: 8 }); face(ctx.m, 'sourire', t, { talk: t < 9.6 });
      const p = ctx.w.root.position;
      camMove(cam, u, { pos: p.clone().add(V(1.4, 1.3, 7.5)), target: p.clone().add(V(0, 4.4, 0)), fov: 42 }, { pos: p.clone().add(V(0.9, 1.6, 5.6)), target: p.clone().add(V(0, 4.8, 0)), fov: 40 });
  } },

  // 8 — Les baskets neuves d'un ado, remontée, il grandit
  { t0: 10.6, t1: 13.06, set: 'D2', build(ctx) {
      ctx.a = place(P('figurant', { seed: 81, type: 'ado' }), V(-(3 * U + 1.6 * U), 0.15 * U, 2 * U), 0.25);
      return [ctx.a];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.a, t, { seed: 9 });
      ctx.a.root.scale.setScalar(growScale(t, 12.42, 1, 1.09, 0.4));
      face(ctx.a, t > 12.42 ? 'fier' : 'sourire', t);
      const p = ctx.a.root.position;
      const k = ease.inOut(clamp((t - 10.9) / 1.2));
      cam.position.copy(p.clone().add(V(0.4, lerp(0.7, 3.9, k), lerp(4.0, 6.2, k))));
      cam.fov = lerp(40, 44, k); cam.updateProjectionMatrix();
      cam.lookAt(p.clone().add(V(0, lerp(0.35, 4.2, k) + wobble(t * 3) * 0.03, 0)));
  } },

  // 9 — Kenza, 4 m, devant son immeuble ; Lina minuscule au premier plan
  { t0: 13.06, t1: 15.0, set: 'D3', build(ctx) {
      ctx.k = place(P('kenza'), V(1.4 * U, 0, 2.4 * U), -0.15, 4 / 1.65);
      ctx.l = place(P('lina'), V(0.2 * U, 0, 6.4 * U), Math.PI - 0.3, LINA_S);
      return [ctx.k, ctx.l];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.k, t, { seed: 10 }); face(ctx.k, t > 14.04 ? 'fier' : 'sourire', t);
      ctx.k.head.rotation.x = 0.25; // elle regarde vers le bas
      idle(ctx.l, t, { seed: 11 }); ctx.l.head.rotation.x = -0.12; face(ctx.l, 'blase', t);
      const l = ctx.l.root.position;
      camMove(cam, u, { pos: l.clone().add(V(0.6, 0.35, 2.4)), target: l.clone().add(V(0, 0.8, -1)), fov: 55 }, { pos: l.clone().add(V(1.2, 1.0, 8.5)), target: V(1.0 * U, 6.6, 2.4 * U), fov: 62 }, { e: ease.inOut });
  } },
];

// Habillage (lu par le montage Remotion) : autocollants posés sur le mot.
export const STICKERS = [
  { t: 1.6, kind: 'coeur', x: 0.5, y: 0.34 },
  { t: 3.14, text: '+10 cm', kind: 'plus', x: 0.62, y: 0.3 },
  { t: 5.3, text: '30 cm', kind: 'mesure', x: 0.5, y: 0.22 },
  { t: 10.1, text: '+10 cm', kind: 'plus', x: 0.64, y: 0.28 },
  { t: 12.42, text: '+10 cm', kind: 'plus', x: 0.64, y: 0.26 },
  { t: 14.04, text: '4 m', kind: 'mesure', x: 0.68, y: 0.2 },
];
