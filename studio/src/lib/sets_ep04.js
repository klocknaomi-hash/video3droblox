// Décors de l'épisode 04 « L'élève en trop ». Même contrat : { group, light(scene, renderer), cams, spots, parts }.
//   S1 la classe · S1f la classe froide (à partir de « 5 minutes ») · S2 la classe n° 2 (boucle) · S3 le couloir
// Repères : tableau au fond (z négatif), élèves tournés vers lui ; la photo de classe est au mur derrière eux (z positif).
// Une seule chaise ROUGE, sans table, hors des rangées : celle de Sacha.
import * as THREE from 'three';
import { rbox, mesh, std, SILVER, GOLD } from './body.js';
import { skyTexture } from './surfaces.js';
import { rng, canvas } from './textures.js';
import { U, windowUnit } from './sets.js';
import { interiorLight, room, seat, table, camsOf, spotsOf, skylinePlane, fabricM } from './sets_ep02.js';
import photoUrl from '../assets/photo_classe.jpg';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const canvasTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Photo de classe : rendue une fois avec les vrais personnages (photo.html), 24 élèves, sans Sacha.
const photoImg = new Image(); photoImg.src = photoUrl;
export const photoPrete = photoImg.decode().catch(() => {});
const photoTexture = () => canvasTex(photoImg);

// Les 24 prénoms de la classe (étiquettes). Sacha n'y est pas.
export const PRENOMS = ['Inès', 'Tom', 'Malo', 'Jade', 'Basile', 'Léa', 'Hugo', 'Nora', 'Axel', 'Lou', 'Sami', 'Zoé', 'Adam', 'Mila', 'Eliott', 'Rose', 'Ilyes', 'Alma', 'Paul', 'Anna', 'Noam', 'Eva', 'Théo', 'Lina'];

function etiquette(txt, { w = 0.3, h = 0.1, bg = '#fffdf4', fg = '#2b3a5c', bord = '#f4c842' } = {}) {
  const c = canvas(300, 100), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 300, 100); x.fillStyle = bord; x.fillRect(0, 0, 300, 10); x.fillRect(0, 90, 300, 10);
  x.fillStyle = fg; x.font = 'bold 56px "Trebuchet MS", "DejaVu Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 150, 53);
  const m = new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.8, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(w * U, h * U), m);
}

// Dessin d'enfant abstrait (maison, soleil, fleurs), varié par graine.
function dessinEnfant(seed, w = 0.42, h = 0.32) {
  const c = canvas(256, 196), x = c.getContext('2d'), r = rng(seed * 5 + 2); r();
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 256, 196); x.lineWidth = 6; x.lineCap = 'round';
  x.fillStyle = '#8fc86a'; x.fillRect(0, 156, 256, 40);
  x.fillStyle = '#f7c62f'; x.beginPath(); x.arc(212, 40, 24, 0, 7); x.fill();
  const hx = 40 + r() * 60; x.fillStyle = ['#e89ab8', '#7ab6ea', '#f2a65a', '#b39ae0'][seed % 4]; x.fillRect(hx, 96, 80, 66);
  x.fillStyle = '#6a4a78'; x.beginPath(); x.moveTo(hx - 10, 98); x.lineTo(hx + 40, 56); x.lineTo(hx + 90, 98); x.fill();
  x.strokeStyle = '#33415c'; for (let i = 0; i < 2; i++) { const px = 160 + i * 38; x.beginPath(); x.arc(px, 108, 11, 0, 7); x.moveTo(px, 119); x.lineTo(px, 146); x.moveTo(px - 14, 128); x.lineTo(px + 14, 128); x.moveTo(px, 146); x.lineTo(px - 10, 164); x.moveTo(px, 146); x.lineTo(px + 10, 164); x.stroke(); }
  return new THREE.Mesh(new THREE.PlaneGeometry(w * U, h * U), new THREE.MeshStandardMaterial({ map: canvasTex(c), roughness: 0.9, transparent: true }));
}

// Horloge : parts.horloge.set(minutes depuis 10 h). La sonnerie est à 10 h 30 (repère rouge).
export function horloge(r = 0.34) {
  const g = new THREE.Group(), noir = std('#1a1a1c', { roughness: 0.5 });
  g.add(mesh(new THREE.CylinderGeometry(r * U, r * U, 0.05 * U, 48), std('#fbf9f3', { roughness: 0.6 }), { rot: [Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.TorusGeometry(r * U, 0.028 * U, 12, 56), noir));
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, gros = i % 5 === 0; g.add(mesh(rbox((gros ? 0.02 : 0.007) * U, (gros ? 0.06 : 0.03) * U, 0.008 * U, 0.003 * U), i === 30 ? std('#d8322a') : noir, { pos: [Math.sin(a) * r * 0.84 * U, Math.cos(a) * r * 0.84 * U, 0.028 * U], rot: [0, 0, -a], shadow: false })); }
  const main = (l, e, c, z) => { const p = new THREE.Group(); p.position.z = z * U; g.add(p); p.add(mesh(rbox(e * U, l * U, 0.01 * U, 0.004 * U), std(c), { pos: [0, l * U * 0.42, 0] })); return p; };
  const hh = main(r * 0.52, 0.03, '#1a1a1c', 0.036), mm = main(r * 0.8, 0.02, '#1a1a1c', 0.046), ss = main(r * 0.86, 0.008, '#d8322a', 0.056);
  g.add(mesh(new THREE.SphereGeometry(0.022 * U, 16, 10), std('#d8322a'), { pos: [0, 0, 0.056 * U] }));
  const set = (min, sec = 0) => { const m = min + sec / 60; mm.rotation.z = -(m / 60) * Math.PI * 2; hh.rotation.z = -((10 + m / 60) / 12) * Math.PI * 2; ss.rotation.z = -(sec / 60) * Math.PI * 2; };
  set(20); return { group: g, set };
}

// Sonnerie d'école : cloche rouge sombre, timbre métal. set(k) la fait vibrer.
function sonnerie() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.2 * U, 0.26 * U, 0.08 * U, 0.02 * U), std('#c9ccd2', { roughness: 0.5 }), { pos: [0, -0.1 * U, 0.03 * U] }));
  const cl = mesh(new THREE.SphereGeometry(0.15 * U, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), SILVER(), { pos: [0, 0.08 * U, 0.05 * U], rot: [Math.PI / 2, 0, 0], scale: [1, 0.62, 1] }); g.add(cl);
  g.add(mesh(new THREE.SphereGeometry(0.03 * U, 14, 10), GOLD(), { pos: [0, 0.08 * U, 0.15 * U] }));
  return { group: g, set: (k) => { cl.position.x = 0.012 * U * k; cl.rotation.z = 0.06 * k; } };
}

// Porte d'école : vitre haute, poignée, serrure avec sa clé. parts : ouvrir(k 0..1), cle(k 0..1).
function porteEcole(c = '#4f8f86') {
  const g = new THREE.Group(), W = 1.0 * U, H = 2.15 * U;
  const cadre = std('#e9e4d8', { roughness: 0.6 });
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.1 * U, H + 0.1 * U, 0.16 * U, 0.02 * U), cadre, { pos: [sx * (W / 2 + 0.05 * U), H / 2, 0] }));
  g.add(mesh(rbox(W + 0.2 * U, 0.1 * U, 0.16 * U, 0.02 * U), cadre, { pos: [0, H + 0.05 * U, 0] }));
  const piv = new THREE.Group(); piv.position.x = -W / 2; g.add(piv);
  const pm = std(c, { roughness: 0.55 });
  piv.add(mesh(rbox(W, H * 0.58, 0.06 * U, 0.015 * U), pm, { pos: [W / 2, H * 0.29, 0] }));
  piv.add(mesh(rbox(W, H * 0.08, 0.06 * U, 0.015 * U), pm, { pos: [W / 2, H * 0.96, 0] }));
  for (const x of [0.12, 0.88]) piv.add(mesh(rbox(W * 0.25, H * 0.36, 0.06 * U, 0.015 * U), pm, { pos: [W * x, H * 0.75, 0] }));
  piv.add(mesh(new THREE.PlaneGeometry(W * 0.54, H * 0.36), std('#2a3a44', { roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide }), { pos: [W / 2, H * 0.75, 0], shadow: false }));
  const pl = new THREE.Group(); pl.position.set(W * 0.9, H * 0.46, 0.035 * U); piv.add(pl);
  pl.add(mesh(rbox(0.08 * U, 0.3 * U, 0.015 * U, 0.008 * U), SILVER(), { pos: [0, -0.04 * U, 0] }));
  pl.add(mesh(rbox(0.17 * U, 0.03 * U, 0.03 * U, 0.012 * U), SILVER(), { pos: [-0.06 * U, 0.05 * U, 0.05 * U] }));
  pl.add(mesh(new THREE.CylinderGeometry(0.018 * U, 0.018 * U, 0.06 * U, 12), SILVER(), { pos: [0, 0.05 * U, 0.025 * U], rot: [Math.PI / 2, 0, 0] }));
  const cle = new THREE.Group(); cle.position.set(0, -0.09 * U, 0.01 * U); pl.add(cle);
  cle.add(mesh(new THREE.CylinderGeometry(0.01 * U, 0.01 * U, 0.09 * U, 10), GOLD(), { pos: [0, 0, 0.045 * U], rot: [Math.PI / 2, 0, 0] }));
  cle.add(mesh(new THREE.TorusGeometry(0.032 * U, 0.009 * U, 10, 24), GOLD(), { pos: [0, 0, 0.12 * U], rot: [0, Math.PI / 2, 0] }));
  return { group: g, ouvrir: (k) => { piv.rotation.y = 1.75 * k; }, cle: (k) => { cle.rotation.z = -Math.PI * 0.5 * k; }, clef: cle };
}

function manteau(c, seed = 1) {
  const g = new THREE.Group(), m = fabricM(c), r = rng(seed); r();
  g.add(mesh(rbox(0.26 * U, 0.5 * U, 0.13 * U, 0.05 * U), m, { pos: [0, -0.3 * U, 0.05 * U], rot: [0, 0, (r() - 0.5) * 0.08] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.09 * U, 0.42 * U, 0.11 * U, 0.04 * U), m, { pos: [sx * 0.16 * U, -0.3 * U, 0.05 * U], rot: [0, 0, sx * 0.1] }));
  g.add(mesh(new THREE.TorusGeometry(0.08 * U, 0.03 * U, 8, 20), m, { pos: [0, -0.05 * U, 0.07 * U], rot: [1.1, 0, 0] }));
  return g;
}

export function cartable(c = '#3a8ae8') {
  const g = new THREE.Group(), m = std(c, { roughness: 0.65 });
  g.add(mesh(rbox(0.38 * U, 0.32 * U, 0.16 * U, 0.05 * U), m, { pos: [0, 0.17 * U, 0] }));
  g.add(mesh(rbox(0.39 * U, 0.2 * U, 0.03 * U, 0.02 * U), std(new THREE.Color(c).multiplyScalar(0.75), { roughness: 0.6 }), { pos: [0, 0.24 * U, 0.085 * U] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.045 * U, 0.07 * U, 0.02 * U, 0.008 * U), GOLD(), { pos: [sx * 0.1 * U, 0.14 * U, 0.1 * U] }));
  g.add(mesh(new THREE.TorusGeometry(0.06 * U, 0.014 * U, 8, 20, Math.PI), std('#2a2a30'), { pos: [0, 0.32 * U, 0] }));
  return g;
}

// ================================================================== S1 / S2 — la classe
const COLS = 4, RANGS = 6, PX = 1.45, PZ = 1.3, W = 7.4, D = 12, H = 3.1;
export const places = () => { // 24 places : repère de la chaise, élève tourné vers le tableau (rotation.y = π)
  const o = []; for (let r = 0; r < RANGS; r++) for (let c = 0; c < COLS; c++) o.push([(c - (COLS - 1) / 2) * PX, 0.44, -D / 2 + 3.4 + r * PZ]); return o;
};
const PLACE_SACHA = [0, 0.44, -D / 2 + 3.4 + RANGS * PZ + 0.15];

export function classe({ mode = 'jour', variante = 1 } = {}) {
  const g = new THREE.Group(), v2 = variante === 2, froid = mode === 'froid';
  const C = v2 ? { mur: '#f3e3c8', fond: '#e8c48e', sol: '#b98c5e', chaise: '#3f9a78', bois: '#dcb884', porte: '#a8623e' }
    : { mur: '#dfe9ec', fond: '#b9d4d8', sol: '#c0a27c', chaise: '#3577c4', bois: '#e2c79c', porte: '#4f8f86' };
  room(g, { W: W * U, D: D * U, H: H * U, wall: C.mur, floor: C.sol, accent: C.fond, front: true });
  // tableau vert + date et exercice du jour
  const bc = canvas(1024, 400), x = bc.getContext('2d'); x.fillStyle = '#2c5242'; x.fillRect(0, 0, 1024, 400);
  const rb = rng(4); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${rb() * 0.035})`; x.beginPath(); x.ellipse(rb() * 1024, rb() * 400, 60 + rb() * 120, 14 + rb() * 20, rb() * 3, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = 'italic 54px "DejaVu Serif", Georgia, serif'; x.fillText(v2 ? 'Mardi 14 octobre' : 'Lundi 13 octobre', 60, 86);
  x.font = '46px "DejaVu Sans", sans-serif'; x.fillText(v2 ? '7 × 8 = 56' : '6 × 4 = 24', 60, 190); x.fillText(v2 ? '9 × 6 = 54' : '24 + 1 = ?', 60, 270);
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(60, 104); x.lineTo(500, 104); x.stroke(); x.strokeRect(690, 130, 150, 150); x.beginPath(); x.moveTo(690, 280); x.lineTo(840, 130); x.stroke();
  const zF = -D / 2 * U;
  g.add(mesh(rbox(3.9 * U, 1.55 * U, 0.06 * U, 0.02 * U), std('#c79a62', { roughness: 0.5 }), { pos: [0, 1.75 * U, zF + 0.04 * U] }));
  g.add(mesh(new THREE.PlaneGeometry(3.7 * U, 1.4 * U), std('#ffffff', { map: canvasTex(bc), roughness: 0.95 }), { pos: [0, 1.75 * U, zF + 0.075 * U], shadow: false }));
  g.add(mesh(rbox(3.7 * U, 0.03 * U, 0.1 * U, 0.01 * U), std('#c79a62'), { pos: [0, 0.99 * U, zF + 0.1 * U] }));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.CylinderGeometry(0.012 * U, 0.012 * U, 0.09 * U, 10), std(['#ffffff', '#f7d36a', '#ffffff', '#9ad0f0'][i]), { pos: [(-0.9 + i * 0.16) * U, 1.02 * U, zF + 0.12 * U], rot: [0, 0.3 * i, Math.PI / 2] }));
  // horloge et sonnerie
  const hor = horloge(); hor.group.position.set(2.75 * U, 2.35 * U, zF + 0.05 * U); g.add(hor.group);
  const son = sonnerie(); son.group.position.set(-2.75 * U, 2.45 * U, zF + 0.02 * U); g.add(son.group);
  // bureau de la maîtresse (à gauche du tableau)
  const bur = table(1.5 * U, 0.7 * U, { top: C.bois, leg: '#6a4a34' }); bur.position.set(-2.3 * U, 0, zF + 1.35 * U); g.add(bur);
  bur.add(mesh(rbox(1.4 * U, 0.5 * U, 0.04 * U, 0.01 * U), std(C.bois, { roughness: 0.5 }), { pos: [0, 0.48 * U, 0.3 * U] }));
  bur.add(mesh(rbox(0.3 * U, 0.1 * U, 0.22 * U, 0.015 * U), std('#5a4a78'), { pos: [-0.4 * U, 0.83 * U, 0], rot: [0, 0.2, 0] }));
  bur.add(mesh(new THREE.SphereGeometry(0.06 * U, 20, 14), std('#6aa84a', { roughness: 0.35 }), { pos: [0.5 * U, 0.83 * U, 0.05 * U] }));
  // 24 tables et chaises de même couleur
  const P = places(), rc = rng(8);
  P.forEach(([px, , pz], i) => {
    const t = table(0.95 * U, 0.55 * U, { h: 0.7, top: C.bois, leg: '#8a9098' }); t.position.set(px * U, 0, (pz - 0.62) * U); g.add(t);
    const s = seat({ color: C.chaise, wood: '#8a9098', h: 0.44 }); s.position.set(px * U, 0, pz * U); s.rotation.y = Math.PI; g.add(s);
    if (rc() > 0.25) t.add(mesh(rbox(0.3 * U, 0.02 * U, 0.22 * U, 0.006 * U), std(['#7ab6ea', '#f4c842', '#9ad0a0', '#c8a8e8'][i % 4]), { pos: [(rc() - 0.5) * 0.35 * U, 0.735 * U, 0], rot: [0, (rc() - 0.5) * 0.5, 0] }));
    if (rc() > 0.4) t.add(mesh(rbox(0.2 * U, 0.05 * U, 0.07 * U, 0.025 * U), std(['#e89ab8', '#2fb3a0', '#5a6a8a'][i % 3]), { pos: [0.3 * U, 0.75 * U, -0.12 * U], rot: [0, 0.3, 0] }));
    const ca = cartable(['#3a8ae8', '#8a5cc8', '#2fa36a', '#f4a43a', '#5a6a8a'][i % 5]); ca.position.set((px + 0.42) * U, 0, (pz - 0.2) * U); ca.rotation.y = 1.4; ca.scale.setScalar(0.85); g.add(ca);
  });
  const rouge = seat({ color: '#d8322a', wood: '#8a9098', h: 0.44 }); rouge.position.set(PLACE_SACHA[0] * U, 0, PLACE_SACHA[2] * U); rouge.rotation.y = Math.PI; g.add(rouge); // SANS table
  // fenêtres (gauche) : cour ensoleillée ; froid : ciel gris
  const jour = froid ? ['#8a97a6', '#a9b4bf', '#c0c6cb'] : ['#8cc4f0', '#d4eafa', '#fff0d4'];
  const sk = canvas(8, 128), sx = sk.getContext('2d'), gr = sx.createLinearGradient(0, 0, 0, 128); jour.forEach((c, i) => gr.addColorStop(i / 2, c)); sx.fillStyle = gr; sx.fillRect(0, 0, 8, 128);
  for (let k = 0; k < 4; k++) {
    const wn = windowUnit({ w: 1.5 * U, h: 1.5 * U, frame: '#f6f3ec' }); wn.position.set((-W / 2 + 0.03) * U, 1.75 * U, (-3.6 + k * 2.3) * U); wn.rotation.y = Math.PI / 2; g.add(wn);
    wn.children[0].material = new THREE.MeshBasicMaterial({ map: canvasTex(sk), toneMapped: false });
  }
  // porte (droite, près du tableau)
  const po = porteEcole(C.porte); po.group.position.set((W / 2 - 0.02) * U, 0, (-D / 2 + 1.5) * U); po.group.rotation.y = -Math.PI / 2; g.add(po.group);
  g.add(mesh(new THREE.PlaneGeometry(1.0 * U, 2.15 * U), new THREE.MeshBasicMaterial({ color: '#05070a' }), { pos: [(W / 2 - 0.045) * U, 1.075 * U, (-D / 2 + 1.5) * U], rot: [0, -Math.PI / 2, 0], shadow: false }));
  // 24 porte-manteaux (droite) : étiquette, crochet, manteau ; au sol, celui de Sacha, sans crochet
  const cm = ['#3a6ab0', '#6a5a9a', '#3f8a6a', '#d9a032', '#5a6a7a', '#e0a0b8', '#4a4f5a', '#8ab0d0'], etiqs = [];
  for (let r = 0; r < 1; r++) {
    g.add(mesh(rbox(0.04 * U, 0.12 * U, 8.2 * U, 0.015 * U), std(C.bois), { pos: [(W / 2 - 0.03) * U, 1.32 * U, 1.35 * U] }));
    PRENOMS.forEach((nm, i) => {
      const z = (-2.6 + i * 0.342) * U, m = manteau(cm[(i * 3) % 8], i); m.position.set((W / 2 - 0.07) * U, 1.3 * U, z); m.rotation.y = -Math.PI / 2; g.add(m);
      const e = etiquette(v2 ? PRENOMS[(i * 7 + 3) % 24] : nm, { w: 0.31, h: 0.105 }); e.position.set((W / 2 - 0.012) * U, 1.47 * U, z); e.rotation.y = -Math.PI / 2; g.add(e); etiqs.push(e);
      g.add(mesh(new THREE.SphereGeometry(0.025 * U, 12, 8), GOLD(), { pos: [(W / 2 - 0.08) * U, 1.32 * U, z] }));
    });
  }
  const sol = manteau('#d8322a', 40); sol.position.set((W / 2 - 0.55) * U, 0.1 * U, 0.35 * U); sol.rotation.set(-Math.PI / 2 + 0.05, 0, 0.7); sol.children[0].scale.z = 0.6; g.add(sol);
  // mur du fond (derrière les élèves) : photo de classe encadrée et vitrée, dessins
  const zB = D / 2 * U, ph = new THREE.Group(); ph.position.set(0, 1.85 * U, zB - 0.03 * U); ph.rotation.y = Math.PI; g.add(ph);
  ph.add(mesh(rbox(1.98 * U, 1.38 * U, 0.05 * U, 0.02 * U), std('#6a4630', { roughness: 0.45 })));
  ph.add(mesh(rbox(1.86 * U, 1.26 * U, 0.02 * U, 0.005 * U), std('#fbf8f0'), { pos: [0, 0, 0.02 * U] }));
  const pm = new THREE.MeshStandardMaterial({ map: v2 ? null : photoTexture(), color: v2 ? '#d8d2c4' : '#ffffff', roughness: 0.8 });
  const photo = mesh(new THREE.PlaneGeometry(1.7 * U, 1.1 * U), pm, { pos: [0, 0, 0.032 * U], shadow: false }); ph.add(photo);
  for (let i = 0; i < 8; i++) { const de = dessinEnfant(i + (v2 ? 20 : 1)); de.position.set((i < 4 ? -1 : 1) * (1.5 + (i % 2) * 0.62) * U, (1.55 + (i % 4 > 1 ? 0.5 : 0)) * U, zB - 0.015 * U); de.rotation.set(0, Math.PI, (i % 3 - 1) * 0.05); g.add(de); }
  // plafond : néons carrés, tache orange du volcan (classe 1 seulement)
  const neon = new THREE.MeshBasicMaterial({ color: froid ? '#d4e4f4' : '#fffaf0', toneMapped: false });
  for (let i = 0; i < 8; i++) g.add(mesh(rbox(1.2 * U, 0.03 * U, 0.4 * U, 0.01 * U), neon, { pos: [(i % 2 ? 1.6 : -1.6) * U, (H - 0.02) * U, (-4.2 + (i >> 1) * 2.7) * U], shadow: false }));
  const tache = new THREE.Group(); tache.position.set(0.3 * U, (H - 0.006) * U, -1.7 * U); tache.visible = !v2; g.add(tache);
  const rt = rng(12), tm = std('#ee7a1c', { roughness: 0.5 });
  tache.add(mesh(new THREE.SphereGeometry(0.42 * U, 32, 12), tm, { scale: [1.1, 0.03, 0.9], shadow: false }));
  for (const [a, b, q] of [[0.4, 0.2, 0.26], [-0.35, 0.26, 0.24], [0.1, -0.38, 0.27], [-0.42, -0.14, 0.2], [0.38, -0.24, 0.2]]) tache.add(mesh(new THREE.SphereGeometry(q * U, 24, 10), tm, { pos: [a * U, 0, b * U], scale: [1, 0.05, 1], shadow: false }));
  for (let i = 0; i < 26; i++) { const a = rt() * 6.28, q = 0.35 + rt() * 0.65; tache.add(mesh(new THREE.SphereGeometry((0.02 + rt() * 0.11) * U, 16, 8), tm, { pos: [Math.cos(a) * q * U, 0, Math.sin(a) * q * U], scale: [1, 0.08, 1], shadow: false })); }
  const lampes = [];
  for (let k = 0; k < 4; k++) { const L = new THREE.PointLight(froid ? '#bcd2ee' : '#fff3e0', froid ? 5 : 9, 8 * U, 1.6); L.position.set(0, (H - 0.45) * U, (-4.2 + k * 2.8) * U); g.add(L); lampes.push(L); }
  return {
    group: g,
    light: (sc, rr) => {
      const L = interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 7 * U, sunDir: V(-0.5, 1, froid ? 0.5 : 0.25) });
      if (froid) { sc.environmentIntensity = 0.28; L.sun.color.set('#a8c0e4'); L.sun.intensity = 0.9; rr.toneMappingExposure = 0.92; sc.traverse((o) => { if (o.isHemisphereLight) { o.color.set('#b4c8e4'); o.groundColor.set('#5a5a68'); o.intensity = 0.55; } }); }
      return L;
    },
    cams: camsOf({
      large: [[0.25, 1.95, -5.3], [0, 0.95, 1.2], 58],            // depuis le tableau : toute la classe, Sacha au fond, la photo
      maitresse: [[0.35, 1.25, -2.9], [0, 1.45, -5.2], 40],
      dessus: [[0, 3.0, 2.4], [0, 0, 1.7], 86],
      sacha: [[0.35, 1.3, 1.95], [0, 1.05, 5.0], 44],
      manteaux: [[2.72, 1.45, -1.75], [3.4, 0.82, 0.2], 58],
      horloge: [[2.55, 2.2, -4.3], [2.75, 2.35, -6], 40],
      plafond: [[0.1, 1.0, 0.2], [0.3, 3.1, -1.6], 56],
      photo: [[0, 1.87, 4.55], [0, 1.87, 6], 54],
      porte: [[1.2, 1.35, -3.4], [3.7, 1.05, -4.5], 48],
    }),
    spots: { ...spotsOf({ maitresse: [0, 0, -5.0], sacha: PLACE_SACHA, sachaDebout: [0, 0, PLACE_SACHA[2] - 0.55], porte: [2.8, 0, -4.4] }) },
    parts: { horloge: hor, sonnerie: son, porte: po, photo, tache, etiqs, rouge, lampes, neon },
  };
}

// ================================================================== S3 — le couloir, trop long
export function couloir() {
  const g = new THREE.Group(), w = 3.0, h = 2.9, L = 34, z0 = 5, z1 = z0 - L;
  room(g, { W: w * U, D: L * U, H: h * U, wall: '#cfdadb', floor: '#8f9a98' }); g.children.forEach((c) => { c.position.z += (z0 - L / 2) * U; });
  g.add(mesh(new THREE.PlaneGeometry(w * U, L * U), std('#b9c4c2', { roughness: 0.22, metalness: 0.05 }), { pos: [0, 0.004 * U, (z0 - L / 2) * U], rot: [-Math.PI / 2, 0, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.02 * U, 1.05 * U, L * U, 0.005 * U), std('#5f9a94', { roughness: 0.6 }), { pos: [sx * (w / 2 - 0.012) * U, 0.53 * U, (z0 - L / 2) * U] }));
  const etiqs = [], dessins = [], neons = [];
  for (let k = 0; k < 9; k++) {
    const z = 3.4 - k * 3.5;
    for (const sx of [-1, 1]) {
      const p = porteEcole(sx < 0 ? '#3f6f78' : '#4a7a72'); p.clef.visible = false; p.group.position.set(sx * (w / 2 - 0.02) * U, 0, (z - (sx > 0 ? 1.75 : 0)) * U); p.group.rotation.y = -sx * Math.PI / 2; g.add(p.group);
      for (let i = 0; i < 3; i++) {
        const zz = (z - (sx > 0 ? 0 : 1.75) + (i - 1) * 0.55) * U, n = k * 6 + i + (sx > 0 ? 3 : 0);
        const de = dessinEnfant(n + 30, 0.44, 0.34); de.position.set(sx * (w / 2 - 0.012) * U, 1.62 * U, zz); de.rotation.y = -sx * Math.PI / 2; g.add(de); dessins.push(de);
        const e = etiquette(PRENOMS[n % 24], { w: 0.33, h: 0.11 }); e.position.set(sx * (w / 2 - 0.012) * U, 1.34 * U, zz); e.rotation.y = -sx * Math.PI / 2; g.add(e); etiqs.push(e);
      }
    }
    const nm = new THREE.MeshBasicMaterial({ color: '#dcebf4', toneMapped: false });
    g.add(mesh(rbox(0.9 * U, 0.03 * U, 0.28 * U, 0.01 * U), nm, { pos: [0, (h - 0.02) * U, (z - 0.9) * U], shadow: false })); neons.push(nm);
  }
  for (let k = 0; k < 5; k++) { const l = new THREE.PointLight('#c4d8ea', 3.6, 6 * U, 1.7); l.position.set(0, (h - 0.4) * U, (2.4 - k * 6.6) * U); g.add(l); }
  // au bout : la porte ouverte et sa lumière chaude (parts.sortie.set(k))
  const zE = (z1 + 0.05) * U, out = new THREE.Group(); out.position.set(0, 0, zE); g.add(out);
  const chaud = new THREE.MeshBasicMaterial({ color: '#ffd896', toneMapped: false });
  out.add(mesh(new THREE.PlaneGeometry(1.15 * U, 2.2 * U), chaud, { pos: [0, 1.1 * U, 0], shadow: false }));
  for (const sx of [-1, 1]) out.add(mesh(rbox(0.12 * U, 2.3 * U, 0.12 * U, 0.02 * U), std('#e9e4d8'), { pos: [sx * 0.62 * U, 1.15 * U, 0.03 * U] }));
  out.add(mesh(rbox(1.36 * U, 0.12 * U, 0.12 * U, 0.02 * U), std('#e9e4d8'), { pos: [0, 2.26 * U, 0.03 * U] }));
  const po = porteEcole('#a8623e'); po.group.visible = false; out.add(po.group);
  const sp = new THREE.SpotLight('#ffce84', 0, 16 * U, 0.55, 0.7, 1.1); sp.position.set(0, 1.9 * U, 0.1 * U); sp.target.position.set(0, 0, 6 * U); out.add(sp, sp.target);
  const sortie = { group: out, set: (k) => { chaud.color.set('#1a2024').lerp(new THREE.Color('#ffd896'), k); sp.intensity = 70 * k; } }; sortie.set(1);
  return {
    group: g,
    light: (sc, rr) => { const Li = interiorLight(sc, rr, 'jour', { center: V(0, U, 0), size: 5 * U, sunDir: V(0.1, 1, 0.3) }); sc.background = new THREE.Color('#0d1216'); sc.environmentIntensity = 0.2; Li.sun.intensity = 0.25; Li.sun.color.set('#b0c6e0'); rr.toneMappingExposure = 0.95; sc.traverse((o) => { if (o.isHemisphereLight) { o.color.set('#a8bccc'); o.groundColor.set('#3c444c'); o.intensity = 0.4; } }); sc.fog = new THREE.Fog('#26323a', 9 * U, 38 * U); return Li; },
    cams: camsOf({
      dos: [[0.2, 1.5, 4.6], [0, 1.15, -4], 56],
      murs: [[0.7, 1.35, 1.0], [-1.5, 1.45, -1.6], 50],
      bout: [[0.15, 1.35, -21.5], [0, 1.15, -29], 46],
    }),
    spots: spotsOf({ sacha: [0, 0, 1.6], milieu: [0, 0, -1.0], bout: [0.25, 0, -25.6] }),
    parts: { etiqs, dessins, neons, sortie },
  };
}

export const DECORS_EP04 = { S1: () => classe(), S1f: () => classe({ mode: 'froid' }), S2: () => classe({ variante: 2 }), S3: couloir };
