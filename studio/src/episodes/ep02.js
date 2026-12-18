// Épisode 02 · La télécommande de ta vie — plans calés sur les mots de la voix (words.json).
// Même format que ep01 : { a, b (indices de mots, ou 'fin'), set, build(ctx, scene) → rigs, update(t, {cam, set, u, ctx}), blur?(t) }.
// blur(t) > 0 : la frame est une moyenne de sous-images (traînées de l'accéléré), le sujet immobile reste net.
import * as THREE from 'three';
import WORDS from '../../../episodes/02-la-telecommande/audio/words.json';
import { U } from '../lib/sets.js';
import { CATALOGUE } from '../lib/characters.js';
import { idle, walk, face, sit, faceTowards, ease, lerp, vlerp, clamp, wobble } from '../lib/anim.js';
import { telecommande, coffret, gateau18, telephone, toque, livres, dossiers, ballons, copie, chair } from '../lib/props.js';

export const FPS = 30;
export const DURATION = 138.5;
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

// ============================================================================ OUTILS (clips 03 à 15)
const fwd = (rig) => V(Math.sin(rig.root.rotation.y), 0, Math.cos(rig.root.rotation.y));
// Gros plan : caméra devant le visage (angle ang autour du personnage), avancée lente.
function closeUp(cam, u, t, rig, { ang = 0.3, dist = 6, up = 0.12, fov = 36, k = 0.86, dy = -0.3, shake = 0.015, tgt = null } = {}) {
  const h = (tgt || headOf(rig)).clone().add(V(0, dy, 0)); const d = fwd(rig).applyAxisAngle(V(0, 1, 0), ang);
  const P0 = h.clone().addScaledVector(d, dist).add(V(0, up * dist, 0)), P1 = h.clone().addScaledVector(d, dist * k).add(V(0, up * dist * k, 0));
  camMove(cam, u, { pos: P0, target: h, fov }, { pos: P1, target: h, fov }, { t, shake });
}
// Synchro labiale : la bouche bouge seulement pendant les mots i0..i1.
const speaking = (t, i0, i1) => WORDS.slice(i0, i1 + 1).some((x) => t >= x.s - 0.03 && t <= x.e);
function sitOn(rig, p, ry, seatTop) { rig.root.position.copy(p); rig.root.rotation.y = ry; sit(rig, seatTop); return rig; }
const SEAT = 0.49 * U;
// Télécommande dans la poche (lueur bleue sur la hanche).
function pocketRemote(rig) { const r = telecommande(); r.userData.setEtat('bleu', 0.8); r.scale.setScalar(0.7); r.position.set(0.95, 2.55, 0.25); r.rotation.set(0.1, 0, 0.2); rig.root.add(r); return r; }
// Lumière dorée des souvenirs (flashbacks du clip 14).
function golden(scene) { const L = new THREE.DirectionalLight('#ffc27a', 1.6); L.position.set(-6, 8, 10); scene.add(L); scene.add(new THREE.AmbientLight('#ffb070', 0.35)); }
// Louis selon l'âge : 18 (varsity), 22 (chemise), 25 (bureau / maison), le double (manteau)
const LOUIS = (tenue) => P('louis', { tenue });
// Pose « bras croisés ».
const crossArms = (rig) => rig.pose({ armL: [-1.25, 0, 0.75], armR: [-1.15, 0, -0.75] });
// Étreinte : bras vers l'avant, un peu ouverts.
const hugArms = (rig, k = 1) => rig.pose({ armL: [-1.35 * k, 0, 0.45 * k], armR: [-1.35 * k, 0, -0.45 * k] });
// Insert pouce sur ▶▶ : la face de la télécommande tournée vers la caméra, au-dessus de la main.
function remoteInsert(cam, u, t, r, { side = 0.35 } = {}) {
  faceWorld(r, V(0, 0.92, -0.4).applyAxisAngle(V(0, 1, 0), r.userData.yaw || 0), V(0, 0.4, 0.92).applyAxisAngle(V(0, 1, 0), r.userData.yaw || 0));
  r.updateMatrixWorld(true); const b = r.localToWorld(V(0, 0.17, 0.05));
  const off = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), r.userData.yaw || 0);
  camMove(cam, u, { pos: b.clone().add(off(side, 2.5, -1.1)), target: b, fov: 30 }, { pos: b.clone().add(off(side * 0.7, 2.0, -0.85)), target: b, fov: 30 }, { t, shake: 0.01 });
}
// Chambre de l'appartement (A1) : repères
const A1D = 4.6 * U, A1W = 4.6 * U;
const NIGHTSTAND = V(-0.45 * U - 1.15 * U, 0.5 * U, -A1D / 2 + 0.35 * U);
const BED_EDGE = V(-0.45 * U, 0, -A1D / 2 + 2.0 * U);    // bord du lit, côté pied
const DOOR = V(A1W / 2 - 0.6 * U, 0, 1.02 * U);
// Bureau (B5) : poste de Louis, tableau
const POSTE = V(0.38 * U, 0, 2.25 * U), BOARD = V(5 * U - 0.9 * U, 0, -0.9 * U);
// Cuisine (B2) : chaises
const KCH = (x, z) => V(-0.4 * U + x * U, 0, 0.6 * U + z * U);
// Examen (B3e) : places
const EX = { seatX: (i) => (i - 2) * 1.5 * U, rowY: (k) => k * 0.32 * U, rowZ: (k) => -4.5 * U + 2.4 * U + k * 1.2 * U };
const exSeat = (rig, k, i) => { const p = V(EX.seatX(i), EX.rowY(k), EX.rowZ(k) + 0.2 * U); return sitOn(rig, p, Math.PI, p.y + SEAT); };
function examStudents(ctx) { ctx.st = [[0, 0], [0, 3], [1, 1], [1, 4], [2, 0], [2, 4], [3, 1], [3, 3]].map(([k, i], j) => exSeat(P('figurant', { seed: 500 + j, type: ['ado', 'femme', 'homme', 'femme'][j % 4] }), k, i)); return ctx.st; }
const writing = (rig, tf, k = 9) => rig.pose({ armR: [-0.95 + Math.sin(tf * k) * 0.08, 0.2 + Math.sin(tf * k * 0.55) * 0.15, -0.2], armL: [-0.85, 0, 0.25] });

const MORE = [
  // ---------------------------------------------------------------- CLIP 03
  // « Alors j'ai commencé à accélérer mes » : dans le bus, une dame âgée debout, Louis assis appuie
  { a: 63, b: 68, set: 'B4', build(ctx) {
      ctx.louis = sitOn(LOUIS('varsity'), V(-0.69 * U, 0, 0.45 * U), Math.PI, 0.5 * U);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      ctx.mamie = place(P('mamie'), V(0.12 * U, 0, 0.95 * U), -Math.PI / 2 - 0.5);
      return [ctx.louis, ctx.mamie];
    }, update(t, { cam, u, ctx, set }) {
      idle(ctx.louis, t, { seed: 1 }); ctx.louis.pose({ armR: [-0.9, 0, -0.1] });
      idle(ctx.mamie, t, { seed: 2 }); ctx.mamie.pose({ armR: [-2.6, 0, 0.1] });
      ctx.r.userData.setEtat(t > w(67) ? 'violet' : 'bleu', 1);
      face(ctx.louis, t > w(66) ? 'sourcil' : 'blase', t, { blinkSeed: 1, look: [0, 18] }); ctx.louis.head.rotation.x = 0.35;
      face(ctx.mamie, 'triste', t, { blinkSeed: 2, look: [-10, 10] });
      set.parts.vue.offset.x = t * 0.05;
      camMove(cam, u, { pos: V(0.05 * U, 1.5 * U, -1.9 * U), target: V(-0.3 * U, 1.0 * U, 0.6 * U), fov: 52 }, { pos: V(0.0 * U, 1.45 * U, -1.6 * U), target: V(-0.3 * U, 1.0 * U, 0.6 * U), fov: 52 }, { t });
  } },
  // « trajets, » (accéléré) : le personnage cède sa place à la dame
  { a: 68, b: 70, set: 'B4', blur: () => 1, build(ctx) {
      ctx.mamie = sitOn(P('mamie'), V(-0.69 * U, 0, 0.45 * U), Math.PI, 0.5 * U);
      ctx.dbl = place(LOUIS('varsity'), V(0.1 * U, 0, 0.95 * U), -Math.PI * 0.75);
      return [ctx.mamie, ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      const tf = fast(t, w(68), 8);
      idle(ctx.dbl, tf, { seed: 3 }); ctx.dbl.pose({ armL: [-2.6, 0, -0.1] }); face(ctx.dbl, 'sourire', tf, { blinkSeed: 3 });
      idle(ctx.mamie, tf, { seed: 2 }); face(ctx.mamie, 'sourire', tf, { blinkSeed: 2 });
      set.parts.vue.offset.x = tf * 0.4;
      camMove(cam, u, { pos: V(0.05 * U, 1.5 * U, -1.9 * U), target: V(-0.3 * U, 1.0 * U, 0.6 * U), fov: 52 }, { pos: V(0.05 * U, 1.5 * U, -1.9 * U), target: V(-0.3 * U, 1.0 * U, 0.6 * U), fov: 52 }, { t, shake: 0 });
  } },
  // « mes révisions, » (accéléré) : la nuit au bureau, les fiches qui s'empilent
  { a: 70, b: 72, set: 'B1n', blur: () => 1, build(ctx, scene) {
      const ch = chair({ color: '#3a3a40' }); ch.position.set(-0.9 * U, 0, -0.75 * U); ch.rotation.y = Math.PI; ch.scale.setScalar(0.9); scene.add(ch);
      ctx.dbl = sitOn(LOUIS('varsity'), V(-0.9 * U, 0, -0.78 * U), Math.PI, 1.55);
      return [ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      const tf = fast(t, w(70), 12);
      writing(ctx.dbl, tf); ctx.dbl.head.rotation.x = 0.3 + Math.sin(tf) * 0.1; face(ctx.dbl, 'determine', tf, { blinkSeed: 4, look: [0, 16] });
      set.parts.fiches.scale.y = 1 + clamp((t - w(70)) / 1.4) * 5;
      camMove(cam, u, { pos: V(0.55 * U, 1.35 * U, -1.25 * U), target: V(-0.9 * U, 1.0 * U, -0.9 * U), fov: 50 }, { pos: V(0.55 * U, 1.35 * U, -1.25 * U), target: V(-0.9 * U, 1.0 * U, -0.9 * U), fov: 50 }, { t, shake: 0 });
  } },
  // « mes examens. » (accéléré) : il écrit sans s'arrêter, l'horloge s'emballe
  { a: 72, b: 74, set: 'B3e', blur: () => 1, build(ctx) {
      ctx.dbl = exSeat(LOUIS('varsity'), 2, 2);
      return [ctx.dbl, ...examStudents(ctx)];
    }, update(t, { cam, u, ctx, set }) {
      const tf = fast(t, w(72), 14);
      writing(ctx.dbl, tf, 11); ctx.dbl.head.rotation.x = 0.35; face(ctx.dbl, 'determine', tf, { blinkSeed: 5, look: [0, 18] });
      ctx.st.forEach((r, i) => { writing(r, tf + i, 6); r.head.rotation.x = 0.3; face(r, 'neutre', tf, { blinkSeed: i }); });
      const ck = set.group.userData.clock; ck.mm.rotation.z = -tf * 2; ck.hh.rotation.z = -tf * 0.17;
      camMove(cam, u, { pos: V(1.6 * U, 2.6 * U, -3.6 * U), target: V(0, 1.0 * U, 0.4 * U), fov: 52 }, { pos: V(1.6 * U, 2.6 * U, -3.6 * U), target: V(0, 1.0 * U, 0.4 * U), fov: 52 }, { t, shake: 0 });
  } },
  // « Pourquoi perdre mon temps avec des choses aussi ennuyeuses ? » : plongée sur le lit, il fait tourner la télécommande
  { a: 74, b: 83, set: 'B1', build(ctx) {
      ctx.louis = LOUIS('varsity');
      ctx.louis.root.position.set(1.55 * U, 0.52 * U, 0.25 * U); ctx.louis.root.rotation.set(-Math.PI / 2, 0, 0);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 7, arms: 0.1 });
      ctx.louis.pose({ armR: [-2.2, 0, -0.35], legL: [0, 0, 0.1], legR: [0.5, 0, -0.1] });
      ctx.r.rotation.z = t * 5;
      face(ctx.louis, 'fier', t, { blinkSeed: 7, look: [12, -6] });
      const hd = headOf(ctx.louis);
      camMove(cam, u, { pos: hd.clone().add(V(-0.3, 10, 4.0)), target: hd.clone().add(V(0, 0, 2.2)), fov: 46 }, { pos: hd.clone().add(V(-0.2, 8.5, 3.4)), target: hd.clone().add(V(0, 0, 2.0)), fov: 46 }, { t, shake: 0.01, roll: 0 });
  } },
  // ---------------------------------------------------------------- CLIP 04 (accéléré)
  // « Quelques mois plus tard, » : copie avec une marque rouge, tête basse, il se remet à écrire
  { a: 83, b: 87, set: 'B3e', blur: () => 1, build(ctx, scene) {
      ctx.dbl = exSeat(LOUIS('varsity'), 2, 2);
      ctx.cp = copie(); ctx.cp.rotation.x = -Math.PI / 2 + 0.25; scene.add(ctx.cp);
      ctx.prof = place(P('figurant', { seed: 301, type: 'homme' }), V(-1.0 * U, EX.rowY(2), EX.rowZ(2) - 0.9 * U), 0.9);
      return [ctx.dbl, ctx.prof, ...examStudents(ctx)];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(83), 6), k = (t - w(83)) / (w(87) - w(83));
      ctx.cp.position.set(0.05, EX.rowY(2) + 0.81 * U, EX.rowZ(2) - 0.15 * U);
      ctx.prof.root.visible = k < 0.3; idle(ctx.prof, tf, { seed: 5 }); ctx.prof.pose({ armR: [-1.3, 0, 0.1] });
      if (k < 0.55) { ctx.dbl.pose({ armR: [-0.7, 0, -0.1], armL: [-0.7, 0, 0.1] }); ctx.dbl.head.rotation.x = 0.55; face(ctx.dbl, 'triste', tf, { blinkSeed: 5, look: [0, 20] }); ctx.cp.visible = true; }
      else { writing(ctx.dbl, tf * 2, 11); ctx.dbl.head.rotation.x = 0.35; face(ctx.dbl, 'determine', tf, { blinkSeed: 5, look: [0, 18] }); ctx.cp.visible = false; }
      ctx.st.forEach((r, i) => { r.root.visible = Math.sin(tf * 0.8 + i * 2) > -0.4; face(r, 'neutre', tf, { blinkSeed: i }); });
      const hd = headOf(ctx.dbl);
      camMove(cam, u, { pos: hd.clone().add(V(-1.8, 1.4, -6.5)), target: hd.clone().add(V(0, -1.3, 0)), fov: 44 }, { pos: hd.clone().add(V(-1.8, 1.4, -6.5)), target: hd.clone().add(V(0, -1.3, 0)), fov: 44 }, { t, shake: 0 });
  } },
  // « j'avais mon diplôme. » : remise de diplôme, il lance sa toque
  { a: 87, b: 90, set: 'D5', blur: () => 1, build(ctx, scene) {
      ctx.dbl = place(LOUIS('varsity'), V(0, 0, 0), 0.15);
      ctx.crowd = [0, 1, 2, 3, 4, 5].map((i) => place(P('figurant', { seed: 600 + i, type: ['ado', 'femme', 'homme', 'ado', 'femme', 'ado'][i] }), V((i - 2.5) * 2.4, 0, -3 - (i % 2) * 2.5), 0.1 * (i - 2.5)));
      ctx.caps = [ctx.dbl, ...ctx.crowd].map(() => { const c = toque(); scene.add(c); return c; });
      return [ctx.dbl, ...ctx.crowd];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(87), 5), k = clamp((t - w(87)) / (w(90) - w(87)));
      [ctx.dbl, ...ctx.crowd].forEach((r, i) => {
        idle(r, tf, { seed: i }); face(r, 'rire', tf, { blinkSeed: i });
        const thr = k > 0.25; r.pose({ armL: thr ? [-2.8, 0, -0.2] : [-0.2, 0, -0.1], armR: thr ? [-2.8, 0, 0.2] : [-0.2, 0, 0.1] });
        const h = headOf(r); const c = ctx.caps[i]; const kk = clamp((k - 0.25 - i * 0.02) / 0.7);
        c.position.copy(h).add(V(0, 1.1 + Math.sin(kk * Math.PI) * 9, 0)); c.rotation.set(kk * 6 + i, kk * 4, kk * 3 * (i % 2 ? 1 : -1));
      });
      camMove(cam, u, { pos: V(0.5, 2.2, 13), target: V(0, 7.5, -1), fov: 54 }, { pos: V(0.5, 2.2, 12), target: V(0, 8, -1), fov: 54 }, { t, shake: 0 });
  } },
  // « J'ai trouvé un travail, » : entretien d'embauche, poignée de main
  { a: 90, b: 94, set: 'B5', blur: () => 1, build(ctx) {
      const gx = 5 * U - 1.6 * U;
      ctx.dbl = sitOn(LOUIS('chemise'), V(gx, 0, -0.55 * U), Math.PI, SEAT);
      ctx.rec = sitOn(P('figurant', { seed: 701, type: 'femme' }), V(gx, 0, -1.85 * U), 0, SEAT);
      return [ctx.dbl, ctx.rec];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(90), 6), k = clamp((t - w(90)) / (w(94) - w(90)));
      face(ctx.dbl, k > 0.6 ? 'sourire' : 'determine', tf, { blinkSeed: 6, talk: k < 0.6 }); face(ctx.rec, 'sourire', tf, { blinkSeed: 7, talk: k < 0.6 && Math.sin(tf * 2) > 0 });
      if (k > 0.6) { ctx.dbl.pose({ armR: [-1.4, 0, -0.1] }); ctx.rec.pose({ armR: [-1.4, 0, -0.1] }); } else { idle(ctx.dbl, tf, { seed: 6 }); idle(ctx.rec, tf, { seed: 7 }); }
      const gx = 5 * U - 1.6 * U;
      camMove(cam, u, { pos: V(gx - 1.2 * U, 1.5 * U, 0.9 * U), target: V(gx + 0.1 * U, 0.95 * U, -1.2 * U), fov: 50 }, { pos: V(gx - 1.2 * U, 1.5 * U, 0.9 * U), target: V(gx + 0.1 * U, 0.95 * U, -1.2 * U), fov: 50 }, { t, shake: 0 });
  } },
  // « gagné mon premier salaire, » : il porte des cartons dans l'appartement vide
  { a: 94, b: 98, set: 'A2v', blur: () => 1, build(ctx) {
      ctx.dbl = LOUIS('chemise'); ctx.box = coffretBox(); return [ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(94), 4);
      if (!ctx.box.parent) ctx.dbl.root.parent.add(ctx.box);
      const ph = (tf * 0.5) % 2, dir = ph < 1 ? 1 : -1, x = ph < 1 ? lerp(-0.6, 0.6, ph) : lerp(0.6, -0.6, ph - 1);
      walk(ctx.dbl, tf, { from: V(x * U, 0, 0), dir: V(dir, 0, 0.0001), speed: 0, seed: 1 }); ctx.dbl.root.position.set(x * U, 0, 0.2 * U);
      carry(ctx.dbl, 1.15); between(ctx.box, ctx.dbl, -0.3); ctx.box.visible = dir > 0;
      face(ctx.dbl, 'determine', tf, { blinkSeed: 8 });
      camMove(cam, u, { pos: V(0.1 * U, 1.6 * U, 3.9 * U), target: V(0, 0.95 * U, 0.2 * U), fov: 60 }, { pos: V(0.1 * U, 1.6 * U, 3.9 * U), target: V(0, 0.95 * U, 0.2 * U), fov: 60 }, { t, shake: 0 });
  } },
  // « et même emménagé dans mon propre appartement. » : il se laisse tomber dans le canapé, télécommande + téléphone
  { a: 98, b: 105, set: 'A2', build(ctx) {
      ctx.louis = LOUIS('chemise'); ctx.r = holdRemote(ctx.louis, 'bleu');
      ctx.ph = telephone('jauge'); ctx.ph.scale.setScalar(0.9); ctx.louis.arms.L.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.35, 0.3); ctx.ph.rotation.set(-1.2, 0, 0);
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      const k = ease.out(clamp((t - w(98)) / 0.5));
      ctx.louis.root.position.set(-0.6 * U, 0, 0.5 * U); ctx.louis.root.rotation.y = Math.PI;
      sit(ctx.louis, lerp(0.95 * U, 0.56 * U, k) + (1 - k) * 0); if (k < 1) ctx.louis.root.position.y += (1 - k) * 1.5;
      ctx.louis.pose({ armR: [-0.4, 0, 0.5], armL: [-1.1, 0, 0.1] }); ctx.louis.head.rotation.x = 0.3;
      face(ctx.louis, t > w(101) ? 'rire' : 'sourire', t, { blinkSeed: 9, look: [-8, 14] });
      camMove(cam, u, { pos: V(-0.3 * U, 1.35 * U, -1.9 * U), target: V(-0.6 * U, 0.85 * U, 0.5 * U), fov: 50 }, { pos: V(-0.4 * U, 1.3 * U, -1.5 * U), target: V(-0.6 * U, 0.9 * U, 0.5 * U), fov: 50 }, { t });
  } },
  // ---------------------------------------------------------------- CLIP 05
  // « Dès qu'une journée devenait compliquée, » : réveil, agenda chargé
  { a: 105, b: 110, set: 'A1j', build(ctx) {
      ctx.louis = sitOn(LOUIS('bureau'), BED_EDGE.clone(), 0, 0.62 * U);
      ctx.ph = telephone('agenda'); ctx.ph.scale.setScalar(0.9); ctx.louis.arms.R.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.35, 0.3); ctx.ph.rotation.set(-1.0, 0, 0);
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 10 }); ctx.louis.pose({ armR: [-1.2, 0, -0.25] }); ctx.louis.head.rotation.x = 0.35;
      face(ctx.louis, t > w(108) ? 'blase' : 'inquiet', t, { blinkSeed: 10, look: [0, 16] });
      closeUp(cam, u, t, ctx.louis, { ang: 0.4, dist: 8, up: 0.05, fov: 40, dy: -0.9 });
  } },
  // « j'appuyais sur ma télécommande. » : insert pouce
  { a: 110, b: 114, set: 'A1j', build(ctx) {
      ctx.louis = sitOn(LOUIS('bureau'), BED_EDGE.clone(), 0, 0.62 * U);
      ctx.r = holdRemote(ctx.louis, 'bleu'); ctx.r.userData.yaw = Math.PI;
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 10, arms: 0 }); ctx.louis.pose({ armR: [-0.9, 0, -0.15] });
      ctx.r.userData.setEtat(t > w(111) ? 'violet' : 'bleu', 1);
      remoteInsert(cam, u, t, ctx.r);
  } },
  // « Une dispute avec ma mère ? » : la mère bras croisés, Louis lève les yeux au ciel et appuie
  { a: 114, b: 119, set: 'B2', build(ctx) {
      ctx.mere = place(P('mere'), V(0.4 * U, 0, -1.3 * U), 0.15);
      ctx.louis = place(LOUIS('bureau'), V(0.75 * U, 0, 0.0), Math.PI + 0.35);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      return [ctx.mere, ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.mere, t, { seed: 11 }); crossArms(ctx.mere); face(ctx.mere, 'grimace', t, { blinkSeed: 11, talk: t < w(118) });
      idle(ctx.louis, t, { seed: 12 }); ctx.louis.pose({ armR: [-0.6, 0, -0.1] });
      ctx.r.userData.setEtat(t > w(118) ? 'violet' : 'bleu', 1);
      face(ctx.louis, 'blase', t, { blinkSeed: 12, look: [8, -26] }); ctx.louis.head.rotation.x = -0.1;
      camMove(cam, u, { pos: V(1.75 * U, 1.6 * U, 0.7 * U), target: V(0.5 * U, 1.15 * U, -0.9 * U), fov: 50 }, { pos: V(1.65 * U, 1.55 * U, 0.6 * U), target: V(0.5 * U, 1.15 * U, -0.9 * U), fov: 48 }, { t });
  } },
  // « J'accélérais. » (accéléré) : la nuit, à table, la mère pleure, il lui tient la main
  { a: 119, b: 120, set: 'B2n', blur: () => 1, build(ctx, scene) {
      ctx.mere = sitOn(P('mere'), KCH(-0.45, -0.75), 0, SEAT);
      ctx.dbl = sitOn(LOUIS('bureau'), KCH(-0.45, 0.75), Math.PI, SEAT);
      return [ctx.mere, ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(119), 8);
      face(ctx.mere, 'triste', tf, { blinkSeed: 13, talk: Math.sin(tf) > 0 }); ctx.mere.pose({ armR: [-1.1, 0, -0.1], armL: [-1.1, 0, 0.1] });
      face(ctx.dbl, 'emue', tf, { blinkSeed: 14 }); ctx.dbl.pose({ armR: [-1.25, 0, 0.1], armL: [-1.1, 0, 0.1] });
      camMove(cam, u, { pos: V(2.6 * U, 1.7 * U, 0.6 * U), target: V(-0.85 * U, 0.85 * U, 0.6 * U), fov: 56 }, { pos: V(2.6 * U, 1.7 * U, 0.6 * U), target: V(-0.85 * U, 0.85 * U, 0.6 * U), fov: 56 }, { t, shake: 0 });
  } },
  // « Une journée difficile au travail ? » : le chef pose une pile de dossiers, appui
  { a: 120, b: 125, set: 'B5', build(ctx, scene) {
      ctx.louis = sitOn(LOUIS('bureau'), POSTE.clone(), Math.PI, SEAT);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      ctx.chef = place(P('figurant', { seed: 401, type: 'homme' }), POSTE.clone().add(V(0.85 * U, 0, -0.2 * U)), -Math.PI / 2 - 0.3);
      ctx.dos = dossiers(7); scene.add(ctx.dos);
      return [ctx.louis, ctx.chef];
    }, update(t, { cam, u, ctx }) {
      const k = ease.out(clamp((t - w(121)) / 0.35));
      ctx.dos.position.set(POSTE.x + 0.1 * U, 0.76 * U + (1 - k) * 1.5, POSTE.z - 0.45 * U);
      idle(ctx.chef, t, { seed: 15 }); ctx.chef.pose({ armR: [k < 1 ? -1.2 : -0.3, 0, 0.1] }); face(ctx.chef, 'determine', t, { blinkSeed: 15, talk: true });
      idle(ctx.louis, t, { seed: 16 }); ctx.louis.pose({ armR: [-0.7, 0, -0.1] });
      ctx.r.userData.setEtat(t > w(124) ? 'violet' : 'bleu', 1);
      face(ctx.louis, k > 0.5 ? 'blase' : 'neutre', t, { blinkSeed: 16, look: [-14, 6] });
      camMove(cam, u, { pos: V(-1.3 * U, 1.7 * U, 3.4 * U), target: V(0.6 * U, 0.95 * U, 2.0 * U), fov: 50 }, { pos: V(-1.1 * U, 1.65 * U, 3.2 * U), target: V(0.6 * U, 0.95 * U, 2.0 * U), fov: 50 }, { t });
  } },
  // « J'accélérais. » (accéléré) : la nuit au bureau, il colle des post-it sur le tableau de projet
  { a: 125, b: 126, set: 'B5n', blur: () => 1, build(ctx) {
      ctx.dbl = place(LOUIS('bureau'), BOARD.clone(), Math.PI / 2);
      return [ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      const tf = fast(t, w(125), 10), k = clamp((t - w(125)) / (w(126) - w(125)));
      ctx.dbl.root.position.z = BOARD.z + Math.sin(tf * 1.7) * 0.6 * U;
      ctx.dbl.pose({ armR: [-2.0 + Math.sin(tf * 6) * 0.3, 0, -0.2] }); face(ctx.dbl, 'determine', tf, { blinkSeed: 17, look: [0, -8] });
      set.parts.notes.forEach((n, i) => { n.visible = i / set.parts.notes.length < 0.2 + k * 0.6; });
      camMove(cam, u, { pos: V(1.2 * U, 1.6 * U, 1.6 * U), target: V(5 * U, 1.3 * U, -1.0 * U), fov: 50 }, { pos: V(1.2 * U, 1.6 * U, 1.6 * U), target: V(5 * U, 1.3 * U, -1.0 * U), fov: 50 }, { t, shake: 0 });
  } },
  // ---------------------------------------------------------------- CLIP 06
  // « Un dimanche en famille alors que je préférais sortir avec mes amis ? » : repas de famille, il regarde la télécommande
  { a: 126, b: 138, set: 'B2', build(ctx) {
      ctx.mere = sitOn(P('mere'), KCH(-0.45, -0.75), 0, SEAT);
      ctx.mamie = sitOn(P('mamie'), KCH(0.45, -0.75), 0, SEAT);
      ctx.enfant = sitOn(P('enfant'), KCH(0.45, 0.75), Math.PI, SEAT);
      ctx.louis = sitOn(LOUIS('chemise'), KCH(-0.45, 0.75), Math.PI, SEAT);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      return [ctx.mere, ctx.mamie, ctx.enfant, ctx.louis];
    }, update(t, { cam, u, ctx }) {
      [ctx.mere, ctx.mamie, ctx.enfant].forEach((r, i) => { idle(r, t, { seed: 20 + i }); face(r, i === 2 ? 'rire' : 'sourire', t, { blinkSeed: 20 + i, talk: Math.sin(t * 1.3 + i * 2) > 0.2 }); });
      idle(ctx.louis, t, { seed: 23 }); ctx.louis.pose({ armR: [-0.55, 0, -0.1] }); ctx.louis.head.rotation.x = t > w(131) ? 0.45 : 0.05;
      face(ctx.louis, t > w(131) ? 'blase' : 'neutre', t, { blinkSeed: 23, look: t > w(131) ? [0, 22] : [-10, 0] });
      ctx.r.userData.setEtat(t > w(137) ? 'violet' : 'bleu', 1);
      camMove(cam, u, { pos: V(-0.9 * U, 2.6 * U, -1.0 * U), target: V(-0.8 * U, 1.0 * U, 1.35 * U), fov: 56 }, { pos: V(-0.9 * U, 2.55 * U, -0.9 * U), target: V(-0.75 * U, 0.85 * U, 1.2 * U), fov: 54 }, { t });
  } },
  // « Pareil, » (accéléré) : devant le café, il aide une jeune femme à ramasser ses livres
  { a: 138, b: 141, set: 'D2', blur: () => 1, build(ctx, scene) {
      const X = -(4.6 * U);
      ctx.gf = place(P('petiteAmie'), V(X + 0.5 * U, 0.15 * U, -6 * U), -0.5);
      ctx.dbl = place(LOUIS('chemise'), V(X - 0.4 * U, 0.15 * U, -5.2 * U), 2.4);
      ctx.bk = livres(3, 1); scene.add(ctx.bk);
      return [ctx.gf, ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      const tf = fast(t, w(138), 5), k = clamp((t - w(138)) / (w(141) - w(138)));
      const X = -(4.6 * U);
      ctx.bk.position.set(X + 0.05 * U, 0.15 * U, -5.6 * U);
      const kn = k < 0.6;
      ctx.dbl.root.position.y = 0.15 * U; ctx.gf.root.position.y = 0.15 * U;
      if (kn) { ctx.dbl.pose({ legL: [Math.PI / 2, 0, 0], legR: [0, 0, 0], armR: [-1.4, 0, 0] }); ctx.dbl.root.position.y -= 1.2; } else { idle(ctx.dbl, tf, { seed: 24 }); ctx.dbl.pose({ armR: [-1.2, 0, -0.1] }); }
      idle(ctx.gf, tf, { seed: 25 }); face(ctx.gf, 'rire', tf, { blinkSeed: 25 }); face(ctx.dbl, 'rire', tf, { blinkSeed: 24 });
      ctx.bk.visible = kn;
      const c = V(X, 3.0, -5.6 * U);
      camMove(cam, u, { pos: c.clone().add(V(9, 1.5, 12)), target: c, fov: 44 }, { pos: c.clone().add(V(9, 1.5, 12)), target: c, fov: 44 }, { t, shake: 0 });
  } },
  // « je ne gardais que les meilleurs moments. » : soirée sur le toit avec ses amis
  { a: 141, b: 146, set: 'B6', build(ctx) {
      const c = V(2.6 * U, 0, 1.2 * U);
      ctx.louis = place(LOUIS('chemise'), c.clone(), Math.PI * 0.85); ctx.pr = pocketRemote(ctx.louis);
      ctx.amis = [0, 1, 2].map((i) => place(P('figurant', { seed: 800 + i, type: ['homme', 'femme', 'ado'][i] }), c.clone().add(V(Math.cos(i * 2 + 2.4) * 2.4, 0, Math.sin(i * 2 + 2.4) * 2.4)), 0));
      ctx.amis.forEach((r) => faceTowards(r, c));
      return [ctx.louis, ...ctx.amis];
    }, update(t, { cam, u, ctx }) {
      [ctx.louis, ...ctx.amis].forEach((r, i) => { idle(r, t, { seed: 30 + i }); face(r, 'rire', t, { blinkSeed: 30 + i }); if ((i + Math.floor(t * 1.5)) % 3 === 0) cheerUp(r, t, i); });
      closeUp(cam, u, t, ctx.louis, { ang: 0.55, dist: 11, up: 0.02, fov: 46, dy: -1.3, shake: 0.05 });
      { const L = ctx.louis.root.position, dl = L.distanceTo(cam.position), vl = L.clone().sub(cam.position).setY(0).normalize();
        ctx.amis.forEach((a) => { const v = a.root.position.clone().sub(cam.position); const d = v.length(); v.setY(0).normalize(); a.root.visible = !(d < dl && v.dot(vl) > 0.9); }); }
  } },
  // « Franchement, ma vie était parfaite. » : sur le balcon au coucher du soleil, bras écartés (contre-plongée)
  { a: 146, b: 151, set: 'A2s', build(ctx) {
      ctx.louis = place(LOUIS('chemise'), V(0.6 * U, 0, -3.2 * U), Math.PI); return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 33 }); const k = ease.out(clamp((t - w(147)) / 0.6));
      ctx.louis.pose({ armL: [0, 0, -1.4 * k], armR: [0, 0, 1.4 * k] }); ctx.louis.head.rotation.x = -0.15 * k;
      face(ctx.louis, 'fier', t, { blinkSeed: 33, look: [0, -10] });
      const h = headOf(ctx.louis);
      camMove(cam, u, { pos: h.clone().add(V(1.8, -3.3, -7.5)), target: h.clone().add(V(0, -0.6, 0)), fov: 54 }, { pos: h.clone().add(V(1.4, -3.1, -6.3)), target: h.clone().add(V(0, -0.5, 0)), fov: 54 }, { t });
  } },
  // « Enfin, c'est ce que je croyais. » : la lumière se refroidit, la télécommande posée clignote seule en violet
  { a: 151, b: 157, set: 'A2n', build(ctx, scene) {
      ctx.r = telecommande(); ctx.r.rotation.x = -Math.PI / 2; ctx.r.rotation.z = 0.4; ctx.r.position.set(-0.5 * U, 0.44 * U, -0.45 * U); scene.add(ctx.r);
      return [];
    }, update(t, { cam, u, ctx }) {
      const b = t > w(154) && t < w(154) + 0.45;
      ctx.r.userData.setEtat(b ? 'violet' : 'off', 1);
      const p = ctx.r.position;
      camMove(cam, u, { pos: p.clone().add(V(1.6, 2.2, 3.0)), target: p, fov: 34 }, { pos: p.clone().add(V(1.1, 1.6, 2.1)), target: p, fov: 34 }, { t, shake: 0.006 });
  } },
  // ---------------------------------------------------------------- CLIP 07
  // « Un jour, ma mère m'a remercié d'avoir passé » : elle le serre dans ses bras
  { a: 157, b: 166, set: 'B2', build(ctx) {
      ctx.mere = place(P('mere'), V(0.5 * U, 0, -0.7 * U), 0.2);
      ctx.louis = place(LOUIS('bureau'), V(0.65 * U, 0, -0.1 * U), Math.PI + 0.2);
      return [ctx.mere, ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.mere, t, { seed: 40 }); hugArms(ctx.mere, 1.05); face(ctx.mere, 'emue', t, { blinkSeed: 40, talk: speaking(t, 157, 165) });
      idle(ctx.louis, t, { seed: 41 }); hugArms(ctx.louis, 0.5); face(ctx.louis, 'gene', t, { blinkSeed: 41 });
      camMove(cam, u, { pos: V(2.6 * U, 1.45 * U, -0.5 * U), target: V(0.57 * U, 1.15 * U, -0.4 * U), fov: 44 }, { pos: V(2.3 * U, 1.42 * U, -0.5 * U), target: V(0.57 * U, 1.15 * U, -0.4 * U), fov: 44 }, { t });
  } },
  // « toute la nuit avec elle quand elle allait mal. » : les deux tasses sur l'étagère
  { a: 166, b: 174, set: 'B2', build(ctx) { return []; }, update(t, { cam, u, set }) {
      const c = set.cams.etagere;
      camMove(cam, u, { pos: c.pos.clone().add(V(0, 0, 1.2)), target: c.target.clone().add(V(-0.5, 0, 0)), fov: 30 }, { pos: c.pos.clone().add(V(0, 0, 0.2)), target: c.target.clone().add(V(-0.5, 0, 0)), fov: 26 }, { t, shake: 0.008 });
  } },
  // « Le problème, c'est que je ne me souvenais absolument » : sourire figé, par-dessus l'épaule de la mère (effet « vertigo »)
  { a: 174, b: 182, set: 'B2', build(ctx) {
      ctx.mere = place(P('mere'), V(0.5 * U, 0, -0.7 * U), 0.2);
      ctx.louis = place(LOUIS('bureau'), V(0.65 * U, 0, -0.1 * U), Math.PI + 0.2);
      return [ctx.mere, ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.mere, t, { seed: 40 }); hugArms(ctx.mere, 1.05); face(ctx.mere, 'emue', t, { blinkSeed: 40 });
      idle(ctx.louis, t, { seed: 41, headAmp: 0.2 }); hugArms(ctx.louis, 0.5); face(ctx.louis, t > w(178) ? 'incredule' : 'gene', t, { blinkSeed: 41, look: [0, 4] });
      // dolly zoom : la caméra recule pendant que le champ se resserre
      const h = headOf(ctx.louis).add(V(0, -0.2, 0)); const d = fwd(ctx.louis).applyAxisAngle(V(0, 1, 0), -0.95);
      const k = ease.inOut(clamp(u)); const dist = lerp(5.0, 9.0, k), fov = 2 * Math.atan(1.6 / dist) * 180 / Math.PI;
      cam.position.copy(h.clone().addScaledVector(d, dist)).add(V(0, 0.3, 0)); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(h);
  } },
  // « pas de cette soirée. » : il cherche dans ses photos : rien ce soir-là
  { a: 182, b: 187, set: 'B2', build(ctx) {
      ctx.louis = place(LOUIS('bureau'), V(0.9 * U, 0, 0.2 * U), Math.PI + 0.5);
      ctx.ph = telephone('photos'); ctx.louis.arms.R.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.35, 0.3); ctx.ph.rotation.set(-1.0, 0, 0);
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 42, arms: 0 }); ctx.louis.pose({ armR: [-1.25, 0.2, -0.2] }); ctx.louis.head.rotation.x = 0.4;
      face(ctx.louis, 'inquiet', t, { blinkSeed: 42, look: [0, 20] });
      ctx.ph.updateMatrixWorld(true); const p = ctx.ph.localToWorld(V(0, 0, 0));
      const n = ctx.ph.localToWorld(V(0, 0, 1)).sub(p).normalize();
      camMove(cam, u, { pos: p.clone().addScaledVector(n, 2.6).add(V(0, 0.6, 0)), target: p, fov: 34 }, { pos: p.clone().addScaledVector(n, 2.0).add(V(0, 0.5, 0)), target: p, fov: 34 }, { t, shake: 0.008 });
  } },
  // ---------------------------------------------------------------- CLIP 08
  // « Puis, une fille m'a embrassé dans la rue. » : elle arrive en courant et l'embrasse sur la joue
  { a: 187, b: 195, set: 'D2', build(ctx) {
      const X = -(4.6 * U);
      ctx.louis = place(LOUIS('bureau'), V(X, 0.15 * U, -3 * U), Math.PI / 2 - 0.3);
      ctx.gf = P('petiteAmie');
      return [ctx.louis, ctx.gf];
    }, update(t, { cam, u, ctx }) {
      const X = -(4.6 * U), tA = w(190);
      const k = clamp((t - w(187)) / (tA - w(187)));
      if (k < 1) walk(ctx.gf, t, { from: V(X + 5.5 * U, 0.15 * U, -2.8 * U), dir: V(-1, 0, 0), speed: (5.5 * U - 1.2) / (tA - w(187)) * 0.98 });
      if (t < w(187)) ctx.gf.root.position.set(X + 5.5 * U, 0.15 * U, -2.8 * U);
      if (k >= 1) { place(ctx.gf, V(X + 1.25, 0.15 * U, -3 * U + 0.2), -Math.PI / 2 + 0.2); hugArms(ctx.gf, 1.05); ctx.gf.head.rotation.y = 0.35; }
      ctx.gf.root.position.y = Math.max(ctx.gf.root.position.y, 0.15 * U);
      face(ctx.gf, k >= 1 ? 'sourire' : 'rire', t, { blinkSeed: 50, extra: k >= 1 && t < w(194) ? { eyeOpen: 0.08 } : {} });
      idle(ctx.louis, t, { seed: 51 }); face(ctx.louis, k >= 1 ? 'choc' : 'neutre', t, { blinkSeed: 51 });
      const c = V(X + 0.6, 3.6, -3 * U);
      camMove(cam, u, { pos: c.clone().add(V(4, 0.2, 13)), target: c, fov: 40 }, { pos: c.clone().add(V(-1.5, 0.1, 11.5)), target: c, fov: 40 }, { t });
  } },
  // « Apparemment, ça faisait 6 mois qu'on était ensemble. » : son fond d'écran, eux deux de dos au coucher du soleil
  { a: 195, b: 203, set: 'D2', build(ctx) {
      const X = -(4.6 * U);
      ctx.gf = place(P('petiteAmie'), V(X + 1.2, 0.15 * U, -3 * U), -Math.PI / 2 + 0.3);
      ctx.ph = telephone('couple'); ctx.gf.arms.R.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.4, 0.3);
      return [ctx.gf];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.gf, t, { seed: 52, arms: 0 }); ctx.gf.pose({ armR: [-1.45, -0.3, -0.25] });
      faceWorld(ctx.ph, V(-1, 0.25, 0.35), V(0, 1, 0));
      face(ctx.gf, 'rire', t, { blinkSeed: 52, talk: true });
      ctx.ph.updateMatrixWorld(true); const p = ctx.ph.localToWorld(V(0, 0, 0)); const n = ctx.ph.localToWorld(V(0, 0, 1)).sub(p).normalize();
      camMove(cam, u, { pos: p.clone().addScaledVector(n, 3.0).add(V(0, 0.4, 0.8)), target: p.clone().add(V(0, 0.3, 0)), fov: 40 }, { pos: p.clone().addScaledVector(n, 2.4).add(V(0, 0.3, 0.6)), target: p.clone().add(V(0, 0.3, 0)), fov: 40 }, { t, shake: 0.01 });
  } },
  // « 6 mois ? » : gros plan, sourcils levés (synchro labiale), elle rit derrière
  { a: 203, b: 205, set: 'D2', build(ctx) {
      const X = -(4.6 * U);
      ctx.louis = place(LOUIS('bureau'), V(X, 0.15 * U, -3 * U), Math.PI / 2 - 0.3);
      ctx.gf = place(P('petiteAmie'), V(X + 1.6, 0.15 * U, -3 * U + 1.6), -Math.PI / 2 - 0.2);
      return [ctx.louis, ctx.gf];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 51 }); face(ctx.louis, 'choc', t, { blinkSeed: 51, talk: speaking(t, 203, 204) });
      idle(ctx.gf, t, { seed: 52 }); face(ctx.gf, 'rire', t, { blinkSeed: 52 });
      closeUp(cam, u, t, ctx.louis, { ang: 0.15, dist: 5.2, fov: 36, k: 0.8 });
  } },
  // ---------------------------------------------------------------- CLIP 09
  // « Au travail, mes collègues m'ont même félicité pour ma promotion. » : applaudissements, ballons, poignée de main
  { a: 205, b: 215, set: 'B5', build(ctx, scene) {
      ctx.louis = place(LOUIS('bureau'), V(2.6 * U, 0, -0.2 * U), Math.PI / 2 - 0.5);
      ctx.chef = place(P('figurant', { seed: 401, type: 'homme' }), V(3.55 * U, 0, 0.15 * U), -Math.PI / 2 - 0.6);
      ctx.col = [0, 1, 2, 3].map((i) => place(P('figurant', { seed: 410 + i, type: ['femme', 'homme', 'femme', 'ado'][i] }), V((1.9 + i * 0.6) * U, 0, (1.7 + (i % 2) * 0.6) * U), Math.PI + 0.3 - i * 0.15));
      const b = ballons(2); b.position.set(4.3 * U, 0, -2.2 * U); scene.add(b);
      return [ctx.louis, ctx.chef, ...ctx.col];
    }, update(t, { cam, u, ctx, set }) {
      set.parts.notes.forEach((n) => { n.visible = true; });
      idle(ctx.louis, t, { seed: 60 }); face(ctx.louis, 'gene', t, { blinkSeed: 60 });
      idle(ctx.chef, t, { seed: 61 }); face(ctx.chef, 'rire', t, { blinkSeed: 61, talk: true });
      const sh = Math.sin(t * 9) * 0.08; ctx.louis.pose({ armR: [-1.3 + sh, 0, -0.15] }); ctx.chef.pose({ armR: [-1.3 - sh, 0, -0.15] });
      ctx.col.forEach((r, i) => { idle(r, t, { seed: 62 + i }); clap(r, t, i); face(r, 'rire', t, { blinkSeed: 62 + i }); });
      camMove(cam, u, { pos: V(4.6 * U, 2.0 * U, -1.9 * U), target: V(2.7 * U, 1.0 * U, 0.5 * U), fov: 54 }, { pos: V(4.5 * U, 1.95 * U, -1.75 * U), target: V(2.7 * U, 1.0 * U, 0.5 * U), fov: 52 }, { t });
  } },
  // « Mais je ne me souvenais pas d'avoir travaillé » : il regarde le tableau sans rien reconnaître
  { a: 215, b: 222, set: 'B5', build(ctx) {
      ctx.louis = place(LOUIS('bureau'), BOARD.clone().add(V(-1.6 * U, 0, 0.2 * U)), Math.PI / 2 + 0.25); return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 60, headAmp: 0.4 }); face(ctx.louis, 'incredule', t, { blinkSeed: 60, look: [-6, -4] });
      closeUp(cam, u, t, ctx.louis, { ang: -0.45, dist: 6, fov: 36, k: 0.82 });
  } },
  // « sur le moindre projet. » : plans serrés sur les post-it
  { a: 222, b: 227, set: 'B5', build(ctx) { return []; }, update(t, { cam, u, set }) {
      set.parts.notes.forEach((n) => { n.visible = true; });
      const B = V(5 * U - 0.06 * U, 1.5 * U, -1.2 * U);
      camMove(cam, u, { pos: B.clone().add(V(-10.0, 0.3, 0.8)), target: B.clone().add(V(0, 0.2, 0)), fov: 50 }, { pos: B.clone().add(V(-8.0, 0.2, 0)), target: B.clone().add(V(0, 0.2, 0)), fov: 46 }, { t, shake: 0.008 });
  } },
  // « Quelque chose n'allait pas. » : il sort la télécommande, faible pulsation violette ; la caméra s'éloigne
  { a: 227, b: 231, set: 'B5', build(ctx) {
      ctx.louis = place(LOUIS('bureau'), BOARD.clone().add(V(-1.8 * U, 0, 0.6 * U)), Math.PI / 2 + 0.9);
      ctx.r = holdRemote(ctx.louis, 'bleu');
      ctx.col = [0, 1, 2].map((i) => place(P('figurant', { seed: 410 + i, type: ['femme', 'homme', 'femme'][i] }), BOARD.clone().add(V(-3.6 * U, 0, -0.6 * U + i * 1.0 * U)), Math.PI / 2));
      return [ctx.louis, ...ctx.col];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 60 }); ctx.louis.pose({ armR: [-1.25, 0.2, -0.2] }); ctx.louis.head.rotation.x = 0.35;
      ctx.r.userData.setEtat('violet', 0.35 + 0.35 * Math.sin(t * 5) ** 2);
      face(ctx.louis, 'inquiet', t, { blinkSeed: 60, look: [0, 18] });
      ctx.col.forEach((r, i) => { idle(r, t, { seed: 70 + i }); face(r, 'rire', t, { blinkSeed: 70 + i, talk: true }); });
      closeUp(cam, u, t, ctx.louis, { ang: 0.2, dist: 5, fov: 38, k: 1.9, dy: -0.8 });
  } },
  // ---------------------------------------------------------------- CLIP 10
  // « Ce soir-là, j'ai découvert une vidéo » : dans sa chambre, la nuit, la lampe de chevet
  { a: 231, b: 237, set: 'A1', build(ctx) {
      ctx.louis = sitOn(LOUIS('maison'), BED_EDGE.clone(), 0, 0.62 * U);
      ctx.ph = telephone('notif'); ctx.louis.arms.R.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.35, 0.3); ctx.ph.rotation.set(-1.0, 0, 0);
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 80, arms: 0 }); ctx.louis.pose({ armR: [-1.2, 0, -0.25] }); ctx.louis.head.rotation.x = 0.4;
      face(ctx.louis, t > w(235) ? 'intrigue' : 'neutre', t, { blinkSeed: 80, look: [0, 20] });
      camMove(cam, u, { pos: V(0.6 * U, 1.3 * U, 1.6 * U), target: V(-0.45 * U, 0.95 * U, -0.3 * U), fov: 46 }, { pos: V(0.45 * U, 1.25 * U, 1.3 * U), target: V(-0.45 * U, 0.95 * U, -0.3 * U), fov: 46 }, { t });
  } },
  // « sur mon téléphone. » / « Une vidéo de moi que je n'avais jamais enregistrée. » : insert du téléphone en plongée
  { a: 237, b: 250, set: 'A1', build(ctx) {
      ctx.louis = sitOn(LOUIS('maison'), BED_EDGE.clone(), 0, 0.62 * U);
      ctx.ph = telephone('notif'); ctx.louis.arms.R.userData.hand.add(ctx.ph); ctx.ph.position.set(0, -0.35, 0.3); ctx.ph.rotation.set(-1.0, 0, 0);
      return [ctx.louis];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 80, arms: 0 }); ctx.louis.pose({ armR: [-1.2, 0, -0.25] });
      if (!ctx.sw && t > w(241)) { ctx.ph.userData.setEcran('video'); ctx.sw = true; }
      ctx.ph.updateMatrixWorld(true); const p = ctx.ph.localToWorld(V(0, 0, 0)); const n = ctx.ph.localToWorld(V(0, 0, 1)).sub(p).normalize();
      camMove(cam, u, { pos: p.clone().addScaledVector(n, 3.0).add(V(0, 0.4, 0)), target: p, fov: 34 }, { pos: p.clone().addScaledVector(n, 1.7).add(V(0, 0.2, 0)), target: p, fov: 34 }, { t, shake: 0.006 });
  } },
  // La vidéo : le double, assis sur ce même lit, regarde l'objectif (« Je sais que tu regarderas cette vidéo. Il faut qu'on parle. »)
  { a: 250, b: 261, set: 'A1', build(ctx, scene) {
      ctx.dbl = sitOn(LOUIS('manteau'), BED_EDGE.clone(), 0, 0.62 * U);
      const r = telecommande(); r.userData.setEtat('bleu', 0.7); r.rotation.x = -Math.PI / 2; r.position.copy(NIGHTSTAND).add(V(-0.1 * U, 0.04 * U, 0.05 * U)); scene.add(r);
      return [ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.dbl, t, { seed: 81, headAmp: 0.3 }); ctx.dbl.pose({ armL: [-0.5, 0, 0.1], armR: [-0.5, 0, -0.1] });
      face(ctx.dbl, 'determine', t, { blinkSeed: 81, talk: speaking(t, 250, 260), look: [0, 0] });
      const h = headOf(ctx.dbl);
      camMove(cam, u, { pos: h.clone().add(V(0.15, 0.2, 5.6)), target: h.clone().add(V(0, -0.6, 0)), fov: 52 }, { pos: h.clone().add(V(0.1, 0.2, 5.3)), target: h.clone().add(V(0, -0.6, 0)), fov: 52 }, { t, shake: 0.03 });
  } },
  // ---------------------------------------------------------------- CLIP 11
  // « Soudain, la porte de ma chambre s'est ouverte. » : silhouette à contre-jour
  { a: 261, b: 269, set: 'A1', build(ctx) {
      ctx.louis = sitOn(LOUIS('maison'), BED_EDGE.clone(), 0.5, 0.62 * U);
      ctx.dbl = place(LOUIS('manteau'), DOOR.clone().add(V(1.3 * U, 0, 0)), -Math.PI / 2);
      return [ctx.louis, ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      const k = ease.inOut(clamp((t - w(262)) / 1.0));
      set.parts.door.rotation.y = k * 1.5; set.parts.hall.intensity = 120 * k;
      ctx.dbl.root.position.x = DOOR.x + lerp(1.3, 0.55, clamp((t - w(266)) / 1.2)) * U;
      idle(ctx.dbl, t, { seed: 82 }); face(ctx.dbl, 'determine', t, { blinkSeed: 82 });
      idle(ctx.louis, t, { seed: 83 }); face(ctx.louis, k > 0.2 ? 'choc' : 'neutre', t, { blinkSeed: 83 }); ctx.louis.head.rotation.y = 0.6 * k;
      camMove(cam, u, { pos: V(-1.5 * U, 1.45 * U, 0.4 * U), target: V(1.6 * U, 1.05 * U, 1.0 * U), fov: 46 }, { pos: V(-1.3 * U, 1.42 * U, 0.5 * U), target: V(1.6 * U, 1.05 * U, 1.0 * U), fov: 44 }, { t });
  } },
  // « Quelqu'un est entré et s'est emparé de ma télécommande. » : il traverse la pièce, prend la télécommande ; Louis recule
  { a: 269, b: 278, set: 'A1', build(ctx, scene) {
      ctx.louis = sitOn(LOUIS('maison'), BED_EDGE.clone(), 0.3, 0.62 * U);
      ctx.dbl = LOUIS('manteau');
      ctx.r = telecommande(); ctx.r.userData.setEtat('off'); scene.add(ctx.r);
      return [ctx.louis, ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      set.parts.door.rotation.y = 1.5; set.parts.hall.intensity = 120;
      const A = DOOR.clone().add(V(0.3 * U, 0, 0)), B = NIGHTSTAND.clone().setY(0).add(V(0.55 * U, 0, 0.7 * U));
      const k = clamp((t - w(269)) / (w(274) - w(269)));
      const p = vlerp(A, B, ease.inOut(k)); ctx.dbl.root.position.copy(p);
      if (k < 1) { walk(ctx.dbl, t, { from: p, dir: B.clone().sub(A), speed: 0, seed: 2 }); ctx.dbl.root.position.copy(p); }
      else { faceTowards(ctx.dbl, NIGHTSTAND.clone().setY(0)); idle(ctx.dbl, t, { seed: 84 }); }
      const grab = t > w(275);
      if (grab && ctx.r.parent !== ctx.dbl.arms.R.userData.hand) { ctx.dbl.arms.R.userData.hand.add(ctx.r); ctx.r.position.set(0, -0.32, 0.36); ctx.r.rotation.set(-Math.PI / 2 + 0.15, 0, 0); ctx.r.scale.setScalar(0.85); }
      if (!grab) { ctx.r.position.copy(NIGHTSTAND).add(V(-0.1 * U, 0.04 * U, 0.05 * U)); ctx.r.rotation.set(-Math.PI / 2, 0, 0.3); }
      if (t > w(274) && !grab) ctx.dbl.pose({ armR: [-1.2, 0, 0] }); else if (grab) ctx.dbl.pose({ armR: [-0.4, 0, 0] });
      face(ctx.dbl, 'determine', t, { blinkSeed: 82 });
      const rec = ease.out(clamp((t - w(271)) / 0.8));
      ctx.louis.root.position.z = BED_EDGE.z - rec * 0.6 * U; ctx.louis.pose({ armL: [-0.9 * rec, 0, -0.3], armR: [-0.9 * rec, 0, 0.3] });
      face(ctx.louis, 'choc', t, { blinkSeed: 83 }); faceTowards(ctx.louis, ctx.dbl.root.position);
      const c = vlerp(A, B, ease.inOut(k)).add(V(0, 3.2, 0));
      camMove(cam, u, { pos: V(0.2 * U, 1.6 * U, 2.6 * U), target: c, fov: 50 }, { pos: V(-0.2 * U, 1.6 * U, 2.6 * U), target: c, fov: 50 }, { t, shake: 0.02 });
  } },
  // « Quand il s'est retourné, j'ai cru devenir fou. » : la télécommande s'allume sous son menton, visage dans l'ombre
  { a: 278, b: 286, set: 'A1', build(ctx) {
      ctx.dbl = place(LOUIS('manteau'), NIGHTSTAND.clone().setY(0).add(V(0.55 * U, 0, 0.7 * U)), Math.PI + 0.6);
      ctx.r = holdRemote(ctx.dbl, 'off');
      return [ctx.dbl];
    }, update(t, { cam, u, ctx, set }) {
      set.parts.lamp.children.forEach((o) => { if (o.isLight) o.intensity *= 1; });
      const turn = ease.inOut(clamp((t - w(279)) / 1.4));
      ctx.dbl.root.rotation.y = Math.PI + 0.6 - turn * (Math.PI + 0.3);
      idle(ctx.dbl, t, { seed: 84 }); ctx.dbl.pose({ armR: [-1.6, 0, -0.2] });
      ctx.r.userData.setEtat(turn > 0.3 ? 'violet' : 'bleu', clamp((t - w(278)) / 0.6));
      face(ctx.dbl, 'determine', t, { blinkSeed: 84 });
      const h = headOf(ctx.dbl);
      camMove(cam, u, { pos: h.clone().add(V(0.8, -0.8, 7.2)), target: h.clone().add(V(0, -0.8, 0)), fov: 40 }, { pos: h.clone().add(V(0.6, -0.8, 6.0)), target: h.clone().add(V(0, -0.7, 0)), fov: 40 }, { t, shake: 0.015 });
  } },
  // « Il avait mon visage. » : révélation par-dessus l'épaule de Louis
  { a: 286, b: 290, set: 'A1', build(ctx) {
      ctx.louis = place(LOUIS('maison'), V(-0.6 * U, 0, 0.8 * U), Math.PI / 2);
      ctx.dbl = place(LOUIS('manteau'), V(0.6 * U, 0, 0.8 * U), -Math.PI / 2);
      ctx.r = holdRemote(ctx.dbl, 'violet');
      return [ctx.louis, ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.louis, t, { seed: 85 }); idle(ctx.dbl, t, { seed: 86 }); ctx.dbl.pose({ armR: [-1.4, 0, -0.2] });
      ctx.r.userData.setEtat('violet', 1);
      face(ctx.louis, 'choc', t, { blinkSeed: 85 }); face(ctx.dbl, 'determine', t, { blinkSeed: 86 });
      const hl = headOf(ctx.louis), hd = headOf(ctx.dbl);
      camMove(cam, u, { pos: hl.clone().add(V(-3.0, 0.8, -6.5)), target: hd.clone().add(V(0, -0.3, 0)), fov: 32 }, { pos: hl.clone().add(V(-2.6, 0.7, -5.8)), target: hd.clone().add(V(0, -0.3, 0)), fov: 28 }, { t, shake: 0.01 });
  } },
  // ---------------------------------------------------------------- CLIP 12 (synchro labiale)
  // Louis : « Mais, t'es qui toi ? » — gauche, légère plongée, il recule
  { a: 290, b: 294, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.louis, 'choc', t, { blinkSeed: 85, talk: speaking(t, 290, 293) });
      o.ctx.louis.root.position.x = -0.6 * U - ease.out(clamp((t - w(290)) / 1.5)) * 0.4 * U;
      closeUp(o.cam, o.u, t, o.ctx.louis, { ang: -0.55, dist: 6, up: 0.18, fov: 36 });
  } },
  // Le double : « Chaque fois que tu accélérais ta vie, quelqu'un devait continuer à la vivre. » — contre-plongée
  { a: 294, b: 307, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'triste', t, { blinkSeed: 86, talk: speaking(t, 294, 306), extra: { tears: 0 } });
      closeUp(o.cam, o.u, t, o.ctx.dbl, { ang: 0.5, dist: 6.2, up: -0.12, fov: 36 });
  } },
  // Louis : « Quoi ? »
  { a: 307, b: 308, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.louis, 'incredule', t, { blinkSeed: 85, talk: speaking(t, 307, 307) });
      closeUp(o.cam, o.u, t, o.ctx.louis, { ang: -0.55, dist: 5.2, up: 0.18, fov: 36 });
  } },
  // ---------------------------------------------------------------- CLIP 13
  // « Au début, on partageait le même corps. » : de profil, comme dans un miroir (dédoublement : effet de montage)
  { a: 308, b: 315, set: 'A1', build(ctx) { return confront(ctx, 0.95); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'determine', t, { blinkSeed: 86, talk: speaking(t, 308, 314) }); face(o.ctx.louis, 'choc', t, { blinkSeed: 85 });
      const c = V(0, 3.9, 0.8 * U);
      camMove(o.cam, o.u, { pos: c.clone().add(V(0, 0.3, 17)), target: c, fov: 40 }, { pos: c.clone().add(V(0, 0.3, 15.5)), target: c, fov: 40 }, { t });
  } },
  // « Mais à force de m'abandonner tes journées, » : lent travelling avant sur le plan à deux
  { a: 315, b: 322, set: 'A1', build(ctx) { return confront(ctx, 0.95); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'determine', t, { blinkSeed: 86, talk: speaking(t, 315, 321) }); face(o.ctx.louis, 'choc', t, { blinkSeed: 85 });
      const c = V(0.3, 3.9, 0.8 * U);
      camMove(o.cam, o.u, { pos: c.clone().add(V(-2.5, 0.3, 16)), target: c, fov: 40 }, { pos: c.clone().add(V(-1.5, 0.2, 13)), target: c, fov: 40 }, { t });
  } },
  // « tu as fini par créer une autre version de toi-même. » : gros plan du double
  { a: 322, b: 333, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'determine', t, { blinkSeed: 86, talk: speaking(t, 322, 332) });
      closeUp(o.cam, o.u, t, o.ctx.dbl, { ang: 0.4, dist: 6, up: -0.08, fov: 34, k: 0.8 });
  } },
  // ---------------------------------------------------------------- CLIP 14 (souvenirs, vitesse normale, lumière dorée)
  // « J'ai passé tes examens. » : on voit enfin son visage concentré
  { a: 333, b: 337, set: 'B3e', build(ctx, scene) { golden(scene); ctx.dbl = exSeat(LOUIS('varsity'), 2, 2); return [ctx.dbl, ...examStudents(ctx)]; }, update(t, { cam, u, ctx }) {
      writing(ctx.dbl, t, 4); ctx.dbl.head.rotation.x = 0.3; face(ctx.dbl, 'determine', t, { blinkSeed: 5, look: [0, 16] });
      ctx.st.forEach((r, i) => { writing(r, t + i, 3); r.head.rotation.x = 0.3; face(r, 'neutre', t, { blinkSeed: i }); });
      closeUp(cam, u, t, ctx.dbl, { ang: 0.25, dist: 7, up: -0.02, fov: 38, dy: -0.6 });
  } },
  // « J'ai travaillé pour ton appartement. » : il porte les cartons
  { a: 337, b: 342, set: 'A2v', build(ctx, scene) { golden(scene); ctx.dbl = LOUIS('chemise'); ctx.box = coffretBox(); return [ctx.dbl]; }, update(t, { cam, u, ctx }) {
      if (!ctx.box.parent) ctx.dbl.root.parent.add(ctx.box);
      walk(ctx.dbl, t - w(337), { from: V(-1.6 * U, 0, 0.6 * U), dir: V(1, 0, -0.25), speed: 1.6, seed: 1 });
      carry(ctx.dbl, 1.15); between(ctx.box, ctx.dbl, -0.3); face(ctx.dbl, 'sourire', t, { blinkSeed: 8 });
      closeUp(cam, u, t, ctx.dbl, { ang: 0.5, dist: 9, up: 0.05, fov: 42, dy: -0.8 });
  } },
  // « J'ai rencontré celle qu'on aime. » : ils se regardent en ramassant les livres
  { a: 342, b: 347, set: 'D2', build(ctx, scene) {
      golden(scene); const X = -(4.6 * U);
      ctx.gf = place(P('petiteAmie'), V(X + 0.6 * U, 0.15 * U, -5.6 * U), -Math.PI / 2 + 0.2);
      ctx.dbl = place(LOUIS('chemise'), V(X - 0.5 * U, 0.15 * U, -5.6 * U), Math.PI / 2 - 0.2);
      ctx.bk = livres(3, 1); ctx.bk.position.set(X + 0.05 * U, 0.15 * U + 1.6, -5.6 * U); scene.add(ctx.bk);
      return [ctx.gf, ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.gf, t, { seed: 25 }); idle(ctx.dbl, t, { seed: 24 });
      ctx.gf.pose({ armL: [-1.1, 0, 0.2] }); ctx.dbl.pose({ armR: [-1.1, 0, -0.2] });
      face(ctx.gf, 'sourire', t, { blinkSeed: 25 }); face(ctx.dbl, 'sourire', t, { blinkSeed: 24 });
      const c = V(-(4.6 * U) + 0.2, 4.0, -5.6 * U);
      camMove(cam, u, { pos: c.clone().add(V(0.6, 0, 12)), target: c, fov: 38 }, { pos: c.clone().add(V(0.4, 0, 10.5)), target: c, fov: 38 }, { t });
  } },
  // « J'étais là quand maman avait besoin de nous. » : la nuit, il tient la main de sa mère
  { a: 347, b: 355, set: 'B2n', build(ctx, scene) {
      golden(scene);
      ctx.mere = sitOn(P('mere'), KCH(-0.45, -0.75), 0, SEAT);
      ctx.dbl = sitOn(LOUIS('bureau'), KCH(-0.45, 0.75), Math.PI, SEAT);
      return [ctx.mere, ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.mere, t, { seed: 13 }); idle(ctx.dbl, t, { seed: 14 });
      ctx.mere.pose({ armR: [-1.15, 0, -0.1], armL: [-1.1, 0, 0.1] }); ctx.dbl.pose({ armR: [-1.3, 0, 0.12], armL: [-1.1, 0, 0.1] });
      face(ctx.mere, 'emue', t, { blinkSeed: 13 }); face(ctx.dbl, 'emue', t, { blinkSeed: 14, extra: { tears: 0 } });
      camMove(cam, u, { pos: V(2.6 * U, 1.6 * U, 0.6 * U), target: V(-0.85 * U, 0.9 * U, 0.6 * U), fov: 54 }, { pos: V(2.3 * U, 1.55 * U, 0.6 * U), target: V(-0.85 * U, 0.9 * U, 0.6 * U), fov: 52 }, { t });
  } },
  // « Tous ces moments que tu trouvais inutiles, » : retour dans la chambre
  { a: 355, b: 362, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'triste', t, { blinkSeed: 86, talk: speaking(t, 355, 361), extra: { tears: 0 } });
      closeUp(o.cam, o.u, t, o.ctx.dbl, { ang: 0.45, dist: 6, up: -0.08, fov: 34 });
  } },
  // « ce sont mes souvenirs. » : très gros plan, les yeux brillants
  { a: 362, b: 366, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'emue', t, { blinkSeed: 86, talk: speaking(t, 362, 365) });
      closeUp(o.cam, o.u, t, o.ctx.dbl, { ang: 0.3, dist: 4.2, up: -0.05, fov: 32, k: 0.85, dy: -0.15 });
  } },
  // ---------------------------------------------------------------- CLIP 15
  // Louis : « Rends-moi ma télécommande ! Mais c'est ma vie ! » — il se jette en avant, le double recule
  { a: 366, b: 374, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      const { ctx } = o; confrontIdle(t, ctx);
      const k = ease.out(clamp((t - w(366)) / 0.5));
      ctx.louis.root.position.x = -0.6 * U + k * 0.55 * U; ctx.louis.pose({ armR: [-1.5 * k, 0, 0.1] });
      ctx.dbl.root.position.x = 0.6 * U + k * 0.3 * U; ctx.dbl.pose({ armR: [-0.3, 0, -0.5 * k] });
      face(ctx.louis, 'grimace', t, { blinkSeed: 85, talk: speaking(t, 366, 373) }); face(ctx.dbl, 'determine', t, { blinkSeed: 86 });
      const c = V(0.1 * U, 3.9, 0.8 * U);
      camMove(o.cam, o.u, { pos: c.clone().add(V(0.5, 0.5, 16)), target: c, fov: 44 }, { pos: c.clone().add(V(0.3, 0.4, 14)), target: c, fov: 44 }, { t, shake: 0.04 });
  } },
  // Le double : « Non. C'est celle que tu m'as laissée. » — voix froide
  { a: 374, b: 381, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      confrontIdle(t, o.ctx); face(o.ctx.dbl, 'determine', t, { blinkSeed: 86, talk: speaking(t, 374, 380) });
      closeUp(o.cam, o.u, t, o.ctx.dbl, { ang: 0.35, dist: 4.8, up: -0.1, fov: 34 });
  } },
  // « Tu voulais seulement les meilleurs moments. Mais c'est moi qui les ai construits. » — par-dessus l'épaule du double, Louis à genoux
  { a: 381, b: 394, set: 'A1', build(ctx) { return confront(ctx); }, update(t, o) {
      const { ctx } = o; confrontIdle(t, ctx);
      const kn = ease.inOut(clamp((t - w(382)) / 0.8));
      ctx.louis.pose({ legL: [Math.PI / 2 * kn, 0, 0], legR: [Math.PI / 2 * kn, 0, 0], armL: [-0.4, 0, -0.2], armR: [-0.4, 0, 0.2] });
      ctx.louis.root.position.y = -kn * (ctx.louis.dims.legH - ctx.louis.dims.legD / 2);
      ctx.louis.head.rotation.x = -0.3 * kn;
      face(ctx.louis, 'triste', t, { blinkSeed: 85 }); face(ctx.dbl, 'determine', t, { blinkSeed: 86, talk: speaking(t, 381, 393) });
      const hd = headOf(ctx.dbl), hl = headOf(ctx.louis);
      camMove(o.cam, o.u, { pos: hd.clone().add(V(2.2, 1.0, -2.6)), target: hl, fov: 40 }, { pos: hd.clone().add(V(1.8, 1.1, -2.2)), target: hl, fov: 38 }, { t });
  } },
  // « Maintenant, c'est à mon tour de choisir. » — le pouce sur ▶▶ (même insert qu'au clip 02, dans l'autre main), appui, écran noir
  { a: 394, b: 'fin', set: 'A1', build(ctx) {
      ctx.dbl = place(LOUIS('manteau'), V(0.6 * U, 0, 0.8 * U), -Math.PI / 2);
      ctx.r = telecommande(); ctx.r.userData.setEtat('bleu'); ctx.r.position.set(0, -0.32, 0.36); ctx.r.scale.setScalar(0.85); ctx.dbl.arms.L.userData.hand.add(ctx.r); ctx.r.userData.yaw = -Math.PI / 2;
      return [ctx.dbl];
    }, update(t, { cam, u, ctx }) {
      idle(ctx.dbl, t, { seed: 86, arms: 0 }); ctx.dbl.pose({ armL: [-0.9, 0, 0.15] });
      ctx.r.userData.setEtat(t > PRESS_FIN ? 'violet' : 'bleu', 1);
      remoteInsert(cam, u, t, ctx.r, { side: -0.35 });
  } },
];
export const PRESS_FIN = WORDS[400].e + 0.25;
// Confrontation : Louis à gauche (t-shirt gris, lampe chaude), le double à droite (manteau, lueur froide)
function confront(ctx, gap = 1.2) {
  ctx.louis = place(LOUIS('maison'), V(-0.5 * gap * U, 0, 0.8 * U), Math.PI / 2);
  ctx.dbl = place(LOUIS('manteau'), V(0.5 * gap * U, 0, 0.8 * U), -Math.PI / 2);
  ctx.r = holdRemote(ctx.dbl, 'bleu');
  return [ctx.louis, ctx.dbl];
}
function confrontIdle(t, ctx) {
  idle(ctx.louis, t, { seed: 85 }); idle(ctx.dbl, t, { seed: 86, headAmp: 0.4 });
  ctx.dbl.pose({ armR: [-0.85, 0, -0.25] });
  ctx.r.userData.setEtat('bleu', 0.8 + 0.2 * Math.sin(t * 3));
}
// Carton de déménagement (porté à deux mains).
function coffretBox() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: '#c49a64', roughness: 0.9 })));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: '#d8c8a8', roughness: 0.6 })));
  g.children.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  return g;
}
function cheerUp(rig, t, s) { rig.pose({ armL: [-2.6 + Math.sin(t * 5 + s) * 0.2, 0, -0.3], armR: [-2.6 + Math.cos(t * 5 + s) * 0.2, 0, 0.3] }); }
function clap(rig, t, s) { const k = Math.abs(Math.sin(t * 7 + s)); rig.pose({ armL: [-1.3, 0, 0.25 + 0.3 * k], armR: [-1.3, 0, -0.25 - 0.3 * k] }); }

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
  { a: 57, b: 63, set: 'B1', build(ctx) {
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
  ...MORE,
];
for (const s of SHOTS) { s.t0 = s.a === 0 ? 0 : w(s.a); s.t1 = s.b === 'fin' ? DURATION : w(s.b); }
