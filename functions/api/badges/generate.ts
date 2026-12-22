// The only code that runs on a request: a custom badge from its query string, at the original's
// address. Everything else on the site is a static file (see public/_routes.json).
import { renderBadge, type Glyphs, type Icons } from "../../../src/core/render.ts";
import { parseSpec, type Spec } from "../../../src/core/spec.ts";
import glyphs from "../../../src/data/glyphs.json";

interface Context {
  request: Request;
  env: { ASSETS: { fetch: (request: URL) => Promise<Response> } };
}

const QUERY_LIMIT = 4000;

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  // Opened directly, an SVG is a document: this one may only paint itself.
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "X-Content-Type-Options": "nosniff",
};

const refuse = (reason: string): Response =>
  new Response(`${reason}\n`, { status: 400, headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });

/** Icons are static files of this same site, so reading one costs no extra request. */
async function loadIcons(spec: Spec, { request, env }: Context): Promise<Icons> {
  const slugs = [...new Set(spec.panels.flatMap(({ icon }) => (icon ? [icon.slug] : [])))];
  const found = await Promise.all(
    slugs.map(async (slug): Promise<[string, string][]> => {
      const response = await env.ASSETS.fetch(new URL(`/icons/${slug}.json`, request.url));
      if (!response.ok || !response.headers.get("Content-Type")?.includes("json")) return [];
      return [[slug, ((await response.json()) as { path: string }).path]];
    }),
  );
  return Object.fromEntries(found.flat());
}

/** Link checkers ask with HEAD: without this they are told the badge does not exist. */
export async function onRequestHead(context: Context): Promise<Response> {
  const { status, headers } = await onRequestGet(context);
  return new Response(null, { status, headers });
}

export async function onRequestGet(context: Context): Promise<Response> {
  const { search, searchParams } = new URL(context.request.url);
  if (search.length > QUERY_LIMIT) return refuse("The query is too long.");
  const spec = parseSpec(searchParams);
  if (typeof spec === "string") return refuse(spec);
  const svg = renderBadge(spec, glyphs as unknown as Glyphs, await loadIcons(spec, context));
  return new Response(svg, {
    headers: { ...HEADERS, "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=2592000, stale-while-revalidate=2592000" },
  });
}
