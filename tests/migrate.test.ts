import { describe, expect, it } from "vitest";
import { migrate, type Mode } from "../src/core/migrate.ts";
import { badges } from "../src/data/catalog.ts";
import addresses from "./addresses.json";

const host = "https://badges.example";
const original = "https://github.com/example/original";
const run = (text: string, mode: Mode = "hosted") => migrate(text, { mode, badges, host, original });

describe("migrate", () => {
  it("changes only the host of a badge, and points its link home", () => {
    const { text } = run(
      "[![forthebadge](https://forthebadge.com/images/badges/built-with-love.svg)](https://forthebadge.com)",
    );
    expect(text).toBe(`[![forthebadge](${host}/images/badges/built-with-love.svg)](${host}/)`);
  });

  it("understands every form of the address", () => {
    for (const from of [
      "http://ForTheBadge.com/images/badges/built-with-love.svg",
      "//forthebadge.com/badges/built-with-love.svg",
      "https://www.forthebadge.com/images/badges/Built-With-Love.svg",
      "https://forthebadge.com/images/badges/built-with-love.png",
    ])
      expect(run(from).text).toBe(`${host}/images/badges/built-with-love.svg`);
  });

  it("repairs the featured badges, whose old address had stopped working", () => {
    expect(run("https://forthebadge.com/images/featured/featured-uses-html.svg").text).toBe(
      `${host}/images/featured/featured-uses-html.svg`,
    );
  });

  it("keeps the query of a custom badge as it was written, entities included", () => {
    const query = "/api/badges/generate?panels=2&amp;primaryLabel=A&amp;secondaryLabel=B";
    expect(run(`<img src="https://forthebadge.com${query}">`).text).toBe(`<img src="${host}${query}">`);
  });

  it("migrates a custom badge with a blank panel", () => {
    const blank = (left: string, right: string): string =>
      `https://forthebadge.com/api/badges/generate?primaryLabel=${left}&secondaryLabel=${right}`;
    expect(run(blank("%20", "linux")).unknown).toHaveLength(0);
    expect(run(blank("+", "linux"), "shields").text).toContain("/badge/-linux-389AD5?");
    expect(run(blank("linux", "+"), "shields").text).toContain("/badge/-linux-31C4F3?");
  });

  it("leaves unknown badges and lookalike hosts alone", () => {
    for (const text of [
      "https://forthebadge.com/images/badges/never-existed.svg",
      "https://forthebadge.com.example/images/badges/built-with-love.svg",
      "https://notforthebadge.com/images/badges/built-with-love.svg",
      "https://img.shields.io/badge/a-b-red?style=for-the-badge",
    ])
      expect(run(text).text).toBe(text);
    expect(run("https://forthebadge.com/images/badges/never-existed.svg").unknown).toHaveLength(1);
  });

  it("leaves the punctuation around an address in place", () => {
    expect(run("See https://forthebadge.com.").text).toBe(`See ${host}/.`);
    expect(run("https://forthebadge.com/images/badges/uses-git.svg&#41;").text).toBe(
      `${host}/images/badges/uses-git.svg&#41;`,
    );
    expect(run("`https://forthebadge.com/`").text).toBe(`\`${host}/\``);
  });

  it("lists the files to copy once each", () => {
    const badge = "https://forthebadge.com/images/badges/uses-git.svg";
    const custom = "https://forthebadge.com/api/badges/generate?primaryLabel=a&secondaryLabel=b";
    const { text, files } = run(`${badge} ${badge} ${custom}`, "copied");
    expect(files).toHaveLength(2);
    expect(text).toMatch(
      /^\.github\/badges\/uses-git\.svg \.github\/badges\/uses-git\.svg \.github\/badges\/custom-a-b-\w+\.svg$/,
    );
  });

  it("writes the closest Shields.io badge", () => {
    expect(run("https://forthebadge.com/images/badges/ages-20-30.svg", "shields").text).toBe(
      "https://img.shields.io/badge/ages-20--30-5593c8?style=for-the-badge&labelColor=a7bfc1",
    );
  });

  it("is stable: migrating twice changes nothing more", () => {
    const once = run(addresses.join("\n")).text;
    expect(run(once).text).toBe(once);
  });

  it("handles the addresses found in public READMEs", () => {
    for (const mode of ["hosted", "copied", "shields"] as const) {
      const { text, unknown } = run(addresses.join("\n"), mode);
      const left = text.split("\n").filter((line) => /forthebadge\.com/i.test(line));
      expect(left.length).toBe(unknown.length);
      expect(unknown.length / addresses.length).toBeLessThan(0.05);
    }
  });
});
