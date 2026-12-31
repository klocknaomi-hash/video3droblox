"""Raccourcit les silences d'une voix off et cale chaque mot du script (pour Story Kit).

    python3 tools/voix_resserrer.py voix.wav script.txt sortie_dir [pause=0.24] [longues="mot:0.6,..."]

Écrit sortie_dir/vo.wav (48 kHz) et sortie_dir/timings.json {"words","times","duration"}.
"longues" garde une pause plus longue APRÈS le mot de rang N du script : "12:0.6".
"""
import json
import re
import subprocess
import sys

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

src, script, out = sys.argv[1:4]
pause = float(sys.argv[4]) if len(sys.argv) > 4 else 0.24
longues = {int(k): float(v) for k, v in (p.split(":") for p in sys.argv[5].split(","))} if len(sys.argv) > 5 else {}
words = [w for w in re.sub(r"[«»]", "", open(script, encoding="utf8").read()).split() if any(c.isalnum() for c in w)]


def pcm(sr):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ar", str(sr), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32)


segs, _ = WhisperModel("small", compute_type="int8").transcribe(pcm(16000), language="fr", word_timestamps=True, beam_size=3)
W = []
for s in segs:
    for w in s.words:
        t = w.word.strip()
        if W and t[:1] in "-'’" and t[1:]:
            W[-1] = [W[-1][0] + t, W[-1][1], float(w.end)]
        elif any(c.isalnum() for c in t):
            W.append([t, float(w.start), float(w.end)])
if len(W) != len(words):
    sys.exit("alignement impossible : %d mots entendus, %d dans le script\n%s" % (len(W), len(words), list(zip([w[0] for w in W], words))))
SR = 48000
a = pcm(SR)
n = SR // 100
rms = np.sqrt(np.array([np.mean(a[i:i + n] ** 2) for i in range(0, len(a) - n, n)]) + 1e-12)
quiet = rms < 10 ** (-38 / 20)
sil, i = [], 0
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j]:
        j += 1
    if j - i >= 30 or (j == len(quiet) and j > i):
        sil.append((i / 100, j / 100))
    i = max(j, i + 1)
# the word before / after each silence, then cut its middle out
cuts = []
for s0, s1 in sil:
    mid = (s0 + s1) / 2
    k = max([q for q, w in enumerate(W) if (w[1] + min(w[2], w[1] + 0.5)) / 2 < mid], default=-1)
    keep = longues.get(k, pause)
    if s1 >= len(quiet) / 100 - 0.02:
        keep = 0.12
    for q, w in enumerate(W):                       # whisper puts some starts inside the silence: snap them to the sound
        if q > k and w[1] < s1 and w[2] > s1 - 0.05:
            w[1] = s1
        if q <= k and w[2] > s0:
            w[2] = max(w[1] + 0.05, s0)
    if s1 - s0 > keep:
        cuts.append((s0 + keep * 0.6, s1 - keep * 0.4))
parts, p = [], 0.0
f = int(0.004 * SR)
for c0, c1 in cuts + [(len(a) / SR, None)]:
    x = a[int(p * SR):int(c0 * SR)].copy()
    if len(x) > 2 * f:
        x[:f] *= np.linspace(0, 1, f)
        x[-f:] *= np.linspace(1, 0, f)
    parts.append(x)
    p = c1
b = np.concatenate(parts)
new = lambda t: t - sum(max(0.0, min(t, c1) - c0) for c0, c1 in cuts)
T = [[round(new(w[1]), 3), round(new(w[2]), 3)] for w in W]
sf.write(out + "/vo.wav", b, SR)
json.dump(dict(words=words, times=T, duration=round(len(b) / SR, 3)), open(out + "/timings.json", "w"), ensure_ascii=False, indent=0)
print("%.1f s -> %.1f s" % (len(a) / SR, len(b) / SR))
print(" ".join("%d:%s[%.2f]" % (i, w, t[0]) for i, (w, t) in enumerate(zip(words, T))))
