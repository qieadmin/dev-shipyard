import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";
import { createZip } from "./zip";
import { unzipProject } from "./unzip";

describe("unzip a project in the browser", () => {
  it("reads a stored zip and drops unsafe paths", async () => {
    const zip = createZip({
      "demo/index.html": "<h1>Hi</h1>\n",
      "demo/src/app.js": "console.log(1)\n",
      "demo/node_modules/left.js": "nope\n",
      "demo/../etc/passwd": "nope\n",
    });
    const read = await unzipProject(zip);
    expect(read.error).toBeUndefined();
    expect(read.files["index.html"]).toBe("<h1>Hi</h1>\n");
    expect(read.files["src/app.js"]).toBe("console.log(1)\n");
    expect(read.files["node_modules/left.js"]).toBeUndefined();
    expect(Object.values(read.files).join("")).not.toContain("passwd");
    expect(read.skipped).toBeGreaterThan(0);
  });

  it("unpacks a deflated zip", async () => {
    const dir = mkdtempSync(join(tmpdir(), "devstation-zip-"));
    try {
      writeFileSync(join(dir, "hello.txt"), "hello deflate\n");
      execFileSync("zip", ["-q", "pack.zip", "hello.txt"], { cwd: dir });
      const read = await unzipProject(new Uint8Array(readFileSync(join(dir, "pack.zip"))));
      expect(read.files["hello.txt"]).toBe("hello deflate\n");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses something that is not a zip", async () => {
    const read = await unzipProject(new TextEncoder().encode("hello"));
    expect(read.error).toBeTruthy();
    expect(read.files).toEqual({});
  });
});
