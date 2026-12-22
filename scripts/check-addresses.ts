// Asks a running site for every address READMEs use, and lists those that do not answer as they should.
// pnpm addresses [https://host]; without a host, the local preview.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseSpec } from "../src/core/spec.ts";

type Expected = "badge" | "image" | "page";

const root = path.join(import.meta.dirname, "..");
const AT_ONCE = 8;

const PAGES = ["/", "/badges", "/generator", "/generator/", "/api", "/company/about", "/legal/privacy", "/llms.txt"];
const IMAGES = ["/favicon.ico", "/favicon.png", "/logo.svg", "/logo_black.svg"];
const BADGES = [
  "/images/badges/built-with-love.png",
  "/badges/built-with-love.png",
  "/images/badges/built-with-love.svg?raw=true",
  "/api/badges/generate/?primaryLabel=a&secondaryLabel=b",
  "/api/badges/generate?primaryLabel=a&secondaryLabel=b&secondaryIcon=slack",
];

/** Every address to ask for, as a path, with the kind of answer it owes. */
export async function known(): Promise<Map<string, Expected>> {
  const served = (await readFile(path.join(root, "badges/served.txt"), "utf8")).split("\n").filter(Boolean);
  const seen = JSON.parse(await readFile(path.join(root, "tests/addresses.json"), "utf8")) as string[];
  const files = served.flatMap((file) => {
    const place = file.startsWith("featured/") ? file : `badges/${file}`;
    return [`/${place}`, `/images/${place}`];
  });
  const custom = seen
    .filter((address) => address.includes("/api/badges/generate?"))
    .map((address) => address.slice(address.indexOf("/api/")).replaceAll("&amp;", "&"))
    // GitHub's search cuts its excerpts, sometimes before the second label
    .filter((address) => typeof parseSpec(new URLSearchParams(address.split("?")[1])) !== "string");
  return new Map<string, Expected>([
    ...[...files, ...custom, ...BADGES].map((address): [string, Expected] => [address, "badge"]),
    ...IMAGES.map((address): [string, Expected] => [address, "image"]),
    ...PAGES.map((address): [string, Expected] => [address, "page"]),
  ]);
}

async function problem(host: string, address: string, expected: Expected): Promise<string | undefined> {
  try {
    const response = await fetch(host + address, { signal: AbortSignal.timeout(20_000) });
    const type = response.headers.get("Content-Type") ?? "";
    const body = await response.text();
    if (!response.ok) return `answers ${String(response.status)}`;
    if (expected === "page") return /^text\/(?:html|plain)/.test(type) ? undefined : `is ${type}`;
    if (!type.startsWith("image/")) return `is ${type}, not an image`;
    if (expected === "badge" && !body.includes("<svg")) return "is not an SVG";
    return body.includes("shutdown-banner") ? "carries the closing banner" : undefined;
  } catch (error) {
    return `fails: ${error instanceof Error ? error.message : String(error)}`;
  }
}

async function run(): Promise<void> {
  const host = (process.argv[2] ?? "http://localhost:8788").replace(/\/$/, "");
  const queue = [...(await known())];
  const total = queue.length;
  const problems: string[] = [];
  const work = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const found = await problem(host, ...next);
      if (found) problems.push(`${next[0]} ${found}`);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
  }
  console.log(`${host}: ${String(total - problems.length)} of ${String(total)} addresses answer as they should`);
}

if (import.meta.main) await run();
