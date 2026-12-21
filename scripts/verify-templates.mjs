// Compile and test every template contract, then build every template page.
//
//   node scripts/verify-templates.mjs
//
// Foundry (forge) must be on PATH, or at ~/.foundry/bin/forge. forge-std is
// cloned into templates/lib the first time, and is not part of the app.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templates = join(root, "templates");
const forgeStd = join(templates, "lib/forge-std");

function forgeBin() {
  const home = join(homedir(), ".foundry/bin/forge");
  if (process.env.FORGE_BIN && existsSync(process.env.FORGE_BIN)) return process.env.FORGE_BIN;
  if (existsSync(home)) return home;
  return "forge";
}

if (!existsSync(join(forgeStd, "src/Test.sol"))) {
  execFileSync(
    "git",
    ["clone", "--depth", "1", "https://github.com/foundry-rs/forge-std", forgeStd],
    { stdio: "inherit" },
  );
}

const ids = readdirSync(templates)
  .filter((name) => existsSync(join(templates, name, "foundry.toml")))
  .sort();

if (ids.length !== 10) {
  console.error(`Expected 10 templates, found ${ids.length}: ${ids.join(", ")}`);
  process.exit(1);
}

const forge = forgeBin();
let failed = false;

for (const id of ids) {
  const dir = join(templates, id);
  console.log(`\n== ${id}: forge test ==`);
  try {
    execFileSync(forge, ["test"], { cwd: dir, stdio: "inherit" });
  } catch {
    failed = true;
    continue;
  }
  console.log(`== ${id}: frontend build ==`);
  try {
    execFileSync("node", ["frontend/tooling/build.mjs"], { cwd: dir, stdio: "inherit" });
    const builtPath = join(dir, "frontend/tooling/out/index.html");
    const built = readFileSync(builtPath, "utf8");
    const title = readFileSync(join(dir, "frontend/index.html"), "utf8").match(
      /<title>([^<]+)<\/title>/,
    )?.[1];
    if (!built.includes("<style>") || !built.includes("<script>")) {
      throw new Error(`${id} frontend build is incomplete`);
    }
    if (title && !built.includes(title)) throw new Error(`${id} build dropped its title`);
    if (statSync(builtPath).size < 800) throw new Error(`${id} frontend build is too small`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    failed = true;
  } finally {
    rmSync(join(dir, "out"), { recursive: true, force: true });
    rmSync(join(dir, "cache"), { recursive: true, force: true });
    rmSync(join(dir, "frontend/tooling/out"), { recursive: true, force: true });
  }
}

if (failed) process.exit(1);
console.log(`\n${ids.length} templates compiled, tested and built.`);
