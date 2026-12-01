import FetchFox, { visit, type Receipt, type JobState } from 'fetchfox-sdk';
const fox = new FetchFox();
const page = await visit('https://example.com');
const body: string | undefined = page.results[0].markdown?.body;
const item = await fox.extract<{ title: string }>(['https://example.com'], {
  template: { title: 'Page title' },
});
const title: string = item.results.items[0].title;
const receipt: Receipt = await fox.visit({ url: 'https://example.com', detach: true });
const run: JobState<{ hits: string[] }> = await (
  await fox.crawl.detach({ pattern: 'https://example.com/*' })
).wait();
const job = await fox.extract<{ title: string }>({
  url: 'https://example.com',
  template: { title: 'Title' },
});
const actual: string = job.results.items[0].title;
// @ts-expect-error Either url or urls may be supplied.
fox.visit({ url: 'https://example.com', urls: ['https://example.com'] });
// @ts-expect-error Extract requires a template.
fox.extract({ url: 'https://example.com' });
