import test from 'node:test';
import assert from 'node:assert/strict';
import { FetchFox, FetchFoxAPIError, configure, visit, jobs, apiKey } from 'fetchfox-sdk';
const json = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...headers } });
test('instance credentials stay in headers; legacy exports strip transport options and retain casing', async () => {
  const seen = [];
  const fetch = async (url, init) => {
    seen.push([url, init]);
    return json({ job_id: 'j', results: [{ my_field: 'unchanged' }] });
  };
  const a = new FetchFox({ host: 'https://first.test', apiKey: 'one', fetch });
  const b = new FetchFox({ host: 'https://second.test', apiKey: 'two', fetch });
  const [r] = await Promise.all([a.visit('https://example.org'), b.visit({ url: 'https://example.org' })]);
  assert.deepEqual(r, { jobId: 'j', results: [{ my_field: 'unchanged' }] });
  assert.deepEqual(
    seen.map(([u, i]) => [u.hostname, i.headers.get('Authorization')]),
    [
      ['first.test', 'Bearer one'],
      ['second.test', 'Bearer two'],
    ],
  );
  assert.deepEqual(JSON.parse(seen[0][1].body), { url: 'https://example.org', include: ['markdown'] });
  assert.ok(!JSON.stringify(a).includes('one'));
  configure({ host: 'https://legacy.test', apiKey: 'configured', fetch });
  await visit({ host: 'https://alt.test', apiKey: 'explicit', url: 'https://example.org' });
  assert.deepEqual(JSON.parse(seen.at(-1)[1].body), { url: 'https://example.org' });
  await jobs.list({ types: ['crawl', 'extract'], limit: 2 });
  assert.equal(seen.at(-1)[0].search, '?types=crawl%2Cextract&limit=2');
  assert.ok(!String(seen.at(-1)[0]).includes('configured'));
  configure({ apiKey: null });
  assert.equal(apiKey(), undefined);
});
test('read retries honor retry-after; job submissions are attempted only once', async () => {
  let calls = 0;
  const fox = new FetchFox({
    fetch: async () =>
      ++calls === 1 ? json({ error: 'busy' }, 429, { 'Retry-After': '0' }) : json({ remaining: 42 }),
  });
  assert.equal((await fox.credits.balance.get()).remaining, 42);
  calls = 0;
  await assert.rejects(
    () => fox.visit('https://example.org'),
    (e) => e instanceof FetchFoxAPIError && e.status === 429,
  );
  assert.equal(calls, 1);
});
test('signal aborts waiting requests; absolute URLs and untrusted host overrides cannot forward credentials', async () => {
  const ac = new AbortController();
  ac.abort();
  const fox = new FetchFox({ apiKey: 'test', fetch: async () => assert.fail('unexpected network access') });
  await assert.rejects(fox.visit('https://example.com', { signal: ac.signal }), { name: 'AbortError' });
  await assert.rejects(fox.call('GET', '//example.net/data'), /configured FetchFox host/);
  await assert.rejects(fox.call('GET', '/api/jobs', { host: 'https://other.test' }), /separate client/);
});
test('detached handle polls the original host and reads an already-finished job', async () => {
  const requests = [];
  const fox = new FetchFox({
    host: 'https://staging.api.fetchfox.ai',
    apiKey: 'owner',
    fetch: async (u, i) => {
      requests.push([String(u), i]);
      return json(
        i.method === 'POST'
          ? { jobId: 'abc', url: '/api/jobs/abc' }
          : { jobId: 'abc', state: 'completed', results: { hits: ['a'] } },
      );
    },
  });
  const job = await fox.crawl.detach({ pattern: 'https://example.org/*' });
  assert.equal(job.appUrl, 'https://staging.app.fetchfox.ai/jobs/abc');
  assert.deepEqual(JSON.parse(requests[0][1].body), { pattern: 'https://example.org/*', detach: true });
  assert.deepEqual((await job.finished()).results.hits, ['a']);
  assert.equal((await job.completed()).state, 'completed');
  assert.equal(requests.at(-1)[1].headers.get('Authorization'), 'Bearer owner');
  assert.ok(!JSON.stringify(job).includes('owner'));
});
test('explicit waits stop on failed jobs; pagination does not replay a capped page', async () => {
  const states = ['active', 'failed'];
  const offsets = [];
  const fox = new FetchFox({
    fetch: async (url) => {
      if (url.pathname.endsWith('/items')) {
        const offset = Number(url.searchParams.get('offset'));
        offsets.push(offset);
        return json({
          meta: { next: 'https://untrusted.test/api/jobs/x/items?offset=1' },
          results: [{ i: 0 }],
        });
      }
      return json({ state: states.shift() ?? 'failed', jobId: 'x' });
    },
  });
  assert.equal((await fox.jobs.wait('x', { intervalMs: 1 })).state, 'failed');
  const rows = [];
  for await (const row of fox.jobs.iterateItems('x')) rows.push(row);
  assert.deepEqual(rows, [{ i: 0 }]);
  assert.deepEqual(offsets, [0, 1]);
});
test('artifact URL and CSV exports preserve their native response formats', async () => {
  const fox = new FetchFox({
    fetch: async (url, init) => {
      if (url.pathname.includes('/artifacts/')) {
        assert.equal(init.redirect, 'manual');
        return new Response(null, { status: 302, headers: { Location: 'https://storage.example/artifact' } });
      }
      return new Response('title,price\n', { headers: { 'Content-Type': 'text/csv' } });
    },
  });
  assert.equal(await fox.artifacts.url('a-b-c'), 'https://storage.example/artifact');
  assert.equal(await fox.jobs.export('abc', 'csv'), 'title,price\n');
});
