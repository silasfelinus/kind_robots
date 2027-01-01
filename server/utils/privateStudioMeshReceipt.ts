import { meshDigest, meshSha256 } from "./meshDeliveryReceipt";
import { MESH_IMPORT_PREFIX } from "./meshImportReceipt";

const PRODUCER = "owner-staged-glb";
const MAX_BYTES = 16 * 1024 * 1024;
const MAX_JSON = 1024 * 1024;
type Row = Record<string, unknown>;
const row = (value: unknown): Row | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Row)
    : null;
const integer = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max;
const ref = (value: unknown, records: readonly unknown[]): value is number =>
  integer(value, 0, records.length - 1);
const opaque = (value: unknown): value is string =>
  typeof value === "string" && /^[a-zA-Z0-9_-]{8,96}$/.test(value);

function objects(value: unknown, max: number): Row[] | null {
  if (!Array.isArray(value) || value.length > max || !value.every(row))
    return null;
  return value as Row[];
}

function embeddedOnly(doc: Row) {
  const queue: Array<[unknown, number]> = [[doc, 0]];
  let visited = 0;
  while (queue.length) {
    if (++visited > 32768) return false;
    const [value, depth] = queue.pop()!;
    if (depth > 40) return false;
    if (Array.isArray(value)) {
      if (queue.length + value.length > 32768) return false;
      for (const child of value) queue.push([child, depth + 1]);
    } else {
      const object = row(value);
      if (!object) continue;
      const keys = Object.keys(object);
      if (queue.length + keys.length > 32768) return false;
      for (const key of keys) {
        if (
          [
            "uri",
            "extensions",
            "extensionsUsed",
            "extensionsRequired",
          ].includes(key)
        )
          return false;
        queue.push([object[key], depth + 1]);
      }
    }
  }
  return true;
}

/** Metadata preflight only; it does not certify retargeting or rendering readiness. */
export function inspectPrivateStudioGlb(data: Buffer) {
  try {
    if (
      data.length < 32 ||
      data.length > MAX_BYTES ||
      data.toString("ascii", 0, 4) !== "glTF" ||
      data.readUInt32LE(4) !== 2 ||
      data.readUInt32LE(8) !== data.length
    )
      return null;
    const size = data.readUInt32LE(12),
      end = 20 + size;
    if (
      !integer(size, 4, MAX_JSON) ||
      size % 4 ||
      end + 8 > data.length ||
      data.readUInt32LE(16) !== 0x4e4f534a ||
      data.readUInt32LE(end + 4) !== 0x004e4942
    )
      return null;
    const binSize = data.readUInt32LE(end),
      remaining = data.length - end - 8;
    if (binSize !== remaining || binSize % 4 !== 0) return null;
    const doc = row(
      JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          data.subarray(20, end),
        ),
      ),
    );
    if (!doc || row(doc.asset)?.version !== "2.0" || !embeddedOnly(doc))
      return null;
    const buffers = objects(doc.buffers, 1);
    const bufferSize = buffers?.[0]?.byteLength;
    if (!integer(bufferSize, 1, binSize) || binSize - bufferSize > 3)
      return null;
    const nodes = objects(doc.nodes ?? [], 512);
    const meshes = objects(doc.meshes, 128);
    const views = objects(doc.bufferViews, 2048);
    const accessors = objects(doc.accessors, 2048);
    const skins = objects(doc.skins ?? [], 32);
    const clips = objects(doc.animations ?? [], 64);
    if (
      !nodes ||
      !meshes?.length ||
      !views?.length ||
      !accessors?.length ||
      !skins ||
      !clips
    )
      return null;
    for (const v of views) {
      const offset = v.byteOffset ?? 0;
      if (
        v.buffer !== 0 ||
        !integer(offset, 0, bufferSize) ||
        !integer(v.byteLength, 1, bufferSize - offset)
      )
        return null;
    }
    for (const a of accessors) {
      const offset = a.byteOffset ?? 0;
      const sizes: Record<string, number> = {
        SCALAR: 1,
        VEC2: 2,
        VEC3: 3,
        VEC4: 4,
        MAT4: 16,
      };
      const components: Record<number, number> = {
        5120: 1,
        5121: 1,
        5122: 2,
        5123: 2,
        5125: 4,
        5126: 4,
      };
      if (
        !ref(a.bufferView, views) ||
        !integer(a.count, 1, 1_000_000) ||
        typeof a.type !== "string" ||
        !Object.hasOwn(sizes, a.type) ||
        typeof a.componentType !== "number" ||
        !Object.hasOwn(components, a.componentType) ||
        a.sparse !== undefined
      )
        return null;
      const width = sizes[a.type]! * components[a.componentType]!;
      const view = views[a.bufferView]!,
        limit = view.byteLength as number;
      const stride = view.byteStride ?? width;
      if (
        !integer(offset, 0, limit) ||
        !integer(stride, width, 252) ||
        offset + (a.count - 1) * stride + width > limit
      )
        return null;
    }
    let triangles = 0;
    for (const m of meshes) {
      const primitives = objects(m.primitives, 64);
      if (!primitives?.length) return null;
      for (const p of primitives) {
        const attrs = row(p.attributes);
        if (
          !attrs ||
          !ref(attrs.POSITION, accessors) ||
          !Object.values(attrs).every((i) => ref(i, accessors)) ||
          (p.mode !== undefined && p.mode !== 4)
        )
          return null;
        const position = accessors[attrs.POSITION]!;
        if (position.type !== "VEC3" || position.componentType !== 5126)
          return null;
        let count = position.count as number;
        if (p.indices !== undefined) {
          if (!ref(p.indices, accessors)) return null;
          const index = accessors[p.indices]!;
          if (
            index.type !== "SCALAR" ||
            ![5121, 5123, 5125].includes(Number(index.componentType))
          )
            return null;
          count = index.count as number;
        }
        if (count % 3 !== 0) return null;
        triangles += count / 3;
        if (triangles > 100_000) return null;
      }
    }
    const joints = new Set<number>();
    for (const s of skins) {
      if (
        !Array.isArray(s.joints) ||
        !integer(s.joints.length, 1, 256) ||
        !s.joints.every((i) => ref(i, nodes)) ||
        new Set(s.joints).size !== s.joints.length ||
        (s.skeleton !== undefined && !ref(s.skeleton, nodes)) ||
        (s.inverseBindMatrices !== undefined &&
          !ref(s.inverseBindMatrices, accessors))
      )
        return null;
      for (const joint of s.joints) joints.add(joint);
    }
    if (joints.size > 256) return null;
    const parents = new Set<number>(),
      visiting = new Set<number>(),
      done = new Set<number>();
    const acyclic = (i: number): boolean => {
      if (visiting.has(i)) return false;
      if (done.has(i)) return true;
      visiting.add(i);
      for (const child of (nodes[i]!.children as number[]) ?? [])
        if (!acyclic(child)) return false;
      visiting.delete(i);
      done.add(i);
      return true;
    };
    for (const n of nodes) {
      if (
        (n.mesh !== undefined && !ref(n.mesh, meshes)) ||
        (n.skin !== undefined && (!ref(n.skin, skins) || n.mesh === undefined))
      )
        return null;
      if (n.children === undefined) continue;
      if (!Array.isArray(n.children) || n.children.length > 512) return null;
      for (const child of n.children) {
        if (!ref(child, nodes) || parents.has(child)) return null;
        parents.add(child);
      }
    }
    if (!nodes.every((_, i) => acyclic(i))) return null;
    for (const c of clips) {
      const samplers = objects(c.samplers, 256),
        channels = objects(c.channels, 256);
      if (
        !samplers?.length ||
        !channels?.length ||
        !samplers.every(
          (s) => ref(s.input, accessors) && ref(s.output, accessors),
        )
      )
        return null;
      for (const ch of channels) {
        const target = row(ch.target);
        if (
          !ref(ch.sampler, samplers) ||
          !target ||
          !ref(target.node, nodes) ||
          !["translation", "rotation", "scale", "weights"].includes(
            String(target.path),
          )
        )
          return null;
      }
    }
    return {
      triangles,
      skinned: nodes.some((n) => n.skin !== undefined),
      joints: joints.size,
      clips: clips.length,
    };
  } catch {
    return null;
  }
}

/** Supplied exclusively by a trusted, currently authorized server-side producer. */
export type PrivateStudioMaterial = {
  producer: typeof PRODUCER;
  ownerId: number;
  sourceDigest: string;
  rightsId: string;
  license: "owner-original" | "owner-authorized-private";
  status: "active" | "revoked";
  isMature: boolean;
  bytes: Buffer;
};

export type ReadPrivateStudioMaterial = (
  owner: number,
  digest: string,
) => Promise<PrivateStudioMaterial | null>;

export function authorizePrivateStudioImport(
  owner: number,
  reviewedDigest: string,
  title: string,
  source: PrivateStudioMaterial,
) {
  if (
    !integer(owner, 1, 2_147_483_647) ||
    owner !== source.ownerId ||
    source.producer !== PRODUCER ||
    source.status !== "active" ||
    source.isMature !== false ||
    !["owner-original", "owner-authorized-private"].includes(source.license) ||
    !opaque(source.rightsId) ||
    !meshDigest(reviewedDigest) ||
    reviewedDigest !== source.sourceDigest ||
    !Buffer.isBuffer(source.bytes) ||
    source.bytes.length > MAX_BYTES ||
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 80
  )
    return null;
  const inspected = inspectPrivateStudioGlb(source.bytes);
  if (!inspected || meshSha256(source.bytes) !== reviewedDigest) return null;
  const digest = meshSha256(
    Buffer.from(JSON.stringify([PRODUCER, owner, reviewedDigest])),
  );
  const attemptFingerprint = (MESH_IMPORT_PREFIX + digest).slice(0, 64);
  return {
    attemptFingerprint,
    payload: {
      media: "mesh-import" as const,
      attemptFingerprint,
      save: { isPublic: false as const, isMature: false as const },
      meshImport: {
        producer: PRODUCER,
        ownerId: owner,
        approvedBy: owner,
        visibility: "private" as const,
        sourceSha256: reviewedDigest,
        runtimeSha256: reviewedDigest,
        rightsId: source.rightsId,
        license: source.license,
        isMature: false as const,
        isPublic: false as const,
        title: title.trim(),
        bytes: source.bytes.length,
        ...inspected,
      },
    },
  };
}

export function privateStudioMeshEntry(payload: unknown) {
  try {
    const object = row(
      typeof payload === "string" ? JSON.parse(payload) : payload,
    );
    const item = row(object?.meshImport);
    const sharing = row(object?.save);
    return object?.media === "mesh-import" &&
      object.meshDeleted === undefined &&
      sharing?.isMature === false &&
      sharing.isPublic === false &&
      item?.producer === PRODUCER
      ? item
      : null;
  } catch {
    return null;
  }
}
