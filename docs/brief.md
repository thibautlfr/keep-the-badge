# Brief

What this project is, what it refuses to be, and the decisions behind it. Read this before changing its scope.

## The problem

[For the Badge](https://github.com/andrewsbarbaro/for-the-badge) served decorative README badges from 2014 to 2026. Its founder closed it: hosted badges stop rendering on **December 31, 2026**. Every README that points at `forthebadge.com` then shows a broken image. The code and the badges stay available under the MIT licence, but no hosted replacement was announced.

## The product

Keep the Badge serves the same badges at the same paths from another address, and does the replacing for you.

1. **Same paths.** `forthebadge.com/images/badges/built-with-love.svg` becomes `<our host>/images/badges/built-with-love.svg`. Changing the host is the whole migration, by hand or with a tool.
2. **A migration tool in the browser.** Paste a README or name a public repository, get the fixed text back. Nothing is uploaded.
3. **A command** that does the same for a whole repository.
4. **A way out.** Both tools can also copy the SVG files into the user's own repository, or switch to Shields.io. Nobody should have to trust another host for a decade.
5. **A generator** for custom badges, compatible with the original's `/api/badges/generate` addresses.

## Who it is for

Maintainers who find a broken image, or the shutdown banner, in their README. They arrive once, want it fixed in under a minute, and leave. Everything on the home page serves that visit first.

## Principles

- **It must cost nothing to run.** Static files on a free plan that cannot send a bill. No database, no accounts, no server to patch, no paid service. A feature that breaks this is refused.
- **An address that was served once is served forever.** Badge files are never renamed or deleted; a test enforces it.
- **Honest about where it comes from.** The badges are the work of For the Badge's contributors. This is an independent project, not its official successor, and it says so.
- **No tracking.** No cookies, no analytics script, no third-party request. The only figure followed is the host's own count of custom badges drawn (see `architecture.md`).
- **Small.** Prefer deleting a feature to maintaining it.

## Not in scope

Accounts, user-uploaded badges hosted on the site, dynamic badges (build status, versions: Shields.io does this well), merch, opening pull requests on other people's repositories.

## Decisions

| Decision                                       | Why                                                                                                                                                                     | Set aside                                                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Cloudflare Pages                               | Static requests are free and unlimited; a subdomain works through a CNAME without moving the DNS; the free plan refuses requests past its quota instead of billing them | GitHub Pages: 100 GB a month soft limit, no response headers, no function for custom badges |
| Usage is read in Cloudflare's function metrics | They count the only thing with a quota, without a script on the pages                                                                                                   | Cloudflare Web Analytics: it counts page visits, not badges shown in READMEs                |
| One function, only for `/api/badges/generate`  | Existing READMEs use those addresses, which carry the badge in their query string. `_routes.json` keeps every other request static                                      | Pre-rendering: the combinations are endless                                                 |
| Custom badges are drawn as outlines            | An SVG shown in an `<img>` cannot load a web font, so the original's generated badges fell back to whatever font the reader had                                         | `<text>` elements                                                                           |
| Input is parsed, never pasted into the SVG     | The original wrote query parameters straight into the markup                                                                                                            |                                                                                             |
| A name of its own                              | The licence covers the code and the badges; the name and the domain belong to their owner                                                                               | "For the Badge" in the name                                                                 |
