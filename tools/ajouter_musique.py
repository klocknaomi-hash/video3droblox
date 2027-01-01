"""Ajoute une musique sous une vidéo déjà parlée, sans toucher aux images.
  python3 tools/ajouter_musique.py video.mp4 musique.mp3 mots.json sortie.mp4     (mots.json : [mot, début, fin, …])"""
import json, subprocess as sp, sys, numpy as np
from scipy.ndimage import uniform_filter1d
video, musique, mots, out = sys.argv[1:5]; SR = 48000
def lire(f): return np.frombuffer(sp.run(["ffmpeg", "-v", "error", "-i", f, "-vn", "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
db = lambda x: 10 ** (x / 20); rms = lambda x: np.sqrt((x ** 2).mean())
x = lire(video); N = len(x); m = lire(musique)[:N]; assert len(m) == N, "musique trop courte"
voix = np.zeros(N, np.float32)
for w in json.load(open(mots)): voix[max(0, int((w[1] - .25) * SR)):int((w[2] + .25) * SR)] = 1
niv = 20 * np.log10(rms(x[voix > 0]))                              # niveau de la voix
voix = uniform_filter1d(voix, int(.3 * SR))
m *= db(niv - 6) / rms(m) * (1 + voix * (db(-5) - 1))[:, None]       # 11 dB sous la voix, 6 dB entre les phrases
f = int(.6 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None]
y = x + m; p = voix > .9
print("voix / musique :", round(float(20 * np.log10(rms(x[p]) / rms(m[p]))), 1), "dB")
sp.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-tag:v", "hvc1" if "hevc" in sp.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_name", "-of", "csv=p=0", video], capture_output=True, text=True).stdout else "avc1",
  "-af", "alimiter=limit=0.84:level=false,aresample=48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], input=y.astype(np.float32).tobytes(), check=True)
