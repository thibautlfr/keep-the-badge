// Rebuilds src/data/glyphs.json: the outlines custom badges are drawn with, so they look the same on
// every machine (an SVG shown in an <img> cannot load a web font).
//
// The fonts are not in the repository. Download the variable Roboto.ttf and Montserrat.ttf from
// github.com/google/fonts (ofl/roboto and ofl/montserrat, both under the SIL Open Font License), and
// freeze each weight with fonttools. opentype.js can do it too, but it misreads some variations: the
// full stop of Roboto became a line and the Q of Montserrat collapsed.
//   fonttools varLib.instancer Roboto.ttf wght=500 wdth=100 -o fonts/roboto-500.ttf      (and 800)
//   fonttools varLib.instancer Montserrat.ttf wght=500 -o fonts/montserrat-500.ttf       (and 800)
//   pnpm glyphs fonts
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import opentype from "opentype.js";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: pnpm glyphs <folder of the four frozen fonts>");

const FACES = ["roboto-500", "roboto-800", "montserrat-500", "montserrat-800"];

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
for (const face of FACES) {
  const bytes = await readFile(path.join(folder, `${face}.ttf`));
  const font = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const scale = 1000 / font.unitsPerEm;
  const glyphs: Record<string, [number, string]> = {};
  for (const character of CHARACTERS) {
    const glyph = font.charToGlyph(character);
    if (glyph.index === 0) continue;
    glyphs[character] = [
      Math.round((glyph.advanceWidth ?? 0) * scale),
      outline(glyph.path.commands as Command[], scale),
    ];
  }
  const top = Math.max(...(font.charToGlyph("H").path.commands as Command[]).map(({ y }) => y ?? 0));
  faces[face] = { capHeight: Math.round(top * scale), glyphs };
}

await writeFile(path.join(import.meta.dirname, "../src/data/glyphs.json"), `${JSON.stringify(faces)}\n`);
console.log(`${String(FACES.length)} faces, ${String(CHARACTERS.length)} characters`);
