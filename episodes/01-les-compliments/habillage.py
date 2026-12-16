# Génère l'habillage du montage (autocollants, bruitages, ambiances) calé sur les mots de la voix.
#   python3 episodes/01-les-compliments/habillage.py  →  montage/src/habillage_ep01.json
import json, pathlib
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
END = 101.0
# début de chaque plan (indices de mots) et décor, dans l'ordre de studio/src/episodes/ep01.js
CUTS = [0,3,8,14,19,25,28,32,38,44,50,56,63,67,73,80,85,88,92,98,105,108,116,120,124,129,134,141,149,152,153,157,163,167,173,179,185,191,200,203,213,217,222,225,228,233,244,252,256,260,269,278,285,289,295,301,309,320]
SETS = 'D1 D2 D2 D2 D5 D2 D2 D2 D3 D3 D5 D5 D5 D5 D5 D6 D2 D2 D2 D2 D2 D2 D2 D4 D2 D2 D2 D2 D2 D2 D2 D2 D2 D2 D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5f D5 D5 D5'.split()
assert len(CUTS) == len(SETS) == 58
T = [0.0] + [w(i) for i in CUTS[1:]] + [END]
def next_cut(t): return min(x for x in T if x > t + 0.05)

st = []
def S(t, kind, x, y, text=None, dur=1.3):
    d = min(dur, next_cut(t) - t)
    st.append({'t': round(t, 3), 'dur': round(d, 2), 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(4) + 0.15, 'coeur', 0.5, 0.3)
S(w(12), 'plus', 0.3, 0.2, '+10 cm')
S(w(17), 'mesure', 0.5, 0.2, '30 cm')
S(w(31) - 0.15, 'plus', 0.66, 0.2, '+10 cm')
S(w(37) - 0.15, 'plus', 0.66, 0.2, '+10 cm')
S(w(42), 'mesure', 0.7, 0.16, '4 m')
S(w(58), 'coeur', 0.3, 0.25, dur=0.8); S(w(59), 'coeur', 0.72, 0.18, dur=0.8)
S(w(64), 'mesure', 0.5, 0.16, '200 m', dur=1.0)
S(w(87), 'carte', 0.5, 0.17, 'LINA', dur=1.4)
S(w(88), 'carte', 0.5, 0.17, '16 ANS')
S(w(90), 'mesure', 0.5, 0.33, '0 COMPLIMENT', dur=1.2)
S(w(120), 'mesure', 0.66, 0.15, '3 H')
S(w(132), 'plus', 0.5, 0.18, '+15 cm')
S(w(144), 'carte', 0.5, 0.15, 'YANIS')
S(w(155), 'plus', 0.5, 0.2, '+10 cm')
S(w(163), 'onomato', 0.55, 0.26, 'POUF')
S(w(202), 'onomato', 0.5, 0.22, 'CRAC')
S(w(208), 'onomato', 0.5, 0.18, 'PSSSHHH', dur=1.2)
S(w(217), 'mesure', 0.5, 0.14, '200 m', dur=1.1); S(w(220), 'mesure', 0.5, 0.14, '100 m', dur=0.6); S(w(221), 'mesure', 0.5, 0.14, '10 m', dur=0.5)
S(w(223), 'mesure', 0.62, 0.2, '30 cm')
S(w(250), 'onomato', 0.5, 0.2, 'BONG')
S(w(292), 'or', 0.5, 0.15, '+1 M', dur=1.6)
S(w(300), 'onomato', 0.5, 0.2, 'PLEIN !')
S(w(307), 'plus', 0.5, 0.18, '+10 cm')

fx = []
def F(t, src, v): fx.append({'t': round(t, 3), 'src': src, 'v': v})
F(w(4) + 0.1, 'coeur', 0.5); F(w(12), 'pop', 0.7); F(w(17), 'ding', 0.4)
F(w(31), 'pop', 0.7); F(w(37), 'pop', 0.7); F(w(42), 'ding', 0.4)
F(w(47), 'frottement', 0.45); F(w(64), 'ding', 0.4)
F(w(90), 'ding', 0.3); F(w(116) + 0.05, 'impact', 0.55); F(w(120), 'ding', 0.35)
F(w(155), 'pop', 0.6); F(w(163), 'pouf', 0.8)
F(w(202), 'crac', 0.85); F(w(202) - 0.08, 'impact', 0.5)
F(w(205), 'sifflement', 0.3); F(w(212), 'sifflement', 0.3)
F(w(217), 'ding', 0.3); F(w(220), 'ding', 0.3); F(w(221), 'ding', 0.3); F(w(223), 'ding', 0.4)
F(w(246) + 0.1, 'toc', 0.3); F(w(250), 'bong', 0.55)
F(w(292), 'pop', 0.8); F(w(292), 'ding', 0.5)
F(w(296) + 0.1, 'toc', 0.5); F(w(300), 'toc', 0.8)
F(w(307), 'pop', 0.6)
F(w(260), 'nappe', 0.05); F(w(260) + 15.5, 'nappe', 0.045)  # nappe douce sur la fin émouvante

# ambiances : une ou deux nappes par décor, continues tant que le décor ne change pas
AMB = {'D1': [('wind', .35), ('birds', .25)], 'D2': [('busy-street', .32), ('birds', .12)], 'D3': [('road', .22), ('birds', .2)],
       'D4': [('clock', .25), ('ceiling-fan', .12)], 'D5': [('crowd', .3), ('birds', .12)], 'D5f': [('carousel', .1), ('crowd', .32)], 'D6': [('ceiling-fan', .3)]}
amb, at = [], {}
i = 0
while i < 58:
    j = i
    while j + 1 < 58 and SETS[j + 1] == SETS[i]: j += 1
    a, b = T[i], T[j + 1]
    for src, v in AMB[SETS[i]]:
        if src == 'crowd' and SETS[i] == 'D5f': continue
        o = at.get(src, 3.0)
        if o + (b - a) > 88: o = 3.0
        amb.append({'from': round(a, 3), 'to': round(b, 3), 'src': src, 'v': v, 'at': round(o, 2)}); at[src] = o + (b - a) + 2
    i = j + 1
# la foule de la fête : forte puis presque silence après « Plus personne n'osait parler »
fete0 = w(173)
amb += [{'from': round(fete0, 3), 'to': round(w(252), 3), 'src': 'crowd', 'v': 0.2, 'at': 5.0},
        {'from': round(w(252), 3), 'to': round(w(301), 3), 'src': 'crowd', 'v': 0.06, 'at': 40.0}]
amb = [a for a in amb if not (a['src'] == 'carousel' and a['from'] >= w(252))]
for a in amb:
    if a['src'] == 'carousel' and a['to'] > w(252): a['to'] = round(w(252), 3)
amb.append({'from': round(w(252), 3), 'to': round(w(301), 3), 'src': 'wind', 'v': 0.18, 'at': 30.0})
# chien qui aboie sur le plan du chien
amb.append({'from': round(w(134), 3), 'to': round(w(141), 3), 'src': 'dog-barking', 'v': 0.35, 'at': 2.0})
for a in amb: a['v'] = round(a['v'] * 0.55, 3)  # ambiances ≈ 14 dB sous la voix
out = D.parent.parent / 'montage/src/habillage_ep01.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb}, open(out, 'w'), indent=1, ensure_ascii=False)
print(len(st), 'autocollants,', len(fx), 'bruitages,', len(amb), 'ambiances')
