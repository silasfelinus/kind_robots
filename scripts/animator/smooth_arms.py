"""Make copies of the studio figures whose skin stays smooth under raised arms.

On the originals, skin near the armpit and under the arm follows the chest, hips
and arm in uneven shares, so raising an arm pulls it into webs. Each copy evens
out how much of that skin follows the arm. It picks the shares that stretch the
surface least over a set of arm poses. Only the skin weights under and around
the arms change; the mesh, skeleton, clips, face shapes and textures stay byte
for byte the same. Needs numpy, scipy and pillow. Run with:

  python3 scripts/animator/smooth_arms.py
"""

import io
import json
import struct
from pathlib import Path

import numpy as np
import scipy.sparse as sparse
from PIL import Image
from scipy.optimize import minimize
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

SETS = Path(__file__).resolve().parents[2] / "public" / "holodeck" / "sets"
# The figure, the part that holds the armpits, and thin parts lying on that part.
FIGURES = (
    ("sister-studio/serendipity", "adult-studio/serendipity-smooth-arms", "body", ("tattoo",)),
    ("sister-studio/sabrina", "adult-studio/sabrina-smooth-arms", "body", ("tattoo",)),
    ("adult-studio/female-base-front", "adult-studio/female-base-smooth-arms", "suit", ()),
    ("adult-studio/male-base-front", "adult-studio/male-base-smooth-arms", "suit", ()),
)
TYPES = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
ARM = ("Arm", "ForeArm", "Hand")

# Degrees about the figure's own axes for the left side; the right side mirrors them.
POSES = (
    (1.0, {"Arm": (0, 0, 45)}),
    (1.2, {"Arm": (0, 0, 70)}),
    (1.2, {"Arm": (0, 0, 105)}),
    (1.0, {"Arm": (0, 0, 135)}),
    (0.7, {"Arm": (0, 0, -20)}),
    (1.2, {"Arm": (-80, 0, 0)}),
    (1.0, {"Arm": (-150, 0, 0)}),
    (0.8, {"Arm": (35, 0, 0)}),
    (1.0, {"Arm": (-70, -25, 20), "ForeArm": (-40, -50, 0)}),
    (1.0, {"Arm": (-90, -30, 50), "ForeArm": (0, -60, 0)}),
    (0.8, {"ForeArm": (-90, 0, 0)}),
    (0.8, {"Arm": (0, 0, 60), "ForeArm": (0, -80, 0)}),
    (1.0, {"UpLeg": (-80, 0, 0)}),
)
SMOOTH = 2e-4
KEEP = 2e-5
CLOTH = 30


class Model:
    def __init__(self, source: bytes):
        self.source = source
        length = struct.unpack_from("<I", source, 12)[0]
        self.doc = json.loads(source[20 : 20 + length])
        self.start = 28 + length
        skin = self.doc["skins"][0]
        nodes = self.doc["nodes"]
        self.joints = [nodes[index]["name"] for index in skin["joints"]]
        binds = self.read(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
        self.heads = np.linalg.inv(binds.astype(float))[:, :3, 3]
        place = {index: at for at, index in enumerate(skin["joints"])}
        self.parents = [-1] * len(place)
        for index, node in enumerate(nodes):
            for child in node.get("children", ()):
                if child in place:
                    self.parents[place[child]] = place.get(index, -1)
        self.order = sorted(range(len(place)), key=self.depth)

    def depth(self, joint: int) -> int:
        return 0 if joint < 0 else 1 + self.depth(self.parents[joint])

    def offset(self, index: int) -> int:
        accessor = self.doc["accessors"][index]
        view = self.doc["bufferViews"][accessor["bufferView"]]
        if "byteStride" in view:
            raise ValueError("Interleaved model data is not supported")
        return self.start + view.get("byteOffset", 0) + accessor.get("byteOffset", 0)

    def read(self, index: int) -> np.ndarray:
        accessor = self.doc["accessors"][index]
        width = WIDTHS[accessor["type"]]
        kind = TYPES[accessor["componentType"]]
        values = np.frombuffer(
            self.source, kind, accessor["count"] * width, self.offset(index)
        )
        return values.reshape(accessor["count"], width)

    def part(self, name: str) -> dict:
        node = next(node for node in self.doc["nodes"] if node.get("name") == name)
        (primitive,) = self.doc["meshes"][node["mesh"]]["primitives"]
        attributes = primitive["attributes"]
        if self.doc["accessors"][attributes["WEIGHTS_0"]]["componentType"] != 5126:
            raise ValueError("Packed skin weights are not supported")
        points = self.read(attributes["POSITION"]).astype(float)
        shares = np.zeros((len(points), len(self.joints)))
        np.add.at(
            shares,
            (np.arange(len(points))[:, None], self.read(attributes["JOINTS_0"]).astype(int)),
            self.read(attributes["WEIGHTS_0"]).astype(float),
        )
        return {
            "points": points,
            "shares": shares,
            "triangles": self.read(primitive["indices"]).astype(int).reshape(-1, 3),
            "attributes": attributes,
            "cloth": self.cloth(primitive),
        }

    def cloth(self, primitive: dict) -> np.ndarray:
        """Points that the sisters' skin picture paints as undershirt, not skin."""
        doc = self.doc
        look = doc["materials"][primitive["material"]]["pbrMetallicRoughness"]
        if "baseColorTexture" not in look:
            return np.zeros(doc["accessors"][primitive["attributes"]["POSITION"]]["count"], bool)
        texture = doc["textures"][look["baseColorTexture"]["index"]]
        source = texture.get("extensions", {}).get("EXT_texture_webp", texture)["source"]
        view = doc["bufferViews"][doc["images"][source]["bufferView"]]
        start = self.start + view.get("byteOffset", 0)
        packed = io.BytesIO(self.source[start : start + view["byteLength"]])
        picture = np.asarray(Image.open(packed).convert("RGB")).astype(int)
        high, wide = picture.shape[:2]
        across, down = self.read(primitive["attributes"]["TEXCOORD_0"]).T % 1
        color = picture[(down * high).astype(int) % high, (across * wide).astype(int) % wide]
        return (color[:, 0] < color[:, 2] + 25) | (color.mean(1) < 90)

    def skin_matrices(self, turns: dict) -> np.ndarray:
        """Turns are about the figure's axes, carried along by the parent joint."""
        spun = [np.eye(3)] * len(self.joints)
        moved = self.heads.copy()
        for joint in self.order:
            parent = self.parents[joint]
            if parent >= 0:
                spun[joint] = spun[parent]
                moved[joint] = moved[parent] + spun[parent] @ (self.heads[joint] - self.heads[parent])
            if self.joints[joint] in turns:
                spun[joint] = spun[joint] @ turn(turns[self.joints[joint]])
        return np.array(
            [np.c_[spin, to - spin @ head] for spin, to, head in zip(spun, moved, self.heads)]
        )


def turn(degrees) -> np.ndarray:
    (cx, cy, cz), (sx, sy, sz) = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    about_x = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    about_y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    about_z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return about_x @ about_y @ about_z


def spread(shares: np.ndarray, known: np.ndarray, near) -> np.ndarray:
    """Carry values from the points that have them to neighbours that don't."""
    shares = np.where(known[:, None], shares, 0)
    while True:
        seen = near @ known.astype(float)
        fresh = ~known & (seen > 0)
        if not fresh.any():
            return shares
        shares[fresh] = (near @ shares)[fresh] / seen[fresh, None]
        known = known | fresh


def smooth_side(model: Model, part: dict, side: str) -> None:
    sign = 1 if side == "Left" else -1
    key = np.c_[np.round(part["points"], 5), np.round(part["shares"], 3)]
    _, first, same = np.unique(key, axis=0, return_index=True, return_inverse=True)
    same = same.ravel()
    points, shares = part["points"][first], part["shares"][first]
    corners = same[part["triangles"]]
    edges = np.sort(np.r_[corners[:, [0, 1]], corners[:, [1, 2]], corners[:, [2, 0]]], 1)
    edges = np.unique(edges[edges[:, 0] != edges[:, 1]], axis=0)
    count = len(points)
    a, b = edges.T
    near = sparse.coo_matrix(
        (np.ones(2 * len(edges)), (np.r_[a, b], np.r_[b, a])), (count, count)
    ).tocsr()

    arm = [model.joints.index(side + name) for name in ARM]
    rest = [joint for joint in range(len(model.joints)) if joint not in arm]
    before = shares[:, arm].sum(1)
    trunk = shares[:, rest].copy()
    if part["cloth"].any():
        # The sisters' arms hang beside hips that are another part of the figure,
        # yet they partly follow the legs.
        legs = [at for at, joint in enumerate(rest) if "Leg" in model.joints[joint]]
        trunk[np.ix_(before > 0.02, legs)] = 0
    held = trunk.sum(1)
    with np.errstate(invalid="ignore", divide="ignore"):
        on_arm = spread(shares[:, arm] / before[:, None], before > 0.02, near)
        on_rest = spread(trunk / held[:, None], held > 0.02, near)

    shoulder, elbow = model.heads[arm[0]], model.heads[arm[1]]
    along = (points - shoulder) @ (elbow - shoulder) / ((elbow - shoulder) ** 2).sum()
    height = points[:, 1] - shoulder[1]
    mixed = (before > 0.02) & (before < 0.98)
    for _ in range(3):
        mixed = mixed | (near @ mixed.astype(float) > 0)
    free = (
        (sign * points[:, 0] > 0.3 * sign * shoulder[0])
        & (height < 0.12)
        & (((along < 1) & (height > -0.45)) | mixed)
        & (on_arm.sum(1) > 0.5)
        & (on_rest.sum(1) > 0.5)
    )
    # The undershirt stays on the body. Lone dark points are shaded skin.
    cloth = part["cloth"][first]
    inside = sparse.diags(cloth.astype(float))
    _, patch = connected_components(inside @ near @ inside, directed=False)
    cloth &= np.bincount(patch)[patch] > 20
    # The top of the shoulder and arm never follows the arm less than before.
    top = np.array([-(elbow - shoulder)[1] * sign, (elbow - shoulder)[0] * sign, 0])
    above = ((points - shoulder) @ top > 0) & ~cloth
    chosen = np.flatnonzero(free)
    touched = free[a] | free[b]
    a, b = a[touched], b[touched]
    length = np.maximum(np.linalg.norm(points[a] - points[b], axis=1), 1e-4)
    weight = 1 / length / len(length)

    flat = np.c_[points, np.ones(count)]
    poses = []
    for importance, angles in POSES:
        matrices = model.skin_matrices(
            {
                other + name: (x, y * flip, z * flip)
                for other, flip in (("Left", 1), ("Right", -1))
                for name, (x, y, z) in angles.items()
            }
        )
        placed = np.einsum("jab,vb->vja", matrices, flat)
        with_rest = np.einsum("vj,vja->va", on_rest, placed[:, rest])
        with_arm = np.einsum("vj,vja->va", on_arm, placed[:, arm])
        poses.append((importance, with_rest, with_arm - with_rest))

    def stretch(values):
        share = before.copy()
        share[chosen] = values
        slope = np.zeros(count)
        gap = share[a] - share[b]
        drift = share - before
        total = SMOOTH * (weight * gap * gap).sum() + KEEP * (drift * drift).mean()
        total += CLOTH * (share[cloth] ** 2).sum() / count
        pull = 2 * SMOOTH * weight * gap
        slope += np.bincount(a, pull, count) - np.bincount(b, pull, count) + 2 * KEEP * drift / count
        slope += 2 * CLOTH * cloth * share / count
        for importance, base, reach in poses:
            at = base + share[:, None] * reach
            line = at[a] - at[b]
            now = np.linalg.norm(line, axis=1) + 1e-12
            change = now - length
            total += importance * (weight * change * change).sum()
            force = (2 * importance * weight * change / now)[:, None] * line
            slope += np.bincount(a, (force * reach[a]).sum(1), count)
            slope -= np.bincount(b, (force * reach[b]).sum(1), count)
        return total * 1e3, slope[chosen] * 1e3

    found = minimize(
        stretch,
        before[chosen],
        jac=True,
        method="L-BFGS-B",
        bounds=[(min(before[at], 1) if above[at] else 0, 1) for at in chosen],
        options={"maxiter": 800, "maxfun": 1200},
    )
    after = before.copy()
    after[chosen] = found.x
    moved = np.abs(after - before) > 1e-3
    mixed_again = np.zeros_like(shares)
    mixed_again[:, rest] = on_rest * (1 - after)[:, None]
    mixed_again[:, arm] = on_arm * after[:, None]
    result = np.where(moved[:, None], mixed_again, shares)
    part["shares"] = result[same]


def strongest(shares: np.ndarray):
    """The four strongest joints of each point, as glTF stores them."""
    joints = np.argsort(-shares, axis=1, kind="stable")[:, :4]
    weights = np.take_along_axis(shares, joints, 1)
    weights = (weights / weights.sum(1, keepdims=True)).astype(np.float32)
    return np.where(weights > 0, joints, 0), weights


def smooth_arms(source: bytes, name: str, laid_on: tuple) -> bytes:
    model = Model(source)
    parts = {key: model.part(key) for key in (name, *laid_on)}
    original = {key: part["shares"] for key, part in parts.items()}
    body = parts[name]
    for side in ("Left", "Right"):
        smooth_side(model, body, side)
    places = cKDTree(body["points"])
    for key in laid_on:
        apart, nearest = places.query(parts[key]["points"], k=4)
        pull = 1 / np.maximum(apart, 1e-5)
        pull /= pull.sum(1, keepdims=True)
        parts[key]["shares"] = np.einsum("vk,vkj->vj", pull, body["shares"][nearest])
    copy = bytearray(source)
    for key, part in parts.items():
        changed = np.abs(part["shares"] - original[key]).max(1) > 1e-3
        for attribute, values in zip(("JOINTS_0", "WEIGHTS_0"), strongest(part["shares"])):
            index = part["attributes"][attribute]
            stored = model.read(index).copy()
            stored[changed] = values[changed]
            start = model.offset(index)
            copy[start : start + stored.nbytes] = stored.tobytes()
    return bytes(copy)


def main() -> None:
    for source, target, name, laid_on in FIGURES:
        smoothed = smooth_arms((SETS / f"{source}.glb").read_bytes(), name, laid_on)
        (SETS / f"{target}.glb").write_bytes(smoothed)
        print(f"Wrote {target}.glb")


if __name__ == "__main__":
    main()
