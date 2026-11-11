"""Microsoft Rocketbox avatar (MIT) to a web GLB: bake the FBX transforms (centimetres, rotated armature) into metres and Y up, give the mesh PBR materials from the
converted WebP textures, keep only the shape keys that are used (the 52 ARKit shapes and the 15 visemes), export skin and morph targets. The FBX and the textures are only read.
Run headless from the repository root:

    blender --background --factory-startup --python tools/avatar/convert_rocketbox.py -- <Female_Adult_03_facial.fbx> <folder with the web textures> <out.glb>

The textures folder holds body_color.webp, head_color.webp, body_normal.webp, head_normal.webp, opacity_color.webp (see docs/AVATAR_ROCKETBOX.md).
tools/avatar/make_vrm.py then adds the VRM 1.0 humanoid and expression extensions to the GLB."""

import sys
from pathlib import Path

import bpy

KEEP_PREFIXES = ("AK_", "AA_VI_")  # ARKit 52 and the 15 visemes; everything else (FACS, SR_, HB_) is dropped to keep the file small


def main() -> None:
    args = sys.argv[sys.argv.index("--") + 1 :]
    if len(args) != 3:
        raise SystemExit("usage: convert_rocketbox.py <facial.fbx> <textures dir> <out.glb>")
    src, tex, dst = Path(args[0]).resolve(), Path(args[1]).resolve(), Path(args[2]).resolve()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(src))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if len(meshes) != 1:
        raise SystemExit(f"expected one mesh, found {len(meshes)}")
    mesh = meshes[0]
    for a in list(bpy.data.actions):  # the file carries a one frame action; animation is not wanted
        bpy.data.actions.remove(a)
    if arm.animation_data:
        arm.animation_data_clear()

    # 1. bake the object transforms (the armature has scale 0.01 and a 90 degree turn; the mesh is a child of it)
    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mesh.parent = arm
    mesh.matrix_parent_inverse = arm.matrix_world.inverted()
    for m in mesh.modifiers:
        if m.type == "ARMATURE":
            m.object = arm

    # 2. shape keys: keep Basis and the used groups
    keys = mesh.data.shape_keys
    removed = 0
    if keys:
        for kb in list(keys.key_blocks)[1:]:
            if not kb.name.startswith(KEEP_PREFIXES):
                mesh.shape_key_remove(kb)
                removed += 1
    print("SHAPEKEYS kept", len(mesh.data.shape_keys.key_blocks) - 1 if mesh.data.shape_keys else 0, "removed", removed)

    # 3. materials: PBR from the web textures (the FBX points at the original TGA files, which are not used)
    def tex_node(nt, name, srgb):
        n = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(str(tex / name))
        img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        n.image = img
        return n

    def build(mat, color, normal, alpha, rough):
        mat.use_nodes = True
        nt = mat.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = 0.0
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        c = tex_node(nt, color, True)
        nt.links.new(c.outputs["Color"], bsdf.inputs["Base Color"])
        if alpha:
            nt.links.new(c.outputs["Alpha"], bsdf.inputs["Alpha"])
            try:
                mat.surface_render_method = "BLENDED"
            except AttributeError:
                mat.blend_method = "BLEND"
        if normal:
            n = tex_node(nt, normal, False)
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nt.links.new(n.outputs["Color"], nm.inputs["Color"])
            nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])

    plan = {"f003_body": ("body_color.webp", "body_normal.webp", False, 0.62), "f003_head": ("head_color.webp", "head_normal.webp", False, 0.5), "f003_opacity": ("opacity_color.webp", None, True, 0.85)}
    seen = []
    for slot in mesh.material_slots:
        base = slot.material.name.split(".")[0]
        seen.append(base)
        c, n, a, r = plan[base]
        build(slot.material, c, n, a, r)
    print("MATERIALS", seen)

    # 4. export
    dst.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(dst), export_format="GLB", use_selection=False, export_skins=True, export_animations=False, export_morph=True, export_morph_normal=False,
        export_morph_tangent=False, export_image_format="WEBP", export_yup=True, export_apply=False, export_cameras=False, export_lights=False,
    )
    print("WROTE", dst, dst.stat().st_size, "bytes")


main()
