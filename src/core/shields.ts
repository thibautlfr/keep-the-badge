// The Shields.io badge closest to one of ours, for those who prefer a host with a team behind it.
import type { Spec } from "./spec.ts";
import type { Badge } from "./types.ts";

const escape = (text: string): string => encodeURIComponent(text.replaceAll("-", "--").replaceAll("_", "__"));
const bare = (color: string): string => color.replace(/^#/, "");

function address(left: string, right: string, leftColor: string, rightColor: string, extra = ""): string {
  return `https://img.shields.io/badge/${escape(left)}-${escape(right)}-${bare(rightColor)}?style=for-the-badge&labelColor=${bare(leftColor)}${extra}`;
}

export function shieldsForBadge({ left, right, colors }: Badge): string {
  return address(left, right, colors[0], colors[1]);
}

/** Shields.io draws two panels: the third of a custom badge joins the second. */
export function shieldsForSpec({ panels }: Spec): string {
  const [first, second, third] = panels;
  if (!first) return "";
  const icon = first.icon ?? second?.icon;
  const logo = icon ? `&logo=${icon.slug}&logoColor=${bare(icon.color)}` : "";
  if (!second) return address("", first.label || " ", first.background, first.background, logo);
  const rest = third ? `${second.label} ${third.label}`.trim() : second.label;
  // Shields.io allows an empty left panel, never an empty right one.
  if (!rest) return address("", first.label || " ", second.background, first.background, logo);
  return address(first.label, rest, first.background, second.background, logo);
}
