import { strict as assert } from "node:assert";
import { test } from "node:test";
import { convert, detectFormat } from "../convert";

test("detects format from extension and content", () => {
  assert.equal(detectFormat("a,b\n1,2", "x.csv"), "csv");
  assert.equal(detectFormat("[1,2]"), "json");
  assert.equal(detectFormat("name: test\nvalue: 1"), "yaml");
  assert.equal(detectFormat("a\tb\n1\t2"), "tsv");
});

test("JSON to CSV quotes cells that need it", () => {
  const { text, recordCount } = convert('[{"name":"a,b","note":"he said \\"hi\\""}]', "json", "csv");
  assert.equal(recordCount, 1);
  assert.match(text, /^name,note\n"a,b","he said ""hi"""\n$/);
});

test("CSV to JSON infers numbers and booleans and keeps quoted commas", () => {
  const { text } = convert('name,age,admin\n"Smith, Ann",42,true\n', "csv", "json");
  assert.deepEqual(JSON.parse(text), [{ name: "Smith, Ann", age: 42, admin: true }]);
});

test("YAML to JSON", () => {
  const { text } = convert("name: test\ncount: 3\n", "yaml", "json");
  assert.deepEqual(JSON.parse(text), { name: "test", count: 3 });
});

test("JSON to YAML", () => {
  const { text } = convert('{"name":"test","count":3}', "json", "yaml");
  assert.match(text, /name: test/);
  assert.match(text, /count: 3/);
});

test("free record limit truncates and reports it", () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ n: i }));
  const { text, recordCount, truncated } = convert(JSON.stringify(rows), "json", "csv", { maxRecords: 2 });
  assert.equal(recordCount, 5);
  assert.equal(truncated, true);
  // header + 2 rows + trailing newline
  assert.equal(text.trim().split("\n").length, 3);
});

test("CSV with quoted newlines parses as one field", () => {
  const { text } = convert('name,note\nAnn,"line1\nline2"\n', "csv", "json");
  assert.deepEqual(JSON.parse(text), [{ name: "Ann", note: "line1\nline2" }]);
});
