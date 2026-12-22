# Keep the Badge

![keep the badge](https://badges.thibaut-lefrancois.com/api/badges/generate?primaryLabel=keep+the&primaryBGColor=e36d25&secondaryLabel=badge&secondaryBGColor=c9541d)
![built with love](https://badges.thibaut-lefrancois.com/images/badges/built-with-love.svg)

`forthebadge.com` stops serving badges on **December 31, 2026**. Every README that uses it then shows broken images. This project serves the same 145 badges, at the same paths, and fixes your README for you.

**[Fix a README](https://badges.thibaut-lefrancois.com)** · [All the badges](https://badges.thibaut-lefrancois.com/#badges) · [Make your own](https://badges.thibaut-lefrancois.com/generator/)

## Migrate

Change the host, keep the rest of the address:

```diff
-![forthebadge](https://forthebadge.com/images/badges/built-with-love.svg)
+![forthebadge](https://badges.thibaut-lefrancois.com/images/badges/built-with-love.svg)
```

For a whole repository, on macOS or Linux:

```bash
grep -rli --null --include="*.md" "forthebadge.com" . | xargs -0 perl -pi -e 's#https?://(www\.)?forthebadge\.com#https://badges.thibaut-lefrancois.com#gi'
```

### With an AI assistant

Open your project in an assistant that can edit files, and paste this:

```text
Replace the forthebadge.com badges in this repository, following https://badges.thibaut-lefrancois.com/llms.txt. Change nothing else, and show me the diff before you commit.
```

### In the browser

The [tool on the site](https://badges.thibaut-lefrancois.com) does it from a pasted README or the name of a public repository. It can also give you the SVG files to keep in your own repository, or the closest Shields.io badges, if you would rather not depend on another host.

| Old address                                       | Here                                                                        |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| `/images/badges/<name>.svg`, `/badges/<name>.svg` | the same                                                                    |
| `/images/badges/<name>.png` (already broken)      | repaired to `.svg` by the tool                                              |
| `/images/featured/<name>.svg` (already broken)    | works again                                                                 |
| `/api/badges/generate?…` (custom badges)          | the same parameters, except shadows, rotation, decoration and font variants |

## Limits

Free and open source, and meant to stay that way.

- **The 145 badges**: plain files, no limit.
- **Custom badges**: drawn on request, 100,000 a day for everyone together, which is what the free hosting plan allows. Past that they stop showing until midnight UTC, and nobody gets a bill.
- **No guarantee of service**: one person keeps this online. To depend on nobody, keep the SVG files in your own repository; the tool prepares them.

## How it works

A static site on Cloudflare's free plan, so it costs nothing to run and cannot send a bill. One small function draws custom badges; everything else is a file. See [`docs/architecture.md`](docs/architecture.md) and [`docs/brief.md`](docs/brief.md).

```bash
pnpm install
pnpm dev      # the site, without the custom badge function
pnpm build && pnpm preview   # everything, as in production
pnpm verify   # what CI runs
```

## Contribute

A bug, a badge that does not migrate, a new badge: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and licence

The badges are the work of the [For the Badge](https://github.com/andrewsbarbaro/for-the-badge) contributors, under the MIT licence ([`badges/LICENSE`](badges/LICENSE)). The code here is MIT too. Letters of custom badges come from Roboto and Montserrat (SIL Open Font License), icons from [Simple Icons](https://simpleicons.org) (CC0).

Independent project, not affiliated with For the Badge. Made by [Thibaut Lefrançois](https://thibaut-lefrancois.com).
