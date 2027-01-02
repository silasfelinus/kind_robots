from extras import *
import struct, hashlib, json, os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(
    os.environ.get("CHARACTER_PARTS_OUT", ROOT / "public/holodeck/sets/character-parts")
)
OUT.mkdir(parents=True, exist_ok=True)
SCALE = 0.1
G0 = GROUND
NAMES = SH + FC
EPS = 0.0025


def pack(meshes, id):
    chunks = []
    views = []
    acc = []
    prims = []
    shapes = set()

    def view(b, target=None):
        o = sum(len(c) for c in chunks)
        b = b + b"\0" * (-len(b) % 4)
        chunks.append(b)
        v = dict(buffer=0, byteOffset=o, byteLength=len(b))
        if target:
            v["target"] = target
        views.append(v)
        return len(views) - 1

    def accessor(a, ct, ty, norm=False, target=34962, mm=False, stride=None):
        n = len(a)
        raw = a
        if stride and a.shape[1] * a.itemsize % 4:
            raw = np.zeros((n, stride), a.dtype)
            raw[:, : a.shape[1]] = a
        v = view(raw.tobytes(), target)
        if stride and raw is not a:
            views[v]["byteStride"] = stride * a.itemsize
        d = dict(bufferView=v, componentType=ct, count=n, type=ty)
        if norm:
            d["normalized"] = True
        if mm:
            d["min"] = a.min(0).tolist()
            d["max"] = a.max(0).tolist()
        acc.append(d)
        return len(acc) - 1

    used = [
        j
        for j, nm in enumerate(NAMES)
        if any(np.abs(q.X[:, 1 + j]).max() > EPS for q in meshes)
    ]
    groups = {}
    for q in meshes:
        groups.setdefault(q.slot, []).append(tri(q))
    tris = 0
    for sl, qs in groups.items():
        for z in qs:
            assert len(z.F)
        off = np.cumsum([0] + [q.n for q in qs])
        F = np.concatenate([q.F + o for q, o in zip(qs, off)])
        Xx = np.concatenate([q.X for q in qs])
        Ww = np.concatenate([q.W for q in qs])
        tris += len(F)
        pass
        u_, inv = np.unique(F, return_inverse=True)
        F = inv.reshape(F.shape)
        Xx, Ww = Xx[u_], Ww[u_]
        pos = ((Xx[:, 0] - [0, G0, 0]) * SCALE).astype("<f4")
        o4 = np.argsort(-Ww, 1)[:, :4]
        w4 = np.take_along_axis(Ww, o4, 1)
        w4 = w4 / w4.sum(1, keepdims=True)
        wi = np.floor(w4 * 255).astype(int)
        wi[:, 0] += 255 - wi.sum(1)
        o4 = np.where(wi > 0, o4, 0)
        at = {
            "POSITION": accessor(pos, 5126, "VEC3", mm=True),
            "JOINTS_0": accessor(o4.astype("u1"), 5121, "VEC4"),
            "WEIGHTS_0": accessor(wi.astype("u1"), 5121, "VEC4", True),
        }
        if all("paint" in q.A for q in qs) and sl == "skin" and id.endswith("head"):
            pa = np.concatenate([q.A["paint"] for q in qs])[u_]
            at["_PAINT"] = accessor(
                (np.clip(pa, 0, 1) * 255).astype("u1"), 5121, "VEC4", True
            )
        if id == "human-body" and sl == "skin" or id == "robot-body":
            li = np.concatenate(
                [np.c_[q.A["armU"][:, 0], q.A["legU"][:, 0]] for q in qs]
            )[u_]
            z = np.zeros((len(li), 4))
            z[:, :2] = np.clip(li, 0, 2) / 2
            at["_LIMB"] = accessor((z * 255).round().astype("u1"), 5121, "VEC4", True)
        tg = []
        for j in used:
            d = Xx[:, 1 + j] * SCALE
            hot = np.nonzero(np.abs(d).max(1) > EPS * SCALE * 0.4)[0]
            q16 = np.clip(np.round(d * 32767), -32767, 32767).astype("<i2")
            if len(hot) * (2 + 6) < len(d) * 8 * 0.9:
                a = dict(
                    componentType=5122,
                    count=len(d),
                    type="VEC3",
                    normalized=True,
                    min=[int(x) for x in np.minimum(q16.min(0), 0)],
                    max=[int(x) for x in np.maximum(q16.max(0), 0)],
                )
                if len(hot):
                    iv = view(hot.astype("<u2").tobytes())
                    vv = view(q16[hot].tobytes())
                    a["sparse"] = dict(
                        count=len(hot),
                        indices=dict(bufferView=iv, componentType=5123),
                        values=dict(bufferView=vv),
                    )
                acc.append(a)
                tg.append({"POSITION": len(acc) - 1})
            else:
                tg.append(
                    {"POSITION": accessor(q16, 5122, "VEC3", True, mm=True, stride=4)}
                )
        idx = accessor(F.reshape(-1, 1).astype("<u2"), 5123, "SCALAR", target=34963)
        assert len(pos) < 65535
        p_ = dict(attributes=at, indices=idx, material=len(prims))
        if tg:
            p_["targets"] = tg
        prims.append((sl, p_))
    C = dict(
        skin=(0.8, 0.5, 0.35),
        mouth=(0.25, 0.03, 0.05),
        sclera=(0.95, 0.93, 0.9),
        iris=(0.1, 0.3, 0.28),
        pupil=(0.01, 0.01, 0.015),
        shine=(1, 1, 1),
        lash=(0.02, 0.01, 0.02),
        brow=(0.06, 0.03, 0.03),
        teeth=(0.95, 0.93, 0.88),
        hair=(0.06, 0.03, 0.05),
        base=(0.25, 0.1, 0.3),
        main=(0.28, 0.1, 0.42),
        trim=(0.05, 0.5, 0.5),
        sole=(0.05, 0.45, 0.45),
        metal=(0.9, 0.6, 0.2),
        lid=(0.35, 0.18, 0.4),
        glass=(0.5, 0.8, 0.9),
        fur2=(0.9, 0.8, 0.7),
        nose=(0.05, 0.03, 0.04),
        joint=(0.05, 0.05, 0.07),
        lamp=(1, 0.75, 0.2),
    )
    mats = [
        dict(
            name=s,
            doubleSided=s
            in ("lash", "main", "trim", "hair", "fur2", "teeth", "mouth", "base"),
            pbrMetallicRoughness=dict(
                baseColorFactor=[*C[s], 0.3 if s == "glass" else 1],
                metallicFactor=0,
                roughnessFactor=0.6,
            ),
            **({"alphaMode": "BLEND"} if s == "glass" else {}),
        )
        for s, _ in prims
    ]
    ibm = np.tile(np.eye(4, dtype="<f4"), (len(ORDER), 1, 1))
    ibm[:, 3, :3] = -(J[:, 0] - [0, G0, 0]) * SCALE
    ib = accessor(ibm.reshape(-1, 16), 5126, "MAT4", target=None)
    nodes = [dict(name=id, mesh=0, skin=0)]
    for i, b in enumerate(ORDER):
        p = PARENT[b]
        t = J[i, 0] - (J[BI[p], 0] if p else [0, G0, 0])
        n = dict(name=b, translation=(t * SCALE).tolist())
        ch = [k + 1 for k, c in enumerate(ORDER) if PARENT[c] == b]
        if ch:
            n["children"] = ch
        nodes.append(n)
    me = dict(name=id, primitives=[p for _, p in prims])
    if used:
        me["extras"] = {"targetNames": [NAMES[j] for j in used]}
        me["weights"] = [0] * len(used)
    js = dict(
        asset=dict(version="2.0", generator="Kind Robots character parts"),
        extensionsUsed=["KHR_mesh_quantization"],
        extensionsRequired=["KHR_mesh_quantization"],
        scene=0,
        scenes=[dict(nodes=[0, 1])],
        nodes=nodes,
        meshes=[me],
        skins=[dict(joints=list(range(1, len(ORDER) + 1)), inverseBindMatrices=ib)],
        materials=mats,
        accessors=acc,
        bufferViews=views,
    )
    bin_ = b"".join(chunks)
    js["buffers"] = [dict(byteLength=len(bin_))]
    jb = json.dumps(js, separators=(",", ":")).encode()
    jb += b" " * (-len(jb) % 4)
    out = (
        struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(bin_))
        + struct.pack("<II", len(jb), 0x4E4F534A)
        + jb
        + struct.pack("<II", len(bin_), 0x004E4942)
        + bin_
    )
    return out, tris, [NAMES[j] for j in used], [s for s, _ in prims]


MANIFEST = Path(
    os.environ.get("CHARACTER_PARTS_MANIFEST", ROOT / "utils/characterParts.json")
)
parts = []
total = 0
for id, r in R.items():
    b, t_n, used, slots = pack(r["meshes"], id)
    open(f"{OUT}/{id}.glb", "wb").write(b)
    total += len(b)
    e = dict(
        id=id,
        slot=r["slot"],
        label=r["label"],
        triangles=t_n,
        colors=slots,
        bytes=len(b),
        sha256=hashlib.sha256(b).hexdigest(),
    )
    if r.get("group"):
        e["group"] = r["group"]
    if r.get("hide"):
        e["hide"] = {k: v for k, v in r["hide"].items() if k != "torso"}
    parts.append(e)
Js = (J - np.concatenate([[[[0, G0, 0]]], np.zeros((1, K - 1, 3))], 1)) * SCALE
bones = []
for i, b in enumerate(ORDER):
    sh = {
        s: [round(float(x), 5) for x in Js[i, 1 + j]]
        for j, s in enumerate(SH)
        if np.abs(Js[i, 1 + j]).max() > 2e-5
    }
    bones.append(
        dict(
            name=b,
            parent=PARENT[b],
            at=[round(float(x), 5) for x in Js[i, 0]],
            shapes=sh,
        )
    )
json.dump(
    dict(version=1, shapes=SH, expressions=FC, bones=bones, parts=parts),
    open(MANIFEST, "w"),
    indent=1,
)
print(len(parts), "parts", total / 1e6, "MB")
