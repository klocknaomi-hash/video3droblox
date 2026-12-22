// Épisode 03 · Les parents à l'essai — plans calés sur les mots de la voix (words.json).
// Format : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene) → rigs, update(t, {cam, set, u, ctx}) }.
import * as THREE from 'three';
import WORDS from '../../../episodes/03-les-parents-a-lessai/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE as C1 } from '../lib/characters.js';
import { CATALOGUE_EP03 } from '../lib/characters_ep03.js';
import { idle, walk, face, sit, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';
import { telephone } from '../lib/props.js';
import { valise, fiche, tampon, bracelet, poeleCrepe, dessin, gateau9, borneTexture } from '../lib/props_ep03.js';
import { mug } from '../lib/sets_ep02.js';

export const FPS = 30;
export const DURATION = 22.5;      // test : jusqu'à « j'ai pris mon sac à dos. »
export const w = (i) => WORDS[i].s;
const CAT = { ...C1, ...CATALOGUE_EP03 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = (who, opts = {}) => CAT[who](opts);
const place = (rig, p, ry = 0, s = 1) => { rig.root.position.copy(p); rig.root.rotation.y = ry; rig.root.scale.setScalar(s); return rig; };
const headOf = (rig) => { rig.root.updateMatrixWorld(true); return rig.head.getWorldPosition(new THREE.Vector3()); };
const handOf = (rig, side = 'R') => { rig.root.updateMatrixWorld(true); return rig.arms[side].userData.hand.getWorldPosition(new THREE.Vector3()); };
const fwd = (rig) => V(Math.sin(rig.root.rotation.y), 0, Math.cos(rig.root.rotation.y));
const speaking = (t, i0, i1) => WORDS.slice(i0, i1 + 1).some((x) => t >= x.s - 0.03 && t <= x.e);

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
// Gros plan : caméra devant le visage (angle ang autour du personnage), avancée lente.
function closeUp(cam, u, t, rig, { ang = 0.3, dist = 6, up = 0.12, fov = 36, k = 0.86, dy = -0.3, shake = 0.015 } = {}) {
  const h = headOf(rig).add(V(0, dy, 0)); const d = fwd(rig).applyAxisAngle(V(0, 1, 0), ang);
  const P0 = h.clone().addScaledVector(d, dist).add(V(0, up * dist, 0)), P1 = h.clone().addScaledVector(d, dist * k).add(V(0, up * dist * k, 0));
  camMove(cam, u, { pos: P0, target: h, fov }, { pos: P1, target: h, fov }, { t, shake });
}
// Masque les maillages du décor qui touchent la boîte (à appeler dans build).
function clearMeshes(scene, min, max) {
  const box = new THREE.Box3(min, max), b = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isMesh && b.setFromObject(o).intersectsBox(box) && b.getSize(new THREE.Vector3()).length() < 6 * U) o.visible = false; });
}
const SEAT = 0.49 * U;
function sitOn(rig, p, ry, seatTop) { rig.root.position.copy(p); rig.root.rotation.y = ry; sit(rig, seatTop); return rig; }
const hold = (obj, rig, side, pos = [0, -0.3, 0.3], rot = [0, 0, 0], s = 1) => { obj.position.set(...pos); obj.rotation.set(...rot); obj.scale.setScalar(s); rig.arms[side].userData.hand.add(obj); return obj; };
function between(obj, rig, dy = 0, dz = 0) { const p = handOf(rig, 'L').add(handOf(rig, 'R')).multiplyScalar(0.5); obj.position.copy(p).add(V(0, dy, 0)).addScaledVector(fwd(rig), dz); obj.rotation.y = rig.root.rotation.y; }

// ---------------------------------------------------------------- repères des décors
// Bureau des Familles (C1) : comptoir central, dessus à 1,08 U, face avant à z = -2,15 U
const COUNTER_Y = 1.11 * U, COUNTER_Z = -2.38 * U;
const NOE_C1 = V(0.15 * U, 0, -1.72 * U);
// Cuisine des vrais parents (B2) : plaques, table
const STOVE = V(0.7 * U, 0.93 * U, -4.6 * U / 2 + 0.33 * U);
const KCH = (x, z) => V(-0.4 * U + x * U, 0, 0.6 * U + z * U);
// Chambre de l'appartement (A1j) : porte du mur droit
const A1_DOOR = V(4.6 * U / 2 - 0.03 * U, 0, 0.55 * U);

const FAM = (ctx) => {           // Noé et ses vrais parents, au guichet
  ctx.noe = place(P('noe', { tenue: 'sweat' }), NOE_C1.clone(), Math.PI);
  ctx.mere = place(P('vraieMere'), V(-0.32 * U, 0, -0.5 * U), Math.PI + 0.2);
  ctx.pere = place(P('vraiPere'), V(0.62 * U, 0, -0.45 * U), Math.PI - 0.2);
  ctx.dame = place(P('dameBureau'), V(0, 0, -3.15 * U), 0);
  return [ctx.noe, ctx.mere, ctx.pere, ctx.dame];
};

// Salon de l'appartement (A2) : le père assis sur le canapé au téléphone, Noé debout devant lui avec son dessin.
const SOFA = V(-0.6 * U, 0, 0.55 * U), NOE_A2 = V(0.4 * U, 0, 0.0);
function buildSalon(ctx, scene) {
  ctx.pere = sitOn(P('vraiPere'), SOFA.clone(), 2.55, 0.56 * U);
  ctx.noe = place(P('noe', { tenue: 'sweat' }), NOE_A2.clone(), -1.07);
  ctx.tel = telephone('agenda'); hold(ctx.tel, ctx.pere, 'L', [0, -0.35, 0.3], [-1.0, 0, 0], 0.9);
  ctx.d = dessin(); scene.add(ctx.d);
  return [ctx.noe, ctx.pere];
}
function salon(t, ctx, { tend, main, noeExpr, pereExpr, talk }) {
  idle(ctx.noe, t, { seed: 1 });
  ctx.noe.pose({ armL: [-1.2 - 0.45 * tend, 0, 0.32], armR: [-1.2 - 0.45 * tend, 0, -0.32] }); ctx.noe.head.rotation.x = -0.1;
  between(ctx.d, ctx.noe, 0.08 * U, 0.05 * U); ctx.d.rotation.x = -0.08;
  face(ctx.noe, noeExpr, t, { blinkSeed: 1, look: [-10, -4] });
  idle(ctx.pere, t, { seed: 3, arms: 0 });
  ctx.pere.pose({ armL: [-1.2, 0, 0.25], armR: [-0.2 - 1.75 * main, 0, -0.1 - 0.25 * main] });
  ctx.pere.head.rotation.x = 0.35; ctx.pere.head.rotation.y = 0.1;
  face(ctx.pere, pereExpr, t, { blinkSeed: 3, talk, look: [0, 16] });
}

export const SHOTS = [
  // 1 — « Dans ma ville, si tes » : Noé hisse une petite valise sur le guichet ; derrière lui, ses parents interloqués (contre-plongée)
  { a: 0, b: 5, set: 'C1', build(ctx, scene) {
      clearMeshes(scene, V(-0.6 * U, 1.12 * U, -2.9 * U), V(1.2 * U, 2.4 * U, -2.2 * U)); // vitre et écran du poste central
      ctx.val = valise(); ctx.val.rotation.y = Math.PI + 0.15; scene.add(ctx.val);
      return FAM(ctx);
    }, update(t, { cam, u, ctx }) {
      const k = ease.out(clamp(t / 0.55));
      ctx.val.position.set(0.05 * U, lerp(0.75 * U, COUNTER_Y, k), lerp(-1.95 * U, COUNTER_Z, k)); ctx.val.scale.setScalar(0.85);
      ctx.noe.root.position.x = 0.3 * U; ctx.mere.root.position.set(-0.42 * U, 0, -0.55 * U); ctx.pere.root.position.set(-0.8 * U, 0, -0.35 * U); ctx.mere.root.rotation.y = Math.PI - 0.25; ctx.pere.root.rotation.y = Math.PI - 0.35;
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armL: [-1.9 + 0.9 * k, 0, 0.2], armR: [-1.9 + 0.9 * k, 0, -0.2] });
      face(ctx.noe, 'determine', t, { blinkSeed: 1, look: [0, -10] }); ctx.noe.head.rotation.x = -0.2;
      idle(ctx.mere, t, { seed: 2 }); face(ctx.mere, 'choc', t, { blinkSeed: 2 });
      idle(ctx.pere, t, { seed: 3 }); face(ctx.pere, 'incredule', t, { blinkSeed: 3 });
      idle(ctx.dame, t, { seed: 4 });
      ctx.dame.root.visible = false;
      camMove(cam, u, { pos: V(0.1 * U, 1.38 * U, -3.5 * U), target: V(0.1 * U, 1.2 * U, -1.0 * U), fov: 56 }, { pos: V(0.1 * U, 1.37 * U, -3.35 * U), target: V(0.1 * U, 1.2 * U, -1.0 * U), fov: 54 }, { t });
  } },
  // 2 — « parents ne te plaisent pas… » : les vrais parents se regardent, gênés
  { a: 5, b: 10, set: 'C1', build(ctx, scene) {
      ctx.val = valise(); ctx.val.position.set(-0.3 * U, COUNTER_Y, COUNTER_Z); ctx.val.rotation.y = Math.PI + 0.15; scene.add(ctx.val);
      return FAM(ctx);
    }, update(t, { cam, u, ctx }) {
      idle(ctx.noe, t, { seed: 1 }); face(ctx.noe, 'determine', t, { blinkSeed: 1 });
      const k = ease.inOut(clamp((t - w(5)) / 0.5));
      idle(ctx.mere, t, { seed: 2, headAmp: 0.3 }); ctx.mere.head.rotation.y = -0.55 * k; face(ctx.mere, 'gene', t, { blinkSeed: 2, look: [-26, 0] });
      idle(ctx.pere, t, { seed: 3, headAmp: 0.3 }); ctx.pere.head.rotation.y = 0.55 * k; face(ctx.pere, 'gene', t, { blinkSeed: 3, look: [26, 0] });
      ctx.pere.pose({ armR: [-2.9, 0, 0.35] }); ctx.pere.head.rotation.x = 0.08; // se gratte la tête
      ctx.dame.root.visible = false;
      ctx.noe.root.visible = false; ctx.mere.root.position.x = -0.22 * U; ctx.pere.root.position.x = 0.52 * U;
      camMove(cam, u, { pos: V(0.15 * U, 1.5 * U, -2.32 * U), target: V(0.15 * U, 1.4 * U, -0.5 * U), fov: 58 }, { pos: V(0.15 * U, 1.49 * U, -2.2 * U), target: V(0.15 * U, 1.4 * U, -0.5 * U), fov: 56 }, { t });
  } },
  // 3 — « tu peux les rendre. » : CLAC, le tampon sur le formulaire, puis dézoom sur Noé qui sourit en coin
  { a: 10, b: 14, set: 'C1', build(ctx, scene) {
      clearMeshes(scene, V(-0.6 * U, 1.12 * U, -2.9 * U), V(1.2 * U, 2.4 * U, -2.2 * U));
      ctx.f = fiche({ tampon: false }); ctx.f.position.set(-0.15 * U, COUNTER_Y + 0.02, COUNTER_Z + 0.05 * U); ctx.f.rotation.y = 0.12; scene.add(ctx.f);
      ctx.tp = tampon(); ctx.tp.scale.setScalar(1.3); ctx.tp.position.set(-0.05 * U, COUNTER_Y + 0.03, COUNTER_Z + 0.12 * U); scene.add(ctx.tp);
      ctx.val = valise(); ctx.val.position.set(0.05 * U, COUNTER_Y, COUNTER_Z); ctx.val.scale.setScalar(0.85); ctx.val.rotation.y = Math.PI + 0.15; ctx.val.visible = false; scene.add(ctx.val);
      const cast = FAM(ctx);
      ctx.noe.root.position.x = 0.3 * U; ctx.mere.root.position.set(-0.42 * U, 0, -0.55 * U); ctx.pere.root.position.set(-0.8 * U, 0, -0.35 * U); ctx.mere.root.rotation.y = Math.PI - 0.25; ctx.pere.root.rotation.y = Math.PI - 0.35;
      return cast;
    }, update(t, { cam, u, ctx }) {
      const hit = w(12) - 0.02;
      const press = t < hit - 0.25 ? 0 : t < hit ? ease.in((t - (hit - 0.25)) / 0.25) : t < hit + 0.3 ? 1 : 1 - ease.out(clamp((t - hit - 0.3) / 0.3));
      ctx.tp.userData.press(press); ctx.tp.visible = t < hit + 0.75;
      if (t >= hit && !ctx.done) { ctx.f.userData.set({ tampon: true }); ctx.done = true; }
      idle(ctx.noe, t, { seed: 1 }); face(ctx.noe, t > hit + 0.1 ? 'sourcil' : 'determine', t, { blinkSeed: 1, look: [0, 8] });
      idle(ctx.mere, t, { seed: 2 }); face(ctx.mere, 'choc', t, { blinkSeed: 2 });
      idle(ctx.pere, t, { seed: 3 }); face(ctx.pere, 'choc', t, { blinkSeed: 3 });
      idle(ctx.dame, t, { seed: 4 });
      const F = ctx.f.position, H = headOf(ctx.noe);
      const k = ease.inOut(clamp((t - hit - 0.15) / 0.7));
      ctx.dame.root.visible = k < 0.3;
      const pos = vlerp(F.clone().add(V(0.05 * U, 0.6 * U, -0.3 * U)), V(0.3 * U, 2.1 * U, -3.35 * U), k); ctx.noe.head.rotation.x = -0.2 * k; ctx.noe.root.position.y = 0.24 * U * k;
      const tgt = vlerp(F.clone(), H.clone().add(V(0, -0.1 * U, 0)), k);
      const shake = t > hit && t < hit + 0.12 ? 0.012 * U * Math.sin(t * 90) : 0;
      cam.position.copy(pos).add(V(0, shake, 0)); cam.fov = lerp(42, 40, k); cam.updateProjectionMatrix(); cam.lookAt(tgt);
  } },
  // 4 — « Tu vas au Bureau des Familles, » : grand hall en plongée, files d'enfants
  { a: 14, b: 20, set: 'C1', build(ctx) {
      const cast = FAM(ctx);
      ctx.kids = [];
      [-2.6, 2.6].forEach((x, j) => { for (let i = 0; i < 4; i++) {
        const kid = place(P('enfantFigurant', { seed: 10 + j * 5 + i }), V(x * U + (i % 2 ? 0.08 : -0.08) * U, 0, (-1.3 + i * 0.85) * U), Math.PI + (i % 2 ? 0.2 : -0.15));
        ctx.kids.push(kid);
        if (i === 1) { const pa = place(P('figurant', { seed: 40 + j, type: j ? 'femme' : 'homme' }), V(x * U + 0.55 * U, 0, (-1.3 + i * 0.85) * U), Math.PI); ctx.kids.push(pa); }
      } });
      return [...cast, ...ctx.kids];
    }, update(t, { cam, u, ctx }) {
      [ctx.noe, ctx.mere, ctx.pere, ctx.dame].forEach((r, i) => { idle(r, t, { seed: i }); face(r, 'neutre', t, { blinkSeed: i }); });
      ctx.kids.forEach((r, i) => { idle(r, t, { seed: 10 + i }); face(r, i % 3 ? 'sourire' : 'neutre', t, { blinkSeed: i }); r.head.rotation.y = Math.sin(t * 0.8 + i) * 0.3; });
      camMove(cam, u, { pos: V(3.2 * U, 3.9 * U, 4.2 * U), target: V(0, 0.5 * U, -1.2 * U), fov: 58 }, { pos: V(2.4 * U, 3.6 * U, 3.6 * U), target: V(0, 0.5 * U, -1.4 * U), fov: 56 }, { t, shake: 0.01 });
  } },
  // 5 — « tu choisis une nouvelle maison… » : un enfant fait défiler des familles sur la borne
  { a: 20, b: 25, set: 'C1', build(ctx, scene) {
      ctx.tex = borneTexture();
      ctx.kid = place(P('enfantFigurant', { seed: 3 }), V(-3.45 * U, 0, -0.4 * U), -Math.PI / 2);
      return [ctx.kid];
    }, update(t, { cam, u, ctx, set }) {
      const scr = set.parts.bornes[0]; if (scr.material.map !== ctx.tex) { scr.material.map = ctx.tex; scr.material.color.set('#ffffff'); scr.material.needsUpdate = true; }
      const sw = (t - w(20)) * 1.6, step = Math.floor(sw), fr = sw - step;
      ctx.tex.offset.x = (step + ease.inOut(clamp(fr * 2.5))) * 0.2;
      idle(ctx.kid, t, { seed: 5 });
      ctx.kid.pose({ armR: [-1.75, 0, -0.1 + Math.sin(fr * Math.PI) * 0.25] });
      face(ctx.kid, 'intrigue', t, { blinkSeed: 5, look: [0, 4] });
      camMove(cam, u, { pos: V(-2.15 * U, 1.65 * U, 0.75 * U), target: V(-3.95 * U, 1.22 * U, -0.45 * U), fov: 46 }, { pos: V(-2.3 * U, 1.62 * U, 0.6 * U), target: V(-3.95 * U, 1.22 * U, -0.45 * U), fov: 44 }, { t });
  } },
  // 6 — « et tu as trente jours pour essayer. » : le bracelet « 30 » s'allume au poignet de Noé
  { a: 25, b: 32, set: 'C1', build(ctx) {
      ctx.noe = place(P('noe', { tenue: 'sweat' }), V(0.1 * U, 0, 0.4 * U), Math.PI);
      ctx.br = bracelet('30'); hold(ctx.br, ctx.noe, 'L', [0, 0.05, 0.02], [0, 0, 0], 0.62);
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.noe, t, { seed: 1 });
      ctx.noe.pose({ armL: [-1.15, -0.1, 0.35] }); ctx.noe.head.rotation.x = 0.3; ctx.noe.head.rotation.y = 0.25;
      const on = clamp((t - w(28)) / 0.25); ctx.br.userData.setGlow(on);
      face(ctx.noe, on > 0.5 ? 'fier' : 'intrigue', t, { blinkSeed: 1, look: [10, 18] });
      ctx.noe.root.updateMatrixWorld(true);
      const b = ctx.br.userData.face.getWorldPosition(V(0, 0, 0));
      const c0 = b.clone().add(V(-0.2 * U, -0.06 * U, -0.7 * U)), c1 = b.clone().add(V(-0.15 * U, -0.05 * U, -0.52 * U));
      camMove(cam, u, { pos: c0, target: b, fov: 40 }, { pos: c1, target: b, fov: 40 }, { t, shake: 0.006 });
      ctx.br.userData.face.lookAt(cam.position);
  } },
  // 7 — « Mes parents à moi étaient toujours fatigués. » : la vraie mère rentre à l'aube et s'adosse à la porte
  { a: 32, b: 39, set: 'A1j', build(ctx) {
      ctx.mere = place(P('vraieMere'), V(1.95 * U, 0, 1.0 * U), -Math.PI / 2);
      ctx.sac = new THREE.Group(); return [ctx.mere];
    }, update(t, { cam, u, ctx, set }) {
      const d = t - w(32);
      set.parts.door.rotation.y = d < 0.6 ? -1.2 * (1 - ease.inOut(d / 0.6)) : 0;
      idle(ctx.mere, t, { seed: 2, headAmp: 0.4 });
      const k = ease.inOut(clamp((d - 0.5) / 0.8));
      ctx.mere.root.rotation.z = 0; ctx.mere.head.rotation.x = -0.32 * k; ctx.mere.torso.rotation.x = -0.06 * k;
      ctx.mere.pose({ armL: [0.1, 0, -0.15], armR: [0.1, 0, 0.15] });
      face(ctx.mere, k > 0.5 ? 'blase' : 'triste', t, { blinkSeed: 2, extra: { tears: 0, eyeOpen: lerp(0.8, 0.35, k) } });
      camMove(cam, u, { pos: V(0.2 * U, 1.35 * U, 2.0 * U), target: V(1.95 * U, 1.2 * U, 1.0 * U), fov: 46 }, { pos: V(0.55 * U, 1.3 * U, 1.75 * U), target: V(1.95 * U, 1.2 * U, 1.0 * U), fov: 44 }, { t });
  } },
  // 8 — « Maman travaillait la nuit, » : elle bâille au-dessus de son café, les yeux qui se ferment
  { a: 39, b: 43, set: 'B2', build(ctx, scene) {
      ctx.mere = sitOn(P('vraieMere'), KCH(-0.45, -0.75), 0, SEAT);
      ctx.mug = mug('#e8a07a'); ctx.mug.scale.setScalar(1.3); ctx.mug.position.copy(KCH(-0.3, -0.3)).add(V(0, 0.8 * U, 0)); scene.add(ctx.mug);
      return [ctx.mere];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.mere, t, { seed: 2, headAmp: 0.3 });
      ctx.mere.pose({ armL: [-1.3, 0, 0.35], armR: [-1.25, 0, -0.3] });
      const d = t - w(39), yawn = clamp(Math.sin(clamp(d / 1.1) * Math.PI));
      ctx.mere.head.rotation.x = -0.25 * yawn + 0.15 * clamp((d - 1.1) / 0.4);
      face(ctx.mere, yawn > 0.3 ? 'choc' : 'blase', t, { blinkSeed: 2, extra: yawn > 0.3 ? { eyeOpen: 0.15, open: 1.3, browTilt: 18 } : { eyeOpen: 0.3 } });
      closeUp(cam, u, t, ctx.mere, { ang: 0.45, dist: 5.2, up: 0.05, fov: 36, k: 0.88, dy: -0.4 });
  } },
  // 9 — « papa ratait les crêpes. » : la crêpe brûle et fume, le père grimace
  { a: 43, b: 47, set: 'B2', build(ctx, scene) {
      ctx.pan = poeleCrepe(); ctx.pan.position.copy(STOVE).add(V(0, 0.01, 0.05 * U)); ctx.pan.rotation.y = -0.4; scene.add(ctx.pan);
      ctx.pere = place(P('vraiPere'), V(1.05 * U, 0, -1.05 * U), Math.PI + 0.55);
      return [ctx.pere];
    }, update(t, { cam, u, ctx }) {
      ctx.pan.userData.setSmoke(t); ctx.pan.visible = t < w(45) - 0.05;
      idle(ctx.pere, t, { seed: 3 });
      const cut = w(45) - 0.05;
      ctx.pere.pose({ armR: [-0.9, 0, -0.2] });
      face(ctx.pere, t > cut + 0.15 ? 'grimace' : 'inquiet', t, { blinkSeed: 3, look: [-10, 14] });
      if (t < cut) {
        const P0 = STOVE.clone();
        camMove(cam, clamp((t - w(43)) / (cut - w(43))), { pos: P0.clone().add(V(0.45 * U, 0.55 * U, 0.75 * U)), target: P0.clone().add(V(0, 0.1 * U, 0)), fov: 34 }, { pos: P0.clone().add(V(0.35 * U, 0.45 * U, 0.6 * U)), target: P0.clone().add(V(0, 0.12 * U, 0)), fov: 34 }, { t, shake: 0.005 });
      } else closeUp(cam, clamp((t - cut) / (w(47) - cut)), t, ctx.pere, { ang: 1.05, dist: 5.5, up: 0.04, fov: 38, k: 0.9, dy: -0.35 });
  } },
  // 10 — « Et dès que je demandais quelque chose… » : Noé tend son dessin, plein d'espoir
  { a: 47, b: 54, set: 'A2', build: buildSalon, update(t, { cam, u, ctx }) {
      salon(t, ctx, { tend: ease.out(clamp((t - w(47)) / 0.6)), main: 0, noeExpr: 'sourire', pereExpr: 'neutre', talk: true });
      const H = headOf(ctx.noe);
      camMove(cam, u, { pos: V(-1.95 * U, 1.22 * U, -0.65 * U), target: H.clone().add(V(0, -0.25 * U, 0)), fov: 42 }, { pos: V(-1.78 * U, 1.2 * U, -0.58 * U), target: H.clone().add(V(0, -0.25 * U, 0)), fov: 40 }, { t });
  } },
  // 11 — « « Pas maintenant, Noé. » » : au téléphone, le père lève la main sans le regarder
  { a: 54, b: 57, set: 'A2', build: buildSalon, update(t, { cam, u, ctx }) {
      salon(t, ctx, { tend: 1, main: ease.out(clamp((t - w(54) + 0.1) / 0.3)), noeExpr: 'inquiet', pereExpr: 'blase', talk: speaking(t, 54, 56) });
      const H = headOf(ctx.noe);
      camMove(cam, u, { pos: V(-1.3 * U, 1.3 * U, -2.0 * U), target: V(-0.25 * U, 0.95 * U, 0.3 * U), fov: 52 }, { pos: V(-1.22 * U, 1.28 * U, -1.85 * U), target: V(-0.25 * U, 0.95 * U, 0.3 * U), fov: 50 }, { t, shake: 0.01 });
  } },
  // 12 — « Alors, le jour de mes neuf ans, » : un petit gâteau « 9 », seul sur la table du soir
  { a: 57, b: 64, set: 'B2n', build(ctx, scene) {
      ctx.g = gateau9(); ctx.g.scale.setScalar(1.15); ctx.g.position.copy(KCH(0, 0)).add(V(0, 0.8 * U, 0)); scene.add(ctx.g);
      return [];
    }, update(t, { cam, u, ctx }) {
      const f = ctx.g.userData.flame; f.scale.set(1 + Math.sin(t * 23) * 0.12, 1.7 + Math.sin(t * 17) * 0.25, 1);
      const G = ctx.g.position.clone().add(V(0, 0.22 * U, 0));
      camMove(cam, u, { pos: G.clone().add(V(0.15 * U, 0.35 * U, 1.35 * U)), target: G, fov: 36 }, { pos: G.clone().add(V(0.1 * U, 0.22 * U, 0.95 * U)), target: G, fov: 36 }, { t, shake: 0.006 });
  } },
  // 13 — « j'ai pris mon sac à dos. » : de dos, Noé et son sac s'en vont vers la porte
  { a: 64, b: 'fin', set: 'A1j', build(ctx) {
      ctx.noe = P('noe', { tenue: 'sweat', sac: true });
      return [ctx.noe];
    }, update(t, { cam, u, ctx, set }) {
      const d = t - w(64);
      const from = V(0.5 * U, 0, 1.7 * U), to = V(1.85 * U, 0, 1.0 * U), dir = to.clone().sub(from);
      const len = dir.length(), dist = Math.min(len, d * 1.1 * U);
      if (dist < len) walk(ctx.noe, d, { from, dir, speed: 1.1 * U, seed: 1 });
      else { ctx.noe.root.position.copy(to); ctx.noe.root.rotation.y = Math.PI / 2; idle(ctx.noe, t, { seed: 1 }); }
      // il ouvre la porte puis disparaît derrière : la porte se referme
      const op = clamp((dist / len - 0.75) / 0.25); const gone = clamp((d - 1.6) / 0.25);
      set.parts.door.rotation.y = -1.2 * (op * (1 - clamp((d - 1.65) / 0.35)));
      ctx.noe.root.visible = gone < 1;
      if (dist >= len) { ctx.noe.root.position.addScaledVector(V(1, 0, 0), gone * 0.6 * U); }
      face(ctx.noe, 'determine', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(-0.4 * U, 1.35 * U, 2.6 * U), target: V(1.6 * U, 0.95 * U, 1.05 * U), fov: 48 }, { pos: V(-0.2 * U, 1.32 * U, 2.45 * U), target: V(1.7 * U, 0.95 * U, 1.05 * U), fov: 46 }, { t });
  } },
];
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = s.b === 'fin' ? DURATION : w(s.b); }
