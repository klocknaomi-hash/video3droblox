// Épisode 02 · La télécommande de ta vie — plans calés sur les mots de la voix (words.json).
// Même format que ep01 : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene) → rigs, update(t, {cam, set, u, ctx}), blur?(t) }.
// blur(t) > 0 : la frame est une moyenne de sous-images (traînées de l'accéléré), le sujet immobile reste net.
import * as THREE from 'three';
import WORDS from '../../../episodes/02-la-telecommande/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE } from '../lib/characters.js';
import { idle, walk, face, sit, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';
import { telecommande, coffret, gateau18 } from '../lib/props.js';

export const FPS = 30;
export const DURATION = 21.4;          // test : clips 01 + 02 (jusqu'à « C'était incroyable »)
export const w = (i) => WORDS[i].s;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P = (who, opts = {}) => CATALOGUE[who](opts);
const place = (rig, p, ry = 0, s = 1) => { rig.root.position.copy(p); rig.root.rotation.y = ry; rig.root.scale.setScalar(s); return rig; };
const HEAD = 4.41;
const headOf = (rig) => { rig.root.updateMatrixWorld(true); return rig.head.getWorldPosition(new THREE.Vector3()); };
const handOf = (rig, side = 'R') => { rig.root.updateMatrixWorld(true); return rig.arms[side].userData.hand.getWorldPosition(new THREE.Vector3()); };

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

// Télécommande tenue dans la main droite (même réglage que la planche objet).
function holdRemote(rig, etat = 'off') {
  const r = telecommande(); r.userData.setEtat(etat);
  r.position.set(0, -0.32, 0.36); r.rotation.set(-Math.PI / 2 + 0.15, 0, 0); r.scale.setScalar(0.85);
  rig.arms.R.userData.hand.add(r); return r;
}
// Caméra face à la télécommande : dist le long de sa normale avant, décalée de (side, up).
function remoteView(r, dist, up = 0.25, side = 0.15) {
  r.updateMatrixWorld(true);
  const o = r.localToWorld(V(0, 0.17, 0.05)), n = r.localToWorld(V(0, 0.17, 1.05)).sub(o).normalize();
  const x = new THREE.Vector3().crossVectors(n, V(0, 1, 0)).normalize();
  return { pos: o.clone().addScaledVector(n, dist).addScaledVector(x, side * dist).add(V(0, up * dist, 0)), target: o };
}
// Oriente un objet attaché pour que sa face avant (+z local) pointe vers n et son haut (+y) vers up, en coordonnées monde.
function faceWorld(obj, n, up) {
  obj.parent.updateMatrixWorld(true);
  const z = n.clone().normalize(), x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  const qw = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const qp = obj.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  obj.quaternion.copy(qp.multiply(qw));
}
// Masque tous les maillages du décor qui touchent la boîte (à appeler dans build, avant l'ajout des personnages).
function clearMeshes(scene, min, max) {
  const box = new THREE.Box3(min, max), b = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isMesh && b.setFromObject(o).intersectsBox(box) && b.getSize(new THREE.Vector3()).length() < 6 * U) o.visible = false; });
}
// Masque les éléments de décor placés entre la caméra et le sujet.
function clearView(scene, min, max) {
  const box = new THREE.Box3(min, max), b = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isGroup && o.parent && o.parent.parent === scene && b.setFromObject(o).intersectsBox(box) && b.getSize(new THREE.Vector3()).x < 12) o.visible = false; });
}
// Objet porté à deux mains : posé entre les deux mains (à appeler après la pose).
function between(obj, rig, dy = 0) { const p = handOf(rig, 'L').add(handOf(rig, 'R')).multiplyScalar(0.5); obj.position.copy(p).add(V(0, dy, 0)); obj.rotation.y = rig.root.rotation.y; }
const carry = (rig, k = 1.15, inw = 0.28) => rig.pose({ armL: [-k, 0, inw], armR: [-k, 0, -inw] });

// Accéléré : temps « rapide » à partir de t0.
const fast = (t, t0, k = 9) => (t < t0 ? t : t0 + (t - t0) * k);

// ---------------------------------------------------------------- amphi (B3)
const AMPHI = { D: 9 * U, rowY: (k) => k * 0.32 * U, rowZ: (k) => -4.5 * U + 2.4 * U + k * 0.95 * U, seatX: (i) => (i - 3.5) * 0.95 * U };
function seatPos(k, i) { return V(AMPHI.seatX(i), AMPHI.rowY(k), AMPHI.rowZ(k) + 0.2 * U); }
function seated(rig, k, i) { const p = seatPos(k, i); rig.root.position.copy(p); rig.root.rotation.y = Math.PI; sit(rig, p.y + 0.49 * U); return rig; }
// étudiants (rangées 0 à 4), sauf la place de Louis (rangée 2, siège 4)
const STUDENTS = [[1, 2], [1, 3], [1, 6], [2, 1], [2, 6], [3, 3], [3, 5], [4, 2], [4, 4], [4, 7], [1, 5], [3, 0]];
function students(ctx, skip = []) {
  ctx.st = STUDENTS.filter(([k, i]) => !skip.some(([a, b]) => a === k && b === i)).map(([k, i], j) => seated(P('figurant', { seed: 200 + j, type: ['homme', 'femme', 'ado', 'femme'][j % 4] }), k, i));
  return ctx.st;
}
const LOUIS_SEAT = [2, 4];

// ============================================================================ PLANS
export const SHOTS = [
  // 1 — « Dans ce monde, » : plongée qui descend sur la rue, des passants portent un coffret noir
  { a: 0, b: 3, set: 'D2', build(ctx) {
      const X = -(4.6 * U);
      ctx.walkers = [0, 1, 2, 3, 4].map((i) => P('figurant', { seed: 40 + i, type: ['ado', 'femme', 'homme', 'ado', 'femme'][i] }));
      ctx.paths = [[V(X - 0.6, 0.15 * U, 8), V(0, 0, -1)], [V(X + 1.2, 0.15 * U, -2), V(0, 0, 1)], [V(X - 1.0, 0.15 * U, -14), V(0, 0, 1)], [V(4.6 * U, 0.15 * U, -4), V(0, 0, 1)], [V(4.6 * U + 1, 0.15 * U, 10), V(0, 0, -1)]];
      ctx.boxes = [0, 3].map(() => { const b = coffret(); b.scale.setScalar(0.75); return b; });
      return ctx.walkers;
    }, update(t, { cam, u, ctx }, scene) {
      ctx.walkers.forEach((r, i) => { walk(r, t, { from: ctx.paths[i][0], dir: ctx.paths[i][1], speed: 3.2, seed: i }); face(r, 'neutre', t, { blinkSeed: i }); });
      [0, 3].forEach((wi, j) => { const r = ctx.walkers[wi]; carry(r, 1.1); if (!ctx.boxes[j].parent) r.root.parent.add(ctx.boxes[j]); between(ctx.boxes[j], r, -0.25); });
      camMove(cam, u, { pos: V(-1.5 * U, 9 * U, 14 * U), target: V(-3.5 * U, 0, -1 * U), fov: 50 }, { pos: V(-1.6 * U, 3.0 * U, 8 * U), target: V(-4.4 * U, 1.0 * U, 0.5 * U), fov: 46 }, { e: ease.out, t, shake: 0.01 });
  } },
  // 2 — « le jour de nos 18 ans, on reçoit » : un livreur tend le coffret à un ado
  { a: 3, b: 11, set: 'D2', build(ctx) {
      const X = -(4.6 * U);
      ctx.giver = place(P('figurant', { seed: 61, type: 'homme' }), V(X + 1.6, 0.15 * U, 0), -Math.PI / 2 + 0.2);
      ctx.teen = place(P('figurant', { seed: 9, type: 'ado' }), V(X - 1.6, 0.15 * U, 0), Math.PI / 2 - 0.2);
      ctx.box = coffret(); ctx.box.scale.setScalar(1.0);
      ctx.bg = [place(P('figurant', { seed: 71, type: 'femme' }), V(X - 1, 0.15 * U, -16), 0)];
      return [ctx.giver, ctx.teen, ...ctx.bg];
    }, update(t, { cam, u, ctx }) {
      const tg = w(9);
      idle(ctx.giver, t, { seed: 1 }); idle(ctx.teen, t, { seed: 2 });
      if (!ctx.box.parent) ctx.teen.root.parent.add(ctx.box);
      const k = ease.inOut(clamp((t - tg + 0.3) / 0.6));
      carry(ctx.giver, lerp(1.25, 0.5, k)); carry(ctx.teen, lerp(0.4, 1.15, k));
      if (k < 0.5) between(ctx.box, ctx.giver, -0.25); else between(ctx.box, ctx.teen, -0.25);
      face(ctx.giver, 'sourire', t, { blinkSeed: 1 }); face(ctx.teen, t > tg ? 'rire' : 'intrigue', t, { blinkSeed: 2 });
      walk(ctx.bg[0], t, { from: V(-(4.6 * U) - 1, 0.15 * U, -16), dir: V(0, 0, 1), speed: 3 });
      const c = V(-(4.6 * U), 3.6, 0);
      camMove(cam, u, { pos: c.clone().add(V(-1.2, 0.6, 18)), target: c.clone().add(V(-0.6, -0.8, 0)), fov: 40 }, { pos: c.clone().add(V(-0.9, 0.4, 15)), target: c.clone().add(V(-0.5, -0.8, 0)), fov: 40 }, { t });
  } },
  // 3 — « une télécommande qui nous permet » : gros plan, la télécommande s'allume en bleu
  { a: 11, b: 16, set: 'D2', build(ctx) {
      ctx.teen = place(P('figurant', { seed: 9, type: 'ado' }), V(-(4.6 * U), 0.15 * U, 0), 0.25);
      ctx.r = holdRemote(ctx.teen, 'off');
      return [ctx.teen];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.teen, t, { seed: 2 });
      ctx.teen.pose({ armR: [-1.25, 0.25, -0.15] }); ctx.teen.head.rotation.x = 0.35;
      face(ctx.teen, 'intrigue', t, { blinkSeed: 2, look: [0, 14] });
      ctx.r.userData.setEtat('bleu', ease.out(clamp((t - w(12)) / 0.5)));
      camMove(cam, u, remoteView(ctx.r, 3.2, 0.35, 0.3), remoteView(ctx.r, 2.3, 0.3, 0.2), { t, shake: 0.015 });
      cam.fov = 36; cam.updateProjectionMatrix();
  } },
  // 4 — « d'accélérer les moments … qu'on ne veut pas vivre. » : il appuie, la rue file autour de lui
  { a: 16, b: 27, set: 'D2', blur: (t) => (t > w(16) + 0.35 ? 1 : 0), build(ctx) {
      const X = -(4.6 * U);
      ctx.teen = place(P('figurant', { seed: 9, type: 'ado' }), V(X, 0.15 * U, 0), 0.35);
      ctx.r = holdRemote(ctx.teen, 'bleu');
      ctx.walkers = [0, 1, 2, 3, 4, 5].map((i) => P('figurant', { seed: 80 + i, type: ['homme', 'femme', 'ado', 'femme', 'homme', 'ado'][i] }));
      ctx.paths = [[V(X + 2.2, 0.15 * U, 16), -1], [V(X - 2.4, 0.15 * U, -30), 1], [V(X + 3.4, 0.15 * U, -26), 1], [V(X - 1.6, 0.15 * U, 22), -1], [V(4.6 * U, 0.15 * U, -30), 1], [V(4.6 * U - 1, 0.15 * U, 24), -1]];
      clearView(ctx.scene, V(-(4.6 * U) + 1, 0, 2), V(-(4.6 * U) + 10, 8, 17));
      return [ctx.teen, ...ctx.walkers];
    }, update(t, { cam, u, ctx }) {
      const tp = w(16) + 0.35;
      idle(ctx.teen, t, { seed: 2 }); ctx.teen.pose({ armR: [-1.1, 0.2, -0.1] });
      ctx.r.userData.setEtat(t > tp ? 'violet' : 'bleu', 1);
      face(ctx.teen, t > tp + 0.4 ? (t > w(22) ? 'rire' : 'incredule') : 'determine', t, { blinkSeed: 2, look: t > tp + 0.4 ? [Math.sin(t * 1.5) * 20, 0] : [0, 12] });
      if (t > tp + 0.4) ctx.teen.head.rotation.y = Math.sin((t - tp) * 1.5) * 0.35;
      const tf = fast(t, tp, 10);
      ctx.walkers.forEach((r, i) => { const [p, d] = ctx.paths[i]; const L = 48; const tt = (tf * 3.4 + i * 9) % L / 3.4; walk(r, tt, { from: p, dir: V(0, 0, d), speed: 3.4, seed: i }); r.root.visible = i !== 0 || t > tp; });
      const c = V(-(4.6 * U), 3.2, 0);
      camMove(cam, u, { pos: c.clone().add(V(9, -1.2, 15)), target: c.clone().add(V(0, 0.6, 0)), fov: 46 }, { pos: c.clone().add(V(8, -1.0, 12)), target: c.clone().add(V(0, 0.7, 0)), fov: 46 }, { t, shake: 0.02 });
  } },
  // 5 — « Moi, c'est Louis, » : la chambre d'ado, le gâteau, la mère tend le coffret
  { a: 27, b: 31, set: 'B1n', build(ctx, scene) {
      ctx.louis = place(P('louis'), V(-0.4 * U, 0, -0.3 * U), 0.55);
      ctx.mere = place(P('mere'), V(0.65 * U, 0, -0.05 * U), -1.25);
      ctx.box = coffret(); ctx.box.scale.setScalar(0.75); scene.add(ctx.box);
      const g = gateau18(); g.scale.setScalar(1.1); g.position.set(-1.25 * U, 0.8 * U, -1.6 * U); scene.add(g);
      return [ctx.louis, ctx.mere];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 3 }); idle(ctx.mere, t, { seed: 4 });
      carry(ctx.mere, 1.2); between(ctx.box, ctx.mere, -0.25);
      face(ctx.louis, t > w(29) ? 'rire' : 'sourire', t, { blinkSeed: 3, look: [-10, 8] }); face(ctx.mere, 'sourire', t, { blinkSeed: 4 });
      ctx.louis.head.rotation.y = 0.25; ctx.louis.head.rotation.x = 0.12;
      camMove(cam, u, { pos: V(-0.1 * U, 1.35 * U, 3.6 * U), target: V(-0.1 * U, 0.95 * U, -0.3 * U), fov: 50 }, { pos: V(-0.1 * U, 1.3 * U, 3.2 * U), target: V(-0.1 * U, 0.95 * U, -0.3 * U), fov: 50 }, { t });
  } },
  // 6 — « et j'attendais ce moment depuis des années. » : il ouvre le coffret, la lumière bleue sur son visage
  { a: 31, b: 37, set: 'B1n', build(ctx, scene) {
      ctx.louis = place(P('louis'), V(-0.75 * U, 0, -0.3 * U), 0.3);
      ctx.mere = place(P('mere'), V(0.0 * U, 0, -0.55 * U), -0.5);
      ctx.box = coffret(); ctx.box.scale.setScalar(0.75); scene.add(ctx.box);
      ctx.r = telecommande(); ctx.r.rotation.x = -Math.PI / 2; ctx.r.scale.setScalar(0.85); ctx.box.userData.cradle.add(ctx.r);
      const g = gateau18(); g.scale.setScalar(1.1); g.position.set(-1.25 * U, 0.8 * U, -1.6 * U); scene.add(g);
      return [ctx.louis, ctx.mere];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 3 }); idle(ctx.mere, t, { seed: 4 });
      carry(ctx.louis, 1.05, 0.3); between(ctx.box, ctx.louis, -0.25);
      const ko = ease.out(clamp((t - w(32)) / 0.7));
      ctx.box.userData.open(ko);
      ctx.r.userData.setEtat('bleu', ease.out(clamp((t - w(33)) / 0.6)));
      ctx.r.position.y = 0.05 + ease.inOut(clamp((t - w(33)) / 1.2)) * 0.25;
      ctx.louis.head.rotation.x = 0.42;
      face(ctx.louis, t > w(34) ? 'rire' : 'sourire', t, { blinkSeed: 3, look: [0, 20] });
      // la main de la mère sur son épaule ; il ne la regarde pas
      ctx.mere.pose({ armR: [-1.45, 0.4, 0.55] });
      face(ctx.mere, 'emue', t, { blinkSeed: 4, look: [-14, 4] });
      const hd = headOf(ctx.louis);
      camMove(cam, u, { pos: hd.clone().add(V(2.4, -0.3, 10.5)), target: hd.clone().add(V(0.2, -1.2, 0)), fov: 40 }, { pos: hd.clone().add(V(1.6, -0.4, 7.5)), target: hd.clone().add(V(0.1, -1.0, 0)), fov: 40 }, { t, shake: 0.015 });
  } },
  // 7 — « Dès le lendemain de mon anniversaire, » : l'amphi, le prof au tableau, Louis bâille
  { a: 37, b: 43, set: 'B3', build(ctx) {
      ctx.prof = place(P('figurant', { seed: 301, type: 'homme' }), V(-1.6 * U, 0.2 * U, -3.4 * U), 0.6);
      ctx.louis = seated(P('louis'), ...LOUIS_SEAT);
      return [ctx.prof, ctx.louis, ...students(ctx)];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.prof, t, { seed: 5 }); ctx.prof.pose({ armR: [-1.5 + Math.sin(t * 2.4) * 0.25, 0, 0.3] });
      face(ctx.prof, 'neutre', t, { talk: true, blinkSeed: 5 });
      ctx.st.forEach((r, i) => { face(r, i % 3 ? 'neutre' : 'blase', t, { blinkSeed: i }); r.head.rotation.x = 0.08; });
      const yawn = clamp((t - w(39)) / 0.5) * (1 - clamp((t - w(42) - 0.2) / 0.4));
      ctx.louis.pose({ armL: [-2.5 * yawn, 0, -0.3 * yawn], armR: [-0.4, 0, 0.1] }); ctx.louis.head.rotation.x = -0.2 * yawn;
      face(ctx.louis, yawn > 0.2 ? 'choc' : 'blase', t, { blinkSeed: 6, extra: yawn > 0.2 ? { eyeOpen: 0.1, open: 1.3 } : {} });
      camMove(cam, u, { pos: V(1.6 * U, 2.7 * U, -4.0 * U), target: V(0.3 * U, 0.8 * U, 0.4 * U), fov: 52 }, { pos: V(1.4 * U, 2.6 * U, -3.7 * U), target: V(0.35 * U, 0.85 * U, 0.4 * U), fov: 50 }, { t, shake: 0.01 });
  } },
  // 8 — « j'ai testé ma télécommande en plein cours. » : sous la table, sourire en coin
  { a: 43, b: 50, set: 'B3', build(ctx) {
      ctx.louis = seated(P('louis'), ...LOUIS_SEAT);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      return [ctx.louis, ...students(ctx, [[1, 2], [1, 3], [1, 5], [3, 3]])];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 6 });
      ctx.louis.pose({ armR: [-0.75, 0, -0.15] }); ctx.louis.head.rotation.x = 0.55;
      face(ctx.louis, t > w(46) ? 'sourcil' : 'intrigue', t, { blinkSeed: 6, look: [0, 26], extra: t > w(46) ? { smile: 0.6, mouth: 'smile' } : {} });
      ctx.st.forEach((r, i) => face(r, 'neutre', t, { blinkSeed: i }));
      const hd = headOf(ctx.louis);
      camMove(cam, u, { pos: hd.clone().add(V(-5.0, -0.2, -4.4)), target: hd.clone().add(V(0, -1.3, -0.3)), fov: 42 }, { pos: hd.clone().add(V(-4.2, -0.2, -3.6)), target: hd.clone().add(V(0, -1.3, -0.3)), fov: 42 }, { t, shake: 0.015 });
  } },
  // 9 — « Un clic, » : le pouce sur ▶▶, le bouton passe au violet
  { a: 50, b: 52, set: 'B3', build(ctx) {
      ctx.louis = seated(P('louis'), ...LOUIS_SEAT);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      clearMeshes(ctx.scene, V(AMPHI.seatX(4) - 1.2 * U, AMPHI.rowY(2) + 0.6 * U, AMPHI.rowZ(1)), V(AMPHI.seatX(4) + 1.2 * U, 12, AMPHI.rowZ(2) - 0.05 * U));
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 6, arms: 0 });
      ctx.louis.pose({ armR: [-0.75, 0, -0.15] });
      ctx.r.userData.setEtat(t > w(51) ? 'violet' : 'bleu', 1);
      // insert : la face avant tournée vers la caméra (vers l'avant et le haut)
      faceWorld(ctx.r, V(0, 0.92, -0.4), V(0, 0.4, 0.92));
      ctx.r.updateMatrixWorld(true);
      const b = ctx.r.localToWorld(V(0, 0.17, 0.05));
      camMove(cam, u, { pos: b.clone().add(V(0.3, 2.5, -1.1)), target: b, fov: 30 }, { pos: b.clone().add(V(0.25, 2.0, -0.85)), target: b, fov: 30 }, { t, shake: 0.01 });
  } },
  // 10 — « et deux heures plus tard, » : même cadre que le plan 7, en accéléré ; le personnage prend des notes, mains vides
  { a: 52, b: 57, set: 'B3', blur: () => 1, build(ctx) {
      ctx.prof = place(P('figurant', { seed: 301, type: 'homme' }), V(-1.6 * U, 0.2 * U, -3.4 * U), 0.6);
      ctx.louis = seated(P('louis'), ...LOUIS_SEAT);
      return [ctx.prof, ctx.louis, ...students(ctx)];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(52), 14);
      // le prof va et vient devant le tableau
      const px = Math.sin(tf * 0.9) * 1.4 * U;
      walk(ctx.prof, tf, { from: V(px, 0.2 * U, -3.4 * U), dir: V(Math.cos(tf * 0.9), 0, 0.001), speed: 0 });
      ctx.prof.root.position.set(px, 0.2 * U, -3.4 * U);
      // étudiants qui apparaissent et disparaissent
      ctx.st.forEach((r, i) => { r.root.visible = Math.sin(tf * (0.7 + i * 0.13) + i * 2.1) > -0.3; face(r, 'neutre', tf, { blinkSeed: i }); r.head.rotation.x = 0.3 * Math.sin(tf * 2 + i); });
      // le personnage : droit, attentif, écrit vite (aucune télécommande)
      ctx.louis.pose({ armR: [-0.95 + Math.sin(tf * 9) * 0.08, 0.2 + Math.sin(tf * 5) * 0.15, -0.2], armL: [-0.85, 0, 0.25] });
      ctx.louis.head.rotation.x = 0.25 + Math.sin(tf * 1.3) * 0.12;
      face(ctx.louis, 'determine', tf, { blinkSeed: 6, look: [0, 14] });
      camMove(cam, u, { pos: V(1.6 * U, 2.7 * U, -4.0 * U), target: V(0.3 * U, 0.8 * U, 0.4 * U), fov: 52 }, { pos: V(1.6 * U, 2.7 * U, -4.0 * U), target: V(0.3 * U, 0.8 * U, 0.4 * U), fov: 52 }, { t, shake: 0 });
  } },
  // 11 — « j'étais déjà chez moi. C'était incroyable » : allongé sur son lit, étonné puis ravi
  { a: 57, b: 'fin', set: 'B1', build(ctx) {
      ctx.louis = P('louis');
      ctx.louis.root.position.set(1.55 * U, 0.52 * U, -0.6 * U + 0.85 * U);
      ctx.louis.root.rotation.set(-Math.PI / 2, 0, 0);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      clearMeshes(ctx.scene, V(AMPHI.seatX(4) - 1.2 * U, AMPHI.rowY(2) + 0.6 * U, AMPHI.rowZ(1)), V(AMPHI.seatX(4) + 1.2 * U, 12, AMPHI.rowZ(2) - 0.05 * U));
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 7, arms: 0.1 });
      ctx.louis.pose({ armR: [-2.0, 0, -0.25] });
      const hd = headOf(ctx.louis);
      face(ctx.louis, t > w(61) - 0.1 ? 'rire' : 'incredule', t, { blinkSeed: 7, look: [10, 6] });
      camMove(cam, u, { pos: hd.clone().add(V(-1.5, 7.5, 7.5)), target: hd.clone().add(V(0, 0, 1.6)), fov: 44 }, { pos: hd.clone().add(V(-1.1, 6.2, 6.0)), target: hd.clone().add(V(0, 0, 1.4)), fov: 44 }, { t, shake: 0.012 });
  } },
];
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = s.b === 'fin' ? DURATION : w(s.b); }
