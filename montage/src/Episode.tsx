import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, continueRender, delayRender } from 'remotion';

type Word = { w: string; s: number; e: number };
type Sticker = { t: number; dur?: number; kind: string; text?: string; x: number; y: number };
type Sfx = { t: number; src: string; v: number };
type Amb = { from: number; to: number; src: string; v: number; at: number };
type Accel = { flashes: number[]; segments: { from: number; to: number }[] };

// Effet signature d'accélération (épisode 02) : intensité du flash au temps t (0 → 1 → 0 en ~0,4 s).
const flashK = (t: number, flashes: number[]) => Math.max(0, ...flashes.map((f) => {
  const d = t - f; return d < -0.04 || d > 0.45 ? 0 : d < 0.04 ? (d + 0.04) / 0.08 : Math.exp(-(d - 0.04) * 9);
}));
// Pendant l'accéléré : vignette bleu-violet qui pulse + pictogramme ▶▶ façon magnétoscope.
const AccelLayer: React.FC<{ accel: Accel }> = ({ accel }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const k = flashK(t, accel.flashes);
  const seg = accel.segments.find((s) => t >= s.from && t < s.to);
  const segK = seg ? Math.min(1, (t - seg.from) / 0.15, (seg.to - t) / 0.1) : 0;
  return (<>
    {segK > 0 && <AbsoluteFill style={{ boxShadow: `inset 0 0 ${220 + 40 * Math.sin(t * 18)}px ${60}px rgba(110,70,255,${0.55 * segK})`, pointerEvents: 'none' }} />}
    {segK > 0 && <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(255,255,255,${0.035 * segK}) 0 2px, transparent 2px 7px)` }} />}
    {segK > 0 && (
      <div style={{ position: 'absolute', left: 70, top: 150, opacity: segK * (Math.floor(t * 3) % 2 ? 1 : 0.55), display: 'flex', gap: 0,
        filter: 'drop-shadow(0 0 18px rgba(140,90,255,0.95)) drop-shadow(0 6px 0 rgba(0,0,0,0.6))' }}>
        <svg width="200" height="120" viewBox="0 0 200 120">
          <path d="M10 10 L95 60 L10 110 Z" fill="white" stroke="#1a1a1a" strokeWidth="9" strokeLinejoin="round" />
          <path d="M95 10 L180 60 L95 110 Z" fill="white" stroke="#1a1a1a" strokeWidth="9" strokeLinejoin="round" />
        </svg>
      </div>
    )}
    {k > 0 && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, rgba(235,225,255,${0.95 * k}) 0%, rgba(150,95,255,${0.8 * k}) 35%, rgba(60,120,255,${0.55 * k}) 75%, rgba(20,20,80,${0.4 * k}) 100%)`, mixBlendMode: 'screen' }} />}
  </>);
};

// Police des sous-titres (chargée depuis public/fonts).
const fontHandle = delayRender('police');
new FontFace('Montserrat', `url(${staticFile('fonts/Montserrat.ttf')})`, { weight: '100 900' }).load().then((f) => { (document.fonts as any).add(f); continueRender(fontHandle); });

const clean = (w: string) => w.replace(/[.,!?;:«»"“”…]/g, '').toUpperCase();

// Sous-titre mot par mot : blanc, contour noir épais, centré en bas (au-dessus de l'interface TikTok).
const Caption: React.FC<{ words: Word[] }> = ({ words }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  let i = -1;
  for (let k = 0; k < words.length; k++) if (words[k].s <= t + 0.02) i = k;
  if (i < 0) return null;
  const w = words[i]; const next = words[i + 1];
  const end = next ? Math.min(next.s, w.e + 0.6) : w.e + 0.4;
  if (t > end) return null;
  const pop = spring({ frame: Math.max(0, f - Math.round(w.s * fps)), fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  const scale = interpolate(pop, [0, 1], [0.8, 1], { extrapolateLeft: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1920 * 0.64, display: 'flex', justifyContent: 'center' }}>
      <div style={{ fontFamily: 'Montserrat', fontWeight: 900, fontSize: 96, color: 'white', letterSpacing: 1,
        WebkitTextStroke: '18px black', paintOrder: 'stroke fill', transform: `scale(${scale})`,
        textShadow: '0 6px 0 rgba(0,0,0,0.85)', lineHeight: 1 }}>{clean(w.w)}</div>
    </div>
  );
};

const Heart: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M50 88 C20 66 6 48 6 30 C6 16 17 6 30 6 C40 6 46 12 50 19 C54 12 60 6 70 6 C83 6 94 16 94 30 C94 48 80 66 50 88Z" fill="#ff3b6b" stroke="#fff" strokeWidth="7" />
    <ellipse cx="30" cy="28" rx="9" ry="6" fill="rgba(255,255,255,0.6)" transform="rotate(-30 30 28)" />
  </svg>
);

// Autocollants façon BD, posés sur le mot.
const StickerView: React.FC<{ s: Sticker }> = ({ s }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const k = spring({ frame: f, fps, config: { damping: 9, stiffness: 220, mass: 0.7 } });
  const life = Math.round((s.dur ?? 1.3) * fps); const out = interpolate(f, [life - 6, life], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const rot = s.kind === 'plus' ? -8 : s.kind === 'mesure' ? 4 : 0;
  const style: React.CSSProperties = { position: 'absolute', left: s.x * 1080, top: s.y * 1920, transform: `translate(-50%,-50%) scale(${k * out}) rotate(${rot + (1 - k) * 25}deg)` };
  if (s.kind === 'coeur') return <div style={style}><Heart size={190} /></div>;
  // onomatopée façon BD : texte jaune géant, sans cadre
  if (s.kind === 'onomato') return (
    <div style={{ ...style, transform: `${style.transform} rotate(-7deg)` }}>
      <div style={{ fontFamily: 'Montserrat', fontWeight: 900, fontSize: 150, color: '#ffe14a', letterSpacing: 4,
        WebkitTextStroke: '16px #1a1a1a', paintOrder: 'stroke fill', textShadow: '0 12px 0 rgba(0,0,0,0.5)', whiteSpace: 'nowrap' }}>{s.text}</div>
    </div>
  );
  // carte de présentation d'un personnage
  if (s.kind === 'carte') return (
    <div style={style}>
      <div style={{ fontFamily: 'Montserrat', fontWeight: 900, fontSize: 70, color: '#1a1a1a', background: 'white', padding: '12px 30px',
        borderRadius: 22, border: '7px solid #1a1a1a', boxShadow: '0 9px 0 rgba(0,0,0,0.4)', whiteSpace: 'nowrap' }}>{s.text}</div>
    </div>
  );
  const plus = s.kind === 'plus' || s.kind === 'or', gold = s.kind === 'or';
  return (
    <div style={style}>
      <div style={{ fontFamily: 'Montserrat', fontWeight: 900, fontSize: plus ? 112 : 104, color: gold ? '#fff6c8' : plus ? '#ffe14a' : 'white',
        background: gold ? 'linear-gradient(160deg,#ffd75a,#e0a21c 55%,#b87a0a)' : plus ? '#2bb24c' : '#ff3b6b', padding: '14px 36px', borderRadius: 34, border: '9px solid white',
        boxShadow: '0 10px 0 rgba(0,0,0,0.45)', WebkitTextStroke: '10px #1a1a1a', paintOrder: 'stroke fill', whiteSpace: 'nowrap' }}>
        {s.text}
      </div>
    </div>
  );
};

// Nappe d'ambiance d'un décor : fondu d'entrée/sortie court pour des changements de plan doux, sans « clac ».
const AmbLayer: React.FC<{ a: Amb; fps: number; total: number }> = ({ a, fps, total }) => {
  const X = 6; // frames de fondu enchaîné de part et d'autre de la coupe
  const from = Math.max(0, Math.round(a.from * fps) - X), to = Math.min(total, Math.round(a.to * fps) + X);
  const d = to - from;
  const fadeIn = from === 0 ? 1 : 2 * X, fadeOut = to >= total ? 8 : 2 * X;
  return (
    <Sequence from={from} durationInFrames={d} layout="none">
      <Audio src={staticFile(`ambiance/${a.src}.mp3`)} trimBefore={Math.round(a.at * fps)}
        volume={(f) => a.v * interpolate(f, [0, fadeIn, d - fadeOut, d], [from === 0 ? 1 : 0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
    </Sequence>
  );
};

type Musique = { src: string; v: number; coupes?: number[][]; fin?: number };
// Musique de fond : fondu d'entrée, coupures brèves (silences dramatiques), arrêt net au noir final.
const musicGain = (t: number, m: Musique) => {
  let g = Math.min(1, t / 1.5);
  for (const [a, b] of m.coupes ?? []) {
    if (t > a - 0.15 && t < b + 0.6) g *= t < a ? (a - t) / 0.15 : t < b ? 0 : (t - b) / 0.6;
  }
  if (m.fin !== undefined && t >= m.fin) g = 0;
  return m.v * g;
};

export const Episode: React.FC<{ words: Word[]; stickers: Sticker[]; sfx: Sfx[]; ambiance?: Amb[]; voice: string; frames: string; accel?: Accel; musique?: Musique; noir?: number }> = ({ words, stickers, sfx, ambiance = [], voice, frames, accel, musique, noir }) => {
  const f = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  const fk = accel ? flashK(f / fps, accel.flashes) : 0;
  return (
    <AbsoluteFill style={{ background: 'black' }}>
      <Img src={staticFile(`${frames}/${String(f).padStart(5, '0')}.jpg`)} style={{ width: 1080, height: 1920, transform: fk ? `scale(${1 + 0.22 * fk}, ${1 - 0.03 * fk})` : undefined, filter: fk ? `blur(${7 * fk}px) saturate(${1 + 0.6 * fk})` : undefined }} />
      {accel && <AccelLayer accel={accel} />}
      {noir !== undefined && f / fps >= noir && <AbsoluteFill style={{ background: 'black' }} />}
      <Audio src={staticFile(voice)} />
      {musique && <Audio src={staticFile(musique.src)} volume={(fr) => musicGain(fr / fps, musique)} />}
      {ambiance.map((a, i) => <AmbLayer key={'a' + i} a={a} fps={fps} total={durationInFrames} />)}
      {sfx.map((x, i) => (
        <Sequence key={i} from={Math.round(x.t * fps)} layout="none"><Audio src={staticFile(`sfx/${x.src}.wav`)} volume={x.v} /></Sequence>
      ))}
      {stickers.map((s, i) => (
        <Sequence key={i} from={Math.round(s.t * fps)} durationInFrames={Math.round((s.dur ?? 1.3) * fps)}><StickerView s={s} /></Sequence>
      ))}
      {(noir === undefined || f / fps < noir) && <Caption words={words} />}
    </AbsoluteFill>
  );
};
