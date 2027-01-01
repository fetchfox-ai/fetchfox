# FetchFox

Build and run web scraping bots from JavaScript or TypeScript. Get plain rows for your application and source citations for each field.

## Install

Use Node.js 22.12 or newer. Install the [v2 package](https://github.com/fetchfox-ai/fetchfox/releases/tag/v2.1.0) and set `FETCHFOX_API_KEY` in your server environment. Get a key from [FetchFox](https://fetchfox.ai/). Builds and live extractions use credits.

```sh
npm install https://github.com/fetchfox-ai/fetchfox/releases/download/v2.1.0/fetchfox-sdk-2.1.0.tgz
```

## Run an existing bot

```js
import { FetchFox } from 'fetchfox-sdk';

const client = new FetchFox();
const { items, records, cost } = await client.fox.githubTrending.extract({
  trending: { language: 'python', since: 'weekly' },
  limit: 5,
});

console.table(items);
console.log(records[0]?.citations, cost.usd);
```

Each input mode also has a method. Pass its fields directly, with an optional limit. The methods return the same items, records and cost as `extract` and support the same streaming options.

```js
const posts = await client.fox.reddit.subreddit({ subreddit: 'pics', sort: 'new', limit: 5 });
const profile = await client.fox.xTwitterUsers.profile({ handle: 'NASA' });
const timeline = await client.fox.xTwitter.profiles({ twitterHandles: ['NASA'], limit: 5 });
const links = await client.fox.reddit.urls({ urls: ['https://www.reddit.com/r/pics/'], limit: 5 });
```

For X (twitter), `client.fox.xTwitter` and `client.fox['x-twitter']` select the same bot. The earlier names `xPosts` and `redditPosts` still work.

The SDK includes typed inputs, results and examples for 54 [official bots](https://fetchfox.ai/bots/fox). Use a bot's exact name for user-created bots. For names that collide with client methods or JavaScript properties, use the full path.

```js
client.fox.githubTrending
client.fox['github-trending']
client.bot('fox/github-trending')

const bot = client.bot('alice/job-listings');
const { items } = await bot.extract({ urls: ['https://example.com/jobs'] });
```

## Build a bot

Install Zod 4 with `npm install zod@4` for inferred TypeScript results. You can also provide a JSON Schema object directly.

```js
import { FetchFox } from 'fetchfox-sdk';
import { z } from 'zod';

const client = new FetchFox();
const jobs = await client.build({
  name: 'python-jobs',
  sources: ['https://www.python.org/jobs/'],
  visibility: 'private',
  itemSchema: z.object({
    title: z.string(),
    company: z.string(),
    location: z.string(),
    url: z.string(),
  }),
});

const { items } = await jobs.extract({ limit: 20 });
console.log(items[0]?.title);
```

`build()` waits for the saved bot. The returned bot uses your example URLs when you omit an input mode. Supply `urls` for other pages, or set `fixedSource: true` at build time to restrict the bot to its configured sources. The API defaults to public visibility. Set `visibility: 'private'` explicitly for private data.

- Add `guidelines` to describe what to collect, or `inputSchemas: { search: z.object({ q: z.string() }) }` to define a custom input. Then call `bot.extract({ search: { q: 'Python' }, limit: 5 })`.
- Repeat a compatible build to reuse the saved bot. A conflicting definition raises an error. Use a fresh name to change the definition, `newOnly: true` to require a new bot, or `forceRebuild: true` to regenerate code for the same definition.
- Pass `onProgress` to observe a build. Pass an `AbortSignal` as `signal` to stop waiting. The server may still complete a submitted build.

## Stream rows

```js
try {
  const result = await jobs.extract(
    { limit: 100 },
    {
      onItems: async batch => console.table(batch),
      signal: AbortSignal.timeout(60_000),
    },
  );
  console.log(result.items.length, result.cost);
} finally {
  client.close();
}
```

Ordinary extractions use HTTP. Streaming callbacks open a shared WebSocket on demand. Each batch finishes processing before the next callback starts. Call `client.close()` when finished streaming.

Each extraction returns `items` (plain data), `records` (the same data plus URL, timestamp, fingerprint and citations), and `cost` (USD or `null` in `cost.usd` when unavailable). Use `bot.fingerprint(item)` to compute a fingerprint separately.

The client accepts `apiKey`, `host`, `basePath` and `timeoutMs` (default 15 minutes). The legacy `BAB_BUILDER_API_KEY` variable is also supported. Keep keys on the server. HTTP failures throw `APIError` with a numeric `status`.

## Development

Run `npm ci` and `npm test`. The tests use local fixtures and require no credentials. The [examples](examples) make live calls. To refresh autocomplete, run `npm run generate -- path/to/catalog.json` with a JSON array of bot names, descriptions, URLs, item schemas (`schema`) and `inputSchemas`.

## Upgrading

Version 2 replaces the v1 scraping client and CLI with the bot API. Existing CLI users can install `fetchfox-sdk@1.1.0` and use the [v1 documentation](https://github.com/fetchfox-ai/fetchfox/tree/v1.1.0). The [FetchFox plugin and skills](https://github.com/fetchfox-ai/skills) have their own repository.
