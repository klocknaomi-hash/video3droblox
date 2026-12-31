"""Écrit plan.json et script.txt de la version 3 à partir de timings.json : python3 faire_plan.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
words = json.load(open(D + "/timings.json"))["words"]
open(D + "/script.txt", "w").write(" ".join(words))
XS = (-9.6, -4.4, 4.4, 9.6)
pos = lambda i: [XS[i % 4], 6.0 - (i // 4) * 4.7, 0]
AV = "hana jules mina soren celia felix naya enzo cass liv teo malik fig2 fig3 aya imani fig4 fig5 fig6 fig7 fig8 fig1 fig9 sam".split()
SA, INES, BAS = 1, 2, 10
nom = lambda i: "sacha" if i == SA else "e%d" % i
T = list(range(24))
sans = lambda *x: [i for i in T if i not in x]
cl = lambda idx: {nom(i): pos(i) for i in idx}
assis = lambda idx: [{"who": nom(i), "do": "sit", "on": "p%d" % i, "at": -0.25} for i in idx]
def f(w, face, at=0): return {"who": w, "do": "face", "face": face, "at": at, "body": False}
def d(w, v, at=0, **k): return {"who": w, "do": v, "at": at, **k}
def W(on, size, az, at=0, **k): return {"at": at, "on": on, "size": size, "az": az, "world_az": True, **k}
def ride(*st): return {"at": 0, "ride": list(st)}
def spot(x, y, w, h, z=0): return {"x": x, "y": y, "w": w, "h": h, "z": z}
def tous(idx, faces, at=0): return [f(nom(i), faces[i % len(faces)], at) for i in idx]
def vers(idx, cible, at=0.05):
    import math
    o = []
    cx, cy = pos(cible)[:2]
    for i in idx:
        x, y = pos(i)[:2]
        a = math.degrees(math.atan2(-(cx - x), cy - y))
        o.append(d(nom(i), "look", at + 0.04 * (i % 5), turn=max(-150, min(150, a))))
    return o
B1 = [["L'un de vous", 7.75, 1.15, "#ff5a48"], ["n'est pas humain", 6.65, 1.0, "#ff5a48"]]
B2 = B1 + [["Trouvez-le", 5.4, 0.95, "#f4fff8"], ["avant la sonnerie", 4.45, 0.95, "#f4fff8"]]
P1 = [["PERDU", 6.0, 2.3, "#ff3a2a"]]
P2 = [["PERDU", 7.0, 1.9, "#ff3a2a"], ["PERDU", 5.1, 1.9, "#ff3a2a"]]
JOUR = [["Lundi 13 octobre", 7.95, 0.6, "#f4fff8"]]
BRUME = dict(color="#a9b6da", start=16.0, scale=34.0, max=0.6, sol=0.92, haut=4.2)
def L(textes=JOUR, base="classe_froide", **k): return dict(dict(base=base, textes=textes, porte="fermee", photo=True, seul=False,
                                                                   haze=None if base == "hall" else dict(BRUME, **({"color": "#141c38", "sol": 0.6} if base == "classe_noire" else {}))), **k)
CHAUD = lambda t=JOUR, **k: L(t, "hall", **k)
PL = {"prop": "placard", "pos": [-10.6, 13.95, 0], "yaw": 180}
TAB = spot(0, 14.8, 9.6, 5.2, 3.4)
b = []
def beat(i0, i1, place, do, shots, look, props=None, set_="classe", **k):
    b.append(dict(text=" ".join(words[i0:i1]), set=set_, place=place, life=[0, 0], do=do, shots=shots, look=look, props=([PL] if set_ == "classe" and props is None else props or []), **k))
PROF = [0, 11.4, 180]
# --- 1. la classe
beat(0, 6, cl(T), assis(T) + tous(T, ("joy", "happy", "happy")) + [f("sacha", "joy"), d("sacha", "wave", "w2")],
     [ride(W(spot(0, -3, 11, 6), 0.4, 0, el=16), W("sacha", 0.36, 4, "w2", height="shoulder"), W("sacha", 0.6, 6, "w4", height="shoulder", el=4, face_y=0.38))], CHAUD(),
     [PL, {"prop": "soccer_ball", "pos": [-3, -4, 5], "path": [[0, -8, 4, 0, 4.5, 0], [0.35, 0, 1, 200, 7.5, 200], [0.8, 8, -2, 400, 4.6, 400]]}])
beat(6, 13, {"prof": PROF}, [f("prof", "happy"), d("prof", "point", "w0", xy=[-8, 0]), d("prof", "point", "w3", xy=[8, 0]), f("prof", "smug", "w6")],
     [W("prof", 0.5, 168, height="chest"), W("prof", 0.8, 180, "w6", height="chest", face_y=0.4)], CHAUD(), sfx=[["ui_error_0", "w6", 0.4]])
beat(13, 20, cl([0, 1, 2, 3, 5, 6, 7]), assis([0, 1, 2, 3, 5, 6, 7]) + [f(nom(i), "shock", "w4") for i in (0, 1, 2, 3, 5, 6, 7)] + [d(nom(i), "look", "w3", turn=-70) for i in (0, 2, 5, 6)],
     [W(spot(13, 10.5, 1, 7.6, 0), 0.62, 100, el=8), W("sacha", 0.6, 6, "w6", height="shoulder", el=4, face_y=0.38, move="push")], L(porte="vide"),
     [PL, {"prop": "porte_classe", "pos": [13.75, 12.65, 0], "yaw": 180, "path": [[0, 13.75, 12.65, 172], ["w3", 13.75, 12.65, 180], ["w4+0.12", 13.75, 12.65, 270]]}],
     sfx=[["door_close_1", "w4+0.1", 1.2], ["thud", "w4+0.12", 1.1], ["metal_heavy_1", "w6", 0.7]])
# --- 2. le message
beat(20, 24, {"prof": [-4.8, 12.6, 160]}, [f("prof", "smug")], [W(TAB, 0.36, 180, el=2, move="push", amount=0.2)], L([]), sfx=[["ui_scratch_1", 0.1, 0.9], ["ui_scratch_3", "w3", 0.9]])
beat(24, 32, {"prof": [-4.8, 12.6, 160]}, [f("prof", "smug")], [W(TAB, 0.37, 180, el=2)], L(B1), sfx=[["ui_scratch_2", 0.05, 0.9], ["thud", "w7", 0.8]])
beat(32, 36, {"prof": [-4.8, 12.6, 160]}, [f("prof", "smug")], [W(TAB, 0.37, 180, el=2)], L(B2), sfx=[["ui_scratch_4", 0.05, 0.9]])
beat(36, 41, cl(T), assis(T) + tous(T, ("terror", "worried", "shock")) + [d(nom(i), "tremble", 0.1, until="w4") for i in (1, 2, 5, 6)],
     [ride(W(spot(0, 2, 13, 6), 0.5, 0, el=18), W("sacha", 0.5, 5, "w3", height="shoulder", el=5, face_y=0.4))], L(B2), sfx=[["thud", "w4", 0.9]])
beat(41, 45, {"prof": PROF}, [f("prof", "smug"), f("prof", "grin", "w3")], [W("prof", 0.62, 176, height="chest", face_y=0.38, move="push", amount=0.35)], L(B2))
# --- 3. la règle
beat(45, 52, cl(T), assis(sans(2, 3)) + [d("e2", "stand"), d("e3", "stand"), f("e2", "worried"), f("e3", "worried"), d("e2", "turn", 0.05, yaw=-35), d("e3", "turn", 0.05, yaw=35), d("e2", "talk", "w1", until="w4"), d("e3", "talk", "w4", until="w6")] + tous(sans(2, 3), ("worried", "sus")),
     [ride(W("e2", 0.5, -8, height="shoulder", face_y=0.38), W("e2", 0.54, -4, "w3", height="shoulder", face_y=0.38), W("e3", 0.54, 10, "w5", height="shoulder", face_y=0.38))], L(B2))
beat(52, 58, {"prof": PROF}, [f("prof", "grin"), d("prof", "talk", 0, until="w3"), f("prof", "smug", "w5")], [W("prof", 0.85, 190, height="shoulder", face_y=0.4, move="push", amount=0.3)], L(B2))
# --- 4. Basile
beat(58, 66, cl(T), assis(T) + tous(sans(BAS), ("sus", "worried")) + [f("e10", "terror"), d("e10", "tremble", 0.05, until="w4"), f("e10", "teary", "w3"), f("e10", "terror", "w6")],
     [W("e10", 0.62, 58, height="shoulder", el=3, face_y=0.4), W("e10", 0.76, 26, "w2", height="shoulder", el=-2, face_y=0.42, move="push")], L(B2))
beat(66, 70, cl(T), assis(sans(6, 9, 11)) + [d(nom(i), "stand") for i in (6, 9, 11)] + tous(sans(BAS), ("angry", "sus")) + [f("e10", "terror")] + vers(sans(BAS, 6, 9, 11), BAS) + [d(nom(i), "point", 0.1, xy=pos(BAS)[:2]) for i in (6, 9, 11)],
     [W("e10", 0.34, 24, height="chest", el=28, move="pull", amount=0.4)], L(B2), sfx=[["thud", "w3", 0.9]])
beat(70, 72, cl(T), assis(T) + tous(T, ("terror", "shock")) + [d(nom(i), "look", 0.05, nod=-18) for i in T], [W(spot(0, 1, 12, 6), 0.5, 0, el=10)], L(B2), sfx=[["ui_glitch_1", 0.1, 0.8]])
beat(72, 74, cl(T), assis(T) + tous(T, ("terror", "shock")), [W(spot(0, 1, 12, 6), 0.5, 0, el=10)], L(B2, "classe_noire", craie=0.5), sfx=[["metal_heavy_2", 0.02, 1.1], ["thud", 0.05, 1.0]])
beat(74, 82, cl(sans(BAS)), assis(sans(BAS)) + tous(sans(BAS), ("shock", "terror"), 0.1) + vers(sans(BAS), BAS, 0.15) + [d(nom(i), "recoil", "w7") for i in ()],
     [W(spot(*pos(BAS)[:2], 5, 5), 0.42, 62, el=22), W(spot(*pos(BAS)[:2], 3.0, 3.6), 0.46, 50, "w4", el=26, move="pull", amount=0.4)], L(B2), sfx=[["ui_glitch_1", 0.02, 0.6], ["thud", "w7", 1.0]])
beat(82, 85, {"prof": [-5.0, 12.4, 170]}, [f("prof", "grin")], [W(TAB, 0.36, 180, el=2, move="push", amount=0.12)], L(P1), sfx=[["ui_scratch_2", 0.05, 0.9], ["ui_error_4", "w2", 0.8], ["thud", "w2", 1.0]])
# --- 5. Inès
i2 = sans(BAS)
beat(85, 90, cl(i2), assis(sans(BAS, INES, 7, 3)) + [d(nom(i), "stand") for i in (7, 3, INES)] + tous(sans(BAS, INES), ("angry", "sus")) + [f("e2", "terror"), d("e2", "tremble", "w1", until="w4")] + vers(sans(BAS, INES, 7, 3), INES) + [d(nom(i), "point", "w2", xy=pos(INES)[:2]) for i in (7, 3)],
     [W("e2", 0.42, 14, height="chest", el=18, move="orbit", amount=0.5)], L(P1))
beat(90, 91, cl(i2), assis(i2) + tous(i2, ("terror", "shock")), [W("e2", 0.42, 4, height="chest", el=12)], L(P1, "classe_noire", craie=0.5), sfx=[["metal_heavy_2", 0.02, 1.1], ["thud", 0.05, 1.0]])
i3 = sans(BAS, INES)
beat(91, 93, cl(i3), assis(i3) + tous(i3, ("terror", "shock")) + vers(i3, INES, 0.02), [W(spot(*pos(INES)[:2], 4.2, 4), 0.4, 8, el=22, move="push", amount=0.4)], L(P1), sfx=[["thud", 0.05, 1.0]])
beat(93, 94, {"prof": [-5.0, 12.4, 170]}, [f("prof", "grin")], [W(TAB, 0.36, 180, el=2, move="push", amount=0.12)], L(P2), sfx=[["ui_error_4", 0.05, 0.8], ["thud", 0.05, 1.0]])
beat(94, 97, {}, [], [ride(W(spot(-9.6, 14.7, 2.3, 2.3, 7.45), 0.36, 180, el=0), W(spot(-9.6, 14.7, 2.3, 2.3, 7.45), 0.5, 180, "w2", el=0))], L(P2, minute=True), sfx=[["ui_toggle_0", 0.05, 0.9], ["ui_toggle_1", 0.45, 0.9], ["ui_toggle_0", 0.85, 0.9], ["ui_toggle_1", 1.2, 0.9]])
# --- 6. le placard et la photo
beat(97, 102, cl(i3), assis(i3) + tous(i3, ("worried", "terror")) + [f("sacha", "sus"), d("sacha", "look", "w1", turn=35), f("sacha", "terror", "w4")],
     [W("sacha", 0.78, -14, height="shoulder", el=4, face_y=0.4, move="push", amount=0.3)], L(P2, minute=True), sfx=[["ui_scratch_0", "w1", 1.0], ["ui_scratch_4", "w3", 1.1], ["wood_knock_1", "w4+0.3", 0.8]])
sec = [[0, -10.6, 13.95, 180], [0.15, -10.6, 13.95, 180]]
for t0 in (0.2, 0.75, 1.3):
    for k in range(5):
        sec.append([t0 + 0.05 * k, -10.6 + (0.1 if k % 2 else -0.1), 13.95, 180 + (1.6 if k % 2 else -1.6)])
    sec.append([t0 + 0.27, -10.6, 13.95, 180])
beat(102, 105, {}, [], [W(spot(-10.6, 13.0, 4.8, 7.0), 0.5, 172, el=4, move="push", amount=0.5)], L(P2, minute=True), [dict(PL, path=sec)],
     sfx=[["wood_knock_0", 0.2, 1.3], ["wood_knock_2", 0.75, 1.4], ["ui_scratch_3", 1.0, 1.0], ["wood_knock_3", 1.3, 1.5]])
beat(105, 111, dict(cl(sans(BAS, INES, SA)), sacha=[0, -13, 180]), assis(sans(BAS, INES, SA)) + tous(sans(BAS, INES, SA), ("worried", "terror")) + [d("sacha", "walk", -0.25, to=[0, -18.5]), f("sacha", "worried"), f("sacha", "shock", "w4")],
     [W("sacha", 0.42, 176, height="chest", el=6, follow=True, face_y=0.4)], L(P2, minute=True))
PH = lambda x, z, w, h: spot(x, -25.1, w, h, z)
beat(111, 123, {}, [], [ride(W(PH(1.9, 5.8, 4.4, 3.8), 0.5, 0, el=0), W(PH(0.7, 5.8, 4.4, 3.8), 0.5, 0, "w4", el=0), W(PH(-3.5, 5.4, 1.9, 2.6), 0.5, 0, "w9", el=0))], L(P2, minute=True))
beat(123, 129, {"prof": [0, 9.5, 180]}, [f("prof", "sourire")],
     [ride(W(PH(-3.5, 5.4, 1.9, 2.6), 0.5, 0, el=0), W(PH(-3.4, 5.9, 1.3, 1.5), 0.55, 0, "w1", el=0)), W("prof", 0.4, 180, "w2", height="chest", el=3, move="push", amount=0.8)], L(P2, "classe_froide", minute=True, craie=0.7, kl=0.16, exposure=-0.35, ambient=dict(color="#6a7cc0", strength=0.4)), sfx=[["thud", "w2", 1.2], ["thud", "w5", 1.0]])
# --- 7. le piège
beat(129, 137, {"prof": PROF}, [f("prof", "happy"), d("prof", "point", "w0", xy=[-8, 0]), d("prof", "point", "w2", xy=[8, 0]), f("prof", "grin", "w4"), d("prof", "pose", "w5", pose={"arms.swing": 78, "arms.twist": 62, "arms.raise": 0}), f("prof", "sourire", "w7")],
     [W("prof", 0.5, 172, height="chest"), W("prof", 0.85, 182, "w4", height="shoulder", face_y=0.4, move="push")], CHAUD([["24 + 1", 6.6, 1.9, "#f4fff8"]]), sfx=[["thud", "w7", 1.0]])
beat(137, 141, cl(i3), assis(sans(BAS, INES, SA)) + tous(sans(BAS, INES, SA), ("shock", "worried")) + [d("sacha", "stand", 0.15), f("sacha", "angry")] + vers(sans(BAS, INES, SA), SA, 0.3),
     [W("sacha", 0.5, -14, height="chest", el=-2, face_y=0.38, move="push")], L(P2, minute=True))
beat(141, 150, cl(i3) | {"prof": PROF}, assis(sans(BAS, INES, SA)) + tous(sans(BAS, INES, SA), ("shock", "worried")) + [d("sacha", "stand", -0.25), f("sacha", "angry"), d("sacha", "point", 0.05, xy=PROF[:2]), d("sacha", "talk", "w3", until="w5", mood="angry"), f("prof", "blank")],
     [W("sacha", 0.62, 10, height="shoulder", el=2, face_y=0.38), W("prof", 0.62, 178, "w5", height="chest", face_y=0.38, move="push", amount=0.4)], L(P2, minute=True))
beat(150, 154, {"prof": PROF}, [f("prof", "smug"), f("prof", "grin", "w1"), f("prof", "sourire", "w3")], [W("prof", 1.0, 180, height="shoulder", face_y=0.42, move="push", amount=0.35)], L(P2, "classe_froide", minute=True, kl=0.25), sfx=[["ui_glitch_2", "w3", 0.7]])
beat(154, 156, {"prof": PROF}, [f("prof", "sourire"), d("prof", "grow", 0.08, to=1.7, dur=0.9)], [ride(W(spot(0, 11.4, 4, 6), 0.62, 176, el=-2), W(spot(0, 11.4, 4, 9.6), 0.72, 176, 0.9, el=-2))], L(P2, "classe_froide", minute=True, kl=0.16), sfx=[["thud", 0.1, 1.2], ["metal_heavy_3", 0.4, 0.8]])
beat(156, 159, {"prof": PROF}, [d("prof", "grow", -1.5, to=1.7, dur=0.1), f("prof", "sourire"), d("prof", "look", 0.1, turn=14, nod=8)], [W("prof", 1.05, 186, height="shoulder", face_y=0.42, el=-4, move="push")], L(P2, "classe_froide", minute=True, kl=0.12, craie=0.7, exposure=-0.3, ambient=dict(color="#6a7cc0", strength=0.4)))
# --- 8. sauvés
beat(159, 163, cl(i3), assis(sans(BAS, INES, SA)) + tous(i3, ("shock", "terror")) + [d("sacha", "stand", -0.25), d("sacha", "look", 0.1, nod=-15)],
     [ride(W(spot(-9.6, 14.7, 2.3, 2.3, 7.45), 0.3, 180, el=0), W(spot(-9.6, 14.7, 2.3, 2.3, 7.45), 0.5, 180, "w3", el=0))], L(P2, minute=True), sfx=[["fire_alarm", 0.05, 0.5]])
beat(163, 170, {"prof": PROF}, [d("prof", "grow", -1.5, to=1.7, dur=0.1), f("prof", "scream"), f("prof", "scream", 0.3), d("prof", "tremble", 0, until="w3"), d("prof", "grow", "w4", to=0.05, dur=0.7), d("prof", "vanish", "w6")],
     [ride(W(spot(0, 11.4, 4, 9.8), 0.74, 176, el=0), W(spot(0, 11.4, 4, 9.8), 0.8, 180, "w3", el=0))], L(P2), sfx=[["ui_glitch_3", "w0", 0.9], ["whoosh_2", "w4", 1.2], ["thud", "w6", 1.1]])
beat(170, 176, cl(T), assis(T) + tous(T, ("joy", "shock", "joy")) + [f("e10", "dizzy"), f("e2", "dizzy"), f("e2", "joy", "w3"), f("e10", "joy", "w3"), d("e2", "cheer", "w4", n=1), d("e10", "cheer", "w4", n=1)],
     [W("e2", 0.5, 12, height="shoulder", el=6, face_y=0.38), W("e10", 0.56, 34, "w2", height="shoulder", el=8, face_y=0.38)], CHAUD(), sfx=[["sparkle", 0.05, 0.8], ["sparkle", "w2", 0.6]])
PO = {"prop": "placard_ouvert", "pos": [-10.6, 13.95, 0], "yaw": 180, "soft": True}
beat(176, 186, {"prof2": [-10.6, 13.6, 180], "sacha": [-6.4, 8.6, 40]}, [f("prof2", "dizzy"), d("prof2", "tremble", 0, until="w4"), f("prof2", "worried", "w4"), f("prof2", "happy", "w9"), f("sacha", "shock"), f("sacha", "joy", "w9")],
     [W(spot(-10.6, 13.0, 4.8, 7.0), 0.52, 166, el=4), W("prof2", 0.85, 168, "w6", height="shoulder", el=10, face_y=0.4)], CHAUD(), [PO], sfx=[["door_open_0", 0.05, 1.0]])
beat(186, 187, {"prof2": [0, 11.4, 180]}, [f("prof2", "joy"), d("prof2", "cheer", 0, n=1)], [W("prof2", 0.66, 176, height="chest", face_y=0.38)], CHAUD(), [PO], sfx=[["sparkle", 0.05, 0.6]])
beat(187, 190, cl(T), [d(nom(i), "stand", -0.25) for i in T] + [d(nom(i), "cheer", 0.05 * (i % 4), n=2) for i in T] + tous(T, ("joy",)), [W("sacha", 0.4, -8, height="chest", el=9)], CHAUD())
beat(190, 196, {"prof2": [2.0, 11.4, 180]}, [f("prof2", "happy"), d("prof2", "point", "w1", xy=[-8, 0]), d("prof2", "point", "w3", xy=[8, 0]), f("prof2", "joy", "w5")], [ride(W(spot(0.2, 11.4, 6.4, 8.2), 0.62, 180, el=2), W(spot(0.2, 11.4, 6.4, 8.2), 0.66, 180, "w5", el=2))], CHAUD([["Mardi 14 octobre", 7.95, 0.6, "#f4fff8"], ["24      ", 6.2, 1.7, "#f4fff8"]]))
beat(196, 197, cl(T), assis(T) + tous(T, ("happy", "joy")) + [f("sacha", "joy"), d("sacha", "look", 0.3, nod=-10)], [W("sacha", 0.6, 6, height="shoulder", el=4, face_y=0.38)], CHAUD())
# --- 9. le petit frère
MA = "dining_room"
petit = d("frere", "grow", -1.5, to=0.74, dur=0.1)
beat(197, 205, {"sacha": [2.0, 3.5, 40], "frere": [-9, 3.5, -90]}, [petit, d("frere", "scurry", -0.25, to=[-1.9, 3.5]), f("frere", "joy"), f("sacha", "happy"), d("sacha", "wave", "w5")],
     [W("sacha", 0.5, -4, height="chest", el=5, side=0.0), W(spot(0.1, 3.5, 6, 5.4), 0.5, 0, "w3", el=4)], dict(exposure=-0.55, bloom=0.12, sat=0.95), [], MA)
beat(205, 211, {"sacha": [2.0, 3.5, 28], "frere": [-1.9, 3.5, -22]}, [petit, f("frere", "joy"), d("frere", "talk", 0, until="w4", mood="happy"), f("sacha", "happy"), f("sacha", "shock", "w4")],
     [W("frere", 0.66, -14, height="shoulder", face_y=0.38), W("sacha", 0.8, 16, "w4", height="shoulder", face_y=0.4, move="push")], dict(exposure=-0.55, bloom=0.12, sat=0.95), [], MA)
beat(211, 215, {"frere": [2.6, 3.4, 0], "prof": [-1.6, -1.6, -8]}, [petit, f("frere", "happy"), f("prof", "sourire"), d("prof", "grow", -1.5, to=1.25, dur=0.1), d("prof", "wave", "w2", face="sourire")],
     [ride(W("frere", 0.42, 4, height="shoulder", face_y=0.4), W("prof", 0.55, 0, "w2", height="shoulder", face_y=0.4), W("prof", 1.0, 0, "w3+0.7", height="shoulder", face_y=0.42))], dict(exposure=-1.5, bloom=0.1, sat=0.8, ambient=dict(color="#4a5cb0", strength=0.5)), [], MA, sfx=[["thud", "w2", 1.2], ["thud", "w3+0.7", 1.2]])
cast = {"sacha": "jules", "prof": "alma", "prof2": "bea", "frere": "pip", **{"e%d" % i: a for i, a in enumerate(AV) if i != SA}}
for q in b:
    if q["look"] is None:
        del q["look"]
assert " ".join(q["text"] for q in b) == " ".join(words)
json.dump({"style": 2, "main_character": "", "cast": cast, "beats": b}, open(D + "/plan.json", "w"), indent=1, ensure_ascii=False)
print(len(b), "plans")
