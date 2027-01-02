from wardrobe import *
from skimage.measure import marching_cubes
import bpy

H = {}


def hadd(id, slotname, label, meshes, **k):
    R[id] = dict(
        id=id, slot=slotname, label=label, meshes=[x for x in meshes if len(x.F)], **k
    )


# ---- small SDF kit, head space: origin at the skull centre
CY = C0[0]


def ell(p, c, r, rot=None):
    q = p - np.array(c, float)
    if rot is not None:
        q = q @ rot
    k = np.linalg.norm(q / np.array(r), axis=-1)
    return (k - 1) * min(r)


def sm(a, b, k=0.15):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def capsule(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * (b - a)), axis=-1) - (
        ra + (rb - ra) * t
    )


def box(p, c, r, k):
    q = np.abs(p - np.array(c, float)) - np.array(r) + k
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - k


def rx(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def rz(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def mesh(f, lo, hi, n, tris):
    lo, hi = np.array(lo, float), np.array(hi, float)
    h = (hi - lo).max() / n
    ax = [np.arange(l, u + h, h) for l, u in zip(lo, hi)]
    G = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    v, t, _, _ = marching_cubes(f(G), 0, spacing=(h,) * 3)
    v += lo
    t = t[:, ::-1]
    me = bpy.data.meshes.new("d")
    me.from_pydata(v.tolist(), [], t.tolist())
    o = bpy.data.objects.new("d", me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    d = o.modifiers.new("d", "DECIMATE")
    d.ratio = min(1, tris / len(t))
    d.use_symmetry = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = np.array([q.co[:] for q in e.vertices])
    F = np.array([[q for q in p.vertices] for p in e.polygons])
    bpy.data.objects.remove(o)
    nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if ((V[F].mean(1) - V.mean(0)) * nn).sum() < 0:
        F = F[:, ::-1]
    return V, F


def head(V, F, sl):
    return onhead(V + C0[0], F, sl)


FI = {k: 1 + len(SH) + i for i, k in enumerate(FC)}


def jaw(me, pivot, ang, low):
    """Opens the mouth: lower-jaw points swing down about the pivot."""
    p = me.X[:, 0] - C0[0]
    k = low(p)
    q = p - pivot
    r = q @ rx(ang).T - q
    for n, a in dict(
        aa=1, ee=0.25, ih=0.4, oh=0.75, ou=0.35, grin=0.35, smile=0.08, fv=0.1
    ).items():
        me.X[:, FI[n]] += r * (k * a)[:, None]
    return me


def sphere(c, r, seg=18, rings=10):
    V, F = lathe(
        [(np.sin(t), np.cos(t)) for t in np.linspace(1e-3, np.pi - 1e-3, rings)], seg
    )
    return V * np.array(r) + np.array(c), F[:, ::-1]


def capdisc(c, r, d, t0, t1, seg, rings, roll=0):
    V, F = lathe([(np.sin(t), np.cos(t)) for t in np.linspace(t0, t1, rings)], seg)
    return (V @ frame(d).T) * np.array(r) + np.array(c), F[:, ::-1]


def toon_eye(c, r, d, side, lid="skin", look_=None):
    c = np.array(c, float)
    r = np.array(r, float)
    out = []
    d = np.array(d, float)
    g_ = np.array([0, 0, 1.0]) if look_ is None else np.array(look_)
    V, F = sphere(c, r)
    out.append(head(V, F, "sclera"))
    for a, b, k, sl, sg, rg in (
        (0.30, 0.66, 1.02, "iris", 24, 3),
        (1e-3, 0.42, 1.03, "pupil", 18, 2),
        (0.64, 0.74, 1.018, "pupil", 24, 2),
    ):
        V, F = capdisc(c, r * k, g_, a, b, sg, rg)
        out.append(head(V, F, sl))
    V, F = capdisc(
        c, r * 1.05, frame(g_) @ np.array([-0.28, 0.28, 1]), 1e-3, 0.15, 10, 2
    )
    out.append(head(V, F, "shine"))
    # upper lid: a cap that rolls down over the eye to blink
    ax = np.array([0, 1, -0.35])
    V, F = capdisc([0, 0, 0], [1, 1, 1], ax, 1e-3, 1.08, 20, 6)
    R2 = rx(1.25)
    op = V * r * 1.06 + c
    sh = (V @ R2.T) * r * 1.07 + c
    me = head(op, F, "lid")
    me.X[:, FI["blinkLeft" if side > 0 else "blinkRight"]] += sh - op
    me.X[:, FI["browUp"]] += ((V @ rx(-0.3).T) - V) * r
    me.X[:, FI["browDown"]] += ((V @ rx(0.35).T) - V) * r
    out.append(me)
    return out


def toon_brow(c, w, side, rot=-0.25, h=0.055):
    t = np.linspace(-1, 1, 9)
    path = np.stack(
        [
            side * (c[0] + t * w),
            c[1] + 0.10 * (1 - t * t) + side * 0 + t * rot * 0.3,
            c[2] - 0.10 * t * t - 0.10 * (t + 1) / 2,
        ],
        1,
    )
    V, F = tube(path, h * (1 - 0.35 * np.abs(t) ** 3), 8, 0.6)
    me = head(V, F, "brow")
    me.X[:, FI["browUp"]] += [0, 0.13, 0]
    dn = np.zeros_like(V)
    dn[:, 1] = -0.12 + 0.06 * np.repeat((t + 1) / 2, 8)
    me.X[:, FI["browDown"]] += dn
    return me


def split(me, f, sl):
    a = clip(me, f)
    a.slot = sl
    return [clip(me, -f), a]


def animal(
    id,
    label,
    skull,
    muz,
    ears,
    eye,
    nose,
    patch=None,
    extra=(),
    tris=2600,
    jawc=None,
    teeth_=False,
):
    e = ears()

    def up(p):
        d = skull(p)
        d = sm(d, muz(p), 0.22)
        for q in e:
            d = sm(d, q(p), 0.10)
        return sm(d, capsule(p, [0, -0.5, 0.0], [0, -1.72, 0.02], 0.60, 0.45), 0.35)

    jc, jr = jawc
    V, F = mesh(up, [-1.7, -1.75, -1.5], [1.7, 2.6, 2.1], 64, tris)
    m0 = head(V, F, "skin")
    pm = m0.X[:, 0] - C0[0]
    out = split(m0, patch(pm), "fur2") if patch else [m0]
    V, F = mesh(
        lambda p: ell(p, jc, jr),
        np.array(jc) - np.array(jr) - 0.05,
        np.array(jc) + np.array(jr) + 0.05,
        26,
        420,
    )
    piv = np.array([0, jc[1] + 0.05, jc[2] - jr[2]])
    out.append(
        jaw(
            head(V, F, "fur2" if patch else "skin"),
            piv,
            0.55,
            lambda p: np.ones(len(p)),
        )
    )
    V, F = sphere(
        [0, jc[1] + 0.06, jc[2] - 0.08], [jr[0] * 0.86, 0.15, jr[2] * 0.9], 16, 8
    )
    out.append(jaw(head(V, F, "mouth"), piv, 0.28, lambda p: np.ones(len(p))))
    for s in (1, -1):
        c, r, dd = eye
        out += toon_eye([s * c[0], c[1], c[2]], r, [s * dd, 0, 1], s)
        out.append(
            toon_brow([c[0], c[1] + r[1] * 1.45, c[2] + r[2] * 0.75], r[0] * 0.95, s)
        )
    V, F = sphere(*nose, 14, 8)
    out.append(head(V, F, "nose"))
    out += list(extra)
    hadd(id, "head", label, out, group="animal")


def ear_cone(b, t, ra, rb, flat):  # pointed ear pair
    def f(p):
        q = p * [1, 1, 1]
        q = np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2] * flat], -1)
        bb = np.array(b) * [1, 1, flat]
        tt = np.array(t) * [1, 1, flat]
        return capsule(q, bb, tt, ra, rb)

    return f


def inner_ear(b, t, w, z, sl="fur2"):
    b, t = np.array(b, float), np.array(t, float)
    n = 8
    V = []
    F = []
    for s in (1, -1):
        o = len(V)
        for i in range(n + 1):
            k = i / n
            c = b * (1 - k) + t * k
            h = w * (np.sin(np.pi * min(1, 0.28 + 0.72 * k)) ** 0.8)
            ax = np.array([(t - b)[1], -(t - b)[0], 0])
            ax /= np.linalg.norm(ax)
            V += [
                (c - ax * h + [0, 0, z]) * [s, 1, 1],
                (c + ax * h + [0, 0, z]) * [s, 1, 1],
            ]
        for i in range(n):
            a = o + 2 * i
            F.append([a, a + 1, a + 3, a + 2] if s < 0 else [a, a + 2, a + 3, a + 1])
    return head(np.array(V), np.array(F), sl)


S2 = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
animal(
    "cat-head",
    "Cat",
    lambda p: ell(p, [0, -0.05, 0.05], [1.12, 1.0, 1.0]),
    lambda p: np.minimum(ell(S2(p), [0.20, -0.45, 0.92], [0.30, 0.24, 0.28]), 9),
    lambda: [ear_cone([0.62, 0.62, 0.0], [0.98, 1.48, -0.02], 0.34, 0.03, 2.2)],
    ([0.46, 0.10, 0.80], [0.30, 0.34, 0.24], 0.3),
    ([0, -0.27, 1.18], [0.11, 0.075, 0.07]),
    lambda p: 0.34 - np.linalg.norm((p - [0, -0.52, 1.0]) * [0.72, 1, 0.8], axis=1),
    [inner_ear([0.68, 0.72, 0.18], [0.95, 1.30, 0.12], 0.17, 0.0)],
    jawc=([0, -0.70, 0.80], [0.30, 0.17, 0.34]),
)
animal(
    "fox-head",
    "Fox",
    lambda p: ell(p, [0, 0.0, 0.0], [1.08, 0.95, 0.95]),
    lambda p: capsule(p, [0, -0.30, 0.6], [0, -0.42, 1.55], 0.50, 0.14),
    lambda: [ear_cone([0.60, 0.60, -0.05], [0.98, 1.75, -0.05], 0.36, 0.03, 2.3)],
    ([0.44, 0.14, 0.76], [0.25, 0.29, 0.22], 0.35),
    ([0, -0.33, 1.70], [0.13, 0.10, 0.10]),
    lambda p: np.where(
        p[:, 2] > 0.15,
        -0.34 - p[:, 1] + 0.25 * np.abs(p[:, 0]) * (np.abs(p[:, 0]) > 0.15),
        -1,
    ),
    [inner_ear([0.68, 0.74, 0.15], [0.95, 1.52, 0.08], 0.18, 0.0)],
    jawc=([0, -0.66, 0.95], [0.26, 0.14, 0.52]),
)
animal(
    "rabbit-head",
    "Rabbit",
    lambda p: ell(p, [0, -0.05, 0.0], [1.0, 1.0, 0.98]),
    lambda p: ell(S2(p), [0.20, -0.42, 0.85], [0.32, 0.27, 0.30]),
    lambda: [ear_cone([0.36, 0.75, -0.05], [0.62, 2.35, -0.15], 0.20, 0.17, 2.0)],
    ([0.46, 0.12, 0.76], [0.29, 0.35, 0.24], 0.35),
    ([0, -0.20, 1.14], [0.10, 0.065, 0.06]),
    lambda p: 0.36 - np.linalg.norm((p - [0, -0.50, 0.95]) * [0.75, 1, 0.8], axis=1),
    [inner_ear([0.38, 0.9, 0.10], [0.61, 2.28, 0.0], 0.14, 0.02)],
    jawc=([0, -0.68, 0.74], [0.25, 0.16, 0.32]),
)
animal(
    "bear-head",
    "Bear",
    lambda p: ell(p, [0, 0.0, 0.0], [1.15, 1.05, 1.0]),
    lambda p: ell(p, [0, -0.35, 0.95], [0.50, 0.38, 0.46]),
    lambda: [lambda p: ell(S2(p), [0.86, 0.86, -0.05], [0.36, 0.36, 0.20])],
    ([0.42, 0.16, 0.84], [0.23, 0.27, 0.19], 0.3),
    ([0, -0.16, 1.40], [0.17, 0.115, 0.09]),
    lambda p: 0.50 - np.linalg.norm((p - [0, -0.38, 1.05]) * [0.92, 1.1, 0.7], axis=1),
    [inner_ear([0.80, 0.74, 0.17], [0.94, 1.08, 0.13], 0.20, 0.02)],
    jawc=([0, -0.66, 0.86], [0.34, 0.17, 0.38]),
)
animal(
    "frog-head",
    "Frog",
    lambda p: ell(p, [0, -0.20, 0.05], [1.22, 0.80, 1.05]),
    lambda p: ell(p, [0, -0.35, 0.35], [1.15, 0.50, 0.95]),
    lambda: [lambda p: ell(S2(p), [0.58, 0.62, 0.36], [0.42, 0.42, 0.40])],
    ([0.60, 0.70, 0.56], [0.31, 0.33, 0.27], 0.2),
    ([0.15, 0.0, 1.20], [0.05, 0.035, 0.04]),
    lambda p: np.where(p[:, 2] > -0.3, -0.62 - p[:, 1], -1),
    [head(*sphere([-0.15, 0.0, 1.20], [0.05, 0.035, 0.04], 14, 8), "nose")],
    jawc=([0, -0.66, 0.48], [0.86, 0.20, 0.72]),
)


# ---- robot heads and shell
def plate(me, out=0.045):
    return slot(rim(offset(me, out), 0.07), "skin")


tt = tights()
u = lambda q: q.A["armU"][:, 0]
l_ = lambda q: q.A["legU"][:, 0]
arm = tt.pick(tt.A["armW"][:, 0][tt.F].min(1) > 0.5)
tor = noarms(tights())
seg = lambda me, f, a, b: clip(clip(me, f(me) - a), b - f(clip(me, f(me) - a)))


def bands(me, f, a, b, n, out):
    o = []
    for i in range(n):
        k = a + (b - a) * (i + 0.5) / n
        w = (b - a) / n * 0.30
        o.append(slot(rim(offset(seg(me, f, k - w, k + w), out), 0.05), "joint"))
    return o


inner_ = offset(tights(), -0.02)
inner_.slot = "joint"
shell = [
    inner_,
    plate(seg(arm, u, 0.06, 0.43)),
    plate(seg(arm, u, 0.57, 0.95)),
    plate(leg(above(below(tor, 1.35), -8), 0.03)),
    plate(neckline(above(tor, 2.35), 5.75, 0.7, 5.8)),
    plate(seg(tor, l_, 0.10, 0.44)),
    plate(seg(tor, l_, 0.57, 0.90)),
    plate(clip(tor, l_(tor) - 0.955)),
]
shell += (
    bands(tor, lambda q: yy(q), 1.45, 2.25, 3, 0.03)
    + bands(arm, u, 0.44, 0.56, 3, 0.03)
    + bands(tor, l_, 0.45, 0.56, 3, 0.03)
)
hands = HANDS.pick(HANDS.A["armU"][:, 0][HANDS.F].min(1) > 0.95)
hands = hands.copy()
hands.slot = "skin"
shell.append(hands)
c = chest(4.55)
for x, y_, r, sl in (
    (0, 4.62, 0.20, "lamp"),
    (-0.34, 4.22, 0.08, "trim"),
    (0, 4.22, 0.08, "metal"),
    (0.34, 4.22, 0.08, "trim"),
):
    q = TIGHTS.X[:, 0]
    fr_ = q[:, 2] > 0.3
    i = np.argmin(np.where(fr_, np.hypot(q[:, 0] - x, q[:, 1] - y_), 9))
    c = q[i]
    n = TIGHTS.A["n"][i]
    n = np.array([n[0], n[1], abs(n[2])])
    V, F = lathe([(1e-3, r * 0.55), (r * 0.7, r * 0.45), (r, 0.02), (r, -0.05)], 18)
    shell.append(pin(V @ frame(n).T + np.array([x, y_, c[2]]) + n * 0.06, F, c, sl))
    V, F = lathe([(r * 1.02, 0.05), (r * 1.25, 0.05), (r * 1.3, -0.05)], 18)
    shell.append(
        pin(V @ frame(n).T + np.array([x, y_, c[2]]) + n * 0.05, F, c, "metal")
    )
hadd("human-body", "body", "Person", [skin, base], group="human")
hadd("robot-body", "body", "Robot shell", shell, group="robot")


def lamp_eye(c, r, s):
    out = []
    V, F = capdisc(c, [r * 1.18] * 3, [0, 0, 1], 1e-3, 1.5, 22, 5)
    out.append(head(V * [1, 1, 0.45] + [0, 0, c[2] * 0.55], F, "metal"))
    V, F = capdisc(c, [r] * 3, [0, 0, 1], 1e-3, 1.4, 22, 5)
    out.append(head(V * [1, 1, 0.5] + [0, 0, c[2] * 0.5 + 0.07], F, "lamp"))
    V, F = capdisc(c, [r * 0.42] * 3, [0, 0, 1], 1e-3, 1.4, 14, 3)
    out.append(head(V * [1, 1, 0.5] + [0, 0, c[2] * 0.5 + 0.10 + r * 0.32], F, "pupil"))
    for k_ in out[1:]:
        k_.X[:, FI["blinkLeft" if s > 0 else "blinkRight"], 1] -= (
            k_.X[:, 0, 1] - C0[0][1] - c[1]
        ) * 0.92
        k_.X[:, FI["browUp"], 1] += (k_.X[:, 0, 1] - C0[0][1] - c[1]) * 0.25
        k_.X[:, FI["browDown"], 1] -= (k_.X[:, 0, 1] - C0[0][1] - c[1]) * 0.35
    return out


def grille(y_, z, w, n=5):
    out = []
    V, F = mesh(
        lambda p: box(p, [0, y_, z], [w, 0.17, 0.07], 0.06),
        [-w - 0.1, y_ - 0.3, z - 0.2],
        [w + 0.1, y_ + 0.3, z + 0.2],
        40,
        260,
    )
    out.append(head(V, F, "metal"))
    for i in range(n):
        x = (i - (n - 1) / 2) * w * 1.55 / n
        V, F = mesh(
            lambda p: box(p, [x, y_, z + 0.07], [w * 0.11, 0.06, 0.04], 0.03),
            [x - 0.15, y_ - 0.2, z - 0.1],
            [x + 0.15, y_ + 0.2, z + 0.2],
            14,
            60,
        )
        b = head(V, F, "lamp")
        d = b.X[:, 0, 1] - C0[0][1] - y_
        for n_, a in dict(
            aa=1.5, oh=1.1, ee=0.5, ih=0.7, ou=0.6, grin=0.8, smile=0.3
        ).items():
            b.X[:, FI[n_], 1] += d * a * (1.0 if n_ not in ("smile", "grin") else 1) + (
                0.05 * abs(i - (n - 1) / 2) if n_ in ("smile", "grin") else 0
            )
        out.append(b)
    return out


collar = lambda: [
    head(
        *(lambda V, F: (V @ rx(-np.pi / 2).T * [0.84, 1, 0.84] + [0, -1.28, 0.0], F))(
            *lathe(
                [(0.60, -0.55), (0.62, -0.2), (0.56, 0), (0.60, 0.25), (0.52, 0.5)], 20
            )
        ),
        "joint"
    )
]
V, F = mesh(
    lambda p: sm(box(p, [0, -0.05, 0.0], [1.02, 0.92, 0.92], 0.34), 9 + 0 * p[..., 0]),
    [-1.2, -1.1, -1.1],
    [1.2, 1.1, 1.1],
    40,
    3000,
)
bx = [head(V, F, "skin")]
V, F = sphere([0, 1.05, 0], [0.15, 0.15, 0.15], 14, 8)
V2, F2 = tube([[0, 0.8, 0], [0, 1.0, 0], [0, 1.5, 0]], [0.10, 0.05, 0.04], 10)
V3, F3 = sphere([0, 1.62, 0], [0.16, 0.16, 0.16], 14, 8)
bx += [head(V2, F2, "metal"), head(V3, F3, "lamp")]
for s in (1, -1):
    V, F = lathe([(1e-3, 0.14), (0.24, 0.12), (0.28, 0.0)], 18)
    bx.append(head((V @ frame([s, 0, 0]).T) + [s * 1.0, -0.05, 0], F, "metal"))
    bx += lamp_eye([s * 0.42, 0.18, 0.94], 0.27, s)
hadd(
    "robot-box-head",
    "head",
    "Box robot",
    bx + grille(-0.48, 0.90, 0.46) + collar(),
    group="robot",
)
V, F = mesh(
    lambda p: sm(
        ell(p, [0, -0.1, 0], [1.0, 0.95, 0.98]),
        box(p, [0, -0.75, 0], [0.72, 0.30, 0.70], 0.2),
        0.2,
    ),
    [-1.2, -1.3, -1.2],
    [1.2, 1.1, 1.2],
    44,
    1700,
)
dm = head(V, F, "skin")
pm = dm.X[:, 0] - C0[0]
dm = split(
    dm,
    np.where(
        pm[:, 2] > 0, 0.24 - np.abs(pm[:, 1] - 0.12) * 1.0 - 0.0 * np.abs(pm[:, 0]), -1
    ),
    "pupil",
)
for s in (1, -1):
    dm += lamp_eye([s * 0.36, 0.12, 0.90], 0.17, s)
V, F = tube(
    [[0, 0.5, -0.5], [0, 1.05, -0.25], [0, 1.2, 0.25], [0, 1.0, 0.7]],
    [0.05, 0.13, 0.13, 0.04],
    10,
    0.5,
)
dm.append(head(V, F, "trim"))
for s in (1, -1):
    V, F = lathe([(1e-3, 0.16), (0.20, 0.14), (0.25, 0.0)], 18)
    dm.append(head((V @ frame([s, 0.15, 0]).T) + [s * 0.97, -0.05, 0], F, "metal"))
hadd(
    "robot-visor-head",
    "head",
    "Visor robot",
    dm + grille(-0.60, 0.80, 0.34, 3) + collar(),
    group="robot",
)
hadd("human-head", "head", "Person", HEADP[1:], group="human")
hadd("buzz", "hair", "Buzz cut", [scalp])
