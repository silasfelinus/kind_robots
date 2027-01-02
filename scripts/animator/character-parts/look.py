"""Stylised body space built on core.py: bigger eyes, head and hands, plus weights and limb coordinates."""

from core import *
from geo import *
from scipy.spatial import cKDTree

SH = list(SHAPES)
FC = list(FACE)
K = 1 + len(SH) + len(FC)
AMP = {
    "weight": 3.2,
    "muscle": 2.6,
    "belly": 2.2,
    "bust": 1.5,
    "hips": 1.2,
    "waist": 1.0,
    "shoulders": 0.8,
    "legs": 1.0,
    "height": 0.35,
    "faceRound": 1.4,
    "jaw": 1.3,
    "chin": 1,
    "cheeks": 1.4,
    "eyeSize": 1.3,
    "eyeOpen": 1.5,
    "eyeTilt": 1.3,
    "eyeSpacing": 1,
    "browHeight": 1,
    "browAngle": 1,
    "noseSize": 1.2,
    "noseWidth": 1.2,
    "noseTip": 1,
    "mouthWidth": 1.5,
    "lips": 1.3,
    "ears": 1.2,
    "earPoint": 1.5,
    "age": 1,
}
g = lambda k: np.array([i for a, b in m.groups[k] for i in range(a, b + 1)])
X = np.stack(
    [NEUTRAL] + [SHAPES[k] * AMP.get(k, 1) for k in SH] + [FACE[k] for k in FC], 1
)


def grow(X, mask, idx, s):
    s = np.broadcast_to(np.asarray(s, float), (3,))
    return X + mask[:, None, None] * (X - X[idx].mean(0)) * (s - 1)


P = X[:, 0]
at = lambda k: X[g(k), 0].mean(0)
st = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
front = np.abs(P[:, 0]) < 1.6
EYE = 1.42
for s in "lr":
    e = at(f"joint-{s}-eye")
    d = np.linalg.norm((P - e) * [1, 1.1, 0.55], axis=1)
    k = st((0.56 - d) / 0.34) * front * (P[:, 1] > 6) * (P[:, 2] > 0.55)
    helper = np.zeros(len(P), bool)
    for n in (
        f"helper-{s}-eye",
        f"helper-{s}-eyelashes-1",
        f"helper-{s}-eyelashes-2",
        f"joint-{s}-eye",
    ):
        helper[g(n)] = True
    other = np.zeros(len(P), bool)
    o = "r" if s == "l" else "l"
    for n in (
        f"helper-{o}-eye",
        f"helper-{o}-eyelashes-1",
        f"helper-{o}-eyelashes-2",
        f"joint-{o}-eye",
    ):
        other[g(n)] = True
    k = k * st((np.abs(P[:, 0]) - 0.07) / 0.2)
    k = np.where(helper, 1, np.where(other, 0, k))
    k = np.where(np.sign(P[:, 0]) == np.sign(e[0]), k, 0)
    X = grow(X, k, g(f"joint-{s}-eye"), [EYE * 0.96, EYE * 1.08, EYE * 0.9])
P = X[:, 0]
neck, head = at("joint-neck"), at("joint-head")
k = st((P[:, 1] - neck[1] - 0.1) / (head[1] - neck[1])) * front
X = grow(X, k, g("joint-neck"), 1.13)
P = X[:, 0]
k = (
    st((P[:, 1] - 5.6) / 0.35)
    * st((6.9 - P[:, 1]) / 0.5)
    * front
    * (np.linalg.norm((P - [0, 6.2, 0.15]) * [1, 0, 1], axis=1) < 0.95)
)
X = grow(X, k, g("joint-neck"), [0.9, 1, 0.92])
for s in "lr":
    P = X[:, 0]
    w, el = at(f"joint-{s}-hand"), at(f"joint-{s}-elbow")
    ax = (w - el) / np.linalg.norm(w - el)
    k = (
        np.clip(((P - w) @ ax + 0.35) / 0.5, 0, 1)
        * (np.sign(P[:, 0]) == np.sign(w[0]))
        * (np.abs(P[:, 0]) > 2.5)
    )
    X = grow(X, k, g(f"joint-{s}-hand"), 1.1)
GROUND = X[:13380, 0, 1].min()
# ---- bones
MAP = {"Spine": "Spine02", "Spine1": "Spine01", "Spine2": "Spine", "Neck": "neck"}
rig = json.load(open(m.root / "rigs/standard/rig.mixamo.json"))["bones"]
wt = json.load(open(m.root / "rigs/standard/weights.mixamo.json"))["weights"]
bone = lambda n: MAP.get(n.split(":")[1], n.split(":")[1])
CUBE = {
    "LeftArm": "joint-l-shoulder",
    "LeftForeArm": "joint-l-elbow",
    "LeftHand": "joint-l-hand",
    "LeftUpLeg": "joint-l-upper-leg",
    "LeftLeg": "joint-l-knee",
    "LeftFoot": "joint-l-ankle",
    "LeftToeBase": "joint-l-foot-1",
    "neck": "joint-neck",
    "Spine": "joint-spine-1",
}
raw = {bone(k): b for k, b in rig.items()}
FING = {"Thumb": 1, "Index": 2, "Middle": 3, "Ring": 4, "Pinky": 5}


def joint(n):
    b = raw[n]["head"]
    if b["strategy"] == "MEAN":
        return X[b["vertex_indices"]].mean(0)
    side = "l" if n.startswith("Left") else "r"
    c = CUBE.get(n) or (CUBE.get("Left" + n[5:]) or "").replace("-l-", "-r-")
    for f, i in FING.items():
        if f in n:
            c = f"joint-{side}-finger-{i}-{n[-1]}"
    d = np.array(b["default_position"]) * 10
    d = np.array([d[0], d[2] - 8.18, -d[1]])
    if not c or c not in m.groups or n in ("Spine", "Spine01"):
        names = [k for k in m.groups if k.startswith("joint")]
        c = min(names, key=lambda k: np.linalg.norm(m.v[g(k)].mean(0) - d))
    return X[g(c)].mean(0)


ORDER = (
    ["Hips", "Spine02", "Spine01", "Spine", "neck", "Head"]
    + [s + b for s in ("Left", "Right") for b in ("Shoulder", "Arm", "ForeArm", "Hand")]
    + [s + b for s in ("Left", "Right") for b in ("UpLeg", "Leg", "Foot", "ToeBase")]
    + [f"{s}Hand{f}{i}" for s in ("Left", "Right") for f in FING for i in (1, 2, 3)]
)
PARENT = {b: (bone(raw[b]["parent"]) if raw[b]["parent"] else None) for b in ORDER}
J = np.stack([joint(b) for b in ORDER])
FL = np.array([-1, 1, 1])
_i = {b: i for i, b in enumerate(ORDER)}
J = np.stack(
    [
        (
            J[i]
            + J[
                _i[
                    b.replace("Left", "@")
                    .replace("Right", "Left")
                    .replace("@", "Right")
                ]
            ]
            * FL
        )
        / 2
        for i, b in enumerate(ORDER)
    ]
)
BI = {b: i for i, b in enumerate(ORDER)}
W = np.zeros((len(X), len(ORDER)))
for k, v in wt.items():
    a = np.array(v)
    W[a[:, 0].astype(int), BI[bone(k)]] += a[:, 1]
W /= W.sum(1, keepdims=True)


# ---- a calmer resting stance: straight arms, feet under the hips
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = a @ b
    K_ = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K_ + K_ @ K_ / (1 + c)


turn = {}
for s_ in ("Left", "Right"):
    q = lambda b: J[BI[s_ + b], 0]
    sg = 1 if s_ == "Left" else -1
    up = q("ForeArm") - q("Arm")
    R1 = between(up, np.array([sg * 0.66, -0.75, -0.02]))
    up2 = R1 @ up
    fo = R1 @ (q("Hand") - q("ForeArm"))
    R2 = between(fo, np.array([sg * 0.62, -0.77, 0.10]))
    turn[s_ + "Arm"] = R1
    turn[s_ + "ForeArm"] = R2
    leg = q("Foot") - q("UpLeg")
    tgt = leg.copy()
    tgt[0] = sg * 0.28
    R = between(leg, tgt)
    turn[s_ + "UpLeg"] = R
    turn[s_ + "Foot"] = R.T
Rw = {}
Jn = np.zeros_like(J)
for b in ORDER:
    p = PARENT[b]
    i = BI[b]
    Rl = turn.get(b, np.eye(3))
    if p is None:
        Rw[b] = Rl
        Jn[i] = J[i]
    else:
        Rw[b] = Rl @ Rw[p]
        Jn[i] = Jn[BI[p]] + (J[i] - J[BI[p]]) @ Rw[p].T
Xn = np.zeros_like(X)
for b in ORDER:
    i = BI[b]
    u = np.nonzero(W[:, i])[0]
    Xn[u] += W[u, i][:, None, None] * ((X[u] - J[i]) @ Rw[b].T + Jn[i])
X = Xn
J = Jn
GROUND = X[:13380, 0, 1].min()
# ---- coordinates along limbs, in the neutral body
P = X[:, 0]


def along(p, a, b, c):
    L1, L2 = np.linalg.norm(b - a), np.linalg.norm(c - b)
    t1 = (p - a) @ (b - a) / L1
    t2 = (p - b) @ (c - b) / L2
    return np.where(t2 > 0, L1 + t2, np.minimum(t1, L1)) / (L1 + L2)


armW = np.zeros(len(X))
legW = np.zeros(len(X))
armU = np.zeros(len(X))
legU = np.zeros(len(X))
for s in ("Left", "Right"):
    ids = [BI[b] for b in ORDER if b.startswith(s) and ("Arm" in b or "Hand" in b)]
    w = W[:, ids].sum(1)
    u = along(P, *[J[BI[s + b], 0] for b in ("Arm", "ForeArm", "Hand")])
    armU = np.where(w > 0.5, u, armU)
    armW += w
    ids = [BI[s + b] for b in ("UpLeg", "Leg", "Foot", "ToeBase")]
    w = W[:, ids].sum(1)
    hipy, ky, ay = [J[BI[s + b], 0, 1] for b in ("UpLeg", "Leg", "Foot")]
    legW += w
legU = (J[BI["LeftUpLeg"], 0, 1] - P[:, 1]) / (
    J[BI["LeftUpLeg"], 0, 1] - J[BI["LeftFoot"], 0, 1]
)
armU = np.where(armW > 0.5, np.maximum(armU, 0.0), -0.06)
A = {"armU": armU[:, None], "legU": legU[:, None], "armW": armW[:, None]}


def ease_shoulders(reach=1.5, spread=0.42):
    """Shares shoulder weights between neighbours, so raised arms fold gently."""
    tree = cKDTree(P[:13380])
    eased = W.copy()
    for s in ("Left", "Right"):
        far = np.linalg.norm(P - J[BI[s + "Arm"], 0], axis=1)
        near = np.nonzero(far < reach)[0]
        gap, at = tree.query(P[near], k=90)
        pull = np.exp(-((gap / spread) ** 2))
        mean = (W[at] * pull[..., None]).sum(1) / pull.sum(1)[:, None]
        mix = np.clip((reach - far[near]) / (reach * 0.5), 0, 1)[:, None]
        eased[near] = W[near] * (1 - mix) + mean * mix
    return eased / eased.sum(1, keepdims=True)


W = ease_shoulders()
faces = lambda grp: np.array([[c[0] for c in f] for f in m.faces[grp]])


def take(F, slot, extra=None):
    return Mesh(X, W, {**A, **(extra or {})}, F, slot).compact()


BODY = faces("body")


# gentle clay: even out amplified shapes, and keep the clothed chest plain
def soften(grp, shapes, times):
    F = faces(grp) if isinstance(grp, str) else grp
    me = take(F, "x")
    ids = np.unique(F)
    q = me.copy()
    q.X = q.X[:, [1 + SH.index(s) for s in shapes]]
    q = smooth(q, np.ones(q.n), times, 0.5)
    X[ids[:, None], [1 + SH.index(s) for s in shapes]] = q.X


soften("helper-tights", ["weight", "muscle", "hips", "bust", "belly", "waist"], 6)
soften(BODY, ["weight", "muscle"], 5)
soften("helper-skirt", ["weight", "muscle", "hips"], 4)
T0 = take(faces("helper-tights"), "main")
p = T0.X[:, 0]
bump = (
    st((p[:, 1] - 3.2) / 0.5)
    * st((5.2 - p[:, 1]) / 0.5)
    * st((p[:, 2] - 0.4) / 0.4)
    * (T0.A["armW"][:, 0] < 0.5)
)
toe = st((-7.3 - p[:, 1]) / 0.3)
T0 = smooth(T0, np.clip(bump * 0.8 + toe, 0, 1), 8, 0.5)
p = T0.X[:, 0]
N0 = normals(p, T0.F)
T0.X[:, 0] += N0 * (bump * 0.035 + toe * 0.03)[:, None]
T0.A["n"] = normals(T0.X[:, 0], T0.F)
TIGHTS = T0
SKIRT = take(faces("helper-skirt"), "main")
SKIRT.A["n"] = normals(SKIRT.X[:, 0], SKIRT.F)

_ids = [1 + SH.index(s) for s in ("weight", "muscle", "hips", "belly", "waist")]
_t = cKDTree(TIGHTS.X[TIGHTS.A["armW"][:, 0] < 0.5][:, 0] * [1, 0.8, 1])
_d, _k = _t.query(SKIRT.X[:, 0] * [1, 0.8, 1], k=14)
_w = 1 / (_d + 0.3)
_w /= _w.sum(1, keepdims=True)
_src = TIGHTS.X[TIGHTS.A["armW"][:, 0] < 0.5][:, _ids]
SKIRT.X[:, _ids] = (_src[_k] * _w[:, :, None, None]).sum(1) * 1.12
_q = SKIRT.copy()
_q.X = _q.X[:, _ids]
SKIRT.X[:, _ids] = smooth(_q, np.ones(_q.n), 8, 0.5).X
SKIRT.X[:, 0] += SKIRT.A["n"] * 0.06
if __name__ == "__main__":
    for b in ORDER[:22]:
        print(b, PARENT[b], J[BI[b], 0].round(2))
    print(
        "ground",
        GROUND,
        "top",
        X[:13380, 0, 1].max(),
        "tights",
        TIGHTS.n,
        "skirt bones",
        [
            (ORDER[i], round(SKIRT.W[:, i].mean(), 2))
            for i in np.argsort(-SKIRT.W.mean(0))[:5]
        ],
    )
