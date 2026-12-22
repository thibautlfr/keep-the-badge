# Contributing

Issues and pull requests are welcome. One person reviews them, so small and focused goes faster.

## A badge that does not migrate

Open an issue with the address as it is written in your README. That is the most useful report there is.

## An idea

Open an issue too, even for a rough one. What you are trying to do matters more than the solution. A thumbs up on an existing issue counts.

## A new badge

1. Add one SVG to `badges/`, named in lower case with hyphens (`made-with-zig.svg`), 35 units high, words converted to outlines.
2. Add its file name to `badges/served.txt`, then run `pnpm catalog`.
3. Run `pnpm verify`.

A badge is accepted when many projects could use it. It is refused when it advertises a product, insults someone, or takes a side in politics. An SVG may only draw: scripts, links, images and references outside the file are rejected by the checks.

Files are never renamed or removed, because READMEs point at them.

## Code

Open an issue before anything larger than a fix. The scope is small on purpose: [`docs/brief.md`](docs/brief.md) says what the project refuses. Commits and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org).
