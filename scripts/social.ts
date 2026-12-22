// Draws public/social.png (1280 × 640, link previews and GitHub's social preview) from the badges.
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { renderBadge, type Glyphs } from "../src/core/render.ts";
import { parseSpec } from "../src/core/spec.ts";

const root = path.join(import.meta.dirname, "..");
const glyphs = JSON.parse(await readFile(path.join(root, "src/data/glyphs.json"), "utf8")) as Glyphs;
const spec = parseSpec(
  new URLSearchParams("primaryLabel=keep the&secondaryLabel=badge&primaryBGColor=e36d25&secondaryBGColor=c9541d"),
);
if (typeof spec === "string") throw new Error(spec);

const [WIDTH, HEIGHT, MARGIN, GAP] = [1280, 640, 64, 16];
const title = await sharp(Buffer.from(renderBadge(spec, glyphs)), { density: 900 })
  .resize({ width: WIDTH - MARGIN * 2 })
  .toBuffer({ resolveWithObject: true });

const rows = [
  ["built-with-love", "made-with-python", "powered-by-coffee", "uses-git"],
  ["contains-technical-debt", "works-on-my-machine", "gluten-free", "made-with-rust"],
];
const layers: OverlayOptions[] = [{ input: title.data, left: MARGIN, top: 96 }];
let top = 96 + title.info.height + 56;
for (const names of rows) {
  const drawn = await Promise.all(
    names.map(async (name) =>
      sharp(await readFile(path.join(root, `badges/${name}.svg`)), { density: 300 })
        .resize({ height: 54 })
        .toBuffer({ resolveWithObject: true }),
    ),
  );
  let left = MARGIN;
  for (const { data, info } of drawn) {
    if (left + info.width > WIDTH - MARGIN) break;
    layers.push({ input: data, left, top });
    left += info.width + GAP;
  }
  top += 54 + GAP;
}
await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#1b1c20" } })
  .composite(layers)
  .png({ compressionLevel: 9, palette: true })
  .toFile(path.join(root, "public/social.png"));
