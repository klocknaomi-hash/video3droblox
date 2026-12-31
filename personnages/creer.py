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
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PX = 256                       # pixels par unité
L = Image.LANCZOS
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cheveux as CH  # noqa: E402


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


TX, TY, TZ = 1.24, 1.2, 1.24               # la tête


def tour_rond(g, prof, rx, rz, e=2.8, m=36, uv=None, c=(0, 0, 0), garde=None):
    """Forme tournée : prof = [(rayon 0..1, hauteur)], contour entre cercle et carré."""
    vs, ns, us, fs, ok = [], [], [], [], []
    for i, (r, y) in enumerate(prof):
        r0, y0 = prof[max(0, i - 1)]
        r1, y1 = prof[min(len(prof) - 1, i + 1)]
        nr, ny = -(y1 - y0), (r1 - r0) * rx
        for j in range(m + 1):
            a = 2 * math.pi * j / m
            q, z = math.sin(a), math.cos(a)
            f = (abs(q) ** e + abs(z) ** e) ** (-1 / e)
            p = np.array((q * f * rx * r, y, z * f * rz * r))
            n = np.array((math.copysign(abs(q * f) ** (e - 1), q) * nr, ny, math.copysign(abs(z * f) ** (e - 1), z) * nr))
            vs.append(p + np.array(c))
            ns.append(n / (np.linalg.norm(n) + 1e-9))
            us.append(uv(p, j / m, i / (len(prof) - 1)) if uv else (.5, .5))
            ok.append(garde is None or garde(p))
    for i in range(len(prof) - 1):
        for j in range(m):
            a = i * (m + 1) + j
            q = (a, a + m + 1, a + m + 2, a + 1)
            if all(ok[k] for k in q):
                fs += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    g.add(vs, ns, us, fs)


def profil(h, r, n=5, haut=True, bas=True, k=1.):
    """Profil d'un cylindre arrondi, de haut en bas. r = arrondi, en part du rayon et en hauteur."""
    p = []
    if haut:
        p += [(0, h / 2)] + [(1 - r * (1 - math.sin(a)), h / 2 - r * .62 * (1 - math.cos(a))) for a in (math.pi / 2 * i / n for i in range(n + 1))]
    else:
        p += [(1, h / 2)]
    p += [(k, y) for y in np.linspace(p[-1][1], -h / 2 + (r * .62 if bas else 0), 6)[1:]]
    if bas:
        p += [(k * (1 - r * (1 - math.cos(a))), -h / 2 + r * .62 * (1 - math.sin(a))) for a in (math.pi / 2 * i / n for i in range(1, n + 1))] + [(0, -h / 2)]
    return p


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
    g = np.zeros((h, w, 3), np.float32) + np.array(rgb(col), np.float32)
    n = (np.asarray(bruit(w, h, seed), np.float32)[..., None] / 255 - .5) * grain * 1.6
    n2 = (np.asarray(bruit(w, h, seed + 1, 26), np.float32)[..., None] / 255 - .5) * .09
    yy, xx = np.mgrid[0:h, 0:w]
    tr = (((xx + yy) % 4 < 2) * .035 - .0175)[..., None]                 # trame fine
    return Image.fromarray(np.clip(g * (1 + n + n2 + tr), 0, 255).astype(np.uint8))


def relief(im, seed, genre="torse", force=1.):
    """Peint les plis comme un tailleur : crêtes éclairées, creux sombres, tension depuis les coutures."""
    w, h = im.size
    r = random.Random(seed * 7 + 3)
    m = Image.new("F", (w, h), 0)
    H = np.zeros((h, w), np.float32)
    def pli(pts, ep, v):
        q = Image.new("L", (w, h), 0)
        P = [np.array(p, float) for p in pts]
        n = 14
        prev = None
        d = ImageDraw.Draw(q)
        for i in range(n + 1):
            t = i / n
            p = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t * t * P[2]
            e = max(1, ep * math.sin(math.pi * (.12 + .86 * t)))
            if prev is not None:
                d.line([tuple(prev), tuple(p)], 255, int(e) + 1)
                d.ellipse([p[0] - e / 2, p[1] - e / 2, p[0] + e / 2, p[1] + e / 2], fill=255)
            prev = p
        return gaussian_filter(np.asarray(q, np.float32) / 255, max(3.2, ep * .62)) * v
    if genre == "torse":
        for s in (0, 1):
            for i in range(5):                                          # tension sous les bras
                x0 = w * (.02 if s == 0 else .98)
                y0 = h * r.uniform(.12, .5)
                dx = w * r.uniform(.2, .42) * (1 if s == 0 else -1)
                H += pli([(x0, y0), (x0 + dx * .5, y0 + h * r.uniform(-.02, .05)), (x0 + dx, y0 + h * r.uniform(.05, .22))], r.uniform(9, 20), r.uniform(.6, 1.1))
        for i in range(7):                                              # tissu qui casse à la taille
            x, y = w * r.uniform(.05, .8), h * r.uniform(.66, .92)
            H += pli([(x, y), (x + w * .1, y + h * r.uniform(.02, .06)), (x + w * r.uniform(.16, .34), y + h * r.uniform(-.05, .03))], r.uniform(9, 19), r.uniform(.5, 1.))
    elif genre == "manche":
        for i in range(9):
            y = h * (r.uniform(.38, .62) if i < 5 else r.uniform(.1, .92))
            a, b = (0, 1) if r.random() < .5 else (1, 0)
            H += pli([(w * a, y), (w * .5, y + h * r.uniform(-.03, .06)), (w * (a + (b - a) * r.uniform(.55, .95)), y + h * r.uniform(-.13, .13))], r.uniform(9, 22), r.uniform(.5, 1.1))
    elif genre == "jambe":
        for i in range(4):                                              # moustaches en haut
            y = h * (.05 + .05 * i)
            H += pli([(w * (.98 if i % 2 else .02), y), (w * .5, y + h * .04), (w * (.25 if i % 2 else .75), y + h * r.uniform(.03, .08))], r.uniform(8, 15), .8)
        for i in range(8):                                              # genou et bas qui tasse
            y = h * (r.uniform(.4, .54) if i < 3 else r.uniform(.68, .86))
            a = i % 2
            H += pli([(w * a, y), (w * .5, y + h * r.uniform(.0, .05)), (w * (.15 + .7 * (1 - a)), y + h * r.uniform(-.06, .07))], r.uniform(9, 19), r.uniform(.6, 1.1))
        H += pli([(w * .5, h * .1), (w * r.uniform(.42, .58), h * .4), (w * .5, h * .8)], 26, .4)
    lum = H - np.roll(np.roll(H, 5, 0), 3, 1)                            # lumière venue du haut
    occ = gaussian_filter(H, 13) - H
    k = 1 + np.clip(np.where(lum > 0, lum * .62, lum * 1.0) - occ * .34 - gaussian_filter(np.abs(lum), 8) * .45, -.38, .15) * force
    k = k * np.linspace(1.05, .90, h)[:, None]
    a = np.asarray(im, np.float32)
    a = a * k[..., None] + np.clip(k - 1, 0, 1)[..., None] * 25
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def contour(im, f=.36):
    """Assombrit le pourtour de chaque face : c'est ce qui donne le volume."""
    w, h = im.size
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    e = min(w, h)
    k = (1 - f * np.exp(-x / (e * .035)) - f * .45 * np.exp(-x / (e * .13))) * (1 - f * .7 * np.exp(-y / (e * .03)))
    a = np.asarray(im, np.float32)
    lum = a.mean(-1, keepdims=True)
    t = a * k[..., None]
    t += (a - lum) * (1 - k[..., None]) * .25                             # ombres colorées, pas grises
    return Image.fromarray(np.clip(t, 0, 255).astype(np.uint8))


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
    if tex in ("maille", "laine", "tricot"):
        yy, xx = np.mgrid[0:h, 0:w]
        p = 9 if tex != "laine" else 6
        v = np.abs((xx % p) - p / 2) / (p / 2)
        z = ((yy + v * p * .55) % p) / p
        k = 1 + (.5 - np.abs(z - .45) * 2) * .20 - (v > .82) * .13
        im = Image.fromarray(np.clip(np.asarray(im, np.float32) * k[..., None], 0, 255).astype(np.uint8))
    if tex == "jean":
        yy, xx = np.mgrid[0:h, 0:w]
        a = np.asarray(im, np.float32)
        rr = np.random.default_rng(seed)
        fil = np.asarray(bruit(w, h, seed + 4, 2), np.float32) / 255 - .5
        k = 1 + (((xx + 2 * yy) % 6) < 2) * .10 + fil * .26
        us = np.exp(-((xx / w - .5) / .24) ** 2) * (np.exp(-((yy / h - .30) / .22) ** 2)) * .55
        a = a * k[..., None] + us[..., None] * (np.array((190, 208, 228)) - a) * .62
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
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
    im = relief(im, seed, "torse" if face in ("front", "back") else "manche", {"costume": .55}.get(t, 1.))
    if face in ("front", "back"):
        ombre(im, lambda q: q.ellipse([w * .24, -h * .1, w * .76, h * .07], fill=255), .5, 12)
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
    lon = c.get("manche", .8)
    if lon > .6:
        if c.get("bandes") is not None or c["haut"] in ("pull", "hoodie", "survet"):
            bande_bas(im, c.get("c_bas", col), c.get("bandes"), .87)
    else:
        d.line([(0, h * .9), (w, h * .9)], rgb(col, .72), 5)
    if c.get("revers"):
        d.rectangle([0, h * .8, w, h], fill=rgb(c["revers"]))
        ombre(im, lambda e: e.line([(0, h * .8), (w, h * .8)], 255, 9), .45, 5)
    return relief(im, seed + ord(face[0]), "manche", {"costume": .6}.get(c["haut"], 1.))


def bras(face, w, h, c, seed):
    im = peau_im(w, h, c)
    if face == "bottom":
        return im
    lon = c.get("manche", .9)
    if face == "top":
        return manche(face, w, h, c, seed)
    if c.get("sous_manche"):
        q = relief(tissu(w, h, c["sous_manche"], seed, 4), seed + 5, "manche")
        bord_cote(q, int(h * .84), int(h * .9), c["sous_manche"])
        im.paste(q.crop((0, 0, w, int(h * .9))), (0, 0))
    hc = int(h * lon)
    im.paste(manche(face, w, hc, c, seed), (0, 0))
    ombre(im, lambda d: d.line([(0, hc + 4), (w, hc + 4)], 255, 9), .5, 5)
    if c.get("sous_manche"):
        ombre(im, lambda d: d.line([(0, h * .9 + 4), (w, h * .9 + 4)], 255, 7), .4, 4)
    if face == "front":                                                   # doigts
        for x in (.27, .5, .73):
            ombre(im, lambda d: d.line([(w * x, h * .955), (w * x, h)], 255, 4), .3, 2)
    return im


def chaussure(im, face, c, seed):
    """Une basket (ou une chaussure de ville) peinte sur le bas de la jambe."""
    w, h = im.size
    cs = c.get("cs", "#f3efe7")
    b = c.get("bottes")
    y0 = int(h * (.70 if b else .835 if c.get("lacets", True) else .86))
    q = tissu(w, h, cs, seed + 3, 2)
    clair = sum(rgb(cs)) > 520
    d = ImageDraw.Draw(q)
    ds = rgb(cs, .74)
    hs = h * .955
    if face == "front":
        d.rounded_rectangle([w * .08, h * .905, w * .92, h * 1.02], 30, fill=rgb(cs, 1.12 if not clair else 1), outline=ds, width=4)
        ombre(q, lambda e: e.arc([w * .06, h * .895, w * .94, h * .99], 180, 360, 255, 7), .45, 4)
        if c.get("lacets", True):
            d = ImageDraw.Draw(q)
            d.polygon([(w * .3, y0), (w * .7, y0), (w * .64, h * .915), (w * .36, h * .915)], fill=rgb(cs, .86))
            for i, y in enumerate(np.linspace(y0 + 10, h * .905, 5 if b else 4)):
                for s in (-1, 1):
                    ombre(q, lambda e: e.line([(w * (.5 - s * .17), y + 4), (w * (.5 + s * .17), y + 16)], 255, 8), .4, 2)
                    ImageDraw.Draw(q).line([(w * (.5 - s * .17), y), (w * (.5 + s * .17), y + 12)], rgb("#ffffff" if not clair else "#f8f6f1"), 6)
    elif face in ("left", "right"):
        av = (lambda t: 1 - t) if face == "right" else (lambda t: t)       # l'avant est du côté -z
        av = av if face == "left" else av
        X = lambda t: w * (1 - t if face == "left" else t)
        d.line([(X(.45), y0 + 4), (X(.62), h * .90), (X(1), h * .905)], ds, 5, "curve")
        for i in range(3):
            d.line([(X(.30 + .09 * i), hs - 4), (X(.42 + .09 * i), h * .885)], rgb(c["c1"], .95) if c.get("lacets", True) else ds, 9)
        couture(d, [(X(.05), h * .9), (X(.3), h * .9)], cs, .7)
    else:
        d.rectangle([w * .36, y0, w * .64, h * .90], fill=rgb(c["c1"]) if c.get("lacets", True) else ds)
    d = ImageDraw.Draw(q)
    d.rectangle([0, hs, w, h], fill=rgb(c.get("semelle", "#e9e5dc")))
    d.line([(0, hs), (w, hs)], rgb(cs, .55), 5)
    d.line([(0, h * .975), (w, h * .975)], rgb(c.get("semelle", "#e9e5dc"), .78), 3)
    im.paste(q.crop((0, y0, w, h)), (0, y0))
    ombre(im, lambda e: e.line([(0, y0 + 3), (w, y0 + 3)], 255, 10), .6, 5)
    return im


def jambe(face, w, h, c, seed):
    b, cb = c["bas"], c["cb"]
    if face == "bottom":
        im = Image.new("RGB", (w, h), rgb(c.get("semelle", "#cfc8ba"), .8))
        d = ImageDraw.Draw(im)
        for y in range(10, h, 22):
            d.line([(10, y), (w * .5, y + 12), (w - 10, y)], rgb(c.get("semelle", "#cfc8ba"), .6), 6)
        return im
    if face == "top":
        return tissu(w, h, cb if b != "jupe" else c["peau"], seed, 1)
    if b == "jupe":
        im = peau_im(w, h, c)
        ch = relief(tissu(w, h, c.get("collant", "#f5efe2"), seed, 2), seed, "jambe", .35)
        z = 0 if c.get("collant") else int(h * .52)
        im.paste(ch.crop((0, z, w, h)), (0, z))
        if z:
            bord_cote(im, z, z + int(h * .05), "#f5efe2")
        return chaussure(im, face, c, seed)
    im = matiere(w, h, cb, seed, c.get("tex_b", "jean" if b == "jean" else "toile"))
    d = ImageDraw.Draw(im)
    fil = "#d9a45a" if b == "jean" else rgbhex(cb, .66)
    if face == "front":
        d.arc([-w * .45, -h * .13, w * .42, h * .14], 0, 95, rgb(cb, .55), 6)
        d.arc([-w * .45, -h * .15, w * .39, h * .125], 0, 95, rgb(fil), 3)
    if face in ("left", "right"):
        d.line([(w * .5, 0), (w * .5, h)], rgb(cb, .6), 5)
        couture(d, [(w * .5 + 8, 0), (w * .5 + 8, h * .85)], fil, 1)
        if c.get("bande_cote"):
            for x in (.36, .56):
                d.rectangle([w * x, 0, w * (x + .09), h], fill=rgb("#ffffff"))
    if face == "back":
        poche(im, w * .24, h * .1, w * .76, h * .33, rgbhex(cb, 1.05), False)
        d = ImageDraw.Draw(im)
        couture(d, [(w * .28, h * .12), (w * .72, h * .12)], fil, 1)
    if b == "cargo" and face in ("front", "left", "right"):
        x0, x1 = (.2, .8) if face != "front" else (.12, .62)
        poche(im, w * x0, h * .34, w * x1, h * .62, rgbhex(cb, 1.04))
        d = ImageDraw.Draw(im)
    if c.get("taches_p"):
        r = random.Random(seed)
        for _ in range(16):
            x, y, q = r.uniform(0, w), r.uniform(h * .1, h * .8), r.uniform(3, 9)
            d.ellipse([x - q, y - q, x + q, y + q], fill=rgb(r.choice(("#f3c64b", "#f08a6c", "#f7f1e3", "#8fd0c8"))))
    im = relief(im, seed + ord(face[0]), "jambe", .6 if b == "pantalon" and c["haut"] == "costume" else 1.)
    if c.get("revers_p"):
        d = ImageDraw.Draw(im)
        d.rectangle([0, h * .74, w, h * .84], fill=rgb(cb, 1.5))
        ombre(im, lambda e: e.line([(0, h * .74), (w, h * .74)], 255, 9), .5, 4)
    else:
        couture(ImageDraw.Draw(im), [(0, h * .805), (w, h * .805)], fil, 1)
    return chaussure(im, face, c, seed)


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
              "angry": (66, 58, 23), "furious": (68, 56, 18), "sus": (64, 38, 23), "evil": (62, 42, 20), "peek": (62, 66, 24), "blank": (60, 66, 9), "sourire": (74, 80, 11)}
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
            d.ellipse(P(x - 24, y - 54, x + 24, y + 50), fill=noir)
            d.ellipse(P(x - 13, y - 39, x + 4, y - 17), fill=(255, 255, 255, 235))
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
    elif expr == "sourire":                             # le sourire du monstre : beaucoup trop large, plein de dents
        m = Image.new("L", im.size, 0)
        haut = [(512 + x, my - 62 + 92 * (1 - (x / 262) ** 2)) for x in range(-262, 263, 6)]
        basl = [(512 + x, my - 62 + 214 * (1 - (x / 262) ** 2)) for x in range(262, -263, -6)]
        ImageDraw.Draw(m).polygon(P(*[q for p in haut + basl for q in p]), fill=255)
        q = Image.new("RGBA", im.size, (246, 240, 226, 255))
        e = ImageDraw.Draw(q)
        for x in range(-240, 241, 40):
            e.line(P(512 + x, my - 80, 512 + x * .93, my + 170), fill=(70, 40, 44), width=6 * S)
        mil = [(512 + x, my - 62 + 153 * (1 - (x / 262) ** 2)) for x in range(-262, 263, 6)]
        e.line(P(*[v for p in mil for v in p]), fill=(70, 40, 44), width=7 * S)
        im.paste(q, (0, 0), m)
        trait(haut, 13)
        trait(basl, 13)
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
        arc(512, my - 84, 118, 104, 24, 156, 19)
    if c.get("barbe") == "naissante":
        r = random.Random(3)
        for _ in range(420):
            x, y = r.uniform(190, 834), r.uniform(610, 900)
            if abs(x - 512) < 100 and y < 700 or y < 610 + (322 - abs(x - 512)) * .22:
                continue
            d.ellipse(P(x - 4, y - 4, x + 4, y + 4), fill=(50, 30, 24, 105))
    return im.resize((1024, 1024), L)


EXPR = "angry blank blushing cry dizzy evil furious grin happy joy love neutral pain peek sad scream shock sleep smug sob sourire sus talk teary terror worried".split()


# ------------------------------------------------------------------ assemblage

PARTS = {"Torso": ((2, 2, 1), (0, 0, 0), (0, 0, 0), None, torse), "Left Arm": ((.99, 1.99, .99), (-1.5, 0, 0), (-1, .5, 0), "Torso", bras), "Right Arm": ((.99, 1.99, .99), (1.5, 0, 0), (1, .5, 0), "Torso", bras),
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
        ims[f] = contour(peindre(f, w, h))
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
        g = bloc(size, .05, 4, uvmap=uv)
        parts[pn] = dict(center=center, pivot=pivot, parent=parent, texture=t, **g.dict())

    # la tête : entre cylindre et cube
    def uvt(p, s, t):
        return (.5 - p[0] * .52, .555 - (p[1] + .02) * .52) if p[2] < 0 else (.02, .02)
    g = Geo()
    tour_rond(g, profil(TY, .34, 6), TX / 2, TZ / 2, 2.9, 40, uvt)
    parts["Head"] = dict(center=[0, 1.58, 0], pivot=[0, 1, 0], parent="Torso", texture="face.png", color=[q / 255 for q in rgb(c["peau"])], **g.dict())
    visage("neutral", c).save(os.path.join(out, "face.png"))
    for e in EXPR:
        visage(e, c).save(os.path.join(out, "faces", e + ".png"))

    if c.get("manteau"):                               # long manteau : descend sur les jambes, ouvert devant
        L2 = c["manteau"]
        ev = lambda p: (p[0] * (1 + .05 * (L2 / 2 - p[1])), p[1], p[2] * (1 + .1 * (L2 / 2 - p[1])))
        piece("manteau", "Torso", (2.06, L2, 1.1), .06, (0, -.78 - L2 / 2, 0), lambda f, w, h: relief(matiere(w, h, c["c1"], seed, c.get("tex", "toile")), seed, "jambe", .7), taper=ev,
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
        g = bloc((1.5, .34, .5), .16, 5, (0, .98, .42))
        for q in (bloc((1.0, .8, .3), .14, 5, (0, .7, .6)),):
            g.add(q.v, q.n, q.u, q.f)
        ajoute("capuche", "Torso", g, rgbhex(c["c1"], .92))
    elif c["haut"] in ("pull", "salopette", "tablier") and not c.get("chemise"):
        ajoute("col", "Torso", bloc((1.0, .14, .92), .06, 5, (0, 1.0, 0)), rgbhex(c["c1"], .86))
    elif c["haut"] == "ouvert":
        ajoute("col", "Torso", bloc((1.05, .16, .9), .07, 5, (0, 1.0, .08)), rgbhex(c.get("c_col", c["c1"]), .95))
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
        g = Geo()
        CH.coiffer(g, c["cheveux"], rng)
        CH.image_cheveux(os.path.join(out, "acc_cheveux.png"), rgb(c["cheveux_c"]), seed, rgb(c["pointes"]) if c.get("pointes") else None)
        acc.append(dict(id=1, name="cheveux", part="Head", texture="acc_cheveux.png", tint=[1, 1, 1], **g.dict()))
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
            meche(g, [(s * .02, -.02, -hz - .03), (s * .2, .03, -hz - .05), (s * .34, -.14, -hz - .01)], .06, .04, .5)
            meche(g, [(s * .35, -.1, -hz - .01), (s * .37, -.45, -hz - .02), (s * .16, -.5, -hz - .02)], .055, .09, .5)
        q = bloc((.6, .22, .12), .055, 5, (0, -.49, -hz - .01))
        g.add(q.v, q.n, [[.5, .5]] * len(q.v), q.f)
        ajoute("barbe", "Head", g, a["barbe"], True)
    if "lunettes" in a:
        g = Geo()
        for s in (-1, 1):
            anneau(g, (s * .23, .15, -hz - .055), .175, .022)
            meche(g, [(s * .4, .17, -hz - .04), (s * .66, .18, -hz + .08), (s * .68, .15, -.05)], .024, .024, 1, 8, 6)
        meche(g, [(-.06, .17, -hz - .06), (0, .2, -hz - .07), (.06, .17, -hz - .06)], .021, .021, 1, 6, 6, up=(0, 1, 0))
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
        g, g2 = Geo(), Geo()
        for s in (-1, 1):
            q = bloc((.34, .46, .2), .08, 5, (s * .62, .82, -.6))
            g.add(q.v, q.n, q.u, q.f)
            for q in (bloc((.4, .52, .14), .06, 5, (s * .62, .82, -.52)), bloc((.12, .24, .04), .015, 3, (s * .62, .82, -.71))):
                g2.add(q.v, q.n, q.u, q.f)
        ajoute("casque", "Torso", g, a["casque"])
        ajoute("mousses", "Torso", g2, "#2e3138")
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
        g = Geo()
        tour_rond(g, [(0, .80), (.4, .785), (.7, .72), (.88, .6), (.97, .42), (1, .25), (1, .1), (1, -.05), (1, -.2), (1, -.35), (1.0, -.5), (.97, -.62), (.9, -.7)], .76, .78, 2.6, 56, c=(0, 0, .04),
                  garde=lambda p: not (p[2] < -.3 and abs(p[0]) < .5 and -.5 < p[1] < .45))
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
        g = Geo()
        tour_rond(g, [(0, .98), (.35, .965), (.65, .9), (.86, .78), (.97, .6), (1, .42), (1, .3)], .8, .82, 2.4, 36, c=(0, 0, .03))
        ajoute("bonnet", "Head", g, a["bonnet"])
        im = Image.new("RGB", (900, 60), rgb(a["bonnet"], .95))
        bord_cote(im, 0, 60, a["bonnet"], 14)
        g = Geo()
        tour_rond(g, [(.96, .5), (1.03, .49), (1.05, .4), (1.05, .28), (1.02, .22), (.96, .21)], .81, .83, 2.4, 40, lambda p, s, t: (s, t), (0, 0, .03))
        ajoute("revers_bonnet", "Head", g, None, im=im)
    if "bandeau" in a:
        im = Image.new("RGB", (256, 128), rgb(a["bandeau"]))
        d = ImageDraw.Draw(im)
        r = random.Random(8)
        for _ in range(30):
            x, y = r.uniform(0, 256), r.uniform(0, 128)
            d.ellipse([x - 15, y - 9, x + 15, y + 9], fill=rgb(r.choice(("#8a4a9a", "#f0c04a", "#e8efe0", "#4a7fc0"))))
        g = Geo()
        tour_rond(g, [(.96, .56), (1, .55), (1.03, .43), (1.0, .3), (.96, .29)], .755, .765, 2.5, 40, lambda p, s, t: (s, t), (0, 0, .03))
        for s in (-1, 1):
            meche(g, [(0, .4, -hz - .16), (s * .16, .72, -hz - .2), (s * .34, .62, -hz - .12)], .11, .1, .5, up=(0, 0, -1))
        ajoute("bandeau", "Head", g, None, im=im)
    if "chouchou" in a:
        g = Geo()
        anneau(g, (0, .62, hz - .02), .2, .1, "z")
        ajoute("chouchou", "Head", g, a["chouchou"])
    if "montre" in a:
        for pn in ("Right Arm",):
            ajoute("bracelet", pn, bloc((1.04, .11, 1.04), .04, 5, (0, -.72, 0)), a["montre"])
            ajoute("cadran", pn, bloc((.26, .22, .08), .04, 4, (.0, -.72, -.54)), "#f4f4f4")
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
