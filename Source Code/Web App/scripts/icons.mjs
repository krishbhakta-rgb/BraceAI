// One-off: render the SVG favicon to the PWA icon PNGs. `node scripts/icons.mjs` from the Web App folder.
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, "..", "public");
const svg = readFileSync(join(pub, "favicon.svg"));
for (const size of [192, 512]) {
  await sharp(svg).resize(size, size).png().toFile(join(pub, `icon-${size}.png`));
  console.log(`icon-${size}.png`);
}
