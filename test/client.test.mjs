import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { z } from 'zod';
import { APIError, FetchFox } from 'fetchfox-sdk';

const original = { fetch, WebSocket };
const options = { apiKey: 'test-key', timeoutMs: 2000 };
const record = { data: { title: 'Engineer' }, url: 'https://example.com/jobs', citations: {} };
const output = { result: [record], cost: { usd: 0.01 } };
const source = 'https://example.com/jobs';
const definition = { name: 'jobs', sources: [source], itemSchema: z.object({ title: z.string() }) };
const ready = { username: 'alice', name: 'jobs', status: 'idle', stream: null };

afterEach(() => Object.assign(globalThis, original));

function mockApi(...responses) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    init.signal.throwIfAborted();
    assert.equal(init.headers.Authorization, 'Bearer test-key');
    calls.push([url.href, init.method, init.body && JSON.parse(init.body)]);
    assert.ok(responses.length, 'Unexpected request to ' + url);
    const response = responses.shift();
    return response instanceof Response ? response : Response.json(response);
  };
  return calls;
}

function sockets(handler) {
  const opened = [];
  globalThis.WebSocket = class extends EventTarget {
    static OPEN = 1;
    static CLOSING = 2;
    readyState = 1;
    constructor(url) {
      super();
      this.url = String(url);
      opened.push(this);
      queueMicrotask(() => this.dispatchEvent(new Event('open')));
    }
    receive(message) {
      this.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(message) }));
    }
    send(raw) {
      handler(this, JSON.parse(raw));
    }
    close() {
      this.readyState = 3;
      this.dispatchEvent(new Event('close'));
    }
  };
  return opened;
}

test('official aliases and literal lookups use HTTP without a socket or user lookup', async () => {
  const opened = sockets(() => assert.fail());
  const calls = mockApi(output, output, output, output);
  const client = new FetchFox(options);
  const args = { trending: { since: 'weekly', language: 'python' }, limit: 5 };
  for (const bot of [
    client.fox.githubTrending,
    client.fox['github-trending'],
    client.bot('fox/github-trending'),
  ]) {
    assert.deepEqual(await bot.extract(args), {
      items: [record.data],
      records: [record],
      cost: output.cost,
    });
  }
  assert.deepEqual(
    calls,
    Array(3).fill(['https://fetchfox.ai/api/bots/fox/github-trending/extract', 'POST', args])
  );
  await client.alice.myBot.extract({ urls: [source] });
  assert.equal(calls[3][0], 'https://fetchfox.ai/api/bots/alice/myBot/extract');
  assert.equal(opened.length, 0);
  client.close();
});

test('reserved names, path validation and proxy safety', async () => {
  const client = new FetchFox(options);
  assert.equal(await client, client);
  assert.equal(client.fox.then, undefined);
  assert.equal(JSON.stringify(client), '{}');
  assert.equal(client.bot('build/then').path, '/bots/build/then');
  assert.throws(() => client.bot('a/b/c'));
  assert.throws(() => client.bot('../jobs'));
  await assert.rejects(client.call('GET', '//example.com'));
  assert.throws(() => new FetchFox({ apiKey: '' }), /FETCHFOX_API_KEY/);
});

test('build sends schemas and settings, then uses the saved owner and default sources', async () => {
  const calls = mockApi(ready, output, output, output);
  const client = new FetchFox({ ...options, host: 'http://localhost:3000' });
  const bot = await client.build({
    ...definition,
    visibility: 'private',
    guidelines: 'Remote only',
    inputSchemas: { search: z.object({ q: z.string() }) },
    targetItems: 5,
  });
  const [url, , body] = calls[0];
  assert.equal(url, 'http://localhost:3000/bots/data/build');
  assert.deepEqual(body.sources, [{ url: source }]);
  assert.equal(body.inputSchemas.search.properties.q.type, 'string');
  assert.equal(body.itemSchema.properties.title.type, 'string');
  assert.equal(body.targetItems, 5);
  assert.equal(body.visibility, 'private');
  assert.equal(body.guidelines, 'Remote only');
  await bot.extract({ limit: 4 });
  await bot.extract({ search: { q: 'coffee' } });
  await bot.extract({ urls: ['https://example.com/2'] });
  assert.equal(calls[1][0], 'http://localhost:3000/bots/alice/jobs/extract');
  assert.deepEqual(
    calls.slice(1).map((call) => call[2]),
    [{ urls: [source], limit: 4 }, { search: { q: 'coffee' } }, { urls: ['https://example.com/2'] }]
  );
});

test('fixed-source builds accept JSON Schema and omit urls on extraction', async () => {
  const calls = mockApi(ready, output);
  const schema = { type: 'object', properties: { title: { type: 'string' } } };
  const bot = await new FetchFox(options).build({
    ...definition,
    fixedSource: true,
    itemSchema: schema,
  });
  await bot.extract();
  assert.deepEqual(calls[0][2].itemSchema, schema);
  assert.deepEqual(calls[1][2], {});
});

const building = {
  ...ready,
  status: 'building',
  stream: { id: 'abcdefgh', buildId: 4, url: 'wss://other.example/' },
};
test('build progress is ordered and the socket uses the configured origin', async () => {
  mockApi(building);
  const events = [];
  const opened = sockets((ws, auth) => {
    assert.equal(auth.apiKey, options.apiKey);
    ws.receive({ type: 'complete' });
    ws.receive({ status: 'idle' });
    ws.close();
  });
  await new FetchFox(options).build({
    ...definition,
    async onProgress(e) {
      await Promise.resolve();
      events.push(e.type ?? e.status);
    },
  });
  assert.deepEqual(events, ['complete', 'idle']);
  assert.equal(opened[0].url, 'wss://fetchfox.ai/api/streams/abcdefgh');
  assert.equal(opened[0].readyState, 3);
});

test('build failures and early socket closure use the exact build attempt', async () => {
  const calls = mockApi(building, { status: 'error', error: 'Build failed' }, building);
  sockets((ws) => ws.close());
  await assert.rejects(new FetchFox(options).build(definition), /Build failed/);
  assert.equal(calls[1][0], 'https://fetchfox.ai/api/bots/alice/jobs/builds/4');
  sockets((ws) => ws.receive({ status: 'idle', error: 'Source unavailable' }));
  await assert.rejects(new FetchFox(options).build(definition), /Source unavailable/);
});

test('concurrent streaming runs share a socket and preserve their owners and rows', async () => {
  const opened = sockets((ws, message) => {
    if (message.apiKey) return ws.receive({ type: 'ready' });
    const { requestId, username } = message;
    ws.receive({ requestId, type: 'items', items: [{ data: { username } }] });
    ws.receive({ requestId, type: 'complete', count: 1, cost: output.cost });
  });
  const client = new FetchFox(options);
  await Promise.all(
    ['alice', 'bob'].map(async (username) => {
      const received = [];
      const result = await client[username].jobs.extract(
        {},
        {
          async onItems(items) {
            await Promise.resolve();
            received.push(...items);
          },
        }
      );
      assert.deepEqual(result.items, [{ username }]);
      assert.deepEqual(received, result.items);
    })
  );
  client.close();
  assert.equal(opened.length, 1);
  assert.equal(opened[0].readyState, 3);
});

test('API failures and aborts propagate without retrying paid runs', async () => {
  const calls = mockApi(Response.json({ error: 'No access' }, { status: 403 }));
  const bot = new FetchFox(options).alice.jobs;
  await assert.rejects(
    bot.extract(),
    (e) => e instanceof APIError && e.status === 403 && e.message === 'No access'
  );
  await assert.rejects(bot.extract({}, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(calls.length, 1);
});

test('flat input methods use the alias path and keep the extract response shape', async () => {
  const calls = mockApi(output, output, output);
  const client = new FetchFox(options);
  const args = { subreddit: 'pics', sort: 'new', limit: 2 };
  assert.equal(client.fox.reddit.then, undefined);
  assert.equal(client.fox.reddit.build, undefined);
  assert.deepEqual(await client.fox.redditPosts.subreddit(args), {
    items: [record.data],
    records: [record],
    cost: output.cost,
  });
  await client.fox.xTwitter.urls({ urls: [source] });
  await client.bot('alice/jobs').search({ query: 'developer' });
  assert.deepEqual(
    calls.map(([url, , body]) => [new URL(url).pathname, body]),
    [
      ['/api/bots/fox/reddit/subreddit', args],
      ['/api/bots/fox/x-twitter/urls', { urls: [source] }],
      ['/api/bots/alice/jobs/search', { query: 'developer' }],
    ]
  );
});

test('streaming methods restore the canonical input before opening a run', async () => {
  const client = new FetchFox(options);
  sockets((ws, message) => {
    if (message.apiKey) return ws.receive({ type: 'ready' });
    assert.deepEqual(message.input, { subreddit: { subreddit: 'pics', sort: 'new' }, limit: 1 });
    ws.receive({ requestId: message.requestId, type: 'complete', count: 0, cost: output.cost });
  });
  await client.fox.reddit.subreddit({ subreddit: 'pics', sort: 'new', limit: 1 }, { onItems() {} });
  client.close();
});
