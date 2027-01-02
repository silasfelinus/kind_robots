"""Build browser skeleton previews from Quaternius's pinned CC0 Standard ZIP.

Usage: blender -b --factory-startup --python utils/scripts/sampleStudioMotionLibrary.py -- STANDARD_ZIP OUTPUT_JSON
"""
import base64
import hashlib
import json
import math
import struct
import sys
import tempfile
import zipfile
from pathlib import Path

import bpy
from mathutils import Vector

ARCHIVE = "ec0e40d6d78fe9aaad59e322f40865a8675c22f0745e291622e54520391a9217"
BONES = (
    "pelvis", "spine_03", "neck_01", "Head",
    "upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r",
    "thigh_l", "calf_l", "foot_l", "ball_l", "thigh_r", "calf_r", "foot_r", "ball_r",
)
EDGES = ((0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 6), (2, 7), (7, 8),
         (8, 9), (0, 10), (10, 11), (11, 12), (12, 13), (0, 14), (14, 15),
         (15, 16), (16, 17))
VIEW_RIGHT = Vector((math.cos(.5), math.sin(.5), 0))
VIEW_UP = Vector((-math.sin(.5)*.3, math.cos(.5)*.3, .954))
VIEW_SIZE = 192
SAMPLE_RATE = 12


def preview(name, action, armature, scene):
    armature.animation_data.action = action
    start, end = action.frame_range
    fps = scene.render.fps / scene.render.fps_base
    duration = (end - start) / fps
    count = max(1, math.ceil(duration * SAMPLE_RATE) + 1)
    if count > 150:
        raise ValueError("Unexpectedly long clip")
    points = []
    for index in range(count):
        frame = start + (end - start) * index / max(1, count - 1)
        scene.frame_set(math.floor(frame), subframe=frame % 1)
        evaluated = armature.evaluated_get(bpy.context.evaluated_depsgraph_get())
        for bone_name in BONES:
            head = evaluated.matrix_world @ evaluated.pose.bones[bone_name].head
            points.append((head.dot(VIEW_RIGHT), head.dot(VIEW_UP)))
    min_x, min_y = map(min, zip(*points))
    max_x, max_y = map(max, zip(*points))
    center_x, center_y = (min_x + max_x) / 2, (min_y + max_y) / 2
    scale = (VIEW_SIZE - 32) / max(0.75, max_x - min_x, max_y - min_y)
    packed = bytes(
        coord
        for x, y in points
        for coord in (
            round(VIEW_SIZE / 2 + (x - center_x) * scale),
            round(VIEW_SIZE / 2 - (y - center_y) * scale),
        )
    )
    return {
        "name": name,
        "duration": round(duration, 3),
        "frames": count,
        "xy": base64.b64encode(packed).decode("ascii"),
    }


def main():
    path, output = map(Path, sys.argv[sys.argv.index("--") + 1:])
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARCHIVE:
        raise ValueError("Use the exact OpenGameArt Standard archive recorded in the Studio catalog")
    with zipfile.ZipFile(path) as archive, tempfile.TemporaryDirectory() as directory:
        license_key = next(x for x in archive.namelist() if x.endswith("/License.txt"))
        if b"CC0 1.0 Universal" not in archive.read(license_key):
            raise ValueError("Missing CC0 notice")
        source_key = next(x for x in archive.namelist() if x.endswith("/Unreal-Godot/UAL2_Standard.glb"))
        source = archive.read(source_key)
        file = Path(directory) / "source.glb"
        file.write_bytes(source)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(file))
        armature, = [obj for obj in bpy.data.objects if obj.type == "ARMATURE"]
        if len(armature.data.bones) != 65 or len(bpy.data.actions) != 43:
            raise ValueError("Unexpected rig or motion inventory")
        armature.animation_data.use_nla = False
        json_length, json_type = struct.unpack_from("<II", source, 12)
        if json_type != 0x4E4F534A:
            raise ValueError("Unexpected GLB first chunk")
        clip_names = [item["name"] for item in json.loads(source[20:20 + json_length])["animations"]]
        actions = {action.name.removesuffix("_" + armature.name): action for action in bpy.data.actions}
        if set(actions) != set(clip_names):
            raise ValueError("Imported animation IDs differ from the source")
        data = {
            "archiveSha256": ARCHIVE,
            "modelSha256": hashlib.sha256(source).hexdigest(),
            "jointCount": len(armature.data.bones),
            "viewSize": VIEW_SIZE,
            "previewJoints": BONES,
            "edges": EDGES,
            "clips": [preview(name, actions[name], armature, bpy.context.scene) for name in clip_names],
        }
        output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
