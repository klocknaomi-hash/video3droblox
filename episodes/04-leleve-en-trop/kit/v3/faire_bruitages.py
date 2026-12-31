"""Bande-son de la version 3 : voix + musique + bruitages d'horreur fabriqués ici, bien audibles, + petits bruits du kit (pas, etc.).
python3 faire_bruitages.py <musique.wav> <sfx.json du rendu ou -> <dossier assets/sfx du kit> <sortie.wav>"""
import glob, json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000
D = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(D + "/timings.json"))
w, dur = [a[0] for a in T["times"]], T["duration"]
fin = [a[1] for a in T["times"]]
n = int(dur * SR) + 1
R = np.random.RandomState(4)
tt = lambda d: np.arange(int(d * SR)) / SR
br = lambda d: R.randn(int(d * SR))
def filt(x, f, k): return sosfilt(butter(2, f, k, fs=SR, output="sos"), x)
bas = lambda x, f: filt(x, f, "low")
haut = lambda x, f: filt(x, f, "high")
bande = lambda x, a, b: filt(x, (a, b), "band")
norm = lambda x: x / (np.abs(x).max() + 1e-9)
def salle(x, d=1.6, mix=.5):                      # réverbération d'une grande salle vide
    t = tt(d); ir = R.randn(len(t)) * np.exp(-t * 5 / d); ir = bas(ir, 3500)
    y = fftconvolve(x, ir / np.sqrt((ir ** 2).sum())); y[:len(x)] = y[:len(x)] * mix + x
    y[len(x):] *= mix
    return norm(y)
def balaye(f0, f1, d, courbe=1.0): t = tt(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / d) ** courbe) / SR)
def porte_claque():
    t = tt(.5); x = balaye(130, 38, .5, .4) * np.exp(-t * 9) * 1.3 + bas(br(.5), 900) * np.exp(-t * 26) * 1.1 + bande(br(.5), 1500, 5000) * np.exp(-t * 70) * .5
    return salle(x, 2.0, .55)
def grince(d=.55):
    t = tt(d); f = 210 + 160 * np.sin(np.pi * t / d) + 25 * np.sin(2 * np.pi * 9 * t)
    ph = np.cumsum(f) / SR
    return salle(bande(np.sign(np.sin(2 * np.pi * ph)) * (.6 + .4 * R.rand(len(t))), 300, 3500) * np.sin(np.pi * t / d), 1.2, .4)
def verrou():
    x = np.zeros(int(.5 * SR))
    for q, g in ((0, .7), (.13, 1), (.2, .6)):
        t = tt(.12); y = (sum(np.sin(2 * np.pi * f * t) for f in (1850, 2730, 4100)) / 3 + br(.12) * .6) * np.exp(-t * 60); i = int(q * SR); x[i:i + len(y)] += y * g
    return salle(x, .9, .35)
def brouillard(d):                                # un vent froid qui entre et monte
    t = tt(d); lfo = .6 + .4 * np.sin(2 * np.pi * .35 * t + 1)
    x = bande(br(d), 180, 700) * lfo + bande(br(d), 700, 1500) * (.35 + .35 * np.sin(2 * np.pi * .21 * t)) * .7
    sif = np.sin(2 * np.pi * np.cumsum(430 + 60 * np.sin(2 * np.pi * .3 * t)) / SR) * .12 * lfo
    return norm(x / np.abs(x).max() + sif) * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / .6)
def coupure():                                    # clac du disjoncteur puis le courant qui tombe
    t = tt(1.1); clac = bande(br(1.1), 800, 6000) * np.exp(-t * 55); boum = balaye(95, 30, 1.1, .5) * np.exp(-t * 4)
    p = np.cumsum(120 * np.exp(-t * 2.6) + 14) / SR; moteur = bas(np.sign(np.sin(2 * np.pi * p)), 1400) * np.exp(-t * 2.4)
    return salle(clac * .9 + boum + moteur * .55, 1.5, .4)
def aspire(d=.75):                                # la disparition : aspiration à l'envers puis coup sourd
    t = tt(d); x = bande(br(d), 300, 4500) * (t / d) ** 3 + balaye(160, 900, d, 2.5) * (t / d) ** 3 * .5
    q = tt(.7); return norm(np.concatenate([norm(x), (balaye(90, 32, .7, .4) * np.exp(-q * 6) * 1.2)]))
def grattement(d=.5, dur_=1.0):                   # ongles / craie
    x = np.zeros(int(d * SR)); q = 0
    while q < d - .1:
        l = R.uniform(.06, .14); y = bande(br(l), 1800, 6500) * np.sin(np.pi * tt(l) / l) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 95 * tt(l)))); i = int(q * SR); x[i:i + len(y)] += y[:len(x) - i] * R.uniform(.6, 1); q += l + R.uniform(.01, .05)
    return salle(x, .8, .3)
def impact(d=1.6):                                # grand coup de cinéma
    t = tt(d); return salle(balaye(75, 28, d, .4) * np.exp(-t * 3.2) + bas(br(d), 400) * np.exp(-t * 14) * .7 + sum(np.sin(2 * np.pi * f * t) for f in (185, 196, 277)) * np.exp(-t * 4) * .1, 2.2, .5)
def strident(d=.9):                               # violons qui crient
    t = tt(d); x = sum(np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 7.3 * t + k))) / SR)) for k, f in enumerate((932, 988, 1397, 1480, 2093)))
    return salle(bande(x, 700, 6000) * np.minimum(1, t / .01) * np.exp(-t * 2.6), 1.4, .4)
def coup_bois(): t = tt(.22); return salle((balaye(210, 90, .22, .5) * np.exp(-t * 22) + bas(br(.22), 1600) * np.exp(-t * 60) * .8), .9, .35)
def tic(k): t = tt(.07); return (np.sin(2 * np.pi * (2300 if k else 1750) * t) + br(.07) * .5) * np.exp(-t * 90)
def cloche(d):                                    # la vieille sonnerie d'école
    t = tt(d); fr = .5 + .5 * np.sign(np.sin(2 * np.pi * 17 * t)); x = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((1180, 1), (1765, .7), (2490, .6), (3320, .35)))
    return salle(x * (.35 + .65 * fr) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .15), 1.0, .3)
def cri(d=1.5):                                   # le hurlement du monstre
    t = tt(d); f = 330 + 420 * np.minimum(1, t / .25) - 260 * (t / d) ** 2 + 40 * np.sin(2 * np.pi * 27 * t) + 18 * np.cumsum(R.randn(len(t))) / 220
    p = np.cumsum(f) / SR; x = np.tanh(3 * (np.sin(2 * np.pi * p) + .7 * np.sin(2 * np.pi * p * .5) + .5 * np.sin(2 * np.pi * p * 1.51))) + haut(br(d), 1200) * .45
    return salle(bande(x, 250, 5500) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .4), 1.8, .5)
def grogne(d=1.2):
    t = tt(d); p = np.cumsum(46 + 10 * np.sin(2 * np.pi * 2.1 * t)) / SR
    return salle(bas(np.tanh(4 * np.sin(2 * np.pi * p) * (1 + .6 * np.sin(2 * np.pi * 23 * t))) + br(d) * .3, 700) * np.sin(np.pi * t / d) ** .5, 1.4, .4)
def magie():
    x = np.zeros(int(1.4 * SR))
    for k, f in enumerate((784, 988, 1175, 1568, 1976, 2349)):
        t = tt(.9); y = np.sin(2 * np.pi * f * t) * np.exp(-t * 6); i = int(k * .06 * SR); x[i:i + len(y)] += y
    return salle(x, 1.2, .4)
def joie(d=1.2):                                  # la classe qui crie de joie
    t = tt(d); x = 0
    for k in range(14):
        f = R.uniform(330, 720) * (1 + .12 * np.sin(2 * np.pi * R.uniform(3, 6) * t + k)); p = np.cumsum(f) / SR
        x = x + sum(np.sin(2 * np.pi * p * h) / h for h in (1, 2, 3, 4)) * np.clip((t - R.uniform(0, .15)) / .1, 0, 1)
    return salle(bande(x + br(d) * 1.5, 400, 3800) * np.minimum(1, (d - t) / .4), .9, .3)
E_ = []
def ev(t, x, db): E_.append((t, norm(x), db))      # db = crête par rapport à la crête de la voix
ev(0.05, joie(1.0), -14)
ev(w[17] - .45, grince(.55), -7); ev(w[17] + .12, porte_claque(), 2); ev(w[19] + .1, verrou(), -3)
ev(w[17] + .35, brouillard(w[70] - w[17] + 1), -10); ev(w[17] + .5, brouillard(3.2), -4)   # le brouillard arrive, puis reste
ev(w[20] + .1, grattement(.55), -5); ev(w[24], grattement(1.0), -5); ev(w[32], grattement(.8), -6)
ev(w[31], impact(), -3); ev(w[40], impact(), -3); ev(w[44], grogne(.9), -9)
ev(w[69], impact(), -3)
ev(w[72] + .0, coupure(), 1); ev(fin[73] + .1, aspire(), 0); ev(w[81], impact(), -1)
ev(w[84], strident(.8), -6); ev(w[84], impact(), -1); ev(w[82], grattement(.45), -7)
ev(w[89], impact(), -4)
ev(w[90] + .0, coupure(), 1); ev(fin[90] + .05, aspire(.5), 0); ev(w[93], strident(.7), -6); ev(w[93], impact(), -1)
for k, q in enumerate(np.arange(w[94], w[98], .42)): ev(q, tic(k % 2), -5)
ev(w[99], grattement(.9), -5); ev(fin[101] + .05, grattement(.6), -3)
for q in (.2, .75, 1.3): ev(w[102] + q, coup_bois(), 0); ev(w[102] + q + .12, coup_bois(), -3)
ev(w[74], brouillard(w[129] - w[74]), -12)
ev(w[125], strident(.9), -5); ev(w[125], impact(), 0); ev(w[128], impact(), -3)
ev(w[136], impact(), -2); ev(w[136], strident(.6), -10)
ev(w[137], brouillard(w[170] - w[137]), -11); ev(w[140], coup_bois(), -6)
ev(w[153] - .1, grogne(1.2), -4); ev(w[153], strident(.7), -8); ev(w[154], grogne(1.6), 0); ev(w[155], impact(), 0); ev(w[158], impact(), -3)
ev(w[159] + .02, cloche(w[163] - w[159] + .1), -4)
ev(fin[165] - .12, cri(1.5), 1); ev(fin[169] - .55, aspire(1.0), 1)
ev(w[170], magie(), -5); ev(w[172], magie(), -7)
ev(w[176], grince(.8), -4); ev(w[186], magie(), -8); ev(w[187], joie(1.8), -5)
ev(w[197] + .05, grince(.4), -10); ev(w[200], coup_bois(), -8)
ev(w[212] + .0, impact(), 0); ev(w[211], brouillard(dur - w[211]), -6); ev(fin[214] + .1, strident(1.0), -2); ev(fin[214] + .1, impact(1.2), 1)
def charge(p):
    x, sr = sf.read(p)
    x = x if x.ndim == 1 else x.mean(1)
    return np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x) if sr != SR else x
cale = lambda x: np.pad(x, (0, max(0, n - len(x))))[:n]
vo = cale(charge(D + "/vo.wav")); crete = np.percentile(np.abs(vo[np.abs(vo) > .01]), 99)
fx = np.zeros(n)
for t, x, db in E_:
    i = max(0, int(t * SR)); m = min(len(x), n - i)
    if m > 0:
        fx[i:i + m] += x[:m] * crete * 10 ** (db / 20)
petit = np.zeros(n)
if sys.argv[2] != "-":                             # les pas et frottements du kit, remontés
    for e in json.load(open(sys.argv[2])):
        if not e[1].startswith(("step", "cloth", "whoosh", "bodyfall")):
            continue
        fs = sorted(glob.glob(os.path.join(sys.argv[3], e[1] + "_[0-9]*.wav"))) or glob.glob(os.path.join(sys.argv[3], e[1] + ".wav"))
        if fs:
            x = norm(charge(fs[int(e[0] * 1000) % len(fs)])); i = int(max(0, e[0]) * SR); m = min(len(x), n - i)
            if m > 0: petit[i:i + m] += x[:m] * crete * min(1.0, e[2] * 1.6) * .5
mus = cale(charge(sys.argv[1]))
rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-9
env = np.convolve(np.abs(vo), np.ones(int(.1 * SR)) / int(.1 * SR), "same"); parle = np.clip(env / (env.max() * .2), 0, 1)
mus *= rms(vo) * 10 ** (-9 / 20) / rms(mus) * (1 - .4 * parle)
fx *= 1 - .3 * parle                               # la voix passe devant, sans étouffer les bruitages
mix = vo + mus + fx + petit
mix[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR))
dB = lambda x: 20 * np.log10(rms(x))
sf.write(sys.argv[4], mix / np.abs(mix).max() * .9, SR)
print("%d bruitages ; voix %.1f dB, musique %.1f, bruitages %.1f" % (len(E_), dB(vo), dB(mus), dB(fx)))
for a, b, q in ((17, 20, "porte + brouillard"), (72, 74, "coupure + disparition"), (102, 105, "placard"), (163, 170, "cri + disparition")):
    i, j = int(w[a] * SR), int(w[b] * SR); print("  %-24s voix %.1f  bruitages %.1f" % (q, dB(vo[i:j]), dB(fx[i:j])))
