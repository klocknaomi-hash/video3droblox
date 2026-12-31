"""Musique de la version 3 : l'air du kit, puis le même air ralenti et déformé dès que la porte claque ; noir = silence ; retour à la normale quand tout le monde est sauvé.
python3 faire_musique.py <musique du kit> <sortie.wav>"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
SR = 48000
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "timings.json")))
w, D = [a[0] for a in T["times"]], T["duration"]
def lire(filtre):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-af", filtre, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)
n = int(D * SR) + 1
t = np.arange(n) / SR
gai = lire("anull")
lent = lire("asetrate=44100*0.62,aresample=48000,vibrato=f=0.7:d=0.35,lowpass=f=1500,aecho=0.8:0.6:180|420:0.35|0.25")
fin = lambda x: np.resize(x, n)
def porte(a, b, f=0.06): return np.clip((t - a) / f, 0, 1) * np.clip((b - t) / f, 0, 1)
rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-9
gai, lent = fin(gai), fin(lent)
lent *= rms(gai) / rms(lent)
claque, retour, frere = w[17] + 0.12, w[170], w[211]
g = porte(-1, claque) + porte(retour, w[210] + 0.45, 0.25)
l = porte(claque + 0.35, retour - 0.3, 0.4) + porte(frere + 0.1, D + 1, 0.2)
bourdon = sum(np.sin(2 * np.pi * f * t + p) * a for f, p, a in ((55, 0, 1), (58.3, 1, .7), (82.4, 2, .4), (110.7, 3, .25))) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.23 * t))
bourdon *= rms(gai) / rms(bourdon)
coeur = np.zeros(n)
def battre(a, b, per0, per1):
    q = a
    while q < b:
        for dq, v in ((0, 1), (0.2, .7)):
            i = int((q + dq) * SR); m = min(n - i, int(.22 * SR))
            if m > 0:
                u = np.arange(m) / SR; coeur[i:i + m] += v * np.sin(2 * np.pi * (62 - 70 * u) * u) * np.exp(-u * 17)
        q += per0 + (per1 - per0) * (q - a) / (b - a)
battre(w[58], w[159], 1.0, 0.55); battre(w[211], D, .8, .6)
coeur *= 2.6 * rms(gai) / rms(coeur[int(w[58] * SR):int(w[159] * SR)])
noir = 1 - .85 * porte(w[72], w[74], .03) - .85 * porte(w[90], w[91], .03)
x = gai * g + (lent * .55 + bourdon * .5) * l * noir + coeur
sf.write(sys.argv[2], x / np.abs(x).max() * .8, SR)
print("ok %.1f s" % D)
