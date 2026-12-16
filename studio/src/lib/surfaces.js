// Textures procédurales pour les décors : pavés, briques, enduit, parquet, tuiles, herbe, bitume, papier peint.
// Chaque fonction renvoie { map, normalMap, roughnessMap? } à étaler dans un MeshStandard/Physical.
import * as THREE from 'three';
import { canvas, rng, tex, normalFromHeight } from './textures.js';

function noise(ctx, w, h, amp, seed, size = 2, alpha = 1) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / (size * size * 3); i++) {
    const v = (r() - 0.5) * amp * alpha;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    ctx.fillRect(r() * w, r() * h, size, size);
  }
}
function blotches(ctx, w, h, color, n, rmin, rmax, seed, a = 0.08) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rmin + r() * (rmax - rmin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, color.replace('A', a)); g.addColorStop(1, color.replace('A', 0));
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
const pack = (c, hc, repeat, strength = 2) => ({ map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, strength), { repeat, srgb: false }) });
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };

// Pavés arrondis, joints sombres (rues, places).
export function cobble(color = '#b9a58a', { repeat = [6, 6], size = 512, seed = 3 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = '#5d5246'; x.fillRect(0, 0, size, size); h.fillStyle = '#000'; h.fillRect(0, 0, size, size);
  const r = rng(seed), rows = 8, cell = size / rows;
  for (let j = 0; j < rows; j++) for (let i = -1; i <= rows; i++) {
    const off = (j % 2) * cell * 0.5, w = cell * (0.82 + r() * 0.12), hh = cell * (0.8 + r() * 0.1);
    const cx = i * cell + off + cell / 2, cy = j * cell + cell / 2;
    x.fillStyle = shadeHex(color, (r() - 0.5) * 0.12);
    x.beginPath(); x.roundRect(cx - w / 2, cy - hh / 2, w, hh, cell * 0.22); x.fill();
    const g = h.createRadialGradient(cx, cy, 0, cx, cy, w * 0.6); g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#aaa'); g.addColorStop(1, '#333');
    h.fillStyle = g; h.beginPath(); h.roundRect(cx - w / 2, cy - hh / 2, w, hh, cell * 0.22); h.fill();
  }
  noise(x, size, size, 0.12, seed + 1);
  return pack(c, hc, repeat, 3);
}

// Briques (soubassements, immeubles).
export function bricks(color = '#b5654a', { repeat = [3, 3], size = 512, seed = 5, mortar = '#d8cdbd' } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = mortar; x.fillRect(0, 0, size, size); h.fillStyle = '#222'; h.fillRect(0, 0, size, size);
  const r = rng(seed), rows = 16, bh = size / rows, bw = bh * 2.1, m = bh * 0.14;
  for (let j = 0; j < rows; j++) for (let i = -1; i < size / bw + 1; i++) {
    const bx = i * bw + (j % 2) * bw / 2;
    x.fillStyle = shadeHex(color, (r() - 0.5) * 0.14); x.fillRect(bx + m / 2, j * bh + m / 2, bw - m, bh - m);
    h.fillStyle = '#ccc'; h.fillRect(bx + m / 2, j * bh + m / 2, bw - m, bh - m);
  }
  noise(x, size, size, 0.16, seed + 2);
  return pack(c, hc, repeat, 2.5);
}

// Enduit de façade, légèrement taché.
export function plaster(color = '#efd9b4', { repeat = [2, 2], size = 512, seed = 7 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, size, size);
  blotches(x, size, size, 'rgba(120,90,60,A)', 30, 20, 90, seed, 0.06);
  blotches(x, size, size, 'rgba(255,255,255,A)', 20, 20, 80, seed + 1, 0.08);
  noise(x, size, size, 0.07, seed + 2, 2);
  h.fillStyle = '#808080'; h.fillRect(0, 0, size, size); noise(h, size, size, 0.5, seed + 3, 2);
  return pack(c, hc, repeat, 0.8);
}

// Parquet en lames.
export function planks(color = '#b07a4a', { repeat = [3, 3], size = 512, seed = 9 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  h.fillStyle = '#ddd'; h.fillRect(0, 0, size, size);
  const r = rng(seed), n = 8, pw = size / n;
  for (let i = 0; i < n; i++) {
    let y = -r() * size;
    while (y < size) {
      const L = size * (0.4 + r() * 0.5);
      x.fillStyle = shadeHex(color, (r() - 0.5) * 0.12); x.fillRect(i * pw, y, pw, L);
      for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.08})`; x.lineWidth = 1 + r() * 2; const gx = i * pw + r() * pw; x.beginPath(); x.moveTo(gx, y); x.bezierCurveTo(gx + 4, y + L / 3, gx - 4, y + L * 0.6, gx + (r() - 0.5) * 6, y + L); x.stroke(); }
      x.fillStyle = 'rgba(40,20,8,0.55)'; x.fillRect(i * pw, y, pw, 2); h.fillStyle = '#333'; h.fillRect(i * pw, y, pw, 3);
      y += L;
    }
    x.fillStyle = 'rgba(40,20,8,0.5)'; x.fillRect(i * pw, 0, 2, size); h.fillStyle = '#333'; h.fillRect(i * pw, 0, 3, size);
  }
  return pack(c, hc, repeat, 1.5);
}

// Tuiles de toit en écailles.
export function roofTiles(color = '#c0603e', { repeat = [4, 4], size = 256, seed = 11 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = shadeHex(color, -0.18); x.fillRect(0, 0, size, size); h.fillStyle = '#000'; h.fillRect(0, 0, size, size);
  const r = rng(seed), rows = 8, tw = size / 6, th = size / rows;
  for (let j = 0; j < rows + 1; j++) for (let i = -1; i < 7; i++) {
    const cx = i * tw + (j % 2) * tw / 2 + tw / 2, cy = j * th;
    x.fillStyle = shadeHex(color, (r() - 0.5) * 0.1);
    x.beginPath(); x.moveTo(cx - tw / 2, cy - th); x.lineTo(cx - tw / 2, cy); x.arc(cx, cy, tw / 2, Math.PI, 0, true); x.lineTo(cx + tw / 2, cy - th); x.fill();
    const g = h.createLinearGradient(0, cy - th, 0, cy + tw / 2); g.addColorStop(0, '#444'); g.addColorStop(1, '#fff');
    h.fillStyle = g; h.beginPath(); h.moveTo(cx - tw / 2, cy - th); h.lineTo(cx - tw / 2, cy); h.arc(cx, cy, tw / 2, Math.PI, 0, true); h.lineTo(cx + tw / 2, cy - th); h.fill();
  }
  noise(x, size, size, 0.1, seed);
  return pack(c, hc, repeat, 2.5);
}

export function grass(color = '#7fae4e', { repeat = [8, 8], size = 256, seed = 13 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, size, size);
  blotches(x, size, size, 'rgba(40,80,20,A)', 25, 10, 50, seed, 0.15);
  blotches(x, size, size, 'rgba(230,240,120,A)', 20, 10, 40, seed + 1, 0.12);
  const r = rng(seed + 2);
  for (let i = 0; i < 2500; i++) { x.fillStyle = r() > 0.5 ? 'rgba(30,70,15,0.25)' : 'rgba(210,235,140,0.25)'; x.fillRect(r() * size, r() * size, 1, 3); }
  h.fillStyle = '#808080'; h.fillRect(0, 0, size, size); noise(h, size, size, 0.8, seed + 3, 1);
  return pack(c, hc, repeat, 1);
}

export function asphalt(color = '#5b5a5e', { repeat = [4, 4], size = 256, seed = 15 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, size, size); noise(x, size, size, 0.25, seed, 1); noise(x, size, size, 0.12, seed + 1, 3);
  h.fillStyle = '#808080'; h.fillRect(0, 0, size, size); noise(h, size, size, 0.6, seed + 2, 1);
  return pack(c, hc, repeat, 1);
}

// Dalles de trottoir.
export function slabs(color = '#cfc6b8', { repeat = [4, 4], size = 256, seed = 17 } = {}) {
  const c = canvas(size), x = c.getContext('2d'), hc = canvas(size), h = hc.getContext('2d');
  const r = rng(seed), n = 2, s = size / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { x.fillStyle = shadeHex(color, (r() - 0.5) * 0.06); x.fillRect(i * s, j * s, s, s); }
  noise(x, size, size, 0.1, seed, 2);
  x.strokeStyle = 'rgba(70,60,50,0.5)'; x.lineWidth = 3; h.fillStyle = '#ccc'; h.fillRect(0, 0, size, size); h.strokeStyle = '#222'; h.lineWidth = 4;
  for (let i = 0; i <= n; i++) for (const g of [x, h]) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, size); g.moveTo(0, i * s); g.lineTo(size, i * s); g.stroke(); }
  return pack(c, hc, repeat, 2);
}

// Papier peint à motif (chambre).
export function wallpaper(base = '#f3d9d6', motif = '#e7b8b5', { repeat = [3, 3], size = 256, seed = 19 } = {}) {
  const c = canvas(size), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  x.fillStyle = motif;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const cx = i * size / 4 + (j % 2) * size / 8 + size / 8, cy = j * size / 4 + size / 8;
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 6, 4, a, 0, 7); x.fill(); }
    x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(cx, cy, 3.5, 0, 7); x.fill(); x.fillStyle = motif;
  }
  noise(x, size, size, 0.04, seed, 2);
  return { map: tex(c, { repeat }) };
}

// Ciel en dégradé (fond de scène).
export function skyTexture(top = '#7fb6e8', mid = '#cfe4f2', bottom = '#fbe3c2') {
  const c = canvas(16, 512), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// Texte peint (enseignes, banderoles, affiches).
export function signTexture(text, { bg = '#2d4a3e', fg = '#f6e7c1', w = 1024, h = 256, font = 'bold 150px Georgia, serif', border = null } = {}) {
  const c = canvas(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  if (border) { x.strokeStyle = border; x.lineWidth = 14; x.strokeRect(16, 16, w - 32, h - 32); }
  x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = parseInt(font.match(/(\d+)px/)[1]);
  while (x.measureText(text).width > w * 0.88 && size > 20) { size -= 6; x.font = font.replace(/\d+px/, size + 'px'); }
  x.fillText(text, w / 2, h / 2 + size * 0.05);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
