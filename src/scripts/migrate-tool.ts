import { HOST, ORIGINAL_REPOSITORY } from "../config.ts";
import { migrate, type BadgeFile, type Migration, type Mode } from "../core/migrate.ts";
import type { Badge } from "../core/types.ts";
import { copy, download, need, notify } from "./notice.ts";
import { zip } from "./zip.ts";

const form = need("#tool", HTMLFormElement);
const repository = need("#repository", HTMLInputElement);
const source = need("#source", HTMLTextAreaElement);
const status = need("#load-status", HTMLElement);
const summary = need("#summary", HTMLElement);
const output = need("#result", HTMLElement);
const next = need("#next", HTMLElement);
const found = need("#found", HTMLElement);
const downloadButton = need("#download", HTMLButtonElement);
const copyButton = need("#copy-result", HTMLButtonElement);
const edit = need("#edit", HTMLAnchorElement);

const FOLDER = ".github/badges";
let badges: readonly Badge[] = [];
let current: Migration | undefined;
/** Path of the loaded README in its repository: copied badges are addressed from there. */
let loadedPath = "README.md";

const isMode = (value: unknown): value is Mode => value === "hosted" || value === "copied" || value === "shields";
const plural = (count: number, word: string): string => `${String(count)} ${word}${count === 1 ? "" : "s"}`;

/** Where this very site serves the address, so the badges found show from any deployment. */
const local = (address: string): string => address.replaceAll("&amp;", "&").replace(HOST, "");

function show(): void {
  const chosen = new FormData(form).get("mode");
  const mode = isMode(chosen) ? chosen : "hosted";
  const up = "../".repeat(loadedPath.split("/").length - 1);
  const options = {
    badges,
    host: HOST,
    original: ORIGINAL_REPOSITORY,
    copyTo: (file: string) => `${up}${FOLDER}/${file}`,
  };
  current = migrate(source.value, { ...options, mode });
  const { text, changes, unknown, files } = current;

  // The result with its new addresses marked, built from text nodes only
  output.replaceChildren();
  let at = 0;
  for (const { to } of changes) {
    const start = text.indexOf(to, at);
    if (start < 0) continue;
    const mark = document.createElement("mark");
    mark.textContent = to;
    output.append(text.slice(at, start), mark);
    at = start + to.length;
  }
  output.append(text.slice(at));

  const pictures = changes.filter(({ kind }) => kind !== "link");
  if (changes.length > 0)
    summary.textContent = `${plural(pictures.length, "badge")} replaced, ${plural(changes.length - pictures.length, "link")} updated.`;
  else
    summary.textContent = source.value.trim()
      ? "No forthebadge.com badge in this text."
      : "Paste a README to see it fixed.";
  if (unknown.length > 0) summary.textContent += ` Left alone, because no such badge exists: ${unknown.join(", ")}`;

  copyButton.disabled = changes.length === 0;
  downloadButton.hidden = files.length === 0;
  next.textContent = files.length > 0 ? `Unzip the badges at the root of your repository: they go to ${FOLDER}/.` : "";
  if (changes.length > 0 && files.length === 0)
    next.textContent = edit.hidden
      ? "Copy the result over your README and commit. That is all."
      : "Copy the result, open the editor on GitHub, paste and commit.";

  const seen = new Set(
    migrate(source.value, { ...options, mode: "hosted" })
      .changes.filter(({ kind }) => kind !== "link")
      .map(({ to }) => local(to)),
  );
  found.replaceChildren(...[...seen].slice(0, 40).map((src) => Object.assign(new Image(), { src, alt: "" })));
}

/** Reads "owner/name", or any github.com address of a repository or of a file in it. */
function parseRepository(value: string): { api: string } | undefined {
  const parts =
    /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:blob|edit)\/([^/]+)\/(.+?))?\/?(?:[?#].*)?$/.exec(
      value.trim(),
    );
  const [, owner, name, branch, path] = parts ?? [];
  if (!owner || !name) return undefined;
  const base = `https://api.github.com/repos/${owner}/${name}`;
  if (branch && path) return { api: `${base}/contents/${path}?ref=${encodeURIComponent(decodeURIComponent(branch))}` };
  return { api: `${base}/readme` };
}

async function load(): Promise<void> {
  const target = parseRepository(repository.value);
  if (!target) {
    status.textContent = "Write it as owner/name, for example octocat/hello-world.";
    return;
  }
  status.textContent = "Loading…";
  try {
    const response = await fetch(target.api, { headers: { Accept: "application/vnd.github+json" } });
    if (response.status === 404) status.textContent = "No README found there. Is the repository public?";
    else if (response.status === 403 || response.status === 429)
      status.textContent =
        "GitHub allows 60 of these requests an hour, and they are used up. Paste the README instead.";
    else if (!response.ok) status.textContent = `GitHub answered ${String(response.status)}. Paste the README instead.`;
    else {
      const file = (await response.json()) as { content: string; path: string; html_url: string };
      source.value = new TextDecoder().decode(
        Uint8Array.from(atob(file.content.replaceAll("\n", "")), (character) => character.charCodeAt(0)),
      );
      loadedPath = file.path;
      status.textContent = `Loaded ${file.path}.`;
      edit.href = file.html_url.replace("/blob/", "/edit/");
      edit.hidden = false;
      show();
    }
  } catch {
    status.textContent = "GitHub could not be reached. Paste the README instead.";
  }
}

async function contentOf(file: BadgeFile): Promise<{ name: string; content: string }> {
  const name = `${FOLDER}/${file.file}`;
  if ("path" in file) {
    const response = await fetch(file.path);
    if (!response.ok) throw new Error(file.path);
    return { name, content: await response.text() };
  }
  const { drawSpec } = await import("./draw.ts");
  return { name, content: await drawSpec(file.spec) };
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void load();
});
form.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.name === "mode") show();
});
source.addEventListener("input", () => {
  // Typed text is no longer the file that was loaded.
  if (!source.value.trim()) {
    edit.hidden = true;
    loadedPath = "README.md";
    status.textContent = "";
  }
  show();
});
source.addEventListener(
  "focus",
  () => {
    source.select();
  },
  { once: true },
);
copyButton.addEventListener("click", () => {
  if (current) void copy(current.text, "Copied the fixed README.");
});
downloadButton.addEventListener("click", () => {
  if (!current) return;
  Promise.all(current.files.map(contentOf))
    .then((files) => {
      download(zip(files), "application/zip", "badges.zip");
    })
    .catch(() => {
      notify("A badge could not be downloaded. Try again in a moment.");
    });
});

badges = (await (await fetch("/badges.json")).json()) as Badge[];
show();
