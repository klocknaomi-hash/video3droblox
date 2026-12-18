# Bruitages de l'épisode 02, synthétisés en numpy (aucune banque de sons) → montage/public/sfx/*.wav
#   clic      : petit clic mécanique du bouton ▶▶
#   accel     : effet signature d'accélération (souffle grave qui monte + « bande qui s'emballe »)
#   allumage  : la télécommande s'allume (scintillement doux)
import numpy as np, wave, pathlib
SR = 48000
OUT = pathlib.Path(__file__).resolve().parent.parent / 'montage/public/sfx'
rng = np.random.default_rng(7)
def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
def t_(d): return np.arange(int(SR * d)) / SR
def lp(x, a):  # passe-bas simple (a proche de 1 = plus sourd)
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s = a * s + (1 - a) * v; y[i] = s
    return y

# clic : deux transitoires courts (enfoncement / relâche)
t = t_(0.12); x = np.zeros_like(t)
for t0, amp, f0 in [(0.0, 1.0, 3200), (0.055, 0.55, 2400)]:
    k = t >= t0; tt = t[k] - t0
    x[k] += amp * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 380) + amp * 0.6 * rng.standard_normal(k.sum()) * np.exp(-tt * 900)
save('clic', x)

# accel : bruit filtré qui monte en hauteur + sinus grave qui glisse vers l'aigu, puis petit « vrrr »
d = 1.1; t = t_(d)
env = np.minimum(1, t / 0.08) * np.exp(-np.maximum(0, t - 0.35) * 3.2)
f = 70 * np.exp(t * 2.6)
tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.8 + 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
n = rng.standard_normal(len(t))
air = lp(n, 0.97) * 3 + lp(n, 0.85) * 0.8 * np.minimum(1, t / 0.5)
flutter = 1 + 0.35 * np.sin(2 * np.pi * (8 + 30 * t) * t)
save('accel', (tone * 0.7 + air * 0.5) * env * flutter)

# allumage : quelques notes cristallines rapides, montantes, avec une queue douce
t = t_(1.0); x = np.zeros_like(t)
for k, fr in enumerate([1318.5, 1760, 2093, 2637]):
    t0 = k * 0.06; m = t >= t0; tt = t[m] - t0
    x[m] += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 5.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * tt))
x += lp(rng.standard_normal(len(t)), 0.6) * 0.04 * np.exp(-t * 4)
save('allumage', x)
print('ok')
