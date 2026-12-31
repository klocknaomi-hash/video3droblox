# Habillage du montage de l'épisode 04 (cartes, bruitages, ambiances, musique), calé sur les mots.
#   python3 episodes/04-leleve-en-trop/habillage.py [fin_en_s]  →  montage/src/habillage_ep04.json
import json, pathlib, sys
D = pathlib.Path(__file__).parent
W = json.load(open(D / 'audio/words.json'))
w = lambda i: W[i]['s']
END = float(sys.argv[1]) if len(sys.argv) > 1 else w(60)

st = []
def S(t, kind, x, y, text=None, dur=1.3): st.append({'t': round(t, 3), 'dur': dur, 'kind': kind, 'x': x, 'y': y, **({'text': text} if text else {})})
S(w(12) + 0.05, 'onomato', 0.5, 0.13, '25', dur=0.9)
S(w(24) + 0.02, 'onomato', 0.5, 0.2, 'CLAC !', dur=0.65)

fx = []
def F(t, src, v):
    if t < END - 0.05: fx.append({'t': round(t, 3), 'src': src, 'v': v})
F(0.0, 'brouhaha', 0.22)                                    # les élèves se taisent d'un coup
for k in range(4): F(w(6) + 0.45 + k * 0.5, 'tic', 0.16)
F(w(12) + 0.1, 'sourd', 0.6)                                # « vingt-cinq »
for k in range(4): F(w(13) + 0.06 + k * (w(17) - w(13)) / 4.2, 'tic', 0.4)   # un tic par visage
F(w(24) - 0.3, 'serrure', 0.7)                              # la clé tourne sur « clé »
F(w(34) + 0.45, 'whoosh', 0.25)                             # la caméra plonge
F(w(48) + 0.05, 'glissiere', 0.22)
t = w(52)
while t < END: F(t, 'tic', 0.45); t += 0.5
F(w(60) - 2.2, 'tension', 0.22)

amb = [{'from': 0, 'to': round(END, 3), 'src': 'clock', 'v': 0.1, 'at': 3.0}, {'from': 0, 'to': round(w(17), 3), 'src': 'birds', 'v': 0.08, 'at': 4.0}]
musique = {'src': 'musique/ep04_test.wav', 'v': 0.2, 'coupes': [[round(w(12) - 0.02, 3), round(w(12) + 0.75, 3)]]}
out = D.resolve().parents[1] / 'montage/src/habillage_ep04.json'
json.dump({'stickers': st, 'sfx': fx, 'ambiance': amb, 'musique': musique}, open(out, 'w'), indent=1, ensure_ascii=False)
print('écrit', out, len(st), 'cartes', len(fx), 'bruitages')
