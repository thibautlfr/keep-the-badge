#!/usr/bin/env node
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { HOST, ORIGINAL_REPOSITORY } from "../../src/config.ts";
import { migrate, type BadgeFile, type Mode } from "../../src/core/migrate.ts";
import type { Badge } from "../../src/core/types.ts";
import catalog from "../../src/data/catalog.json" with { type: "json" };

const HELP = `keep-the-badge [folder] [options]

Replaces forthebadge.com addresses in the documents of a repository.

  --copy [--to <folder>]  copy the badges into the repository (default .github/badges)
  --shields               use the closest Shields.io badges
  --dry-run               only say what would change
  --help

Without an option, badges keep their look and are served by ${HOST}.`;

const DOCUMENTS = /\.(?:md|mdx|markdown|html?|rst|adoc|asciidoc)$/i;
const SKIPPED = new Set(["node_modules", "vendor", "dist", "build", "target"]);

async function* documents(folder: string): AsyncGenerator<string> {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    // Symbolic links are neither: following them could leave the repository.
    if (entry.isDirectory() && !SKIPPED.has(entry.name) && (!entry.name.startsWith(".") || entry.name === ".github"))
      yield* documents(full);
    else if (entry.isFile() && DOCUMENTS.test(entry.name)) yield full;
  }
}

/** The badge as this site serves it: a file, or the generator's answer for a custom one. */
function sourceOf(file: BadgeFile, queries: Map<string, string>): string {
  return HOST + ("path" in file ? file.path : (queries.get(file.file) ?? ""));
}

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      copy: { type: "boolean", default: false },
      to: { type: "string", default: ".github/badges" },
      shields: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  if (values.copy && values.shields) throw new Error("Choose --copy or --shields, not both.");
  const root = path.resolve(positionals[0] ?? ".");
  if (!(await stat(root).catch(() => undefined))?.isDirectory()) throw new Error(`${root} is not a folder.`);
  const target = path.resolve(root, values.to);
  if (path.relative(root, target).startsWith("..")) throw new Error("--to must stay inside the folder.");

  const mode: Mode = values.copy ? "copied" : values.shields ? "shields" : "hosted";
  const files = new Map<string, BadgeFile>();
  const queries = new Map<string, string>();
  const pending: { file: string; text: string }[] = [];
  const unknown = new Set<string>();
  let count = 0;

  for await (const file of documents(root)) {
    const before = await readFile(file, "utf8");
    if (!/forthebadge\.com/i.test(before)) continue;
    const result = migrate(before, {
      mode,
      badges: catalog as unknown as Badge[],
      host: HOST,
      original: ORIGINAL_REPOSITORY,
      copyTo: (name) => path.relative(path.dirname(file), path.join(target, name)).split(path.sep).join("/"),
    });
    for (const address of result.unknown) unknown.add(address);
    for (const badge of result.files) files.set(badge.file, badge);
    for (const { kind, from, to } of result.changes)
      if (kind === "custom")
        queries.set(path.posix.basename(to), from.replaceAll("&amp;", "&").replace(/^(?:https?:)?\/\/[^/]+/i, ""));
    if (result.changes.length === 0) continue;
    pending.push({ file, text: result.text });
    count += result.changes.length;
    console.log(`${path.relative(root, file)}: ${String(result.changes.length)}`);
  }

  if (!values["dry-run"]) {
    // Every download succeeds before the first document changes.
    const downloads = await Promise.all(
      [...files.values()].map(async (file) => {
        const response = await fetch(sourceOf(file, queries));
        const svg = await response.text();
        if (!response.ok || !svg.includes("<svg"))
          throw new Error(`Could not download ${file.file} (${String(response.status)}). Nothing was changed.`);
        return { name: file.file, svg };
      }),
    );
    if (downloads.length > 0) await mkdir(target, { recursive: true });
    for (const { name, svg } of downloads) await writeFile(path.join(target, name), svg);
    for (const { file, text } of pending) await writeFile(file, text);
  }

  if (unknown.size > 0)
    console.log(`\nLeft alone, no such badge:\n${[...unknown].map((address) => `  ${address}`).join("\n")}`);
  const verb = values["dry-run"] ? "would change" : "changed";
  console.log(
    count > 0
      ? `\n${String(count)} addresses ${verb} in ${String(pending.length)} files.`
      : "No forthebadge.com address to replace.",
  );
  return 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
