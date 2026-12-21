import { describe, expect, it } from "bun:test";
import { parsePastedFiles, projectPath, stripSharedRoot } from "./import-files";

describe("files brought into a project", () => {
  it("keeps a normal path and refuses escapes and secrets", () => {
    expect(projectPath("src/Token.sol")).toBe("src/Token.sol");
    expect(projectPath("./frontend/index.html")).toBe("frontend/index.html");
    expect(projectPath("../secret.txt")).toBeNull();
    expect(projectPath("node_modules/pkg/index.js")).toBeNull();
    expect(projectPath(".env")).toBeNull();
    expect(projectPath("app/.env.local")).toBeNull();
  });

  it("lifts a single root folder", () => {
    const stripped = stripSharedRoot({
      "my-app/src/A.sol": "a",
      "my-app/README.md": "b",
    });
    expect(stripped.rootName).toBe("my-app");
    expect(stripped.files).toEqual({ "src/A.sol": "a", "README.md": "b" });
  });

  it("splits a paste into files, or keeps one snippet", () => {
    const many = parsePastedFiles(
      "// file: src/A.sol\ncontract A {}\n// file: readme.md\nHi\n",
      "ignored.sol",
    );
    expect(many.files["src/A.sol"]).toContain("contract A");
    expect(many.files["readme.md"]).toBe("Hi\n");

    const one = parsePastedFiles("contract B {}", "src/B.sol");
    expect(one.files["src/B.sol"]).toContain("contract B");

    expect(parsePastedFiles("   ", "src/B.sol").error).toBeTruthy();
    expect(parsePastedFiles("code", "../x.sol").error).toBeTruthy();
  });
});
