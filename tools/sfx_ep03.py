# Bruitages de l'épisode 03, synthétisés en numpy (aucune banque de sons) → montage/public/sfx/*.wav
#   tampon   : coup de tampon sur le guichet (choc sourd + claquement de bois)
#   bip      : le bracelet s'allume (deux bips doux)
#   friture  : crêpe qui grésille dans la poêle
#   porte    : porte qui se referme (loquet + choc)
#   swipe    : glissement de doigt sur l'écran de la borne
#   sonnerie : réveil électronique (bips rapides)
#   tonnerre : grondement d'orage (bruit grave qui roule)
#   bourdon  : bourdonnement électrique, très bas (la poitrine de la mère)
#   crayon   : coche au crayon sur le papier
#   chute    : chute à vélo (choc + cliquetis métallique)
#   aboi     : aboiement court (chien du voisin)
import numpy as np, wave, pathlib
from scipy.signal import butter, sosfilt
SR = 48000
OUT = pathlib.Path(__file__).resolve().parent.parent / 'montage/public/sfx'
rng = np.random.default_rng(13)
def save(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.9
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
def t_(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi): return sosfilt(butter(2, [lo / (SR / 2), hi / (SR / 2)], btype='band', output='sos'), x)
def lp(x, fc): return sosfilt(butter(2, fc / (SR / 2), output='sos'), x)

t = t_(0.5)
thud = np.sin(2 * np.pi * (110 * np.exp(-t * 8) + 55) * t) * np.exp(-t * 14)
knock = bp(rng.standard_normal(len(t)), 600, 3500) * np.exp(-t * 60)
save('tampon', thud * 1.0 + knock * 0.8)

t = t_(0.5); x = np.zeros_like(t)
for t0, f in [(0.0, 1760), (0.14, 2350)]:
    k = t >= t0; tt = t[k] - t0
    x[k] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18) * np.minimum(1, tt * 400)
save('bip', x)

t = t_(3.0)
crackle = np.zeros_like(t)
for _ in range(260):
    i = rng.integers(0, len(t) - 600); a = rng.uniform(0.2, 1)
    crackle[i:i + 600] += a * rng.standard_normal(600) * np.exp(-np.arange(600) / 70)
hiss = bp(rng.standard_normal(len(t)), 2500, 9000) * 0.25
x = bp(crackle, 1500, 9000) + hiss
fade = np.minimum(1, t / 0.2) * np.minimum(1, (3.0 - t) / 0.4)
save('friture', x * fade)

t = t_(0.7); x = np.zeros_like(t)
k = t >= 0.0; x += bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 90) * 0.5            # loquet
k = t >= 0.06; tt = t[k] - 0.06
x[k] += np.sin(2 * np.pi * (85 * np.exp(-tt * 5) + 45) * tt) * np.exp(-tt * 10) + lp(rng.standard_normal(k.sum()), 700) * np.exp(-tt * 25) * 0.8
save('porte', x)

t = t_(0.3)
x = bp(rng.standard_normal(len(t)), 900, 5000) * np.sin(np.pi * t / 0.3) ** 2
save('swipe', x * 0.5)

t = t_(1.6); g = ((t * 8) % 1 < 0.5) & ((t % 0.5) < 0.38)
save('sonnerie', np.sin(2 * np.pi * 2400 * t) * g * 0.6 + np.sin(2 * np.pi * 4800 * t) * g * 0.15)

t = t_(4.0); n = lp(rng.standard_normal(len(t)), 160) + 0.4 * lp(rng.standard_normal(len(t)), 600)
env = np.minimum(1, t / 0.08) * np.exp(-t * 0.9) * (1 + 0.5 * np.sin(2 * np.pi * 0.9 * t) * np.exp(-t))
save('tonnerre', n * env)

t = t_(3.0); h = sum(np.sin(2 * np.pi * f * t) / (k + 1) for k, f in enumerate([100, 200, 300, 400]))
save('bourdon', h * np.minimum(1, t / 0.4) * np.minimum(1, (3.0 - t) / 0.5) * (1 + 0.15 * np.sin(2 * np.pi * 7 * t)))

t = t_(0.25); save('crayon', bp(rng.standard_normal(len(t)), 2500, 7000) * np.sin(np.pi * t / 0.25) ** 0.7 * (1 + 0.6 * np.sin(2 * np.pi * 40 * t)))

t = t_(0.9); x = np.sin(2 * np.pi * (90 * np.exp(-t * 6) + 50) * t) * np.exp(-t * 9)
for d in (0.05, 0.11, 0.2, 0.34):
    k = t >= d; tt = t[k] - d; x[k] += 0.35 * np.sin(2 * np.pi * 3100 * tt) * np.exp(-tt * 40) + 0.25 * np.sin(2 * np.pi * 4700 * tt) * np.exp(-tt * 55)
save('chute', x + lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 18) * 0.6)

t = t_(0.28); f0 = 520 * (1 - 0.35 * t / 0.28)
save('aboi', bp(np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) + 0.4 * rng.standard_normal(len(t)), 300, 2600) * np.sin(np.pi * t / 0.28) ** 0.6)
print('bruitages écrits')
