"""Remet le travail de l'épisode 04 dans un Story Kit fraîchement dézippé (le kit lui-même n'est pas dans le dépôt).

    python3 tools/kit_installer_ep04.py story-kit

Ajoute : la salle de classe, les places assises, nos personnages (personnages/), le mode RAPIDE (ombres allégées, pour machine sans carte graphique)
et le clip « eleve_en_trop_complet ». Rendu ensuite, depuis le dossier du kit :
    RAPIDE=1 python3 bounce/tools/story_render.py bounce/clips/eleve_en_trop_complet --res 1080x1920 --samples 4 --quality preview --jobs 2
Sous Linux, avant un long rendu : sysctl -w vm.max_map_count=4000000 (sinon Blender plante après une dizaine d'images).
"""
import os
import shutil
import subprocess
import sys

K = sys.argv[1]
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "episodes", "04-leleve-en-trop", "kit")


def patch(path, marker, edits):
    p = os.path.join(K, path)
    s = open(p, encoding="utf8").read()
    if marker in s:
        return
    for old, new in edits:
        if s.count(old) != 1:
            sys.exit("%s : passage introuvable, version du kit différente ?" % path)
        s = s.replace(old, new)
    open(p, "w", encoding="utf8").write(s)


for f in ("classe.py", "classe.json", "classe2.py", "classe2.json"):
    shutil.copy(os.path.join(D, f), os.path.join(K, "bounce/render/setlib", f))
seat = '    "map_room": {"chair": (0.0, -6.4, 0.0, 1.6)},\n'
patch("bounce/core/propinfo.py", '"classe"', [(seat, seat + '''    "classe": dict({"p%d" % i: ((-9.6, -4.4, 4.4, 9.6)[i % 4], 6.0 - (i // 4) * 4.7, 0.0, 1.58) for i in range(24)},
                   trop=(0.0, -21.6, 0.0, 1.58)),
''')])
patch("bounce/render/blender_render.py", "RAPIDE", [
    ('final = QUALITY == "final"\n', 'RAPIDE = bool(os.environ.get("RAPIDE"))\nfinal = QUALITY == "final" and not RAPIDE\n'),
    ("os.makedirs(outdir, exist_ok=True)\nscene.render.filepath", """if RAPIDE:
    ee.shadow_resolution_scale = 0.1
    for _o in scene.objects:
        if _o.type == "LIGHT":
            _o.data.shadow_maximum_resolution = 0.1
os.makedirs(outdir, exist_ok=True)
scene.render.filepath""")])
patch("bounce/render/blender_render.py", "nos personnages", [
    ("def face_image(fname):\n    if fname not in face_imgs:\n        p = os.path.join(FACES, ", """def face_image(fname, orig=None):
    d = os.path.join(os.path.dirname(bpy.path.abspath(orig.filepath)), "faces") if orig else ""   # nos personnages ont leurs visages
    if not os.path.isdir(d):
        d = FACES
    if (d, fname) not in face_imgs:
        p = os.path.join(d, """),
    ("        face_imgs[fname] = bpy", "        face_imgs[d, fname] = bpy"),
    ("    return face_imgs[fname]", "    return face_imgs[d, fname]"),
    ("(face_image(fn) if fn else None) or orig", "(face_image(fn, orig) if fn else None) or orig")])
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "personnages", "creer.py"), K], check=True)
acc = open(os.path.join(D, "accessoires.py"), encoding="utf8").read()
patch("bounce/render/proplib.py", "def manteau", [("def puddle(k):", acc[acc.index("def manteau"):] + "def puddle(k):"),
                                                  ('    "statue_broken puddle ', '    "manteau vomi statue_broken puddle ')])
patch("bounce/core/propinfo.py", "classe2", [("SWING_SEATS = (", 'SEATS["classe2"] = SEATS["classe"]\nSWING_SEATS = ('),
      ('    "milk_carton":', '    "manteau":      dict(size=(1.8, 0.7, 2.3), hand=True),\n    "vomi":         dict(size=(3.6, 3.0, 0.15)),\n    "milk_carton":')])
patch("bounce/render/sets.py", "classe_froide", [('LOOKS["room"] = dict(', 'LOOKS["classe_froide"] = dict(LOOKS["hall_night"], sat=0.95, ambient=dict(color="#8f9ab8", strength=0.75))   # épisode 04\nLOOKS["room"] = dict(')])
c = os.path.join(K, "bounce/clips/eleve_en_trop_complet")
os.makedirs(os.path.join(c, "audio"), exist_ok=True)
for f in ("plan.json", "script.txt", "timings.json"):
    shutil.copy(os.path.join(D, "complet", f), c)
for f in ("vo.wav", "vo_raw.wav"):
    shutil.copy(os.path.join(D, "complet", "vo.wav"), os.path.join(c, "audio", f))
open(os.path.join(c, "story.py"), "w", encoding="utf8").write("""import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
import plan_story  # noqa: E402
FPS, SEGMENTS, frames_of, build = plan_story.load(os.path.dirname(os.path.abspath(__file__)))
""")
print("prêt :", c)
