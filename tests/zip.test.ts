import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { zip } from "../src/scripts/zip.ts";

it("makes an archive that unzip opens", async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), "zip-"));
  await writeFile(
    path.join(folder, "a.zip"),
    zip([
      { name: ".github/badges/é.svg", content: "<svg>é</svg>" },
      { name: "b.svg", content: "<svg/>" },
    ]),
  );
  execFileSync("unzip", ["-q", "a.zip", "b.svg", "-d", "out"], { cwd: folder });
  expect(execFileSync("unzip", ["-t", "a.zip"], { cwd: folder }).toString()).toContain("No errors");
  expect(await readFile(path.join(folder, "out/b.svg"), "utf8")).toBe("<svg/>");
});
