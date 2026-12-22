import { readdir } from "node:fs/promises";
import { expect, it } from "vitest";
import { problemsIn } from "../scripts/check-badges.ts";
import { badges } from "../src/data/catalog.ts";

it("lists every file in the catalogue (run pnpm catalog)", async () => {
  const files = [...(await readdir("badges")), ...(await readdir("badges/featured"))].filter((file) =>
    file.endsWith(".svg"),
  );
  expect(badges.map(({ name }) => `${name}.svg`).sort()).toEqual(files.sort());
});

it("rejects an SVG that does more than draw", () => {
  for (const inner of [
    "<script>1</script>",
    '<rect onload="x()"/>',
    '<a href="https://example.com"/>',
    '<image href="data:,"/>',
    "<style>@import 'x'</style>",
    '<rect fill="url(https://example.com)"/>',
  ])
    expect(problemsIn(`<svg xmlns="http://www.w3.org/2000/svg">${inner}</svg>`), inner).not.toHaveLength(0);
  expect(
    problemsIn('<svg xmlns="http://www.w3.org/2000/svg"><use href="#a"/><rect fill="url(#b)"/></svg>'),
  ).toHaveLength(0);
});
