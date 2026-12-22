// Visage peint : yeux, cils, sourcils, maquillage, bouche, larmes.
// Le canvas couvre toute la face avant de la tête (x : gauche → droite, y : haut → bas).
// Un « style » décrit le personnage (couleurs, maquillage) ; une « expression » décrit l'émotion.
import * as THREE from 'three';
import { canvas, rng } from './textures.js';

export const S = 1024; // taille du canvas du visage

// Expressions prêtes à l'emploi. Toutes les valeurs ont un défaut (voir draw()).
export const EXPRESSIONS = {
  neutre:     {},
  sourire:    { mouth: 'smile', smile: 0.55 },
  parfait:    { mouth: 'grin', open: 0.25, smile: 1, eyeOpen: 1.04, browY: -6 }, // sourire figé des parents parfaits (ép. 03)
  rire:       { eyeSmile: 1, mouth: 'grin', open: 1.1, smile: 1, browY: -8 },
  choc:       { eyeOpen: 1.12, browY: -34, browTilt: 8, mouth: 'o', open: 1.1, pupil: 0.8 },
  triste:     { browTilt: 22, browY: -6, eyeOpen: 0.78, mouth: 'sad', smile: -0.5, tears: 1, lookY: 6 },
  blase:      { eyeOpen: 0.55, browY: 6, mouth: 'flat', smile: -0.15 },
  determine:  { browTilt: -20, browY: 8, eyeOpen: 0.85, mouth: 'flat', smile: -0.05 },
  incredule:  { browLeft: -36, browRight: 8, eyeOpen: 0.95, mouth: 'flat', smile: -0.2, lookX: 10 },
  intrigue:   { browLeft: -18, browRight: 10, browTilt: 6, eyeOpen: 0.9, mouth: 'flat', lookX: -18 },
  emue:       { browTilt: 16, eyeOpen: 0.85, mouth: 'smile', smile: 0.35, tears: 0.6 },
  sourcil:    { browLeft: -30, browRight: 4, mouth: 'smirk', smile: 0.35, eyeOpen: 0.92 },
  gene:       { browTilt: 14, eyeOpen: 0.8, lookX: 28, mouth: 'wavy', smile: 0.1, blushPlus: 0.5 },
  inquiet:    { browTilt: 18, browY: -10, eyeOpen: 1.0, mouth: 'flat', smile: -0.3, open: 0.15 },
  fier:       { eyeOpen: 0.8, browY: -4, mouth: 'smile', smile: 0.7, lookY: -6 },
  grimace:    { eyeOpen: 0.45, browTilt: -10, browY: 10, mouth: 'teeth', open: 0.4, smile: -0.4 },
  // bouche qui parle (on alterne pour animer)
  parleA:     { mouth: 'o', open: 0.55, smile: 0.1 },
  parleE:     { mouth: 'grin', open: 0.35, smile: 0.2 },
  parleO:     { mouth: 'o', open: 0.35, smile: 0, mouthW: 0.7 },
};

const D = {
  eyeOpen: 1, eyeSmile: 0, pupil: 1, lookX: 0, lookY: 0,
  browY: 0, browTilt: 0, browLeft: 0, browRight: 0,
  mouth: 'closed', open: 0, smile: 0.2, mouthW: 1, tears: 0, blushPlus: 0,
};

// Styles par défaut (écrasés par chaque personnage).
export const BASE_STYLE = {
  skin: '#b97a4e', skinShade: '#93603d', iris: '#7a4a24', irisLight: '#c48a4c',
  brow: '#2a1a12', browThick: 36, lashes: 'long', liner: true, wing: 1,
  eyeW: 150, eyeH: 132, eyeX: 226, eyeY: 556, eyeTilt: 0.05,
  lips: '#c98a7a', lipsDark: '#9c5e52', lipGloss: 0.9,
  blush: 'rgba(232,110,90,0.35)', freckles: 0, mole: null,
  eyeshadow: null, wrinkles: 0, babyHair: null, hairline: null,
  mouthY: 795, browGap: 182, lipW: 1.38, lipFull: 2.3,
};

// ---------------------------------------------------------------------------
export function makeFaceTexture(style, expr = 'neutre') {
  const c = canvas(S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const api = {
    canvas: c, texture: t, style: { ...BASE_STYLE, ...style }, current: null,
    set(e) {
      const key = typeof e === 'string' ? e : JSON.stringify(e);
      if (key === this.current) return;
      this.current = key;
      draw(c.getContext('2d'), this.style, typeof e === 'string' ? (EXPRESSIONS[e] || {}) : e);
      t.needsUpdate = true;
    },
  };
  api.set(expr);
  return api;
}

function draw(ctx, st, ex) {
  const e = { ...D, ...ex };
  ctx.clearRect(0, 0, S, S);
  // fond transparent : la couleur de peau vient du matériau, ici seulement les détails
  if (st.wrinkles) wrinkles(ctx, st);
  blushAndFreckles(ctx, st, e);
  if (st.mole) { ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(st.mole[0], st.mole[1], 9, 0, 7); ctx.fill(); }
  noseShade(ctx, st);
  for (const side of [-1, 1]) eye(ctx, st, e, side);
  for (const side of [-1, 1]) brow(ctx, st, e, side);
  mouth(ctx, st, e);
  if (e.tears) tears(ctx, st, e);
  if (st.babyHair) babyHair(ctx, st);
}

// ---------------------------------------------------------------- yeux
function eye(ctx, st, e, side) {
  const cx = S / 2 + side * st.eyeX + e.lookX * 0, cy = st.eyeY;
  const w = st.eyeW, h = st.eyeH * Math.min(e.eyeOpen, 1.25);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(side, 1); ctx.rotate(-st.eyeTilt);

  // fard à paupières
  if (st.eyeshadow) {
    const g = ctx.createRadialGradient(10, -h * 0.4, 5, 10, -h * 0.4, w * 1.25);
    g.addColorStop(0, st.eyeshadow); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(10, -h * 0.35, w * 1.3, h * 1.05 + 20, 0, 0, 7); ctx.fill();
  }

  if (e.eyeSmile > 0.5) { // yeux fermés rieurs (^ ^)
    ctx.strokeStyle = '#1a0f0a'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.95, 8); ctx.quadraticCurveTo(0, -h * 0.95, w * 0.95, 4); ctx.stroke();
    if (st.lashes !== 'none') lashesArc(ctx, st, w, -h * 0.95, 8, true);
    ctx.restore(); return;
  }

  // contour de l'œil (amande)
  const top = -h, bot = h * 0.72;
  const shape = () => {
    ctx.beginPath(); ctx.moveTo(-w, 6);
    ctx.bezierCurveTo(-w * 0.6, top * 1.05, w * 0.55, top * 1.08, w * 1.02, -4);
    ctx.bezierCurveTo(w * 0.6, bot, -w * 0.55, bot * 1.02, -w, 6); ctx.closePath();
  };
  ctx.save(); shape(); ctx.clip();
  // blanc de l'œil, ombré en haut (ombre de la paupière)
  const gw = ctx.createLinearGradient(0, top, 0, bot);
  gw.addColorStop(0, '#d9cfc8'); gw.addColorStop(0.35, '#fbf8f5'); gw.addColorStop(1, '#efe7e2');
  ctx.fillStyle = gw; ctx.fillRect(-w * 1.2, top * 1.3, w * 2.4, (bot - top) * 1.4);
  // iris
  const ir = st.eyeH * 0.92, ix = -8 + e.lookX * side, iy = -4 + e.lookY;
  const gi = ctx.createRadialGradient(ix, iy + ir * 0.35, ir * 0.1, ix, iy, ir);
  gi.addColorStop(0, st.irisLight); gi.addColorStop(0.55, st.iris); gi.addColorStop(0.92, shade(st.iris, -0.45)); gi.addColorStop(1, '#1a0d06');
  ctx.fillStyle = gi; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
  // stries de l'iris
  ctx.strokeStyle = 'rgba(255,220,170,0.18)'; ctx.lineWidth = 2;
  for (let a = 0; a < 6.28; a += 0.22) { ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * ir * 0.45, iy + Math.sin(a) * ir * 0.45); ctx.lineTo(ix + Math.cos(a) * ir * 0.85, iy + Math.sin(a) * ir * 0.85); ctx.stroke(); }
  // pupille
  ctx.fillStyle = '#120804'; ctx.beginPath(); ctx.arc(ix, iy, ir * 0.42 * e.pupil, 0, 7); ctx.fill();
  // ombre de paupière sur l'iris
  const gs = ctx.createLinearGradient(0, top, 0, top + h * 0.9);
  gs.addColorStop(0, 'rgba(40,20,10,0.55)'); gs.addColorStop(1, 'rgba(40,20,10,0)');
  ctx.fillStyle = gs; ctx.fillRect(-w * 1.2, top, w * 2.4, h * 0.9);
  // reflets
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(ix - ir * 0.38 * side, iy - ir * 0.38, ir * 0.24, ir * 0.2, -0.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + ir * 0.35 * side, iy + ir * 0.35, ir * 0.09, 0, 7); ctx.fill();
  ctx.restore();

  // trait de paupière supérieure + eye-liner
  ctx.strokeStyle = '#140a06'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = st.liner ? 26 : 12;
  ctx.beginPath(); ctx.moveTo(-w, 6); ctx.bezierCurveTo(-w * 0.6, top * 1.05, w * 0.55, top * 1.08, w * 1.02, -4); ctx.stroke();
  if (st.liner && st.wing) { // trait relevé vers l'extérieur
    ctx.fillStyle = '#140a06'; ctx.beginPath();
    ctx.moveTo(w * 0.7, top * 0.55); ctx.quadraticCurveTo(w * 1.15, -12, w * (1.25 + 0.12 * st.wing), -26 - 14 * st.wing);
    ctx.quadraticCurveTo(w * 1.05, 2, w * 0.95, 2); ctx.closePath(); ctx.fill();
  }
  // paupière inférieure
  ctx.strokeStyle = 'rgba(60,30,20,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-w * 0.9, 10); ctx.bezierCurveTo(-w * 0.5, bot, w * 0.5, bot, w * 0.98, 0); ctx.stroke();
  // pli de la paupière
  ctx.strokeStyle = 'rgba(90,50,35,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-w * 0.75, top * 0.9); ctx.quadraticCurveTo(0, top * 1.55, w * 0.85, top * 0.75); ctx.stroke();
  if (st.lashes !== 'none') lashesArc(ctx, st, w, top, 6, false);
  // cils du bas
  if (st.lashes === 'long') {
    ctx.strokeStyle = '#1a0f0a'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) { const t = 0.25 + i * 0.1; const x = -w + t * 2 * w; const y = bot * (1 - Math.pow((t - 0.5) * 2, 2)) * 0.98 + 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4 + t * 6, y + 12 + t * 6); ctx.stroke(); }
  }
  ctx.restore();
}

function lashesArc(ctx, st, w, top, y0, closed) {
  const long = st.lashes === 'long';
  const n = long ? 15 : 6;
  ctx.fillStyle = '#0c0604';
  for (let i = 0; i < n; i++) {
    const t = 0.18 + 0.82 * (i / (n - 1));                       // position le long de la paupière (int → ext)
    const x = -w + t * 2.02 * w;
    const y = y0 + (top - y0) * (1 - Math.pow((t - 0.45) * 1.9, 2)) * (closed ? 0.95 : 1.02);
    const len = (long ? 34 : 14) + (long ? 52 : 10) * Math.pow(t, 1.6);
    const ang = -1.45 + t * 0.95;                                  // verticaux au centre, couchés vers l'extérieur
    const tipX = x + Math.cos(ang) * len * 0.55 + len * 0.55 * t, tipY = y - Math.abs(Math.sin(ang)) * len * 0.85 - (closed ? -8 : 0);
    const bw = long ? 7 - 2 * (1 - t) : 4;
    // cil effilé (forme pleine, courbée)
    ctx.beginPath(); ctx.moveTo(x - bw, y + 4);
    ctx.quadraticCurveTo(x + (tipX - x) * 0.2 - bw, y + (tipY - y) * 0.7, tipX, tipY);
    ctx.quadraticCurveTo(x + (tipX - x) * 0.35 + bw, y + (tipY - y) * 0.6, x + bw, y + 4);
    ctx.closePath(); ctx.fill();
  }
}

// ---------------------------------------------------------------- sourcils
function brow(ctx, st, e, side) {
  const cx = S / 2 + side * (st.eyeX + 4), base = st.eyeY - st.browGap + e.browY + (side < 0 ? e.browLeft : e.browRight);
  const L = st.eyeW * 1.15, th = st.browThick;
  const tilt = e.browTilt; // >0 : intérieur relevé (triste) ; <0 : froncé (colère)
  const inner = { x: cx - side * L * 0.95, y: base + 8 - tilt };
  const peak = { x: cx + side * L * 0.25, y: base - 16 - tilt * 0.2 };
  const outer = { x: cx + side * L * 1.08, y: base + 14 + tilt * 0.4 };
  const g = ctx.createLinearGradient(inner.x, 0, outer.x, 0);
  g.addColorStop(0, hexA(st.brow, 0.75)); g.addColorStop(0.4, st.brow); g.addColorStop(1, st.brow);
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(inner.x, inner.y - th * 0.55);
  ctx.quadraticCurveTo(peak.x - side * L * 0.4, peak.y - th * 0.6, peak.x, peak.y - th * 0.45);
  ctx.quadraticCurveTo(outer.x - side * L * 0.25, outer.y - th * 0.5, outer.x, outer.y);
  ctx.quadraticCurveTo(outer.x - side * L * 0.3, outer.y - th * 0.05, peak.x, peak.y + th * 0.45);
  ctx.quadraticCurveTo(peak.x - side * L * 0.45, peak.y + th * 0.4, inner.x, inner.y + th * 0.5);
  ctx.closePath(); ctx.fill();
  // poils
  ctx.strokeStyle = hexA(st.brow, 0.6); ctx.lineWidth = 2;
  const r = rng(side + 9);
  for (let i = 0; i < 26; i++) { const t = i / 25; const x = inner.x + (outer.x - inner.x) * t; const y = inner.y + (outer.y - inner.y) * t - Math.sin(t * Math.PI) * 18; ctx.beginPath(); ctx.moveTo(x, y + th * 0.4); ctx.lineTo(x + side * (8 + r() * 6), y - th * 0.45); ctx.stroke(); }
}

// ---------------------------------------------------------------- joues, nez
function blushAndFreckles(ctx, st, e) {
  for (const side of [-1, 1]) {
    const x = S / 2 + side * (st.eyeX + 20), y = st.eyeY + 140;
    const g = ctx.createRadialGradient(x, y, 5, x, y, 150);
    const a = 1 + e.blushPlus;
    g.addColorStop(0, st.blush.replace(/[\d.]+\)$/, m => `${Math.min(0.9, parseFloat(m) * a)})`)); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 160, y - 160, 320, 320);
  }
  if (st.freckles) {
    const r = rng(77); ctx.fillStyle = 'rgba(110,60,35,0.55)';
    for (let i = 0; i < 46 * st.freckles; i++) {
      const side = r() < 0.5 ? -1 : 1; const x = S / 2 + side * (50 + r() * 210), y = st.eyeY + st.eyeH * 0.9 + 10 + r() * 80 - Math.abs(x - S / 2) * 0.1;
      ctx.beginPath(); ctx.arc(x, y, 2.5 + r() * 2.5, 0, 7); ctx.fill();
    }
  }
}

function noseShade(ctx, st) {
  // le nez est en 3D ; on ajoute ombre douce et narines
  const y = st.eyeY + 95;
  const g = ctx.createRadialGradient(S / 2, y + 20, 4, S / 2, y + 20, 60);
  g.addColorStop(0, hexA(st.skinShade, 0.35)); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(S / 2 - 70, y - 50, 140, 140);
  ctx.fillStyle = hexA(st.skinShade, 0.8);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(S / 2 + s * 17, y + 36, 9, 5, s * 0.4, 0, 7); ctx.fill(); }
}

// ---------------------------------------------------------------- bouche
function mouth(ctx, st, e) {
  const cx = S / 2, cy = st.mouthY;
  const W = 92 * st.lipW * e.mouthW, sm = e.smile, op = e.open;
  ctx.save(); ctx.translate(cx, cy);
  const corner = -sm * 22; // coins relevés si sourire
  const lipCol = st.lips, dark = st.lipsDark;

  if (e.mouth === 'closed' || e.mouth === 'smile' || e.mouth === 'flat' || e.mouth === 'sad' || e.mouth === 'smirk' || e.mouth === 'wavy') {
    const full = st.lipFull;
    const cw = e.mouth === 'smile' ? W * 1.12 : W;
    const lc = e.mouth === 'smirk' ? [corner * 0.2, corner * 1.4] : [corner, corner];
    // lèvre supérieure (arc de Cupidon)
    const up = () => { ctx.beginPath(); ctx.moveTo(-cw, lc[0]); ctx.bezierCurveTo(-cw * 0.6, -26 * full, -cw * 0.25, -30 * full, 0, -18 * full); ctx.bezierCurveTo(cw * 0.25, -30 * full, cw * 0.6, -26 * full, cw, lc[1]); ctx.quadraticCurveTo(0, 4 + sm * 6, -cw, lc[0]); ctx.closePath(); };
    const lo = () => { ctx.beginPath(); ctx.moveTo(-cw, lc[0]); ctx.quadraticCurveTo(0, 4 + sm * 6, cw, lc[1]); ctx.bezierCurveTo(cw * 0.6, 44 * full, -cw * 0.6, 44 * full, -cw, lc[0]); ctx.closePath(); };
    if (st.lipsNatural) { // lèvres d'homme : discrètes
      ctx.strokeStyle = hexA(dark, 0.9); ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-cw * 0.85, lc[0]); ctx.quadraticCurveTo(0, 6 + sm * 10 + (e.mouth === 'sad' ? -14 : 0), cw * 0.85, lc[1]); ctx.stroke();
      ctx.fillStyle = hexA(lipCol, 0.35); lo(); ctx.fill();
    } else {
      let g = ctx.createLinearGradient(0, -30, 0, 4); g.addColorStop(0, dark); g.addColorStop(1, lipCol);
      ctx.fillStyle = g; up(); ctx.fill();
      g = ctx.createLinearGradient(0, 0, 0, 44 * full); g.addColorStop(0, shade(lipCol, -0.15)); g.addColorStop(0.5, lipCol); g.addColorStop(1, dark);
      ctx.fillStyle = g; lo(); ctx.fill();
      // ligne entre les lèvres
      ctx.strokeStyle = shade(dark, -0.4); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-cw, lc[0]); ctx.quadraticCurveTo(0, 4 + sm * 6 + (e.mouth === 'sad' ? -12 : 0), cw, lc[1]); ctx.stroke();
      // brillant (gloss)
      if (st.lipGloss) {
        ctx.fillStyle = `rgba(255,255,255,${0.55 * st.lipGloss})`;
        ctx.beginPath(); ctx.ellipse(-cw * 0.25, 20 * full, cw * 0.22, 6, -0.1, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cw * 0.22, 18 * full, cw * 0.12, 4, 0.1, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${0.35 * st.lipGloss})`;
        ctx.beginPath(); ctx.ellipse(-cw * 0.28, -14 * full, cw * 0.14, 4, 0.2, 0, 7); ctx.fill();
      }
    }
    // fossettes de sourire
    if (sm > 0.3) { ctx.strokeStyle = hexA(st.skinShade, 0.45); ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (cw + 10), lc[0] - 4, 14, s > 0 ? 2.2 : -0.7, s > 0 ? 3.6 : 0.8); ctx.stroke(); } }
    ctx.restore(); return;
  }

  // bouches ouvertes : 'o', 'grin', 'teeth'
  const ow = e.mouth === 'o' ? W * 0.62 : W * 1.0, oh = 18 + 70 * op;
  const top = e.mouth === 'grin' ? -10 + corner * 0.3 : -oh * 0.45;
  const shapeOpen = () => {
    ctx.beginPath();
    if (e.mouth === 'grin') { // large sourire en D
      ctx.moveTo(-ow, corner); ctx.quadraticCurveTo(0, top - 10, ow, corner); ctx.bezierCurveTo(ow * 0.8, oh * 1.55, -ow * 0.8, oh * 1.55, -ow, corner);
    } else ctx.ellipse(0, 6, ow, oh * 0.62, 0, 0, 7);
    ctx.closePath();
  };
  ctx.save(); shapeOpen(); ctx.clip();
  ctx.fillStyle = '#3a1210'; ctx.fillRect(-200, -200, 400, 400);
  ctx.fillStyle = '#c95c6a'; ctx.beginPath(); ctx.ellipse(0, oh * 0.75, ow * 0.7, oh * 0.45, 0, 0, 7); ctx.fill(); // langue
  ctx.fillStyle = '#fbf6f0'; ctx.fillRect(-ow, e.mouth === 'grin' ? top - 20 : -oh * 0.7, ow * 2, e.mouth === 'grin' ? 34 : 18); // dents du haut
  if (e.mouth === 'teeth') { ctx.fillRect(-ow, oh * 0.25, ow * 2, 20); }
  ctx.restore();
  // lèvres autour
  ctx.lineWidth = st.lipsNatural ? 6 : 13; ctx.strokeStyle = st.lipsNatural ? hexA(st.lipsDark, 0.8) : st.lips;
  shapeOpen(); ctx.stroke();
  if (!st.lipsNatural && st.lipGloss) { ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-ow * 0.3, oh * 0.62 + 8, ow * 0.18, 4, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}

function tears(ctx, st, e) {
  for (const side of [-1, 1]) {
    const x = S / 2 + side * (st.eyeX - 20), y0 = st.eyeY + st.eyeH * 0.7;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + 220 * e.tears);
    g.addColorStop(0, 'rgba(220,235,255,0.85)'); g.addColorStop(1, 'rgba(220,235,255,0.15)');
    ctx.strokeStyle = g; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.bezierCurveTo(x - side * 6, y0 + 60, x + side * 10, y0 + 140, x, y0 + 220 * e.tears); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 3, y0 + 10); ctx.lineTo(x - 4, y0 + 90 * e.tears); ctx.stroke();
    // ligne d'eau sur la paupière inférieure
    ctx.strokeStyle = 'rgba(230,240,255,0.7)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(S / 2 + side * (st.eyeX - st.eyeW * 0.8), st.eyeY + st.eyeH * 0.55); ctx.quadraticCurveTo(S / 2 + side * st.eyeX, st.eyeY + st.eyeH * 0.85, S / 2 + side * (st.eyeX + st.eyeW * 0.8), st.eyeY + st.eyeH * 0.5); ctx.stroke();
  }
}

function wrinkles(ctx, st) {
  ctx.strokeStyle = hexA(st.skinShade, 0.35 * st.wrinkles); ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = S / 2 + s * (st.eyeX + st.eyeW + 10), y = st.eyeY;
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x, y + k * 16); ctx.lineTo(x + s * 28, y + k * 22 - 4); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(S / 2 + s * st.eyeX, st.eyeY + st.eyeH + 22, st.eyeW * 0.6, 0.4, 2.7); ctx.stroke(); // poches
    ctx.beginPath(); ctx.moveTo(S / 2 + s * 70, st.eyeY + 175); ctx.quadraticCurveTo(S / 2 + s * 120, st.mouthY - 10, S / 2 + s * 120, st.mouthY + 30); ctx.stroke(); // sillons
  }
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(S / 2 - 140, st.eyeY - st.browGap - 70 - k * 22); ctx.quadraticCurveTo(S / 2, st.eyeY - st.browGap - 82 - k * 22, S / 2 + 140, st.eyeY - st.browGap - 70 - k * 22); ctx.stroke(); }
}

// Baby hair : bord des cheveux plaqué en festons (vagues pleines + fines lignes), collé à la naissance des cheveux.
function babyHair(ctx, st) {
  const { y = 136, color = '#1d120c', lobes = 3 } = st.babyHair;
  for (const s of [-1, 1]) {
    for (let k = 0; k < lobes; k++) {
      const x0 = S / 2 + s * (18 + k * 92), x1 = x0 + s * 92, yy = y + k * 14;
      const dep = 34 + k * 4;
      // feston plein
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(x0, yy - 30);
      ctx.lineTo(x0, yy);
      ctx.bezierCurveTo(x0 + s * 10, yy + dep, x1 - s * 26, yy + dep * 1.15, x1 - s * 8, yy + dep * 0.35);
      ctx.quadraticCurveTo(x1 - s * 30, yy + dep * 0.55, x1 - s * 40, yy + dep * 0.1);
      ctx.lineTo(x1, yy - 30); ctx.closePath(); ctx.fill();
      // fines lignes de mèches qui suivent la vague
      ctx.strokeStyle = 'rgba(255,230,210,0.16)'; ctx.lineWidth = 1.6;
      for (let l = 1; l < 6; l++) {
        const o = l / 6;
        ctx.beginPath(); ctx.moveTo(x0 + s * 4, yy - 4);
        ctx.bezierCurveTo(x0 + s * 12, yy + dep * o, x1 - s * 30, yy + dep * 1.05 * o, x1 - s * 10, yy + dep * 0.3 * o);
        ctx.stroke();
      }
    }
  }
}

// ---------------------------------------------------------------- utilitaires couleur
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
export function hexA(hex, a) {
  if (hex.startsWith('rgb')) return hex.replace('rgb(', 'rgba(').replace(')', `,${a})`);
  const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
