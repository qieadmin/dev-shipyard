import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const frontend = join(here, "..");
const html = readFileSync(join(frontend, "index.html"), "utf8");
const css = readFileSync(join(frontend, "styles.css"), "utf8");
const js = readFileSync(join(frontend, "app.js"), "utf8");
if (!html.includes('id="app"')) {
  console.error("index.html needs a div with id app");
  process.exit(1);
}
let built = html.replace(
  /<link rel="stylesheet" href="\.\/styles\.css"\s*\/?>/i,
  () => "<style>\n" + css + "\n</style>",
);
built = built.replace(
  /<script src="\.\/app\.js"><\/script>/i,
  () => "<script>\n" + js + "\n</script>",
);
if (built.includes("./styles.css") || built.includes("./app.js")) {
  console.error("build left an external asset");
  process.exit(1);
}
if (!built.includes("<style>") || built.length < 800) {
  console.error("build output is incomplete");
  process.exit(1);
}
const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), built);
console.log("built " + built.length + " bytes");
