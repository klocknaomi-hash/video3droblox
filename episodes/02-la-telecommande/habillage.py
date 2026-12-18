# Habillage du montage de l'épisode 02 (bruitages, ambiances, effets d'accélération, cartes), calé sur les mots.
#   python3 episodes/02-la-telecommande/habillage.py [fin_en_s]  →  montage/src/habillage_ep02.json
import json, pathlib, sys
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
END = float(sys.argv[1]) if len(sys.argv) > 1 else 21.4
# début de chaque plan (indices de mots) et décor, dans l'ordre de studio/src/episodes/ep02.js
CUTS = [0, 3, 11, 16, 27, 31, 37, 43, 50, 52, 57]
SETS = 'rue rue rue rue chambre_soir chambre_soir amphi amphi amphi amphi_vite chambre_jour'.split()
assert len(CUTS) == len(SETS)
T = [0.0] + [w(i) for i in CUTS[1:]] + [END]

st = []
def S(t, kind, x, y, text=None, dur=1.3): st.append({'t': round(t, 3), 'dur': dur, 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(29), 'carte', 0.5, 0.15, 'LOUIS · 18 ANS', dur=round(w(31) - w(29) - 0.05, 2))

fx = []
def F(t, src, v): fx.append({'t': round(t, 3), 'src': src, 'v': v})
PRESS1 = w(16) + 0.35        # le passant appuie (plan 4)
CLIC = w(51)                 # « clic » (plan 9)
F(w(12), 'allumage', 0.35)               # la télécommande s'allume (gros plan)
F(PRESS1 - 0.05, 'clic', 0.6); F(PRESS1, 'accel', 0.55)
F(w(33), 'allumage', 0.4)                # coffret ouvert, elle s'allume
F(CLIC - 0.04, 'clic', 0.8); F(CLIC + 0.05, 'accel', 0.6)

# effet signature : flash bleu-violet + étirement de l'image ; segments accélérés : vignette violette + pictogramme ▶▶
accel = {'flashes': [round(PRESS1, 3), round(CLIC, 3)],
         'segments': [{'from': round(PRESS1 + 0.15, 3), 'to': round(w(27), 3)}, {'from': round(w(52), 3), 'to': round(w(57), 3)}]}

AMB = {'rue': [('busy-street', .3), ('birds', .12)], 'chambre_soir': [('clock', .22)], 'amphi': [('library', .35)],
       'amphi_vite': [('crowd', .22), ('library', .35)], 'chambre_jour': [('birds', .14), ('clock', .18)]}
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
# la rue s'emballe pendant l'accéléré : la nappe baisse, l'« accel » porte le son
for a in amb:
    if a['src'] == 'busy-street': a['v'] = 0.26

out = pathlib.Path(__file__).resolve().parents[2] / 'montage/src/habillage_ep02.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb, 'accel': accel}, open(out, 'w'), indent=1, ensure_ascii=False)
print('écrit', out, len(st), 'cartes', len(fx), 'bruitages', len(amb), 'ambiances')
