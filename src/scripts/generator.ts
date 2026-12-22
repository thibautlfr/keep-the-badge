import { HOST } from "../config.ts";
import { parseSpec } from "../core/spec.ts";
import { drawSpec } from "./draw.ts";
import { copy, download, need } from "./notice.ts";

const form = need("#generator", HTMLFormElement);
const second = need("#secondary", HTMLFieldSetElement);
const third = need("#tertiary", HTMLFieldSetElement);
const panels = need("#panels", HTMLSelectElement);
const markdown = need("#markdown", HTMLTextAreaElement);
const previews = [need("#preview-light", HTMLImageElement), need("#preview-dark", HTMLImageElement)];

let svg = "";
let latest = 0;
let preview = "";

/** The query of the badge, without what the defaults already say. */
function query(): URLSearchParams {
  const result = new URLSearchParams();
  if (panels.value !== "2") result.set("panels", panels.value);
  for (const [name, value] of new FormData(form)) {
    if (typeof value !== "string" || !value.trim()) continue;
    if ((name === "borderRadius" && value === "0") || (name === "scale" && value === "1")) continue;
    if (name.endsWith("TextColor") && value === "#ffffff") continue;
    result.set(name, name.endsWith("Icon") ? value.trim().toLowerCase() : value.trim());
  }
  return result;
}

async function show(): Promise<void> {
  const turn = ++latest;
  const parameters = query();
  const spec = parseSpec(parameters);
  if (typeof spec === "string") {
    markdown.value = "Every panel needs a word.";
    return;
  }
  const drawn = await drawSpec(spec);
  // A slower drawing (an icon to load) must not cover a newer one.
  if (turn !== latest) return;
  svg = drawn;
  const words = spec.panels.map(({ label }) => label).join(" ");
  markdown.value = `![${words.replaceAll(/[[\]\\]/g, "\\$&")}](${HOST}/api/badges/generate?${parameters.toString()})`;
  URL.revokeObjectURL(preview);
  preview = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  for (const image of previews) Object.assign(image, { src: preview, alt: words });
}

function setPanels(count: string): void {
  panels.value = count;
  second.hidden = second.disabled = count === "1";
  third.hidden = third.disabled = count !== "3";
}

function set(name: string, value: string | null): void {
  const field = form.elements.namedItem(name);
  if (value && (field instanceof HTMLInputElement || field instanceof HTMLSelectElement)) field.value = value;
}

/** Opens on the badge of the address, in the names of today or in those of the first generator. */
function readAddress(): void {
  const given = new URLSearchParams(location.search);
  const older: Record<string, string> = {
    plabel: "primaryLabel",
    slabel: "secondaryLabel",
    pbg: "primaryBGColor",
    sbg: "secondaryBGColor",
  };
  const count = given.get("panels");
  if (count === "3" || (count === "1" && !given.get("secondaryLabel"))) setPanels(count);
  for (const [name, value] of given) set(older[name] ?? name, value);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
});
form.addEventListener("input", () => void show());
panels.addEventListener("change", () => {
  setPanels(panels.value);
  void show();
});
for (const button of form.querySelectorAll<HTMLButtonElement>("[data-colors]"))
  button.addEventListener("click", () => {
    const [first = null, middle = null, last = null] = button.dataset["colors"]?.split(" ") ?? [];
    set("primaryBGColor", first);
    set("secondaryBGColor", middle);
    set("tertiaryBGColor", last);
    void show();
  });
need("#copy-markdown", HTMLButtonElement).addEventListener(
  "click",
  () => void copy(markdown.value, "Copied the Markdown."),
);
need("#save", HTMLButtonElement).addEventListener("click", () => {
  const words = query();
  const name = (words.get("secondaryLabel") ?? words.get("primaryLabel"))
    ?.toLowerCase()
    .replace(/[^\da-z]+/g, "-")
    .replace(/^-|-$/g, "");
  download(svg, "image/svg+xml", `${name || "badge"}.svg`);
});

// The list of icons is only worth its weight to someone who looks for one.
form.addEventListener("focusin", (event) => {
  const list = need("#icons", HTMLDataListElement);
  if (!(event.target instanceof HTMLInputElement) || !event.target.list || list.childElementCount > 0) return;
  void fetch("/icons.json")
    .then((response) => response.json())
    .then((icons: [string, string, string][]) => {
      list.replaceChildren(
        ...icons.map(([value, label]) => Object.assign(document.createElement("option"), { value, label })),
      );
    })
    .catch(() => undefined);
});

readAddress();
await show();
