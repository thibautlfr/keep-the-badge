// What the original answered must be answered here too.
import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";
import { icons, retiredIcons } from "../src/data/icons.ts";
import { known } from "../scripts/check-addresses.ts";

it("keeps every icon that was served, even those Simple Icons removed", async () => {
  const served = (await readFile("tests/icon-slugs.txt", "utf8")).split("\n").filter(Boolean);
  const now = new Set([...icons, ...retiredIcons].map(({ slug }) => slug));
  // An upgrade of simple-icons that removes one: copy its path to src/data/retired-icons.json.
  expect(served.filter((slug) => !now.has(slug))).toEqual([]);
  expect(icons.filter(({ slug }) => retiredIcons.some((old) => old.slug === slug))).toEqual([]);
});

it("sends the pages and images that moved to their place", async () => {
  const lines = (await readFile("public/_redirects", "utf8")).split("\n").filter(Boolean);
  const rules = new Map(lines.map((line) => line.split(" ") as [string, string]));
  for (const from of ["/api", "/badges", "/company/*", "/legal/*", "/favicon.ico", "/favicon.png"])
    expect(rules.has(from), from).toBe(true);
  expect(rules.get("/images/badges/:name.png")).toBe("/images/badges/:name.svg");
});

it("asks a running site for the whole list", async () => {
  const addresses = await known();
  expect(addresses.size).toBeGreaterThan(380);
  expect(addresses.get("/images/featured/featured-uses-html.svg")).toBe("badge");
});
