from look import *

ey = {s: at(f"joint-{s}-eye") for s in "lr"}
HEAD = J[BI["Head"], 0]
P = X[:, 0]
# ---------- skin
fc = P[BODY].mean(1)
aw = armW[BODY].mean(1)
lw = legU[BODY].mean(1)
neckY = J[BI["neck"], 0, 1]


def paint(p):
    n = len(p)
    out = np.zeros((n, 4))
    x, yy, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    lip = LIPS
    u = np.clip(x / lip["cx"], 0, 1.5)
    up = lip["hu"] * np.clip(1 - u**2.4, 0, 1) * (1 - 0.2 * np.exp(-((u / 0.16) ** 2)))
    lo = lip["hl"] * np.clip(1 - u**2.1, 0, 1) ** 0.8
    d = np.where(yy > lip["y"], up - (yy - lip["y"]), lo - (lip["y"] - yy))
    out[:, 0] = np.clip(d / 0.025 + 0.6, 0, 1) * (z > lip["z"]) * (u < 1.02)
    e = ey["l"]
    R = EYR
    q = np.stack([(x - e[0]) / 1.35, (yy - e[1]) / 1.25], 1) / R
    r = np.linalg.norm(q, axis=1)
    out[:, 1] = (
        np.clip((1.45 - r) / 0.35, 0, 1)
        * np.clip((yy - e[1] + 0.02) / 0.05, 0, 1)
        * (z > 0.6)
    )
    c = np.array([0.62, LIPS["y"] + 0.34, 1.1])
    out[:, 2] = np.exp(-(((x - c[0]) / 0.24) ** 2 + ((yy - c[1]) / 0.17) ** 2)) * (
        z > 0.5
    )
    return out


LIPS = {"cx": 0.30, "y": 6.80, "hu": 0.13, "hl": 0.18, "z": 1.3}
EYR = np.linalg.norm(P[g("helper-l-eye")] - ey["l"], axis=1).mean()


def part(F, slot, paintit=False):
    me = take(F, slot)
    if paintit:
        me.A["paint"] = paint(me.X[:, 0])
    return me


# the torso under clothes is never modelled as skin: only what the base suit leaves bare
bare = (fc[:, 1] > 4.62) | (aw > 0.10) | (lw > 0.13)


def cavity():
    near = (np.abs(fc[:, 0]) < 0.5) & (np.abs(fc[:, 1] - 6.8) < 0.6) & (fc[:, 2] < 1.47)
    seed = np.argmin(np.where(near, np.linalg.norm(fc - [0, 6.7, 0.9], axis=1), 9))
    by = {}
    for i in np.nonzero(near)[0]:
        for a in BODY[i]:
            by.setdefault(a, []).append(i)
    got = {seed}
    todo = [seed]
    while todo:
        for a in BODY[todo.pop()]:
            for j in by.get(a, []):
                if j not in got:
                    got.add(j)
                    todo.append(j)
    r = np.zeros(len(BODY), bool)
    r[list(got)] = True
    return r


inner = cavity()
SK = take(BODY, "skin")


def _ring():
    p = SK.X[:, 0]
    k = 0
    for s in "lr":
        e = ey[s]
        d = np.stack([(p[:, 0] - e[0]) / 0.42, (p[:, 1] - e[1]) / 0.40], 1)
        r = np.linalg.norm(d, axis=1)
        k = k + np.exp(-(((r - 1.2) / 0.42) ** 2)) * (p[:, 2] > 0.7) * st(
            (e[1] - 0.13 - p[:, 1]) / 0.1
        ) * st((np.abs(p[:, 0]) - 0.17) / 0.1)
    return np.clip(k, 0, 1)


SK = smooth(SK, _ring(), 45, 0.7)
ids_ = np.unique(BODY)
X[ids_] = SK.X
P = X[:, 0]
up_ = fc[:, 1] > 6.28 + 0.16 * np.clip(fc[:, 2] - 0.3, -1, 1) * 0
skin = part(BODY[bare & ~up_], "skin")
face = part(BODY[up_ & ~inner], "skin", True)
_c = skin.X[:, 0][skin.F].mean(1)
assert not (
    (_c[:, 1] > 0.5) & (_c[:, 1] < 4.5) & (skin.A["armW"][:, 0][skin.F].mean(1) < 0.1)
).any()
mouth = part(BODY[inner], "mouth")


def cap(s, t0, t1, slot, r=1.0, seg=20, rings=3, dx=0, dy=0):
    c = X[g(f"joint-{s}-eye")].mean(0)
    q = g(f"helper-{s}-eye")
    d0 = P[q] - P[g(f"joint-{s}-eye")].mean(0)
    d0 /= np.linalg.norm(d0, axis=1, keepdims=True)
    R = ((X[q] - c) * d0[:, None, :]).sum(2).mean(0)  # linear radius
    sg = 1 if s == "l" else -1
    out = sg * 0.10
    th = np.linspace(t0, t1, rings)
    ph = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    D = []
    for a in th:
        for b in ph:
            D.append(
                [np.sin(a) * np.cos(b) + dx, np.sin(a) * np.sin(b) + dy, np.cos(a)]
            )
    D = np.array(D)
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    ca, sa = np.cos(out), np.sin(out)
    D = np.stack(
        [D[:, 0] * ca + D[:, 2] * sa, D[:, 1], -D[:, 0] * sa + D[:, 2] * ca], 1
    )
    Z = c[None] + D[:, None, :] * R[None, :, None] * r
    F = []
    for i in range(rings - 1):
        for j in range(seg):
            a = i * seg + j
            b = i * seg + (j + 1) % seg
            F.append([a, b, b + seg, a + seg])
    F = np.array(F)[:, ::-1]
    w = np.zeros((len(Z), len(ORDER)))
    w[:, BI["Head"]] = 1
    return Mesh(Z, w, {k: np.zeros((len(Z), 1)) for k in A}, F, slot)


def brow(s):
    sg = 1 if s == "l" else -1
    e = ey[s]
    f = BODY[
        (fc[:, 1] > 7.5)
        & (fc[:, 1] < 8.5)
        & (fc[:, 2] > 0.7)
        & (np.sign(fc[:, 0]) == sg)
    ]
    b = catmull(take(f, "brow"))
    p = b.X[:, 0]
    x = np.abs(p[:, 0])
    x0, x1 = 0.13, 0.66
    t = (x - x0) / (x1 - x0)
    yc = e[1] + 0.385 + 0.13 * np.sin(np.clip(t, 0, 1) * 2.2) - 0.07 * t
    w = 0.05 * (1 - 0.55 * np.clip(t, 0, 1) ** 1.6)
    b = clip(tri(b), w - np.abs(p[:, 1] - yc))
    x = np.abs(b.X[:, 0, 0])
    b = clip(b, x - x0)
    x = np.abs(b.X[:, 0, 0])
    b = clip(b, x1 - x)
    return offset(b, 0.02)


eyes = []
for s in "lr":
    eyes += [
        cap(s, 1e-3, 1.75, "sclera", 1, 22, 7),
        cap(s, 0.20, 0.68, "iris", 1.02, 26, 3),
        cap(s, 1e-3, 0.32, "pupil", 1.03, 18, 2),
        cap(s, 0.66, 0.76, "pupil", 1.018, 26, 2),
        cap(s, 1e-3, 0.13, "shine", 1.05, 10, 2, dx=-0.24, dy=0.22),
    ]
lashes = [part(faces(f"helper-{s}-eyelashes-2"), "lash") for s in "lr"]
brows = [brow(s) for s in "lr"]
teeth = part(np.r_[faces("helper-upper-teeth"), faces("helper-lower-teeth")], "teeth")
# A grin shows the upper row, not the lower one.
_y = teeth.X[:, 0, 1]
_up = _y > (_y.min() + _y.max()) / 2
_grin = 1 + len(SH) + FC.index("grin")
teeth.X[:, _grin] += np.where(_up[:, None], [0, -0.1, 0.05], [0, -0.1, -0.05])
scalpF = BODY[(fc[:, 1] > 6.6) & (np.abs(fc[:, 0]) < 1.05)]
sc = take(scalpF, "hair")
p = sc.X[:, 0]
c = HEAD


def hairline(p):
    x, yy, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    zz = z - 0.25
    front_ = 8.33 - 0.25 * x
    side = 8.0
    back = 6.8
    line = np.where(
        zz > 0.45,
        front_,
        np.where(
            zz > 0.1,
            side + (zz - 0.1) / 0.35 * (front_ - side),
            back + st((zz + 0.45) / 0.4) * (side - back),
        ),
    )
    return yy - line


earmask = np.abs(T("ears/l-ear-scale-incr") + T("ears/r-ear-scale-incr")).max(1)
sc.A["ear"] = np.zeros((sc.n, 1))
sc = take(scalpF, "hair")
scalp = rim(offset(clip(sc, hairline(sc.X[:, 0])), 0.035), 0.05)
GARMENT_TRI = tri(TIGHTS)
# ---------- clothes
yy = lambda me: me.X[:, 0, 1]
hipY = J[BI["LeftUpLeg"], 0, 1]
waistY = 2.05


def torso(me):
    return me.A["armW"][:, 0] < 0.5


def sleeve(me, c):
    return clip(me, c - me.A["armU"][:, 0])


def leg(me, c):
    return clip(me, c - me.A["legU"][:, 0])


def armhole(me, edge=1.28):
    p = me.X[:, 0]
    f = edge + np.clip(4.5 - p[:, 1], 0, 9) * 0.5 - np.abs(p[:, 0])
    f = np.where(torso(me), f, np.minimum(f, -0.02))
    return clip(me, f)


def neckline(me, front_, wide, back=5.75, power=2):
    p = me.X[:, 0]
    x = np.abs(p[:, 0])
    b = np.clip((p[:, 2] - 0.1) / 0.35, 0, 1)
    cut = (front_ + (5.9 - front_) * np.clip(x / wide, 0, 1) ** power) * b + (
        back + (6.0 - back) * np.clip(x / wide, 0, 1) ** 2
    ) * (1 - b)
    return clip(me, cut - p[:, 1])


def above(me, y):
    return clip(me, yy(me) - y)


def below(me, y):
    return clip(me, y - yy(me))


def band(me, f, slot):
    a = clip(me, f)
    a.slot = slot
    return [a, clip(me, -f)]


def finish(me, out, depth=0.06):
    return rim(offset(me, out), depth)


def flare(me, f, coord, axis):  # widen around a limb
    me = me.copy()
    return me


tights = lambda: GARMENT_TRI.copy()
base = finish(leg(neckline(armhole(tights(), 1.42), 4.78, 1.0, 5.3), 0.16), 0.02, 0.03)
base.slot = "base"
HEADP = [skin, face, mouth, teeth] + eyes + lashes + brows
