// Épisode 03 · Les parents à l'essai — plans calés sur les mots de la voix (words.json).
// Format : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene) → rigs, update(t, {cam, set, u, ctx}) }.
import * as THREE from 'three';
import WORDS from '../../../episodes/03-les-parents-a-lessai/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE as C1 } from '../lib/characters.js';
import { CATALOGUE_EP03 } from '../lib/characters_ep03.js';
import { idle, walk, face, sit, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';
import { telephone, dog } from '../lib/props.js';
import { valise, fiche, tampon, bracelet, poeleCrepe, dessin, gateau9, borneTexture,
  reveil, smoothie, cereales, bougie, ukulele, rouleau, crepesParfaites, velo, pansement, poubelle, brosse, crayon, assiette } from '../lib/props_ep03.js';
import { mug } from '../lib/sets_ep02.js';

export const FPS = 30;
export const DURATION = 133.0;     // épisode complet : noir à ~132 s après « rien »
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


// ================================================================ aides de la suite (familles, maison parfaite, orage)
// Parents parfaits : même sourire, clignements synchronisés (même graine), gestes nets.
function parfaits(t, rigs, { arms = 0, presente = 0, applaudit = 0, tilt = 0, talk = false } = {}) {
  rigs.forEach((r, i) => {
    idle(r, t, { seed: 30, headAmp: 0.3 });
    if (arms) r.pose({ armL: [-1.05 * arms, 0, -0.85 * arms], armR: [-1.05 * arms, 0, 0.85 * arms] });
    if (presente) r.pose({ armR: [-1.25, 0, 0.55], armL: [0.05, 0, -0.05] });
    if (applaudit) { const c = Math.max(0, Math.sin(t * 13)); r.pose({ armL: [-1.35, 0, 0.12 + 0.3 * (1 - c)], armR: [-1.35, 0, -0.12 - 0.3 * (1 - c)] }); }
    r.head.rotation.z = 0.22 * tilt;
    face(r, 'parfait', t, { blinkSeed: 30, talk: talk && i === 0 });
  });
}
// Noé couché dans son lit (chambre C2n/C2nn), tête sur l'oreiller.
function coucher(rig) {
  rig.root.position.set(-0.8 * U, 0.52 * U, -0.55 * U); rig.root.rotation.set(-Math.PI / 2, 0, 0);
  rig.pose({ armL: [0, 0, -0.05], armR: [0, 0, 0.05], legL: [0, 0, 0], legR: [0, 0, 0], head: [0, 0, 0] });
  return rig;
}
// Éclair : flash bref et double autour de t0.
const eclair = (t, t0) => { const d = t - t0; if (d < 0 || d > 0.6) return 0; return Math.max(Math.exp(-d * 18), d > 0.14 ? 0.7 * Math.exp(-(d - 0.14) * 14) : 0); };

// La grande famille (C6) : 7 enfants + 2 adultes autour de la table, Noé au milieu, côté caméra opposé.
function buildTablee(ctx) {
  ctx.gens = []; const xs = [-1.6, -0.8, 0, 0.8, 1.6];
  xs.forEach((x, i) => {
    for (const sz of [-1, 1]) {
      if (sz < 0 && i === 2) continue;
      const adulte = (sz > 0 && (i === 0 || i === 4));
      const r = adulte ? P('figurant', { seed: 70 + i, type: i === 0 ? 'femme' : 'homme' }) : P('enfantFigurant', { seed: 40 + i * 2 + (sz > 0) });
      sitOn(r, V(x * U, 0, sz * 0.72 * U), sz > 0 ? Math.PI : 0, 0.49 * U); ctx.gens.push(r);
    }
  });
  ctx.noe = sitOn(P('noe', { tenue: 'sweat' }), V(0, 0, -0.72 * U), 0, 0.49 * U);
  return [...ctx.gens, ctx.noe];
}
function animTablee(t, ctx, { noeExpr = 'neutre', tears = 0 } = {}) {
  ctx.gens.forEach((r, i) => {
    const s = Math.sin(t * (2.5 + i * 0.37) + i);
    r.pose({ armL: [-1.1 + 0.45 * s, 0, 0.15], armR: [-1.3 - 0.45 * Math.sin(t * 3.1 + i * 2), 0, -0.2 + 0.3 * s] });
    r.head.rotation.y = Math.sin(t * 1.3 + i) * 0.5; r.torso.rotation.z = 0.08 * s;
    face(r, ['rire', 'parleA', 'rire', 'sourire', 'rire', 'parleE', 'rire', 'sourire', 'rire'][i % 9], t, { blinkSeed: i, talk: i % 3 === 1 });
  });
  ctx.noe.pose({ armL: [-0.9, 0, 0.1], armR: [-0.9, 0, -0.1], head: [0.28, 0, 0] });
  face(ctx.noe, noeExpr, t, { blinkSeed: 1, extra: { tears } });
}
// Repas dans la cuisine parfaite (C2c) : Noé seul au tabouret, les parents debout de l'autre côté de l'îlot.
function buildRepas(ctx, scene) {
  ctx.noe = sitOn(P('noe', { tenue: 'sweat' }), V(-0.3 * U, 0, 0.95 * U), Math.PI, 0.78 * U);
  ctx.m = place(P('parfaiteMere'), V(-0.85 * U, 0, -0.75 * U), 0.15);
  ctx.p = place(P('parfaitPere'), V(0.35 * U, 0, -0.75 * U), -0.15);
  ctx.a1 = assiette({ pleine: true }); ctx.a1.scale.setScalar(0.42 * U); ctx.a1.position.set(-0.3 * U, 0.945 * U, 0.45 * U); scene.add(ctx.a1);
  [[-0.85, -0.25], [0.35, -0.25]].forEach(([x, z]) => { const a = assiette(); a.scale.setScalar(0.42 * U); a.position.set(x * U, 0.945 * U, z * U); scene.add(a); });
  return [ctx.noe, ctx.m, ctx.p];
}
function animRepas(t, ctx, { talk = false, tilt = 0 } = {}) {
  parfaits(t, [ctx.m, ctx.p], { tilt, talk });
  ctx.m.pose({ armL: [-0.15, 0, 0.35], armR: [-0.15, 0, -0.35] }); ctx.p.pose({ armL: [-0.15, 0, 0.35], armR: [-0.15, 0, -0.35] });
  ctx.noe.pose({ armR: [-1.3 + 0.25 * Math.max(0, Math.sin(t * 2.2)), 0, -0.15], armL: [-0.9, 0, 0.1], head: [0.2, 0, 0] });
  face(ctx.noe, 'neutre', t, { blinkSeed: 1, look: [0, 12] });
}
// Le chien du voisin (C2e) : il aboie et recule devant le père qui sort la poubelle.
function buildChien(ctx, scene) {
  ctx.p = place(P('parfaitPere'), V(1.2 * U, 0, 3.8 * U), 0.5);
  ctx.bin = poubelle(); ctx.bin.scale.setScalar(0.62 * U / 1.5 * 1.3); scene.add(ctx.bin);
  ctx.dog = dog({ color: '#2a2420', spot: '#c8a070' }); ctx.dog.root.scale.setScalar(1.0); scene.add(ctx.dog.root);
  return [ctx.p];
}
function animChien(t, ctx, { tourne = 0 } = {}) {
  const d = t - w(213);
  parfaits(t, [ctx.p], {}); ctx.p.pose({ armR: [-0.5, 0, 0.25] });
  ctx.p.root.rotation.y = 0.5 + tourne * 1.0;
  ctx.bin.position.set(1.65 * U, 0, 4.05 * U); ctx.bin.rotation.y = 0.5;
  const back = Math.min(1.1, Math.max(0, d - 0.6) * 0.6);
  ctx.dog.root.position.set((2.1 + back * 0.35) * U, 0, (5.0 + back * 0.6) * U); ctx.dog.root.rotation.y = -2.5;
  ctx.dog.trot(t, back > 0 && back < 1.1 ? 0.6 : 0);
  ctx.dog.jaw.rotation.x = Math.max(0, Math.sin(t * 16)) * 0.5 * (Math.sin(t * 2.3) > -0.4 ? 1 : 0);
  ctx.dog.head.rotation.z = Math.sin(t * 16) * 0.05;
}
// Les pansements (C2e) : Noé assis par terre, la mère accroupie tend un pansement bleu et un rouge.
function buildPansement(ctx, scene) {
  ctx.noe = P('noe', { tenue: 'sweat' }); ctx.noe.root.position.set(0.25 * U, 0, 3.55 * U); ctx.noe.root.rotation.y = -2.17;
  ctx.m = place(P('parfaiteMere'), V(-0.55 * U, 0, 3.0 * U), 0.95);
  ctx.bl = pansement('#3a8ae8'); ctx.rd = pansement('#e8483c');
  hold(ctx.bl, ctx.m, 'L', [0, -0.35, 0.2], [1.57, 0, 0], 1.3); hold(ctx.rd, ctx.m, 'R', [0, -0.35, 0.2], [1.57, 0, 0], 1.3);
  ctx.v = velo(); ctx.v.scale.setScalar(0.42 * U * 0.78); ctx.v.position.set(0.7 * U, 0, 4.4 * U); ctx.v.rotation.set(0, 0.3, 1.45); scene.add(ctx.v);
  return [ctx.noe, ctx.m];
}
function animPansement(t, ctx, { tend = 0, baisse = 0, talk = false } = {}) {
  // Noé assis par terre, genou écorché ; il tend les bras (câlin) puis les baisse
  ctx.noe.root.position.y = -ctx.noe.dims.legH + 0.15 + 0.08 * U; ctx.noe.pose({ legL: [-1.5, 0, 0.15], legR: [-1.5, 0, -0.15] });
  const up = tend * (1 - baisse);
  ctx.noe.pose({ armL: [-1.5 * up + 0.2 * (1 - up), 0, -0.25 * up], armR: [-1.5 * up + (baisse ? -1.2 * baisse : 0.2 * (1 - up)), 0, 0.25 * up], head: [-0.15 * up + 0.3 * baisse, 0, 0] });
  face(ctx.noe, baisse > 0.4 ? 'triste' : 'emue', t, { blinkSeed: 1, extra: { tears: 0.7 } });
  // la mère, accroupie (root abaissée), bras tendus : un pansement dans chaque main
  ctx.m.root.position.y = -0.45 * U; ctx.m.pose({ legL: [-1.4, 0, 0.1], legR: [-0.6, 0, -0.1] });
  parfaits(t, [ctx.m], { talk });
  ctx.m.pose({ legL: [-1.4, 0, 0.1], legR: [-0.6, 0, -0.1], armL: [-1.45, 0, -0.3], armR: [-1.45, 0, 0.3] });
  ctx.bl.visible = baisse < 0.75;
  if (baisse >= 0.75 && !ctx.taken) { ctx.taken = true; hold(ctx.bl, ctx.noe, 'R', [0, -0.3, 0.15], [1.57, 0, 0], 1.3); ctx.bl.visible = true; }
}
// Chambre des parents (C2p) : les parents assis au bord du lit ; Noé ; câlin (Noé sur les genoux de la mère).
function buildChambre(ctx) {
  ctx.m = sitOn(P('parfaiteMere', { tenue: 'nuit' }), V(-0.45 * U, 0, -0.55 * U), 0, 0.56 * U);
  ctx.p = sitOn(P('parfaitPere', { tenue: 'nuit' }), V(0.6 * U, 0, -0.55 * U), 0, 0.56 * U);
  ctx.noe = place(P('noe', { tenue: 'pyjama' }), V(0.75 * U, 0, 1.5 * U), Math.PI + 0.55);
  return [ctx.m, ctx.p, ctx.noe];
}
const NOE_PRES = V(0.25 * U, 0, 0.35 * U), NOE_CALIN = V(-0.45 * U, 0, -0.1 * U);
function animChambre(t, ctx, set, { couloir = 0, flash = 0, regard = 0, talk = false, noeExpr = 'inquiet', tears = 0, calin = 0, led = 0, eyesOpen = 0, pres = 0, sink = 0 } = {}) {
  set.parts.couloir.intensity = 60 * couloir; set.parts.eclair?.set(Math.min(1, flash));
  // les parents : immobiles, yeux grands ouverts ; ils tournent la tête ensemble (regard 0 = vers la fenêtre, 1 = vers Noé)
  [ctx.m, ctx.p].forEach((r, i) => {
    r.pose({ armL: [-0.75, 0, 0.12], armR: [-0.75, 0, -0.12], head: [0, (1 - regard) * 0.9, 0] });
    face(r, regard > 0.5 ? 'parfait' : 'neutre', t, { blinkSeed: 30, talk: talk && i === 0, extra: { eyeOpen: 1.08 } });
  });
  ctx.m.pose({ legL: [-1.0, 0, -0.38], legR: [-1.0, 0, 0.38] });
  ctx.m.led?.set(led);
  if (calin > 0 || pres) {
    const k = calin;
    // Noé s'avance entre ses genoux ; elle l'enlace ; il pose la joue contre sa poitrine (visage tourné vers +x)
    ctx.noe.root.position.copy(vlerp(NOE_PRES, NOE_CALIN, k)); ctx.noe.root.rotation.set(0, lerp(Math.PI + 0.55, Math.PI, k), 0);
    ctx.noe.torso.rotation.x = 0.25 * k; ctx.noe.root.position.y -= Math.max(sink, 0.3 * k) * U;
    ctx.noe.pose({ armL: [-0.2 - 1.1 * k, 0, 0.55 * k], armR: [-0.2 - 1.1 * k, 0, -0.55 * k], legL: [0, 0, 0], legR: [0, 0, 0], head: [0.05 * k, -1.25 * k, 0.12 * k] });
    ctx.m.torso.rotation.x = 0.12 * k;
    ctx.m.pose({ armL: [-0.75 - 0.2 * k, 0, 0.12 + 0.5 * k], armR: [-0.75 - 0.2 * k, 0, -0.12 - 0.5 * k], head: [0.08 * k, 0, 0] });
  } else {
    idle(ctx.noe, t, { seed: 1 });
  }
  const ex = { tears }; if (eyesOpen) ex.eyeOpen = 1;
  face(ctx.noe, noeExpr, t, { blinkSeed: 1, extra: ex });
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
  { a: 64, b: 70, set: 'A1j', build(ctx) {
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
  // ================================================================ FAMILLE 1 : LES SPORTIFS (C3)
  // 14 — « Première famille : les sportifs. » : le couple fluo s'étire en souriant ; Noé, de dos, les regarde
  { a: 70, b: 74, set: 'C3', build(ctx) {
      ctx.a = place(P('sportif'), V(-0.5 * U, 0, -0.55 * U), 0.15);
      ctx.b = place(P('sportif', { fem: true }), V(0.5 * U, 0, -0.55 * U), -0.15);
      ctx.noe = place(P('noe', { tenue: 'sweat' }), V(0.12 * U, 0, 1.0 * U), Math.PI);
      return [ctx.a, ctx.b, ctx.noe];
    }, update(t, { cam, u, ctx }) {
      [ctx.a, ctx.b].forEach((r, i) => {
        const s = Math.sin(t * 3.2 + i * Math.PI);
        r.pose({ armL: [-2.9, 0, -0.15 + 0.25 * s], armR: [-2.9, 0, 0.15 + 0.25 * s], head: [0, 0, 0] });
        r.torso.rotation.z = 0.22 * s; r.head.rotation.z = 0.1 * s;
        face(r, 'rire', t, { blinkSeed: i + 4 });
      });
      idle(ctx.noe, t, { seed: 1 }); face(ctx.noe, 'blase', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(0.55 * U, 1.75 * U, 3.3 * U), target: V(0, 1.1 * U, -0.4 * U), fov: 54 }, { pos: V(0.45 * U, 1.7 * U, 3.0 * U), target: V(0, 1.1 * U, -0.4 * U), fov: 52 }, { t });
  } },
  // 15 — « Réveil à six heures, » : le réveil « 6:00 » sonne et tremble
  { a: 74, b: 78, set: 'C3', build(ctx, scene) {
      ctx.r = reveil(); ctx.r.scale.setScalar(0.9); ctx.r.position.set(-0.25 * U, 0.81 * U, 0.3 * U); ctx.r.rotation.y = 0.25; scene.add(ctx.r);
      ctx.s = smoothie(); ctx.s.position.set(0.3 * U, 0.81 * U, 0.15 * U); scene.add(ctx.s);
      return [];
    }, update(t, { cam, u, ctx }) {
      ctx.r.userData.setRing(t);
      const R = ctx.r.position.clone().add(V(0, 0.12 * U, 0));
      camMove(cam, u, { pos: R.clone().add(V(0.22 * U, 0.2 * U, 0.85 * U)), target: R, fov: 36 }, { pos: R.clone().add(V(0.16 * U, 0.16 * U, 0.65 * U)), target: R, fov: 36 }, { t, shake: 0.02 });
  } },
  // 16 — « smoothie vert. » : Noé, dégoûté, devant son smoothie
  { a: 78, b: 80, set: 'C3', build(ctx, scene) {
      ctx.noe = sitOn(P('noe', { tenue: 'sweat' }), V(0.55 * U, 0, 0.85 * U), Math.PI, 0.53 * U);
      ctx.s = smoothie(); ctx.s.scale.setScalar(1.2); ctx.s.position.set(0.55 * U, 0.81 * U, 0.42 * U); scene.add(ctx.s);
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armL: [-0.4, 0, 0.1], armR: [-0.4, 0, -0.1] }); ctx.noe.head.rotation.x = 0.2;
      face(ctx.noe, 'grimace', t, { blinkSeed: 1, look: [0, 18] });
      closeUp(cam, u, t, ctx.noe, { ang: 0.35, dist: 7.6, up: 0.1, fov: 40, k: 0.9, dy: -0.6 });
  } },
  // 17 — « Au bout de trois jours, j'avais des courbatures… » : Noé avance raide comme un robot, les sportifs trottinent derrière
  { a: 80, b: 92, set: 'D2', build(ctx) {
      ctx.noe = P('noe', { tenue: 'sweat' });
      ctx.a = P('sportif'); ctx.b = P('sportif', { fem: true });
      return [ctx.noe, ctx.a, ctx.b];
    }, update(t, { cam, u, ctx }) {
      const d = t - w(80);
      const N = V(0, 0, -1.5 * U + d * 0.22 * U); const s = Math.sin(d * 3.4);
      ctx.noe.root.position.copy(N); ctx.noe.root.position.y = Math.abs(s) * 0.05; ctx.noe.root.rotation.set(0, 0, s * 0.06);
      ctx.noe.pose({ legL: [s * 0.18, 0, 0], legR: [-s * 0.18, 0, 0], armL: [0.6, 0, -0.2], armR: [0.6, 0, 0.2], head: [0, 0, 0] });
      ctx.noe.torso.rotation.x = 0.12;
      face(ctx.noe, d > 2.2 && d % 2.4 < 0.4 ? 'choc' : 'grimace', t, { blinkSeed: 1 });
      [[ctx.a, -0.55], [ctx.b, 0.55]].forEach(([r, x], i) => {
        walk(r, d, { from: V(x * U, 0, -6 * U), dir: V(0, 0, 1), speed: 0.55 * U, seed: i });
        r.root.position.z = Math.min(r.root.position.z, N.z - 1.4 * U); r.root.position.y += Math.abs(Math.sin(d * 8 + i)) * 0.12;
        face(r, 'rire', t, { blinkSeed: i + 4 });
      });
      const H = N.clone().add(V(0, 1.0 * U, 0));
      camMove(cam, u, { pos: H.clone().add(V(0.45 * U, 0.35 * U, 2.6 * U)), target: H.clone().add(V(0, -0.1 * U, -0.6 * U)), fov: 44 }, { pos: H.clone().add(V(0.35 * U, 0.3 * U, 2.3 * U)), target: H.clone().add(V(0, -0.1 * U, -0.6 * U)), fov: 44 }, { t });
  } },
  // ================================================================ FAMILLE 2 : LES ARTISTES (C4)
  // 18 — « Deuxième famille : les artistes. » : le père peint au rouleau, la mère joue du ukulélé
  { a: 92, b: 96, set: 'C4', build(ctx) {
      ctx.p = place(P('artiste'), V(0.75 * U, 0, -1.0 * U), Math.PI - 0.5);
      ctx.m = place(P('artiste', { fem: true }), V(-0.55 * U, 0, -0.3 * U), 0.35);
      hold(rouleau('#3a8ae8'), ctx.p, 'R', [0, -0.25, 0.25], [-0.4, 0, 0], 1.1);
      ctx.uk = ukulele(); ctx.uk.scale.setScalar(1.1); ctx.m.torso.add(ctx.uk); ctx.uk.position.set(0.1, 0.1, 0.55); ctx.uk.rotation.set(0, 0, 1.1);
      return [ctx.p, ctx.m];
    }, update(t, { cam, u, ctx }) {
      const s = Math.sin(t * 4);
      ctx.p.pose({ armR: [-2.0 + 0.5 * s, 0, -0.2], armL: [-0.2, 0, 0.1] }); face(ctx.p, 'sourire', t, { blinkSeed: 6 });
      ctx.m.pose({ armL: [-1.1, 0, 0.5], armR: [-0.9 + 0.12 * Math.sin(t * 14), 0, -0.6] }); ctx.m.head.rotation.z = 0.12 * Math.sin(t * 2);
      face(ctx.m, 'rire', t, { blinkSeed: 7 });
      camMove(cam, u, { pos: V(0.1 * U, 1.6 * U, 3.2 * U), target: V(0.1 * U, 1.1 * U, -0.6 * U), fov: 54 }, { pos: V(0.1 * U, 1.55 * U, 2.9 * U), target: V(0.1 * U, 1.1 * U, -0.6 * U), fov: 52 }, { t });
  } },
  // 19 — « Pas de règles, des céréales au dîner. Génial… » : Noé verse des céréales arc-en-ciel à la bougie, puis rit
  { a: 96, b: 104, set: 'C4', build(ctx, scene) {
      ctx.noe = place(P('noe', { tenue: 'sweat' }), V(0.1 * U, 0, 1.0 * U), Math.PI);
      ctx.c = cereales(); ctx.c.scale.setScalar(0.28 * U); ctx.c.position.set(0.1 * U, 0.44 * U, 0.45 * U); scene.add(ctx.c);
      ctx.b = bougie(); ctx.b.scale.setScalar(0.3 * U); ctx.b.position.set(-0.45 * U, 0.44 * U, 0.35 * U); scene.add(ctx.b);
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      const d = t - w(96), k = clamp(d / 2.6);
      ctx.c.userData.pour(k, t); ctx.b.userData.flick(t);
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armR: [-1.6, 0, -0.35], armL: [-1.3, 0, 0.3] }); ctx.noe.head.rotation.x = d < 3.4 ? 0.3 : 0.0;
      face(ctx.noe, t > w(103) - 0.2 ? 'rire' : 'sourire', t, { blinkSeed: 1, look: [0, d < 3.4 ? 20 : 0] });
      const H = headOf(ctx.noe);
      if (t < w(103) - 0.05) camMove(cam, clamp(d / (w(103) - w(96))), { pos: V(-1.25 * U, 1.55 * U, -0.75 * U), target: V(0.05 * U, 0.8 * U, 0.7 * U), fov: 50 }, { pos: V(-1.1 * U, 1.5 * U, -0.6 * U), target: V(0.05 * U, 0.85 * U, 0.75 * U), fov: 48 }, { t });
      else closeUp(cam, clamp((t - w(103)) / 0.5), t, ctx.noe, { ang: 0.25, dist: 5, up: 0.05, fov: 38, k: 0.92, dy: -0.3 });
  } },
  // 20 — « jusqu'au jour où ils m'ont oublié à l'école. » : Noé seul devant le portail fermé, le lampadaire s'allume
  { a: 104, b: 112, set: 'C5', build(ctx) {
      ctx.noe = place(P('noe', { tenue: 'sweat', sac: true }), V(-0.35 * U, 0.12 * U, 0.75 * U), 0.25);
      return [ctx.noe];
    }, update(t, { cam, u, ctx, set }) {
      set.parts.lampadaire.set(t > w(109) ? clamp((t - w(109)) / 0.15) * (t - w(109) < 0.4 ? (Math.sin((t - w(109)) * 60) > 0 ? 1 : 0.3) : 1) : 0);
      idle(ctx.noe, t, { seed: 1, headAmp: 0.6 }); ctx.noe.pose({ armL: [0.05, 0, -0.05], armR: [0.05, 0, 0.05] });
      ctx.noe.head.rotation.y = Math.sin(t * 0.7) * 0.5;
      face(ctx.noe, 'triste', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(0.6 * U, 1.4 * U, 5.2 * U), target: V(0, 1.3 * U, 0.3 * U), fov: 48 }, { pos: V(0.4 * U, 1.3 * U, 4.2 * U), target: V(-0.1 * U, 1.1 * U, 0.4 * U), fov: 46 }, { t, shake: 0.01 });
  } },
  // ================================================================ FAMILLE 3 : LA GRANDE FAMILLE (C6)
  // 21 — « Troisième famille : sept frères et sœurs. » : la table bondée, des bras qui se croisent
  { a: 112, b: 118, set: 'C6', build: buildTablee, update(t, { cam, u, ctx }) {
      animTablee(t, ctx, { noeExpr: 'choc' });
      camMove(cam, u, { pos: V(0.2 * U, 2.55 * U, 3.4 * U), target: V(0, 0.8 * U, -0.1 * U), fov: 56 }, { pos: V(0.1 * U, 2.4 * U, 3.0 * U), target: V(0, 0.8 * U, -0.1 * U), fov: 54 }, { t });
  } },
  // 22 — « Jamais seul… » : une file d'enfants devant la salle de bain, Noé en dernier avec sa brosse à dents
  { a: 118, b: 120, set: 'C6', build(ctx) {
      ctx.kids = [];
      for (let i = 0; i < 5; i++) ctx.kids.push(place(P('enfantFigurant', { seed: 60 + i }), V(3.0 * U - i * 0.52 * U, 0, -1.75 * U), Math.PI / 2 + 0.1));
      ctx.noe = place(P('noe', { tenue: 'pyjama' }), V(3.0 * U - 5 * 0.52 * U, 0, -1.6 * U), Math.PI / 2 + 0.35);
      hold(brosse(), ctx.noe, 'R', [0, -0.3, 0.2], [0, 0, 0], 1);
      return [...ctx.kids, ctx.noe];
    }, update(t, { cam, u, ctx }) {
      ctx.kids.forEach((r, i) => { idle(r, t, { seed: 60 + i }); face(r, ['blase', 'sourire', 'neutre', 'rire', 'blase'][i], t, { blinkSeed: i }); r.root.position.y = Math.abs(Math.sin(t * 6 + i)) * 0.06 * (i % 2); });
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armR: [-1.4, 0, -0.1] }); face(ctx.noe, 'blase', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(3.0 * U, 1.42 * U, 0.35 * U), target: V(1.1 * U, 0.95 * U, -1.7 * U), fov: 54 }, { pos: V(2.9 * U, 1.4 * U, 0.2 * U), target: V(1.1 * U, 0.95 * U, -1.7 * U), fov: 52 }, { t });
  } },
  // 23 — « mais personne ne voyait quand j'étais triste. » : Noé pleure en silence au milieu des rires
  { a: 120, b: 127, set: 'C6', build: buildTablee, update(t, { cam, u, ctx }) {
      animTablee(t, ctx, { noeExpr: 'triste', tears: 1 });
      closeUp(cam, u, t, ctx.noe, { ang: 0.2, dist: 5.6, up: 0.1, fov: 40, k: 0.88, dy: -0.35 });
  } },
  // ================================================================ LA FICHE (C1)
  // 24 — « Alors, la dame du Bureau m'a tendu une fiche : » : elle fait glisser la fiche sur le guichet
  { a: 127, b: 136, set: 'C1', build(ctx, scene) {
      clearMeshes(scene, V(-0.6 * U, 1.12 * U, -2.9 * U), V(1.2 * U, 2.4 * U, -2.2 * U));
      ctx.dame = place(P('dameBureau'), V(0, 0, -3.15 * U), 0);
      ctx.noe = place(P('noe', { tenue: 'sweat' }), V(0.15 * U, 0.24 * U, -1.72 * U), Math.PI);
      ctx.f = fiche({ coche: [false, false, false, false] }); ctx.f.scale.setScalar(1.3); scene.add(ctx.f);
      ctx.noe.root.visible = false; return [ctx.dame, ctx.noe];
    }, update(t, { cam, u, ctx }) {
      const k = ease.inOut(clamp((t - w(127) - 0.6) / 1.4));
      ctx.f.position.set(lerp(-0.1, 0.15, k) * U, COUNTER_Y + 0.02, lerp(-2.9, -2.3, k) * U); ctx.f.rotation.y = 0.15 - 0.15 * k;
      idle(ctx.dame, t, { seed: 4 }); ctx.dame.pose({ armR: [-1.2 + 0.2 * k, 0, -0.1] });
      face(ctx.dame, 'sourire', t, { blinkSeed: 4 });
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.head.rotation.x = -0.15; face(ctx.noe, 'intrigue', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(0.3 * U, 1.6 * U, -1.4 * U), target: V(0.0 * U, 1.3 * U, -2.9 * U), fov: 52 }, { pos: V(0.28 * U, 1.58 * U, -1.55 * U), target: V(0.0 * U, 1.3 * U, -2.9 * U), fov: 50 }, { t });
  } },
  // 25 — « Qu'est-ce que tu attends de tes parents ? » : la fiche en gros plan ; la case du cœur au bord
  // 26 — « J'ai coché. Toujours disponibles. Toujours souriants. Toujours dire oui. » : le crayon coche 3 cases
  ...[[136, 144, false], [144, 153, true]].map(([a, b, coche]) => ({ a, b, set: 'C1', build(ctx, scene) {
      ctx.f = fiche({ coche: [false, false, false, false] }); ctx.f.scale.setScalar(1.3); ctx.f.position.set(0.15 * U, COUNTER_Y + 0.02, -2.3 * U); scene.add(ctx.f);
      ctx.cr = crayon(); ctx.cr.scale.setScalar(1.2); ctx.cr.visible = coche; scene.add(ctx.cr);
      ctx.st = 0; return [];
    }, update(t, { cam, u, ctx }) {
      const F = ctx.f.position;
      // cases (repère local de la fiche : x vers la droite, z vers le bas de la feuille)
      const box = (i) => F.clone().add(V((-0.4 + 85 / 512 * 0.8) * 1.3, 0.02, (-0.55 + (150 + i * 135) / 704 * 1.1) * 1.3));
      if (coche) {
        const T = [w(147), w(149), w(152)];
        const n = T.filter((x) => t > x + 0.25).length;
        if (n !== ctx.st) { ctx.f.userData.set({ coche: [n > 0, n > 1, n > 2, false] }); ctx.st = n; }
        const i = Math.min(2, T.filter((x) => t > x - 0.35).length - 1);
        const tip = i < 0 ? box(0).add(V(0.3, 0.5, 0.3)) : (() => { const dt = clamp((t - T[i] + 0.15) / 0.4); const b0 = box(i); return b0.add(V(-0.08 + 0.2 * dt, 0.03 + 0.25 * Math.sin(dt * Math.PI) * 0.3, 0.1 - 0.25 * dt)); })();
        ctx.cr.position.copy(tip); ctx.cr.rotation.set(-0.5, 0, -0.45);
      }
      const C = F.clone().add(V(0, 0, 0.12));
      camMove(cam, u, { pos: C.clone().add(V(0, 1.45 * U, 0.35 * U)), target: C, fov: 40 }, { pos: C.clone().add(V(0, 1.3 * U, 0.3 * U)), target: C, fov: 40 }, { t, shake: 0.008 });
  } })),
  // ================================================================ LE BONHEUR (maison parfaite, jour)
  // 27 — « Et là… » : la maison moderne en contre-plongée, lumière dorée
  { a: 153, b: 155, set: 'C2e', build() { return []; }, update(t, { cam, u }) {
      camMove(cam, u, { pos: V(0.5 * U, 0.4 * U, 6.0 * U), target: V(-0.4 * U, 2.6 * U, -1.0 * U), fov: 64 }, { pos: V(0.5 * U, 0.45 * U, 5.4 * U), target: V(-0.4 * U, 2.7 * U, -1.0 * U), fov: 62 }, { t });
  } },
  // 28 — « j'ai trouvé la famille parfaite. » : les parents parfaits ouvrent les bras, le même sourire
  { a: 155, b: 160, set: 'C2e', build(ctx) {
      ctx.m = place(P('parfaiteMere'), V(-1.55 * U, 0, 1.05 * U), 0.1);
      ctx.p = place(P('parfaitPere'), V(-0.85 * U, 0, 1.05 * U), -0.1);
      ctx.noe = place(P('noe', { tenue: 'sweat', sac: true }), V(-0.3 * U, 0, 2.7 * U), Math.PI - 0.35);
      ctx.val = valise(); ctx.val.scale.setScalar(0.85); ctx.val.position.set(0.05 * U, 0, 2.85 * U); ctx.val.rotation.y = Math.PI; ctx.noe.root.parent; return [ctx.m, ctx.p, ctx.noe];
    }, update(t, { cam, u, ctx, scene }) {
      if (!ctx.val.parent) ctx.noe.root.parent.add(ctx.val);
      const k = ease.out(clamp((t - w(155)) / 0.6));
      parfaits(t, [ctx.m, ctx.p], { arms: k });
      idle(ctx.noe, t, { seed: 1 }); face(ctx.noe, 'sourire', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(-0.55 * U, 1.55 * U, 5.9 * U), target: V(-0.95 * U, 1.2 * U, 1.0 * U), fov: 48 }, { pos: V(-0.6 * U, 1.5 * U, 5.5 * U), target: V(-0.95 * U, 1.2 * U, 1.0 * U), fov: 46 }, { t });
  } },
  // 29 — « Des crêpes parfaites tous les matins. » : la pile de crêpes identiques, cœur de chocolat
  { a: 160, b: 164, set: 'C2c', build(ctx, scene) {
      ctx.c = crepesParfaites(); ctx.c.position.set(-0.3 * U, 0.945 * U, 0.35 * U); scene.add(ctx.c);
      return [];
    }, update(t, { cam, u, ctx }) {
      const C = ctx.c.position.clone().add(V(0, 0.12 * U, 0));
      camMove(cam, u, { pos: C.clone().add(V(0.5 * U, 0.45 * U, 0.75 * U)), target: C, fov: 38 }, { pos: C.clone().add(V(0.3 * U, 0.38 * U, 0.6 * U)), target: C, fov: 38 }, { t, shake: 0.006 });
  } },
  // 30 — (suite) : Noé mord dans sa crêpe, les yeux fermés de bonheur
  { a: 164, b: 166, set: 'C2c', build(ctx, scene) {
      ctx.noe = sitOn(P('noe', { tenue: 'sweat' }), V(-0.3 * U, 0, 0.95 * U), Math.PI, 0.75 * U);
      ctx.cr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 28, 1, false, 0, 5.2), new THREE.MeshStandardMaterial({ color: '#e8b878', roughness: 0.7 }));
      hold(ctx.cr, ctx.noe, 'R', [0, -0.35, 0.25], [1.3, 0, 0], 1);
      ctx.c = crepesParfaites(); ctx.c.position.set(-0.3 * U, 0.945 * U, 0.35 * U); scene.add(ctx.c);
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armR: [-2.1, 0, -0.45] });
      face(ctx.noe, 'rire', t, { blinkSeed: 1, extra: { eyeOpen: 0.05, eyeSmile: 1 } });
      closeUp(cam, u, t, ctx.noe, { ang: 0.35, dist: 5.2, up: 0.06, fov: 38, k: 0.9, dy: -0.35 });
  } },
  // 31 — « Je demandais un vélo, j'avais un vélo. » : devant le garage, le vélo rouge avec un nœud ; Noé saute de joie
  { a: 166, b: 173, set: 'C2e', build(ctx, scene) {
      ctx.v = velo(); ctx.v.scale.setScalar(0.42 * U / 1.0 * 0.78); ctx.v.position.set(5.9 * U, 0, 1.5 * U); ctx.v.rotation.y = Math.PI / 2 + 0.3; scene.add(ctx.v);
      ctx.p = place(P('parfaitPere'), V(6.9 * U, 0, 1.2 * U), -0.6);
      ctx.noe = place(P('noe', { tenue: 'sweat' }), V(5.35 * U, 0, 2.45 * U), 0.9);
      return [ctx.p, ctx.noe];
    }, update(t, { cam, u, ctx }) {
      parfaits(t, [ctx.p], { arms: 0, presente: 1 });
      const d = t - w(166), j = Math.abs(Math.sin(d * 7)) * (d > 0.5 ? 1 : 0);
      ctx.noe.root.position.y = j * 0.12 * U; idle(ctx.noe, t, { seed: 1 }); ctx.noe.pose({ armL: [-2.8, 0, -0.3], armR: [-2.8, 0, 0.3] });
      face(ctx.noe, 'rire', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(4.6 * U, 1.35 * U, 5.6 * U), target: V(6.0 * U, 0.85 * U, 1.5 * U), fov: 46 }, { pos: V(4.75 * U, 1.3 * U, 5.1 * U), target: V(6.0 * U, 0.85 * U, 1.5 * U), fov: 44 }, { t });
  } },
  // 32 — « Je voulais jouer à deux heures du matin, ils jouaient avec moi. » : les trois sur le canapé, manettes en main
  { a: 173, b: 185, set: 'C2sn', build(ctx, scene) {
      ctx.m = sitOn(P('parfaiteMere', { tenue: 'nuit' }), V(-0.75 * U, 0, 0.75 * U), Math.PI, 0.47 * U + 0.05 * U);
      ctx.noe = sitOn(P('noe', { tenue: 'pyjama' }), V(0, 0, 0.75 * U), Math.PI, 0.47 * U + 0.05 * U);
      ctx.p = sitOn(P('parfaitPere', { tenue: 'nuit' }), V(0.75 * U, 0, 0.75 * U), Math.PI, 0.47 * U + 0.05 * U);
      return [ctx.m, ctx.noe, ctx.p];
    }, update(t, { cam, u, ctx }) {
      const d = t - w(173);
      [ctx.m, ctx.p].forEach((r) => { r.pose({ armL: [-1.2, 0, 0.35], armR: [-1.2, 0, -0.35], head: [0, 0, 0] }); face(r, 'parfait', t, { blinkSeed: 7 }); });
      ctx.noe.pose({ armL: [-1.25 + Math.sin(d * 11) * 0.1, 0, 0.35], armR: [-1.25 - Math.sin(d * 13) * 0.1, 0, -0.35] });
      ctx.noe.root.position.y += 0; ctx.noe.torso.rotation.z = Math.sin(d * 3) * 0.12;
      face(ctx.noe, d > 2.2 ? 'rire' : 'determine', t, { blinkSeed: 1 });
      camMove(cam, u, { pos: V(0, 1.45 * U, -2.3 * U), target: V(0, 1.0 * U, 0.75 * U), fov: 62 }, { pos: V(0, 1.42 * U, -2.05 * U), target: V(0, 1.0 * U, 0.75 * U), fov: 60 }, { t });
  } },
  // 33 — « Pour la première fois de ma vie… » : Noé fait du vélo dans le jardin, les parents applaudissent
  { a: 185, b: 192, set: 'C2e', build(ctx, scene) {
      ctx.v = velo(); ctx.v.scale.setScalar(0.42 * U * 0.78); scene.add(ctx.v);
      ctx.noe = P('noe', { tenue: 'sweat' });
      ctx.m = place(P('parfaiteMere'), V(-1.9 * U, 0, 2.6 * U), 1.0);
      ctx.p = place(P('parfaitPere'), V(-1.9 * U, 0, 3.5 * U), 1.4);
      return [ctx.noe, ctx.m, ctx.p];
    }, update(t, { cam, u, ctx }) {
      const d = t - w(185), a = d * 0.55;
      const C = V(0.6 * U, 0, 3.4 * U), R = 1.4 * U;
      const pos = C.clone().add(V(Math.sin(a) * R, 0, Math.cos(a) * R));
      ctx.v.position.copy(pos); ctx.v.rotation.y = a + Math.PI / 2; ctx.v.userData.roll(d * 4);
      ctx.noe.root.position.copy(pos).add(V(0, 1.45 - ctx.noe.dims.legH + 0.15, 0)).addScaledVector(V(Math.sin(a + Math.PI / 2), 0, Math.cos(a + Math.PI / 2)), -0.05 * U);
      ctx.noe.root.rotation.set(0, a + Math.PI / 2, 0);
      ctx.noe.pose({ legL: [-1.2 + Math.sin(d * 8) * 0.5, 0, 0.1], legR: [-1.2 - Math.sin(d * 8) * 0.5, 0, -0.1], armL: [-1.3, 0, 0.2], armR: [-1.3, 0, -0.2], head: [0, 0, 0] });
      face(ctx.noe, 'rire', t, { blinkSeed: 1 });
      parfaits(t, [ctx.m, ctx.p], { applaudit: 1 });
      camMove(cam, u, { pos: V(3.9 * U, 1.75 * U, 6.6 * U), target: V(-0.1 * U, 0.8 * U, 3.2 * U), fov: 54 }, { pos: V(3.7 * U, 1.7 * U, 6.3 * U), target: V(-0.1 * U, 0.8 * U, 3.2 * U), fov: 52 }, { t });
  } },
  // 34 — « j'étais heureux. » : Noé dans son lit, sourire aux lèvres ; la mère éteint la lumière, sans l'embrasser
  { a: 192, b: 194, set: 'C2n', build(ctx) {
      ctx.noe = coucher(P('noe', { tenue: 'pyjama' }));
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      face(ctx.noe, 'sourire', t, { blinkSeed: 1, extra: { eyeOpen: 0.25 } });
      camMove(cam, u, { pos: V(-0.65 * U, 1.8 * U, -0.2 * U), target: V(-0.8 * U, 0.6 * U, -1.45 * U), fov: 44 }, { pos: V(-0.68 * U, 1.72 * U, -0.35 * U), target: V(-0.8 * U, 0.6 * U, -1.45 * U), fov: 42 }, { t });
  } },
  // ================================================================ LES DÉTAILS (lumière plus neutre)
  // 35 — « Bon… il y avait des petits détails. » : Noé mange seul ; les parents debout, souriants
  { a: 194, b: 201, set: 'C2c', build: buildRepas, update(t, { cam, u, ctx }) {
      animRepas(t, ctx);
      camMove(cam, u, { pos: V(1.9 * U, 1.65 * U, 1.75 * U), target: V(-0.35 * U, 1.1 * U, -0.1 * U), fov: 50 }, { pos: V(1.75 * U, 1.6 * U, 1.6 * U), target: V(-0.35 * U, 1.1 * U, -0.1 * U), fov: 48 }, { t });
  } },
  // 36 — « Ils ne mangeaient jamais avec moi. » : deux assiettes vides et propres
  { a: 201, b: 207, set: 'C2c', build: buildRepas, update(t, { cam, u, ctx }) {
      animRepas(t, ctx);
      const C = V(-0.75 * U, 1.05 * U, -0.4 * U);
      camMove(cam, u, { pos: V(-0.3 * U, 1.5 * U, 0.6 * U), target: C, fov: 46 }, { pos: V(-0.35 * U, 1.45 * U, 0.48 * U), target: C, fov: 46 }, { t, shake: 0.006 });
  } },
  // 37 — « « On a déjà mangé, mon chéri. » » : la mère, sourire fixe, tête penchée
  { a: 207, b: 213, set: 'C2c', build: buildRepas, update(t, { cam, u, ctx }) {
      animRepas(t, ctx, { talk: speaking(t, 207, 212), tilt: 1 });
      closeUp(cam, u, t, ctx.m, { ang: 0.15, dist: 5.6, up: 0.04, fov: 36, k: 0.9, dy: -0.3 });
  } },
  // 38 — « Le chien du voisin aboyait dès qu'il les voyait. » : le chien aboie et recule devant le père et sa poubelle
  { a: 213, b: 219, set: 'C2e', build: buildChien, update(t, { cam, u, ctx }) {
      animChien(t, ctx);
      camMove(cam, u, { pos: V(-1.3 * U, 1.05 * U, 6.45 * U), target: V(1.65 * U, 0.7 * U, 4.4 * U), fov: 52 }, { pos: V(-1.1 * U, 1.03 * U, 6.3 * U), target: V(1.65 * U, 0.7 * U, 4.4 * U), fov: 50 }, { t });
  } },
  // 39 — (suite) : le père se tourne vers le chien, toujours le même sourire
  { a: 219, b: 222, set: 'C2e', build: buildChien, update(t, { cam, u, ctx }) {
      animChien(t, ctx, { tourne: ease.inOut(clamp((t - w(219)) / 0.5)) });
      closeUp(cam, u, t, ctx.p, { ang: 0.0, dist: 5.4, up: 0.04, fov: 38, k: 0.9, dy: -0.3 });
  } },
  // 40 — « Et quand je suis tombé de vélo, » : la chute sur l'allée, la roue qui tourne
  { a: 222, b: 229, set: 'C2e', build(ctx, scene) {
      ctx.v = velo(); ctx.v.scale.setScalar(0.42 * U * 0.78); scene.add(ctx.v);
      ctx.noe = P('noe', { tenue: 'sweat' });
      return [ctx.noe];
    }, update(t, { cam, u, ctx }) {
      const d = t - w(222), fall = ease.in(clamp((d - 0.7) / 0.35));
      const z = 1.2 * U + Math.min(d, 0.9) * 1.8 * U;
      ctx.v.position.set(0, 0, z); ctx.v.rotation.set(0, 0, 0); ctx.v.rotation.z = fall * 1.45; ctx.v.userData.roll(d * 6);
      if (fall < 1) {
        ctx.noe.root.position.set(0, (1.45 - ctx.noe.dims.legH + 0.15) * (1 - fall), z); ctx.noe.root.rotation.set(0, 0, fall * 1.2);
        ctx.noe.pose({ legL: [-1.2, 0, 0.1], legR: [-1.2, 0, -0.1], armL: [-1.3 + fall, 0, 0.2], armR: [-1.3 + fall, 0, -0.2], head: [0, 0, 0] });
        face(ctx.noe, fall > 0 ? 'choc' : 'rire', t, { blinkSeed: 1 });
      } else {
        ctx.noe.root.position.set(0.25 * U, 0.02, z + 0.3 * U); ctx.noe.root.rotation.set(0, -0.6, 0);
        sit(ctx.noe, 0.02 + ctx.noe.dims.legH - 0.15 + 0.05); ctx.noe.root.position.y = 0;
        ctx.noe.pose({ legL: [-1.57, 0, 0.25], legR: [-1.2, 0, -0.2], armL: [0.4, 0, -0.5], armR: [-0.6, 0, 0.3] }); ctx.noe.head.rotation.x = 0.35;
        face(ctx.noe, 'triste', t, { blinkSeed: 1, extra: { tears: 0.6 } });
      }
      camMove(cam, u, { pos: V(1.8 * U, 1.2 * U, 5.6 * U), target: V(0, 0.55 * U, 2.6 * U), fov: 50 }, { pos: V(1.7 * U, 1.1 * U, 5.3 * U), target: V(0.1 * U, 0.45 * U, 3.0 * U), fov: 48 }, { t });
  } },
  // 41 — « maman m'a demandé : « Pansement bleu ou pansement rouge ? » » : Noé tend les bras, elle tend deux pansements
  { a: 229, b: 237, set: 'C2e', build: buildPansement, update(t, { cam, u, ctx }) {
      animPansement(t, ctx, { tend: ease.out(clamp((t - w(229)) / 0.6)), baisse: 0, talk: speaking(t, 232, 236) });
      camMove(cam, u, { pos: V(-1.75 * U, 1.05 * U, 5.9 * U), target: V(-0.15 * U, 0.6 * U, 3.27 * U), fov: 48 }, { pos: V(-1.6 * U, 1.0 * U, 5.6 * U), target: V(-0.15 * U, 0.6 * U, 3.27 * U), fov: 46 }, { t });
  } },
  // 42 — « Je n'avais rien demandé d'autre. » : Noé baisse les bras et prend le pansement bleu
  { a: 237, b: 242, set: 'C2e', build: buildPansement, update(t, { cam, u, ctx }) {
      animPansement(t, ctx, { tend: 1, baisse: ease.inOut(clamp((t - w(237)) / 0.9)), talk: false });
      closeUp(cam, u, t, ctx.noe, { ang: -0.5, dist: 5.4, up: 0.12, fov: 38, k: 0.9, dy: -0.4 });
  } },
  // ================================================================ L'ORAGE
  // 43 — « Puis une nuit d'orage, » : la maison sous la pluie, un éclair
  { a: 242, b: 246, set: 'C2en', build() { return []; }, update(t, { cam, u, set }) {
      set.parts.eclair.set(eclair(t, w(244)));
      camMove(cam, u, { pos: V(3.0 * U, 2.6 * U, 12.0 * U), target: V(0.5 * U, 2.0 * U, 0), fov: 52 }, { pos: V(2.6 * U, 2.4 * U, 10.8 * U), target: V(0.5 * U, 2.0 * U, 0), fov: 50 }, { t });
  } },
  // 44 — « j'ai fait un cauchemar. » : Noé se réveille en sursaut
  { a: 246, b: 250, set: 'C2nn', build(ctx) {
      ctx.noe = P('noe', { tenue: 'pyjama' }); coucher(ctx.noe); return [ctx.noe];
    }, update(t, { cam, u, ctx, set }) {
      set.parts.eclair?.set(eclair(t, w(247) + 0.1));
      const up = t > w(247) + 0.05;
      if (!up) { coucher(ctx.noe); face(ctx.noe, 'inquiet', t, { blinkSeed: 1, extra: { eyeOpen: 0.08 } }); }
      else {
        ctx.noe.root.rotation.set(-0.12 * Math.exp(-(t - w(247)) * 6), 0, 0); ctx.noe.root.position.set(-0.8 * U, 0, -1.5 * U); sit(ctx.noe, 0.6 * U);
        ctx.noe.pose({ armL: [-0.3, 0, -0.35], armR: [-0.3, 0, 0.35] }); face(ctx.noe, 'choc', t, { blinkSeed: 1, extra: { eyeOpen: 1.15 } });
      }
      const H = up ? V(-0.8 * U, 1.15 * U, -1.45 * U) : V(-0.8 * U, 0.7 * U, -1.55 * U);
      const C = up ? V(0.25 * U, 1.35 * U, -0.6 * U) : V(0.3 * U, 1.5 * U, -1.25 * U);
      camMove(cam, u, { pos: C, target: H, fov: 44 }, { pos: C.clone().add(V(-0.1 * U, 0, -0.05 * U)), target: H, fov: 42 }, { t, shake: up ? 0.05 : 0.01 });
  } },
  // 45 — « J'ai couru dans leur chambre. » : Noé court vers la porte, dans le noir
  { a: 250, b: 255, set: 'C2nn', build(ctx) { ctx.noe = P('noe', { tenue: 'pyjama' }); return [ctx.noe]; }, update(t, { cam, u, ctx, set }) {
      set.parts.eclair?.set(eclair(t, w(253)) * 0.6);
      const d = t - w(250);
      walk(ctx.noe, d, { from: V(-0.6 * U, 0, -0.4 * U), dir: V(0.7, 0, 1), speed: 1.5 * U, seed: 1 });
      face(ctx.noe, 'inquiet', t, { blinkSeed: 1 });
      const N = ctx.noe.root.position.clone().add(V(0, 0.95 * U, 0));
      camMove(cam, u, { pos: V(1.4 * U, 1.3 * U, 1.9 * U), target: N, fov: 50 }, { pos: V(1.4 * U, 1.3 * U, 1.9 * U), target: N, fov: 48 }, { t, shake: 0.03 });
  } },
  // 46 — « Ils ne dormaient pas. » : la porte s'ouvre, un éclair révèle les deux parents assis sur le lit
  { a: 255, b: 259, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: clamp((t - w(255)) / 0.5), flash: eclair(t, w(257)) });
      ctx.noe.root.position.set(0.8 * U, 0, 1.8 * U); ctx.noe.root.rotation.y = Math.PI + 0.5;
      camMove(cam, u, { pos: V(0.15 * U, 1.4 * U, 3.5 * U), target: V(0.0 * U, 1.0 * U, -0.55 * U), fov: 50 }, { pos: V(0.12 * U, 1.38 * U, 3.15 * U), target: V(0.0 * U, 1.0 * U, -0.55 * U), fov: 48 }, { t });
  } },
  // 47 — « Assis sur le lit, dans le noir, les yeux ouverts. » : deux visages immobiles qui tournent la tête en même temps
  { a: 259, b: 269, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      const turn = ease.inOut(clamp((t - w(266)) / 0.35));
      animChambre(t, ctx, set, { couloir: 1, flash: eclair(t, w(260)) + eclair(t, w(265)) * 0.7, regard: turn });
      camMove(cam, u, { pos: V(0.08 * U, 1.4 * U, 2.3 * U), target: V(0.08 * U, 1.2 * U, -0.55 * U), fov: 48 }, { pos: V(0.08 * U, 1.38 * U, 2.0 * U), target: V(0.08 * U, 1.2 * U, -0.55 * U), fov: 46 }, { t, shake: 0.008 });
  } },
  // 48 — « « Tu veux un verre d'eau, une veilleuse ou une histoire ? » » : la mère sourit, parfaitement calme
  { a: 269, b: 279, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, talk: speaking(t, 269, 278) });
      closeUp(cam, u, t, ctx.m, { ang: 0.2, dist: 5.4, up: 0.02, fov: 36, k: 0.9, dy: -0.3 });
  } },
  // 49 — « J'ai juste dit : « Je veux un câlin. » » : Noé, les larmes aux yeux
  { a: 279, b: 286, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, noeExpr: 'triste', tears: 0.8, pres: 1 });
      closeUp(cam, u, t, ctx.noe, { ang: 1.1, dist: 5.0, up: 0.08, fov: 38, k: 0.9, dy: -0.35 });
  } },
  // 50 — « Elle l'a fait. Parfaitement. » : la mère ouvre les bras et l'enlace, un mouvement net et symétrique
  { a: 286, b: 290, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: ease.inOut(clamp((t - w(286) - 0.2) / 0.7)) });
      camMove(cam, u, { pos: V(1.55 * U, 1.3 * U, 1.0 * U), target: V(-0.35 * U, 0.95 * U, -0.55 * U), fov: 44 }, { pos: V(1.4 * U, 1.28 * U, 0.85 * U), target: V(-0.35 * U, 0.95 * U, -0.55 * U), fov: 42 }, { t });
  } },
  // 51 — « Ni trop fort, ni trop doux. » : les mains de la mère posées dans son dos, immobiles
  { a: 290, b: 296, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: 1 });
      camMove(cam, u, { pos: V(1.35 * U, 1.3 * U, 0.95 * U), target: V(-0.45 * U, 0.95 * U, -0.35 * U), fov: 44 }, { pos: V(1.25 * U, 1.27 * U, 0.85 * U), target: V(-0.45 * U, 0.95 * U, -0.35 * U), fov: 42 }, { t, shake: 0.004 });
  } },
  // ================================================================ LA RÉVÉLATION
  // 52 — « J'ai posé ma tête contre elle… et je n'ai rien entendu. Pas de cœur. » : l'oreille contre la poitrine
  // 53 — « Juste un petit bourdonnement. » : son visage qui comprend
  ...[[296, 310, 0], [310, 314, 1]].map(([a, b, k2]) => ({ a, b, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: 1, noeExpr: k2 || t > w(305) ? 'inquiet' : 'triste', eyesOpen: 1 });
      const N = headOf(ctx.noe); camMove(cam, u, { pos: N.clone().add(V(1.3 * U, 0.42 * U, 1.0 * U)), target: N, fov: 38 }, { pos: N.clone().add(V(1.15 * U, 0.38 * U, 0.88 * U)), target: N, fov: 38 }, { t, shake: 0.004 });
  } })),
  // 54 — « Sous ses cheveux, une petite lumière bleue clignotait. » : le voyant bleu sous la mèche
  { a: 314, b: 322, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: 1, led: t > w(319) - 0.1 ? (Math.sin((t - w(319)) * 7) > -0.3 ? 1 : 0.15) : 0 });
      ctx.m.root.updateMatrixWorld(true);
      const L = ctx.m.head.localToWorld(V(0.8, 0.28, 0.6));
      const out = ctx.m.head.localToWorld(V(2.8, 1.0, 1.1)).sub(L).normalize();
      camMove(cam, u, { pos: L.clone().addScaledVector(out, 1.35 * U), target: L, fov: 36 }, { pos: L.clone().addScaledVector(out, 1.1 * U), target: L, fov: 36 }, { t, shake: 0.004 });
  } },
  // 55 — « Sur la table de nuit, il y avait ma fiche. Disponibles. Souriants. Dire oui. »
  { a: 322, b: 336, set: 'C2p', build(ctx, scene) {
      const r = buildChambre(ctx, scene);
      ctx.f = fiche({ coche: [true, true, true, false] }); ctx.f.scale.setScalar(1.15); ctx.f.rotation.y = 0.2; return r;
    }, update(t, { cam, u, ctx, set }) {
      if (!ctx.f.parent) set.parts.fiche.add(ctx.f);
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: 1, led: Math.sin(t * 7) > -0.3 ? 1 : 0.15 });
      ctx.f.updateMatrixWorld(true); const F = ctx.f.getWorldPosition(V(0, 0, 0));
      camMove(cam, u, { pos: F.clone().add(V(-0.1 * U, 0.85 * U, 0.55 * U)), target: F, fov: 40 }, { pos: F.clone().add(V(-0.08 * U, 0.7 * U, 0.42 * U)), target: F, fov: 40 }, { t, shake: 0.005 });
  } },
  // 56 — « Je n'avais jamais coché « m'aimer ». Parce que je croyais que ça venait avec. » : une larme, il ne bouge pas
  { a: 336, b: 349, set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 1, regard: 1, calin: 1, noeExpr: 'triste', tears: clamp((t - w(338)) / 2), eyesOpen: 1, led: Math.sin(t * 7) > -0.3 ? 1 : 0.15 });
      const N = headOf(ctx.noe); camMove(cam, u, { pos: N.clone().add(V(1.45 * U, 0.45 * U, 1.1 * U)), target: N, fov: 40 }, { pos: N.clone().add(V(1.25 * U, 0.4 * U, 0.95 * U)), target: N, fov: 40 }, { t, shake: 0.004 });
  } },
  // 57 — « Et j'ai pensé à papa, endormi sur le canapé… avec mon dessin dans les mains. » : le souvenir, lumière chaude
  { a: 349, b: 364, set: 'A2s', build(ctx, scene) {
      ctx.pere = sitOn(P('vraiPere'), SOFA.clone(), Math.PI + 0.15, 0.56 * U);
      ctx.d = dessin(); scene.add(ctx.d);
      return [ctx.pere];
    }, update(t, { cam, u, ctx }) {
      const b = Math.sin(t * 1.4);
      ctx.pere.pose({ armL: [-0.9, 0, 0.45], armR: [-0.9, 0, -0.45], head: [0.35, 0.2, 0.25] }); ctx.pere.torso.scale.y = 1 + b * 0.01;
      ctx.pere.root.rotation.z = 0.08;
      face(ctx.pere, 'neutre', t, { extra: { eyeOpen: 0.03, eyeSmile: 0, smile: 0.25 } });
      between(ctx.d, ctx.pere, 0.12 * U, 0.06 * U); ctx.d.rotation.x = -0.5;
      const H = headOf(ctx.pere).add(V(0, -0.35 * U, 0));
      camMove(cam, u, { pos: H.clone().add(V(0.35 * U, 0.25 * U, -2.4 * U)), target: H, fov: 40 }, { pos: H.clone().add(V(0.25 * U, 0.2 * U, -1.9 * U)), target: H, fov: 40 }, { t, shake: 0.006 });
  } },
  // ================================================================ FIN
  // 58 — VOIX 2 : « Je peux te serrer toute la nuit, Noé… mais je ne sentirai jamais rien. » : lent travelling avant, puis noir
  { a: 364, b: 'fin', set: 'C2p', build: buildChambre, update(t, { cam, u, ctx, set }) {
      animChambre(t, ctx, set, { couloir: 0.7, regard: 1, calin: 1, talk: speaking(t, 364, 377), noeExpr: 'triste', tears: 1, eyesOpen: 1, led: Math.sin(t * 7) > -0.3 ? 1 : 0.15, flash: eclair(t, w(365)) * 0.35, sink: 0.28 });
      const M = headOf(ctx.m); camMove(cam, u, { pos: M.clone().add(V(0.5 * U, 0.3 * U, 1.4 * U)), target: M.clone().add(V(0, -0.12 * U, 0)), fov: 44 }, { pos: M.clone().add(V(0.38 * U, 0.22 * U, 1.0 * U)), target: M.clone().add(V(0, -0.1 * U, 0)), fov: 42 }, { t, shake: 0.005 });
  } },
];
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = s.b === 'fin' ? DURATION : w(s.b); }
// Aides reprises par les épisodes suivants
export { place, headOf, handOf, fwd, camMove, closeUp, hold, sitOn };
