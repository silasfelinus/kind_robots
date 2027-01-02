import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { readEidoverseStudioModels } from "../../server/utils/eidoverseStudioCatalog.ts";

const source = JSON.parse(
  await readFile(
    new URL("../../server/utils/eidoverseCostumeSources.json", import.meta.url),
    "utf8",
  ),
);

test("projects only the 59 pinned GLBs and 58 matching original thumbnails, not avatars or clips", () => {
  const models = readEidoverseStudioModels(source);
  assert.equal(models.length, 59);
  assert.equal(models.filter((model) => model.thumbnail).length, 58);
  assert.ok(
    models.every(
      (model) =>
        model.sourceUrl.startsWith(
          source.repository +
            "/blob/" +
            source.treeSha +
            "/eidoverse/assets/models/",
        ) && model.sourceUrl.endsWith(".glb"),
    ),
  );
  const first = models.find(
    ({ id }) =>
      id === "apocalyptic_destroyed_rubble_debris_concrete_rebar_chunk",
  );
  assert.ok(first?.thumbnail?.endsWith("_preview.jpg"));
  assert.ok(first.thumbnail.includes(source.treeSha));
  assert.equal(models.find(({ id }) => id === "corn_cob_low")?.thumbnail, null);
  assert.ok(!models.some(({ id }) => id === "cheer" || id === "aletheia"));
});

test("fails closed on wrong paths, unmatched thumbnails, duplicate IDs and unpinned sources", () => {
  assert.throws(
    () => readEidoverseStudioModels({ ...source, treeSha: "main" }),
    /provenance/,
  );
  assert.throws(
    () =>
      readEidoverseStudioModels({
        ...source,
        modelPreviews: [
          {
            ...source.modelPreviews[0],
            path: "https://third-party.invalid/unknown_preview.jpg",
          },
        ],
      }),
    /preview/,
  );
  assert.throws(
    () =>
      readEidoverseStudioModels({
        ...source,
        modelPreviews: [
          {
            ...source.modelPreviews[0],
            path: "eidoverse/assets/models/unknown_preview.jpg",
          },
        ],
      }),
    /match/,
  );
  assert.throws(
    () =>
      readEidoverseStudioModels({
        ...source,
        entries: [
          ...source.entries,
          source.entries.find(({ kind }) => kind === "glb"),
        ],
      }),
    /entry/,
  );
});
