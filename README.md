# FetchFox

Turn a web page into Markdown, discover links across a site, or extract the same fields from a batch of pages. Use the JavaScript/TypeScript client in an application or run the same operations from a shell with `npx`.

[API reference](https://fetchfox.ai/docs/api) · [Agent signup](https://fetchfox.ai/auth.md) · [MCP guide](https://fetchfox.ai/docs/mcp)

## Install the 1.1 release

The GitHub release is available now. While npm's latest tag points to 1.0.35, install the versioned release tarball to get the new SDK and CLI.

```sh
npm install https://github.com/fetchfox-ai/fetchfox/releases/download/v1.1.0/fetchfox-sdk-1.1.0.tgz
npx fetchfox-sdk schema visit
```

## Agent skill

Install the FetchFox skill in an agent project to give it instructions for choosing a scraping operation, extracting a batch of records, and resuming jobs.

```sh
npx skills add fetchfox-ai/fetchfox --skill fetchfox
```

[Read the skill](skills/fetchfox/SKILL.md)

## Quick start

Use Node.js 20.19+ on the 20.x line, or Node.js 22.12 and newer. You can explore the API before signing up.

```sh
npx --yes fetchfox-sdk schema visit
```

[Get an API key](https://fetchfox.ai/dashboard) and set `FETCHFOX_API_KEY` in your environment. An agent can use an owner-approved bearer token from [auth.md](https://fetchfox.ai/auth.md) for its permitted operations. Keep credentials on the server.

```sh
export FETCHFOX_API_KEY='your-key'
npx --yes fetchfox-sdk visit https://fetchfox.ai/docs/mcp --output raw
```

That command prints the page as Markdown. Omit `--output raw` to get the full JSON response, including the job ID and reported metrics.

## JavaScript and TypeScript

```sh
npm install fetchfox-sdk
```

Save this example as `example.mjs` and run `node example.mjs`.

```js
import { FetchFox } from 'fetchfox-sdk';

const fox = new FetchFox(); // Reads FETCHFOX_API_KEY
const page = await fox.visit('https://fetchfox.ai/docs/mcp');
console.log(page.results[0].markdown?.body);

const { results } = await fox.extract(
  [
    'https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html',
    'https://books.toscrape.com/catalogue/tipping-the-velvet_999/index.html',
  ],
  {
    template: { title: 'Exact book title', price: 'Displayed price including currency' },
    perPage: 'one',
  },
);
console.table(results.items);
```

The package ships TypeScript declarations. If your application knows its record shape, pass a type argument such as `fox.extract<{ title: string; price: string }>(urls, options)`. Validate external data before relying on its shape. CommonJS projects can use `const { FetchFox } = require('fetchfox-sdk')` on the supported Node versions.

### Long-running jobs

```js
const job = await fox.crawl.detach({
  startUrls: ['https://books.toscrape.com/'],
  pattern: 'https://books.toscrape.com/catalogue/*/index.html',
  maxVisits: 3,
});
console.log(job.id, job.appUrl);
const result = await job.wait({ timeoutMs: 120_000 });
console.log(result.state, result.results?.hits);
```

Resume from another process with `fox.jobs.wait(id)`, check once with `fox.jobs.get(id)`, or request cancellation with `fox.jobs.stop(id)`. Waiting returns the terminal state, including failure. For extraction jobs, iterate records across accessible pages using `for await (const item of fox.jobs.iterateItems(id))`.

| Task                 | Client                              | CLI                              |
| -------------------- | ----------------------------------- | -------------------------------- |
| Read page content    | `fox.visit(url)`                    | `visit URL --output raw`         |
| Extract records      | `fox.extract(urls, { template })`   | `extract URL... --template JSON` |
| Discover links       | `fox.crawl({ startUrls, pattern })` | `crawl URL --pattern PATTERN`    |
| Discover and extract | `fox.scrape({ pattern, template })` | `scrape PATTERN --template JSON` |
| Run a prompt         | `fox.agent({ prompt })`             | `agent "TASK"`                   |
| Generate a plan      | `fox.plan({ url })`                 | `plan URL`                       |
| Export job items     | `fox.jobs.export(id, 'csv')`        | `export ID --format csv`         |
| Check credit balance | `fox.credits.balance.get()`         | `balance`                        |
| Discover the API     | `fox.schema()`                      | `schema [OPERATION]`             |

### Shell scripts and agents

The CLI writes results to stdout and errors to stderr. Add `--json` for compact output and JSON errors. A nonzero exit code signals failure. The six data commands accept the API request body via `--input FILE` or `--input -` for stdin.

```sh
printf '%s\n' '{"url":"https://fetchfox.ai/docs/mcp","include":["markdown"]}' |
  npx --yes fetchfox-sdk visit --input - --json

npx --yes fetchfox-sdk extract \
  https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html \
  --template '{"title":"Exact book title","price":"Displayed price"}' \
  --per-page one --detach
```

Use the returned `jobId` with `npx --yes fetchfox-sdk job JOB_ID --wait`. Stream an extraction job as JSON Lines with `npx --yes fetchfox-sdk items JOB_ID --all`, or write a CSV using `npx --yes fetchfox-sdk export JOB_ID > items.csv`. Run `npx --yes fetchfox-sdk --help` for the command list.

For MCP-native agents, connect to `https://api.fetchfox.ai/mcp` over Streamable HTTP. Tool discovery, ping, and protocol help are public. [MCP setup](https://fetchfox.ai/docs/mcp) · [Machine-readable API catalog](https://fetchfox.ai/docs/tools.json)

### Errors and configuration

Create independent clients with `new FetchFox({ apiKey, timeoutMs, maxRetries })`. The default request timeout is 120 seconds. Transient GET failures are retried up to twice, respecting `Retry-After`. Paid job submissions are sent once. If a submission times out, inspect recent jobs before submitting again. Pass an `AbortSignal` to cancel a local wait or request. Use `jobs.stop(id)` to cancel server-side work.

```js
import { FetchFoxAPIError } from 'fetchfox-sdk';

try {
  const balance = await fox.credits.balance.get();
  console.log(balance.remaining);
} catch (error) {
  if (!(error instanceof FetchFoxAPIError)) throw error;
  console.error(error.status, error.message);
}
```

**Existing 1.0 clients** can continue using named exports such as `configure`, `visit`, and `jobs`, as well as object-style requests and `.detach()`. Prefer independent client instances when serving multiple users.

## Development

```sh
npm ci
npm test
npm pack --dry-run
```

Licensed under [ISC](./LICENSE).
