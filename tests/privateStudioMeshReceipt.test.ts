import assert from "node:assert/strict";
import { test } from "node:test";
import { meshSha256 } from "../server/utils/meshDeliveryReceipt";
import {
  authorizePrivateStudioImport,
  inspectPrivateStudioGlb,
  type PrivateStudioMaterial,
} from "../server/utils/privateStudioMeshReceipt";
import { inspectStudioImport } from "../server/utils/studioMeshImport";

function glb(extra: Record<string, unknown> = {}) {
  const doc = {
    asset: { version: "2.0" },
    buffers: [{ byteLength: 64 }],
    bufferViews: [{ buffer: 0, byteLength: 64 }],
    accessors: [
      { bufferView: 0, type: "VEC3", componentType: 5126, count: 3 },
      {
        bufferView: 0,
        byteOffset: 36,
        type: "SCALAR",
        componentType: 5126,
        count: 1,
      },
      {
        bufferView: 0,
        byteOffset: 40,
        type: "VEC3",
        componentType: 5126,
        count: 1,
      },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }, {}],
    ...extra,
  };
  const json = Buffer.from(JSON.stringify(doc));
  const size = (json.length + 3) & ~3;
  const output = Buffer.alloc(28 + size + 64);
  output.write("glTF");
  output.writeUInt32LE(2, 4);
  output.writeUInt32LE(output.length, 8);
  output.writeUInt32LE(size, 12);
  output.writeUInt32LE(0x4e4f534a, 16);
  output.fill(32, 20, 20 + size);
  json.copy(output, 20);
  output.writeUInt32LE(64, 20 + size);
  output.writeUInt32LE(0x004e4942, 24 + size);
  return output;
}

function source(
  overrides: Partial<PrivateStudioMaterial> = {},
): PrivateStudioMaterial {
  const bytes = glb({
    nodes: [{ mesh: 0, skin: 0 }, {}],
    skins: [{ joints: [1] }],
    animations: [
      {
        samplers: [{ input: 1, output: 2 }],
        channels: [{ sampler: 0, target: { node: 1, path: "translation" } }],
      },
    ],
  });
  return {
    producer: "owner-staged-glb",
    ownerId: 1,
    sourceDigest: meshSha256(bytes),
    rightsId: "approved-receipt-1",
    license: "owner-original",
    status: "active",
    isMature: false,
    bytes,
    ...overrides,
  };
}

test("bounded self-contained model preflight catches bad external resources, indices, cycles and truncation", () => {
  assert.deepEqual(inspectPrivateStudioGlb(glb()), {
    triangles: 1,
    skinned: false,
    joints: 0,
    clips: 0,
  });
  assert.deepEqual(inspectPrivateStudioGlb(source().bytes), {
    triangles: 1,
    skinned: true,
    joints: 1,
    clips: 1,
  });
  assert.equal(
    inspectPrivateStudioGlb(glb({ images: [{ uri: "../external.png" }] })),
    null,
  );
  assert.equal(
    inspectPrivateStudioGlb(glb({ skins: [{ joints: [2] }] })),
    null,
  );
  assert.equal(
    inspectPrivateStudioGlb(
      glb({ nodes: [{ children: [1] }, { children: [0] }] }),
    ),
    null,
  );
  assert.equal(
    inspectPrivateStudioGlb(
      glb({ bufferViews: [{ buffer: 0, byteLength: 65 }] }),
    ),
    null,
  );
  assert.equal(inspectPrivateStudioGlb(glb().subarray(0, -1)), null);
  assert.equal(
    inspectPrivateStudioGlb(
      glb({
        animations: [{ samplers: [{ input: 0, output: 3 }], channels: [{}] }],
      }),
    ),
    null,
  );
});

test("explicit owner proof is stable, separate from Fab, and closed to revoked, changed and mature inputs", () => {
  const record = source();
  const approve = (candidate = record, owner = 1, title = "Fixture") =>
    authorizePrivateStudioImport(owner, record.sourceDigest, title, candidate);
  const accepted = approve();
  assert.ok(accepted);
  assert.equal(
    approve(record, 1, "Renamed")?.attemptFingerprint,
    accepted.attemptFingerprint,
  );
  assert.notEqual(
    approve(source({ ownerId: 2 }), 2)?.attemptFingerprint,
    accepted.attemptFingerprint,
  );
  assert.deepEqual(accepted.payload.save, { isPublic: false, isMature: false });
  assert.ok(!("objectPath" in accepted.payload.meshImport));
  assert.equal(approve(record, 2), null);
  assert.equal(approve(source({ isMature: true })), null);
  assert.equal(approve(source({ isMature: undefined })), null);
  assert.equal(approve(source({ status: "revoked" })), null);
  const changed = Buffer.from(record.bytes);
  changed[changed.length - 1] = changed.at(-1)! ^ 1;
  assert.equal(approve(source({ bytes: changed })), null);
});

test("canonical Studio lookup opens exact owner imports only with an active trusted producer", async () => {
  const privateSource = source();
  const accepted = authorizePrivateStudioImport(
    1,
    privateSource.sourceDigest,
    "Fixture",
    privateSource,
  )!;
  const saved = { id: 17, userId: 1, ...accepted };
  const unusedUnrealStorage = { root: "/unused", ledger: "/unused" };
  let reads = 0;
  const options = {
    runtime: true,
    readPrivate: async (owner: number, digest: string) => {
      reads++;
      assert.equal(owner, 1);
      assert.equal(digest, privateSource.sourceDigest);
      return privateSource;
    },
  };
  assert.equal(await inspectStudioImport(saved, 1, unusedUnrealStorage), null);
  assert.equal(
    await inspectStudioImport(saved, 2, unusedUnrealStorage, options),
    null,
  );
  assert.equal(reads, 0);
  const opened = await inspectStudioImport(
    saved,
    1,
    unusedUnrealStorage,
    options,
  );
  assert.deepEqual(opened?.data, privateSource.bytes);
  assert.equal(opened?.item.id, 17);
  assert.equal(reads, 1);
  assert.equal(
    await inspectStudioImport(saved, 1, unusedUnrealStorage, {
      readPrivate: async () => ({ ...privateSource, status: "revoked" }),
    }),
    null,
  );
  assert.equal(
    await inspectStudioImport(saved, 1, unusedUnrealStorage, {
      readPrivate: async () => ({
        ...privateSource,
        rightsId: "other-receipt",
      }),
    }),
    null,
  );
  const publicPayload = {
    ...accepted.payload,
    meshImport: { ...accepted.payload.meshImport, isPublic: true },
  };
  assert.equal(
    await inspectStudioImport(
      { ...saved, payload: publicPayload },
      1,
      unusedUnrealStorage,
      options,
    ),
    null,
  );
});
