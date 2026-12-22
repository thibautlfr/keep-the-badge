// Rebuilds src/data/glyphs.json: the outlines custom badges are drawn with, so they look the same on
// every machine (an SVG shown in an <img> cannot load a web font).
//
// The two variable fonts are not in the repository. Download them from github.com/google/fonts
// (ofl/roboto and ofl/montserrat, both under the SIL Open Font License), then:
//   pnpm glyphs path/to/Roboto.ttf path/to/Montserrat.ttf
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import opentype from "opentype.js";

const [roboto, montserrat] = process.argv.slice(2);
if (!roboto || !montserrat) throw new Error("Usage: pnpm glyphs <Roboto.ttf> <Montserrat.ttf>");

const FACES = [
  { face: "roboto-500", file: roboto, wght: 500 },
  { face: "roboto-800", file: roboto, wght: 800 },
  { face: "montserrat-500", file: montserrat, wght: 500 },
  { face: "montserrat-800", file: montserrat, wght: 800 },
];

/** Basic Latin, Latin-1, and the punctuation that word processors insert. */
const CHARACTERS = [
  ...Array.from({ length: 0x7f - 0x20 }, (_, i) => 0x20 + i),
  ...Array.from({ length: 0x100 - 0xa1 }, (_, i) => 0xa1 + i),
  0x2013,
  0x2014,
  0x2018,
  0x2019,
  0x201c,
  0x201d,
  0x2022,
  0x2026,
  0x20ac,
  0x2122,
].map((code) => String.fromCodePoint(code));

type Command = { type: string } & Partial<Record<"x" | "y" | "x1" | "y1" | "x2" | "y2", number>>;

/** Path data on a 1000-unit em, y pointing down. */
function outline(commands: Command[], scale: number): string {
  const n = (value = 0): string => String(Math.round(value * scale));
  return commands
    .map(({ type, x, y: up, x1, y1: up1, x2, y2: up2 }) => {
      const [y, y1, y2] = [-(up ?? 0), -(up1 ?? 0), -(up2 ?? 0)];
      if (type === "Z") return "Z";
      if (type === "Q") return `Q${n(x1)} ${n(y1)} ${n(x)} ${n(y)}`;
      if (type === "C") return `C${n(x1)} ${n(y1)} ${n(x2)} ${n(y2)} ${n(x)} ${n(y)}`;
      return `${type}${n(x)} ${n(y)}`;
    })
    .join("");
}

const faces: Record<string, unknown> = {};
for (const { face, file, wght } of FACES) {
  const bytes = await readFile(file);
  const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  font.variation.set({ wght });
  const scale = 1000 / font.unitsPerEm;
  const glyphs: Record<string, [number, string]> = {};
  for (const character of CHARACTERS) {
    const glyph = font.charToGlyph(character);
    if (glyph.index === 0) continue;
    const drawn = font.variation.getTransform(glyph, { wght });
    glyphs[character] = [Math.round(drawn.advanceWidth * scale), outline(drawn.path.commands as Command[], scale)];
  }
  const capital = font.variation.getTransform(font.charToGlyph("H"), { wght });
  const top = Math.max(...(capital.path.commands as Command[]).map(({ y }) => y ?? 0));
  faces[face] = { capHeight: Math.round(top * scale), glyphs };
}

await writeFile(path.join(import.meta.dirname, "../src/data/glyphs.json"), `${JSON.stringify(faces)}\n`);
console.log(`${String(FACES.length)} faces, ${String(CHARACTERS.length)} characters`);
