import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..", "..", "..");

function read(path: string) {
  return JSON.parse(readFileSync(join(root, path), "utf8")) as Record<string, unknown>;
}

describe("the Remix directory profile", () => {
  const required = ["name", "displayName", "version", "url", "icon", "location", "documentation"];

  for (const file of [
    "public/remix/profile.json",
    "docs/remix-directory-submission/profile.json",
  ]) {
    it(`${file} is QIE, on devstation.qie.digital, with Remix's required fields`, () => {
      const profile = read(file);
      for (const key of required) expect(profile[key], key).toBeTruthy();
      expect(profile.displayName).toBe("QIE Blockchain");
      expect(profile.maintainedBy).toBe("QIE Blockchain");
      expect(String(profile.url)).toBe("https://devstation.qie.digital/remix-plugin");
      expect(String(profile.documentation)).toBe("https://devstation.qie.digital/docs/remix");
      expect(String(profile.icon)).toMatch(/^https:\/\/devstation\.qie\.digital\/.+\.png$/);
      expect(String(profile.icon)).not.toMatch(/\.svg($|\?)/);
      expect(profile.location).toBe("sidePanel");
      expect(String(profile.description)).not.toContain("$QIE");
    });
  }
});
