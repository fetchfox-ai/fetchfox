---
name: fetchfox
description: Use FetchFox to read a web page as Markdown, discover URLs that match a pattern, or extract structured records from pages with a shared layout. Use this skill for FetchFox scraping tasks and integrations through its MCP server, CLI, or JavaScript/TypeScript SDK.
license: ISC
---

# FetchFox

Choose the operation from what the user already has and what they need back.

| Starting point | Desired result | Operation |
| --- | --- | --- |
| Known URL | Readable page content | `visit` with `include: ["markdown"]`. Read `results[0].markdown.body`. |
| Known detail or listing URLs | A record or a list of records | `extract` with a field template. Read `results.items`. |
| Seed page and URL pattern | Matching links | `crawl` with `startUrls`, `pattern`, and a visit budget. Read `results.hits`. |
| Seed page and fields to collect | Records from discovered pages | `scrape` with the pattern, template, `maxVisits`, and `maxExtracts`. |

For extraction, group pages that share a layout and send their URLs in one request. Use `perPage: "one"` for one product or job posting per page, and `"many"` for a listing. Describe each field precisely, including units or currency when they matter.

## Connect

If FetchFox MCP tools are available, use them directly. The Streamable HTTP endpoint is `https://api.fetchfox.ai/mcp`. Tool discovery and `help` work before sign-in. Use the advertised input schema for the operation. [MCP guide](https://fetchfox.ai/docs/mcp)

For shell work, use the FetchFox CLI. This shell function runs the pinned release without adding a project dependency. The schema lookup works without a key.

```sh
ff() { npx --yes https://github.com/fetchfox-ai/fetchfox/releases/download/v1.1.0/fetchfox-sdk-1.1.0.tgz "$@"; }
ff schema extract --json
```

Data operations use credits. The CLI and SDK read a key or scoped bearer token from `FETCHFOX_API_KEY`. If credentials are missing, agents can follow the owner-approval flow in `auth.md`. For JavaScript or TypeScript integrations, use the same operations on a `FetchFox` client. [Agent signup](https://fetchfox.ai/auth.md) · [SDK examples](https://github.com/fetchfox-ai/fetchfox#javascript-and-typescript)

## Extract a batch

For this example, the user wants the title and displayed price of two books. Passing JSON on stdin preserves the field descriptions and URLs without shell escaping.

```sh
ff extract --input - --json <<'JSON'
{
  "urls": [
    "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
    "https://books.toscrape.com/catalogue/tipping-the-velvet_999/index.html"
  ],
  "template": {
    "title": "Exact book title as displayed",
    "price": "Displayed price including currency"
  },
  "perPage": "one"
}
JSON
```

For long runs, add `--detach` and save the returned `jobId`. Resume with `ff job "$jobId" --wait --json`. After completion, use `ff items "$jobId" --all` for newline-delimited JSON or `ff export "$jobId" --format csv` for CSV. If a submission times out before returning an ID, inspect `ff jobs --limit 10` for the existing job before retrying a paid request.
