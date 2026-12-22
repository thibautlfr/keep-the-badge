import { expect, it } from "vitest";
import data from "../src/data/glyphs.json";

interface Face {
  capHeight: number;
  glyphs: Record<string, [advance: number, outline: string]>;
}
const faces = Object.entries(data as unknown as Record<string, Face>);

/** Heights of an outline's points: every command here is absolute, so numbers go by pairs of x and y. */
const heights = (outline: string): number[] =>
  (outline.match(/-?\d+/g) ?? []).filter((_, index) => index % 2 === 1).map((y) => -Number(y));

it.each(faces)("%s has no broken outline", (_, { capHeight, glyphs }) => {
  for (const [character, [, outline]] of Object.entries(glyphs)) {
    for (const y of heights(outline)) {
      expect(y, character).toBeGreaterThan(-320);
      expect(y, character).toBeLessThan(1100);
    }
  }
  // The characters opentype.js got wrong when it froze the weight itself.
  const top = (character: string): number => Math.max(...heights(glyphs[character]?.[1] ?? ""));
  expect(top(".")).toBeLessThan(capHeight / 3);
  expect(top("É")).toBeGreaterThan(capHeight * 1.1);
  expect(Math.abs(top("Q") - top("O"))).toBeLessThan(5);
});
