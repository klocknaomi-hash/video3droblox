// Textures procédurales (canvas) : tissus, denim, maille, côtes, bruit.
// Tout est généré en code : aucune image externe.
import * as THREE from 'three';

export function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Générateur pseudo-aléatoire stable (mêmes textures à chaque rendu = pas de scintillement).
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function tex(c, { repeat = [1, 1], srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Carte de normales depuis un canvas de hauteurs (gris).
export function normalFromHeight(hc, strength = 2) {
  const w = hc.width, h = hc.height;
  const src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h); const ctx = out.getContext('2d');
  const img = ctx.createImageData(w, h); const d = img.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
    const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function fillNoise(ctx, w, h, base, amp, seed = 3, size = 1) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < (w * h) / (size * size * 2); i++) {
    const v = (r() - 0.5) * amp;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    ctx.fillRect(r() * w, r() * h, size, size);
  }
}

// Tissu générique (coton, molleton) : couleur + grain fin.
export function fabric(color, { seed = 1, grain = 0.10, size = 256, repeat = [3, 3] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  fillNoise(ctx, size, size, color, grain, seed, 2);
  const hc = canvas(size); const hx = hc.getContext('2d');
  fillNoise(hx, size, size, '#808080', 0.35, seed + 7, 2);
  return { map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, 1.2), { repeat, srgb: false }) };
}

// Denim : sergé diagonal, délavé, avec variations.
export function denim(color = '#6f86a8', { seed = 5, size = 512, repeat = [2, 2] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, size, size);
  const r = rng(seed);
  // délavage en taches douces
  for (let i = 0; i < 40; i++) {
    const g = ctx.createRadialGradient(r() * size, r() * size, 0, r() * size, r() * size, 40 + r() * 90);
    g.addColorStop(0, `rgba(255,255,255,${0.05 + r() * 0.08})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  }
  // sergé
  ctx.lineWidth = 1.4;
  for (let i = -size; i < size * 2; i += 4) {
    ctx.strokeStyle = `rgba(20,30,60,${0.10 + r() * 0.10})`;
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + size * 0.5, size); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`;
    ctx.beginPath(); ctx.moveTo(i + 2, 0); ctx.lineTo(i + 2 + size * 0.5, size); ctx.stroke();
  }
  const hc = canvas(size); const hx = hc.getContext('2d');
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, size, size); hx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 4) { hx.strokeStyle = '#b0b0b0'; hx.beginPath(); hx.moveTo(i, 0); hx.lineTo(i + size * 0.5, size); hx.stroke(); }
  return { map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, 1.5), { repeat, srgb: false }) };
}

// Côtes verticales (crop top côtelé, poignets, bas de sweat).
export function ribbed(color, { seed = 2, size = 256, ribs = 24, repeat = [2, 1] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  fillNoise(ctx, size, size, color, 0.06, seed, 2);
  const hc = canvas(size); const hx = hc.getContext('2d');
  for (let x = 0; x < size; x++) { const v = 128 + 90 * Math.sin((x / size) * ribs * Math.PI * 2); hx.fillStyle = `rgb(${v},${v},${v})`; hx.fillRect(x, 0, 1, size); }
  for (let x = 0; x < size; x++) { const v = 0.10 * Math.sin((x / size) * ribs * Math.PI * 2); ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; ctx.fillRect(x, 0, 1, size); }
  return { map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, 2.5), { repeat, srgb: false }) };
}

// Maille torsadée (gilet de la grand-mère).
export function cableKnit(color, { size = 256, repeat = [3, 3] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  const hc = canvas(size); const hx = hc.getContext('2d');
  hx.fillStyle = '#606060'; hx.fillRect(0, 0, size, size);
  const col = size / 4;
  for (let k = 0; k < 4; k++) {
    const cx = col * k + col / 2;
    for (let y = -16; y < size + 16; y += 16) {
      for (const s of [-1, 1]) {
        const g = hx.createLinearGradient(cx - 14, y, cx + 14, y + 16);
        g.addColorStop(0, '#707070'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#707070');
        hx.strokeStyle = g; hx.lineWidth = 9; hx.lineCap = 'round';
        hx.beginPath(); hx.moveTo(cx - 10 * s, y); hx.quadraticCurveTo(cx, y + 8, cx + 10 * s, y + 16); hx.stroke();
      }
    }
    hx.fillStyle = '#404040'; hx.fillRect(col * k, 0, 4, size);
  }
  ctx.fillStyle = color; ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.35; ctx.drawImage(hc, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  return { map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, 3), { repeat, srgb: false }) };
}

// Rayures horizontales (t-shirt marinière de l'enfant).
export function stripes(a, b, { size = 256, n = 8, repeat = [1, 2] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? b : a; ctx.fillRect(0, (i * size) / n, size, size / n + 1); }
  fillNoiseOver(ctx, size, 0.05);
  return { map: tex(c, { repeat }) };
}

function fillNoiseOver(ctx, size, amp) {
  const r = rng(9);
  for (let i = 0; i < size * size / 8; i++) { const v = (r() - 0.5) * amp; ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; ctx.fillRect(r() * size, r() * size, 2, 2); }
}

// Mèches de cheveux : stries longitudinales (pour calottes, chignons, mèches).
export function hairStrands(color, { size = 256, repeat = [4, 1], seed = 4, contrast = 0.35 } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, size, size);
  const hc = canvas(size); const hx = hc.getContext('2d');
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, size, size);
  const r = rng(seed);
  for (let i = 0; i < size * 1.5; i++) {
    const x = r() * size, w = 1 + r() * 2, v = r();
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * contrast})` : `rgba(0,0,0,${(0.5 - v) * contrast * 1.4})`;
    ctx.fillRect(x, 0, w, size);
    const g = Math.floor(60 + v * 160); hx.fillStyle = `rgb(${g},${g},${g})`; hx.fillRect(x, 0, w, size);
  }
  return { map: tex(c, { repeat }), normalMap: tex(normalFromHeight(hc, 1.6), { repeat, srgb: false }) };
}

// Tresse : chevrons alternés, pour donner l'aspect « tressé » aux mèches.
export function braidPattern(color, { size = 256 } = {}) {
  const c = canvas(size, size); const ctx = c.getContext('2d');
  const hc = canvas(size, size); const hx = hc.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, size, size);
  hx.fillStyle = '#202020'; hx.fillRect(0, 0, size, size);
  const step = size / 4;
  for (let y = -step; y < size + step; y += step) {
    for (const side of [0, 1]) {
      const yy = y + side * step / 2;
      const x0 = side ? size * 0.5 : 0, x1 = side ? size : size * 0.5;
      const g = hx.createLinearGradient(0, yy, 0, yy + step);
      g.addColorStop(0, '#303030'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#303030');
      hx.fillStyle = g;
      hx.beginPath(); hx.ellipse((x0 + x1) / 2, yy + step / 2, (x1 - x0) * 0.55, step * 0.62, side ? -0.5 : 0.5, 0, Math.PI * 2); hx.fill();
      const gc = ctx.createLinearGradient(0, yy, 0, yy + step);
      gc.addColorStop(0, 'rgba(0,0,0,0.35)'); gc.addColorStop(0.45, 'rgba(255,255,255,0.12)'); gc.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = gc;
      ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, yy + step / 2, (x1 - x0) * 0.55, step * 0.62, side ? -0.5 : 0.5, 0, Math.PI * 2); ctx.fill();
      // fines stries de cheveux dans chaque maillon
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * (x1 - x0) / 6, yy); ctx.lineTo(x0 + (k + 2) * (x1 - x0) / 6, yy + step); ctx.stroke(); }
    }
  }
  return { map: tex(c, { repeat: [1, 1] }), normalMap: tex(normalFromHeight(hc, 4), { repeat: [1, 1], srgb: false }) };
}

// Tartan (jupe écossaise preppy) : bandes croisées semi-transparentes.
export function tartan(base = '#1f2a4a', bands = [['#2f5a3a', 0.5], ['#c8b27a', 0.06], ['#8a1f2a', 0.04]], { size = 256, repeat = [2, 2] } = {}) {
  const c = canvas(size); const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.55;
  let o = size * 0.08;
  for (const [col, w] of bands) { ctx.fillStyle = col; const ww = w * size * 0.5; ctx.fillRect(o, 0, ww, size); ctx.fillRect(0, o, size, ww); o += ww + size * 0.12; }
  ctx.globalAlpha = 1;
  return { map: tex(c, { repeat }) };
}
