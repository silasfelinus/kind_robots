"""Build clothed adult studio bases and starter gear as GLB files.

The meshes are original, fully clothed, adult-proportioned studio figures.
They are not anatomy models. Run with:

  blender --background --python scripts/adult-studio/build_bases.py
"""

from __future__ import annotations

import math
import os
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "holodeck" / "sets" / "adult-studio"


def reset() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.unit_settings.system = "METRIC"


def mat(name: str, color: tuple[float, float, float], rough: float = 0.55):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    principled = material.node_tree.nodes["Principled BSDF"]
    principled.inputs["Base Color"].default_value = (*color, 1)
    principled.inputs["Roughness"].default_value = rough
    return material


def assign(obj, material) -> None:
    obj.data.materials.clear()
    obj.data.materials.append(material)


def shade(obj) -> None:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.shade_smooth()
    obj.select_set(False)


def mesh_uv_sphere(name, loc, scale, material, segments=24, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    assign(obj, material)
    shade(obj)
    return obj


def fuse(obj, voxel=0.016):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    modifier = obj.modifiers.new("fuse", "REMESH")
    modifier.mode = "VOXEL"
    modifier.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier="fuse")
    shade(obj)
    obj.select_set(False)
    return obj


def mesh_cylinder(name, loc, radius, depth, material, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    assign(obj, material)
    shade(obj)
    return obj


def mesh_cube(name, loc, scale, material):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    assign(obj, material)
    shade(obj)
    return obj


def join(name, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = name
    return joined


def add_bone(arm, name, head, tail, parent=None):
    bone = arm.edit_bones.new(name)
    bone.head = Vector(head)
    bone.tail = Vector(tail)
    if parent:
        bone.parent = arm.edit_bones[parent]
        bone.use_connect = False
    return bone


def build_armature(spec):
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm_obj = bpy.context.active_object
    arm_obj.name = "Armature"
    arm = arm_obj.data
    arm.name = "Armature"
    bpy.ops.armature.select_all(action="SELECT")
    bpy.ops.armature.delete()

    hip_z = spec["hip"]
    shoulder_z = spec["shoulder"]
    head_z = spec["head"]
    arm_x = spec["arm_x"]
    hand_x = spec["hand_x"]
    elbow_x = spec["elbow_x"]
    leg_x = spec["leg_x"]

    add_bone(arm, "Hips", (0, 0, hip_z), (0, 0, hip_z + 0.08))
    add_bone(arm, "Spine02", (0, 0, hip_z + 0.08), (0, 0, hip_z + 0.18), "Hips")
    add_bone(
        arm, "Spine01", (0, 0, hip_z + 0.18), (0, 0, hip_z + 0.30), "Spine02"
    )
    add_bone(arm, "Spine", (0, 0, hip_z + 0.30), (0, 0, shoulder_z), "Spine01")
    add_bone(arm, "neck", (0, 0, shoulder_z), (0, 0, head_z - 0.08), "Spine")
    add_bone(arm, "Head", (0, 0, head_z - 0.08), (0, 0, head_z + 0.10), "neck")
    add_bone(arm, "head_end", (0, 0, head_z + 0.10), (0, 0, head_z + 0.16), "Head")
    add_bone(arm, "headfront", (0, -0.08, head_z), (0, -0.14, head_z), "Head")

    add_bone(arm, "LeftShoulder", (0.04, 0, shoulder_z), (arm_x, 0, shoulder_z), "Spine")
    add_bone(
        arm, "LeftArm", (arm_x, 0, shoulder_z), (elbow_x, 0, shoulder_z - 0.22), "LeftShoulder"
    )
    add_bone(
        arm,
        "LeftForeArm",
        (elbow_x, 0, shoulder_z - 0.22),
        (hand_x, 0, shoulder_z - 0.42),
        "LeftArm",
    )
    add_bone(
        arm,
        "LeftHand",
        (hand_x, 0, shoulder_z - 0.42),
        (hand_x + 0.08, 0, shoulder_z - 0.50),
        "LeftForeArm",
    )
    add_bone(
        arm, "RightShoulder", (-0.04, 0, shoulder_z), (-arm_x, 0, shoulder_z), "Spine"
    )
    add_bone(
        arm,
        "RightArm",
        (-arm_x, 0, shoulder_z),
        (-elbow_x, 0, shoulder_z - 0.22),
        "RightShoulder",
    )
    add_bone(
        arm,
        "RightForeArm",
        (-elbow_x, 0, shoulder_z - 0.22),
        (-hand_x, 0, shoulder_z - 0.42),
        "RightArm",
    )
    add_bone(
        arm,
        "RightHand",
        (-hand_x, 0, shoulder_z - 0.42),
        (-hand_x - 0.08, 0, shoulder_z - 0.50),
        "RightForeArm",
    )

    add_bone(arm, "LeftUpLeg", (leg_x, 0, hip_z), (leg_x, 0, hip_z - 0.42), "Hips")
    add_bone(
        arm, "LeftLeg", (leg_x, 0, hip_z - 0.42), (leg_x, 0, 0.12), "LeftUpLeg"
    )
    add_bone(arm, "LeftFoot", (leg_x, 0, 0.12), (leg_x, -0.10, 0.04), "LeftLeg")
    add_bone(
        arm, "LeftToeBase", (leg_x, -0.10, 0.04), (leg_x, -0.16, 0.03), "LeftFoot"
    )
    add_bone(arm, "RightUpLeg", (-leg_x, 0, hip_z), (-leg_x, 0, hip_z - 0.42), "Hips")
    add_bone(
        arm, "RightLeg", (-leg_x, 0, hip_z - 0.42), (-leg_x, 0, 0.12), "RightUpLeg"
    )
    add_bone(arm, "RightFoot", (-leg_x, 0, 0.12), (-leg_x, -0.10, 0.04), "RightLeg")
    add_bone(
        arm, "RightToeBase", (-leg_x, -0.10, 0.04), (-leg_x, -0.16, 0.03), "RightFoot"
    )

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def skin(obj, arm_obj) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")


def face_image(name: str, skin, lip, brow):
    image = bpy.data.images.new(name, 256, 256)
    pixels = [0.0] * (256 * 256 * 4)
    for y in range(256):
        for x in range(256):
            i = (y * 256 + x) * 4
            pixels[i : i + 3] = skin
            pixels[i + 3] = 1
            dx = (x - 128) / 128
            dy = (y - 128) / 128
            if dx * dx + dy * dy < 0.92:
                pixels[i : i + 3] = skin
            if 92 < x < 112 and 148 < y < 168:
                pixels[i : i + 3] = (0.12, 0.10, 0.14)
            if 144 < x < 164 and 148 < y < 168:
                pixels[i : i + 3] = (0.12, 0.10, 0.14)
            if 88 < x < 116 and 176 < y < 184:
                pixels[i : i + 3] = brow
            if 140 < x < 168 and 176 < y < 184:
                pixels[i : i + 3] = brow
            if 108 < x < 148 and 92 < y < 108:
                pixels[i : i + 3] = lip
    image.pixels = pixels
    image.pack()
    return image


def face_material(name, image):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    principled = nodes["Principled BSDF"]
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    links.new(tex.outputs["Color"], principled.inputs["Base Color"])
    principled.inputs["Roughness"].default_value = 0.48
    return material


def capsule(name, start, end, radius, material):
    start_v = Vector(start)
    end_v = Vector(end)
    direction = end_v - start_v
    length = direction.length
    mid = (start_v + end_v) / 2
    obj = mesh_cylinder(name, mid, radius, max(length, 0.02), material, verts=14)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(rotation=True)
    obj.select_set(False)
    return obj


def build_body(spec, skin_mat, suit_mat, boot_mat, face_mat, hair_mat):
    hip = spec["hip"]
    shoulder = spec["shoulder"]
    head = spec["head"]
    head_r = 0.11
    parts_skin = [
        mesh_uv_sphere("head-mesh", (0, 0, head - 0.02), (head_r, head_r * 0.92, head_r * 1.12), skin_mat, 28, 18),
        mesh_cylinder("neck-mesh", (0, 0, shoulder + 0.04), 0.05, 0.18, skin_mat),
        mesh_uv_sphere("hand-l", (spec["hand_x"] + 0.01, 0, shoulder - 0.48), (0.042, 0.028, 0.055), skin_mat, 12, 8),
        mesh_uv_sphere("hand-r", (-spec["hand_x"] - 0.01, 0, shoulder - 0.48), (0.042, 0.028, 0.055), skin_mat, 12, 8),
    ]
    parts_suit = [
        mesh_cylinder("neck-suit", (0, 0, shoulder + 0.05), 0.058, 0.16, suit_mat),
        mesh_uv_sphere(
            "chest",
            (0, 0, (hip + shoulder) / 2 + 0.02),
            (spec["chest"], spec["depth"], (shoulder - hip) / 2 + 0.06),
            suit_mat,
            24,
            16,
        ),
        mesh_uv_sphere("waist", (0, 0, hip + 0.14), (spec["waist"], spec["depth"] * 0.88, 0.09), suit_mat, 16, 10),
        mesh_uv_sphere("pelvis", (0, 0, hip + 0.01), (spec["hips_r"], spec["depth"] * 0.95, 0.13), suit_mat, 20, 12),
        mesh_uv_sphere("shoulder-l", (spec["arm_x"] - 0.02, 0, shoulder - 0.01), (0.07, 0.06, 0.06), suit_mat, 12, 8),
        mesh_uv_sphere("shoulder-r", (-spec["arm_x"] + 0.02, 0, shoulder - 0.01), (0.07, 0.06, 0.06), suit_mat, 12, 8),
        capsule("arm-l", (spec["arm_x"] - 0.01, 0, shoulder - 0.02), (spec["elbow_x"], 0, shoulder - 0.24), 0.05, suit_mat),
        mesh_uv_sphere("elbow-l", (spec["elbow_x"], 0, shoulder - 0.24), (0.045, 0.045, 0.045), suit_mat, 10, 8),
        capsule("fore-l", (spec["elbow_x"], 0, shoulder - 0.24), (spec["hand_x"], 0, shoulder - 0.46), 0.042, suit_mat),
        capsule("arm-r", (-spec["arm_x"] + 0.01, 0, shoulder - 0.02), (-spec["elbow_x"], 0, shoulder - 0.24), 0.05, suit_mat),
        mesh_uv_sphere("elbow-r", (-spec["elbow_x"], 0, shoulder - 0.24), (0.045, 0.045, 0.045), suit_mat, 10, 8),
        capsule("fore-r", (-spec["elbow_x"], 0, shoulder - 0.24), (-spec["hand_x"], 0, shoulder - 0.46), 0.042, suit_mat),
        capsule("thigh-l", (spec["leg_x"], 0, hip + 0.02), (spec["leg_x"], 0, hip - 0.42), 0.078, suit_mat),
        capsule("thigh-r", (-spec["leg_x"], 0, hip + 0.02), (-spec["leg_x"], 0, hip - 0.42), 0.078, suit_mat),
        mesh_uv_sphere("knee-l", (spec["leg_x"], 0, hip - 0.42), (0.058, 0.058, 0.058), suit_mat, 10, 8),
        mesh_uv_sphere("knee-r", (-spec["leg_x"], 0, hip - 0.42), (0.058, 0.058, 0.058), suit_mat, 10, 8),
        capsule("calf-l", (spec["leg_x"], 0, hip - 0.38), (spec["leg_x"], 0, 0.08), 0.056, suit_mat),
        capsule("calf-r", (-spec["leg_x"], 0, hip - 0.38), (-spec["leg_x"], 0, 0.08), 0.056, suit_mat),
    ]
    if spec["female"]:
        parts_suit.append(mesh_uv_sphere("bust-l", (0.065, -0.075, shoulder - 0.13), (0.068, 0.055, 0.058), suit_mat, 14, 10))
        parts_suit.append(mesh_uv_sphere("bust-r", (-0.065, -0.075, shoulder - 0.13), (0.068, 0.055, 0.058), suit_mat, 14, 10))
    boots = join(
        "boots",
        [
            mesh_cube("boot-l", (spec["leg_x"], -0.035, 0.055), (0.054, 0.105, 0.055), boot_mat),
            mesh_cube("boot-r", (-spec["leg_x"], -0.035, 0.055), (0.054, 0.105, 0.055), boot_mat),
        ],
    )
    body = fuse(join("body", parts_skin), 0.014)
    suit = fuse(join("suit", parts_suit), 0.016)
    face = mesh_uv_sphere("face", (0, -0.012, head - 0.02), (head_r * 1.01, head_r * 0.94, head_r * 1.13), face_mat, 28, 18)
    buzz = mesh_uv_sphere("buzz", (0, 0.01, head + 0.01), (head_r * 1.06, head_r * 1.02, head_r * 0.78), hair_mat, 16, 10)
    shade_mesh = mesh_uv_sphere("shade", (0, -0.09, head + 0.005), (0.07, 0.016, 0.014), mat("lid", spec["lid"]), 10, 6)
    return [body, suit, boots, face, buzz, shade_mesh]


def export_selected(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        export_skins=True,
        export_animations=False,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
    )


def render_preview(path: Path) -> None:
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("preview-cam")
    cam = bpy.data.objects.new("preview-cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (0.7, -3.6, 1.15)
    cam.rotation_euler = (math.radians(78), 0, math.radians(12))
    scene.camera = cam
    light_data = bpy.data.lights.new("preview-key", "SUN")
    light_data.energy = 3
    light = bpy.data.objects.new("preview-key", light_data)
    scene.collection.objects.link(light)
    light.rotation_euler = (math.radians(40), math.radians(15), math.radians(20))
    scene.render.resolution_x = 512
    scene.render.resolution_y = 768
    scene.render.filepath = str(path)
    scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)


def build_base(kind: str, spec) -> None:
    reset()
    skin_mat = mat("skin", spec["skin"], 0.5)
    suit_mat = mat("suit", spec["suit"], 0.42)
    boot_mat = mat("boots", spec["boots"], 0.4)
    hair_mat = mat("hair", spec["hair"], 0.6)
    image = face_image(f"{kind}-face", spec["skin"], spec["lip"], spec["brow"])
    face_mat = face_material("face", image)
    arm = build_armature(spec)
    meshes = build_body(spec, skin_mat, suit_mat, boot_mat, face_mat, hair_mat)
    for mesh in meshes:
        skin(mesh, arm)
    bpy.ops.object.select_all(action="SELECT")
    preview_dir = Path("/tmp/adult-studio-preview")
    preview_dir.mkdir(parents=True, exist_ok=True)
    render_preview(preview_dir / f"{kind}.png")
    export_selected(OUT / f"{kind}-base.glb")


def parent_keep(obj, bone_name, arm_obj):
    obj.parent = arm_obj
    obj.parent_type = "BONE"
    obj.parent_bone = bone_name


def build_gear() -> None:
    pieces = {
        "jacket": lambda cloth, dark, metal, glass: join(
            "jacket",
            [
                mesh_uv_sphere("jacket-body", (0, 0, 1.28), (0.24, 0.16, 0.26), cloth),
                mesh_cylinder("jacket-l", (0.26, 0, 1.20), 0.06, 0.30, cloth, rot=(0, math.radians(32), 0)),
                mesh_cylinder("jacket-r", (-0.26, 0, 1.20), 0.06, 0.30, cloth, rot=(0, math.radians(-32), 0)),
            ],
        ),
        "tunic": lambda cloth, dark, metal, glass: mesh_uv_sphere(
            "tunic", (0, 0, 1.22), (0.22, 0.14, 0.30), cloth
        ),
        "trousers": lambda cloth, dark, metal, glass: join(
            "trousers",
            [
                mesh_cylinder("trouser-l", (0.09, 0, 0.62), 0.08, 0.70, dark),
                mesh_cylinder("trouser-r", (-0.09, 0, 0.62), 0.08, 0.70, dark),
            ],
        ),
        "skirt": lambda cloth, dark, metal, glass: mesh_cylinder(
            "skirt", (0, 0, 0.86), 0.21, 0.30, cloth, verts=20
        ),
        "shoes": lambda cloth, dark, metal, glass: join(
            "shoes",
            [
                mesh_cube("shoe-l", (0.09, -0.04, 0.05), (0.05, 0.10, 0.04), dark),
                mesh_cube("shoe-r", (-0.09, -0.04, 0.05), (0.05, 0.10, 0.04), dark),
            ],
        ),
        "boots": lambda cloth, dark, metal, glass: join(
            "boots-gear",
            [
                mesh_cube("bootg-l", (0.09, -0.03, 0.10), (0.055, 0.11, 0.10), dark),
                mesh_cube("bootg-r", (-0.09, -0.03, 0.10), (0.055, 0.11, 0.10), dark),
            ],
        ),
        "beret": lambda cloth, dark, metal, glass: mesh_uv_sphere(
            "beret", (0.03, 0, 1.70), (0.12, 0.12, 0.04), cloth, 16, 8
        ),
        "top-hat": lambda cloth, dark, metal, glass: join(
            "top-hat",
            [
                mesh_cylinder("hat-brim", (0, 0, 1.66), 0.14, 0.02, dark),
                mesh_cylinder("hat-crown", (0, 0, 1.78), 0.09, 0.22, dark),
            ],
        ),
        "glasses": lambda cloth, dark, metal, glass: join(
            "glasses",
            [
                mesh_cylinder("lens-l", (0.035, -0.11, 1.58), 0.028, 0.012, glass, rot=(math.radians(90), 0, 0), verts=12),
                mesh_cylinder("lens-r", (-0.035, -0.11, 1.58), 0.028, 0.012, glass, rot=(math.radians(90), 0, 0), verts=12),
                mesh_cube("bridge", (0, -0.11, 1.58), (0.012, 0.006, 0.006), metal),
            ],
        ),
        "gloves": lambda cloth, dark, metal, glass: join(
            "gloves",
            [
                mesh_uv_sphere("glove-l", (0.43, 0, 0.92), (0.05, 0.035, 0.07), dark, 12, 8),
                mesh_uv_sphere("glove-r", (-0.43, 0, 0.92), (0.05, 0.035, 0.07), dark, 12, 8),
            ],
        ),
    }
    for name, factory in pieces.items():
        reset()
        cloth = mat("gear-cloth", (0.22, 0.28, 0.46), 0.5)
        dark = mat("gear-dark", (0.12, 0.12, 0.14), 0.45)
        metal = mat("gear-metal", (0.72, 0.62, 0.28), 0.3)
        glass = mat("gear-glass", (0.55, 0.7, 0.82), 0.15)
        factory(cloth, dark, metal, glass)
        bpy.ops.object.select_all(action="SELECT")
        export_selected(OUT / "gear" / f"{name}.glb")


FEMALE = {
    "female": True,
    "hip": 0.96,
    "shoulder": 1.40,
    "head": 1.58,
    "arm_x": 0.16,
    "elbow_x": 0.30,
    "hand_x": 0.40,
    "leg_x": 0.09,
    "chest": 0.16,
    "waist": 0.12,
    "hips_r": 0.17,
    "depth": 0.11,
    "head_scale": (1.0, 0.92, 1.12),
    "skin": (0.86, 0.64, 0.48),
    "suit": (0.28, 0.18, 0.42),
    "boots": (0.16, 0.12, 0.18),
    "hair": (0.10, 0.08, 0.09),
    "lip": (0.55, 0.22, 0.28),
    "brow": (0.18, 0.10, 0.10),
    "lid": (0.42, 0.28, 0.48),
}

MALE = {
    "female": False,
    "hip": 1.02,
    "shoulder": 1.50,
    "head": 1.70,
    "arm_x": 0.19,
    "elbow_x": 0.34,
    "hand_x": 0.46,
    "leg_x": 0.10,
    "chest": 0.20,
    "waist": 0.145,
    "hips_r": 0.155,
    "depth": 0.12,
    "head_scale": (1.02, 0.94, 1.14),
    "skin": (0.72, 0.52, 0.38),
    "suit": (0.16, 0.28, 0.34),
    "boots": (0.12, 0.12, 0.14),
    "hair": (0.12, 0.09, 0.07),
    "lip": (0.48, 0.28, 0.24),
    "brow": (0.16, 0.10, 0.08),
    "lid": (0.38, 0.28, 0.24),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "gear").mkdir(parents=True, exist_ok=True)
    build_base("female", FEMALE)
    build_base("male", MALE)
    build_gear()
    print(f"Wrote adult studio assets to {OUT}")


if __name__ == "__main__":
    main()
