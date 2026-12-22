import * as simpleIcons from "simple-icons";
import retired from "./retired-icons.json";

export const icons = Object.values(simpleIcons).map(({ slug, title, hex, path }) => ({ slug, title, hex, path }));

/** Icons Simple Icons has removed since. READMEs still ask for them: they are drawn, and offered nowhere. */
export const retiredIcons = Object.entries(retired).map(([slug, path]) => ({ slug, path }));
