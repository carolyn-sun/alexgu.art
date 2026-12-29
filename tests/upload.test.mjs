import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

for (const backend of ["wrangler", "rclone"]) {
  for (const mode of ["same", "different", "error", "new"]) {
    test(`${backend}: ${mode}`, (t) => {
      const dir = mkdtempSync(join(tmpdir(), "sync-"));
      t.after(() => rmSync(dir, { recursive: true, force: true }));
      mkdirSync(join(dir, "docs"));
      mkdirSync(join(dir, "docs/set"));
      const file = join(dir, "docs/set/test.jpg");
      writeFileSync(file, "source");
      // Copy scripts so the test cannot source the operator's credentials.
      const runner = resolve("src/scripts/upload.sh");
      const script = join(dir, "upload.sh");
      copyFileSync(runner, script);
      writeFileSync(
        join(dir, backend === "wrangler" ? "npx" : "rclone"),
        `#!/bin/sh
if [ "$1" = wrangler ]; then
 case "$*" in *--remote*) ;; *) exit 2;; esac
 if [ "$4" = put ]; then touch uploaded; exit; fi
 if [ "$MODE" = new ] && [ ! -f uploaded ]; then echo "The specified key does not exist." >&2; exit 1; fi
fi
[ "$MODE" = error ] && exit 1
if [ "$MODE" = different ]; then printf other; else printf source; fi
`,
        { mode: 0o755 },
      );
      const result = spawnSync("bash", [script, backend], {
        cwd: dir,
        env: { PATH: `${dir}:/usr/bin:/bin`, MODE: mode },
      });
      const ok = ["same", "new"].includes(mode);
      assert.equal(result.status === 0, ok, result.stderr.toString());
      assert.equal(existsSync(file), !ok);
      assert.equal(
        existsSync(join(dir, "uploaded")),
        backend === "wrangler" && mode === "new",
      );
    });
  }
}
