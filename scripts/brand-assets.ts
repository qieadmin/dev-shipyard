// Rebuilds every DevStation brand file from the official logo artwork.
//   python3 scripts/brand-logo.py
//
// Kept so older docs that mention this script still have a working entry point.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const result = spawnSync("python3", ["scripts/brand-logo.py"], {
  stdio: "inherit",
  cwd: root,
});
process.exit(result.status ?? 1);
