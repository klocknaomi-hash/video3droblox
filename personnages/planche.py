"""Image de la palette, dans le moteur du kit : blender -b --python planche.py -- <kit> <sortie.png> <colonnes> nom nom ... """
import math, os, sys
import bpy
A = sys.argv[sys.argv.index("--") + 1:]
kit, out, col, noms = A[0], A[1], int(A[2]), A[3:]
sys.path.insert(0, os.path.join(kit, "blender"))
import rbx_import
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.eevee.taa_render_samples = 16
sc.view_settings.view_transform = "Standard"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.86, .88, .95, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .62
lig = -(-len(noms) // col)
face = os.environ.get("FACE")
for i, n in enumerate(noms):
    r = rbx_import.import_avatar(os.path.join(kit, "assets", "avatars_classic", n), n)
    r["root"].location = ((i % col - (col - 1) / 2) * -5.0, 0, (lig - 1 - i // col) * 6.6)
    r["root"].rotation_euler = (0, 0, math.radians(float(os.environ.get("ANGLE", "0"))))
    if face:
        for nd in bpy.data.materials[n + "_head"].node_tree.nodes:
            if nd.type == "TEX_IMAGE":
                nd.image = bpy.data.images.load(os.path.join(kit, "assets", "avatars_classic", n, "faces", face.split(",")[i % len(face.split(","))] + ".png"))
for rot, e in (((50, 0, 155), 2.6), ((60, 0, 215), 1.0)):
    l = bpy.data.lights.new("s", "SUN"); l.energy = e; l.angle = .3
    o = bpy.data.objects.new("s", l); o.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(o)
c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); sc.camera = o
c.type = "ORTHO"; W, H = col * 5.0, lig * 6.6
c.ortho_scale = max(W, H); o.location = (0, 60, H / 2 - .55); o.rotation_euler = (math.radians(90), 0, math.radians(180))
px = int(os.environ.get("PX", "300"))
sc.render.resolution_x, sc.render.resolution_y = int(col * px), int(lig * px * 1.32)
sc.render.filepath = out
sc.render.film_transparent = bool(os.environ.get("TRANSPARENT"))
bpy.ops.render.render(write_still=True)
