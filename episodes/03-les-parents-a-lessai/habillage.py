# Habillage du montage de l'épisode 03 (cartes, bruitages, ambiances, musique « dreamcore »), calé sur les mots.
#   python3 episodes/03-les-parents-a-lessai/habillage.py [fin_en_s]  →  montage/src/habillage_ep03.json
import json, pathlib, re, sys
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
END = float(sys.argv[1]) if len(sys.argv) > 1 else 22.5
SRC = (D.parents[1] / 'studio/src/episodes/ep03.js').read_text()
shots = [(int(m[1]), m[2]) for m in re.finditer(r"^  \{ a: (\d+), b: [^,]+, set: '(\w+)'", SRC, re.M)]
CUTS = [x[0] for x in shots]; SETS = [x[1] for x in shots]
assert CUTS == sorted(CUTS), CUTS
T = [0.0] + [w(i) for i in CUTS[1:]] + [END]

st = []
def S(t, kind, x, y, text=None, dur=1.3): st.append({'t': round(t, 3), 'dur': dur, 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(12) - 0.02, 'onomato', 0.5, 0.28, 'CLAC !', dur=0.9)
S(w(62), 'carte', 0.5, 0.15, 'NOÉ · 9 ANS', dur=round(w(64) - w(62) + 0.6, 2))

fx = []
def F(t, src, v):
    if t < END - 0.05: fx.append({'t': round(t, 3), 'src': src, 'v': v})
F(0.42, 'toc', 0.5)                                   # la valise posée sur le guichet
F(w(12) - 0.03, 'tampon', 0.85)                       # CLAC
for n in range(5): F(w(20) + n / 1.6 + 0.05, 'swipe', 0.35)
F(w(28), 'bip', 0.4)                                  # bracelet « 30 »
F(w(32) + 0.5, 'porte', 0.45)                         # la mère rentre de sa nuit
F(w(43) + 0.05, 'friture', 0.4)
F(END - 0.15, 'porte', 0.4)                           # Noé s'en va

AMB = {'C1': [('office', .22), ('crowd', .1)], 'A1j': [('birds', .12), ('clock', .12)], 'B2': [('clock', .15), ('birds', .08)],
       'A2': [('clock', .12), ('road', .08)], 'B2n': [('clock', .2), ('night-village', .1)]}
amb, at = [], {}
i = 0
while i < len(SETS):
    j = i
    while j + 1 < len(SETS) and SETS[j + 1] == SETS[i]: j += 1
    a, b = T[i], T[j + 1]
    for src, v in AMB[SETS[i]]:
        o = at.get(src, 3.0)
        amb.append({'from': round(a, 3), 'to': round(b, 3), 'src': src, 'v': v, 'at': round(o, 2)}); at[src] = o + (b - a) + 2
    i = j + 1

musique = {'src': 'musique/ep03_test.wav' if END < 30 else 'musique/ep03.wav', 'v': 0.2, 'coupes': []}
out = pathlib.Path(__file__).resolve().parents[2] / 'montage/src/habillage_ep03.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb, 'musique': musique}, open(out, 'w'), indent=1, ensure_ascii=False)
print('écrit', out, len(st), 'cartes', len(fx), 'bruitages', len(amb), 'ambiances')
