import { HOST, ORIGINAL_REPOSITORY, REPOSITORY } from "../config.ts";
import { badges } from "../data/catalog.ts";

const listed = badges.filter(({ featured, unlisted }) => !featured && !unlisted).map(({ name }) => name);

/** The migration and the badges, for assistants. See https://llmstxt.org. */
const text = `# Keep the Badge

> The ${String(badges.length)} README badges of For the Badge (forthebadge.com), served at the same paths from ${HOST}. forthebadge.com stops serving images on December 31, 2026. Free, no account, no key. Independent project, not affiliated with For the Badge.

## Migrate a repository

Replace the host and keep the rest of the address. This is the whole migration in almost every case:

- before: https://forthebadge.com/images/badges/built-with-love.svg
- after: ${HOST}/images/badges/built-with-love.svg

Steps:

1. Search the documents of the repository (.md, .mdx, .html, .rst, .adoc) for \`forthebadge.com\`, in any letter case, with http, https or no scheme, with or without \`www.\`.
2. In each address, replace the scheme and host with \`${HOST}\`. Keep the path and the query string.
3. Handle the exceptions below.
4. Change nothing else in the files, and show the diff to the user.

Exceptions:

- \`/images/badges/<name>.png\`: PNG files no longer exist. Use \`.svg\`.
- \`/images/featured/<name>.svg\`: was broken on forthebadge.com, works here.
- \`/api/badges/generate?...\`: custom badges. Same parameters. Shadows, rotation, decoration and font variants are ignored.
- A name missing from ${HOST}/badges.json: that badge never existed or was already broken. Leave it and tell the user.
- A link to the home page, https://forthebadge.com, usually wrapped around a badge: point it to ${HOST}/.
- Addresses on img.shields.io with \`style=for-the-badge\` belong to Shields.io. They keep working: do not touch them.

Command for macOS and Linux, Markdown files only. It covers the replacement, not the exceptions:

\`\`\`bash
grep -rli --null --include="*.md" "forthebadge.com" . | xargs -0 perl -pi -e 's#https?://(www\\.)?forthebadge\\.com#${HOST}#gi'
\`\`\`

## Keep the badges in the repository instead

If the user prefers not to depend on any host: download each SVG from ${HOST}/images/badges/<name>.svg to \`.github/badges/<name>.svg\`, and write that path, relative to the document, in place of the address. The licence is MIT.

## Add a badge

- Markdown: \`![built with love](${HOST}/images/badges/built-with-love.svg)\`
- Address: \`${HOST}/images/badges/<name>.svg\`
- [Catalogue in JSON](${HOST}/badges.json): name, words, size and colours of every badge. Entries with \`"featured": true\` are under \`/images/featured/\`.

Names: ${listed.join(", ")}

## Make a custom badge

\`GET ${HOST}/api/badges/generate\` returns an SVG. Values are URL encoded.

- \`primaryLabel\`, \`secondaryLabel\`: the words of the two panels, both required unless \`panels=1\`, 80 characters at most
- \`panels=1\` with \`primaryLabel\` alone: a single panel. \`panels=3\` with \`tertiaryLabel\`: a third one
- For each panel, prefixed with \`primary\`, \`secondary\` or \`tertiary\`: \`BGColor\`, \`TextColor\` (hex), \`Icon\` (a Simple Icons slug, listed in ${HOST}/icons.json), \`IconColor\`, \`IconPosition\` (left or right), \`FontSize\`, \`LetterSpacing\`, \`TextTransform\` (uppercase, lowercase, capitalize, none)
- For the badge: \`scale\` (0.25 to 4), \`borderRadius\` (0 to 17)

Example: ${HOST}/api/badges/generate?primaryLabel=made+with&secondaryLabel=docker&secondaryIcon=docker

Limit: 100,000 custom badges a day for all users together, then they fail until midnight UTC. The listed badges are static files and have no limit. For a badge that must always show, save the SVG in the repository.

Do not use it for a build status or a version: Shields.io does those.

## More

- [Migration tool for people](${HOST}/)
- [Badge generator](${HOST}/generator/)
- [Source](${REPOSITORY})
- [The original project](${ORIGINAL_REPOSITORY})
`;

export const GET = (): Response => new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
