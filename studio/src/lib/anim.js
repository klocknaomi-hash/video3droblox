// Petits outils d'animation (déterministes : même frame = même image).
import * as THREE from 'three';
import { EXPRESSIONS } from './face.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  inOut: (t) => t * t * (3 - 2 * t),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  // dépasse puis revient (pour une croissance « pop »)
  back: (t) => { const c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
export const vlerp = (a, b, t) => new THREE.Vector3().lerpVectors(a, b, t);
// Bruit doux pseudo-aléatoire (pour la caméra à l'épaule).
export const wobble = (t, seed = 0) => Math.sin(t * 1.3 + seed) * 0.6 + Math.sin(t * 2.7 + seed * 2.1) * 0.3 + Math.sin(t * 5.1 + seed * 0.7) * 0.1;

// Visage : expression + clignement + bouche qui parle.
export function face(rig, name, t, { talk = false, blinkSeed = 0, look = null, extra = {} } = {}) {
  const e = { ...(EXPRESSIONS[name] || {}), ...extra };
  const ph = (t + blinkSeed * 0.77) % 3.1;
  if (ph < 0.12 && !e.eyeSmile) e.eyeOpen = 0.08;
  if (talk) {
    const k = Math.floor(t * 9 + blinkSeed) % 4;
    const m = [EXPRESSIONS.parleA, EXPRESSIONS.parleE, EXPRESSIONS.parleO, { mouth: 'closed', open: 0 }][k];
    if (name === 'rire' || name === 'sourire') Object.assign(e, { open: (m.open || 0) + 0.2 });
    else Object.assign(e, m);
  }
  if (look) { e.lookX = look[0]; e.lookY = look[1]; }
  rig.setExpression(e);
}

// Respiration et micro-mouvements quand le personnage ne fait rien.
export function idle(rig, t, { seed = 0, arms = 0.08, headAmp = 1 } = {}) {
  const b = Math.sin(t * 2.2 + seed);
  rig.torso.scale.y = 1 + b * 0.008;
  rig.pose({
    armL: [Math.sin(t * 1.1 + seed) * 0.03, 0, -arms - b * 0.015],
    armR: [Math.sin(t * 1.2 + seed + 1) * 0.03, 0, arms + b * 0.015],
    head: [Math.sin(t * 0.9 + seed) * 0.03 * headAmp, Math.sin(t * 0.6 + seed * 2) * 0.08 * headAmp, Math.sin(t * 0.7 + seed) * 0.02 * headAmp],
  });
}

// Marche : jambes et bras en balancier, petit rebond. speed en unités/s le long de la direction dir.
export function walk(rig, t, { from, dir, speed = 4, seed = 0, scale = 1 } = {}) {
  const ph = t * speed * 0.55 / scale + seed;
  const s = Math.sin(ph * Math.PI);
  rig.pose({ legL: [s * 0.5, 0, 0], legR: [-s * 0.5, 0, 0], armL: [-s * 0.45, 0, -0.08], armR: [s * 0.45, 0, 0.08], head: [0, 0, s * 0.03] });
  const p = from.clone().addScaledVector(dir.clone().normalize(), t * speed);
  p.y += Math.abs(Math.cos(ph * Math.PI)) * 0.08 * scale;
  rig.root.position.copy(p);
  rig.root.rotation.y = Math.atan2(dir.x, dir.z);
}

// Assis (style bloc : jambes droites vers l'avant).
export function sit(rig, seatY) {
  rig.root.position.y = seatY - rig.dims.legH + 0.15;
  rig.pose({ legL: [-Math.PI / 2, 0, 0.03], legR: [-Math.PI / 2, 0, -0.03] });
}

// Croissance « pop » : de s0 à s1 au temps t0, avec dépassement.
export function growScale(t, t0, s0, s1, dur = 0.35) {
  if (t <= t0) return s0;
  const k = clamp((t - t0) / dur);
  return lerp(s0, s1, ease.back(k));
}

// Fait regarder un personnage vers un point (rotation Y du corps).
export function faceTowards(rig, p) {
  const d = p.clone().sub(rig.root.position);
  rig.root.rotation.y = Math.atan2(d.x, d.z);
}
