// Rend une liste de frames (une par plan par défaut) en petite taille et les assemble en planche.
//   node tools/probe.mjs <sortie.jpg> [largeur=270] [frames séparées par des virgules]
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [out = 'out/probe.jpg', w = 270, list = ''] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const p = await browser.newPage();
p.on('pageerror', (e) => console.log('[erreur]', e.message));
p.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
await p.goto('file://' + resolve('film.html') + '?w=' + w);
await p.waitForFunction('window.READY === true', null, { timeout: 120000 });
const frames = list ? list.split(',').map(Number) : await p.evaluate(() => window.SHOTS_MID());
const data = await p.evaluate(async (frames) => {
  const imgs = [];
  for (const n of frames) { let d = null; try { d = window.renderFrame(n); } catch (e) { d = 'ERR:' + e.message; } imgs.push([n, d]); }
  return imgs;
}, frames);
const errs = data.filter(([, d]) => !d || d.startsWith('ERR'));
errs.forEach(([n, d]) => console.log('frame', n, d));
const sheet = await p.evaluate(async ({ data, w }) => {
  const H = Math.round(w * 16 / 9), cols = 8, rows = Math.ceil(data.length / cols);
  const c = document.createElement('canvas'); c.width = cols * w; c.height = rows * (H + 22);
  const g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < data.length; i++) {
    const [n, d] = data[i]; const x = (i % cols) * w, y = Math.floor(i / cols) * (H + 22);
    if (d && !d.startsWith('ERR')) { const im = new Image(); im.src = d; await im.decode(); g.drawImage(im, x, y + 22, w, H); }
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText(`${window.shotAt(n / 30) + 1} · f${n}`, x + 6, y + 17);
  }
  return c.toDataURL('image/jpeg', 0.85);
}, { data, w: +w });
writeFileSync(out, Buffer.from(sheet.split(',')[1], 'base64'));
await browser.close();
console.log('ok', frames.length);
