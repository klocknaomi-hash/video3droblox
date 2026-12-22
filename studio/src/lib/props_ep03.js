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
