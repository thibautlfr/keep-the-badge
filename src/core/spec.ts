// A custom badge, read from the query string the original generator used. Everything that ends up in
// the SVG goes through here: colours match a pattern, numbers are clamped, words are escaped later.

export type Face = "roboto-500" | "roboto-800" | "montserrat-500" | "montserrat-800";
export type Transform = "uppercase" | "lowercase" | "capitalize" | "none";

export interface Panel {
  label: string;
  background: string;
  color: string;
  fontSize: number;
  letterSpacing: number;
  face: Face;
  transform: Transform;
  opacity: number;
  /** Degrees, around the middle of the words. */
  rotation?: number;
  shadow?: { color: string; x: number; y: number; blur: number };
  icon?: { slug: string; color: string; size: number; position: "left" | "right" };
}

export interface Spec {
  panels: Panel[];
  scale: number;
  radius: number;
}

export const LABEL_LIMIT = 200;

const SIDES = ["primary", "secondary", "tertiary"] as const;
const BACKGROUNDS = ["#31C4F3", "#389AD5", "#2674A4"] as const;
const TRANSFORMS = new Set<string>(["uppercase", "lowercase", "capitalize", "none"]);
const COLOR = /^(?:#?(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]{3,20})$/i;
const HEX = /^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

function color(value: string | null, fallback: string): string {
  if (!value || !COLOR.test(value)) return fallback;
  return HEX.test(value) ? `#${value}` : value;
}

function number(value: string | null, fallback: number, min: number, max: number): number {
  const parsed = value ? Number.parseFloat(value) : Number.NaN;
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function face(family: string | null, weight: string | null, isSecond: boolean): Face {
  const name = family ? (/montserrat/i.test(family) ? "montserrat" : "roboto") : isSecond ? "montserrat" : "roboto";
  // The original's defaults are 600, 900 and 500. Its own static badges draw 600 as a medium.
  return `${name}-${number(weight, isSecond ? 900 : 600, 100, 900) > 600 ? "800" : "500"}`;
}

/** The original drew a shadow only with a colour, and an offset or a blur. */
function shadow(get: (name: string) => string | null): Panel["shadow"] {
  const tint = color(get("TextShadowColor"), "transparent");
  const x = number(get("TextShadowOffsetX"), 0, -20, 20);
  const y = number(get("TextShadowOffsetY"), 0, -20, 20);
  const blur = number(get("TextShadowBlur"), 0, 0, 10);
  return tint === "transparent" || (x === 0 && y === 0 && blur === 0) ? undefined : { color: tint, x, y, blur };
}

/** Reads a query string. Returns the reason in words when a badge cannot be drawn from it. */
export function parseSpec(query: URLSearchParams): Spec | string {
  const asked = query.get("panels");
  // One panel is an addition of this site: an address with a second label keeps its two panels.
  const count = asked === "3" ? 3 : asked === "1" && !query.get("secondaryLabel") ? 1 : 2;
  const panels: Panel[] = [];
  for (const [index, side] of SIDES.slice(0, count).entries()) {
    const get = (name: string): string | null => query.get(`${side}${name}`);
    const given = get("Label");
    if (!given) return `${side}Label is missing.`;
    // A label made of spaces is how READMEs ask for a panel without words, often with an icon alone.
    const label = given.trim();
    if (label.length > LABEL_LIMIT) return `${side}Label is longer than ${String(LABEL_LIMIT)} characters.`;
    const text = color(get("TextColor"), "#FFFFFF");
    const transform = get("TextTransform") ?? "uppercase";
    const rotation = number(get("TextRotation"), 0, -360, 360);
    const cast = shadow(get);
    const slug = (get("Icon") ?? "").toLowerCase();
    panels.push({
      label,
      background: color(get("BGColor"), BACKGROUNDS[index] ?? BACKGROUNDS[0]),
      color: text,
      fontSize: number(get("FontSize"), 12, 6, 24),
      letterSpacing: number(get("LetterSpacing"), 2, 0, 10),
      face: face(get("FontFamily"), get("FontWeight"), index === 1),
      transform: TRANSFORMS.has(transform) ? (transform as Transform) : "uppercase",
      opacity: number(get("TextOpacity"), 1, 0, 1),
      ...(rotation !== 0 && { rotation }),
      ...(cast && { shadow: cast }),
      ...(/^[\da-z]{1,60}$/.test(slug) && {
        icon: {
          slug,
          color: color(get("IconColor"), text),
          size: number(get("IconSize"), 16, 6, 30),
          position: get("IconPosition") === "right" ? ("right" as const) : ("left" as const),
        },
      }),
    });
  }
  return {
    panels,
    scale: number(query.get("scale"), 1, 0.25, 4),
    radius: number(query.get("borderRadius"), 0, 0, 17.5),
  };
}
