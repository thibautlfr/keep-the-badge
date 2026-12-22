import { badges } from "../data/catalog.ts";

/** The whole catalogue, for scripts. */
export const GET = (): Response => Response.json(badges);
