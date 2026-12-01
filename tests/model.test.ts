import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  validateRabbits,
  filterRabbits,
  safePhoto,
  escapeHtml,
} from "../src/model";
const seed = validateRabbits(
  JSON.parse(
    await readFile(
      new URL("../public/data/rabbits.json", import.meta.url),
      "utf-8",
    ),
  ),
);
test("seed profiles are valid and every local photo exists", async () => {
  const rows = validateRabbits(seed);
  assert.equal(rows.length, 11);
  for (const r of rows)
    for (const p of r.photos)
      assert.ok(
        (await readFile(new URL("../public/" + p, import.meta.url))).length > 0,
      );
});
test("public directory excludes nonavailable profiles; staff retains them", () => {
  const rows = seed
    .slice(0, 4)
    .map((r, i) => ({
      ...r,
      status: (["available", "draft", "adopted", "on-hold"] as const)[i],
    }));
  assert.equal(filterRabbits(rows).length, 1);
  assert.equal(filterRabbits(rows, { staff: true }).length, 4);
});
test("search combines tags, text and filters", () => {
  assert.equal(
    filterRabbits(seed, {
      query: "celeste black",
      sex: "Female",
      location: "South Surrey",
      tag: "young",
    }).length,
    1,
  );
  assert.equal(
    filterRabbits(seed, { query: "celeste", sex: "Male" }).length,
    0,
  );
});
test("imports reject unsafe images, duplicate IDs and missing required fields", () => {
  assert.equal(safePhoto("javascript:alert(1)"), false);
  assert.equal(safePhoto("data:image/svg+xml;base64,PHN2Zz4="), false);
  assert.throws(() => validateRabbits([seed[0], seed[0]]));
  assert.throws(() => validateRabbits([{ ...seed[0], photos: [] }]));
  assert.throws(() => validateRabbits([{ ...seed[0], status: "publish" }]));
  assert.match(escapeHtml("<script>"), /&lt;script&gt;/);
});
