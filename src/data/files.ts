// The badge files, emitted at every address the original answered on.
import type { APIRoute, GetStaticPaths } from "astro";

const files = {
  badges: import.meta.glob<string>("/badges/*.svg", { query: "?raw", import: "default", eager: true }),
  featured: import.meta.glob<string>("/badges/featured/*.svg", { query: "?raw", import: "default", eager: true }),
};

export function badgeRoute(folder: keyof typeof files): { getStaticPaths: GetStaticPaths; GET: APIRoute } {
  return {
    getStaticPaths: () =>
      Object.entries(files[folder]).map(([path, svg]) => ({
        params: { name: path.slice(path.lastIndexOf("/") + 1, -4) },
        props: { svg },
      })),
    GET: ({ props }) => new Response(props["svg"] as string, { headers: { "Content-Type": "image/svg+xml" } }),
  };
}
