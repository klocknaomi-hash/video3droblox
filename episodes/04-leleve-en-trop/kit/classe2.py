"""classe2 : la deuxième classe de « L'élève en trop » (même plan que classe, autres couleurs)."""
import importlib


def build(rng, lk):
    try:
        c = importlib.import_module("classe")
    except ImportError:
        import os
        import sys
        sys.path.append(os.path.dirname(os.path.abspath(__file__)))
        c = importlib.import_module("classe")
    return c.build(rng, lk, autre=True)
