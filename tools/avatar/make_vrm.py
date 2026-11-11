"""Turn the Rocketbox GLB made by convert_rocketbox.py into a VRM 1.0 file: adds the VRMC_vrm extension (metadata, humanoid bone map, expressions) to the glTF JSON.
Standard library only; the input GLB is only read.  usage: python tools/avatar/make_vrm.py <in.glb> <out.vrm>

Humanoid: Biped bone names to VRM bones (the thumb Finger0, Finger01, Finger02 is metacarpal, proximal, distal; Finger1/11/12 and so on are proximal, intermediate, distal).
Expressions: blink, blinkLeft, blinkRight from the ARKit eye blink shapes, aa, ih, ou, ee, oh from the Rocketbox visemes. There are deliberately NO happy, sad, angry or
surprised expressions: this project does not fake grammatical or emotional faces; the avatar shows a neutral face and blinks.
"""
import json
import struct
import sys
from pathlib import Path

LICENSE_URL = "https://vrm.dev/licenses/1.0/"  # VRM 1.0 requires this exact value; the real licence of the model is named in otherLicenseUrl
MIT_URL = "https://opensource.org/licenses/MIT"


def humanoid_map() -> dict[str, str]:
    m = {"hips": "Bip01 Pelvis", "spine": "Bip01 Spine", "chest": "Bip01 Spine1", "upperChest": "Bip01 Spine2", "neck": "Bip01 Neck", "head": "Bip01 Head",
         "leftEye": "Bip01 LEye", "rightEye": "Bip01 REye", "jaw": "Bip01 MJaw"}
    fingers = {"thumb": ("Finger0", "Finger01", "Finger02", ("Metacarpal", "Proximal", "Distal")),
               "index": ("Finger1", "Finger11", "Finger12", ("Proximal", "Intermediate", "Distal")),
               "middle": ("Finger2", "Finger21", "Finger22", ("Proximal", "Intermediate", "Distal")),
               "ring": ("Finger3", "Finger31", "Finger32", ("Proximal", "Intermediate", "Distal")),
               "little": ("Finger4", "Finger41", "Finger42", ("Proximal", "Intermediate", "Distal"))}
    for side, s, low in (("L", "L", "left"), ("R", "R", "right")):
        m[f"{low}Shoulder"] = f"Bip01 {s} Clavicle"
        m[f"{low}UpperArm"] = f"Bip01 {s} UpperArm"
        m[f"{low}LowerArm"] = f"Bip01 {s} Forearm"
        m[f"{low}Hand"] = f"Bip01 {s} Hand"
        m[f"{low}UpperLeg"] = f"Bip01 {s} Thigh"
        m[f"{low}LowerLeg"] = f"Bip01 {s} Calf"
        m[f"{low}Foot"] = f"Bip01 {s} Foot"
        m[f"{low}Toes"] = f"Bip01 {s} Toe0"
        for name, (a, b, c, parts) in fingers.items():
            for bone, part in zip((a, b, c), parts):
                m[f"{low}{name.capitalize()}{part}"] = f"Bip01 {s} {bone}"
    return m


EXPRESSIONS = {
    "blink": ["AK_09_EyeBlinkLeft", "AK_10_EyeBlinkRight"], "blinkLeft": ["AK_09_EyeBlinkLeft"], "blinkRight": ["AK_10_EyeBlinkRight"],
    "aa": ["AA_VI_10_aa"], "ih": ["AA_VI_12_I"], "ou": ["AA_VI_14_U"], "ee": ["AA_VI_11_E"], "oh": ["AA_VI_13_O"],
}


def main() -> None:
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    data = src.read_bytes()
    magic, version, _ = struct.unpack("<4sII", data[:12])
    assert magic == b"glTF" and version == 2
    jlen, jtype = struct.unpack("<I4s", data[12:20])
    assert jtype == b"JSON"
    j = json.loads(data[20 : 20 + jlen])
    rest = data[20 + jlen :]  # the binary chunk, kept as is
    index = {n.get("name"): i for i, n in enumerate(j["nodes"])}
    bones = {}
    for vrm_name, node_name in humanoid_map().items():
        if node_name not in index:
            if vrm_name in ("jaw", "upperChest"):
                continue
            raise SystemExit(f"bone {node_name!r} for {vrm_name} is not a node of the GLB")
        bones[vrm_name] = {"node": index[node_name]}
    mesh_nodes = [i for i, n in enumerate(j["nodes"]) if "mesh" in n]
    assert len(mesh_nodes) == 1, "one skinned mesh node expected"
    mnode = mesh_nodes[0]
    names = j["meshes"][j["nodes"][mnode]["mesh"]]["extras"]["targetNames"]
    preset = {}
    for expr, targets in EXPRESSIONS.items():
        preset[expr] = {"morphTargetBinds": [{"node": mnode, "index": names.index(t), "weight": 1.0} for t in targets]}
    j["extensionsUsed"] = sorted(set(j.get("extensionsUsed", [])) | {"VRMC_vrm"})
    j.setdefault("extensions", {})["VRMC_vrm"] = {
        "specVersion": "1.0",
        "meta": {
            "name": "Rocketbox Female_Adult_03 (converted for SignBridge)", "version": "1",
            "authors": ["Microsoft Rocketbox library contributors"],
            "copyrightInformation": "Copyright (c) 2020 Microsoft. MIT License; the licence text must stay with copies of this file.",
            "references": ["https://github.com/microsoft/Microsoft-Rocketbox", "https://doi.org/10.3389/frvir.2020.561558"],
            "licenseUrl": LICENSE_URL, "otherLicenseUrl": MIT_URL, "avatarPermission": "everyone", "allowExcessivelyViolentUsage": False, "allowExcessivelySexualUsage": False,
            "commercialUsage": "corporation", "allowPoliticalOrReligiousUsage": False, "allowAntisocialOrHateUsage": False, "creditNotation": "required",
            "allowRedistribution": True, "modification": "allowModificationRedistribution",
        },
        "humanoid": {"humanBones": bones},
        "expressions": {"preset": preset},
    }
    body = json.dumps(j, separators=(",", ":")).encode("utf-8")
    body += b" " * ((4 - len(body) % 4) % 4)
    out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(body) + len(rest)) + struct.pack("<I4s", len(body), b"JSON") + body + rest
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(out)
    print(f"wrote {dst} ({len(out)} bytes): {len(bones)} humanoid bones, expressions {sorted(preset)}")


if __name__ == "__main__":
    main()
