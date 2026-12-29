import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

for (const [files, expected] of [
  [["a-b.jpg", "a_b.jpg"], null],
  [["a.jpg", "a.png"], null],
  [["a(1).jpg"], null],
  [
    ["IMG 1.jpg", "b_lq.jpeg"],
    ["IMG1.jpg", "b_lq.jpeg"],
  ],
]) {
  test(`normalize ${files.join(", ")}`, (t) => {
    const cwd = mkdtempSync(join(tmpdir(), "normalize-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const folder = join(cwd, "docs", "album");
    mkdirSync(folder, { recursive: true });
    for (const file of files) writeFileSync(join(folder, file), file);
    const result = spawnSync(
      process.execPath,
      [resolve("src/scripts/normalize.mjs")],
      { cwd },
    );
    assert.equal(result.status === 0, Boolean(expected));
    assert.deepEqual(readdirSync(folder).sort(), expected ?? files);
  });
}
