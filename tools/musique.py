# Musique d'ambiance originale, synthétisée en numpy (aucun échantillon externe).
# Style : nappe grave et douce, basse profonde, petite boîte à musique clairsemée, réverbe longue ;
# l'ambiance suit l'histoire par sections (chaleureux → mystère → angoisse → confrontation), avec un « boum » final.
#   python3 tools/musique.py <sections.json> <sortie.wav>
#   sections.json : {"duree": 138.5, "tempo": 72, "fin_boum": 137.4,
#                    "sections": [{"de": 0, "a": 56.3, "humeur": "chaud"}, …]}
import json, sys, numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
SR = 48000
cfg = json.load(open(sys.argv[1])); OUT = sys.argv[2]
DUR = cfg['duree']; BPM = cfg.get('tempo', 72); BEAT = 60 / BPM
N = int(SR * (DUR + 3)); rng = np.random.default_rng(11)
L = np.zeros(N); R = np.zeros(N)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
# accords (notes MIDI) par humeur : ré mineur, puis de plus en plus sombre
HUMEURS = {
  'chaud':   {'acc': [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [48, 55, 60, 64]], 'boite': [74, 77, 81, 79, 77, 74, 72, 69], 'coupe': 1800, 'boite_p': 0.55, 'pouls': 0},
  'mystere': {'acc': [[50, 57, 62, 65], [46, 53, 58, 65], [43, 50, 55, 58], [45, 52, 57, 61]], 'boite': [74, 75, 81, 77, 74, 70, 69, 73], 'coupe': 1100, 'boite_p': 0.4, 'pouls': 0},
  'angoisse':{'acc': [[38, 50, 57, 63], [38, 50, 56, 62], [37, 49, 56, 61], [38, 50, 57, 63]], 'boite': [86, 87, 81, 80], 'coupe': 650, 'boite_p': 0.22, 'pouls': 1},
  'final':   {'acc': [[38, 50, 56, 63], [37, 49, 56, 62]], 'boite': [87, 86], 'coupe': 500, 'boite_p': 0.15, 'pouls': 2},
  # « dreamcore » : accords majeurs 7 nostalgiques, boîte à musique désaccordée qui flotte (wow), le tout étouffé et très réverbéré
  'reve':    {'acc': [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], 'boite': [72, 76, 79, 77, 76, 74, 72, 71, 69, 72, 76, 74], 'coupe': 1500, 'boite_p': 0.7, 'pouls': 0, 'wow': 0.007},
  'reve_froid': {'acc': [[50, 53, 57, 60], [49, 52, 56, 59], [46, 50, 53, 57], [45, 48, 52, 56]], 'boite': [74, 77, 81, 80, 77, 74, 73], 'coupe': 900, 'boite_p': 0.45, 'pouls': 0, 'wow': 0.012},
}
def lowpass(x, fc): return sosfilt(butter(2, fc / (SR / 2), output='sos'), x)
def env_ar(n, a, r):
    e = np.ones(n); ka = min(int(a * SR), n // 2); kr = min(int(r * SR), n // 2)
    e[:ka] = np.linspace(0, 1, ka); e[-kr:] *= np.linspace(1, 0, kr); return e
def add(sig, t0, pan=0.0, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig)); s = sig[:j - i] * g
    L[i:j] += s * (1 - pan) / 2 * 1.4; R[i:j] += s * (1 + pan) / 2 * 1.4

for sec in cfg['sections']:
    H = HUMEURS[sec['humeur']]; a, b = sec['de'], min(sec['a'], cfg.get('fin_boum', DUR))
    bar = 4 * BEAT * 2   # un accord toutes les 2 mesures
    t = a; k = 0
    while t < b - 0.05:
        d = min(bar, b - t) + 1.2            # léger recouvrement entre accords
        n = int(d * SR); tt = np.arange(n) / SR
        pad = np.zeros(n)
        for m in H['acc'][k % len(H['acc'])]:
            for det in (-0.12, 0.12):        # deux voix légèrement désaccordées → nappe chaude
                f = hz(m + det / 12 * 1.0); wow = H.get('wow', 0)
                ph = 2 * np.pi * f * tt + rng.uniform(0, 6.28) + (f * wow / 0.5) * np.sin(2 * np.pi * 0.5 * tt)
                pad += (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) / 6
        pad = lowpass(pad, H['coupe']) * env_ar(n, 1.4, 1.2) * (1 + 0.08 * np.sin(2 * np.pi * 0.2 * tt))
        add(pad, t, pan=0.25 * (-1) ** k, g=0.5)
        # basse profonde (fondamentale de l'accord, une octave en dessous)
        fb = hz(H['acc'][k % len(H['acc'])][0] - 12)
        bass = np.sin(2 * np.pi * fb * tt) + 0.3 * np.sin(4 * np.pi * fb * tt)
        add(bass * env_ar(n, 0.8, 1.0) * 0.45, t)
        t += bar; k += 1
    # boîte à musique : notes clairsemées sur les temps, avec écho
    t = a + BEAT; k = 0
    while t < b - 0.5:
        if rng.random() < H['boite_p']:
            m = H['boite'][k % len(H['boite'])]; n = int(2.5 * SR); tt = np.arange(n) / SR; f = hz(m)
            wow = H.get('wow', 0); f *= 1 + wow * rng.uniform(-1, 1)
            note = (np.sin(2 * np.pi * f * tt + (f * wow / 0.7) * np.sin(2 * np.pi * 0.7 * tt + t)) + 0.25 * np.sin(2 * np.pi * 2.76 * f * tt) * np.exp(-tt * 9) + 0.1 * np.sin(2 * np.pi * 5.4 * f * tt) * np.exp(-tt * 14)) * np.exp(-tt * 2.6)
            note[:60] *= np.linspace(0, 1, 60)
            add(note * 0.16, t, pan=rng.uniform(-0.5, 0.5))
            k += 1
        t += BEAT / 2 if sec['humeur'] in ('chaud', 'reve') else BEAT
    # pouls (battement de cœur grave) pour la tension
    if H['pouls']:
        per = BEAT * (1.0 if H['pouls'] == 1 else 0.7); t = a
        while t < b - 0.2:
            for dt, g in ((0, 1), (0.16, 0.6)):
                n = int(0.35 * SR); tt = np.arange(n) / SR
                th = np.sin(2 * np.pi * (55 - 25 * tt) * tt) * np.exp(-tt * 14)
                add(th * 0.55 * g * (0.6 + 0.4 * (t - a) / max(1, b - a)), t + dt)
            t += per
    # montée (riser) sur la section finale
    if sec['humeur'] == 'final':
        n = int((b - a) * SR); tt = np.arange(n) / SR
        noise = lowpass(rng.standard_normal(n), 900) * (tt / tt[-1]) ** 2 * 0.25
        tone = np.sin(2 * np.pi * np.cumsum(hz(62) * 2 ** (tt / tt[-1] * 0.5)) / SR) * (tt / tt[-1]) ** 2 * 0.12
        add(noise + tone, a)

# réverbe longue (bruit à décroissance exponentielle), mélangée à 35 %
RV = cfg.get('reverbe', 2.8); MX = cfg.get('mix_reverbe', 0.35)
irn = int(RV * SR); it = np.arange(irn) / SR
ir = lowpass(rng.standard_normal(irn), 5000) * np.exp(-it * 6.2 / RV); ir /= np.sqrt(np.sum(ir ** 2))
ir2 = lowpass(rng.standard_normal(irn), 5000) * np.exp(-it * 6.2 / RV); ir2 /= np.sqrt(np.sum(ir2 ** 2))
L = L * (1.1 - MX) + fftconvolve(L, ir)[:N] * MX; R = R * (1.1 - MX) + fftconvolve(R, ir2)[:N] * MX
if 'sourdine' in cfg: L = lowpass(L, cfg['sourdine']); R = lowpass(R, cfg['sourdine'])

# coupure nette à la fin (écran noir) + boum grave
if 'fin_boum' in cfg:
    c = int(cfg['fin_boum'] * SR); L[c:] = 0; R[c:] = 0
    n = int(2.6 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (60 * np.exp(-tt * 1.2) + 28) * tt) * np.exp(-tt * 1.6) + lowpass(rng.standard_normal(n), 300) * np.exp(-tt * 6) * 0.4
    j = min(N, c + n); L[c:j] += boom[:j - c] * 0.9; R[c:j] += boom[:j - c] * 0.9
n = int((DUR + 3) * SR); L = L[:n]; R = R[:n]
fo = int(0.5 * SR); L[:fo] *= np.linspace(0, 1, fo); R[:fo] *= np.linspace(0, 1, fo)
pk = max(np.abs(L).max(), np.abs(R).max()); st = (np.stack([L, R], 1) / pk * 0.85 * 32767).astype(np.int16)
import wave
with wave.open(OUT, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('écrit', OUT, round(n / SR, 1), 's')
