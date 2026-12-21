// Rebuilds the PNG app icons and social preview from the official logo.
//   python3 scripts/brand-logo.py
const { spawnSync } = require("child_process");
const path = require("path");

const result = spawnSync("python3", ["scripts/brand-logo.py"], {
  stdio: "inherit",
  cwd: path.join(__dirname, ".."),
});
process.exit(result.status ?? 1);
