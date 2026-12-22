import type { APIRoute, GetStaticPaths } from "astro";
import { icons, retiredIcons } from "../../data/icons.ts";

export const getStaticPaths = (() =>
  [...icons, ...retiredIcons].map(({ slug, path }) => ({
    params: { slug },
    props: { path },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => Response.json({ path: props["path"] as string });
