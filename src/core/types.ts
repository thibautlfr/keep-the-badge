/** One badge file, as listed in src/data/catalog.json. */
export interface Badge {
  /** The file name without its extension, which is also its address. */
  name: string;
  /** The words on the light panel, then on the dark one. */
  left: string;
  right: string;
  width: number;
  height: number;
  /** The colours of the two panels, as hex without the #. */
  colors: [string, string];
  /** The larger variants the original kept under /images/featured/. */
  featured?: true;
  /** Served, but not shown in the gallery. */
  unlisted?: true;
}
