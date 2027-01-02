"""Make copies of the adult studio bases whose face picture is at the front.

The originals wrap the face picture so its middle lands on the figure's left.
Each copy turns that picture a quarter of the way round and changes nothing
else, so the mesh, skeleton, weights and clothing stay byte for byte the same.
Run with:

  python3 scripts/adult-studio/face_front.py
"""

import json
import struct
from pathlib import Path

SET = Path(__file__).resolve().parents[2] / "public" / "holodeck" / "sets" / "adult-studio"
QUARTER_TURN = 0.25
FLOAT = 5126


def face_forward(source: bytes) -> bytes:
    json_length = struct.unpack_from("<I", source, 12)[0]
    doc = json.loads(source[20 : 20 + json_length])
    data_start = 20 + json_length + 8
    face = next(node for node in doc["nodes"] if node.get("name") == "face")
    (primitive,) = doc["meshes"][face["mesh"]]["primitives"]
    accessor = doc["accessors"][primitive["attributes"]["TEXCOORD_0"]]
    view = doc["bufferViews"][accessor["bufferView"]]
    if accessor["componentType"] != FLOAT or "byteStride" in view or "min" in accessor:
        raise ValueError("Unexpected face texture layout")
    start = data_start + view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    copy = bytearray(source)
    for vertex in range(accessor["count"]):
        across = struct.unpack_from("<f", copy, start + vertex * 8)[0]
        struct.pack_into("<f", copy, start + vertex * 8, across + QUARTER_TURN)
    return bytes(copy)


def main() -> None:
    for kind in ("female", "male"):
        source = (SET / f"{kind}-base.glb").read_bytes()
        (SET / f"{kind}-base-front.glb").write_bytes(face_forward(source))


if __name__ == "__main__":
    main()
