# Habillage du montage de l'épisode 03 (cartes, bruitages, ambiances, musique « dreamcore »), calé sur les mots.
#   python3 episodes/03-les-parents-a-lessai/habillage.py [fin_en_s]  →  montage/src/habillage_ep03.json
import json, pathlib, re, sys
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
END = float(sys.argv[1]) if len(sys.argv) > 1 else 133.0
NOIR = 132.0                                          # noir juste après « rien »
SRC = (D.parents[1] / 'studio/src/episodes/ep03.js').read_text()
shots = [(int(m[1]), m[2]) for m in re.finditer(r"^  \{ a: (\d+), b: [^,]+, set: '(\w+)'", SRC, re.M)]
CUTS = [x[0] for x in shots]; SETS = [x[1] for x in shots]
assert CUTS == sorted(CUTS), CUTS
T = [0.0] + [w(i) for i in CUTS[1:]] + [END]

st = []
def S(t, kind, x, y, text=None, dur=1.3): st.append({'t': round(t, 3), 'dur': dur, 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(12) - 0.02, 'onomato', 0.5, 0.28, 'CLAC !', dur=0.9)
S(w(62), 'carte', 0.5, 0.15, 'NOÉ · 9 ANS', dur=round(w(64) - w(62) + 0.6, 2))
if END > 30:
    S(w(70), 'carte', 0.5, 0.14, 'FAMILLE 1', dur=1.6)
    S(w(74) + 0.05, 'onomato', 0.5, 0.26, 'DRIIING !', dur=1.0)
    S(w(92), 'carte', 0.5, 0.14, 'FAMILLE 2', dur=1.6)
    S(w(112), 'carte', 0.5, 0.14, 'FAMILLE 3', dur=1.6)
    S(w(222) + 0.75, 'onomato', 0.5, 0.3, 'AÏE !', dur=0.9)

fx = []
def F(t, src, v):
    if t < END - 0.05: fx.append({'t': round(t, 3), 'src': src, 'v': v})
F(0.42, 'toc', 0.5)                                   # la valise posée sur le guichet
F(w(12) - 0.03, 'tampon', 0.85)                       # CLAC
for n in range(5): F(w(20) + n / 1.6 + 0.05, 'swipe', 0.35)
F(w(28), 'bip', 0.4)                                  # bracelet « 30 »
F(w(32) + 0.5, 'porte', 0.45)                         # la mère rentre de sa nuit
F(w(43) + 0.05, 'friture', 0.4)
F(w(64) + 1.6, 'porte', 0.4)                          # Noé s'en va
F(w(74) + 0.05, 'sonnerie', 0.3)                      # réveil 6:00
F(w(96) + 0.3, 'frottement', 0.25)                    # céréales versées
F(w(109), 'allumage', 0.25)                           # le lampadaire s'allume
F(w(127) + 0.6, 'frottement', 0.3)                    # la fiche glisse
for i in (147, 149, 152): F(w(i) + 0.1, 'crayon', 0.5)
F(w(167), 'ding', 0.25)                               # le vélo avec un nœud
for d in (0.6, 1.0, 1.7, 2.3, 3.2): F(w(213) + d, 'aboi', 0.4)
F(w(222) + 0.75, 'chute', 0.55)
F(w(244) + 0.02, 'tonnerre', 0.6); F(w(247) + 0.12, 'tonnerre', 0.45)
F(w(255) + 0.1, 'porte', 0.2); F(w(257) + 0.02, 'tonnerre', 0.55); F(w(260), 'tonnerre', 0.35); F(w(265), 'tonnerre', 0.3)
F(w(310) - 0.05, 'bourdon', 0.55)                     # « juste un petit bourdonnement »
for i in (332, 333, 334): F(w(i) + 0.05, 'crayon', 0.3)  # l'écho des trois coches
F(w(365), 'tonnerre', 0.2)

AMB = {'C1': [('office', .22), ('crowd', .1)], 'A1j': [('birds', .12), ('clock', .12)], 'B2': [('clock', .15), ('birds', .08)],
       'A2': [('clock', .12), ('road', .08)], 'B2n': [('clock', .2), ('night-village', .1)],
       'C3': [('birds', .08), ('clock', .1)], 'D2': [('busy-street', .12), ('birds', .06)], 'C4': [('night-village', .08), ('clock', .08)],
       'C5': [('wind', .12), ('night-village', .08)], 'C6': [('restaurant', .18), ('crowd', .08)], 'C2e': [('birds', .12), ('wind-in-trees', .08)],
       'C2c': [('clock', .1), ('birds', .05)], 'C2sn': [('ceiling-fan', .06)], 'C2n': [('clock', .1)], 'C2en': [('light-rain', .25), ('wind', .1)],
       'C2nn': [('light-rain', .18), ('clock', .08)], 'C2p': [('light-rain', .15), ('clock', .1)], 'A2s': [('clock', .12)]}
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

# « Pas de cœur » : silence presque total (ambiances coupées de w(296) à w(314))
SIL = (w(296), w(314))
amb2 = []
for e in amb:
    if e['from'] < SIL[1] and e['to'] > SIL[0]:
        if e['from'] < SIL[0]: amb2.append({**e, 'to': round(SIL[0], 3)})
        if e['to'] > SIL[1]: amb2.append({**e, 'from': round(SIL[1], 3), 'at': round(e['at'] + SIL[1] - e['from'], 2)})
    else: amb2.append(e)
amb = [e for e in amb2 if e['from'] < NOIR]
for e in amb: e['to'] = min(e['to'], NOIR)
musique = {'src': 'musique/ep03_test.wav' if END < 30 else 'musique/ep03.wav', 'v': 0.2,
           'coupes': [] if END < 30 else [[round(w(282) - 0.05, 3), round(w(349) - 0.3, 3)], [round(w(364) - 0.2, 3), END]], 'fin': NOIR}
out = pathlib.Path(__file__).resolve().parents[2] / 'montage/src/habillage_ep03.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb, 'musique': musique, 'noir': NOIR}, open(out, 'w'), indent=1, ensure_ascii=False)
print('écrit', out, len(st), 'cartes', len(fx), 'bruitages', len(amb), 'ambiances')
