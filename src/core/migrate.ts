// Finds every forthebadge.com address in a text and replaces it. Works on plain text, so it does not
// care whether the badge sits in Markdown, HTML or reStructuredText, and touches nothing else.
import { shieldsForBadge, shieldsForSpec } from "./shields.ts";
import { parseSpec, type Spec } from "./spec.ts";
import type { Badge } from "./types.ts";

export type Mode = "hosted" | "copied" | "shields";

/** A file the "copied" mode expects in the repository. */
export type BadgeFile = { file: string; path: string } | { file: string; spec: Spec };

export interface Options {
  mode: Mode;
  badges: readonly Badge[];
  /** Origin of this site, without a trailing slash. */
  host: string;
  /** Where links to the original's pages lead when the badges no longer come from us. */
  original: string;
  /** Address of a copied file as seen from the text, for example ".github/badges/uses-git.svg". */
  copyTo?: (file: string) => string;
}

export interface Change {
  kind: "badge" | "custom" | "link";
  from: string;
  to: string;
}

export interface Migration {
  text: string;
  changes: Change[];
  /** Addresses on forthebadge.com that match no known badge. They are left as they are. */
  unknown: string[];
  files: BadgeFile[];
}

const ADDRESS = /(?:https?:)?\/\/(?:www\.)?forthebadge\.com(?![\w-]|\.\w)(?::\d+)?(?:[/?#][^\s"'<>)\]\\]*)?/gi;
// The PNG versions were dropped by the original years ago: those images are already broken.
const BADGE_PATH = /^\/(?:images\/)?(?:badges|featured)\/([^/]+)\.(?:svg|png)\/?$/i;
/** Names seen in public READMEs that never existed, next to the badge they meant. */
const MEANT: Readonly<Record<string, string>> = { "uses-javascript": "uses-js", "built-with-ruby": "made-with-ruby" };

/** A short, stable name for the file of a custom badge. */
function customName(spec: Spec): string {
  const words = spec.panels.map(({ label }) => label).join(" ");
  const slug = words
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\da-z]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  // Two badges can share their words and differ in colour: the look is part of the name.
  let hash = 5381;
  for (const character of JSON.stringify(spec)) hash = ((hash * 33) ^ (character.codePointAt(0) ?? 0)) >>> 0;
  return `custom-${slug || "badge"}-${hash.toString(36)}.svg`;
}

export function migrate(text: string, options: Options): Migration {
  const { mode, host } = options;
  const badges = new Map(options.badges.map((badge) => [badge.name, badge]));
  const copyTo = options.copyTo ?? ((file) => `.github/badges/${file}`);
  const changes: Change[] = [];
  const unknown = new Set<string>();
  const files = new Map<string, BadgeFile>();

  const result = text.replace(ADDRESS, (match) => {
    // Punctuation that ends a sentence, or closes Markdown, is not part of the address, even as an entity.
    const from = match.replace(/(?:&#\d+;|[.,;:!?*`|])+$/, "");
    const rest = match.slice(from.length);
    // In HTML the separators of a query string may be written as entities.
    const url = new URL(from.replace(/^(?:https?:)?\/\//i, "https://").replaceAll("&amp;", "&"));
    const replaceWith = (kind: Change["kind"], to: string): string => {
      changes.push({ kind, from, to });
      return to + rest;
    };
    const keep = (): string => {
      unknown.add(from);
      return match;
    };
    const suffix = from.replace(/^(?:https?:)?\/\/[^/?#]+/i, "");

    const file = BADGE_PATH.exec(url.pathname);
    if (file) {
      const written = (file[1] ?? "").toLowerCase();
      const name = MEANT[written] ?? written;
      const badge = badges.get(name);
      if (!badge) return keep();
      if (mode === "shields") return replaceWith("badge", shieldsForBadge(badge));
      const folder = badge.featured ? "featured" : "badges";
      if (mode === "copied") {
        files.set(name, { file: `${name}.svg`, path: `/${folder}/${name}.svg` });
        return replaceWith("badge", copyTo(`${name}.svg`));
      }
      return replaceWith("badge", `${host}/images/${folder}/${name}.svg`);
    }

    if (/^\/api\/badges\/generate\/?$/i.test(url.pathname)) {
      const spec = parseSpec(url.searchParams);
      if (typeof spec === "string") return keep();
      if (mode === "shields") {
        const to = shieldsForSpec(spec);
        return replaceWith("custom", from.includes("&amp;") ? to.replaceAll("&", "&amp;") : to);
      }
      if (mode === "copied") {
        const custom = customName(spec);
        files.set(custom, { file: custom, spec });
        return replaceWith("custom", copyTo(custom));
      }
      return replaceWith("custom", host + suffix);
    }

    // Any other image or API address has no equivalent here.
    if (/^\/api\/|\.\w{2,4}$/i.test(url.pathname)) return keep();

    if (mode !== "hosted") return replaceWith("link", options.original);
    return replaceWith("link", /^\/generator\/?$/i.test(url.pathname) ? `${host}/generator/${url.search}` : `${host}/`);
  });

  return { text: result, changes, unknown: [...unknown], files: [...files.values()] };
}
