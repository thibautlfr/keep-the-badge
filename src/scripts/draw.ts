import { renderBadge, type Glyphs } from "../core/render.ts";
import type { Spec } from "../core/spec.ts";
import glyphs from "../data/glyphs.json";

const icons = new Map<string, Promise<string | undefined>>();

function icon(slug: string): Promise<string | undefined> {
  const known = icons.get(slug);
  if (known) return known;
  const loading = fetch(`/icons/${slug}.json`)
    .then(async (response) => (response.ok ? ((await response.json()) as { path: string }).path : undefined))
    .catch(() => undefined);
  icons.set(slug, loading);
  return loading;
}

/** The same drawing as the hosted address, made in the browser. */
export async function drawSpec(spec: Spec): Promise<string> {
  const paths: Record<string, string> = {};
  for (const panel of spec.panels) {
    const path = panel.icon && (await icon(panel.icon.slug));
    if (panel.icon && path) paths[panel.icon.slug] = path;
  }
  return renderBadge(spec, glyphs as unknown as Glyphs, paths);
}
