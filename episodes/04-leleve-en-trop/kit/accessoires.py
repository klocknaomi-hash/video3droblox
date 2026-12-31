"""Accessoires de l'épisode 04, insérés dans bounce/render/proplib.py par tools/kit_installer_ep04.py."""


def manteau(k):
    """Un manteau gris tenu à la main (épisode 04)."""
    k.box((1.5, 0.5, 2.0), (0, 0, 1.0), "#64748b", rough=0.95, bevel=0.15)
    for x in (-0.95, 0.95):
        k.box((0.5, 0.5, 1.7), (x, 0, 1.1), "#556377", rot=(0, 12 if x < 0 else -12, 0), rough=0.95, bevel=0.12)
    k.box((0.9, 0.7, 0.4), (0, 0, 2.05), "#e8dcc6", rough=1.0, bevel=0.15)
    for z in (0.5, 1.0, 1.5):
        k.box((0.16, 0.56, 0.16), (0, 0, z), "#f8c537", rough=0.4, bevel=0.03)


def vomi(k):
    """Une flaque verte de dessin animé (épisode 04)."""
    for x, y, r, h in ((0, 0, 1.1, 0.08), (0.9, 0.4, 0.75, 0.09), (-0.9, 0.3, 0.7, 0.07), (0.2, -0.8, 0.6, 0.06), (-0.5, 0.9, 0.5, 0.05)):
        k.cyl(r, h, (x, y, h / 2 + 0.01), "#9bd13c", rough=0.15, bevel=0.0, sides=22)
    for x, y in ((0.3, 0.1), (-0.5, -0.1), (0.9, 0.5), (0.0, -0.7)):
        k.box((0.22, 0.22, 0.14), (x, y, 0.13), "#f08a24", rot=(0, 0, 30), rough=0.6, bevel=0.04)


