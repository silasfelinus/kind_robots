from heads import *


# ---- things that sit on any head
def solid(f, lo, hi, n, tris, sl):
    return head(*mesh(f, lo, hi, n, tris), sl)


def earset(b, t, ra, rb, flat, w):
    return [
        solid(
            ear_cone(b, t, ra, rb, flat),
            [-1.5, 0.2, -0.6],
            [1.5, 2.9, 0.6],
            56,
            420,
            "hair",
        ),
        inner_ear(
            np.array(b) + [0.05, 0.1, 0.17],
            np.array(t) * [0.98, 0.9, 1] + [0, 0, 0.10],
            w,
            0.0,
            "trim",
        ),
    ]


hadd(
    "cat-ears",
    "headwear",
    "Cat ears",
    earset([0.60, 0.72, 0.05], [0.92, 1.52, 0.0], 0.30, 0.03, 2.2, 0.15),
)
hadd(
    "bunny-ears",
    "headwear",
    "Bunny ears",
    earset([0.34, 0.85, 0.0], [0.58, 2.30, -0.10], 0.17, 0.15, 2.0, 0.12),
)


def both_(V, F):
    W_, G_ = mirror(V, F)
    return W_, G_


t_ = np.linspace(0, 1, 12)
V, F = tube(
    np.stack(
        [0.50 + 0.55 * np.sin(t_ * 1.9), 0.72 + 1.05 * t_, 0.35 - 0.55 * t_ * t_], 1
    ),
    0.17 * (1 - t_) ** 0.7 + 0.012,
    10,
)
hadd("horns", "headwear", "Horns", [head(*both_(V, F), "main")])
V, F = tube(
    np.stack([0.30 + 0.45 * t_, 0.85 + 1.15 * t_, 0.25 + 0.10 * np.sin(t_ * 3)], 1),
    0.035,
    8,
)
V2, F2 = sphere([0.76, 2.02, 0.27], [0.15] * 3, 14, 8)
hadd(
    "antennae",
    "headwear",
    "Antennae",
    [head(*both_(V, F), "main"), head(*both_(V2, F2), "metal")],
)
V, F = lathe(
    [
        (1e-3, 1.62),
        (0.78, 1.60),
        (0.80, 1.55),
        (0.70, 0.80),
        (0.70, 0.62),
        (1.18, 0.58),
        (1.25, 0.66),
        (1.22, 0.53),
        (0.68, 0.52),
    ],
    28,
)
V = V @ rx(-np.pi / 2).T
V = V @ rx(-0.10).T + [0, 0.12, 0]
V3, F3 = lathe([(0.715, 0.98), (0.735, 0.96), (0.735, 0.66), (0.715, 0.64)], 28)
V3 = V3 @ rx(-np.pi / 2).T @ rx(-0.10).T + [0, 0.12, 0]
hadd("top-hat", "headwear", "Top hat", [head(V, F, "main"), head(V3, F3, "trim")])
hadd(
    "beret",
    "headwear",
    "Beret",
    [
        solid(
            lambda p: sm(
                ell(p, [0.16, 0.92, -0.05], [1.12, 0.26, 1.05], rz(0.16)),
                capsule(p, [0.22, 1.1, -0.05], [0.26, 1.30, -0.05], 0.05, 0.04),
                0.05,
            ),
            [-1.3, 0.5, -1.3],
            [1.5, 1.5, 1.2],
            44,
            800,
            "main",
        )
    ],
)


def hband():
    a = np.linspace(-0.1, np.pi + 0.1, 30)
    path = np.stack([1.06 * np.cos(a), 0.98 * np.sin(a) + 0.0, 0.22 + 0 * a], 1)
    V, F = tube(path, 0.10, 8, 0.35)
    return head(V, F, "main")


hadd("headband", "headwear", "Headband", [hband()])
V, F = lathe([(1.0, 0.0), (1.06, 0.1), (1.0, 0.2)], 30)
V = V @ rx(-np.pi / 2).T + [0, 0.60, 0]
sp = []
for a in np.linspace(0, 2 * np.pi, 9, endpoint=False):
    V4, F4 = lathe([(0.20, 0), (1e-3, 0.62)], 6)
    sp.append(
        head(
            V4
            @ rx(-np.pi / 2).T
            * [1, 1, 0.45]
            @ np.array(
                [[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]
            )
            + [np.sin(a) * 1.0, 0.74, np.cos(a) * 1.0],
            F4,
            "metal",
        )
    )
    V5, F5 = sphere([np.sin(a) * 1.0, 1.38, np.cos(a) * 1.0], [0.07] * 3, 8, 6)
    sp.append(head(V5, F5, "trim"))
hadd("crown", "headwear", "Crown", [head(V, F, "metal")] + sp)
V, F = sphere([0, 0.12, 0.08], [1.72, 1.78, 1.72], 32, 20)
k = V[F].mean(1)[:, 1] > -1.15
V6, F6 = lathe([(1.18, 0.0), (1.34, 0.06), (1.34, 0.28), (1.20, 0.34)], 32)
hadd(
    "space-helmet",
    "headwear",
    "Space helmet",
    [
        head(V, F[k], "glass"),
        head(V6 @ rx(-np.pi / 2).T + [0, -1.42, 0.08], F6, "metal"),
    ],
)
EC = ey["l"] - C0[0]
g_ = []
for s in (1, -1):
    a = np.linspace(0, 2 * np.pi, 25)
    V, F = tube(
        np.stack(
            [
                s * EC[0] + 0.40 * np.cos(a),
                EC[1] + 0.37 * np.sin(a),
                EC[2] + 0.46 + 0 * a,
            ],
            1,
        ),
        0.04,
        8,
    )
    g_.append(head(V, F, "main"))
    V, F = tube(
        [
            [s * (EC[0] + 0.38), EC[1] + 0.08, EC[2] + 0.44],
            [s * 1.02, EC[1] + 0.08, 0.75],
            [s * 1.06, EC[1] + 0.02, 0.0],
        ],
        0.03,
        6,
    )
    g_.append(head(V, F, "main"))
V, F = tube(
    [[-0.05, EC[1] + 0.06, EC[2] + 0.50], [0.05, EC[1] + 0.06, EC[2] + 0.50]], 0.035, 6
)
hadd("round-glasses", "eyewear", "Round glasses", g_ + [head(V, F, "main")])


def star(r0, r1, n=5):
    a = np.linspace(0, 2 * np.pi, 2 * n, endpoint=False) + np.pi / 2
    r = np.where(np.arange(2 * n) % 2 == 0, r0, r1)
    return np.stack([r * np.cos(a), r * np.sin(a)], 1)


g_ = []
for s in (1, -1):
    q = star(0.52, 0.27)
    n = len(q)
    V = np.r_[
        np.c_[q, np.zeros(n)],
        np.c_[q * 0.99, np.full(n, 0.09)],
        [[0, 0, 0.09]],
        np.c_[q * 0.72, np.full(n, 0.095)],
        [[0, 0, 0.11]],
    ]
    F = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [
        [n + i, n + (i + 1) % n, 2 * n, 2 * n] for i in range(n)
    ]
    lens = [
        [2 * n + 1 + i, 2 * n + 1 + (i + 1) % n, 3 * n + 1, 3 * n + 1] for i in range(n)
    ]
    P_ = V + [s * EC[0], EC[1] + 0.02, EC[2] + 0.42]
    tri_ = lambda F: np.array(
        [[a, b, c] for a, b, c, d in F] + [[a, c, d] for a, b, c, d in F if c != d]
    )
    g_ += [head(P_, tri_(F), "main"), head(P_, tri_(lens), "trim")]
    V, F = tube(
        [
            [s * (EC[0] + 0.40), EC[1] + 0.08, EC[2] + 0.44],
            [s * 1.02, EC[1] + 0.08, 0.75],
            [s * 1.06, EC[1] + 0.02, 0.0],
        ],
        0.03,
        6,
    )
    g_.append(head(V, F, "main"))
hadd("star-glasses", "eyewear", "Star glasses", g_)
# ---- tails and wings
HIPB = X[:, 0]
q = TIGHTS.X[:, 0]
bk = q[
    np.argmin(
        np.where((np.abs(q[:, 0]) < 0.25), np.abs(q[:, 1] - 1.0) + q[:, 2] * 2, 99)
    )
] * [0, 1, 1]
spn = q[
    np.argmin(
        np.where((np.abs(q[:, 0]) < 0.25), np.abs(q[:, 1] - 4.4) + q[:, 2] * 2, 99)
    )
] * [0, 1, 1]


def tail(path, rad, sl="hair", flat=1, seg=12):
    V, F = tube(np.array(path) + bk, rad, seg, flat)
    return pin(V, F, bk, sl, "Hips")


t = np.linspace(0, 1, 22)
cp = np.stack(
    [
        1.5 * np.sin(t * 2.6) * t,
        -1.2 * np.sin(t * 2.4) * (1 - t) - 0.0 + 3.2 * t**2.2,
        -2.6 * np.sin(t * 1.75) + 0.5 * t,
    ],
    1,
)
hadd(
    "cat-tail",
    "tail",
    "Cat tail",
    [
        tail(cp[:17], np.r_[np.full(17, 0.15)]),
        tail(cp[16:], 0.15 * np.array([1, 1, 1, 0.95, 0.7, 0.1]), "trim"),
    ],
)
fp = np.stack(
    [
        0.9 * np.sin(t * 2) * t,
        -0.9 * np.sin(t * 2.6) + 2.6 * t**2,
        -2.9 * np.sin(t * 1.6),
    ],
    1,
)
fr = 0.13 + 0.52 * np.sin(np.clip(t * 1.05, 0, 1) ** 1.5 * np.pi) ** 0.8
fr[-1] = 0.02
hadd(
    "fox-tail",
    "tail",
    "Fox tail",
    [tail(fp[:16], fr[:16]), tail(fp[15:], fr[15:], "trim")],
)
V, F = sphere([0, 0, 0], [0.42, 0.40, 0.36], 14, 10)
hadd(
    "bunny-tail",
    "tail",
    "Bunny tail",
    [pin(V + bk + [0, 0.1, -0.25], F, bk, "hair", "Hips")],
)
dp = np.stack(
    [1.2 * np.sin(t * 3), -1.4 * np.sin(t * 2) + 2.2 * t**2, -2.4 * np.sin(t * 1.7)], 1
)
sp_ = np.array([[0, 0.55], [0.34, -0.05], [0.10, 0.03], [-0.10, 0.03], [-0.34, -0.05]])
e = dp[-1]
V = np.r_[np.c_[sp_, np.full(5, 0.05)], np.c_[sp_, np.full(5, -0.05)]] + e + bk
hadd(
    "devil-tail",
    "tail",
    "Devil tail",
    [
        tail(dp, 0.09 * (1 - 0.5 * t)),
        pin(
            V,
            np.array(
                [
                    [0, 2, 1],
                    [0, 3, 2],
                    [0, 4, 3],
                    [5, 6, 7],
                    [5, 7, 8],
                    [5, 8, 9],
                    [0, 1, 6],
                    [0, 6, 5],
                    [4, 0, 5],
                    [4, 5, 9],
                ]
            ),
            bk,
            "hair",
            "Hips",
        ),
    ],
)


def wing(outline, z0, sweep, sl, scale=1, zoff=0, th=0.03):
    o = np.array(outline, float)
    c = o.mean(0)
    n = len(o)
    rings = []
    for k in (1, 0.6, 0.25):
        rings.append(c + (o - c) * k * scale if k < 1 else c + (o - c) * scale)
    P2 = np.concatenate(rings + [c[None]])
    lift = lambda p: np.c_[
        p[:, 0] + 0.18,
        p[:, 1],
        -(p[:, 0] * sweep) - 0.22 * np.sin(np.clip(p[:, 0] / 3.6, 0, 1) * np.pi) + zoff,
    ]
    V = lift(P2)
    F = [
        [a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i]
        for a in range(2)
        for i in range(n)
    ]
    T = (
        [[a, b, c_] for a, b, c_, d in F]
        + [[a, c_, d] for a, b, c_, d in F]
        + [[2 * n + i, 2 * n + (i + 1) % n, 3 * n] for i in range(n)]
    )
    T = np.array(T)
    V2 = np.r_[V + [0, 0, th], V - [0, 0, th]]
    m = len(V)
    T2 = np.r_[
        T,
        T[:, ::-1] + m,
        [[i, i + m, (i + 1) % n] for i in range(n)],
        [[(i + 1) % n, i + m, (i + 1) % n + m] for i in range(n)],
    ]
    W_, G_ = mirror(V2, T2)
    return pin(W_ + spn + [0, 0, z0], G_, spn, sl, "Spine")


def curve(pts, n=6):  # closed Catmull-Rom
    p = np.array(pts, float)
    o = []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for u_ in np.linspace(0, 1, n, endpoint=False):
            o.append(
                0.5
                * (
                    (2 * b)
                    + (c - a) * u_
                    + (2 * a - 5 * b + 4 * c - d) * u_**2
                    + (3 * b - a - 3 * c + d) * u_**3
                )
            )
    return np.array(o)


U = curve(
    [(0, 0.3), (1.2, 1.9), (2.9, 3.1), (4.1, 2.9), (4.0, 1.5), (2.9, 0.1), (1.0, -0.2)]
)
Lw = curve(
    [
        (0, -0.1),
        (1.3, -0.3),
        (2.7, -0.9),
        (2.9, -2.3),
        (2.1, -3.4),
        (1.1, -2.6),
        (0.4, -1.2),
    ]
)


def spot(c, r):
    a = np.linspace(0, 2 * np.pi, 16, endpoint=False)
    return np.stack([c[0] + r * np.cos(a), c[1] + r * np.sin(a)], 1)


hadd(
    "butterfly-wings",
    "wings",
    "Butterfly wings",
    [
        wing(U, -0.12, 0.28, "trim"),
        wing(Lw, -0.12, 0.28, "trim"),
        wing(U, -0.12, 0.28, "main", 0.84, 0, 0.05),
        wing(Lw, -0.12, 0.28, "main", 0.82, 0, 0.05),
        wing(spot((3.1, 2.25), 0.36), -0.12, 0.28, "metal", 1, 0, 0.07),
        wing(spot((2.1, -2.1), 0.32), -0.12, 0.28, "metal", 1, 0, 0.07),
    ],
)
B = np.array(
    [
        (0, 0.2),
        (0.9, 1.9),
        (1.7, 2.9),
        (1.95, 2.3),
        (3.4, 2.2),
        (4.6, 1.2),
        (3.9, 0.9),
        (3.5, -0.1),
        (2.7, 0.25),
        (2.2, -0.9),
        (1.5, -0.3),
        (0.9, -1.5),
        (0.4, -0.6),
    ]
)


def rib(q_):
    V, F = mirror(
        *tube(
            [
                [0.18, 0.1, 0.05],
                [1.85, 2.6, -0.45],
                [q_[0] + 0.15, q_[1], -0.25 * q_[0] - 0.12],
            ],
            [0.10, 0.07, 0.03],
            8,
        )
    )
    return pin(V + spn + [0, 0, -0.12], F, spn, "trim", "Spine")


hadd(
    "bat-wings",
    "wings",
    "Bat wings",
    [wing(B, -0.12, 0.25, "main")] + [rib(q_) for q_ in B[[5, 7, 9, 11]]],
)
