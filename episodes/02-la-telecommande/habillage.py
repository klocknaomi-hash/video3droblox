# Habillage du montage de l'épisode 02 (bruitages, ambiances, effets d'accélération, cartes), calé sur les mots.
#   python3 episodes/02-la-telecommande/habillage.py [fin_en_s]  →  montage/src/habillage_ep02.json
import json, pathlib, sys
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
import re
END = float(sys.argv[1]) if len(sys.argv) > 1 else 138.5
# plans lus dans studio/src/episodes/ep02.js (ordre de SHOTS : plans du test puis MORE)
SRC = (D.parents[1] / 'studio/src/episodes/ep02.js').read_text()
shots = [(int(m[1]), m[2], bool(m[3])) for m in re.finditer(r"^  \{ a: (\d+), b: [^,]+, set: '(\w+)',( blur)?", SRC, re.M)]
i0 = next(i for i, x in enumerate(shots) if x[0] == 0)
shots = shots[i0:] + shots[:i0]
CUTS = [x[0] for x in shots]; SETS = [x[1] for x in shots]; BLUR = [x[2] for x in shots]
assert CUTS == sorted(CUTS), CUTS
T = [0.0] + [w(i) for i in CUTS[1:]] + [END]
PRESS_FIN = W[400]['e'] + 0.25
NOIR = PRESS_FIN + 0.12

st = []
def S(t, kind, x, y, text=None, dur=1.3): st.append({'t': round(t, 3), 'dur': dur, 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(29), 'carte', 0.5, 0.15, 'LOUIS · 18 ANS', dur=round(w(31) - w(29) - 0.05, 2))

fx = []
def F(t, src, v): fx.append({'t': round(t, 3), 'src': src, 'v': v})
PRESS1 = w(16) + 0.35
presses = [PRESS1, w(51), w(67), w(111), w(118), w(124), w(137)]
F(w(12), 'allumage', 0.35); F(w(33), 'allumage', 0.4); F(w(278), 'allumage', 0.45)
for p in presses: F(p - 0.05, 'clic', 0.7); F(p + 0.03, 'accel', 0.5)
F(w(288), 'impact', 0.55)                     # « mon visage »
F(w(312), 'accel', 0.35)                      # « le même corps » : dédoublement
F(PRESS_FIN - 0.05, 'clic', 0.9)              # dernier appui, puis noir

segs = []
for k, bl in enumerate(BLUR):
    if not bl: continue
    a = PRESS1 + 0.15 if CUTS[k] == 16 else T[k]
    if segs and abs(segs[-1]['from'] - a) < 1e-6: continue
    if segs and abs(segs[-1]['to'] - a) < 0.05: segs[-1]['to'] = round(T[k + 1], 3)
    else: segs.append({'from': round(a, 3), 'to': round(T[k + 1], 3)})
accel = {'flashes': [round(x, 3) for x in presses + [w(312), PRESS_FIN]], 'segments': segs}

AMB = {'D2': [('busy-street', .26), ('birds', .12)], 'B1n': [('clock', .22)], 'B1': [('birds', .14), ('clock', .18)],
       'B3': [('library', .35)], 'B3e': [('clock', .25), ('library', .2)], 'B4': [('road', .3)], 'D5': [('crowd', .25)],
       'B5': [('office', .3)], 'B5n': [('ceiling-fan', .2)], 'A2v': [('road', .12)], 'A2': [('clock', .15), ('road', .1)],
       'A1j': [('birds', .12)], 'B2': [('clock', .18), ('birds', .08)], 'B2n': [('clock', .2), ('night-village', .14)],
       'B6': [('crowded-bar', .28)], 'A2s': [('night-village', .2), ('wind', .08)], 'A2n': [('night-village', .2)],
       'A1': [('clock', .16)]}
amb, at = [], {}
i = 0
while i < len(SETS):
    j = i
    while j + 1 < len(SETS) and SETS[j + 1] == SETS[i]: j += 1
    a, b = T[i], min(T[j + 1], NOIR)
    for src, v in AMB[SETS[i]]:
        o = at.get(src, 3.0)
        amb.append({'from': round(a, 3), 'to': round(b, 3), 'src': src, 'v': v, 'at': round(o, 2)}); at[src] = o + (b - a) + 2
    i = j + 1

musique = {'src': 'musique/ep02.wav', 'v': 0.14, 'coupes': [[round(w(182) - 0.1, 3), round(W[183]['e'] + 0.6, 3)]]}
out = pathlib.Path(__file__).resolve().parents[2] / 'montage/src/habillage_ep02.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb, 'accel': accel, 'musique': musique, 'noir': round(NOIR, 3)}, open(out, 'w'), indent=1, ensure_ascii=False)
print('écrit', out, len(st), 'cartes', len(fx), 'bruitages', len(amb), 'ambiances')
