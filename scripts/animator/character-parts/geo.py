"""Small mesh kit. X[:,0] is the neutral position, X[:,1:] one delta per control."""

import numpy as np


class Mesh:
    def __init__(s, X, W, A, F, slot="main"):
        s.X, s.W, s.A, s.F = X, W, A, np.asarray(F)
        s.slot = slot

    n = property(lambda s: len(s.X))

    def rows(s, idx):
        return s.X[idx], s.W[idx], {k: v[idx] for k, v in s.A.items()}

    def copy(s):
        return Mesh(
            s.X.copy(),
            s.W.copy(),
            {k: v.copy() for k, v in s.A.items()},
            s.F.copy(),
            s.slot,
        )

    def compact(s):
        u, inv = np.unique(s.F, return_inverse=True)
        X, W, A = s.rows(u)
        return Mesh(X, W, A, inv.reshape(s.F.shape), s.slot)

    def pick(s, mask):
        return Mesh(s.X, s.W, s.A, s.F[mask], s.slot).compact()


def tri(me):
    if me.F.shape[1] == 3:
        return me
    f = me.F
    return Mesh(me.X, me.W, me.A, np.r_[f[:, [0, 1, 2]], f[:, [0, 2, 3]]], me.slot)


def combine(me, M):
    """Rows of a sparse matrix M applied to every per-vertex value."""
    f = lambda a: (M @ a.reshape(len(a), -1)).reshape((-1,) + a.shape[1:])
    return f(me.X), f(me.W), {k: f(v) for k, v in me.A.items()}


def catmull(me, edgeweight=None):
    import scipy.sparse as sp

    F = me.F
    n = me.n
    nf = len(F)
    k = F.shape[1]
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2)
    es = np.sort(e, 1)
    E, inv, cnt = np.unique(es, axis=0, return_inverse=True, return_counts=True)
    inv = inv.ravel()
    ne = len(E)
    fi = np.repeat(np.arange(nf), k)
    FP = sp.csr_matrix((np.full(nf * k, 1 / k), (fi, F.ravel())), (nf, n))
    EM = sp.csr_matrix(
        (np.full(ne * 2, 0.5), (np.repeat(np.arange(ne), 2), E.ravel())), (ne, n)
    )
    EF = sp.csr_matrix((np.ones(len(inv)), (inv, fi)), (ne, nf))
    inner = cnt == 2
    EP = (
        sp.diags(np.where(inner, 0.5, 1.0)) @ EM
        + sp.diags(np.where(inner, 0.25, 0.0)) @ EF @ FP
    )
    b = np.zeros(n, bool)
    b[E[~inner].ravel()] = True
    val = np.bincount(E.ravel(), minlength=n).astype(float)
    VF = sp.csr_matrix((np.ones(nf * k), (F.ravel(), fi)), (n, nf))
    nfv = np.asarray(VF.sum(1)).ravel()
    VE = sp.csr_matrix(
        (np.ones(ne * 2), (E.ravel(), np.repeat(np.arange(ne), 2))), (n, ne)
    )
    inn = ~b
    v = np.maximum(val, 1)
    A = (
        sp.diags(np.where(inn, 1 / np.maximum(nfv, 1) / v, 0)) @ VF @ FP
        + sp.diags(np.where(inn, 2 / v / v, 0)) @ VE @ EM
        + sp.diags(np.where(inn, (v - 3) / v, 0))
    )
    BE = sp.diags((~inner).astype(float))
    VB = VE @ BE
    A = A + sp.diags(np.where(b, 0.5, 0)) + sp.diags(np.where(b, 0.25, 0)) @ VB @ EM
    M = sp.vstack([A, EP, FP]).tocsr()
    X, W, At = combine(me, M)
    ei = inv.reshape(nf, k)
    Q = np.stack(
        [
            F,
            n + ei,
            np.broadcast_to((n + ne + np.arange(nf))[:, None], F.shape),
            n + np.roll(ei, 1, 1),
        ],
        -1,
    ).reshape(-1, 4)
    return Mesh(X, W, At, Q, me.slot)


def normals(P, F):
    N = np.zeros_like(P)
    t = F if F.shape[1] == 3 else np.r_[F[:, [0, 1, 2]], F[:, [0, 2, 3]]]
    c = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]])
    for i in range(3):
        np.add.at(N, t[:, i], c)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def nrm(me):
    if "n" in me.A:
        n = me.A["n"]
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return normals(me.X[:, 0], me.F)


def offset(me, d):
    N = nrm(me)
    me = me.copy()
    me.X[:, 0] += N * (np.asarray(d).reshape(-1, 1) if np.ndim(d) else d)
    return me


def smooth(me, mask, times=10, rate=0.5):
    import scipy.sparse as sp

    F = me.F
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2)
    e = np.unique(np.sort(e, 1), axis=0)
    e = np.r_[e, e[:, ::-1]]
    A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (me.n, me.n))
    d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    r = rate * mask
    M = sp.diags(1 - r) + sp.diags(r / d) @ A
    me = me.copy()
    for _ in range(times):
        me.X, me.W, _a = combine(Mesh(me.X, me.W, {}, F), M)
    return me


def clip(me, f):
    """Keeps the part of a triangle mesh where f >= 0, cut on the exact line."""
    me = tri(me)
    F = me.F
    f = np.where(np.abs(f) < 1e-6, 1e-6, f)
    s = f[F] > 0
    c = s.sum(1)
    keep = F[c == 3]
    new = []
    key = {}
    pairs = []

    def cut(a, b):
        k = (min(a, b), max(a, b))
        if k not in key:
            t = f[k[0]] / (f[k[0]] - f[k[1]])
            if t < 0.03:
                key[k] = k[0]
            elif t > 0.97:
                key[k] = k[1]
            else:
                key[k] = me.n + len(pairs)
                pairs.append(k)
        return key[k]

    for t, si, ci in zip(
        F[(c == 1) | (c == 2)], s[(c == 1) | (c == 2)], c[(c == 1) | (c == 2)]
    ):
        if ci == 1:
            i = int(np.argmax(si))
            a, b, d = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            new.append((a, cut(a, b), cut(a, d)))
        else:
            i = int(np.argmin(si))
            a, b, d = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
            p, q = cut(a, b), cut(a, d)
            new += [(p, b, d), (p, d, q)]
    new = [t for t in new if len(set(t)) == 3]
    if pairs:
        P = np.array(pairs)
        w = f[P[:, 0]] / (f[P[:, 0]] - f[P[:, 1]])
        mix = lambda a: np.r_[
            a,
            a[P[:, 0]] * (1 - w).reshape((-1,) + (1,) * (a.ndim - 1))
            + a[P[:, 1]] * w.reshape((-1,) + (1,) * (a.ndim - 1)),
        ]
        me = Mesh(
            mix(me.X),
            mix(me.W),
            {k: mix(v) for k, v in me.A.items()},
            np.r_[keep, np.array(new).reshape(-1, 3)] if new else keep,
            me.slot,
        )
    else:
        me = Mesh(
            me.X,
            me.W,
            me.A,
            np.r_[keep, np.array(new).reshape(-1, 3)] if new else keep,
            me.slot,
        )
    return me.compact()


def rim(me, depth, where=None):
    """Folds open edges back toward the body so cloth has thickness."""
    F = me.F
    e = np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2)
    es = np.sort(e, 1)
    _, inv, cnt = np.unique(es, axis=0, return_inverse=True, return_counts=True)
    o = e[cnt[inv.ravel()] == 1]
    if where is not None:
        o = o[where[o[:, 0]] & where[o[:, 1]]]
    if not len(o):
        return me
    u = np.unique(o)
    N = nrm(me)
    X, W, A = me.rows(u)
    top = X.copy()
    X = X.copy()
    X[:, 0] -= N[u] * depth
    k = {a: i for i, a in enumerate(u)}
    a = np.array([k[i] for i in o[:, 0]])
    b = np.array([k[i] for i in o[:, 1]])
    n = me.n
    l = len(u)
    return Mesh(
        np.r_[me.X, top, X],
        np.r_[me.W, W, W],
        {q: np.r_[v, A[q], A[q]] for q, v in me.A.items()},
        np.r_[F, np.c_[n + b, n + a, n + l + a], np.c_[n + b, n + l + a, n + l + b]],
        me.slot,
    )
