// Guards the badge files, the part of the repository a stranger is most likely to change:
//  - an SVG may only draw (no script, no event handler, no reference to anything outside the file);
//  - an address that was served stays served (badges/served.txt only ever grows).
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = path.join(import.meta.dirname, "../badges");
const SIZE_LIMIT = 70_000;

const FORBIDDEN: [RegExp, string][] = [
  [/<\s*script/i, "a script"],
  [/\son[a-z]+\s*=/i, "an event handler"],
  [/javascript:/i, "a javascript: address"],
  [/<!ENTITY/i, "an entity declaration"],
  [/<\s*(?:iframe|embed|object|audio|video|image|feImage|animate|set)\b/i, "an element that is not a drawing"],
  [/(?:href|src)\s*=\s*["'](?!#)/i, "a reference outside the file"],
  [/url\(\s*["']?(?!#)/i, "a url() outside the file"],
  [/@import/i, "an import"],
];

export function problemsIn(svg: string): string[] {
  // The doctype of older drawing tools names a DTD that nothing loads.
  const body = svg.replace(/<!DOCTYPE[^>[]*>/i, "");
  return [
    ...(/<svg[\s>]/i.test(body) ? [] : ["no <svg> element"]),
    ...FORBIDDEN.filter(([pattern]) => pattern.test(body)).map(([, what]) => what),
  ];
}

async function run(): Promise<void> {
  const problems: string[] = [];
  const present: string[] = [];
  for (const folder of ["", "featured"]) {
    for (const entry of await readdir(path.join(root, folder), { withFileTypes: true })) {
      const file = path.posix.join(folder, entry.name);
      if (!entry.isFile()) {
        if (file !== "featured") problems.push(`${file}: only .svg files belong here`);
        continue;
      }
      if (!folder && ["LICENSE", "served.txt"].includes(entry.name)) continue;
      if (!/^[a-z\d]+(?:-[a-z\d]+)*\.svg$/.test(entry.name))
        problems.push(`${file}: names are lower case words joined by hyphens, ending in .svg`);
      present.push(file);
      const { size } = await stat(path.join(root, file));
      if (size > SIZE_LIMIT) problems.push(`${file}: ${String(size)} bytes, the limit is ${String(SIZE_LIMIT)}`);
      problems.push(
        ...problemsIn(await readFile(path.join(root, file), "utf8")).map((what) => `${file}: contains ${what}`),
      );
    }
  }
  const served = (await readFile(path.join(root, "served.txt"), "utf8")).split("\n").filter(Boolean);
  problems.push(
    ...served
      .filter((file) => !present.includes(file))
      .map((file) => `${file}: served before, so it must stay (READMEs point at it)`),
  );
  problems.push(
    ...present.filter((file) => !served.includes(file)).map((file) => `${file}: add it to badges/served.txt`),
  );
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  } else console.log(`${String(present.length)} badges, all fine`);
}

if (import.meta.main) await run();
