// Draws a custom badge as outlines, in the two faces of the original's static badges.
import type { Face, Panel, Spec, Transform } from "./spec.ts";

export type Glyphs = Record<Face, { capHeight: number; glyphs: Record<string, [advance: number, outline: string]> }>;
/** Icon outlines on a 24-unit square, by slug. A missing icon leaves the badge without it. */
export type Icons = Readonly<Record<string, string>>;

const HEIGHT = 35;
const PADDING = 13;
const ICON_GAP = 8;

const round = (value: number): number => Math.round(value * 100) / 100;

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeXml = (text: string): string =>
  text
    // Characters XML 1.0 forbids even when escaped
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[&<>"']/g, (character) => ENTITIES[character] ?? "");

function transformed(label: string, transform: Transform): string {
  if (transform === "uppercase") return label.toUpperCase();
  if (transform === "lowercase") return label.toLowerCase();
  if (transform === "capitalize") return label.charAt(0).toUpperCase() + label.slice(1).toLowerCase();
  return label;
}

interface Drawing {
  width: number;
  at: (x: number) => string;
}

function drawText(panel: Panel, glyphs: Glyphs): Drawing {
  const { capHeight, glyphs: known } = glyphs[panel.face];
  const characters = [...transformed(panel.label, panel.transform)];
  const size = panel.fontSize / 1000;
  const baseline = HEIGHT / 2 + (capHeight * size) / 2;
  const opacity = panel.opacity < 1 ? ` fill-opacity="${String(panel.opacity)}"` : "";

  // Scripts the outlines do not cover are left to the reader's own fonts, on an estimated width.
  if (characters.some((character) => !Object.hasOwn(known, character))) {
    const wide = /[\u1100-\u11ff\u2e80-\ud7ff\uf900-\ufaff\uff00-\uff60\u{1f300}-\u{1faff}]/u;
    const width = characters.reduce(
      (sum, c) => sum + panel.fontSize * (wide.test(c) ? 1.05 : 0.7) + panel.letterSpacing,
      -panel.letterSpacing,
    );
    const weight = panel.face.endsWith("800") ? 800 : 500;
    return {
      width,
      at: (x) =>
        `<text x="${String(round(x))}" y="${String(round(baseline))}" textLength="${String(round(width))}" font-family="Montserrat,Roboto,Verdana,sans-serif" font-size="${String(panel.fontSize)}" font-weight="${String(weight)}" fill="${panel.color}"${opacity}>${escapeXml(characters.join(""))}</text>`,
    };
  }

  let pen = 0;
  const placed = characters.map((character) => {
    const [advance, outline] = known[character] ?? [0, ""];
    const x = pen;
    pen += advance * size + panel.letterSpacing;
    return { x, outline };
  });
  return {
    width: Math.max(0, pen - panel.letterSpacing),
    at: (start) =>
      `<g fill="${panel.color}"${opacity}>${placed
        .filter(({ outline }) => outline)
        .map(
          ({ x, outline }) =>
            `<path transform="translate(${String(round(start + x))} ${String(round(baseline))}) scale(${String(size)})" d="${outline}"/>`,
        )
        .join("")}</g>`,
  };
}

export function renderBadge(spec: Spec, glyphs: Glyphs, icons: Icons = {}): string {
  let x = 0;
  let backgrounds = "";
  let content = "";
  for (const panel of spec.panels) {
    const text = drawText(panel, glyphs);
    const outline = panel.icon && Object.hasOwn(icons, panel.icon.slug) ? icons[panel.icon.slug] : undefined;
    const gap = panel.label ? ICON_GAP : 0;
    const iconSpace = panel.icon && outline ? panel.icon.size + gap : 0;
    const width = text.width + iconSpace + PADDING * 2;
    // Half a unit of overlap keeps a light seam from showing between two panels at odd scales.
    backgrounds += `<path fill="${panel.background}" d="M${String(round(Math.max(0, x - 0.5)))} 0H${String(round(x + width))}V${String(HEIGHT)}H${String(round(Math.max(0, x - 0.5)))}z"/>`;
    const isLeft = panel.icon?.position === "left";
    if (panel.icon && outline) {
      const iconX = isLeft ? x + PADDING : x + PADDING + text.width + gap;
      content += `<path fill="${panel.icon.color}" transform="translate(${String(round(iconX))} ${String(round((HEIGHT - panel.icon.size) / 2))}) scale(${(panel.icon.size / 24).toFixed(4)})" d="${outline}"/>`;
    }
    content += text.at(x + PADDING + (isLeft ? iconSpace : 0));
    x += width;
  }
  const width = round(x);
  const title = escapeXml(
    spec.panels
      .map(({ label }) => label)
      .join(" ")
      .trim(),
  );
  const clip =
    spec.radius > 0
      ? `<clipPath id="r"><rect width="${String(width)}" height="${String(HEIGHT)}" rx="${String(spec.radius)}"/></clipPath>`
      : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(round(width * spec.scale))}" height="${String(round(HEIGHT * spec.scale))}" viewBox="0 0 ${String(width)} ${String(HEIGHT)}" role="img" aria-label="${title}">` +
    `<title>${title}</title>${clip}<g${clip && ' clip-path="url(#r)"'}>${backgrounds}</g>${content}</svg>`
  );
}
