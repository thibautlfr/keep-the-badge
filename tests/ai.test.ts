import { expect, it } from "vitest";
import { HOST, ORIGINAL_REPOSITORY } from "../src/config.ts";
import { migrate } from "../src/core/migrate.ts";
import { prompt } from "../src/data/ai.ts";
import { badges } from "../src/data/catalog.ts";
import { GET } from "../src/pages/llms.txt.ts";

it("tells assistants what the tool itself does", async () => {
  const text = await GET().text();
  const before = /before: (\S+)/.exec(text)?.[1] ?? "";
  const after = /after: (\S+)/.exec(text)?.[1];
  expect(migrate(before, { mode: "hosted", badges, host: HOST, original: ORIGINAL_REPOSITORY }).text).toBe(after);
  expect(text).toContain("made-with-python");
  expect(text).not.toContain("built-by-crips");
  expect(prompt).toContain(`${HOST}/llms.txt`);
});
