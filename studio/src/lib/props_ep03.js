// Accessoires de l'épisode 03 (réutilisables). Échelle des personnages (tête ≈ 1,7).
// La fiche et le dessin de Noé sont dessinés une seule fois : identiques à chaque apparition.
import * as THREE from 'three';
import { rbox, mesh, std, GOLD, SILVER } from './body.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// Petite valise rose à roulettes, poignée, autocollants ronds.
export function valise() {
  const g = new THREE.Group(); g.name = 'valise';
  const shell = std('#e8879a', { roughness: 0.35, clearcoat: 0.6 });
  g.add(mesh(rbox(1.0, 1.3, 0.45, 0.12), shell, { pos: [0, 0.75, 0] }));
  for (let i = -1; i <= 1; i++) g.add(mesh(rbox(0.04, 1.2, 0.47, 0.02), std('#d8768a', { roughness: 0.4 }), { pos: [i * 0.3, 0.75, 0] }));
  g.add(mesh(rbox(0.5, 0.06, 0.08, 0.03), std('#2a2a2c'), { pos: [0, 1.55, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.05, 0.16, 0.06, 0.02), std('#2a2a2c'), { pos: [sx * 0.22, 1.46, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), std('#1a1a1a'), { pos: [sx * 0.4, 0.07, -0.12], rot: [0, 0, Math.PI / 2] }));
  [['#f4c842', -0.25, 0.95], ['#6cc3b5', 0.22, 0.55], ['#ffffff', 0.2, 1.15]].forEach(([c, x, y]) => g.add(mesh(new THREE.CircleGeometry(0.11, 24), std(c, { roughness: 0.6 }), { pos: [x, y, 0.236], shadow: false })));
  return g;
}

// La fiche « Qu'est-ce que tu attends de tes parents ? » : cases à cocher, pictogrammes (aucun mot lisible).
// cases : soleil (toujours disponibles), sourire, pouce (dire oui), cœur (m'aimer : JAMAIS cochée).
export function ficheCanvas({ coche = [true, true, true, false], tampon = false } = {}) {
  const c = cv(512, 704), x = c.getContext('2d');
  x.fillStyle = '#fbf8f1'; x.fillRect(0, 0, 512, 704);
  x.fillStyle = '#6cc3b5'; x.fillRect(0, 0, 512, 70);
  x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(40, 52); x.lineTo(70, 22); x.lineTo(100, 52); x.closePath(); x.fill(); x.fillRect(48, 50, 44, 12); // maison
  x.fillStyle = '#d8d2c6'; for (let i = 0; i < 3; i++) x.fillRect(130, 22 + i * 14, 300 - i * 70, 7); // titre en traits
  const icons = [
    (cx, cy) => { x.fillStyle = '#f4b942'; x.beginPath(); x.arc(cx, cy, 22, 0, 7); x.fill(); x.strokeStyle = '#f4b942'; x.lineWidth = 5; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.beginPath(); x.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); x.lineTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); x.stroke(); } },
    (cx, cy) => { x.fillStyle = '#f4c842'; x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.fill(); x.fillStyle = '#3a2a1e'; x.beginPath(); x.arc(cx - 10, cy - 8, 4, 0, 7); x.arc(cx + 10, cy - 8, 4, 0, 7); x.fill(); x.strokeStyle = '#3a2a1e'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy + 2, 15, 0.2, Math.PI - 0.2); x.stroke(); },
    (cx, cy) => { x.fillStyle = '#6aa8e8'; x.beginPath(); x.roundRect(cx - 22, cy - 6, 34, 34, 8); x.fill(); x.beginPath(); x.roundRect(cx - 6, cy - 34, 14, 34, 7); x.fill(); },
    (cx, cy) => { x.fillStyle = '#e8486a'; x.beginPath(); x.moveTo(cx, cy + 26); x.bezierCurveTo(cx - 44, cy - 4, cx - 20, cy - 36, cx, cy - 14); x.bezierCurveTo(cx + 20, cy - 36, cx + 44, cy - 4, cx, cy + 26); x.fill(); },
  ];
  icons.forEach((ic, i) => {
    const y = 150 + i * 135;
    x.strokeStyle = '#3a3a40'; x.lineWidth = 6; x.strokeRect(50, y - 35, 70, 70);
    if (coche[i]) { x.strokeStyle = '#2a6ad8'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(60, y); x.lineTo(80, y + 24); x.lineTo(130, y - 40); x.stroke(); }
    ic(195, y);
    x.fillStyle = '#d8d2c6'; x.fillRect(250, y - 12, 200 - i * 18, 9); x.fillRect(250, y + 8, 140, 9);
  });
  x.fillStyle = '#c8c2b6'; x.fillRect(50, 650, 180, 4); // signature
  x.strokeStyle = '#2a6ad8'; x.lineWidth = 4; x.beginPath(); x.moveTo(60, 640); x.bezierCurveTo(90, 610, 110, 660, 140, 630); x.bezierCurveTo(160, 615, 180, 645, 210, 628); x.stroke();
  if (tampon) { x.save(); x.translate(380, 620); x.rotate(-0.25); x.strokeStyle = 'rgba(200,50,60,0.85)'; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 62, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 46, 0, 7); x.stroke(); x.fillStyle = 'rgba(200,50,60,0.85)'; x.beginPath(); x.moveTo(-24, 8); x.lineTo(0, -20); x.lineTo(24, 8); x.closePath(); x.fill(); x.fillRect(-16, 6, 32, 20); x.restore(); }
  return c;
}
export function fiche(opts = {}) {
  const g = new THREE.Group(); g.name = 'fiche';
  const m = new THREE.MeshStandardMaterial({ map: texOf(ficheCanvas(opts)), roughness: 0.85 });
  g.add(mesh(new THREE.PlaneGeometry(0.8, 1.1), m, { rot: [-Math.PI / 2, 0, 0], shadow: false }));
  g.userData.set = (o) => { m.map = texOf(ficheCanvas(o)); m.needsUpdate = true; };
  return g;
}

// Tampon encreur (manche bois + semelle rouge) : g.userData.press(k) l'abaisse (0 → 1).
export function tampon() {
  const g = new THREE.Group(); g.name = 'tampon';
  const head = new THREE.Group(); g.add(head);
  head.add(mesh(rbox(0.26, 0.08, 0.2, 0.02), std('#c8323c', { roughness: 0.5 }), { pos: [0, 0.04, 0] }));
  head.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 16), std('#7a5034', { roughness: 0.4 }), { pos: [0, 0.2, 0] }));
  head.add(mesh(new THREE.SphereGeometry(0.08, 16, 12), std('#7a5034', { roughness: 0.4 }), { pos: [0, 0.36, 0] }));
  g.userData.press = (k) => { head.position.y = (1 - k) * 0.5; };
  return g;
}

// Bracelet-compte à rebours au poignet : écran rond, chiffre lumineux. setGlow(k).
function digitCanvas(txt, col = '#6cf0ff') {
  const c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = '#0a1420'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill();
  x.fillStyle = col; x.font = 'bold 150px Montserrat, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 136);
  x.strokeStyle = col; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 112, -Math.PI / 2, Math.PI * 1.5); x.stroke();
  return c;
}
export function bracelet(txt = '30') {
  const g = new THREE.Group(); g.name = 'bracelet';
  g.add(mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 32), std('#2a2a30', { roughness: 0.5 }), { rot: [Math.PI / 2, 0, 0] }));
  const face = new THREE.Group(); face.position.set(0, 0, 0.27); g.add(face);
  face.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 32), SILVER(), { rot: [Math.PI / 2, 0, 0] }));
  const sm = new THREE.MeshBasicMaterial({ map: texOf(digitCanvas(txt)), toneMapped: false, color: '#333333' });
  face.add(mesh(new THREE.CircleGeometry(0.13, 32), sm, { pos: [0, 0, 0.032], shadow: false }));
  const L = new THREE.PointLight('#6cf0ff', 0, 1.6, 2); L.position.set(0, 0, 0.3); face.add(L);
  g.userData.setGlow = (k) => { sm.color.setScalar(0.2 + 0.8 * k); L.intensity = 0.25 * k; };
  g.userData.face = face;
  return g;
}

// Poêle avec une crêpe brûlée (taches noires) + fumée (sphères grises animées : setSmoke(t)).
export function poeleCrepe() {
  const g = new THREE.Group(); g.name = 'poele';
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.12, 40), std('#1e1e22', { roughness: 0.4, metalness: 0.5 }), { pos: [0, 0.06, 0] }));
  g.add(mesh(rbox(0.9, 0.06, 0.12, 0.03), std('#1a1a1a', { roughness: 0.6 }), { pos: [1.0, 0.1, 0] }));
  const c = cv(256, 256), x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#2a1a10'); gr.addColorStop(0.6, '#5a3418'); gr.addColorStop(1, '#a8743c'); x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(10,6,4,0.7)'; x.beginPath(); x.arc(60 + Math.random() * 140, 60 + Math.random() * 140, 8 + Math.random() * 20, 0, 7); x.fill(); }
  g.add(mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.9, transparent: true }), { pos: [0, 0.125, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const smoke = []; const sm = new THREE.MeshStandardMaterial({ color: '#8a8a8e', roughness: 1, transparent: true, opacity: 0.3, depthWrite: false });
  for (let i = 0; i < 9; i++) { const s = mesh(new THREE.SphereGeometry(0.18, 12, 10), sm, { shadow: false }); g.add(s); smoke.push(s); }
  g.userData.setSmoke = (t) => smoke.forEach((s, i) => { const p = (t * 0.45 + i / smoke.length) % 1; s.position.set(Math.sin(i * 2.3 + t) * 0.15 * (1 + p), 0.2 + p * 1.8, Math.cos(i * 1.7) * 0.12); s.scale.setScalar(0.5 + p * 1.6); s.visible = p < 0.95; });
  g.userData.setSmoke(0);
  return g;
}

// Le dessin de Noé : lui et ses deux parents qui se tiennent la main devant une maison, un grand soleil, un cœur.
export function dessinCanvas() {
  const c = cv(512, 384), x = c.getContext('2d');
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 512, 384);
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.fillStyle = '#7ac85a'; x.fillRect(0, 300, 512, 84);                           // herbe
  x.fillStyle = '#f4c842'; x.beginPath(); x.arc(440, 64, 38, 0, 7); x.fill();       // soleil
  x.strokeStyle = '#f4c842'; x.lineWidth = 6; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; x.beginPath(); x.moveTo(440 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); x.lineTo(440 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); x.stroke(); }
  x.fillStyle = '#e8a07a'; x.fillRect(40, 170, 130, 130); x.fillStyle = '#c84a3a'; x.beginPath(); x.moveTo(28, 175); x.lineTo(105, 100); x.lineTo(182, 175); x.closePath(); x.fill(); // maison
  x.fillStyle = '#6a4a34'; x.fillRect(90, 235, 30, 65);
  const person = (cx, h, col, hair) => {
    x.strokeStyle = '#2a2a2a'; x.lineWidth = 5;
    x.fillStyle = hair; x.beginPath(); x.arc(cx, 300 - h, h * 0.22, 0, 7); x.fill();
    x.fillStyle = '#f0c8a0'; x.beginPath(); x.arc(cx, 300 - h + 4, h * 0.17, 0, 7); x.fill(); x.stroke();
    x.fillStyle = col; x.fillRect(cx - h * 0.16, 300 - h * 0.78, h * 0.32, h * 0.42);
    x.beginPath(); x.moveTo(cx - h * 0.08, 300 - h * 0.36); x.lineTo(cx - h * 0.12, 300); x.moveTo(cx + h * 0.08, 300 - h * 0.36); x.lineTo(cx + h * 0.12, 300); x.stroke();
    x.strokeStyle = '#2a2a2a'; x.beginPath(); x.arc(cx, 300 - h + 8, h * 0.07, 0.2, Math.PI - 0.2); x.stroke(); // sourire
  };
  person(240, 170, '#8fc3d8', '#3a2212');   // maman (infirmière)
  person(330, 110, '#f4b942', '#6a3d1c');   // Noé, au milieu
  person(420, 180, '#8d8f94', '#5a3216');   // papa
  x.strokeStyle = '#2a2a2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(267, 220); x.lineTo(312, 240); x.moveTo(348, 240); x.lineTo(393, 215); x.stroke(); // mains
  x.fillStyle = '#e8486a'; x.beginPath(); const hx = 330, hy = 110; x.moveTo(hx, hy + 22); x.bezierCurveTo(hx - 36, hy - 4, hx - 16, hy - 30, hx, hy - 12); x.bezierCurveTo(hx + 16, hy - 30, hx + 36, hy - 4, hx, hy + 22); x.fill();
  return c;
}
export function dessin() {
  const g = new THREE.Group(); g.name = 'dessin';
  g.add(mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ map: texOf(dessinCanvas()), roughness: 0.9 }), { shadow: false }));
  g.add(mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ color: '#f6f2e8', roughness: 0.9 }), { rot: [0, Math.PI, 0], pos: [0, 0, -0.002], shadow: false }));
  return g;
}

// Petit gâteau d'anniversaire avec une bougie « 9 » (flamme), seul sur son assiette.
export function gateau9() {
  const g = new THREE.Group(); g.name = 'gateau9';
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 36), std('#f4f4f6', { roughness: 0.2 }), { pos: [0, 0.02, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.3, 32), std('#f2d8b0', { roughness: 0.6 }), { pos: [0, 0.19, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 32), std('#f8b8c8', { roughness: 0.5 }), { pos: [0, 0.36, 0] }));
  const wax = std('#7fb6e8', { roughness: 0.4 });
  const nine = new THREE.Group(); nine.position.set(0, 0.39, 0); g.add(nine);
  nine.add(mesh(new THREE.TorusGeometry(0.06, 0.025, 10, 24), wax, { pos: [0, 0.24, 0] }));
  nine.add(mesh(rbox(0.05, 0.24, 0.05, 0.02), wax, { pos: [0.055, 0.13, 0] }));
  nine.add(mesh(rbox(0.008, 0.04, 0.008, 0.002), std('#333'), { pos: [0, 0.33, 0] }));
  const f = mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false }), { pos: [0, 0.38, 0], shadow: false }); f.scale.set(1, 1.7, 1); nine.add(f);
  const L = new THREE.PointLight('#ffb766', 0.9, 3, 1.8); L.position.set(0, 0.7, 0.1); g.add(L);
  g.userData.flame = f;
  return g;
}

// Écran de borne : galerie de familles (silhouettes colorées), défilement horizontal (offset).
export function borneTexture() {
  const c = cv(1024, 256), x = c.getContext('2d');
  x.fillStyle = '#eaf6ff'; x.fillRect(0, 0, 1024, 256);
  const fam = [['#f2a65a', '#6aa8e8', '#f4c842'], ['#e87a9a', '#8a6a9a'], ['#6cc3b5', '#e8483c', '#f4c842', '#3a8ae8'], ['#b8f23a', '#ff4fa3'], ['#cdbfe2', '#a8c8e8', '#d79a2b']];
  fam.forEach((f, i) => {
    const X = 20 + i * 205; x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(X, 20, 185, 216, 18); x.fill();
    f.forEach((col, k) => { const cx = X + 40 + k * (110 / Math.max(1, f.length - 1)) * (f.length > 1 ? 1 : 0) + (f.length === 1 ? 50 : 0), h = k === f.length - 1 && f.length > 2 ? 60 : 95; x.fillStyle = col; x.beginPath(); x.roundRect(cx - 16, 200 - h, 32, h, 10); x.fill(); x.beginPath(); x.arc(cx, 200 - h - 18, 17, 0, 7); x.fill(); });
    x.fillStyle = '#e8486a'; x.beginPath(); x.arc(X + 160, 44, 9, 0, 7); x.fill();
  });
  const t = texOf(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(0.5, 1);
  return t;
}

// ------------------------------------------------------------------ accessoires de la suite de l'épisode
// Réveil carré « 6:00 » (chiffres lumineux), qui tremble quand il sonne : setRing(t).
export function reveil() {
  const g = new THREE.Group(); g.name = 'reveil';
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(rbox(0.9, 0.6, 0.4, 0.12), std('#f2f0ea', { roughness: 0.4 }), { pos: [0, 0.32, 0] }));
  const c = cv(256, 128), x = c.getContext('2d'); x.fillStyle = '#101418'; x.fillRect(0, 0, 256, 128);
  x.fillStyle = '#ff5a4a'; x.font = 'bold 96px Montserrat, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('6:00', 128, 68);
  body.add(mesh(new THREE.PlaneGeometry(0.72, 0.36), new THREE.MeshBasicMaterial({ map: texOf(c), toneMapped: false }), { pos: [0, 0.34, 0.205], shadow: false }));
  for (const sx of [-1, 1]) body.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20), SILVER(), { pos: [sx * 0.28, 0.68, 0], rot: [Math.PI / 2, 0, 0] }));
  g.userData.setRing = (t) => { body.rotation.z = Math.sin(t * 70) * 0.06; body.position.x = Math.sin(t * 53) * 0.02; };
  return g;
}
// Verre de smoothie vert (paille rayée).
export function smoothie() {
  const g = new THREE.Group(); g.name = 'smoothie';
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.6, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide }), { pos: [0, 0.3, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.185, 0.15, 0.52, 24), std('#6a9a2a', { roughness: 0.7 }), { pos: [0, 0.27, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), std('#ffffff'), { pos: [0.06, 0.62, 0], rot: [0, 0, -0.25] }));
  return g;
}
// Saladier géant + céréales arc-en-ciel (anneaux colorés) ; boîte qui verse : pour(k) fait tomber des anneaux.
export function cereales() {
  const g = new THREE.Group(); g.name = 'cereales';
  g.add(mesh(new THREE.SphereGeometry(0.75, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#e8f0ff', { roughness: 0.2, side: THREE.DoubleSide }), { pos: [0, 0.75, 0] }));
  const cols = ['#e8483c', '#f4c842', '#7ab83a', '#3a8ae8', '#b05ae0', '#ff8a3c'], r = Math.random;
  const pile = new THREE.Group(); pile.position.y = 0.35; g.add(pile);
  let seed = 3; const rr = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) { const a = rr() * 6.28, d = rr() * 0.55; pile.add(mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 12), std(cols[i % 6], { roughness: 0.6 }), { pos: [Math.cos(a) * d, rr() * 0.15, Math.sin(a) * d], rot: [rr() * 3, rr() * 3, 0], shadow: false })); }
  const falling = []; for (let i = 0; i < 14; i++) { const m = mesh(new THREE.TorusGeometry(0.05, 0.022, 6, 12), std(cols[i % 6], { roughness: 0.6 }), { shadow: false }); g.add(m); falling.push(m); }
  const box = new THREE.Group(); box.position.set(0.35, 1.6, 0); g.add(box);
  box.add(mesh(rbox(0.5, 0.75, 0.2, 0.03), std('#ff5aa8', { roughness: 0.5 }), { pos: [0, 0, 0] }));
  box.add(mesh(new THREE.CircleGeometry(0.15, 20), std('#ffe24a'), { pos: [0, 0.05, 0.105], shadow: false }));
  g.userData.pour = (k, t) => { box.rotation.z = 1.9 * Math.min(1, k * 3); pile.scale.setScalar(0.6 + 0.4 * k); falling.forEach((m, i) => { const p = (t * 1.6 + i / falling.length) % 1; m.visible = k > 0.15 && k < 0.98; m.position.set(0.05 + Math.sin(i) * 0.06, 1.35 - p * 0.9, Math.cos(i * 2) * 0.06); m.rotation.set(t * 5 + i, i, 0); }); };
  g.userData.pour(0, 0);
  return g;
}
// Bougie (flamme vacillante + lumière chaude).
export function bougie() {
  const g = new THREE.Group(); g.name = 'bougie';
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 16), std('#fff4dc', { roughness: 0.6 }), { pos: [0, 0.2, 0] }));
  const f = mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false }), { pos: [0, 0.48, 0], shadow: false }); f.scale.set(1, 1.8, 1); g.add(f);
  const L = new THREE.PointLight('#ffb766', 2.5, 6, 1.6); L.position.set(0, 0.7, 0); g.add(L);
  g.userData.flick = (t) => { f.scale.set(1 + Math.sin(t * 23) * 0.12, 1.8 + Math.sin(t * 17) * 0.3, 1); L.intensity = 2.5 + Math.sin(t * 13) * 0.4; };
  return g;
}
// Ukulélé.
export function ukulele() {
  const g = new THREE.Group(); g.name = 'ukulele'; const w = std('#c8864a', { roughness: 0.4, clearcoat: 0.6 });
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 24), w, { pos: [0, 0, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.25] }));
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24), w, { pos: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0] }));
  g.add(mesh(new THREE.CircleGeometry(0.07, 16), std('#2a1a10'), { pos: [0, 0.18, 0.062], shadow: false }));
  g.add(mesh(rbox(0.08, 0.7, 0.05, 0.02), std('#5a3a20'), { pos: [0, 0.75, 0.03] }));
  g.add(mesh(rbox(0.14, 0.18, 0.05, 0.02), std('#5a3a20'), { pos: [0, 1.15, 0.03] }));
  return g;
}
// Rouleau de peinture (manche + manchon coloré).
export function rouleau(col = '#e8483c') {
  const g = new THREE.Group(); g.name = 'rouleau';
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), std('#2a2a2c'), { pos: [0, -0.3, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 16), std(col, { roughness: 0.9 }), { pos: [0, -0.62, 0], rot: [0, 0, Math.PI / 2] }));
  return g;
}
// Toile sur chevalet (motif peint abstrait, sans texte).
export function toile(seed = 1, w = 1.6, h = 1.2) {
  const g = new THREE.Group(); g.name = 'toile';
  const c = cv(256, 192), x = c.getContext('2d'); let s = seed * 97; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  x.fillStyle = ['#fff4e0', '#e0f0ff', '#ffe6f0'][seed % 3]; x.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 9; i++) { x.fillStyle = ['#e8483c', '#f4c842', '#3a8ae8', '#7ab83a', '#b05ae0', '#ff8a3c'][Math.floor(r() * 6)]; x.globalAlpha = 0.8; x.beginPath(); x.ellipse(r() * 256, r() * 192, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); x.fill(); }
  g.add(mesh(rbox(w, h, 0.06, 0.01), new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.9 }), { pos: [0, h / 2 + 1.3, 0] }));
  const wd = std('#8a5a34', { roughness: 0.6 });
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.07, 3.0, 0.07, 0.02), wd, { pos: [sx * w * 0.35, 1.5, -0.15], rot: [0.12, 0, -sx * 0.1] }));
  g.add(mesh(rbox(0.07, 2.8, 0.07, 0.02), wd, { pos: [0, 1.4, -0.55], rot: [-0.3, 0, 0] }));
  g.add(mesh(rbox(w * 0.9, 0.08, 0.2, 0.02), wd, { pos: [0, 1.27, 0.02] }));
  return g;
}
// Pot de peinture.
export function potPeinture(col = '#3a8ae8') {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 20), SILVER(), { pos: [0, 0.18, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), std(col, { roughness: 0.3 }), { pos: [0, 0.36, 0], shadow: false }));
  g.add(mesh(rbox(0.1, 0.2, 0.01, 0.01), std(col), { pos: [0.1, 0.28, 0.215], shadow: false }));
  return g;
}
// Pile de crêpes parfaites, identiques, cœur de chocolat dessus.
export function crepesParfaites() {
  const g = new THREE.Group(); g.name = 'crepes';
  g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 40), std('#ffffff', { roughness: 0.2 }), { pos: [0, 0.02, 0] }));
  const m = std('#e8b878', { roughness: 0.7 });
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 40), m, { pos: [0, 0.07 + i * 0.065, 0] }));
  const hs = new THREE.Shape(); hs.moveTo(0, -0.12); hs.bezierCurveTo(-0.24, 0.04, -0.1, 0.2, 0, 0.08); hs.bezierCurveTo(0.1, 0.2, 0.24, 0.04, 0, -0.12);
  g.add(mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: false }), std('#4a2414', { roughness: 0.3 }), { pos: [0, 0.53, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  return g;
}
// Vélo rouge (cadre, roues, guidon, selle) avec un gros nœud. userData.roll(d) fait tourner les roues ; userData.noeud.
export function velo() {
  const g = new THREE.Group(); g.name = 'velo';
  const red = std('#d8302a', { roughness: 0.3, clearcoat: 0.8 }), blk = std('#1a1a1a', { roughness: 0.6 });
  const wheels = [];
  for (const z of [-0.95, 0.95]) {
    const wg = new THREE.Group(); wg.position.set(0, 0.62, z); g.add(wg); wheels.push(wg);
    wg.add(mesh(new THREE.TorusGeometry(0.58, 0.07, 10, 32), blk, { rot: [0, Math.PI / 2, 0] }));
    for (let k = 0; k < 6; k++) wg.add(mesh(rbox(0.02, 1.1, 0.02, 0.005), SILVER(), { rot: [k * Math.PI / 6, 0, 0], shadow: false }));
  }
  const bar = (a, b, r = 0.055) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), red); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); };
  bar([0, 0.62, -0.95], [0, 0.72, 0]); bar([0, 0.72, 0], [0, 1.3, -0.15]); bar([0, 1.3, -0.15], [0, 1.25, 0.75]); bar([0, 0.72, 0], [0, 1.25, 0.75]); bar([0, 1.25, 0.75], [0, 0.62, 0.95]); bar([0, 0.62, -0.95], [0, 1.3, -0.15]);
  bar([0, 1.25, 0.75], [0, 1.55, 0.7], 0.045);
  g.add(mesh(rbox(0.9, 0.07, 0.07, 0.03), blk, { pos: [0, 1.58, 0.7] }));
  g.add(mesh(rbox(0.26, 0.1, 0.45, 0.05), blk, { pos: [0, 1.38, -0.2] }));
  const noeud = new THREE.Group(); noeud.position.set(0, 1.68, 0.7); g.add(noeud);
  const rib = std('#ffd84a', { roughness: 0.4 });
  for (const sx of [-1, 1]) noeud.add(mesh(new THREE.SphereGeometry(0.2, 14, 10), rib, { pos: [sx * 0.2, 0.05, 0], scale: [1.2, 0.7, 0.4] }));
  noeud.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), rib));
  g.userData = { roll: (d) => wheels.forEach((w) => { w.rotation.x = d / 0.6; }), noeud };
  return g;
}
// Pansement (bleu ou rouge).
export function pansement(col = '#3a8ae8') {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.5, 0.17, 0.02, 0.06), std(col, { roughness: 0.5 })));
  g.add(mesh(rbox(0.16, 0.12, 0.025, 0.03), std('#ffffff', { roughness: 0.8 })));
  return g;
}
// Poubelle à roulettes.
export function poubelle() {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.8, 1.3, 0.8, 0.06), std('#3a5a44', { roughness: 0.6 }), { pos: [0, 0.75, 0] }));
  g.add(mesh(rbox(0.86, 0.08, 0.86, 0.03), std('#2e4a38', { roughness: 0.6 }), { pos: [0, 1.44, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14), std('#1a1a1a'), { pos: [sx * 0.3, 0.12, -0.4], rot: [0, 0, Math.PI / 2] }));
  return g;
}
// Brosse à dents.
export function brosse(col = '#6cc3b5') {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.05, 0.55, 0.05, 0.02), std(col, { roughness: 0.3 }), { pos: [0, 0.27, 0] }));
  g.add(mesh(rbox(0.06, 0.12, 0.05, 0.01), std('#ffffff'), { pos: [0, 0.6, 0.03] }));
  return g;
}
// Crayon (pour cocher la fiche).
export function crayon() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), std('#f4c842', { roughness: 0.5 }), { pos: [0, 0.4, 0] }));
  g.add(mesh(new THREE.ConeGeometry(0.04, 0.12, 6), std('#e8c8a0'), { pos: [0, -0.06, 0], rot: [Math.PI, 0, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.08, 6), std('#e88a9a'), { pos: [0, 0.84, 0] }));
  return g;
}
// Assiette (vide et propre, ou avec de la purée).
export function assiette({ pleine = false } = {}) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.05, 32), std('#ffffff', { roughness: 0.15, clearcoat: 1 }), { pos: [0, 0.025, 0] }));
  if (pleine) { g.add(mesh(new THREE.SphereGeometry(0.16, 16, 10, 0, 6.3, 0, 1.6), std('#f4e2a0', { roughness: 0.8 }), { pos: [-0.08, 0.05, 0], scale: [1, 0.6, 1] })); g.add(mesh(new THREE.SphereGeometry(0.08, 12, 8), std('#7ab83a'), { pos: [0.14, 0.08, 0.05] })); }
  return g;
}
