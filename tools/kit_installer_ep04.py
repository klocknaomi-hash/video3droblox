"""Remet le travail de l'épisode 04 dans un Story Kit fraîchement dézippé (le kit lui-même n'est pas dans le dépôt).

    python3 tools/kit_installer_ep04.py story-kit

Ajoute : la salle de classe, les places assises, le mode RAPIDE (ombres allégées, pour machine sans carte graphique)
et le clip « eleve_en_trop ». Rendu ensuite, depuis le dossier du kit :
    RAPIDE=1 python3 bounce/tools/story_render.py bounce/clips/eleve_en_trop --res 1080x1920 --samples 4 --quality preview --jobs 2
Sous Linux, avant un long rendu : sysctl -w vm.max_map_count=4000000 (sinon Blender plante après une dizaine d'images).
"""
import os
import shutil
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


for f in ("classe.py", "classe.json"):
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
c = os.path.join(K, "bounce/clips/eleve_en_trop")
os.makedirs(os.path.join(c, "audio"), exist_ok=True)
for f in ("plan.json", "script.txt", "timings.json"):
    shutil.copy(os.path.join(D, f), c)
for f in ("vo.wav", "vo_raw.wav"):
    shutil.copy(os.path.join(D, "voix_test.wav"), os.path.join(c, "audio", f))
open(os.path.join(c, "story.py"), "w", encoding="utf8").write("""import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
import plan_story  # noqa: E402
FPS, SEGMENTS, frames_of, build = plan_story.load(os.path.dirname(os.path.abspath(__file__)))
""")
print("prêt :", c)
