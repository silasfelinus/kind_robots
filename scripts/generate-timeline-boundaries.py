"""Extract bounded date shards from the pinned CC BY 4.0 Cliopatria data archive."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import zipfile

SHA = "20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003"
SHARDS = sorted(set(range(-3400, -999, 400)) | set(range(-1000, 499, 250)) | set(range(500, 1500, 100))
                | set(range(1500, 1800, 50)) | set(range(1800, 2025, 10)))
TOLERANCE = .23  # degrees; for orientation, never survey geometry
MAX_BYTES = 900_000


def reduce_line(points):
    keep = {0, len(points) - 1}
    todo = [(0, len(points) - 1)]
    while todo:
        begin, end = todo.pop()
        if end - begin <= 1:
            continue
        x, y = points[begin]
        ax, ay = points[end][0] - x, points[end][1] - y
        worst, found = TOLERANCE ** 2, None
        for i in range(begin + 1, end):
            dx, dy = points[i][0] - x, points[i][1] - y
            norm = ax * ax + ay * ay
            z = max(0, min(1, (dx * ax + dy * ay) / norm)) if norm else 0
            d = (dx - z * ax) ** 2 + (dy - z * ay) ** 2
            if d > worst:
                worst, found = d, i
        if found is not None:
            keep.add(found)
            todo.extend([(begin, found), (found, end)])
    result = []
    for i in sorted(keep):
        pair = [round(points[i][0] * 100), round(points[i][1] * 100)]
        if pair != result[-2:]:
            result.extend(pair)
    return result if len(result) >= 8 else []


def features(source):
    with zipfile.ZipFile(source).open("cliopatria.geojson") as file:
        for line in file:
            if not line.lstrip().startswith(b'{ "type": "Feature"'):
                continue
            row = json.loads(line.rstrip(b'\r\n,'))
            p, g = row['properties'], row['geometry']
            if p['Type'] != 'POLITY':
                continue  # relationships repeat their member outlines
            if not g or g['type'] not in {'Polygon', 'MultiPolygon'}:
                continue
            rings = g['coordinates'] if g['type'] == 'Polygon' else [
                ring for polygon in g['coordinates'] for ring in polygon]
            lines = [line for ring in rings if len(ring) >= 4 and (line := reduce_line(ring))]
            if lines:
                yield [p['FromYear'], p['ToYear'], lines]


def run(source, dest):
    with source.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != SHA:
            raise ValueError("Cliopatria archive does not match pinned upstream SHA256")
    rows = list(features(source))
    dest.mkdir(parents=True, exist_ok=True)
    for start, stop in zip(SHARDS, SHARDS[1:] + [2025]):
        payload = json.dumps([row for row in rows if row[1] >= start and row[0] < stop],
                             separators=(',', ':')).encode("ascii")
        if len(payload) > MAX_BYTES:
            raise ValueError(f"Shard {start} is too large ({len(payload)} bytes)")
        encoded = gzip.compress(payload, mtime=0)
        if len(encoded) > 200_000:
            raise ValueError(f"Compressed shard {start} exceeds the wire budget")
        (dest / f"{start}.bin").write_bytes(encoded)
        print(start, len(payload), len(encoded))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    run(args.archive, args.output)
