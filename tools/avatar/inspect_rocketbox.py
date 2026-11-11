"""Headless Blender, read only: bone hierarchy (names, parents, head positions in metres) and shape keys of a Rocketbox FBX.
usage: blender --background --factory-startup --python tools/avatar/inspect_rocketbox.py -- <file.fbx>"""
import sys

import bpy

path = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=path)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
print("BONECOUNT", len(arm.data.bones), "scale", tuple(arm.scale))
for b in arm.data.bones:
    h = arm.matrix_world @ b.head_local
    print("B|%s|%s|%.3f,%.3f,%.3f" % (b.name, b.parent.name if b.parent else "-", h.x, h.y, h.z))
for o in bpy.data.objects:
    if o.type == "MESH" and o.data.shape_keys:
        keys = [k.name for k in o.data.shape_keys.key_blocks]
        print("SHAPEKEYS", len(keys))
        for k in keys:
            print("K|" + k)
