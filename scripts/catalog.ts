// Rebuilds src/data/catalog.json from the SVG files: name, words, size and the two panel colours.
// Run it after adding a badge (pnpm catalog). A test fails when the file is out of date.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Badge } from "../src/core/types.ts";

const root = path.join(import.meta.dirname, "..");

/** Where the light panel ends, for names whose first word is not the whole left side. */
const LEFT_SIDES = [
  "built with",
  "built by",
  "built for",
  "made with",
  "powered by",
  "certified by",
  "approved by",
  "designed in",
  "does not contain",
  "creative commons",
  "not a bug",
  "not an",
  "as seen",
  "fuck it",
  "check",
  "works on",
  "60% of the time",
  "it works.",
  "it's not a lie",
  "just plain",
  "makes people",
  "mom made",
  "reading level",
  "that's how",
  "you didn't",
];

/** Words that the file name alone does not give back. */
const WORDS: Record<string, string> = {
  "0-percent-optimized": "0% optimized",
  "60-percent-of-the-time-works-every-time": "60% of the time works every time",
  "ages-12": "ages 12+",
  "ages-18": "ages 18+",
  "ages-20-30": "ages 20-30",
  "as-seen-on-tv": "as seen on TV",
  "built-by-codebabes": "built by code babes",
  "built-with-grammas-recipe": "built with gramma's recipe",
  "built-with-wordpress": "built with WordPress",
  "built-for-android": "built for Android",
  "built-with-grav": "built with Grav",
  "cc-0": "Creative Commons 0",
  "cc-by": "Creative Commons BY",
  "cc-by-nd": "Creative Commons BY-ND",
  "cc-by-sa": "Creative Commons BY-SA",
  "cc-nc": "Creative Commons NC",
  "cc-nc-sa": "Creative Commons NC-SA",
  "cc-sa": "Creative Commons SA",
  "certified-cousin-terio": "certified by Cousin Terio",
  "certified-elijah-wood": "certified by Elijah Wood",
  "certified-snoop-lion": "certified by Snoop Lion",
  "certified-steve-bruhle": "certified by Dr. Steve Bruhle",
  "certified-yourboyserge": "certified by yourboyserge",
  "approved-by-george-costanza": "approved by George Costanza",
  "approved-by-veridian-dynamics": "approved by Veridian Dynamics",
  "compatibility-betamax": "compatibility Betamax",
  "compatibility-blackberry": "compatibility BlackBerry",
  "compatibility-club-penguin": "compatibility Club Penguin",
  "compatibility-emacs": "compatibility Emacs",
  "compatibility-ie-6": "compatibility IE 6",
  "compatibility-opera-4": "compatibility Opera 4",
  "compatibility-pc-load-letter": "compatibility PC load letter",
  "contains-cat-gifs": "contains cat GIFs",
  "ctrl-c-ctrl-v": "Ctrl+C Ctrl+V",
  "designed-in-etch-a-sketch": "designed in Etch-A-Sketch",
  "designed-in-inkscape": "designed in Inkscape",
  "designed-in-ms-paint": "designed in MS Paint",
  "docker-container": "Docker container",
  "does-not-contain-msg": "does not contain MSG",
  "does-not-contain-treenuts": "does not contain tree nuts",
  "eicar-antivirus-test-string": "EICAR antivirus test string",
  "it-works-why": "it works. why?",
  "its-not-a-lie-if-you-believe-it": "it's not a lie if you believe it",
  "kinda-sfw": "kinda SFW",
  "license-isc": "license ISC",
  "license-mit": "license MIT",
  "made-with-c": "made with C",
  "made-with-c-plus-plus": "made with C++",
  "made-with-c-sharp": "made with C#",
  "made-with-cfml": "made with CFML",
  "made-with-javascript": "made with JavaScript",
  "made-with-typescript": "made with TypeScript",
  "made-with-next-13": "made with Next 13",
  "made-with-out-pants": "made with out pants",
  "powered-by-case-western-reserve": "powered by Case Western Reserve",
  "powered-by-coders-sweat": "powered by coder's sweat",
  "powered-by-comcast": "powered by Comcast",
  "powered-by-jeffs-keyboard": "powered by Jeff's keyboard",
  "powered-by-netflix": "powered by Netflix",
  "powered-by-qt": "powered by Qt",
  "powered-by-watergate": "powered by the Watergate",
  "reading-6th-grade-level": "reading level 6th grade",
  "thats-how-they-get-you": "that's how they get you",
  "uses-css": "uses CSS",
  "uses-git": "uses Git",
  "uses-h9rbs": "uses h9rbs.js",
  "uses-html": "uses HTML",
  "uses-js": "uses JS",
  "validated-html2": "validated HTML2",
  "validated-html5": "validated HTML5",
  "you-didnt-ask-for-this": "you didn't ask for this",
};

/** Served forever like the others, but left out of the gallery: nobody new needs these jokes. */
const UNLISTED = new Set(["built-by-crips", "built-by-codebabes"]);

const LANGUAGES =
  /^made-with-(elixir|erlang|flutter|go|groovy|java|julia|kotlin|markdown|meteor|pug|python|reason|ruby|rust|swift|vue)$/;

function wordsOf(name: string): string {
  const known = WORDS[name];
  if (known) return known;
  const words = name.replaceAll("-", " ");
  return LANGUAGES.test(name)
    ? words.replace(/ (\w)(\w*)$/, (_, a: string, b: string) => ` ${a.toUpperCase()}${b}`)
    : words;
}

function split(words: string): [string, string] {
  const left = LEFT_SIDES.filter((side) => words.toLowerCase().startsWith(`${side} `)).sort(
    (a, b) => b.length - a.length,
  )[0];
  const at = left?.length ?? words.indexOf(" ");
  return [words.slice(0, at), words.slice(at + 1)];
}

const hex = (rgb: number[]): string => rgb.map((value) => value.toString(16).padStart(2, "0")).join("");

async function read(folder: string, prefix = ""): Promise<Badge[]> {
  const files = (await readdir(path.join(root, folder))).filter((file) => file.endsWith(".svg")).sort();
  return Promise.all(
    files.map(async (file) => {
      const name = file.slice(0, -4);
      const { data, info } = await sharp(await readFile(path.join(root, folder, file)))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const pixel = (x: number): string => {
        const at = (Math.floor(info.height * 0.12) * info.width + x) * info.channels;
        return hex([data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0]);
      };
      const words = wordsOf(name.slice(prefix.length));
      const [left, right] = split(words);
      return {
        name,
        left,
        right,
        width: info.width,
        height: info.height,
        colors: [pixel(4), pixel(info.width - 5)],
        ...(prefix && { featured: true }),
        ...(UNLISTED.has(name) && { unlisted: true }),
      } satisfies Badge;
    }),
  );
}

const catalog = [...(await read("badges")), ...(await read("badges/featured", "featured-"))];
await writeFile(path.join(root, "src/data/catalog.json"), `${JSON.stringify(catalog, null, 1)}\n`);
console.log(`${String(catalog.length)} badges`);
