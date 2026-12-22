import { HOST } from "../config.ts";

/** What a visitor gives to an assistant. Complete by itself: some assistants cannot open a link. */
export const prompt = `The badges served by forthebadge.com stop working on December 31, 2026. Fix them in this repository.

1. Find every address on forthebadge.com in the README and the other documents (Markdown, HTML, reStructuredText).
2. Replace only the host, https://forthebadge.com, with ${HOST}. Keep the path and the query as they are.
3. Badge addresses ending in .png no longer exist: use .svg. A badge missing from ${HOST}/badges.json never existed: leave it and tell me.
4. Change nothing else. Show me the diff before you commit.

Full instructions, and how to copy the badges into the repository instead: ${HOST}/llms.txt`;
