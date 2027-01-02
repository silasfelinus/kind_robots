from parts import *
from scipy.spatial import cKDTree


def slot(me, s):
    me.slot = s
    return me


def noarms(me):
    return me.pick(me.A["armW"][:, 0][me.F].max(1) < 0.5)


def axis_widen(me, chain, s):
    """Widens cloth around a limb: s(u) is the extra width at limb coordinate u."""
    me = me.copy()
    p = me.X[:, 0]
    for side in ("Left", "Right"):
        a, b, c = [J[BI[side + n]] for n in chain]
        sel = np.nonzero(np.sign(p[:, 0]) == (1 if side == "Left" else -1))[0]
        L1, L2 = np.linalg.norm(b[0] - a[0]), np.linalg.norm(c[0] - b[0])
        q = p[sel]
        t2 = (q - b[0]) @ (c[0] - b[0]) / L2
        t1 = np.minimum((q - a[0]) @ (b[0] - a[0]) / L1, L1)
        low = t2 > 0
        t = np.where(low, t2 / L2, t1 / L1)[:, None, None]
        lo, hi = np.where(low[:, None, None], b[None], a[None]), np.where(
            low[:, None, None], c[None], b[None]
        )
        ax = lo * (1 - t) + hi * t
        u = np.where(low, L1 + t2, t1) / (L1 + L2)
        wide = s(u) * (me.A["armW"][sel, 0] > 0.5 if chain is ARM else 1)
        me.X[sel] += (me.X[sel] - ax) * wide[:, None, None]
    return me


ARM = ("Arm", "ForeArm", "Hand")
LEG = ("UpLeg", "Leg", "Foot")


def edge(me, out, f, w, sl="trim", lift=0.012):
    """A hem band of width w where field f runs from the edge inward."""
    a = clip(me, w - f(me))
    b = clip(me, f(me) - w)
    a = rim(offset(a, out + lift), 0.05)
    a.slot = sl
    return [a, rim(offset(b, out), 0.05)]


armF = lambda c: (lambda me: np.where(torso(me), 9, c - me.A["armU"][:, 0]) * 6)
legF = lambda c: (lambda me: (c - me.A["legU"][:, 0]) * 8)
waistF = lambda y0: (lambda me: yy(me) - y0)


def neckF(front_, wide, back=5.75, power=2):
    def f(me):
        p = me.X[:, 0]
        x = np.abs(p[:, 0])
        b = np.clip((p[:, 2] - 0.1) / 0.35, 0, 1)
        cut = (front_ + (5.9 - front_) * np.clip(x / wide, 0, 1) ** power) * b + (
            back + (6.0 - back) * np.clip(x / wide, 0, 1) ** 2
        ) * (1 - b)
        return cut - p[:, 1]

    return f


def neckband(h, out, sl, wide=0.62):
    me = noarms(above(tights(), 5.2))
    f = neckF(5.72 - h, wide, 5.95 - h)
    me = clip(me, -f(me))
    return slot(rim(offset(me, out), 0.08), sl)


def front_(me):
    return me.X[:, 0, 2] > 0.1


def leaf(pts, out=0.10, sl="trim", zmin=0.05):
    """A flat collar leaf drawn on the chest as a polygon in |x|,y."""
    me = noarms(above(tights(), 4.0))
    me = clip(me, me.X[:, 0, 2] - zmin)
    q = np.array(pts, float)
    c = q.mean(0)
    n = len(q)
    for i in range(n):
        a, b = q[i], q[(i + 1) % n]
        nrm = np.array([-(b - a)[1], (b - a)[0]])
        nrm = nrm / np.linalg.norm(nrm)
        nrm = nrm * np.sign(nrm @ (c - a))
        pp = np.stack([np.abs(me.X[:, 0, 0]), me.X[:, 0, 1]], 1)
        me = clip(me, (pp - a) @ nrm)
    return slot(rim(offset(me, out), 0.035), sl)


def strip(w, y0, y1, out, sl, front=True):
    me = above(below(tights(), y1), y0)
    me = clip(me, me.X[:, 0, 2] * (1 if front else -1) - 0.1)
    me = clip(me, w - np.abs(me.X[:, 0, 0]))
    return slot(rim(offset(me, out), 0.03), sl)


def ring(y, h, out, sl, bell=0):
    me = noarms(above(below(tights(), y + h), y - h))
    return slot(rim(offset(me, out), 0.08), sl)


TTREE = cKDTree(TIGHTS.X[:, 0])


def pin(pts, F, near, sl, weight=None, group=None):
    """Hard pieces that ride on the body at a point."""
    d, i = TTREE.query(near, k=6)
    w = 1 / (d + 0.02)
    w /= w.sum()
    D = (TIGHTS.X[i] * w[:, None, None]).sum(0)
    D = D - np.r_[D[:1], np.zeros_like(D[1:])]
    pts = np.asarray(pts, float)
    Z = np.repeat(D[None], len(pts), 0).copy()
    Z[:, 0] = pts
    W_ = (
        np.repeat((TIGHTS.W[i] * w[:, None]).sum(0)[None], len(pts), 0)
        if weight is None
        else np.repeat(np.eye(len(ORDER))[BI[weight]][None], len(pts), 0)
    )
    return Mesh(Z, W_, {k: np.zeros((len(pts), 1)) for k in A}, np.asarray(F), sl)


def lathe(prof, seg=20):
    """(radius, height) profile turned about z."""
    V = []
    F = []
    for r, h in prof:
        for a in np.linspace(0, 2 * np.pi, seg, endpoint=False):
            V.append([r * np.cos(a), r * np.sin(a), h])
    for i in range(len(prof) - 1):
        for j in range(seg):
            a = i * seg + j
            b = i * seg + (j + 1) % seg
            F.append([a, b, b + seg, a + seg])
    return np.array(V), np.array(F)


def frame(n, up=(0, 1, 0)):
    n = np.array(n, float)
    n /= np.linalg.norm(n)
    x = np.cross(up, n)
    x /= np.linalg.norm(x)
    return np.stack([x, np.cross(n, x), n], 1)


def tube(path, rad, seg=10, flat=1):
    path = np.array(path, float)
    rad = np.broadcast_to(rad, (len(path),))
    T_ = np.gradient(path, axis=0)
    V = []
    F = []
    up = np.array([0, 0, 1.0])
    for p, t, r in zip(path, T_, rad):
        t = t / np.linalg.norm(t)
        x = np.cross(t, up)
        x = x / np.linalg.norm(x) if np.linalg.norm(x) > 0.05 else np.array([1.0, 0, 0])
        z = np.cross(x, t)
        up = z
        for a in np.linspace(0, 2 * np.pi, seg, endpoint=False):
            V.append(p + r * (x * np.cos(a) + z * np.sin(a) * flat))
    for i in range(len(path) - 1):
        for j in range(seg):
            a = i * seg + j
            b = i * seg + (j + 1) % seg
            F.append([a, b, b + seg, a + seg])
    return np.array(V), np.array(F)[:, ::-1]


def chest(y):  # surface point on the front centre line
    p = TIGHTS.X[:, 0]
    c = (np.abs(p[:, 0]) < 0.25) & (p[:, 2] > 0)
    i = np.argmin(np.abs(p[c][:, 1] - y) + np.abs(p[c][:, 0]))
    return p[c][i] * [0, 1, 1]


# head-fitting pieces follow the skull's width, height and depth
_hp = P[:13380]
sk = np.nonzero((_hp[:, 1] > 7.9) & (np.abs(_hp[:, 0]) < 1.3))[0]
C0 = X[sk].mean(0)


def _ext(ax):
    d = P[sk] - C0[0]
    return (np.sign(d[:, ax])[:, None] * X[sk][:, :, ax]).mean(0) - (
        np.sign(d[:, ax])[:, None] * C0[None, :, ax]
    ).mean(0)


EXT = np.stack([_ext(i) for i in range(3)], 1)
EXT = EXT / EXT[0]
_org = np.array([0, 7.80, 0.26])
C0 = np.concatenate([_org[None], C0[1:] + (_org - C0[0]) * EXT[1:]])


def onhead(V, F, sl):
    V = np.asarray(V, float)
    Z = np.zeros((len(V), K, 3))
    Z[:, 0] = V
    Z[:, 1:] = C0[None, 1:] + (V - C0[0])[:, None, :] * EXT[None, 1:]
    w = np.zeros((len(V), len(ORDER)))
    w[:, BI["Head"]] = 1
    return Mesh(Z, w, {k: np.zeros((len(V), 1)) for k in A}, np.asarray(F), sl)


def mirror(V, F):
    return np.r_[V, V * [-1, 1, 1]], np.r_[F, F[:, ::-1] + len(V)]


TOPY = _hp[:, 1].max()
SKW = np.abs(_hp[sk][:, 0]).max()
# ------------------------------------------------------------------ the rack
R = {}


def add(id, slotname, label, meshes, **k):
    R[id] = dict(
        id=id,
        slot=slotname,
        label=label,
        meshes=[x for x in meshes if x is not None and len(x.F)],
        **k
    )


T_ = tights
nk = lambda me: neckline(me, 5.55, 0.75)
# tops
me = above(nk(sleeve(T_(), 0.26)), 0.70)
add(
    "tee",
    "top",
    "T-shirt",
    edge(me, 0.10, armF(0.26), 0.14),
    hide=dict(arm=[0, 0.22], torso=5.3),
)
me = above(neckline(armhole(T_(), 1.47), 5.0, 0.95, 5.35), 0.70)
add("tank", "top", "Tank top", [finish(me, 0.10)], hide={})
me = above(neckline(T_(), 5.95, 0.62, 5.95), 0.70)
me = sleeve(me, 0.95)
add(
    "long-sleeve",
    "top",
    "Long sleeves",
    edge(me, 0.10, armF(0.95), 0.16),
    hide=dict(arm=[0, 0.9], torso=5.3),
)
me = above(sleeve(T_(), 0.95), 0.70)
add(
    "turtleneck",
    "top",
    "Turtleneck",
    [finish(below(me, 5.95), 0.10), neckband(0.05, 0.14, "main")],
    hide=dict(arm=[0, 0.9], torso=5.9),
)
me = above(nk(sleeve(T_(), 0.95)), 0.70)
me = axis_widen(me, ARM, lambda u: np.clip(u - 0.55, 0, 1) ** 1.3 * 5.5)
add(
    "bell-blouse",
    "top",
    "Bell-sleeve blouse",
    edge(me, 0.10, armF(0.95), 0.28)
    + [leaf([(0.10, 5.62), (0.95, 5.70), (1.10, 5.05), (0.55, 4.9)], 0.145)],
    hide=dict(arm=[0, 0.62], torso=5.3),
)
me = above(neckline(armhole(T_(), 1.47), 5.6, 0.8), 2.75)
add("crop-top", "top", "Crop top", edge(me, 0.10, waistF(2.75), 0.2), hide={})
# one-piece
me = neckline(armhole(T_(), 1.47), 4.85, 0.62, 5.7, 1.1)
me = leg(me, 0.97)
me = axis_widen(me, LEG, lambda u: np.clip(u - 0.47, 0, 1) ** 1.25 * 5)
bell = edge(me, 0.06, legF(0.97), 0.42)
add(
    "space-jumpsuit",
    "onepiece",
    "Space jumpsuit",
    bell
    + [
        leaf([(0.06, 4.98), (0.30, 5.72), (0.96, 5.70), (1.10, 5.05), (0.60, 4.55)]),
        strip(0.035, 2.2, 4.86, 0.085, "metal"),
    ],
    hide=dict(leg=[0, 0.72]),
)
me = neckline(armhole(T_(), 1.47), 5.5, 0.8)
up = above(me, 1.55)
sk_ = below(tri(SKIRT), 1.62)
sk_ = clip(sk_, sk_.X[:, 0, 1] + 2.6)


def aline(me, y0, y1, w):
    me = me.copy()
    c = J[BI["Hips"]]
    t = np.clip((y0 - me.X[:, 0, 1]) / (y0 - y1), 0, 1)
    f = (t**1.1 * w)[:, None]
    for ax in (0, 2):
        me.X[:, :, ax] += (me.X[:, :, ax] - c[None, :, ax]) * f
    return me


sk1 = aline(sk_, 1.6, -2.6, 0.22)
add(
    "mod-dress",
    "onepiece",
    "Mod mini dress",
    [finish(up, 0.06)]
    + edge(sk1, 0.06, lambda q: yy(q) + 2.6, 0.55)
    + [leaf([(0.06, 5.45), (0.25, 5.78), (0.95, 5.78), (1.05, 5.25), (0.45, 5.05)])],
    hide={},
)
sk_ = clip(below(tri(SKIRT), 1.62), below(tri(SKIRT), 1.62).X[:, 0, 1] + 7.0)
me = neckline(armhole(T_(), 1.47), 4.86, 0.85, 5.2)
add(
    "evening-gown",
    "onepiece",
    "Evening gown",
    [finish(above(me, 1.55), 0.06)]
    + edge(aline(sk_, 0, -7, 0.35), 0.06, lambda q: yy(q) + 7.0, 0.5),
    hide={},
)
# bottoms
bt = lambda c, y=2.0: noarms(below(leg(T_(), c), y))
add(
    "leggings", "bottom", "Leggings", [finish(bt(0.95), 0.035)], hide=dict(leg=[0, 0.9])
)
me = axis_widen(bt(0.98), LEG, lambda u: np.clip(u - 0.45, 0, 1) ** 1.25 * 5.2)
add(
    "flares",
    "bottom",
    "Flared trousers",
    edge(me, 0.06, legF(0.98), 0.4) + [ring(1.85, 0.16, 0.072, "trim")],
    hide=dict(leg=[0, 0.72]),
)
me = axis_widen(bt(0.95), LEG, lambda u: 0.19 * np.clip(u / 0.22, 0, 1) + 0.07 * u)
add(
    "trousers",
    "bottom",
    "Straight trousers",
    [finish(me, 0.06), ring(1.85, 0.14, 0.072, "trim")],
    hide=dict(leg=[0, 0.85]),
)
add(
    "shorts",
    "bottom",
    "Shorts",
    edge(
        axis_widen(bt(0.30), LEG, lambda u: 0.13 * np.clip(u / 0.16, 0, 1)),
        0.06,
        legF(0.30),
        0.2,
    )
    + [ring(1.85, 0.14, 0.072, "trim")],
    hide=dict(leg=[0, 0.24]),
)
S_ = tri(SKIRT)
s1 = clip(below(S_, 1.9), below(S_, 1.9).X[:, 0, 1] + 1.9)
add(
    "mini-skirt",
    "bottom",
    "Mini skirt",
    edge(aline(s1, 1.6, -1.9, 0.25), 0.125, lambda q: yy(q) + 1.9, 0.35)
    + [ring(1.85, 0.14, 0.15, "trim")],
    hide={},
)
s1 = clip(below(S_, 1.9), below(S_, 1.9).X[:, 0, 1] + 6.4)
add(
    "long-skirt",
    "bottom",
    "Long skirt",
    edge(aline(s1, 1.6, -6.4, 0.55), 0.125, lambda q: yy(q) + 6.4, 0.6)
    + [ring(1.85, 0.14, 0.15, "trim")],
    hide={},
)


# jackets
def coat(c, y0, w, sl="main"):
    me = above(neckline(sleeve(T_(), c), 5.9, 0.5, 5.9), y0)
    p = me.X[:, 0]
    return clip(me, np.where(p[:, 2] > 0.0, np.abs(p[:, 0]) - w(p[:, 1]), 1))


me = coat(0.96, 1.75, lambda y: 0.16 + 0.05 * (y - 1))
add(
    "bomber",
    "outer",
    "Bomber jacket",
    edge(me, 0.17, armF(0.96), 0.26, lift=0) + [neckband(0.22, 0.22, "trim", 0.8)],
    hide=dict(arm=[0, 0.9]),
)
me = coat(0.0, 1.3, lambda y: 0.30 + 0.08 * (y - 1))
me = armhole(above(tights(), 1.95), 1.55)
p = me.X[:, 0]
me = clip(neckline(me, 5.7, 0.7), 0 * p[:, 0] + 1) if False else me
p = me.X[:, 0]
me = clip(me, np.where(p[:, 2] > 0, np.abs(p[:, 0]) - 0.28 - 0.05 * (p[:, 1] - 1), 1))
me = neckline(me, 5.9, 0.6, 5.8)
add("vest", "outer", "Vest", edge(me, 0.17, waistF(1.95), 0.22), hide={})


def cape():
    n, mm = 15, 13
    V = []
    D = []
    Wc = []
    a_ = np.linspace(-1, 1, n)
    L, Rr, H = J[BI["LeftArm"]], J[BI["RightArm"]], J[BI["Hips"]]
    Q = []
    for t in np.linspace(0, 1, mm):
        for a in a_:
            x = a * (1.42 + 1.5 * t**0.8)
            z = (
                -0.76
                - 0.85 * t
                - 0.55 * (1 - a * a) * (1 - 0.3 * t)
                + 0.22 * np.sin(a * 9) * t
            )
            yv = 5.35 + 0.25 * (1 - abs(a)) - 10.6 * t - 0.25 * a * a * (1 - t)
            q = np.array([x, yv, z])
            V.append(q)
            m_ = (L * (1 + a) / 2 + Rr * (1 - a) / 2) * (1 - t) + H * t
            Q.append(np.r_[q[None], m_[1:]])
            w = np.zeros(len(ORDER))
            k_ = np.clip(t * 1.6, 0, 1)
            w[BI["Spine"]] = 1 - k_
            w[BI["Hips"]] = k_
            Wc.append(w)
    F = [
        [i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j]
        for i in range(mm - 1)
        for j in range(n - 1)
    ]
    me = Mesh(
        np.array(Q),
        np.array(Wc),
        {k: np.zeros((n * mm, 1)) for k in A},
        np.array(F),
        "main",
    )
    me = catmull(me)
    inn = me.copy()
    inn.F = inn.F[:, ::-1]
    inn = offset(inn, 0.03)
    inn.slot = "trim"
    return [tri(me), tri(inn), neckband(0.1, 0.2, "metal", 0.8)]


add("cape", "outer", "Cape", cape(), hide={})
# belts
c = chest(waistY)
fr = frame([0, 0, 1])
V, F = lathe([(0.01, 0.10), (0.17, 0.10), (0.2, 0.08), (0.26, 0.08), (0.28, 0.0)], 24)
b1 = pin(V @ fr.T + c + [0, 0, 0.16], F, c, "metal")
V, F = lathe([(0.0, 0.17), (0.10, 0.16), (0.16, 0.10)], 20)
b2 = pin(V @ fr.T + c + [0, 0, 0.16], F, c, "trim")
add(
    "round-belt",
    "belt",
    "Belt with round buckle",
    [ring(waistY, 0.15, 0.19, "main"), b1, b2],
    hide={},
)
# shoes
GY = P[BODY].mean(1)[:, 1].min()


def shoe(u, out, wide=0):
    me = clip(T_(), me_(u))
    me = noarms(me)
    me = offset(me, out)
    z = me.X[:, 0]
    y0 = P[:13380, 1].min()
    low = z[:, 1] < y0 + 0.34
    for side in (1, -1):
        pass
    me = rim(me, 0.06)
    up = clip(me, me.X[:, 0, 1] - (y0 + 0.16))
    so = clip(me, (y0 + 0.16) - me.X[:, 0, 1])
    so.slot = "sole"
    X0 = so.X[:, 0].copy()
    N = normals(so.X[:, 0], so.F)
    h = N.copy()
    h[:, 1] = 0
    so.X[:, 0] += h * 0.05
    so.X[:, 0, 1] = np.minimum(
        so.X[:, 0, 1] - 0.10 * (so.X[:, 0, 1] < y0 + 0.08), so.X[:, 0, 1]
    )
    so.X[:, 0, 1] = np.where(X0[:, 1] < y0 + 0.06, y0 - 0.12, so.X[:, 0, 1])
    return up, rim(so, 0.03)


def me_(u):
    return T_().A["legU"][:, 0] - u


up, so = shoe(0.90, 0.07)
add(
    "ankle-boots",
    "shoes",
    "Ankle boots",
    edge(up, 0, lambda q: (q.A["legU"][:, 0] - 0.90) * 8, 0.14) + [so],
    hide=dict(leg=[0.93, 2]),
)
up, so = shoe(0.62, 0.10)
add(
    "gogo-boots",
    "shoes",
    "Go-go boots",
    (
        edge(up, 0, lambda q: (q.A["legU"][:, 0] - 0.62) * 8, 0.26) + [strip_leg]
        if False
        else edge(up, 0, lambda q: (q.A["legU"][:, 0] - 0.62) * 8, 0.26) + [so]
    ),
    hide=dict(leg=[0.66, 2]),
)
up, so = shoe(0.965, 0.07)
add("slip-ons", "shoes", "Slip-on shoes", [up, so], hide=dict(leg=[1.0, 2]))
# gloves
HANDS = take(BODY, "main")
HANDS.A["n"] = normals(HANDS.X[:, 0], HANDS.F)
HANDS = HANDS.pick(HANDS.A["armW"][:, 0][HANDS.F].min(1) > 0.5)


def glove(u, sl="main"):
    me = tri(HANDS)
    me = clip(me, me.A["armU"][:, 0] - u)
    return edge(me, 0.028, lambda q: (q.A["armU"][:, 0] - u) * 6, 0.12)


add("short-gloves", "gloves", "Short gloves", glove(0.93), hide=dict(arm=[0.97, 3]))
add("opera-gloves", "gloves", "Opera gloves", glove(0.42), hide=dict(arm=[0.46, 3]))
