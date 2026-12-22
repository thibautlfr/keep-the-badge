import { icons } from "../data/icons.ts";

/** Slug, title and brand colour of every icon, for the generator's search. */
export const GET = (): Response => Response.json(icons.map(({ slug, title, hex }) => [slug, title, hex]));
