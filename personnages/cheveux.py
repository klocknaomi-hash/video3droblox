"""Coiffures en vraies mèches : des rubans fins et pointus qui suivent le crâne, en couches, avec reflets peints."""
import math

import numpy as np
from PIL import Image

RX, RZ, Y0, HAUT = .71, .72, .12, .66          # crâne chevelu : rayons, hauteur de l'équateur, hauteur du dôme
E_ = 2.9                                       # superellipse : entre rond et carré, comme la tête


def _rond(a):
    """Point du contour (a = 0 devant, + vers la droite)."""
    s, c = math.sin(a), -math.cos(a)
    f = (abs(s) ** E_ + abs(c) ** E_) ** (-1 / E_)
    return s * f, c * f


def surf(a, s, off=0., raie=0.):
    """s de 0 (sommet) à 1 (équateur), puis tout droit vers le bas. off = distance au crâne."""
    x, z = _rond(a)
    if s < 1:
        w = max(0., s) * math.pi / 2
        r, y = math.sin(w) ** .78, Y0 + (HAUT + off) * math.cos(w) ** .78
        sh = raie * math.cos(w)
    else:
        r, y, sh = 1., Y0 - (s - 1), 0.
    p = np.array((x * (RX + off) * r + sh, y, z * (RZ + off) * r + .03))
    n = np.array((x * r, max(0., (y - Y0)) / HAUT, z * r))
    return p, n / (np.linalg.norm(n) + 1e-9)


def ruban(g, P, N, w0, rng, plat=.32, vmax=1., pointe=True):
    """Une mèche : section en lentille, large puis effilée. P points, N normales vers l'extérieur."""
    k = len(P) - 1
    c = rng.randrange(8)
    vs, ns, us, fs = [], [], [], []
    for i in range(k + 1):
        t = i / k
        d = P[min(k, i + 1)] - P[max(0, i - 1)]
        d = d / (np.linalg.norm(d) + 1e-9)
        o = N[i] - d * (N[i] @ d)
        o = o / (np.linalg.norm(o) + 1e-9)
        s = np.cross(d, o)
        w = w0 * min(1, .55 + 1.6 * t) * ((1 - max(0, (t - .45) / .55) ** (3 if pointe == 2 else 1.7)) if pointe else 1)
        w = max(w, w0 * .03)
        for q, (a, b, u) in enumerate(((-1, 0, .04), (0, plat, .5), (1, 0, .96), (0, -plat * .6, .5))):
            vs.append(P[i] + s * a * w + o * b * w)
            m = s * a * .75 + o * (1 if b >= 0 else -1) * (.65 if a else 1)
            ns.append(m / np.linalg.norm(m))
            us.append(((c + u) / 8, .02 + .96 * t * vmax))
    for i in range(k):
        for j in range(4):
            a, b = i * 4 + j, i * 4 + (j + 1) % 4
            fs += [(a, a + 4, b + 4), (a, b + 4, b)]
    g.add(vs, ns, us, fs)


def bez(P, k):
    P = [np.array(p, float) for p in P]
    n = len(P) - 1
    return [sum(math.comb(n, j) * (1 - t) ** (n - j) * t ** j * P[j] for j in range(n + 1)) for t in (i / k for i in range(k + 1))]


def calotte(g, y, off=-.005):
    """La base sombre sous les mèches, pour ne jamais voir le crâne."""
    na, vs, ns, us, fs = 40, [], [], [], []
    m = 9
    for i in range(m + 1):
        for j in range(na + 1):
            a = -math.pi + 2 * math.pi * j / na
            bas = 1 + Y0 - np.interp(abs(math.degrees(a)), (0, 35, 60, 90, 140, 180), y)
            if bas < 1:
                bas = 2 / math.pi * math.acos(min(1, max(0, (1 - bas) / HAUT)) ** (1 / .78))
            p, n = surf(a, bas * i / m, off)
            vs.append(p)
            ns.append(n)
            us.append(((j * 3 / na) % 1 * .98 + .01, .93 + .05 * i / m))
    for i in range(m):
        for j in range(na):
            a = i * (na + 1) + j
            fs += [(a, a + na + 1, a + na + 2), (a, a + na + 2, a + 1)]
    g.add(vs, ns, us, fs)


def couches(g, rng, y, n=30, w=.115, nb=3, ep=.045, raie=0., balaie=0., ecarte=0., fouillis=.03, leve=.02, onde=0., freq=2.2, k=9, vfront=1., y_var=.05, sommet=.0, debut=0.):
    """Des couches de mèches du sommet jusqu'à la hauteur y (devant, 35°, tempe 60°, côté 90°, 140°, dos)."""
    X = (0, 35, 60, 90, 140, 180)
    for c in range(nb):
        for i in range(n):
            a0 = -math.pi + 2 * math.pi * (i + .5 * (c % 2) + rng.uniform(-.25, .25)) / n
            dev = max(0., math.cos(a0))                       # 1 devant
            if raie:                                          # la raie : chaque côté part du sien
                cote = 1 if a0 > raie * .9 else -1
            else:
                cote = 1 if a0 >= 0 else -1
            a1 = a0 + balaie * dev + ecarte * cote * dev + rng.gauss(0, fouillis)
            bas = np.interp(min(180, abs(math.degrees(a1))), X, y) + rng.uniform(-y_var, y_var) + .10 * (nb - 1 - c) * 0 + c * .055
            L = 1 + Y0 - bas
            if L < 1:
                L = 2 / math.pi * math.acos(min(1, max(0, (1 - L) / HAUT)) ** (1 / .78))
            s0 = max(debut, rng.uniform(.02, .22) + .05 * c)
            ph, li = rng.uniform(0, 6.28), leve * rng.uniform(.3, 1.6)
            P, N = [], []
            for q in range(k + 1):
                t = q / k
                s = s0 + (L - s0) * t
                a = a0 + (a1 - a0) * t ** 1.3 + onde * math.sin(freq * 6.28 * t + ph) * .5 * t
                o = .015 + ep * c + li * t ** 2.5 + sommet * math.sin(min(1, s) * math.pi) + onde * .55 * math.cos(freq * 6.28 * t + ph) * t
                p, m = surf(a, s, max(.012, o), raie)
                P.append(p)
                N.append(m)
            ruban(g, P, N, w * rng.uniform(.75, 1.2), rng, vmax=vfront if dev > .6 else 1.)


def boucles(g, rng, n=130, y=(.33, .28, .1, -.05, -.25, -.3), r=.075, L=.3, w=.07, tours=1.2, k=9, gonfle=0., haut=0.):
    """Des boucles en tire-bouchon plantées partout."""
    i = 0
    essais = 0
    while i < n and essais < 9000:
        essais += 1
        u = rng.random()
        a = rng.uniform(-math.pi, math.pi)
        s = u ** .62 * 1.75
        bas = np.interp(abs(math.degrees(a)), (0, 35, 60, 90, 140, 180), y)
        p, m = surf(a, s, .0)
        if p[1] < bas:
            continue
        i += 1
        dehors = m * (.35 + gonfle) + np.array((0, .35 * m[1] + haut, 0))
        chute = np.array((m[0] * .35, -.75 if m[1] < .8 else -.15, m[2] * .35)) + np.array([rng.uniform(-.45, .45) for _ in range(3)])
        if m[2] < -.5:
            chute[1] = max(chute[1], -.28)                    # jamais sur les yeux
        t1 = np.cross(m, (rng.uniform(-1, 1), 1.3, rng.uniform(-1, 1)))
        t1 /= np.linalg.norm(t1) + 1e-9
        sens, ph, l, rr = rng.choice((-1, 1)), rng.uniform(0, 6.28), L * rng.uniform(.75, 1.25), r * rng.uniform(.8, 1.25)
        P, N = [], []
        for q in range(k + 1):
            t = q / k
            axe = p + dehors * l * (1 - (1 - t) ** 2) + chute * l * t * t
            th = ph + sens * t * tours * 6.28
            e = m * math.cos(th) + t1 * math.sin(th)
            P.append(axe + e * rr * min(1, .3 + 2 * t))
            N.append(e)
        ruban(g, P, N, w * rng.uniform(.8, 1.2), rng, .5, 1., 2)


def bun(g, rng, c, r, n=15, w=.085):
    c = np.array(c, float)
    for i in range(n):
        ph = i / n * 6.28
        P, N = [], []
        for q in range(9):
            t = q / 8
            b = .25 + t * 2.75
            a = ph + t * 2.4
            e = np.array((math.sin(b) * math.cos(a), -math.cos(b), math.sin(b) * math.sin(a)))
            P.append(c + e * r)
            N.append(e)
        ruban(g, P, N, w * r / .27, rng, .5, .7, False)
    bulle(g, c, r * .97)


def bulle(g, c, r, n=7, v=.95):
    vs, ns, us, fs = [], [], [], []
    m = n * 2
    for i in range(n + 1):
        for j in range(m + 1):
            a, b = math.pi * i / n, 2 * math.pi * j / m
            d = np.array((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
            vs.append(np.array(c) + d * r)
            ns.append(d)
            us.append((j / m * .9 + .05, v))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            fs += [(a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1)]
    g.add(vs, ns, us, fs)


def tresse(g, rng, P, w, pas=.085):
    """Une vraie natte : des brins qui se croisent en chevrons le long de la courbe."""
    P = bez(P, 24)
    L = sum(np.linalg.norm(P[i + 1] - P[i]) for i in range(24))
    n = max(4, int(L / pas))
    at = lambda t: P[min(24, max(0, int(round(t * 24))))] if False else np.array([np.interp(t * 24, range(25), [p[q] for p in P]) for q in range(3)])
    for i in range(n):
        t, t2 = i / n, min(1, (i + 1.7) / n)
        a, b = at(t), at(t2)
        d = (b - a) / (np.linalg.norm(b - a) + 1e-9)
        o = np.array((a[0], 0, a[2]))
        o /= np.linalg.norm(o) + 1e-9
        o = o - d * (o @ d)
        o /= np.linalg.norm(o) + 1e-9
        s = np.cross(d, o)
        q = w * (1 - .35 * t)
        for z in (-1, 1):
            m = (a + b) / 2
            ruban(g, [a + s * z * q * .95 + o * q * .1, m + s * z * q * .75 + o * q * .75, b - s * z * q * .15 + o * q * .35], [o + s * z * .7, o + s * z * .3, o], q * .85, rng, .75, .6, False)
            ruban(g, [a + s * z * q * .95 - o * q * .1, m + s * z * q * .75 - o * q * .75, b - s * z * q * .15 - o * q * .35], [-o + s * z * .7, -o + s * z * .3, -o], q * .85, rng, .75, .6, False)


def gerbe(g, rng, P, n, r, w, k=11, onde=0.):
    """Un faisceau de mèches le long d'une courbe (queue de cheval, couettes)."""
    B = bez(P, k)
    for i in range(n):
        a, q = i / n * 6.28 + rng.uniform(-.2, .2), rng.uniform(.65, 1.1)
        o = np.array((math.cos(a), .15, math.sin(a)))
        fin = rng.uniform(.82, 1.)
        Q, N = [], []
        for j in range(k + 1):
            t = j / k * fin
            p = np.array([np.interp(t * k, range(k + 1), [b[z] for b in B]) for z in range(3)])
            e = r * q * (.35 + 1.1 * math.sin(min(1, t * 1.25) * 2.2) * .8)
            Q.append(p + o * e + np.array((math.sin(t * 9 + i), 0, math.cos(t * 9 + i))) * onde * t)
            N.append(o)
        ruban(g, Q, N, w * rng.uniform(.85, 1.2), rng, .5)


def coiffer(g, style, rng):
    C, D = lambda **k: couches(g, rng, **k), lambda y: calotte(g, y)
    if style == "deux_chignons":                              # Naya : tiré, deux chignons nattés, deux nattes
        D((.38, .33, .15, -.05, -.4, -.5))
        for s in (-1, 1):
            c = np.array((s * .5, .86, .06))
            for i in range(17):                               # cheveux tirés vers chaque chignon
                a = s * math.pi * (i + .5) / 17
                x = (.4, .33, .12, -.05, -.38, -.48)
                y = np.interp(math.degrees(abs(a)), (0, 35, 60, 90, 140, 180), x)
                p0, n0 = surf(a, 1.0, .02)
                p0[1] = y
                if y > Y0:
                    p0, n0 = surf(a, 2 / math.pi * math.acos(min(1, (y - Y0) / HAUT) ** (1 / .78)), .02)
                m0, m1 = surf(a * .8 + s * .3, .62, .05)
                ruban(g, bez([p0, m0 + (m0 - p0) * .25, c + np.array((0, -.12, 0))], 7), [n0, n0, m1, m1, m1, m1, m1, m1], .1, rng, .3, .8, False)
            bun(g, rng, c, .3, 18, .1)
            tresse(g, rng, [(s * .5, .42, -.56), (s * .68, .2, -.66), (s * .62, -.3, -.66), (s * .56, -.98, -.62)], .07)
    elif style == "vague":                                    # Soren, Téo, Enzo : mèche balayée sur le côté
        y = (.24, .2, .06, -.12, -.36, -.42)
        D((.34, .3, .12, -.05, -.36, -.42))
        C(y=y, n=28, w=.12, nb=3, balaie=.55, fouillis=.07, leve=.09, ep=.05, y_var=.06, sommet=.05)
        for i in range(12):                                   # la grande vague devant
            q = i / 11
            P = [(-.3 + .1 * q, .62, -.42 + .5 * q), (-.1, 1.06 - .12 * q, -.72 + .5 * q), (.42, .92 - .1 * q, -.86 + .5 * q), (.7 + .05 * (i % 3), .34 + .12 * (i % 2), -.62 + .42 * q)]
            ruban(g, bez(P, 9), [np.array((.1, .9, -.7))] * 5 + [np.array((.6, .5, -.6))] * 5, .13, rng, .4)
    elif style == "longues_tresses":                          # Imani
        D((.4, .35, .15, -.05, -.4, -.5))
        C(y=(.36, .3, .12, -.05, -.4, -.5), n=26, w=.085, nb=1, fouillis=.01, y_var=.01, leve=0)
        for i in range(19):
            a = math.radians(-172 + i * 344 / 18)
            if abs(math.degrees(a)) < 34:
                continue
            p, _ = surf(a, .55, .03)
            q, _ = surf(a, 1.0, .06)
            b = -1.0 if abs(a) < 1.1 else -1.45
            tresse(g, rng, [p, q + (0, .12, 0), (q[0] * 1.02, -.4, q[2] * 1.02), (q[0] * 1.02, b, q[2] * 1.03)], .072)
        for s in (-1, 1):
            for i in range(6):
                p0, n0 = surf(s * (.12 + .16 * i), .05, .05, 0)
                p1, n1 = surf(s * (.3 + .24 * i), .8, .05)
                pm, nm = surf(s * (.2 + .2 * i), .42, .09)
                ruban(g, [p0, pm, p1], [n0, nm, n1], .1, rng, .4, .8, False)
    elif style == "boucles_souples":                          # Jules, Félix, Noor, Sam
        D((.36, .32, .14, -.04, -.3, -.36))
        C(y=(.36, .3, .1, -.08, -.32, -.38), n=34, w=.085, nb=2, onde=.16, freq=1.3, fouillis=.12, leve=.12, ep=.05, k=10, y_var=.05)
        for i in range(150):                                  # boucles souples en C, qui partent du crâne et s'enroulent
            a, s = rng.uniform(-math.pi, math.pi), rng.uniform(.1, 1) ** .6 * 1.35
            p, m = surf(a, s, .03)
            bas = np.interp(abs(math.degrees(a)), (0, 35, 60, 90, 140, 180), (.44, .38, .16, 0, -.2, -.26))
            if p[1] < bas:
                continue
            d = np.array((m[0] * .5 + rng.uniform(-.8, .8), -.55 if m[1] < .85 else rng.uniform(-.3, .3), m[2] * .5 + rng.uniform(-.8, .8)))
            d = d - m * (d @ m)
            d /= np.linalg.norm(d) + 1e-9
            r = rng.uniform(.085, .135)
            P, N = [], []
            for q in range(12):
                t = q / 11
                th = -.5 + t * 4.3                            # presque un tour, rayon qui diminue
                rr = r * (1 - .42 * t)
                o = d * (math.sin(th) * rr + .13 * t + r * .5) + m * (r * .62 - math.cos(th) * rr * .8 + .015)
                P.append(p + o)
                N.append(m * -math.cos(th) + d * math.sin(th))
            ruban(g, P, N, rng.uniform(.06, .088), rng, .28, 1., 2)
    elif style == "afro_haut":                                # Bea
        D((.36, .32, .14, -.04, -.3, -.36))
        boucles(g, rng, 270, (.52, .5, .42, .1, -.25, -.3), .07, .36, .075, 1.5, 9, .55, .3)
    elif style == "twists":                                   # Malik
        D((.42, .38, .2, .06, -.25, -.32))
        boucles(g, rng, 190, (.46, .44, .42, .42, .3, .2), .036, .25, .062, 1.6, 7, .3, .3)
    elif style == "carre_frange":                             # Mina, Cass : carré lisse
        D((.3, .25, -.1, -.45, -.5, -.5))
        C(y=(.19, .17, -.3, -.68, -.7, -.7), n=34, w=.1, nb=3, fouillis=.012, leve=.03, ep=.035, y_var=.022, vfront=.55)
    elif style == "ras":                                      # Omar
        calotte(g, (.4, .37, .18, .06, -.2, -.28), .0)
    elif style == "chignon_doux":                             # Alma
        D((.38, .33, .14, -.05, -.38, -.45))
        c = np.array((0, .86, .12))
        for i in range(34):
            a = -math.pi + 2 * math.pi * (i + .5) / 34
            y = np.interp(abs(math.degrees(a)), (0, 35, 60, 90, 140, 180), (.36, .3, .1, -.08, -.38, -.45)) + rng.uniform(-.02, .02)
            s = 1 + Y0 - y if y < Y0 else 2 / math.pi * math.acos(min(1, (y - Y0) / HAUT) ** (1 / .78))
            pts = [surf(a + .25 * t, s * (1 - t) + .12 * t, .03 + .13 * math.sin(t * math.pi)) for t in (j / 8 for j in range(9))]
            ruban(g, [p for p, _ in pts], [n for _, n in pts], .115, rng, .35, .9, False)
        bun(g, rng, c, .27, 16, .1)
        for s in (-1, 1):
            ruban(g, bez([(s * .55, .4, -.5), (s * .74, .15, -.6), (s * .66, -.25, -.52)], 7), [np.array((s, 0, -.6))] * 8, .05, rng)
    elif style == "couronne":                                 # Célia
        D((.38, .33, .14, -.05, -.38, -.45))
        C(y=(.34, .28, .1, -.05, -.38, -.45), n=30, w=.1, nb=2, ecarte=.35, raie=.02, fouillis=.02, y_var=.02, leve=0)
        for z0 in (-1, 1):
            Pts = [surf(z0 * math.radians(d), .74 if d < 90 else .9, .1)[0] for d in (4, 40, 75, 110, 145, 178)]
            for a, b in zip(Pts, Pts[1:]):
                tresse(g, rng, [a, (a + b) / 2 * np.array((1.04, 1, 1.04)), b], .13, .13)
        for s in (-1, 1):
            ruban(g, bez([(s * .5, .4, -.52), (s * .74, .1, -.62), (s * .62, -.4, -.5)], 8), [np.array((s, 0, -.6))] * 9, .055, rng)
    elif style == "arriere":                                  # Victor, Dario : coiffé en arrière
        D((.38, .34, .16, -.03, -.3, -.36))
        C(y=(.4, .3, .1, -.08, -.32, -.38), n=30, w=.1, nb=2, fouillis=.04, y_var=.03, leve=.03)
        for r in range(3):
            for i in range(12):
                x = -.56 + 1.12 * (i + .5 * (r % 2)) / 12
                h = 1.0 - .55 * x * x + rng.uniform(-.03, .05) - .05 * r
                ruban(g, bez([(x * .95, .38 + .14 * r, -.6 + .17 * r), (x * 1.05 + .05, h + .1, -.72 + .2 * r), (x * 1.05 + .08, h, .1), (x * .95 + .06, .35, .74)], 10), [np.array((x * .6, 1, -.6))] * 4 + [np.array((x * .6, 1, .4))] * 7, .1, rng, .4)
    elif style == "vague_mi":                                 # Hana : mi-long ondulé, sur le côté
        D((.34, .3, 0, -.3, -.45, -.48))
        C(y=(.27, .1, -.3, -.62, -.7, -.72), n=28, w=.135, nb=3, raie=.22, ecarte=.75, onde=.13, freq=1.2, fouillis=.06, leve=.14, ep=.05)
    elif style == "pixie":                                    # Liv : court, effilé
        D((.34, .3, .1, -.1, -.4, -.46))
        C(y=(.22, .15, -.05, -.22, -.42, -.5), n=34, w=.095, nb=3, balaie=-.6, fouillis=.08, leve=.08, ep=.045, y_var=.07, sommet=.04)
    elif style == "boucles_longues":                          # Rosa
        D((.36, .3, 0, -.4, -.5, -.5))
        C(y=(.33, .05, -.45, -.8, -.85, -.85), n=27, w=.13, nb=3, ecarte=.7, raie=.03, onde=.24, freq=1.7, fouillis=.07, leve=.16, ep=.055, k=12)
    elif style == "roux_bonnet":                              # Pip
        D((.3, .25, .05, -.15, -.4, -.45))
        C(y=(.2, .12, -.12, -.26, -.42, -.48), n=30, w=.11, nb=2, balaie=.35, fouillis=.09, leve=.12, y_var=.07, debut=.72, ep=.02)
    elif style == "queue_haute":                              # Aya
        D((.36, .3, .12, -.05, -.38, -.45))
        c = np.array((0, .62, .56))
        for i in range(34):
            a = -math.pi + 2 * math.pi * (i + .5) / 34
            y = np.interp(abs(math.degrees(a)), (0, 35, 60, 90, 140, 180), (.38, .32, .1, -.08, -.36, -.42))
            s = 1 + Y0 - y if y < Y0 else 2 / math.pi * math.acos(min(1, (y - Y0) / HAUT) ** (1 / .78))
            p, n = surf(a, s, .025)
            m, n2 = surf(a + (math.pi * (1 if a > 0 else -1) - a) * .45, .55, .06)
            ruban(g, bez([p, m * 1.06, c], 7), [n] * 3 + [n2] * 5, .1, rng, .35, .85, False)
        gerbe(g, rng, [c, (.1, 1.25, 1.0), (.35, .6, 1.25), (.3, -.55, 1.0), (.25, -1.0, .9)], 22, .2, .11, 11, .03)
        for s in (-1, 1):
            for z in range(2):
                ruban(g, bez([(s * (.4 + .1 * z), .46, -.58), (s * .76, .15, -.64), (s * (.66 + .04 * z), -.42 + .12 * z, -.54)], 8), [np.array((s, 0, -.7))] * 9, .055, rng)
        C(y=(.2, .16, .1, .3, .5, .5), n=22, w=.075, nb=1, fouillis=.04, y_var=.04, vfront=.8)


def image_cheveux(nom, col, seed, pointe=None, teinte=None):
    """8 colonnes de mèches : fines stries, reflet en bande, racines et pointes plus sombres."""
    r = np.random.default_rng(seed)
    n = 512
    c = np.array(col, np.float32)
    x = np.arange(n)
    s1 = np.convolve(r.random(n + 8), np.ones(3) / 3, "same")[4:-4]
    s2 = np.convolve(r.random(n + 40), np.ones(13) / 13, "same")[20:-20]
    st = (s1 - s1.mean()) * .42 + (s2 - s2.mean()) * 1.5
    y = np.linspace(0, 1, n)[:, None]
    jit = np.convolve(r.random(n + 10), np.ones(5) / 5, "same")[5:-5] * .16
    band = np.exp(-(((y - .24 - jit[None, :]) / .10) ** 2)) * .42 + np.exp(-(((y - .62 - jit[None, :]) / .08) ** 2)) * .16
    k = (.84 if c.mean() < 60 else 1.06) + st[None, :] * (1 + .6 * np.sin(y * 9 + x[None, :] * .02)) + band - .22 * np.exp(-((y / .07) ** 2)) - .14 * np.clip((y - .75) / .25, 0, 1)
    u = (x % 64) / 64
    k = k * (1 - .34 * np.exp(-((np.minimum(u, 1 - u) / .10) ** 2)))[None, :]
    k = k * np.repeat(r.uniform(.86, 1.1, 8), 64)[None, :]
    k[int(n * .92):] = .50 + st[None, :] * .4                       # la base sous les mèches
    lum = c.mean()
    if lum > 150:                                                   # blonds et blancs : jamais ternes
        k = np.where(np.arange(n)[:, None] < n * .92, .80 + (k - .72) * .62, k + .15)
    neutre = c.max() - c.min() < 14
    teint = np.array((1., 1., 1.)) if neutre else c / c.max()                # reflets de la couleur des cheveux
    a = c[None, None, :] * k[..., None] + np.clip(k - 1, 0, 1)[..., None] * (28 if lum < 60 else 70) * teint
    if lum >= 60 and c[0] > c[2] + 12:                              # cheveux clairs : ombres chaudes
        o = np.clip(1 - k, 0, 1)[..., None]
        a = a * (1 - o * np.array((-.12, .12, .45)))
    if lum < 60 and neutre:                                                    # cheveux noirs : reflets froids visibles
        a = a + np.clip(k - .72, 0, 1)[..., None] * np.array((16, 17, 26))
    if pointe is not None:
        q = np.clip((y - .56) / .2, 0, 1)[..., None]
        q = np.where(y[..., None] > .92, 0, q)
        a = a * (1 - q) + np.array(pointe, np.float32) * k[..., None] * q
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(nom)
