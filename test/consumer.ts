import { FetchFox } from 'fetchfox-sdk';
import { z } from 'zod';

const client = new FetchFox();
const input = { trending: { language: 'python', since: 'weekly' }, limit: 5 };
for (const bot of [
  client.fox.githubTrending,
  client.fox['github-trending'],
  client.bot('fox/github-trending'),
]) {
  const response = await bot.extract(input);
  response.items[0].stars.toFixed();
  response.records[0].data.fullName.toUpperCase();
  // @ts-expect-error Invalid mode
  await bot.extract({ unknown: {} });
  // @ts-expect-error Required trending fields
  await bot.extract({ trending: {} });
  // @ts-expect-error One mode at a time
  await bot.extract({ ...input, urls: [] });
}
await client.someone.myBot.extract({ query: 'coffee' });
await client.bot('build/then').extract({});
const jobs = await client.build({
  name: 'jobs',
  sources: ['https://example.com/jobs'],
  itemSchema: z.object({ title: z.string() }),
  inputSchemas: { search: z.object({ query: z.string() }) },
});
await jobs.extract({ search: { query: 'developer' } });
await jobs.extract({ urls: ['https://example.com'] });
const result = await jobs.extract(
  { limit: 10 },
  {
    onItems(items) {
      items[0].title.toUpperCase();
    },
  }
);
result.items[0].title.toUpperCase();
// @ts-expect-error Unknown output property
result.items[0].missing;
// @ts-expect-error Incorrect search field
await jobs.extract({ search: { query: 1 } });
const fixed = await client.build({
  name: 'fixed',
  sources: ['https://example.org'],
  itemSchema: { type: 'object' },
  fixedSource: true,
});
await fixed.extract();
// @ts-expect-error Fixed sources reject URLs
await fixed.extract({ urls: [] });

await jobs.search({ query: 'developer' });
// @ts-expect-error Wrong field type
await jobs.search({ query: 3 });
(
  await client.fox.reddit.subreddit({ subreddit: 'pics', sort: 'new' })
).items[0].title.toUpperCase();
await client.fox.xTwitter.profiles({ twitterHandles: ['NASA'] });
await client.fox.redditPosts.urls({ urls: ['https://www.reddit.com/r/pics/'] });
// @ts-expect-error Missing required fields
await client.fox.reddit.subreddit({ sort: 'hot' });
