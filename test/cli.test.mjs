import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
function run(args, host, input = '') {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], {
      env: { ...process.env, FETCHFOX_HOST: host, FETCHFOX_API_KEY: 'sdk-test' },
    });
    let out = '',
      err = '';
    child.stdout.on('data', (s) => (out += s));
    child.stderr.on('data', (s) => (err += s));
    child.on('error', reject);
    child.on('close', (code) => resolve({ out, err, code }));
    child.stdin.end(input);
  });
}
test('CLI provides schemas, stdin JSON, Markdown stdout, paging, and machine-readable failures', async (t) => {
  let posted;
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (chunks.length) posted = JSON.parse(Buffer.concat(chunks));
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/docs/tools.json') res.end(JSON.stringify({ operations: [{ name: 'visit' }] }));
    else if (req.url === '/api/visit')
      res.end(JSON.stringify({ jobId: 'j', results: [{ markdown: { body: '# Hello' } }] }));
    else if (req.url === '/api/extract') res.end(JSON.stringify({ jobId: 'j', results: { items: [] } }));
    else {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: 'Access denied' }));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const host = 'http://127.0.0.1:' + server.address().port;
  const raw = await run(['visit', 'https://example.org', '--output', 'raw'], host);
  assert.deepEqual(raw, { code: 0, out: '# Hello\n', err: '' });
  const payload = { urls: ['https://one.org', 'https://two.org'], template: { price: 'Price' } };
  const extracted = await run(['extract', '--input', '-', '--json'], host, JSON.stringify(payload));
  assert.equal(extracted.code, 0);
  assert.deepEqual(posted, payload);
  assert.equal(JSON.parse(extracted.out).jobId, 'j');
  const schema = await run(['schema', 'visit'], host);
  assert.deepEqual(JSON.parse(schema.out), { name: 'visit' });
  const denied = await run(['--json', 'balance'], host);
  assert.notEqual(denied.code, 0);
  assert.equal(denied.out, '');
  assert.equal(JSON.parse(denied.err).status, 403);
  const usage = await run(
    ['extract', '--input', '-', '--json'],
    host,
    JSON.stringify({ ...payload, host: 'https://elsewhere.test' }),
  );
  assert.notEqual(usage.code, 0);
  assert.match(JSON.parse(usage.err).error, /transport field/);
  const typo = await run(['visit', '--nonexistent', '--json'], host);
  assert.notEqual(typo.code, 0);
  assert.match(JSON.parse(typo.err).error, /unknown option/);
});
