"""classe : la salle de classe de l'épisode « L'élève en trop » (metadata in classe.json).

24 desks (4 columns x 6 rows, seats "p0".."p23"), blackboard on the +y wall, pupils face it (yaw 0).
Seat "trop": one RED chair alone at the back, with no desk, under the class photo.
Door with its lock on the +x wall near the board, 24 coat hooks on the same wall.
"""
import math
import os
import random

import sets as S
import sets_school as K
from sets import Batch, mat, emit_mat, plane, cutaway

X0, X1, Y0, Y1, H = -14.0, 14.0, -25.5, 15.0, 12.0
COLS, Y_TOP, PAS = (-9.6, -4.4, 4.4, 9.6), 6.0, 4.7


def text(s, loc, rot, size, material):
    import bpy
    c = bpy.data.curves.new("txt", "FONT")
    c.body, c.size, c.align_x, c.align_y, c.extrude = s, size, "CENTER", "CENTER", 0.01
    c.materials.append(material)
    o = S._link(bpy.data.objects.new("txt", c))
    o.location, o.rotation_euler = loc, [math.radians(v) for v in rot]
    return o


def chaise(B, x, y, col, metal):
    B.box((x, y, 1.45), (1.9, 1.8, 0.22), col)
    B.box((x, y - 0.95, 2.75), (1.9, 0.2, 1.5), col)
    for sx in (-0.8, 0.8):
        B.box((x + sx, y + 0.7, 0.7), (0.16, 0.16, 1.4), metal)
        B.box((x + sx, y - 0.95, 1.2), (0.16, 0.16, 2.4), metal)


def build(rng, lk, autre=False):
    """autre=True : la deuxième classe (couleurs différentes, cadre photo vide, pas de tache au plafond)."""
    rng = random.Random(24 if not autre else 7)
    nuit = bool(lk.get("night"))
    kl = lk.get("kl", 0.42 if nuit else 1.0)
    # version 3 : lk["textes"] = [[texte, z, taille, couleur], ...] au tableau ; "porte" : fermee | vide | ouverte ;
    # "photo" : vraie photo de classe ; "seul" : False = pas de chaise rouge ; "minute" : l'horloge est presque sur l'heure
    porte_etat = lk.get("porte", "ouverte" if nuit else "fermee")
    bois = mat("cl_floor", "#c08a56", 0.45)
    plane("cl_floor", X0 - 1, Y0 - 1, X1 + 1, Y1 + 1, 0.0, bois)
    J = Batch("cl_joints")
    for i in range(24):
        J.box((X0 + 0.6 + i * 1.2, (Y0 + Y1) / 2, 0.004), (0.05, Y1 - Y0, 0.01), mat("cl_joint", "#9a6a3e", 0.6))
    J.build(shadows=False)
    mur, bas, plinthe = mat("cl_wall", "#fff1d6", 0.9), mat("cl_low", "#58b8ae" if not autre else "#f2a65a", 0.7), mat("cl_trim", "#ffffff", 0.6)

    def wall(name, c, size, p, n, deco=None):
        B = Batch(name)
        B.box((c[0], c[1], 1.7), (size[0], size[1], 3.4), bas)
        B.box((c[0], c[1], 3.4 + (H - 3.4) / 2), (size[0], size[1], H - 3.4), mur)
        B.box((c[0], c[1], 3.45), (size[0] + 0.1, size[1] + 0.1, 0.18), plinthe)
        obs = []
        if deco:
            obs = deco(B) or []
        cutaway(B.build() + obs, p, n)

    papier = [mat("cl_pap%d" % i, c, 0.8) for i, c in enumerate(("#ffd24a", "#ff8a80", "#8fd0ff", "#b6e59a", "#d9b8ff"))]
    noir, blanc, metal = mat("cl_noir", "#22252b", 0.5), mat("cl_blanc", "#ffffff", 0.7), mat("cl_metal", "#8a94a3", 0.35)
    cadre = mat("cl_cadre", "#8a5a32", 0.5)

    def tableau(B):
        y = Y1
        B.box((0, y - 0.12, 6.0), (13.4, 0.2, 5.4), cadre)
        B.box((0, y - 0.24, 6.0), (12.8, 0.1, 4.8), mat("cl_board", "#1f5c46", 0.85))
        B.box((0, y - 0.45, 3.3), (12.8, 0.5, 0.15), cadre)
        craie = emit_mat("cl_craie", "#f4fff8", 0.85)
        if lk.get("textes") is not None:
            o = [text(t, (0, y - 0.31, z), (90, 0, 0), q, emit_mat("cl_txt" + c, c, lk.get("craie", 0.9))) for t, z, q, c in lk["textes"]]
        else:
          o = [text("24 + 1 = ?" if not autre else "Bienvenue !", (0, y - 0.31, 6.75), (90, 0, 0), 1.35, craie),
             text("Lundi 13 octobre", (0, y - 0.31, 7.95), (90, 0, 0), 0.6, craie)]
        # horloge ronde : 10 h 20
        for r, m, dy in ((1.05, noir, 0.1), (0.92, blanc, 0.2)):
            for k in range(12):
                B.box((-9.6, y - dy, 8.6), (2 * r * math.cos(math.radians(k * 15)) + 0.02, 0.1, 2 * r * math.sin(math.radians(k * 15)) + 0.02), m)
        # les aiguilles : la sonnerie approche
        if lk.get("minute"):
            rg = emit_mat("cl_rg", "#ff2a1a", 1.0)
            B.box((-9.6, y - 0.27, 8.9), (0.12, 0.05, 0.7), noir)
            for k in range(8):
                B.box((-9.6 + 0.012 * k * 1.2, y - 0.33, 8.62 + k * 0.1), (0.07, 0.05, 0.12), rg)
            B.box((-9.6, y - 0.36, 8.6), (0.2, 0.05, 0.2), rg)
        else:
            B.box((-9.6, y - 0.27, 8.9), (0.1, 0.05, 0.65), noir)
            B.box((-9.35, y - 0.27, 8.6), (0.5, 0.05, 0.1), noir)
        return o

    obs_photo = []

    def photo(y):                      # la vraie photo de classe (photo_classe.jpg), collée dans le cadre
        import bpy
        m = bpy.data.materials.new("cl_vraie_photo")
        m.use_nodes = True
        im = m.node_tree.nodes.new("ShaderNodeTexImage")
        im.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "photo_classe.jpg"))
        b = m.node_tree.nodes["Principled BSDF"]
        m.node_tree.links.new(im.outputs[0], b.inputs["Base Color"])
        m.node_tree.links.new(im.outputs[0], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = 0.35
        b.inputs["Roughness"].default_value = 0.9
        me = bpy.data.meshes.new("photo")
        me.from_pydata([(4.35, y, 5.35), (-4.35, y, 5.35), (-4.35, y, 9.85), (4.35, y, 9.85)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new()
        for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
            uv.data[k].uv = c
        me.materials.append(m)
        return S._link(bpy.data.objects.new("photo", me))

    def fond(B):                       # the class photo: 24 small figures, and bright drawings
        y = Y0
        B.box((0, y + 0.1, 7.6), (9.2, 0.2, 5.0), cadre)
        B.box((0, y + 0.22, 7.6), (8.7, 0.1, 4.5), mat("cl_photo", "#a9d6ee", 0.8))
        peau = [mat("cl_p%d" % i, c, 0.8) for i, c in enumerate(("#f2c9a5", "#b9794e", "#7a4a2e", "#e0ac86"))]
        habits = [mat("cl_h%d" % i, c, 0.8) for i, c in enumerate(("#2f6fe0", "#f5b52e", "#2fae5a", "#8a4fd0", "#ff8fb4", "#f07a2a", "#22a7a0", "#6b7280"))]
        if lk.get("photo"):
            obs_photo.append(photo(y + 0.32))
        for i in range(24 if not autre and not lk.get("photo") else 0):
            r, k = divmod(i, 8)
            x, z = -3.6 + k * 1.03 + (0.25 if r == 1 else 0), 8.55 - r * 1.15
            yy = y + 0.3 + r * 0.05
            B.box((x, yy, z - 0.55), (0.8, 0.06, 0.62), habits[(i * 3 + r) % 8])
            B.box((x, yy, z), (0.5, 0.06, 0.5), peau[(i * 5 + r) % 4])
            B.box((x, yy + 0.01, z + 0.24), (0.56, 0.07, 0.2), (noir, cadre, mat("cl_blond", "#e8b84a", 0.8))[(i * 2 + r) % 3])
        for i, x in enumerate((-12, -9.6, -7.2, 7.2, 9.6, 12)):
            for z in (6.4, 8.8):
                B.box((x, y + 0.06, z), (1.9, 0.08, 1.6), blanc)
                B.box((x, y + 0.12, z), (1.5, 0.05, 1.2), papier[(i + int(z)) % 5])
        return obs_photo

    def porte(B):                      # +x wall: door with a lock near the board, coat hooks behind
        x = X1
        B.box((x - 0.06, 10.5, 4.1), (0.2, 5.0, 8.2), blanc)
        B.box((x - 0.18, 10.5, 3.9), (0.2, 4.3, 7.7), mat("cl_door", "#e0603a", 0.55) if porte_etat == "fermee" else emit_mat("cl_trou", "#020308", 1.0))
        if porte_etat == "vide":
            return manteaux(B)
        if porte_etat == "ouverte":                       # ouverte sur le noir
            B.box((x - 2.0, 13.0, 3.9), (4.0, 0.25, 7.7), mat("cl_door", "#e0603a", 0.55))
            return manteaux(B)
        B.box((x - 0.3, 10.5, 5.9), (0.06, 1.8, 2.2), mat("cl_vitre", "#0d1420", 0.15))
        B.box((x - 0.33, 8.8, 3.9), (0.1, 0.55, 1.5), metal)
        B.box((x - 0.55, 9.05, 4.25), (0.35, 0.9, 0.18), metal)
        manteaux(B)

    def manteaux(B):
        x = X1
        B.box((x - 0.16, -8.5, 5.4), (0.2, 27.0, 0.5), cadre)
        for i in range(24):
            y = 4.4 - i * 1.13
            c = habit[(i * 5) % len(habit)]
            B.box((x - 0.4, y, 4.1), (0.45, 0.85, 2.3), c)
            B.box((x - 0.2, y, 6.0), (0.08, 0.95, 0.42), blanc)
            B.box((x - 0.25, y, 6.0), (0.04, 0.6, 0.1), noir)

    habit = [mat("cl_c%d" % i, c, 0.85) for i, c in enumerate(("#2f6fe0", "#f5b52e", "#2fae5a", "#8a4fd0", "#6b7280", "#22a7a0", "#ff8fb4"))]

    def fenetres(B):
        x = X0
        for y in (-19, -11, -3, 5):
            B.box((x + 0.06, y, 7.0), (0.2, 5.4, 5.2), blanc)
            for dy in (-1.25, 1.25):
                B.box((x + 0.2, y + dy, 7.0), (0.06, 2.3, 4.6), emit_mat("cl_ciel", "#aee0ff" if not nuit else "#26345e", 1.15 if not nuit else 0.7))

    wall("cl_front", (0, Y1 + 0.25), (X1 - X0, 0.5), (0, Y1, 0), (0, -1, 0), tableau)
    wall("cl_back", (0, Y0 - 0.25), (X1 - X0, 0.5), (0, Y0, 0), (0, 1, 0), fond)
    wall("cl_right", (X1 + 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X1, 0, 0), (-1, 0, 0), porte)
    wall("cl_left", (X0 - 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X0, 0, 0), (1, 0, 0), fenetres)
    # desks and chairs
    D = Batch("cl_desks")
    plateau, bleu, rouge = mat("cl_top", "#f0c98c", 0.4), mat("cl_bleu", "#2f7fe0", 0.45), mat("cl_rouge", "#e5231b", 0.45)
    for r in range(6):
        for c, x in enumerate(COLS):
            y = Y_TOP - r * PAS
            D.box((x, y + 2.1, 2.72), (3.3, 1.7, 0.2), plateau)
            for sx in (-1.45, 1.45):
                for sy in (1.45, 2.75):
                    D.box((x + sx, y + sy, 1.3), (0.16, 0.16, 2.6), metal)
            chaise(D, x, y, bleu, metal)
            D.box((x + rng.uniform(-0.8, 0.8), y + 2.1, 2.85), (0.9, 0.7, 0.08), papier[(r * 4 + c * 3) % 5], rng.uniform(-15, 15))
            D.box((x + 2.0, y + 0.2, 0.75), (0.7, 1.2, 1.4), habit[(r * 3 + c) % len(habit)])          # school bag
    if lk.get("seul", True):
        chaise(D, 0, -21.6, rouge, metal)
        D.box((12.0, -7.5, 0.18), (1.7, 2.3, 0.3), rouge, 24)                                              # the coat with no hook
    D.build()
    C = Batch("cl_ceiling")
    C.box((0, (Y0 + Y1) / 2, H + 0.2), (X1 - X0 + 2, Y1 - Y0 + 2, 0.4), mat("cl_ceil", "#ffffff", 0.9))
    for x in (-6, 6):
        for y in (-18, -8, 2, 11):
            C.box((x, y, H - 0.05), (4.4, 1.6, 0.12), emit_mat("cl_neon", "#fffaf0", 1.6 * kl * kl))
    if autre:
        cutaway(C.build(shadows=False), (0, 0, H), (0, 0, -1))
        return lumieres(kl, nuit)
    orange = mat("cl_volcan", "#ff7a1a", 0.5)
    C.cone((0, 0, H - 0.09), 2.3, 2.3, 0.06, orange, sides=13)
    for (x, y, q) in ((2.6, 0.8, 0.7), (-2.5, 1.2, 0.6), (1.4, -2.6, 0.5), (-1.6, -2.4, 0.75), (3.6, -1.1, 0.3), (-3.6, -0.5, 0.3)):
        C.cone((x, y, H - 0.08), q, q, 0.05, orange, sides=11)
    cutaway(C.build(shadows=False), (0, 0, H), (0, 0, -1))
    lumieres(kl, nuit)


def lumieres(kl, nuit):
    c = "#fff1dc" if not nuit else "#b9c8ff"
    K.area_light((0, 6.0, H - 0.5), (20.0, 12.0), 900.0 * kl, c, shadow=True, square=True)
    K.area_light((0, -14.0, H - 0.5), (20.0, 12.0), 900.0 * kl, c, shadow=False, square=True)
