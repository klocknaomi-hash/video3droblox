// Épisode 04 · L'élève en trop — plans calés sur les mots de la voix (words.json).
// Format : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene, set) → rigs, update(t, {cam, set, u, ctx}) }.
import * as THREE from 'three';
import WORDS from '../../../episodes/04-leleve-en-trop/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE_EP04 as CAT } from '../lib/characters_ep04.js';
import { places, cartable } from '../lib/sets_ep04.js';
import { crayon } from '../lib/props_ep03.js';
import { place, headOf, handOf, camMove, closeUp, hold, sitOn } from './ep03.js';
import { idle, face, ease, lerp, clamp } from '../lib/anim.js';

export const w = (i) => WORDS[i].s;
export const FIN_TEST = 60;                      // le test s'arrête juste avant « Racontez »
const V = (x, y, z) => new THREE.Vector3(x * U, y * U, z * U);
const speaking = (t, i0, i1) => WORDS.slice(i0, i1 + 1).some((x) => t >= x.s - 0.03 && t <= x.e);
const pas = (t, t0, d = 0.25) => ease.inOut(clamp((t - t0) / d));   // passage 0 → 1 à partir de t0

// Le visage n'est repeint que s'il change (25 élèves à l'écran).
function P(nom, opts = {}) {
  const r = CAT[nom](opts), set = r.setExpression.bind(r); let k = null;
  r.setExpression = (e) => { const n = JSON.stringify(e); if (n !== k) { k = n; set(e); } };
  return r;
}

// ---------------------------------------------------------------- la classe
const SIEGE = 0.485 * U;
const NOMMES = { 1: 'ines', 2: 'tom', 4: 'malo', 7: 'jade', 23: 'basile' };
const SACHA = V(0, 0, 5.35);
function classe(ctx, { sacha = true, garde = () => true } = {}) {
  ctx.el = []; let n = 0;
  places().forEach(([x, , z], i) => {
    const seed = NOMMES[i] ? 0 : ++n;
    if (!garde(i)) return;
    const r = sitOn(P(NOMMES[i] || 'eleve', { seed }), V(x, 0, z), Math.PI, SIEGE);
    r.i = i; ctx.el.push(r);
  });
  const o = [...ctx.el];
  if (sacha) { ctx.sacha = sitOn(P('sacha'), SACHA.clone(), Math.PI, SIEGE); o.push(ctx.sacha); }
  return o;
}
const JAMBES = { legL: [-Math.PI / 2, 0, 0.03], legR: [-Math.PI / 2, 0, -0.03] };
function sage(r, t, seed, { tete = 0, bas = 0, expr = 'neutre', look = null, talk = false } = {}) {
  idle(r, t, { seed });
  r.pose({ ...JAMBES, armL: [-0.85, 0, 0.12], armR: [-0.85, 0, -0.12] });
  r.head.rotation.y += tete; r.head.rotation.x += bas;
  face(r, expr, t, { blinkSeed: seed, look, talk });
}
const maitresse = (ctx, p = V(0, 0, -5.0), ry = 0) => {
  ctx.m = place(P('maitresse'), p, ry);
  ctx.stylo = crayon(); hold(ctx.stylo, ctx.m, 'R', [0, -0.3, 1.1], [-Math.PI / 2, 0, 0], 1.1);
  return ctx.m;
};

export const SHOTS = [
  // ================================================================ ACCROCHE
  // 1 — « On est vingt-quatre dans ma classe. » : la classe bavarde puis se tait net, la caméra file vers Sacha
  { a: 0, b: 6, set: 'S1', build: (ctx) => classe(ctx), update(t, { cam, u, ctx }) {
      const calme = pas(t, 0.42, 0.16);
      ctx.el.forEach((r) => { const s = r.i % 4 % 2 ? 1 : -1; sage(r, t, r.i, { tete: s * 0.75 * (1 - calme), expr: calme > 0.5 ? 'neutre' : r.i % 3 ? 'sourire' : 'rire', talk: calme < 0.5 && r.i % 2 === 0 }); });
      sage(ctx.sacha, t, 50, { expr: 'sourire' });
      camMove(cam, u, { pos: V(0.1, 2.0, -4.9), target: V(0, 1.0, 1.0), fov: 56 }, { pos: V(0.02, 1.62, -0.9), target: V(0, 1.12, 5.2), fov: 44 }, { t, shake: 0.01 });
  } },
  // 2 — « Ce matin, la maîtresse a compté… » : elle compte du bout du crayon
  { a: 6, b: 12, set: 'S1', build: (ctx) => [maitresse(ctx)], update(t, { cam, u, ctx }) {
      idle(ctx.m, t, { seed: 2 });
      const n = (t - w(6)) * 3.4, tic = Math.abs(Math.sin(n * Math.PI));
      ctx.m.pose({ armR: [-1.45 - 0.16 * tic, 0, -0.35 + 0.5 * u] });
      ctx.m.head.rotation.y = lerp(-0.35, 0.3, u); ctx.m.head.rotation.x = 0.06 * tic;
      face(ctx.m, 'neutre', t, { talk: true, blinkSeed: 2, look: [lerp(-16, 16, u), 8] });
      closeUp(cam, u, t, ctx.m, { ang: 0.18, dist: 7.6, up: -0.1, fov: 40, k: 0.88, dy: -0.75, shake: 0.008 });
  } },
  // 3 — « vingt-cinq. » : son sourire tombe
  { a: 12, b: 13, set: 'S1', build: (ctx) => [maitresse(ctx)], update(t, { cam, u, ctx }) {
      idle(ctx.m, t, { seed: 2, headAmp: 0.2 }); const k = pas(t, w(12) + 0.12, 0.22);
      ctx.m.pose({ armR: [-1.5, 0, 0.15] }); ctx.m.head.rotation.x = 0.05 * k;
      ctx.m.setExpression({ mouth: k > 0.6 ? 'flat' : 'grin', open: 0.35 * (1 - k), smile: lerp(1, -0.35, k), eyeOpen: lerp(1, 1.12, k), browY: -22 * k, pupil: lerp(1, 0.72, k), lookY: 6 });
      closeUp(cam, u, t, ctx.m, { ang: 0.05, dist: 5.0, up: -0.04, fov: 42, k: 0.86, dy: -0.95, shake: 0.006 });
  } },
  // 4 — « Elle a recompté. Vingt-cinq. » : la caméra glisse le long du premier rang, visage après visage
  { a: 13, b: 17, set: 'S1', build: (ctx) => classe(ctx), update(t, { cam, u, ctx }) {
      const n = u * 4.2, k = clamp((Math.floor(n) - 1 + ease.inOut(clamp((n % 1) / 0.55))) / 3);
      ctx.el.forEach((r) => sage(r, t, r.i, { expr: r.i % 2 ? 'inquiet' : 'neutre', look: [0, -8] })); sage(ctx.sacha, t, 50, { expr: 'sourire' });
      const x = lerp(-2.17, 2.17, k);
      cam.position.copy(V(x * 0.96, 1.32, -4.35)); cam.fov = 40; cam.updateProjectionMatrix(); cam.lookAt(V(x, 1.12, -2.6));
  } },
  // 5 — « Alors, elle a fermé la porte à clé. » : la main tourne la clé
  { a: 17, b: 25, set: 'S1', build(ctx, scene, set) {
      ctx.m = place(P('maitresse'), V(2.7, 0, -4.1), Math.PI / 2);
      return [ctx.m];
  }, update(t, { cam, u, ctx, set }) {
      const tour = pas(t, w(23) - 0.05, 0.3), arr = pas(t, w(17), 0.5);
      ctx.m.pose({ armR: [-1.35, 0, 0], armL: [0, 0, -0.08] });
      const cle = set.parts.porte.clef; scene0(cle); const K = cle.getWorldPosition(new THREE.Vector3());
      ctx.m.root.position.set(2.7 * U, 0, -4.1 * U); const H = handOf(ctx.m, 'R');
      ctx.m.root.position.add(K.clone().sub(H)).add(V(-0.22 - 0.12 * (1 - arr), -0.02, 0)); ctx.m.root.position.y = Math.min(0, ctx.m.root.position.y);
      ctx.m.arms.R.userData.hand.rotation.y = -1.2 * tour;
      set.parts.porte.cle(tour);
      face(ctx.m, 'determine', t);
      camMove(cam, u, { pos: K.clone().add(V(-0.52, -0.02, 0.78)), target: K.clone().add(V(-0.05, 0.03, 0)), fov: 42 }, { pos: K.clone().add(V(-0.38, 0.03, 0.52)), target: K.clone().add(V(-0.04, 0.01, 0)), fov: 38 }, { t, shake: 0.01 });
  } },
  // ================================================================ LA RÈGLE
  // 6 — « Dans mon école, tout le monde connaît la règle. » : personne ne bouge, les yeux glissent
  { a: 25, b: 34, set: 'S1', build: (ctx) => classe(ctx), update(t, { cam, u, ctx }) {
      ctx.el.forEach((r) => {
        const c = r.i % 4, s = c < 2 ? 1 : -1, ph = Math.floor((t - w(25)) / 0.62 + r.i * 0.37) % 3;
        sage(r, t, r.i, { expr: r.i % 3 === 1 ? 'inquiet' : 'neutre', tete: s * 0.08 * (ph - 1), look: [[-30, 0, 30][ph], 0] });
      }); sage(ctx.sacha, t, 50, { expr: 'sourire' });
      camMove(cam, u, { pos: V(-0.5, 1.5, -4.75), target: V(0.05, 1.02, -1.8), fov: 48 }, { pos: V(0.35, 1.42, -4.35), target: V(0.05, 1.05, -1.8), fov: 44 }, { t, shake: 0.008 });
  } },
  // 7 — « Parfois, un élève en trop se glisse dans une classe. » : vue du dessus, une chaise hors de la rangée
  { a: 34, b: 44, set: 'S1', build(ctx, scene, set) {
      const b = new THREE.Box3(), c = new THREE.Vector3(); set.group.updateMatrixWorld(true);   // on ouvre le plafond
      set.group.traverse((o) => { if (o.isMesh) { b.setFromObject(o); if (b.min.y > 2.75 * U || b.getCenter(c).y > 3 * U || c.z > 5.85 * U && b.max.y > 0.05 * U) o.visible = false; } });
      return classe(ctx);
  }, update(t, { cam, u, ctx }) {
      ctx.el.forEach((r) => sage(r, t, r.i, { bas: 0.15 })); sage(ctx.sacha, t, 50, { expr: 'sourire' });
      const k = ease.inOut(clamp((t - w(35) - 0.1) / 1.7));
      const y = lerp(12.8, 5.2, k), z = lerp(1.5, 5.3, k);
      cam.position.copy(V(0, y, z + 0.02)); cam.fov = 48; cam.updateProjectionMatrix(); cam.lookAt(V(0, 0, z)); cam.rotateZ(lerp(-0.05, 0.03, u));
  } },
  // 8 — « Il a un prénom. » : les étiquettes, puis le manteau tombé par terre
  { a: 44, b: 48, set: 'S1', build: () => [], update(t, { cam, u }) {
      camMove(cam, (u - 0.32) / 0.6, { pos: V(2.5, 1.5, -1.5), target: V(3.6, 1.38, -0.75), fov: 42 }, { pos: V(2.5, 1.45, -0.95), target: V(3.25, 0.5, 0.2), fov: 50 }, { t, shake: 0.01 });
  } },
  // 9 — « Il a un cartable. » : on remonte… et on coupe avant le visage
  { a: 48, b: 52, set: 'S1', build(ctx, scene) {
      ctx.sacha = sitOn(P('sacha'), SACHA.clone(), Math.PI, SIEGE);
      const c = cartable('#1f3a70'); c.position.copy(V(0.44, 0, 4.98)); c.rotation.y = Math.PI - 0.35; scene.add(c);
      return [ctx.sacha];
  }, update(t, { cam, u, ctx }) {
      sage(ctx.sacha, t, 50, { expr: 'sourire' });
      camMove(cam, u, { pos: V(0.62, 0.36, 4.1), target: V(0.42, 0.18, 5.0), fov: 50 }, { pos: V(0.34, 0.66, 4.15), target: V(0.06, 0.5, 5.3), fov: 48 }, { t, shake: 0.008, e: ease.inOut });
  } },
  // 10 — « Et il faut le trouver avant la sonnerie. » : l'horloge
  { a: 52, b: 60, set: 'S1', build: () => [], update(t, { cam, u, set }) {
      const s = t - w(52); set.parts.horloge.set(20, 12 + Math.floor(s * 2) + ease.back(clamp((s * 2 % 1) / 0.25)));
      camMove(cam, u, { pos: V(2.35, 2.1, -4.0), target: V(2.75, 2.12, -6), fov: 40 }, { pos: V(2.68, 2.2, -4.35), target: V(2.75, 2.08, -6), fov: 40 }, { t, shake: 0.01 });
  } },
];
function scene0(o) { let r = o; while (r.parent) r = r.parent; r.updateMatrixWorld(true); }
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = w(s.b); }
