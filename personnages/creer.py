"""Nos personnages originaux en blocs : corps, tête, cheveux, visages et vêtements créés ici, sans aucun fichier Roblox.

    python3 personnages/creer.py story-kit            tous les personnages -> story-kit/assets/avatars_classic/<nom>/
    python3 personnages/creer.py story-kit sacha ines seulement ceux-là

La palette est dans palette.py. Le format écrit est celui que lit le moteur de rendu (avatar.json + images).
Repère : x à droite, y en haut, -z devant.
"""
import json
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PX = 220                       # pixels par unité
L = Image.LANCZOS


def rgb(c, k=1.0):
    c = c.lstrip("#")
    v = [int(c[i:i + 2], 16) for i in (0, 2, 4)]
    return tuple(int(max(0, min(255, a * k if k <= 1 else a + (255 - a) * (k - 1)))) for a in v)


# ------------------------------------------------------------------ formes

class Geo:
    def __init__(self):
        self.v, self.n, self.u, self.f = [], [], [], []

    def add(self, v, n, u, f):
        o = len(self.v)
        self.v += [[round(float(q), 4) for q in p] for p in v]
        self.n += [[round(float(q), 3) for q in p] for p in n]
        self.u += [[round(float(q), 5) for q in p] for p in u]
        self.f += [[int(i) + o for i in t] for t in f]

    def dict(self):
        return dict(verts=self.v, normals=self.n, uvs=self.u, faces=self.f)


FACES = {  # nom : (axe u, axe v (vers le bas), normale), vus de l'extérieur
    "front": ((-1, 0, 0), (0, -1, 0), (0, 0, -1)), "back": ((1, 0, 0), (0, -1, 0), (0, 0, 1)),
    "right": ((0, 0, -1), (0, -1, 0), (1, 0, 0)), "left": ((0, 0, 1), (0, -1, 0), (-1, 0, 0)),
    "top": ((-1, 0, 0), (0, 0, -1), (0, 1, 0)), "bottom": ((-1, 0, 0), (0, 0, 1), (0, -1, 0))}


def bloc(size, r, n=7, center=(0, 0, 0), uvmap=None, keep=None, taper=None):
    """Bloc arrondi. uvmap(face, s, t, point) -> (u, v) ; keep(point, face) retire des morceaux ; taper(point) déforme."""
    g = Geo()
    h = np.array(size, float) / 2
    for name, (au, av, no) in FACES.items():
        au, av, no = (np.array(a, float) for a in (au, av, no))
        hu, hv = abs(au) @ h, abs(av) @ h
        # points serrés dans les arrondis
        def line(H):
            k = 1 if max(size) < .45 else 2 if max(size) < 1.7 or r < .1 else max(2, n // 2)
            a = [-H + r * (1 - math.cos(i / k * math.pi / 2)) for i in range(k + 1)]
            m = list(np.linspace(-H + r, H - r, 9 if keep and max(size) < 1.7 else 6 if keep or taper else 2))[1:-1]
            return a + m + [-q for q in reversed(a)]
        U, V = line(hu), line(hv)
        vs, ns, us, ok = [], [], [], []
        for b in V:
            for a in U:
                p = au * a + av * b + no * (abs(no) @ h)
                q = np.clip(p, -(h - r), h - r)
                d = p - q
                d = d / (np.linalg.norm(d) + 1e-9)
                w = q + d * r
                if taper:
                    w = np.array(taper(w), float)
                ok.append(keep is None or keep(w, name))
                w = w + np.array(center)
                vs.append(w)
                ns.append(d)
                us.append(uvmap(name, (a + hu) / (2 * hu), (b + hv) / (2 * hv), w) if uvmap else (0.5, 0.5))
        W = len(U)
        fs = []
        for j in range(len(V) - 1):
            for i in range(W - 1):
                q = (j * W + i, (j + 1) * W + i, (j + 1) * W + i + 1, j * W + i + 1)
                if all(ok[k] for k in q):
                    fs += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        g.add(vs, ns, us, fs)
    return g


def meche(g, pts, w0, w1, plat=0.55, k=10, seg=8, up=None, var=0.0):
    """Une mèche : tube aplati et effilé le long d'une courbe de Bézier (3 ou 4 points)."""
    P = [np.array(p, float) for p in pts]
    if len(P) == 3:
        f = lambda t: (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t * t * P[2]
    else:
        f = lambda t: (1 - t) ** 3 * P[0] + 3 * t * (1 - t) ** 2 * P[1] + 3 * t * t * (1 - t) * P[2] + t ** 3 * P[3]
    vs, ns, us = [], [], []
    for i in range(k + 1):
        t = i / k
        c, d = f(t), f(min(1, t + 0.01)) - f(max(0, t - 0.01))
        d /= np.linalg.norm(d) + 1e-9
        o = np.array(up, float) if up is not None else c * np.array((1, 0.35, 1))      # vers l'extérieur de la tête
        o = o - d * (o @ d)
        o /= np.linalg.norm(o) + 1e-9
        s = np.cross(d, o)
        w = (w0 + (w1 - w0) * t ** 1.5) * (0.72 + 0.28 * math.sin(min(1, t * 2.2) * math.pi / 2))
        if t > 0.8:
            w *= math.sqrt(max(0.0, 1 - ((t - 0.8) / 0.2) ** 2)) * 0.98 + 0.02
        for j in range(seg):
            a = 2 * math.pi * j / seg
            e = s * math.cos(a) * w + o * math.sin(a) * w * plat
            m = s * math.cos(a) * plat + o * math.sin(a)
            vs.append(c + e)
            ns.append(m / np.linalg.norm(m))
            us.append((abs(j / seg * 2 - 1) * 0.9 + 0.05, 0.04 + 0.92 * t))
    fs = []
    for i in range(k):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            fs += [(a, a + seg, b + seg), (a, b + seg, b)]
    g.add(vs, ns, us, fs)


def boule(g, c, r, sq=(1, 1, 1), n=9, uv=None):
    vs, ns, us, fs = [], [], [], []
    m = n * 2
    for i in range(n + 1):
        for j in range(m + 1):
            a, b = math.pi * i / n, 2 * math.pi * j / m
            d = np.array((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
            vs.append(np.array(c) + d * r * np.array(sq))
            ns.append(d)
            us.append(uv or (j / m * 0.9 + 0.05, 0.1 + 0.8 * i / n))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            fs += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)]
    g.add(vs, ns, us, fs)


def anneau(g, c, R, r, axe="z", n=22, m=8):
    vs, ns, us, fs = [], [], [], []
    for i in range(n + 1):
        a = 2 * math.pi * i / n
        for j in range(m + 1):
            b = 2 * math.pi * j / m
            d = np.array((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
            p = np.array((math.cos(a) * R, math.sin(a) * R, 0)) + d * r
            if axe == "y":
                p, d = p[[0, 2, 1]], d[[0, 2, 1]]
            vs.append(np.array(c) + p)
            ns.append(d)
            us.append((0.5, 0.5))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            fs += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)]
    g.add(vs, ns, us, fs)


# ------------------------------------------------------------------ cheveux (tête : 1.24 x 1.2 x 1.16)

TX, TY, TZ = 1.24, 1.2, 1.16


def cheveux(style, rng):
    g = Geo()
    hx, hy, hz = TX / 2, TY / 2, TZ / 2

    def coque(bas_cote, bas_dos, front=0.30, ep=0.07):
        def keep(p, f):
            if p[2] < -hz * 0.62:
                return p[1] > front
            lim = bas_cote + (bas_dos - bas_cote) * (p[2] + hz * 0.62) / (hz * 1.62)
            return p[1] > lim
        a = bloc((TX + 2 * ep, TY + 2 * ep, TZ + 2 * ep), 0.36, 9, keep=keep,
                 uvmap=lambda f, s, t, p: (0.05 + 0.9 * ((s * 2.0) % 1.0), 0.05 + 0.5 * max(0, min(1, (0.7 - p[1]) / 1.3))))
        g.add(a.v, a.n, a.u, a.f)

    def frange(n, bas, w, dev=0.0, bruit=0.05, xs=(-0.52, 0.52)):
        i0 = len(g.u)
        for i in range(n):
            x = xs[0] + (xs[1] - xs[0]) * (i + 0.5) / n
            b = bas + rng.uniform(-bruit, bruit)
            meche(g, [(x * 0.75, hy + 0.05, -0.18), (x * 0.95 + dev * 0.4, hy + 0.16, -hz - 0.12), (x + dev, b, -hz - 0.09)], w, w * 0.45, 0.42, up=(x * 0.3, 0.4, -1))
        for q in g.u[i0:]:
            q[1] *= 0.5

    def tour(bas, w, n=7, bas_dos=None, ecart=0.05, z0=-0.42, bruit=0.05):
        """Mèches tout autour : côtés puis dos."""
        bd = bas if bas_dos is None else bas_dos
        for s in (-1, 1):
            for i in range(n):
                z = z0 + (hz - 0.02 - z0) * i / (n - 1)
                b = bas + (bd - bas) * i / (n - 1) + rng.uniform(-bruit, bruit)
                meche(g, [(s * 0.35, hy + 0.02, z * 0.7), (s * (hx + 0.17), hy * 0.9, z), (s * (hx + 0.1), 0.0, z * 1.02), (s * (hx + ecart), b, z)], w, w * 0.6, 0.5, up=(s, 0.1, 0))
        for i in range(n):
            x = -hx + 0.06 + (2 * hx - 0.12) * i / (n - 1)
            meche(g, [(x * 0.6, hy + 0.02, 0.2), (x, hy * 0.95, hz + 0.17), (x, 0.0, hz + 0.1), (x, bd + rng.uniform(-bruit, bruit), hz + ecart)], w, w * 0.6, 0.5, up=(0, 0.1, 1))

    if style == "ebouriffe":                       # Sacha : court, en bataille
        coque(-0.02, -0.25)
        tour(-0.02, 0.17, 6, -0.3)
        frange(6, 0.24, 0.17, 0.10, 0.07)
        for i in range(17):
            a = rng.uniform(0, 2 * math.pi)
            q = rng.uniform(0.1, 0.42)
            x, z = q * math.cos(a), q * math.sin(a)
            meche(g, [(x, hy - 0.02, z), (x * 1.5, hy + 0.24, z * 1.4), (x * 2.3 + rng.uniform(-.1, .1), hy + rng.uniform(0.12, 0.34), z * 2.1)], 0.17, 0.03, 0.6, up=(0.1, 1, 0.1))
    elif style == "long":                          # Inès : longs, frange droite
        coque(-0.5, -0.55)
        tour(-1.05, 0.17, 8, -1.45, 0.06, -0.46)
        frange(7, 0.21, 0.125, 0.0, 0.015)
    elif style == "cote":                          # Tom : raie sur le côté
        coque(0.02, -0.2)
        tour(0.05, 0.16, 6, -0.25)
        for i in range(7):
            z = -hz - 0.02 + i * 0.13
            meche(g, [(-0.42, hy + 0.04, z), (0.1, hy + 0.34 - i * 0.02, z - 0.06), (0.62, hy + 0.02 - 0.05 * (i < 2), z - 0.02)], 0.17, 0.09, 0.55, up=(0, 1, -0.3))
        frange(5, 0.34, 0.15, 0.16, 0.03, (-0.35, 0.45))
    elif style == "boucles":                       # Malo : boucles serrées
        coque(0.12, -0.2, 0.36)
        for i in range(210):
            a, b = rng.uniform(0, 2 * math.pi), math.acos(rng.uniform(-0.25, 1))
            d = np.array((math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)))
            p = d * np.array((hx + 0.1, hy + 0.14, hz + 0.1)) * (1 + 0.12 * max(0, d[1]))
            p = np.sign(p) * np.minimum(abs(p) * 1.18, np.array((hx + 0.12, hy + 0.2, hz + 0.12)))
            if p[1] < 0.1 or (p[2] < -0.35 and p[1] < 0.42):
                continue
            boule(g, p, rng.uniform(0.11, 0.17), n=5)
    elif style == "afro":
        for i in range(300):
            a, b = rng.uniform(0, 2 * math.pi), math.acos(rng.uniform(-0.5, 1))
            d = np.array((math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)))
            p = d * np.array((0.88, 0.86, 0.84)) + np.array((0, 0.22, 0.06))
            if p[2] < -0.36 and p[1] < 0.44:
                continue
            boule(g, p, rng.uniform(0.15, 0.21), n=5)
        coque(-0.1, -0.35, 0.34)
    elif style == "chignons":                      # Jade : deux chignons, mèches fines
        coque(-0.1, -0.35, 0.34)
        tour(0.0, 0.15, 6, -0.4)
        frange(3, 0.27, 0.16, -0.12, 0.02, (-0.55, -0.05))
        frange(3, 0.27, 0.16, 0.12, 0.02, (0.05, 0.55))
        for s in (-1, 1):
            c = np.array((s * 0.46, hy + 0.27, 0.08))
            boule(g, c, 0.27)
            for k in range(5):
                a = k / 5 * 2 * math.pi
                meche(g, [c + np.array((math.cos(a) * .26, -0.1, math.sin(a) * .26)), c + np.array((math.cos(a + 1) * .36, 0.12, math.sin(a + 1) * .36)), c + np.array((math.cos(a + 2) * .1, 0.29, math.sin(a + 2) * .1))], 0.09, 0.05, 0.6, up=(math.cos(a), 0.4, math.sin(a)))
            meche(g, [(s * 0.6, 0.45, -0.52), (s * 0.78, 0.2, -0.6), (s * 0.68, -0.38, -0.55)], 0.09, 0.03, 0.6)
    elif style == "bol":                           # Basile : coupe au bol
        coque(-0.05, -0.25, 0.3)
        tour(-0.08, 0.17, 7, -0.28, 0.12, -0.5, 0.015)
        frange(7, 0.2, 0.13, 0.0, 0.01)
    elif style == "chignon":                       # la maîtresse : chignon serré
        coque(-0.12, -0.42, 0.33, 0.06)
        for i in range(9):
            x = -0.5 + i * 0.125
            meche(g, [(x, 0.36, -hz - 0.05), (x * 0.95, hy + 0.2, -0.3), (x * 0.4, hy + 0.12, 0.42)], 0.11, 0.09, 0.45, up=(0, 1, -0.4))
        for s in (-1, 1):
            for i in range(5):
                y = 0.38 - i * 0.14
                meche(g, [(s * (hx + 0.05), y, -0.5 + i * 0.06), (s * (hx + 0.12), y + 0.05, 0.1), (s * 0.2, 0.3, hz + 0.12)], 0.11, 0.08, 0.45, up=(s, 0, 0.2))
        c = np.array((0, 0.52, hz + 0.2))
        boule(g, c, 0.3)
        for k in range(7):
            a = k / 7 * 2 * math.pi
            e = lambda q, r, z: c + np.array((math.cos(a + q) * r, math.sin(a + q) * r, z))
            meche(g, [e(0, .28, -0.05), e(.9, .36, .2), e(1.9, .06, .33)], 0.1, 0.05, 0.6, up=e(0.9, 1, 0.6) - c)
    elif style == "carre":                         # maîtresse 2 : carré ondulé
        coque(-0.35, -0.45, 0.33)
        tour(-0.72, 0.18, 7, -0.78, 0.16, -0.46, 0.03)
        for i in range(6):
            z = -hz - 0.02 + i * 0.13
            meche(g, [(0.3, hy + 0.05, z), (-0.2, hy + 0.3, z - 0.08), (-0.66, hy - 0.1, z - 0.02)], 0.17, 0.1, 0.5, up=(0, 1, -0.3))
        frange(4, 0.3, 0.17, -0.18, 0.03, (-0.4, 0.3))
        meche(g, [(0.3, hy, -0.5), (0.62, 0.45, -0.68), (0.62, 0.0, -0.56)], 0.15, 0.05, 0.5)
    elif style == "queue":                         # queue de cheval haute
        coque(-0.1, -0.4, 0.33)
        frange(6, 0.25, 0.14, 0.06, 0.03)
        for s in (-1, 1):
            meche(g, [(s * 0.55, 0.45, -0.5), (s * 0.76, 0.2, -0.56), (s * 0.68, -0.42, -0.5)], 0.1, 0.03, 0.6)
        for i in range(9):
            a = i / 9 * 2 * math.pi
            o = np.array((math.cos(a) * 0.13, math.sin(a) * 0.1, 0))
            meche(g, [np.array((0, 0.55, hz)) + o * 0.5, np.array((0, 0.9, hz + 0.5)) + o, np.array((0, 0.1, hz + 0.6)) + o * 2, np.array((0, -0.75, hz + 0.3)) + o], 0.14, 0.05, 0.7, up=(math.cos(a), 0.2, math.sin(a) + 0.8))
        tour(-0.05, 0.14, 6, -0.4, 0.03)
    elif style == "couettes":
        coque(-0.1, -0.4, 0.33)
        tour(-0.05, 0.14, 6, -0.4, 0.03)
        frange(7, 0.22, 0.125, 0.0, 0.02)
        for s in (-1, 1):
            for i in range(7):
                a = i / 7 * 2 * math.pi
                o = np.array((math.cos(a) * 0.09, 0, math.sin(a) * 0.12))
                meche(g, [np.array((s * 0.6, 0.35, 0.1)) + o, np.array((s * 1.05, 0.4, 0.12)) + o, np.array((s * 0.98, -0.2, 0.1)) + o * 1.6, np.array((s * 0.86, -0.85, 0.05)) + o], 0.14, 0.05, 0.7, up=(math.cos(a) + s * 0.4, 0, math.sin(a)))
    elif style == "court":                         # très court
        coque(0.05, -0.25, 0.38, 0.05)
        for i in range(9):
            x = -0.5 + i * 0.125
            meche(g, [(x, 0.4, -hz - 0.04), (x, hy + 0.16, -0.35), (x, hy + 0.08, 0.3)], 0.1, 0.08, 0.5, up=(0, 1, -0.3))
    elif style == "ondule":                        # mi-long ondulé
        coque(-0.3, -0.5, 0.33)
        for q in range(2):
            tour(-0.55 - 0.2 * q, 0.19 - 0.03 * q, 6, -0.75 - 0.2 * q, 0.18 + 0.07 * q, -0.4, 0.1)
        frange(5, 0.26, 0.18, 0.14, 0.05)
    elif style == "tresses":                       # tresses collées et perles
        coque(-0.1, -0.35, 0.34, 0.05)
        for i in range(8):
            x = -0.53 + i * 0.151
            for k in range(9):
                t = k / 8
                a = -0.1 + t * 2.5
                boule(g, (x, 0.18 + 0.52 * math.sin(a) + 0.02, -math.cos(a) * 0.66), 0.095, n=5)
            for k in range(8):
                boule(g, (x * 1.05, -0.1 - k * 0.12, hz + 0.1), 0.08, n=5)
    elif style == "deux_chignons":                 # Naya
        coque(-0.1, -0.35, 0.34, .05)
        for s in (-1, 1):
            for i in range(5):
                meche(g, [(s * .03, .5 - i * .02, -hz - .05 + i * .2), (s * .3, hy + .12, -.4 + i * .18), (s * .5, hy + .1, -.05 + i * .06)], .12, .09, .5, up=(0, 1, -.4))
            c = np.array((s * .66, hy + .22, .05))
            for _ in range(46):
                a, b = rng.uniform(0, 6.28), math.acos(rng.uniform(-1, 1))
                boule(g, c + .27 * np.array((math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a))), rng.uniform(.11, .15), n=5)
            for k in range(9):
                boule(g, (s * (.6 + .03 * math.sin(k)), .28 - k * .12, -hz + .02 - .03 * (k % 2)), .085 - .002 * k, (1, 1.1, 1), 5)
    elif style in ("vague", "arriere", "pixie"):   # courts et coiffés
        coque(0.0, -0.25, .33)
        tour(0.02, .15, 6, -.28, .05, -.42, .03)
        dev = {"vague": 1, "arriere": 0, "pixie": -1}[style]
        for i in range(9):
            q = i / 8
            z = -hz - .04 + q * .75
            if dev:
                meche(g, [(-dev * .4, hy - .02, z), (dev * (.02 + .1 * q), hy + .42 - .12 * q, z - .1), (dev * (.66 + .05 * math.sin(i)), hy - .02 - .1 * (i < 3), z - .04)], .19, .08, .6, up=(0, 1, -.35))
            else:
                x = -.52 + q * 1.04
                h = .5 - .75 * x * x + .05 * math.sin(i * 2.1)
                meche(g, [(x * .86 - .06, .36, -hz - .03), (x * .95 + .1, hy + h, -hz + .02), (x * .9 + .12, hy + .06, .45)], .19 + .03 * math.sin(i * 1.7), .07, .7, 12, up=(x * .6, 1, -.6))
                meche(g, [(x * .9, hy, -.2), (x + .1, hy + h * .8, .05), (x + .16, hy - .02, .58)], .16, .05, .7, up=(x * .6, 1, 0))
        if dev:
            frange(5, .31, .17, dev * .17, .04, (-.45, .4))
    elif style == "longues_tresses":               # Imani
        coque(-0.35, -0.5, .34, .05)
        for i in range(17):
            a = math.radians(-152 + i * 304 / 16)
            x, z = math.sin(a) * (hx + .1), -math.cos(a) * (hz + .1)
            x = max(-hx - .1, min(hx + .1, x * 1.25))
            z = max(-hz - .02, min(hz + .1, z * 1.25))
            z = -z if False else z
            meche(g, [(x * .15, hy + .04, z * .15), (x * .8, hy + .15, z * .8), (x, .35, z)], .1, .09, .6, 7, 7)
            av = z < -.35
            if av and abs(x) < .5:
                continue
            bas = -.95 if av else -1.35
            n = int((.35 - bas) / .115)
            for k in range(n):
                boule(g, (x * (1 + .012 * k) + .014 * (-1) ** k, .33 - k * .115, z), .088, (1, 1.05, 1), 5)
    elif style == "boucles_souples":               # Jules, Félix, Noor, Sam : boucles volumineuses
        coque(0.05, -0.25, .34)
        for i in range(120):
            a, b = rng.uniform(0, 6.28), math.acos(rng.uniform(-.15, 1))
            e = np.array((math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)))
            p = e * 1.25 * np.array((hx, hy, hz))
            p = np.sign(p) * np.minimum(abs(p), np.array((hx + .04, hy + .06, hz + .03)))
            if p[1] < .02 or (p[2] < -.3 and p[1] < .5):
                continue
            t = np.cross(e, (rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
            t /= np.linalg.norm(t) + 1e-6
            r = rng.uniform(.17, .25)
            if p[2] < -.25:                        # devant : la boucle remonte, jamais sur le visage
                t = np.array((t[0], abs(t[1]) * .5, min(t[2], 0)))
            meche(g, [p, p + e * r + t * r * .4, p + e * r * .9 + t * r * 1.5, p + e * .02 + t * r * 1.25], .115, .05, .75, 8, 7, up=e)
    elif style == "carre_frange":                  # Mina, Cass
        coque(-0.5, -0.55, .3)
        tour(-.72, .17, 9, -.74, .13, -.5, .012)
        frange(9, .22, .105, 0, .008, (-.6, .6))
    elif style == "ras":                           # Omar
        g2 = bloc((TX + .08, TY + .1, TZ + .08), .3, 9, keep=lambda p, f: p[1] > (.36 if p[2] < -.35 else .12 if p[2] < 0 else -.2), uvmap=lambda f, s, t, p: (.3 + .2 * s, .7))
        g.add(g2.v, g2.n, g2.u, g2.f)
    elif style == "chignon_doux":                  # Alma
        coque(-0.1, -0.4, .34)
        for s in (-1, 1):
            for i in range(7):
                z = -hz - .02 + i * .12
                meche(g, [(-s * .02 + .12, hy + .02, z), (s * .5, hy + .3, z - .02), (s * .72, .25 - .05 * i, z + .2)], .15, .1, .6, up=(s * .4, 1, -.3))
            tour(-.12, .13, 5, -.38, .05)
            break
        for i in range(7):
            z = -hz - .02 + i * .12
            meche(g, [(.1, hy + .02, z), (-.4, hy + .3, z - .02), (-.72, .25 - .05 * i, z + .2)], .15, .1, .6, up=(-.4, 1, -.3))
        c = np.array((0, hy + .28, .18))
        boule(g, c, .24)
        for k in range(8):
            a = k / 8 * 6.28
            e = lambda q, r, y: c + np.array((math.cos(a + q) * r, y, math.sin(a + q) * r))
            meche(g, [e(0, .27, -.12), e(.9, .36, .1), e(1.9, .07, .27)], .1, .05, .6, up=e(.9, 1, .5) - c)
    elif style == "couronne":                      # Célia : tresse en couronne
        coque(-0.1, -0.4, .34, .05)
        for i in range(7):
            x = -.48 + i * .16
            meche(g, [(x, .4, -hz - .03), (x, hy + .14, -.3), (x * .7, hy + .08, .4)], .13, .1, .5, up=(0, 1, -.4))
        for i in range(34):
            a = i / 34 * 2 * math.pi
            x, z = math.sin(a) * (hx + .05), -math.cos(a) * (hz + .02)
            y = .42 + .1 * math.cos(a)
            q = .07 * (-1) ** i
            boule(g, (x * 1.04, y + q, z * 1.04), .135, (1, .9, 1), 6)
        for s in (-1, 1):
            meche(g, [(s * .5, .4, -hz - .02), (s * .72, .1, -hz), (s * .62, -.32, -hz + .04)], .06, .02, .7)
    elif style == "vague_mi":                      # Hana : volume sur le côté
        coque(-.3, -.45, .33)
        tour(-.5, .21, 7, -.6, .3, -.45, .06)
        for i in range(8):
            z = -hz - .05 + i * .13
            meche(g, [(.42, hy, z), (-.05, hy + .44, z - .08), (-.86, hy - .02, z - .08), (-.98, -.34 - .07 * (i % 2), z - .02)], .22, .1, .7, up=(-.4, 1, -.3))
            meche(g, [(.36, hy, z), (.62, hy + .16, z), (.88, .1, z), (.86, -.42, z)], .18, .08, .7)
    elif style == "twists":                        # Malik
        coque(0.05, -0.2, .38, .04)
        for i in range(80):
            x, z = rng.uniform(-.56, .56), rng.uniform(-.58, .54)
            dome = .3 * (1 - (x / .62) ** 2 * .7) * (1 - (z / .62) ** 2 * .5) * rng.uniform(.7, 1.15)
            lx, lz = x * 1.15 + rng.uniform(-.14, .14), z * 1.12 + rng.uniform(-.14, .1)
            meche(g, [(x, hy - .06, z), (x * 1.1, hy + dome, z * 1.08), (lx, hy + dome * 1.05, lz)], .1, .075, .95, 7, 8, up=(.3, .3, -1))
    elif style == "boucles_longues":               # Rosa
        coque(-.4, -.5, .33)
        for i in range(150):
            a = rng.uniform(math.radians(38), math.radians(322))
            y = rng.uniform(-.62, .62)
            x, z = math.sin(a) * (hx + .22), -math.cos(a) * (hz + .16)
            x, z = max(-hx - .2, min(hx + .2, x * 1.25)), max(-hz - .04, min(hz + .18, z * 1.25))
            e = np.array((x, 0, z)) / math.hypot(x, z)
            p = np.array((x, y, z))
            r = rng.uniform(.16, .23)
            meche(g, [p, p + e * r + np.array((0, .06, 0)), p + e * r + np.array((0, -.22, 0)), p + e * .03 + np.array((0, -.24, 0))], .17, .09, .75, 8, 7, up=e)
        for s in (-1, 1):
            for i in range(7):
                z = -hz - .03 + i * .15
                meche(g, [(.14, hy + .02, z), (.14 + s * .4, hy + .32, z - .05), (s * .86, .1, z)], .2, .15, .7, up=(s * .4, 1, -.3))
    elif style == "roux_bonnet":                   # Pip : mèches qui dépassent du bonnet
        coque(-.1, -.4, .2)
        for s in (-1, 1):
            for i in range(6):
                z = -.52 + i * .17
                meche(g, [(s * .6, .3, z), (s * .82, .1, z - .03), (s * .8, -.22 + .04 * (i % 2), z - .08)], .14, .04, .7)
        for i in range(6):
            x = -.5 + i * .2
            meche(g, [(x, .36, -hz - .02), (x + .05, .3, -hz - .16), (x + .12, .12 + .05 * (i % 2), -hz - .08)], .13, .05, .6)
    elif style == "afro_haut":                     # Bea
        coque(-.05, -.35, .33, .05)
        for i in range(150):
            a, b = rng.uniform(0, 6.28), math.acos(rng.uniform(-.1, 1))
            boule(g, np.array((math.sin(b) * math.cos(a) * .62, .62 + math.cos(b) * .5, .06 + math.sin(b) * math.sin(a) * .56)), rng.uniform(.13, .18), n=5)
    elif style == "queue_haute":                   # Aya
        coque(-.05, -.35, .33, .06)
        for i in range(8):
            x = -.52 + i * .149
            meche(g, [(x, .37, -hz - .04), (x * .95, hy + .22, -.3), (x * .25, hy + .1, .48)], .12, .09, .5, up=(0, 1, -.4))
        frange(3, .3, .13, -.12, .02, (-.5, -.05))
        for s in (-1, 1):
            meche(g, [(s * .52, .42, -hz), (s * .74, .1, -hz - .02), (s * .64, -.4, -hz + .05)], .08, .02, .7)
        for i in range(12):
            a = i / 12 * 6.28
            o = np.array((math.cos(a) * .14, math.sin(a) * .1, 0))
            meche(g, [np.array((.0, .62, hz)) + o * .5, np.array((.3, 1.1, hz + .45)) + o * 1.4, np.array((.95, .4, hz + .45)) + o * 2, np.array((.85, -.75, hz + .1)) + o], .15, .05, .75, 12, up=(math.cos(a), .2, math.sin(a) + .6))
    return g


# ------------------------------------------------------------------ images

def bruit(w, h, seed, ech=1):
    r = np.random.default_rng(seed)
    a = Image.fromarray((r.random((max(2, h // ech), max(2, w // ech))) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return a


def ombre(im, forme, force, flou, clair=False):
    """Assombrit (ou éclaircit) l'image là où `forme` dessine."""
    m = Image.new("L", im.size, 0)
    forme(ImageDraw.Draw(m))
    m = m.filter(ImageFilter.GaussianBlur(flou)).point(lambda v: int(v * force))
    im.paste(Image.new("RGB", im.size, (255, 255, 255) if clair else (12, 8, 30)), (0, 0), m)


def tissu(w, h, col, seed, plis=5, grain=0.05):
    im = Image.new("RGB", (w, h), rgb(col))
    r = random.Random(seed)
    for k in range(plis):
        x, y = r.uniform(0, w), r.uniform(h * 0.15, h)
        dx, dy = r.uniform(-0.5, 0.5) * w, r.uniform(0.05, 0.3) * h
        ombre(im, lambda d: d.line([(x, y), (x + dx * .5, y + dy * .3), (x + dx, y + dy)], 255, 9, "curve"), 0.22, 7)
        ombre(im, lambda d: d.line([(x + 6, y - 12), (x + dx * .5, y + dy * .3 - 12), (x + dx, y + dy - 12)], 255, 6, "curve"), 0.16, 6, True)
    # dégradé doux et grain
    g = np.asarray(im, np.float32)
    yy = np.linspace(1.05, 0.88, h)[:, None, None]
    n = (np.asarray(bruit(w, h, seed), np.float32)[..., None] / 255 - 0.5) * grain
    n2 = (np.asarray(bruit(w, h, seed + 1, 24), np.float32)[..., None] / 255 - 0.5) * 0.07
    return Image.fromarray(np.clip(g * (yy + n + n2), 0, 255).astype(np.uint8))


def bord_cote(im, y0, y1, col, pas=9):
    """Une bande de côtes tricotées (poignets, bas de pull)."""
    d = ImageDraw.Draw(im)
    d.rectangle([0, y0, im.width, y1], fill=rgb(col, 0.88))
    for x in range(0, im.width, pas):
        d.line([(x, y0), (x, y1)], rgb(col, 0.7), 3)
    ombre(im, lambda e: e.line([(0, y0), (im.width, y0)], 255, 5), 0.4, 3)


def couture(d, pts, col, k=0.75):
    (x0, y0), (x1, y1) = pts
    n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 12))
    for i in range(n):
        a, b = i / n, (i + 0.55) / n
        d.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], rgb(col, k), 3)


def etoile(d, cx, cy, r, col, n=5, a0=-math.pi / 2):
    d.polygon([(cx + math.cos(a0 + i * math.pi / n) * r * (1 if i % 2 == 0 else 0.45), cy + math.sin(a0 + i * math.pi / n) * r * (1 if i % 2 == 0 else 0.45)) for i in range(2 * n)], fill=rgb(col))


def cotele(w, h, col, seed):
    im = tissu(w, h, col, seed, 3)
    return im


def matiere(w, h, col, seed, tex):
    """Un tissu : toile, laine, maille (torsades), jean, chine, carreaux."""
    im = tissu(w, h, col, seed, {"maille": 2, "laine": 3}.get(tex, 6), {"laine": .16, "chine": .22, "jean": .13}.get(tex, .06))
    if tex == "maille":
        for i, x in enumerate(range(10, w, 58)):
            if i % 2 == 0:
                for y in range(-30, h, 36):
                    for q, dx in ((255, 0), (150, 3)):
                        ombre(im, lambda e: e.line([(x + 4, y), (x + 20, y + 14), (x + 34, y + 36)], q, 5, "curve"), .42, 2)
                    ombre(im, lambda e: e.line([(x + 34, y + 2), (x + 22, y + 12)], 255, 5), .42, 2)
                    ombre(im, lambda e: e.ellipse([x + 3, y + 14, x + 17, y + 34], fill=255), .2, 4, True)
                    ombre(im, lambda e: e.ellipse([x + 22, y - 4, x + 36, y + 16], fill=255), .2, 4, True)
            else:
                for y in range(0, h, 13):
                    ombre(im, lambda e: e.line([(x + 8, y), (x + 17, y + 8), (x + 26, y)], 255, 3), .3, 1)
            ombre(im, lambda e: e.line([(x - 6, 0), (x - 6, h)], 255, 5), .32, 3)
    if tex == "carreaux":
        d = ImageDraw.Draw(im, "RGBA")
        for q in range(0, max(w, h), 34):
            d.line([(q, 0), (q, h)], (255, 255, 255, 34), 3)
            d.line([(0, q), (w, q)], (255, 255, 255, 34), 3)
        im = im.convert("RGB")
    if tex == "damier":
        d = ImageDraw.Draw(im, "RGBA")
        for i in range(0, w, 44):
            for j in range(0, h, 44):
                if (i // 44 + j // 44) % 2:
                    d.rectangle([i, j, i + 44, j + 44], fill=(0, 0, 0, 92))
    return im


def poche(im, x0, y0, x1, y1, col, rabat=True):
    ombre(im, lambda e: e.rounded_rectangle([x0 - 3, y0, x1 + 5, y1 + 9], 8, fill=255), .45, 6)
    t = tissu(int(x1 - x0), int(y1 - y0), col, int(x0 + y0), 1)
    im.paste(t, (int(x0), int(y0)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([x0, y0, x1, y1], 5, outline=rgb(col, .68), width=4)
    if rabat:
        yr = y0 + (y1 - y0) * .32
        ombre(im, lambda e: e.line([(x0, yr + 4), (x1, yr + 4)], 255, 6), .5, 3)
        d.line([(x0, yr), (x1, yr)], rgb(col, .62), 4)
        d.ellipse([(x0 + x1) / 2 - 6, yr - 16, (x0 + x1) / 2 + 6, yr - 4], fill=rgb(col, .55))


def boutons(d, x, ys, col="#c9a24a", r=9):
    for y in ys:
        d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(col), outline=rgb(col, .55), width=3)


def bande_bas(im, col, stripes, k=.9):
    w, h = im.size
    bord_cote(im, int(h * k), h, col)
    d = ImageDraw.Draw(im)
    for i, s in enumerate(stripes or []):
        y = h * (k + .022 + i * .035)
        d.rectangle([0, y, w, y + h * .018], fill=rgb(s))


def torse(face, w, h, c, seed):
    t, col = c["haut"], c["c1"]
    tex = c.get("tex", "toile")
    if face in ("top", "bottom"):
        return tissu(w, h, col if face == "top" else c["cb"], seed, 1)
    im = matiere(w, h, col, seed, tex)
    d = ImageDraw.Draw(im)
    av, cx = face == "front", w // 2
    ci = c.get("ci", "#fbf6ea")
    if t == "ouvert":                                  # veste ouverte sur un haut
        if av:
            lg = c.get("ouverture", .17) * w
            inn = matiere(w, h, ci, seed + 4, c.get("tex_i", "toile"))
            m = Image.new("L", (w, h), 0)
            ImageDraw.Draw(m).polygon([(cx - lg * 1.25, 0), (cx + lg * 1.25, 0), (cx + lg, h * .4), (cx + lg, h), (cx - lg, h), (cx - lg, h * .4)], fill=255)
            im.paste(inn, (0, 0), m)
            d = ImageDraw.Draw(im)
            if c.get("boutons_i"):
                d.line([(cx, 0), (cx, h)], rgb(ci, .8), 4)
                boutons(d, cx, [h * q for q in (.18, .36, .54, .72)], "#3a3030", 7)
            for s in (-1, 1):
                l = [(cx + s * lg * 1.25, 0), (cx + s * lg, h * .4), (cx + s * lg, h)]
                ombre(im, lambda e: e.line([(x - s * 7, y) for x, y in l], 255, 13), .55, 7)
                d.line(l, rgb(c.get("bord", col), .8 if not c.get("bord") else 1), 10)
                if c.get("bord"):
                    d.line([(x - s * 1, y) for x, y in l], rgb("#ffffff", .92), 3)
                if c.get("col_v", True):
                    p = [(cx + s * lg * 1.2, 0), (cx + s * w * .36, h * .02), (cx + s * w * .3, h * .17), (cx + s * lg * 1.12, h * .22)]
                    ombre(im, lambda e: e.polygon(p, fill=255), .45, 7)
                    d.polygon(p, fill=rgb(c.get("c_col", col), 1.1), outline=rgb(c.get("c_col", col), .66))
                k = c.get("poches")
                x0, x1 = sorted((cx + s * w * .27, cx + s * w * .44))
                if k == "poitrine":
                    poche(im, x0, h * .28, x1, h * .48, rgbhex(col, 1.06))
                if k == "quatre":
                    poche(im, x0, h * .28, x1, h * .47, rgbhex(col, 1.06))
                    poche(im, x0, h * .6, x1, h * .82, rgbhex(col, 1.06))
                if k == "biais":
                    ombre(im, lambda e: e.line([(cx + s * w * .28, h * .58), (cx + s * w * .4, h * .78)], 255, 17), .5, 4)
                    d.line([(cx + s * w * .28, h * .57), (cx + s * w * .4, h * .77)], rgb(c.get("c_poche", "#fff4e0")), 10)
                if k == "bas":
                    poche(im, x0, h * .68, x1, h * .88, rgbhex(col, 1.05))
                d = ImageDraw.Draw(im)
            if c.get("boutons"):
                boutons(d, cx + lg + 17, [h * q for q in (.36, .54, .72, .86)], c["boutons"])
        if c.get("ourlet", True):
            m = im.crop((int(cx - .17 * w), 0, int(cx + .17 * w), h)) if av else None
            bande_bas(im, c.get("c_bas", col), c.get("bandes"))
            if av:
                lg = c.get("ouverture", .17) * w
                m = matiere(w, h, ci, seed + 4, c.get("tex_i", "toile")).crop((int(cx - lg + 5), int(h * .9), int(cx + lg - 5), h))
                im.paste(m, (int(cx - lg + 5), int(h * .9)))
    elif t == "costume":
        if av:
            d.polygon([(cx - w * .16, 0), (cx + w * .16, 0), (cx, h * .5)], fill=rgb("#ffffff"))
            d.polygon([(cx - 15, 8), (cx + 15, 8), (cx + 22, h * .1), (cx + 28, h * .4), (cx, h * .49), (cx - 28, h * .4), (cx - 22, h * .1)], fill=rgb(ci), outline=rgb(ci, .7))
            d.line([(cx - 22, h * .1), (cx + 22, h * .1)], rgb(ci, .7), 5)
            for s in (-1, 1):
                p = [(cx + s * w * .16, 0), (cx + s * w * .31, h * .13), (cx + s * w * .24, h * .2), (cx + s * w * .28, h * .25), (cx, h * .54)]
                ombre(im, lambda e: e.polygon(p, fill=255), .55, 8)
                d.polygon(p, fill=rgb(col, 1.12), outline=rgb(col, .5))
            d.line([(cx, h * .54), (cx - 6, h)], rgb(col, .5), 6)
            boutons(d, cx + 2, [h * .6, h * .76], "#22242a", 11)
            d.polygon([(cx + w * .25, h * .32), (cx + w * .29, h * .25), (cx + w * .33, h * .29), (cx + w * .38, h * .25), (cx + w * .4, h * .32)], fill=rgb(ci))
            d.line([(cx + w * .23, h * .325), (cx + w * .42, h * .325)], rgb(col, .55), 8)
            for s in (-1, 1):
                d.line([(cx + s * w * .2, h * .76), (cx + s * w * .4, h * .76)], rgb(col, .55), 9)
    elif t == "hoodie":
        if av:
            po = [(w * .17, h * .9), (w * .17, h * .76), (w * .3, h * .56), (w * .7, h * .56), (w * .83, h * .76), (w * .83, h * .9)]
            ombre(im, lambda e: e.line(po, 255, 12), .5, 5)
            d.line(po, rgb(col, .7), 4)
            for s in (-1, 1):
                x = cx + s * w * .085
                ombre(im, lambda e: e.line([(x + 5, 0), (x + 7, h * .33)], 255, 11), .5, 4)
                d.line([(x, 0), (x + s * 3, h * .3)], rgb("#fdfaf3"), 11)
                d.line([(x + s * 3, h * .3), (x + s * 3, h * .345)], rgb("#c9c2b4"), 13)
        bande_bas(im, col, None)
    elif t == "pull":
        if c.get("motif") == "nordique":
            for y, k in ((.2, 0), (.36, 1), (.52, 0)):
                for x in range(-20, w + 40, 44):
                    z = h * y
                    if k:
                        d.line([(x, z + 24), (x + 22, z), (x + 44, z + 24)], rgb("#f7f3ea"), 11)
                        d.ellipse([x + 15, z + 26, x + 29, z + 40], fill=rgb("#f7f3ea"))
                    else:
                        d.line([(x, z), (x + 22, z + 18), (x + 44, z)], rgb("#f7f3ea"), 7)
                        for q in (0, 22):
                            d.rectangle([x + q - 4, z - 18, x + q + 4, z - 10], fill=rgb("#f7f3ea"))
        if c.get("noeud") and av:
            pass
        if av and c.get("chemise"):
            for s in (-1, 1):
                p = [(cx, 0), (cx + s * w * .2, 0), (cx + s * w * .13, h * .13)]
                ombre(im, lambda e: e.polygon(p, fill=255), .4, 6)
                d.polygon(p, fill=rgb("#ffffff"), outline=rgb("#b9bcc4"))
        bande_bas(im, col, None, .92)
    elif t in ("salopette", "tablier"):
        cs2 = c["c2"]
        den = matiere(w, h, cs2, seed + 9, c.get("tex2", "jean"))
        m = Image.new("L", (w, h), 0)
        e = ImageDraw.Draw(m)
        if av or face == "back":
            e.rectangle([0, h * .66, w, h], fill=255)
            e.polygon([(w * .24, h * .25), (w * .76, h * .25), (w * .84, h * .68), (w * .16, h * .68)], fill=255)
            for s in (.24, .67):
                e.rectangle([w * s, 0, w * (s + .09), h * .3], fill=255)
        else:
            e.rectangle([0, h * .66, w, h], fill=255)
        im.paste(Image.new("RGB", (w, h), (10, 8, 24)), (6, 8), m.filter(ImageFilter.GaussianBlur(8)).point(lambda v: int(v * .45)))
        im.paste(den, (0, 0), m)
        d = ImageDraw.Draw(im)
        if av:
            couture(d, [(w * .26, h * .28), (w * .74, h * .28)], cs2, 1.5)
            for s in (.285, .715):
                boutons(d, w * s, [h * .29], "#d9b45b", 14)
            poche(im, w * .33, h * .38, w * .67, h * .62, rgbhex(cs2, 1.08), False)
            d = ImageDraw.Draw(im)
            if t == "tablier":
                d.rectangle([0, h * .7, w, h * .76], fill=rgb(cs2, .8))
            if c.get("outils"):
                for i, (q, k) in enumerate((("#f3c64b", .43), ("#f7f1e3", .5), ("#d9743c", .57))):
                    d.rectangle([w * k - 8, h * (.27 + i * .015), w * k + 8, h * .41], fill=rgb(q), outline=rgb(q, .6), width=2)
                    d.polygon([(w * k - 9, h * (.27 + i * .015)), (w * k, h * (.22 + i * .015)), (w * k + 9, h * (.27 + i * .015))], fill=rgb("#5a4030"))
    elif t in ("combi", "scrub", "survet"):
        if av:
            if t == "scrub":
                d.polygon([(cx - w * .13, 0), (cx + w * .13, 0), (cx, h * .22)], fill=rgb(c["peau"], .93))
                d.line([(cx - w * .14, 0), (cx, h * .23), (cx + w * .14, 0)], rgb(col, .72), 11)
                poche(im, w * .62, h * .5, w * .84, h * .75, rgbhex(col, 1.06), False)
            else:
                d.line([(cx, 0), (cx, h)], rgb(col, .62), 7)
                if t == "survet":
                    d.line([(cx, 0), (cx, h)], rgb("#ffffff"), 5)
                    d.rectangle([cx - 6, h * .1, cx + 6, h * .18], fill=rgb("#c9c9d4"))
                for s in (-1, 1):
                    p = [(cx, h * .02), (cx + s * w * .2, 0), (cx + s * w * .16, h * .15)]
                    ombre(im, lambda e: e.polygon(p, fill=255), .4, 6)
                    d.polygon(p, fill=rgb(col, 1.12), outline=rgb(col, .62))
                    if t == "combi":
                        x0, x1 = sorted((cx + s * w * .12, cx + s * w * .36))
                        poche(im, x0, h * .3, x1, h * .52, rgbhex(col, 1.07))
                        d = ImageDraw.Draw(im)
        if t == "combi":
            d.rectangle([0, h * .9, w, h * .97], fill=rgb(col, .72))
        if c.get("outils") and av:
            for i, q in enumerate(("#f3c64b", "#f08a3c")):
                d.rectangle([w * .68 + i * 22, h * .24, w * .68 + i * 22 + 13, h * .36], fill=rgb(q))
    elif t == "gilet":                                  # gilet fluo sur chemise
        gi = tissu(w, h, c["c2"], seed + 3, 4)
        m = Image.new("L", (w, h), 0)
        e = ImageDraw.Draw(m)
        e.rectangle([0, 0, w, h], fill=255)
        if av:
            e.polygon([(cx - w * .16, 0), (cx + w * .16, 0), (cx + 20, h), (cx - 20, h)], fill=0)
        im.paste(gi, (0, 0), m)
        lay = Image.new("RGB", (w, h), rgb("#e8ebee"))
        for y in (.4, .66):
            mm = Image.new("L", (w, h), 0)
            ImageDraw.Draw(mm).rectangle([0, h * y, w, h * (y + .09)], fill=255)
            im.paste(lay, (0, 0), ImageChops.multiply(m, mm))
        d = ImageDraw.Draw(im)
        if av:
            for s in (-1, 1):
                d.line([(cx + s * w * .16, 0), (cx + s * 20, h)], rgb(c["c2"], .7), 9)
    if face in ("front", "back"):
        ombre(im, lambda q: q.ellipse([w * .26, -h * .09, w * .74, h * .06], fill=255), .4, 12)
        for x in (0, w):
            ombre(im, lambda q: q.line([(x, h * .1), (x, h)], 255, 18), .38, 10)
    return im


def rgbhex(col, k):
    return "#%02x%02x%02x" % rgb(col, k)


def peau_im(w, h, c):
    p = np.asarray(Image.new("RGB", (w, h), rgb(c["peau"])), np.float32) * np.linspace(1.02, .93, h)[:, None, None]
    return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8))


def manche(face, w, h, c, seed):
    col = c.get("cm", c["c1"])
    if face in ("top", "bottom"):
        return tissu(w, h, col, seed, 1)
    im = matiere(w, h, col, seed, c.get("tex_m", c.get("tex", "toile")) if c["haut"] not in ("salopette", "tablier", "gilet") else "toile")
    d = ImageDraw.Draw(im)
    if c.get("motif") == "nordique":
        for y, k in ((.2, 0), (.38, 1), (.56, 0)):
            for x in range(-20, w + 40, 44):
                z = h * y
                d.line([(x, z + (22 if k else 0)), (x + 22, z + (0 if k else 16)), (x + 44, z + (22 if k else 0))], rgb("#f7f3ea"), 10 if k else 7)
    if c.get("rayures_manche"):
        for y in (.6, .72):
            d.rectangle([0, h * y, w, h * (y + .06)], fill=rgb(c["rayures_manche"]))
    if c.get("bande_cote") and face in ("left", "right"):
        for x in (.36, .56):
            d.rectangle([w * x, 0, w * (x + .09), h], fill=rgb("#ffffff"))
    for k in range(3):
        y = h * (.3 + .2 * k)
        ombre(im, lambda e: e.arc([-w * .3, y - 26, w * 1.1, y + 22], 20, 150, 255, 9), .24, 5)
    lon = c.get("manche", .8)
    if lon > .6:
        if c.get("bandes") is not None or c["haut"] in ("pull", "hoodie", "survet"):
            bande_bas(im, c.get("c_bas", col), c.get("bandes"), .87)
    else:
        d.line([(0, h * .9), (w, h * .9)], rgb(col, .72), 5)
    if c.get("revers"):
        d.rectangle([0, h * .8, w, h], fill=rgb(c["revers"]))
        ombre(im, lambda e: e.line([(0, h * .8), (w, h * .8)], 255, 9), .45, 5)
    ombre(im, lambda e: e.line([(0, h), (w, h)], 255, 16), .4, 8)
    return im


def bras(face, w, h, c, seed):
    if c.get("sous_manche") and face not in ("top", "bottom"):
        im = tissu(w, h, c["sous_manche"], seed, 4)
        im.paste(peau_im(w, h, c).crop((0, int(h * .84), w, h)), (0, int(h * .84)))
        bord_cote(im, int(h * .79), int(h * .84), c["sous_manche"])
        return im
    return peau_im(w, h, c)


def jambe(face, w, h, c, seed):
    b, cb = c["bas"], c["cb"]
    if face in ("top", "bottom"):
        return tissu(w, h, cb if b != "jupe" else c["peau"], seed, 1)
    if b == "jupe":
        im = peau_im(w, h, c)
        ch = tissu(w, h, c.get("collant", "#f5efe2"), seed, 2)
        z = 0 if c.get("collant") else int(h * .56)
        im.paste(ch.crop((0, z, w, h)), (0, z))
        return im
    im = matiere(w, h, cb, seed, c.get("tex_b", "jean" if b == "jean" else "toile"))
    d = ImageDraw.Draw(im)
    if b == "jean":
        m = Image.new("L", (w, h), 0)
        ImageDraw.Draw(m).ellipse([w * .22, h * .2, w * .78, h * .56], fill=60)
        im.paste(Image.new("RGB", (w, h), rgb(cb, 1.55)), (0, 0), m.filter(ImageFilter.GaussianBlur(24)))
        d = ImageDraw.Draw(im)
    if face == "front":
        d.arc([-w * .45, -h * .13, w * .4, h * .14], 0, 95, rgb(cb, .66), 5)
        ombre(im, lambda e: e.line([(w * .5, h * .1), (w * .52, h * .9)], 255, 4), .16, 4, True)
    if face in ("left", "right"):
        d.line([(w * .5, 0), (w * .5, h)], rgb(cb, .72), 4)
        if c.get("bande_cote"):
            for x in (.36, .56):
                d.rectangle([w * x, 0, w * (x + .09), h], fill=rgb("#ffffff"))
    if face == "back":
        poche(im, w * .26, h * .1, w * .76, h * .32, rgbhex(cb, 1.05), False)
        d = ImageDraw.Draw(im)
    if c.get("taches_p"):
        r = random.Random(seed)
        for _ in range(16):
            x, y, q = r.uniform(0, w), r.uniform(h * .1, h * .8), r.uniform(3, 9)
            d.ellipse([x - q, y - q, x + q, y + q], fill=rgb(r.choice(("#f3c64b", "#f08a6c", "#f7f1e3", "#8fd0c8"))))
    for y in (.45, .72, .8):
        ombre(im, lambda e: e.arc([-w * .2, h * y - 24, w * 1.2, h * y + 18], 25, 155, 255, 8), .26, 5)
    d.line([(0, h * .865), (w, h * .865)], rgb(cb, .7), 4)
    if c.get("revers_p"):
        d.rectangle([0, h * .78, w, h * .92], fill=rgb(cb, 1.45))
        ombre(im, lambda e: e.line([(0, h * .78), (w, h * .78)], 255, 9), .4, 4)
    ombre(im, lambda e: e.line([(w * (1 if face == "front" else 0), 0), (w * (1 if face == "front" else 0), h)], 255, 14), .2, 8)
    return im


# ------------------------------------------------------------------ visages (dessinés ici)

def visage(expr, c):
    """Visage simple : deux petits yeux noirs et un sourire ; de grands yeux blancs pour les émotions fortes."""
    S = 2
    im = Image.new("RGBA", (1024 * S, 1024 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    noir = (24, 18, 22)
    sour = rgb(c.get("cheveux_c", "#2a1d18"), .6)
    peau = rgb(c["peau"])
    P = lambda *a: [q * S for q in a]

    def trait(pts, ep, col=noir):
        d.line(P(*[q for p in pts for q in p]), col, int(ep * S), "curve")
        for p in (pts[0], pts[-1]):
            d.ellipse(P(p[0] - ep / 2, p[1] - ep / 2, p[0] + ep / 2, p[1] + ep / 2), fill=col)

    def arc(cx, cy, rx, ry, a0, a1, ep, col=noir):
        trait([(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / 20)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / 20))) for i in range(21)], ep, col)

    ex, ey = 118, 480
    grands = {"shock": (76, 82, 23), "terror": (80, 90, 14), "scream": (76, 84, 16), "worried": (64, 70, 25), "sad": (58, 60, 25), "teary": (64, 68, 28),
              "angry": (66, 58, 23), "furious": (68, 56, 18), "sus": (64, 38, 23), "evil": (62, 42, 20), "peek": (62, 66, 24), "blank": (60, 66, 9)}
    for s in (-1, 1):
        x, y = 512 + s * ex, ey
        if expr in grands:
            rx, ry, r = grands[expr]
            d.ellipse(P(x - rx, y - ry, x + rx, y + ry), fill=(255, 255, 255, 255), outline=noir, width=9 * S)
            dx = {"sus": 24, "peek": 22, "worried": -s * 10, "teary": -s * 8}.get(expr, -s * 6)
            dy = {"sad": 14, "worried": -4}.get(expr, 0)
            d.ellipse(P(x + dx - r, y + dy - r * 1.12, x + dx + r, y + dy + r * 1.12), fill=noir)
            if r > 16:
                d.ellipse(P(x + dx - r * .5, y + dy - r * .75, x + dx, y + dy - r * .2), fill=(255, 255, 255))
            if expr in ("angry", "furious", "evil"):       # paupière froncée : couvre le haut de l'œil
                d.polygon(P(x - s * -rx * 1.25, y - ry * 1.3, x - s * rx * 1.25, y - ry * 1.3, x - s * rx * 1.15, y - ry * .05, x + s * rx * 1.25, y - ry * .85), fill=peau + (255,))
                trait([(x - s * rx * 1.1, y - ry * .1), (x + s * rx * 1.15, y - ry * .85)], 24, sour)
        elif expr in ("joy", "laugh"):
            arc(x, y + 24, 46, 46, 200, 340, 21)
        elif expr in ("sleep", "cry", "sob"):
            arc(x, y - 20, 44, 40, 25, 155, 19)
        elif expr == "pain":
            trait([(x + s * 38, y - 36), (x - s * 32, y), (x + s * 38, y + 36)], 20)
        elif expr == "dizzy":
            trait([(x - 36, y - 38), (x + 36, y + 38)], 20)
            trait([(x + 36, y - 38), (x - 36, y + 38)], 20)
        elif expr == "love":
            for q in (-1, 1):
                d.ellipse(P(x + q * 27 - 34, y - 46, x + q * 27 + 34, y + 22), fill=(232, 44, 84))
            d.polygon(P(x - 58, y + 1, x + 58, y + 1, x, y + 66), fill=(232, 44, 84))
        elif expr == "smug":
            d.ellipse(P(x - 21, y - 16, x + 21, y + 40), fill=noir)
            trait([(x - 40, y - 16), (x + 40, y - 16)], 15)
        else:
            d.ellipse(P(x - 21, y - 44, x + 21, y + 44), fill=noir)
            d.ellipse(P(x - 11, y - 31, x + 3, y - 13), fill=(255, 255, 255, 235))
            if c.get("cils"):
                for a in (0, 1):
                    trait([(x + s * (17 + a * 2), y - 30 + a * 17), (x + s * (37 + a * 2), y - 43 + a * 19)], 8)
        # sourcils
        br = {"worried": (-112, -28), "sad": (-100, -30), "teary": (-110, -26), "cry": (-72, -26), "sob": (-72, -28), "terror": (-134, -24), "shock": (-128, -2), "scream": (-124, -18),
              "sus": (-62 if s < 0 else -98, 6), "smug": (-66, 8), "peek": (-104, -10), "pain": (-70, 24)}.get(expr)
        if br:
            trait([(x - s * 46, y + br[0] + br[1]), (x, y + br[0] - 8), (x + s * 46, y + br[0] - br[1] * .4)], 17, sour)
        if c.get("joues") or expr in ("blushing", "love", "joy"):
            ch = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(ch).ellipse(P(x + s * 62 - 44, ey + 84, x + s * 62 + 44, ey + 136), fill=(255, 96, 100, 90))
            im.alpha_composite(ch.filter(ImageFilter.GaussianBlur(12 * S)))
            d = ImageDraw.Draw(im)
        if c.get("taches"):
            for q in ((26, 92), (52, 106), (80, 90), (42, 124), (72, 126)):
                d.ellipse(P(x + s * q[0] - 6, ey + q[1] - 6, x + s * q[0] + 6, ey + q[1] + 6), fill=rgb(c["peau"], .7))
        if expr in ("cry", "sob", "teary"):
            d.ellipse(P(x + s * 22 - 16, ey + 60, x + s * 22 + 16, ey + 112), fill=(116, 198, 255, 240))
    my = 640

    def ouverte(cx, cy, rx, ry, plate, dents):
        m = Image.new("L", im.size, 0)
        e = ImageDraw.Draw(m)
        (e.chord if plate else e.ellipse)(P(cx - rx, cy - ry, cx + rx, cy + ry), *((0, 180) if plate else ()), fill=255)
        q = Image.new("RGBA", im.size, (112, 20, 36, 255))
        e = ImageDraw.Draw(q)
        e.ellipse(P(cx - rx * .62, cy + ry * .42, cx + rx * .62, cy + ry * 1.5), fill=(236, 104, 118, 255))
        if dents:
            t = cy if plate else cy - ry
            e.rectangle(P(cx - rx, t - 9, cx + rx, t + ry * .3), fill=(255, 255, 255, 255))
        im.paste(q, (0, 0), m)
        e = ImageDraw.Draw(im)
        if plate:
            e.chord(P(cx - rx, cy - ry, cx + rx, cy + ry), 0, 180, outline=noir, width=10 * S)
        else:
            e.ellipse(P(cx - rx, cy - ry, cx + rx, cy + ry), outline=noir, width=10 * S)
    if expr in ("joy", "laugh", "love"):
        ouverte(512, my - 30, 84, 92, True, True)
    elif expr in ("grin", "evil"):
        ouverte(512, my - 16, 88, 56, True, True)
    elif expr == "talk":
        ouverte(512, my - 6, 54, 54, True, True)
    elif expr in ("shock", "peek"):
        ouverte(512, my + 10, 32, 42, False, False)
    elif expr in ("terror", "scream", "sob"):
        ouverte(512, my + 16, 56, 62, False, True)
    elif expr in ("worried", "dizzy", "teary"):
        trait([(452 + i * 10, my + 6 + math.sin(i * 1.05) * 11) for i in range(13)], 14)
    elif expr in ("angry", "furious", "sad", "cry", "pain"):
        arc(512, my + 46, 62, 48, 205, 335, 15)
    elif expr in ("sus", "blank", "sleep"):
        trait([(466, my + 6), (558, my + 6)], 14)
    elif expr == "smug":
        arc(522, my - 40, 66, 56, 35, 125, 15)
    else:
        arc(512, my - 62, 88, 76, 28, 152, 15)
    if c.get("barbe") == "naissante":
        r = random.Random(3)
        for _ in range(420):
            x, y = r.uniform(190, 834), r.uniform(610, 900)
            if abs(x - 512) < 100 and y < 700 or y < 610 + (322 - abs(x - 512)) * .22:
                continue
            d.ellipse(P(x - 4, y - 4, x + 4, y + 4), fill=(50, 30, 24, 105))
    return im.resize((1024, 1024), L)


EXPR = "angry blank blushing cry dizzy evil furious grin happy joy love neutral pain peek sad scream shock sleep smug sob sus talk teary terror worried".split()


# ------------------------------------------------------------------ assemblage

PARTS = {"Torso": ((2, 2, 1), (0, 0, 0), (0, 0, 0), None, torse), "Left Arm": ((.9, 1.96, .9), (-1.5, 0, 0), (-1, .5, 0), "Torso", bras), "Right Arm": ((.9, 1.96, .9), (1.5, 0, 0), (1, .5, 0), "Torso", bras),
         "Left Leg": ((.985, 2, .985), (-.5, -2, 0), (-.5, -1, 0), "Torso", jambe), "Right Leg": ((.985, 2, .985), (.5, -2, 0), (.5, -1, 0), "Torso", jambe)}


def texture(nom, col, rng, meches=True, pointe=None):
    w, h = 128, 256
    a = np.zeros((h, w, 3), np.float32) + np.array(rgb(col), np.float32)
    y = np.linspace(0, 1, h)[:, None, None]
    if pointe:
        k = np.clip((y - .5) / .22, 0, 1)
        a = a * (1 - k) + np.array(rgb(pointe), np.float32) * k
    n = np.asarray(bruit(w, 4, rng.randrange(10 ** 6)), np.float32)[1] / 255
    n = np.convolve(n, np.ones(3) / 3, "same")
    k = 1 + (n[None, :, None] - .5) * (0.5 if meches else 0)
    k = k * (0.86 + 0.3 * np.exp(-((y - .3) / .16) ** 2) + 0.05 * y) if meches else k
    Image.fromarray(np.clip(a * k, 0, 255).astype(np.uint8)).save(nom)


def planche(size, peindre):
    """Peint les 6 faces d'un bloc dans une image ; rend (image, uvmap)."""
    cel, x, H = {}, 0, 0
    ims = {}
    for f, (au, av, _) in FACES.items():
        w = max(8, int(sum(abs(a) * s for a, s in zip(au, size)) * PX))
        h = max(8, int(sum(abs(a) * s for a, s in zip(av, size)) * PX))
        ims[f] = peindre(f, w, h)
        cel[f] = (x + 4, 4, w, h)
        x, H = x + w + 8, max(H, h + 8)
    im = Image.new("RGB", (x, H))
    for f, (a, b, w, h) in cel.items():
        im.paste(ims[f].resize((w + 8, h + 8)), (a - 4, 0))
        im.paste(ims[f], (a, b))
    return im, lambda f, s, t, p: ((cel[f][0] + 1 + s * (cel[f][2] - 2)) / x, (cel[f][1] + 1 + t * (cel[f][3] - 2)) / H)


def creer(kit, nom, c):
    out = os.path.join(kit, "assets", "avatars_classic", nom)
    os.makedirs(os.path.join(out, "faces"), exist_ok=True)
    seed = sum(ord(q) * (i + 3) for i, q in enumerate(nom))
    rng = random.Random(seed)
    parts, acc = {}, []

    def ajoute(n, part, g, col, meches=False, im=None, pointe=None):
        t = "acc_%s.png" % n
        if im is not None:
            im.save(os.path.join(out, t))
        else:
            texture(os.path.join(out, t), col, rng, meches, pointe)
        acc.append(dict(id=len(acc) + 1, name=n, part=part, texture=t, tint=[1, 1, 1], **g.dict()))

    def piece(n, part, size, r, center, peindre, **k):
        im, uv = planche(size, peindre)
        ajoute(n, part, bloc(size, r, 6, center, uvmap=uv, **k), None, im=im)

    def uni(col, sd=1):
        return lambda f, w, h: tissu(w, h, col, sd + w, 2)

    evase = lambda p: (p[0] * (1 + .035 * p[1]), p[1], p[2])
    for pn, (size, center, pivot, parent, fn) in PARTS.items():
        sd = seed + (31 if "Left" in pn else 0) + (77 if "Leg" in pn else 0)
        im, uv = planche(size, lambda f, w, h: fn(f, w, h, c, sd))
        t = "limb_%s.png" % pn.lower().replace(" ", "_")
        im.save(os.path.join(out, t))
        g = bloc(size, .15 if pn == "Torso" else .2 if "Arm" in pn else .14, 6, uvmap=uv, taper=evase if pn == "Torso" else None)
        parts[pn] = dict(center=center, pivot=pivot, parent=parent, texture=t, **g.dict())

    # la tête : un cube très arrondi
    def uvt(f, s, t, p):
        return (0.5 - p[0] * 0.60, 0.545 - (p[1] + 0.03) * 0.62) if f == "front" else (0.001, 0.001)
    parts["Head"] = dict(center=[0, 1.58, 0], pivot=[0, 1, 0], parent="Torso", texture="face.png", color=[q / 255 for q in rgb(c["peau"])],
                         **bloc((TX, TY, TZ), 0.3, 9, uvmap=uvt).dict())
    visage("neutral", c).save(os.path.join(out, "face.png"))
    for e in EXPR:
        visage(e, c).save(os.path.join(out, "faces", e + ".png"))

    # vêtements en volume : manches, bas de veste, chaussures, poches
    lon = c.get("manche", .8) * 2
    bouffe = lambda p: (p[0] * (1 + .05 * math.cos(p[1] / lon * math.pi)), p[1], p[2] * (1 + .05 * math.cos(p[1] / lon * math.pi)))
    for s, pn in ((-1, "Left Arm"), (1, "Right Arm")):
        piece("manche_" + ("g" if s < 0 else "d"), pn, (1.04, lon, 1.06), .19, (0, 1.0 - lon / 2 + .01, 0), lambda f, w, h: manche(f, w, h, c, seed + s * 9), taper=bouffe)
    for s, pn in ((-1, "Left Leg"), (1, "Right Leg")):
        k = "g" if s < 0 else "d"
        bott = c.get("bottes")
        g = bloc((.94, .34 if not bott else .62, 1.2), .15, 6, (0, -.79 if not bott else -.67, -.1))
        ajoute("chaussure_" + k, pn, g, c.get("cs", "#ece7dc"))
        ajoute("semelle_" + k, pn, bloc((.98, .13, 1.26), .05, 5, (0, -.95, -.1)), c.get("semelle", "#bdb6a8"))
        if c.get("lacets", True):
            g = Geo()
            for q in range(3):
                b = bloc((.44, .05, .06), .02, 3, (0, -.66 + (.09 if bott else 0) - q * .035 + .04, -.36 - q * .11))
                g.add(b.v, b.n, b.u, b.f)
            ajoute("lacets_" + k, pn, g, "#cfd3da" if sum(rgb(c.get("cs", "#ece7dc"))) > 500 else "#e8e4da")
        if c["bas"] == "cargo":
            piece("cargo_" + k, pn, (.2, .62, .6), .06, (s * .5, .02, -.02), lambda f, w, h: tissu(w, h, rgbhex(c["cb"], 1.05), seed, 1))
            piece("rabat_" + k, pn, (.24, .18, .64), .05, (s * .5, .3, -.02), uni(rgbhex(c["cb"], .92)))
            piece("cargof_" + k, pn, (.44, .52, .1), .04, (s * .22, .02, -.5), uni(rgbhex(c["cb"], 1.05)))
            piece("rabatf_" + k, pn, (.48, .16, .13), .04, (s * .22, .25, -.5), uni(rgbhex(c["cb"], .92)))
    if c["haut"] in ("pull", "hoodie") or (c["haut"] == "ouvert" and c.get("ourlet", True)):
        def bas_v(f, w, h):
            im = Image.new("RGB", (w, h), rgb(c.get("c_bas", c["c1"])))
            if f not in ("top", "bottom"):
                bord_cote(im, 0, h, c.get("c_bas", c["c1"]))
                for i, st in enumerate(c.get("bandes") or []):
                    ImageDraw.Draw(im).rectangle([0, h * (.2 + i * .33), w, h * (.38 + i * .33)], fill=rgb(st))
            return im
        lg = c.get("ouverture", .17) * 2 if c["haut"] == "ouvert" else 0
        piece("ourlet", "Torso", (2.04, .3, 1.1), .11, (0, -.88, 0), bas_v, keep=(lambda p, f: not (f == "front" and abs(p[0]) < lg)) if lg else None)
    if c.get("manteau"):                               # long manteau : descend sur les jambes, ouvert devant
        L2 = c["manteau"]
        ev = lambda p: (p[0] * (1 + .05 * (L2 / 2 - p[1])), p[1], p[2] * (1 + .1 * (L2 / 2 - p[1])))
        piece("manteau", "Torso", (2.06, L2, 1.1), .06, (0, -.78 - L2 / 2, 0), lambda f, w, h: matiere(w, h, c["c1"], seed, c.get("tex", "toile")), taper=ev,
              keep=lambda p, f: f != "bottom" and f != "top" and not (f == "front" and abs(p[0]) < .3))
    if c["bas"] == "jupe":
        def jp(f, w, h):
            im = matiere(w, h, c["cb"], seed, c.get("tex_b", "toile"))
            if c.get("plis", True) and f not in ("top", "bottom"):
                for x in range(0, w, 40):
                    ombre(im, lambda e: e.line([(x, h * .1), (x, h)], 255, 9), .55, 4)
                    ombre(im, lambda e: e.line([(x + 15, h * .1), (x + 15, h)], 255, 7), .2, 4, True)
            if f == "front" and not c.get("plis", True):
                boutons(ImageDraw.Draw(im), w / 2, [h * .25, h * .5, h * .75], "#d9a55b", 10)
            return im
        k0 = c.get("evase", .3)
        lj = c.get("lj", 1.0)
        ev = lambda p: (p[0] * (1 + k0 * .5 * (lj / 2 - p[1])), p[1], p[2] * (1 + (k0 + .08) * (lj / 2 - p[1])))
        piece("jupe", "Torso", (2.0, lj, 1.04), .07, (0, -.9 - lj / 2, 0), jp, taper=ev)
    if c["haut"] == "tablier" and c.get("long"):
        piece("tablier", "Torso", (1.9, .85, .12), .05, (0, -1.35, -.58), lambda f, w, h: matiere(w, h, c["c2"], seed, "toile"))
    if c["haut"] == "hoodie" or c.get("capuche"):
        g = bloc((1.5, .36, .62), .17, 5, (0, .98, .42))
        for q in (bloc((1.4, .24, 1.12), .11, 5, (0, 1.0, 0)), bloc((1.0, .8, .32), .15, 5, (0, .7, .62))):
            g.add(q.v, q.n, q.u, q.f)
        ajoute("capuche", "Torso", g, rgbhex(c["c1"], .92))
    elif c["haut"] in ("pull", "salopette", "tablier") and not c.get("chemise"):
        ajoute("col", "Torso", bloc((1.12, .2, .98), .09, 5, (0, 1.02, 0)), rgbhex(c["c1"], .86))
    elif c["haut"] == "ouvert":
        ajoute("col", "Torso", bloc((1.22, .22, 1.04), .1, 5, (0, 1.0, .04)), rgbhex(c.get("c_col", c["c1"]), .95))
        if c.get("fourrure"):
            g = Geo()
            for i in range(60):
                a = i / 60 * 2 * math.pi
                boule(g, (math.cos(a) * .66, 1.03 + rng.uniform(-.05, .05), math.sin(a) * .55), rng.uniform(.13, .18), n=5)
            for s in (-1, 1):
                for i in range(12):
                    boule(g, (s * (.42 + .02 * i), .98 - i * .035, -.52), rng.uniform(.09, .13), n=5)
            ajoute("fourrure", "Torso", g, "#f3e6cd")

    # cheveux et accessoires
    if c["cheveux"]:
        ajoute("cheveux", "Head", cheveux(c["cheveux"], rng), c["cheveux_c"], True, pointe=c.get("pointes"))
    a = c.get("extra", {})
    hz = TZ / 2
    if c["cheveux"] in ("vague", "ras", "twists", "arriere", "pixie", "chignon_doux", "queue_haute", "boucles_souples", "couronne", "deux_chignons"):
        g = Geo()
        for s in (-1, 1):
            boule(g, (s * (TX / 2 + .02), -.06, .02), .12, (.5, 1, .8), 6)
        ajoute("oreilles", "Head", g, c["peau"])
    if "barbe" in a:
        g = Geo()
        for s in (-1, 1):
            meche(g, [(s * .1, -.2, -hz - .05), (s * .22, -.19, -hz - .06), (s * .26, -.4, -hz - .03)], .07, .06, .5)
            meche(g, [(s * .26, -.34, -hz - .03), (s * .2, -.56, -hz - .05), (0, -.55, -hz - .06)], .09, .1, .5)
        meche(g, [(-.16, -.5, -hz - .04), (0, -.6, -hz - .07), (.16, -.5, -hz - .04)], .13, .12, .5)
        q = bloc((.5, .2, .12), .055, 5, (0, -.52, -hz - .01))
        g.add(q.v, q.n, [[.5, .5]] * len(q.v), q.f)
        ajoute("barbe", "Head", g, a["barbe"], True)
    if "lunettes" in a:
        g = Geo()
        for s in (-1, 1):
            anneau(g, (s * .165, .03, -hz - .055), .135, .021)
            meche(g, [(s * .3, .05, -hz - .05), (s * .6, .06, -hz), (s * .66, .05, -.1)], .024, .024, 1, 8, 6)
        meche(g, [(-.035, .05, -hz - .06), (0, .07, -hz - .07), (.035, .05, -hz - .06)], .021, .021, 1, 6, 6, up=(0, 1, 0))
        ajoute("lunettes", "Head", g, a["lunettes"])
    if "creoles" in a:
        g = Geo()
        for s in (-1, 1):
            anneau(g, (s * (TX / 2 + .07), -.2 - a["creoles"], -.12), a["creoles"], .028, n=18, m=6)
        ajoute("creoles", "Head", g, "#e9b93c")
    if "casque" in a:                                  # casque audio autour du cou
        g = Geo()
        meche(g, [(-.62, .98, -.4), (-.95, 1.12, .5), (.95, 1.12, .5), (.62, .98, -.4)], .07, .07, .7, 14)
        ajoute("arceau", "Torso", g, "#2e3138")
        g = Geo()
        for s in (-1, 1):
            boule(g, (s * .62, .9, -.5), .22, (.8, 1.05, .6), 8)
        ajoute("casque", "Torso", g, a["casque"])
    if "sac" in a:                                     # bandoulière
        s, col = a.get("cote", 1), a["sac"]
        g = Geo()
        for z in (-1, 1):
            meche(g, [(-s * .62, 1.03, z * .3), (-s * .3, .7, z * .62), (s * .55, -.35, z * .62), (s * .95, -.62, z * .42)], .075, .075, .35, 14, up=(0, .15, z))
        ajoute("laniere", "Torso", g, rgbhex(col, .85))
        g = bloc((.72, .62, .34), .1, 5, (s * .72, -.72, -.68))
        ajoute("sac", "Torso", g, col)
        g = bloc((.76, .34, .38), .1, 5, (s * .72, -.56, -.69))
        ajoute("rabat_sac", "Torso", g, rgbhex(col, .86))
        ajoute("boucle_sac", "Torso", bloc((.12, .14, .06), .02, 4, (s * .72, -.74, -.88)), "#e2b84b")
    if "cabas" in a:                                   # sac à l'épaule, tenu au bras
        g = bloc((.8, .92, .28), .08, 5, (-.2, -.72, -.74))
        for x in (-.42, .02):
            meche(g, [(x, -.3, -.74), (x, .4, -.74), (x + .05, 1.02, -.66), (x + .12, 1.08, -.1)], .05, .05, .5, 14, up=(0, .3, -1))
        ajoute("cabas", "Left Arm", g, a["cabas"])
        if "pompon" in a:
            g = Geo()
            boule(g, (-.42, -.42, -.94), .15)
            ajoute("pompon", "Left Arm", g, a["pompon"])
    if "appareil" in a:
        s = 1
        g = Geo()
        for q in (-1, 1):
            meche(g, [(q * .5, 1.03, -.3), (q * .5, .7, -.58), (a["appareil"] + q * .28, -.1, -.6), (a["appareil"] + q * .28, -.3, -.62)], .04, .04, .4, 12, up=(0, .2, -1))
        ajoute("cordon", "Torso", g, a.get("cordon", "#33302e"))
        ajoute("boitier", "Torso", bloc((.66, .42, .24), .06, 5, (a["appareil"], -.42, -.66)), "#2b2d33")
        ajoute("dessus", "Torso", bloc((.68, .14, .26), .05, 5, (a["appareil"], -.22, -.66)), "#d8dbe0")
        g = Geo()
        boule(g, (a["appareil"], -.42, -.8), .15, (1, 1, .55))
        ajoute("objectif", "Torso", g, "#14161a")
        g = Geo()
        anneau(g, (a["appareil"], -.42, -.83), .14, .03)
        ajoute("bague", "Torso", g, "#c9ccd2")
    if "dos" in a:
        g = bloc((1.5, 1.6, .62), .17, 6, (0, -.02, .82))
        for q in (bloc((1.1, .7, .2), .09, 5, (0, -.3, 1.16)),):
            g.add(q.v, q.n, q.u, q.f)
        for s in (-1, 1):
            for q in (bloc((.24, 1.6, .1), .045, 4, (s * .68, .2, -.54)), bloc((.24, .1, 1.2), .045, 4, (s * .68, 1.03, 0))):
                g.add(q.v, q.n, q.u, q.f)
        ajoute("sac_a_dos", "Torso", g, a["dos"])
    if "collier" in a:
        g = Geo()
        for s in (-1, 1):
            meche(g, [(s * .36, .98, -.45), (s * .34, .62, -.57), (0, .4, -.56)], .026, .026, 1, 10, 6, up=(0, 0, -1))
        boule(g, (0, .34, -.57), .085, (1, 1.2, .5), 6)
        ajoute("collier", "Torso", g, a["collier"])
    if "stetho" in a:
        g = Geo()
        for s in (-1, 1):
            meche(g, [(s * .4, 1.04, -.2), (s * .62, .7, -.6), (s * .5, .2, -.58), (s * .48, .1, -.57)], .04, .04, 1, 12, 7)
        boule(g, (.48, .05, -.57), .12, (1, 1, .5), 6)
        ajoute("stethoscope", "Torso", g, "#3a3f4a")
        ajoute("badge", "Torso", bloc((.36, .26, .05), .02, 4, (.52, -.25, -.54)), "#ffffff")
    if "fleur" in a:
        g = Geo()
        for k in range(6):
            q = k / 6 * 2 * math.pi
            boule(g, (.62 + math.cos(q) * .09, .42 + math.sin(q) * .09, -.56), .07, (1, 1, .6), 6)
        ajoute("fleur", "Torso", g, a["fleur"])
        g = Geo()
        boule(g, (.62, .42, -.6), .06, n=6)
        ajoute("coeur_fleur", "Torso", g, "#b5652a")
    if "foulard" in a:
        g = Geo()
        anneau(g, (0, .98, -.02), .58, .17, "y", 24, 9)
        meche(g, [(-.2, .9, -.55), (-.3, .5, -.72), (-.24, -.35, -.64)], .19, .2, .3, 10, up=(0, 0, -1))
        meche(g, [(.05, .9, -.6), (.12, .6, -.72), (.06, .1, -.64)], .17, .17, .3, 10, up=(0, 0, -1))
        im = Image.new("RGB", (256, 256), rgb(a["foulard"]))
        d = ImageDraw.Draw(im)
        r = random.Random(4)
        for _ in range(46):
            x, y, q = r.uniform(0, 256), r.uniform(0, 256), r.uniform(6, 15)
            etoile(d, x, y, q, r.choice(a.get("motif_f", ["#ffffff"])))
        r2 = random.Random(5)
        g.u = [[abs((p[0] * .8 + p[2] * .5 + .5) % 1.0), abs((p[1] * .6 + .5) % 1.0)] for p in g.v]
        ajoute("foulard", "Torso", g, None, im=im)
    if "hijab" in a:
        col = a["hijab"]
        g = bloc((TX + .3, TY + .26, TZ + .34), .46, 9, (0, .03, .06), keep=lambda p, f: not (p[2] < -.36 and abs(p[0]) < .47 and -.5 < p[1] < .43))
        ajoute("voile", "Head", g, col)
        g = Geo()                                       # bord du voile autour du visage
        n = 26
        pts = [(math.copysign(abs(math.cos(t)) ** .55, math.cos(t)) * .5, math.copysign(abs(math.sin(t)) ** .55, math.sin(t)) * .5 - .03, -hz - .04) for t in (2 * math.pi * i / n for i in range(n + 1))]
        for i in range(0, n - 1, 2):
            meche(g, [pts[i], pts[i + 1], pts[min(n, i + 3)]], .1, .1, .6, 5, 7, up=(0, 0, -1))
        ajoute("bord_voile", "Head", g, rgbhex(col, .92))
        g = Geo()
        for i in range(3):
            anneau(g, (0, .92 + i * .11, -.05), .74 - i * .07, .16, "y", 26, 9)
        meche(g, [(.1, .85, -.62), (-.32, .45, -.78), (-.34, -.4, -.66)], .27, .25, .28, 10, up=(0, 0, -1))
        ajoute("echarpe", "Torso", g, rgbhex(col, 1.05))
    if "bonnet" in a:
        g = bloc((TX + .26, .66, TZ + .26), .3, 8, (0, .52, .02))
        ajoute("bonnet", "Head", g, a["bonnet"])
        def cot(f, w, h):
            im = Image.new("RGB", (w, h), rgb(a["bonnet"]))
            bord_cote(im, 0, h, a["bonnet"], 14)
            return im
        piece("revers_bonnet", "Head", (TX + .34, .3, TZ + .34), .12, (0, .36, .02), cot)
    if "bandeau" in a:
        im = Image.new("RGB", (256, 128), rgb(a["bandeau"]))
        d = ImageDraw.Draw(im)
        r = random.Random(8)
        for _ in range(30):
            x, y = r.uniform(0, 256), r.uniform(0, 128)
            d.ellipse([x - 15, y - 9, x + 15, y + 9], fill=rgb(r.choice(("#8a4a9a", "#f0c04a", "#e8efe0", "#4a7fc0"))))
        g = bloc((TX + .22, .32, TZ + .22), .13, 7, (0, .38, 0), uvmap=lambda f, s, t, p: (s, t))
        for s in (-1, 1):
            meche(g, [(0, .4, -hz - .16), (s * .16, .72, -hz - .2), (s * .34, .62, -hz - .12)], .11, .1, .5, up=(0, 0, -1))
        ajoute("bandeau", "Head", g, None, im=im)
    if "chouchou" in a:
        g = Geo()
        anneau(g, (0, .62, hz - .02), .2, .1, "z")
        ajoute("chouchou", "Head", g, a["chouchou"])
    if "montre" in a:
        for pn in ("Right Arm",):
            ajoute("bracelet", pn, bloc((.96, .12, .96), .05, 5, (0, -.72, 0)), a["montre"])
            ajoute("cadran", pn, bloc((.26, .22, .08), .04, 4, (.0, -.72, -.5)), "#f4f4f4")
    if "cles" in a:
        g = Geo()
        anneau(g, (.55, -1.12, -.58), .1, .022)
        for q in (-.05, .06):
            b = bloc((.07, .26, .04), .015, 3, (.55 + q, -1.32, -.6))
            g.add(b.v, b.n, b.u, b.f)
        ajoute("cles", "Torso", g, "#c9ccd2")
    if "chiffon" in a:
        g = Geo()
        for q in (-.1, .04, .16):
            meche(g, [(.72 + q * .4, -.95, -.55), (.74 + q, -1.2, -.66), (.76 + q * 1.4, -1.62, -.6)], .1, .13, .5)
        ajoute("chiffon", "Torso", g, a["chiffon"])
    if "chaine" in a:
        g = Geo()
        for i in range(13):
            t = i / 12
            x, y = .25 + .62 * t, -1.0 - 1.5 * t * (1 - t) * .9
            anneau(g, (x, y, -.6), .052, .018, n=8, m=5)
        ajoute("chaine", "Torso", g, "#d3d7de")
    if "tulipes" in a:
        g = Geo()
        for i, x in enumerate((-.02, .12, .26, .06, .2)):
            meche(g, [(.12, -.3, -.6), (x, .0, -.7), (x * 1.3, .16 + .06 * (i % 3), -.7)], .025, .025, 1, 6, 6)
        ajoute("tiges", "Torso", g, "#4f9a4a")
        g = Geo()
        for i, x in enumerate((-.02, .12, .26, .06, .2)):
            boule(g, (x * 1.3, .22 + .06 * (i % 3), -.7), .085, (.85, 1.25, .85), 6)
        ajoute("tulipes", "Torso", g, a["tulipes"])
    if "noeud" in a:
        g = Geo()
        for s in (-1, 1):
            meche(g, [(0, -.95, -.6), (s * .2, -.8, -.68), (s * .24, -1.0, -.62), (0, -.96, -.62)], .045, .045, .6)
            meche(g, [(0, -.95, -.6), (s * .06, -1.15, -.64), (s * .1, -1.42, -.6)], .045, .045, .6)
        ajoute("noeud", "Torso", g, a["noeud"])
    K = 1.16
    for q in [parts["Head"]] + [q for q in acc if q["part"] == "Head"]:
        q["verts"] = [[round(p[0] * K, 4), round((p[1] + .6) * K - .6, 4), round(p[2] * K, 4)] for p in q["verts"]]
    json.dump(dict(name=nom, rig="R6", height=c.get("taille", 1.0), parts=parts, accessories=acc, origine="création originale"), open(os.path.join(out, "avatar.json"), "w"))


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from palette import PALETTE
    from concurrent.futures import ProcessPoolExecutor
    noms = sys.argv[2:] or list(PALETTE)
    with ProcessPoolExecutor(4) as ex:
        for n, r in [(n, ex.submit(creer, sys.argv[1], n, PALETTE[n])) for n in noms]:
            r.result()
            print("créé :", n, flush=True)
