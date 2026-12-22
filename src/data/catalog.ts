import type { Badge } from "../core/types.ts";
import catalog from "./catalog.json";

export const badges = catalog as unknown as readonly Badge[];
