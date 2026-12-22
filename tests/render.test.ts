import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { onRequestGet, onRequestHead } from "../functions/api/badges/generate.ts";
import { renderBadge, type Glyphs } from "../src/core/render.ts";
import { parseSpec } from "../src/core/spec.ts";
import glyphData from "../src/data/glyphs.json";
import addresses from "./addresses.json";

const glyphs = glyphData as unknown as Glyphs;
const draw = (query: string): string => {
  const spec = parseSpec(new URLSearchParams(query));
  if (typeof spec === "string") throw new Error(spec);
  return renderBadge(spec, glyphs, { python: "M0 0h24v24H0z" });
};
const context = (query: string): Parameters<typeof onRequestGet>[0] => ({
  request: new Request(`https://badges.example/api/badges/generate?${query}`),
  env: {
    ASSETS: {
      fetch: (url) =>
        Promise.resolve(
          url.pathname === "/icons/python.json"
            ? Response.json({ path: "M0 0h24v24H0z" })
            : new Response("", { status: 404 }),
        ),
    },
  },
});
const request = (query: string) => onRequestGet(context(query));

describe("renderBadge", () => {
  it("never lets a parameter become markup", () => {
    const attack = `"><script>alert(1)</script><x y='`;
    const fields = [
      "Label",
      "BGColor",
      "TextColor",
      "FontFamily",
      "FontWeight",
      "FontSize",
      "LetterSpacing",
      "TextTransform",
      "Icon",
      "IconColor",
      "IconPosition",
      "TextRotation",
      "TextShadowColor",
      "TextShadowOffsetX",
      "TextShadowOffsetY",
      "TextShadowBlur",
    ];
    for (const extra of ["", "漢"]) {
      const query = new URLSearchParams({ scale: attack, borderRadius: attack });
      for (const side of ["primary", "secondary"])
        for (const field of fields) query.set(side + field, attack + (field === "Label" ? extra : ""));
      const svg = draw(query.toString());
      expect(svg).not.toMatch(/<script|<x/i);
      expect(svg.match(/<\w+/g)?.every((tag) => ["<svg", "<title", "<g", "<path", "<text"].includes(tag))).toBe(true);
    }
  });

  it("clamps sizes", () => {
    const svg = draw("primaryLabel=a&secondaryLabel=b&scale=99999&primaryFontSize=1e9&primaryLetterSpacing=1e9");
    expect(Number(/height="(\d+)"/.exec(svg)?.[1])).toBe(140);
  });

  it("turns the words and gives them a shadow, within bounds", () => {
    const words = "primaryLabel=a&secondaryLabel=b";
    const svg = draw(
      `${words}&primaryTextRotation=-6&secondaryTextShadowColor=%23000&secondaryTextShadowBlur=1e9&secondaryTextShadowOffsetX=2`,
    );
    expect(svg).toMatch(/<g transform="rotate\(-6 [\d.]+ 17\.5\)">/);
    expect(svg).toContain('<feDropShadow dx="2" dy="0" stdDeviation="10" flood-color="#000"/>');
    expect(svg).toContain('filter="url(#s1)"');
    // The original drew nothing for a shadow without a colour, or without an offset and a blur.
    expect(draw(`${words}&primaryTextShadowBlur=2&secondaryTextShadowColor=%23000`)).toBe(draw(words));
    const attack = encodeURIComponent('#000"/><script>');
    expect(draw(`${words}&primaryTextShadowColor=${attack}&primaryTextShadowBlur=2`)).toBe(draw(words));
  });

  it("gives the third panel the letters the original gave it", () => {
    const spec = parseSpec(new URLSearchParams("panels=3&primaryLabel=a&secondaryLabel=b&tertiaryLabel=c"));
    expect(typeof spec === "string" ? spec : spec.panels.map(({ face }) => face)).toEqual([
      "roboto-500",
      "montserrat-800",
      "roboto-500",
    ]);
  });

  it("draws words close to the size of the original static badges", async () => {
    const { width } = await sharp(Buffer.from(draw("primaryLabel=built with&secondaryLabel=science"))).metadata();
    expect(Math.abs(width - 208)).toBeLessThan(12);
  });

  it("draws a panel without words, as the original did", async () => {
    const width = async (query: string): Promise<number> => (await sharp(Buffer.from(draw(query))).metadata()).width;
    const words = await width("primaryLabel=a&secondaryLabel=b");
    const blank = await width("primaryLabel=%20&secondaryLabel=b");
    expect(blank).toBeGreaterThan(45);
    expect(blank).toBeLessThan(words);
    expect(draw("primaryLabel=%20&primaryIcon=python&secondaryLabel=b")).toContain("M0 0h24v24H0z");
    expect(parseSpec(new URLSearchParams("primaryLabel=&secondaryLabel=b"))).toBe("primaryLabel is missing.");
  });

  it("draws a single panel when asked, never at the cost of a second label", () => {
    const panels = (query: string): number => (draw(query).match(/<path fill="#\w+" d="M/g) ?? []).length;
    expect(panels("panels=1&primaryLabel=kotlin&primaryIcon=python")).toBe(1);
    expect(panels("panels=1&primaryLabel=made+with&secondaryLabel=kotlin")).toBe(2);
    expect(parseSpec(new URLSearchParams("primaryLabel=kotlin"))).toBe("secondaryLabel is missing.");
  });

  it("draws every custom badge found in public READMEs", async () => {
    const queries = addresses
      .filter((address) => address.includes("/generate?"))
      .map((address) => address.slice(address.indexOf("?") + 1).replaceAll("&amp;", "&"))
      // GitHub's search cuts its excerpts, sometimes before the second label
      .filter((query) => /primaryLabel=[^&]/.test(query) && /secondaryLabel=[^&]/.test(query));
    expect(queries.length).toBeGreaterThan(20);
    for (const query of queries) {
      const { width, height } = await sharp(Buffer.from(draw(query))).metadata();
      expect(width).toBeGreaterThan(20);
      expect(height).toBeGreaterThan(8);
    }
  });
});

describe("the function", () => {
  it("answers with an SVG that can only paint itself", async () => {
    const response = await request("primaryLabel=made with&secondaryLabel=python&secondaryIcon=python");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(response.headers.get("Content-Security-Policy")).toContain("sandbox");
    expect(await response.text()).toContain("M0 0h24v24H0z");
  });

  it("answers a link checker", async () => {
    const response = await onRequestHead(context("primaryLabel=a&secondaryLabel=b"));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });

  it("does without an icon it does not know", async () => {
    expect((await request("primaryLabel=a&secondaryLabel=b&primaryIcon=../../x")).status).toBe(200);
    expect((await request("primaryLabel=a&secondaryLabel=b&primaryIcon=nope")).status).toBe(200);
  });

  it("refuses what it cannot draw", async () => {
    expect((await request("primaryLabel=a")).status).toBe(400);
    expect((await request(`primaryLabel=${"a".repeat(201)}&secondaryLabel=b`)).status).toBe(400);
    expect((await request(`primaryLabel=a&secondaryLabel=b&x=${"a".repeat(5000)}`)).status).toBe(400);
  });
});
