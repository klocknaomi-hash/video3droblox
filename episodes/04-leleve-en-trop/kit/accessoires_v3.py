"""Accessoires de la version 3, insérés dans bounce/render/proplib.py par tools/kit_installer_ep04.py."""


def placard(k):
    """Le grand placard de la classe, fermé (épisode 04)."""
    k.box((4.8, 1.7, 7.0), (0, 0, 3.5), "#7b5236", rough=0.7, bevel=0.08)
    for x in (-1.17, 1.17):
        k.box((2.2, 0.16, 6.3), (x, 0.9, 3.55), "#9a6a45", rough=0.6, bevel=0.06)
        for z in (2.0, 5.1):
            k.box((1.6, 0.08, 2.4), (x, 0.99, z), "#875a39", rough=0.6, bevel=0.04)
        k.box((0.16, 0.3, 0.8), (0.32 if x > 0 else -0.32, 1.1, 3.5), "#d8b04a", rough=0.3, bevel=0.05)


def placard_ouvert(k):
    """Le même placard, portes grandes ouvertes, noir dedans (épisode 04)."""
    k.box((4.8, 0.16, 7.0), (0, -0.78, 3.5), "#160f0c", rough=1.0, bevel=0.0)
    for x in (-2.3, 2.3):
        k.box((0.2, 1.7, 7.0), (x, 0, 3.5), "#7b5236", rough=0.7, bevel=0.05)
        s = 1 if x > 0 else -1
        k.box((2.2, 0.16, 6.3), (x + s * 0.75, 1.65, 3.55), "#9a6a45", rot=(0, 0, s * 48), rough=0.6, bevel=0.06)
    k.box((4.8, 1.7, 0.2), (0, 0, 6.9), "#7b5236", rough=0.7, bevel=0.05)
    k.box((4.4, 1.6, 0.12), (0, 0, 0.08), "#2a1c14", rough=0.9, bevel=0.0)


def porte_classe(k):
    """La porte de la classe, charnière à l'origine, le battant part vers +x (épisode 04)."""
    k.box((4.3, 0.24, 7.7), (2.15, 0, 3.9), "#e0603a", rough=0.55, bevel=0.05)
    k.box((1.8, 0.3, 2.2), (2.15, 0, 5.9), "#0d1420", rough=0.2, bevel=0.03)
    k.box((0.9, 0.7, 0.18), (3.7, 0, 4.2), "#8a94a3", rough=0.35, bevel=0.04)


