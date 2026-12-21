import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "bun:test";
import { BUILTIN_TEMPLATES } from "./builtin-catalog";
import {
  builtinBody,
  includeTemplatePath,
  listBuiltinViews,
  readTemplateFiles,
} from "./builtin.server";
import { decodeBody } from "./templates.server";

const TEMPLATES = join(import.meta.dir, "../../../templates");

describe("built-in full-stack templates", () => {
  it("ships the ten homepage apps on disk", () => {
    expect(BUILTIN_TEMPLATES).toHaveLength(10);
    expect(new Set(BUILTIN_TEMPLATES.map((t) => t.id)).size).toBe(10);
    for (const template of BUILTIN_TEMPLATES) {
      const dir = join(TEMPLATES, template.id);
      expect(existsSync(join(dir, "foundry.toml"))).toBe(true);
      expect(existsSync(join(dir, "README.md"))).toBe(true);
      expect(existsSync(join(dir, "frontend/index.html"))).toBe(true);
      expect(existsSync(join(dir, "frontend/app.js"))).toBe(true);
      expect(existsSync(join(dir, "frontend/tooling/package.json"))).toBe(true);
      expect(existsSync(join(dir, "frontend/tooling/build.mjs"))).toBe(true);
    }
  });

  it("opens a contract, its tests and the page, never build output", () => {
    expect(includeTemplatePath("src/Token.sol")).toBe(true);
    expect(includeTemplatePath("frontend/tooling/build.mjs")).toBe(true);
    expect(includeTemplatePath("frontend/tooling/out/index.html")).toBe(false);
    expect(includeTemplatePath("out/Token.json")).toBe(false);
    expect(includeTemplatePath("cache/solidity-files-cache.json")).toBe(false);
    expect(includeTemplatePath("../outside.sol")).toBe(false);

    const files = readTemplateFiles("restaurant-loyalty");
    expect(files?.["src/RestaurantLoyalty.sol"]).toContain("contract RestaurantLoyalty");
    expect(files?.["test/RestaurantLoyalty.t.sol"]).toContain("forge-std/Test.sol");
    expect(files?.["frontend/index.html"]).toContain('id="app"');
    expect(Object.keys(files ?? {}).some((path) => path.split("/").includes("out"))).toBe(false);

    const views = listBuiltinViews();
    expect(views.map((view) => view.id)).toEqual(BUILTIN_TEMPLATES.map((t) => t.id));
    const decoded = decodeBody(builtinBody("agent-services") ?? "") as {
      files: Record<string, string>;
    };
    expect(decoded.files["src/AgentServices.sol"]).toContain("OctopusWork");
    expect(decoded.files["README.md"]).toContain("OctopusWork");
  });
});
