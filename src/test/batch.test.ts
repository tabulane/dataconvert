import { strict as assert } from "node:assert";
import { test } from "node:test";
import { planBatch } from "../batch";

test("plans conversions and skips same-format and unsupported files", () => {
  const plan = planBatch(["a.json", "b.yaml", "c.csv", "notes.txt", "d.yml"], "csv");
  assert.deepEqual(
    plan.candidates.map((c) => c.outputName),
    ["a.csv", "b.csv", "d.csv"]
  );
  assert.deepEqual(
    plan.skipped.map((s) => s.name),
    ["c.csv", "notes.txt"]
  );
});

test("disambiguates output name collisions", () => {
  // Same base name from different extensions targeting one format.
  const plan = planBatch(["data.json", "data.yaml", "data.JSON"], "csv");
  const names = plan.candidates.map((c) => c.outputName);
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length);
  assert.match(names[0], /^data\.csv$/);
});

test("records the detected source format for each candidate", () => {
  const plan = planBatch(["x.yaml", "y.json"], "csv");
  assert.deepEqual(
    plan.candidates.map((c) => c.source),
    ["yaml", "json"]
  );
});
