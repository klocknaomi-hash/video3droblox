# Bruitages de l'épisode 04, synthétisés en numpy (aucune banque de sons) → montage/public/sfx/*.wav
#   serrure : la clé tourne deux crans puis le pêne claque · tic : horloge d'école · sourd : coup grave étouffé
#   glissiere : fermeture éclair du cartable · brouhaha : classe qui bavarde (coupé net) · tension : souffle qui monte
import numpy as np, wave, pathlib
from scipy.signal import butter, sosfilt
SR = 48000
OUT = pathlib.Path(__file__).resolve().parent.parent / 'montage/public/sfx'
rng = np.random.default_rng(24)
def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
def t_(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi): return sosfilt(butter(2, [lo / (SR / 2), hi / (SR / 2)], btype='band', output='sos'), x)
def lp(x, fc): return sosfilt(butter(2, fc / (SR / 2), output='sos'), x)
N = lambda t: rng.standard_normal(len(t))

t = t_(0.8); x = np.zeros_like(t)
for d, a, f in [(0.0, 0.35, 2600), (0.12, 0.45, 2300), (0.3, 1.0, 1500)]:
    k = t >= d; tt = t[k] - d
    x[k] += a * (bp(N(tt), 900, 6000) * np.exp(-tt * 70) + 0.5 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 45) + (0.9 * np.sin(2 * np.pi * 130 * tt) * np.exp(-tt * 22) if d == 0.3 else 0))
save('serrure', x)

t = t_(0.12); save('tic', bp(N(t), 1800, 7000) * np.exp(-t * 130) + 0.6 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90))
t = t_(1.8); save('sourd', np.sin(2 * np.pi * (70 * np.exp(-t * 5) + 38) * t) * np.exp(-t * 3) + 0.4 * lp(N(t), 220) * np.exp(-t * 9))
t = t_(0.6); save('glissiere', bp(N(t), 1500, 8000) * (0.35 + 0.65 * (np.sin(2 * np.pi * (55 + 60 * t) * t) > 0)) * np.sin(np.pi * t / 0.6) ** 0.5)
# brouhaha : bruit modulé en « syllabes », plusieurs voix d'enfants (formants), arrêt net
t = t_(0.5); x = np.zeros_like(t)
for v in range(14):
    f0 = rng.uniform(230, 380); ph = 2 * np.pi * f0 * t + 3 * np.sin(2 * np.pi * rng.uniform(2, 5) * t + rng.uniform(0, 6))
    src = sum(np.sin(k * ph) / k for k in range(1, 12)); f1 = rng.uniform(500, 1000)
    x += (bp(src, f1 * 0.8, f1 * 1.25) + 0.5 * bp(src, 1800, 2800)) * np.clip(np.sin(2 * np.pi * rng.uniform(3.5, 6) * t + rng.uniform(0, 6)) + 0.4, 0, 1)
save('brouhaha', x * np.minimum(1, (0.5 - t) / 0.03))
t = t_(2.2); save('tension', bp(N(t), 200, 1400) * (t / 2.2) ** 2.5 * np.minimum(1, (2.2 - t) / 0.05))
print('bruitages écrits')
