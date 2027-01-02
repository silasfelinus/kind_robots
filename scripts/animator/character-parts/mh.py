"""Shared reader for the CC0 MakeHuman body data."""

import gzip, json, numpy as np
from pathlib import Path


class MH:
    def __init__(s, root):
        s.root = Path(root)
        s.v = []
        s.faces = {}
        s.uv = []
        cur = None
        for l in open(s.root / "3dobjs/base.obj"):
            p = l.split()
            if not p:
                continue
            if p[0] == "v":
                s.v.append([float(x) for x in p[1:4]])
            elif p[0] == "vt":
                s.uv.append([float(x) for x in p[1:3]])
            elif p[0] == "g":
                cur = p[1]
                s.faces.setdefault(cur, [])
            elif p[0] == "f":
                s.faces[cur].append(
                    [
                        tuple(int(y) - 1 if y else -1 for y in x.split("/")[:2])
                        for x in p[1:]
                    ]
                )
        s.v = np.array(s.v)
        s.uv = np.array(s.uv)
        s.groups = json.load(open(s.root / "mesh_metadata/basemesh_vertex_groups.json"))

    def target(s, name):
        d = np.zeros_like(s.v)
        f = s.root / "targets" / (name + ".target.gz")
        for l in gzip.open(f, "rt"):
            p = l.split()
            if len(p) == 4 and p[0][0] != "#":
                d[int(p[0])] = [float(x) for x in p[1:]]
        return d
