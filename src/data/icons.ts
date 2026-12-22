import * as simpleIcons from "simple-icons";

export const icons = Object.values(simpleIcons).map(({ slug, title, hex, path }) => ({ slug, title, hex, path }));
