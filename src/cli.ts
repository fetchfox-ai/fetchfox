#!/usr/bin/env node
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { stdin, stdout, stderr } from 'node:process';
import { Command, Option, InvalidArgumentError, CommanderError } from 'commander';
import { FetchFox, FetchFoxAPIError } from './index.js';
import type { Fields, Format, OperationSchema } from './index.js';

const version = createRequire(import.meta.url)('../package.json').version;
const program = new Command('fetchfox');
const machine = process.argv.includes('--json');
if (machine) program.configureOutput({ writeErr: () => {} });
const integer = (value: string) => {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new InvalidArgumentError('Expected a nonnegative integer');
  return Number(value);
};
const positive = (value: string) => {
  const n = integer(value);
  if (n === 0) throw new InvalidArgumentError('Expected a positive integer');
  return n;
};
program
  .description('Visit web pages, crawl sites and extract records with FetchFox.')
  .version(version)
  .option('--host <origin>', 'API origin (default: FETCHFOX_HOST or https://api.fetchfox.ai)')
  .option('--timeout <ms>', 'request or job wait timeout in milliseconds', positive)
  .option('--json', 'compact JSON output and machine-readable errors')
  .showHelpAfterError()
  .exitOverride();
program.addHelpText(
  'after',
  '\nSet FETCHFOX_API_KEY for data operations. Agents can register at https://fetchfox.ai/auth.md.\nTry: fetchfox schema visit',
);
const client = () => new FetchFox({ host: program.opts().host, timeoutMs: program.opts().timeout });
function write(value: unknown) {
  stdout.write(JSON.stringify(value, null, program.opts().json || !stdout.isTTY ? undefined : 2) + '\n');
}
async function jsonInput(file?: string): Promise<Fields> {
  if (!file) return {};
  let input;
  if (file === '-') {
    const chunks: Buffer[] = [];
    for await (const chunk of stdin) chunks.push(Buffer.from(chunk));
    input = Buffer.concat(chunks).toString('utf8');
  } else input = await readFile(file, 'utf8');
  const value = JSON.parse(input);
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('--input requires a JSON object');
  for (const name of [
    'host',
    'apiKey',
    'appHost',
    'headers',
    'signal',
    'timeoutMs',
    'apiHost',
    '__proto__',
    'prototype',
    'constructor',
  ]) {
    if (Object.hasOwn(value, name)) throw new Error('Unexpected transport field in --input: ' + name);
  }
  return value;
}
const operations = ['visit', 'extract', 'crawl', 'scrape', 'agent', 'plan'] as const;
type Operation = (typeof operations)[number];
const summaries: Record<Operation, string> = {
  visit: 'Read one or more URLs as Markdown, HTML or text.',
  extract: 'Extract fields from one or more pages using a shared template.',
  crawl: 'Discover matching URLs from a starting page or URL pattern.',
  scrape: 'Combine link discovery and structured extraction.',
  agent: 'Run a natural-language scraping task.',
  plan: 'Generate a scraping plan for a URL.',
};
function assertTarget(args: Fields) {
  if (Boolean(args.url) === Boolean(args.urls)) throw new Error('Provide one URL or an array of URLs');
}
for (const name of operations) {
  const cmd = program
    .command(name)
    .description(summaries[name])
    .argument(
      name === 'agent' ? '[prompt...]' : '[urls...]',
      name === 'agent' ? 'task description' : 'target URLs',
    )
    .option('--input <file>', 'read the API request from JSON (use - for stdin)')
    .option('--detach', 'return a job ID immediately');
  if (name === 'visit')
    cmd
      .addOption(
        new Option('-f, --format <format>', 'page format').choices([
          'markdown',
          'html',
          'text',
          'slimHtml',
          'raw',
          'meta',
        ]),
      )
      .addOption(new Option('-o, --output <mode>', 'output format').choices(['json', 'raw', 'pretty']));
  if (name === 'extract' || name === 'scrape')
    cmd
      .option('-t, --template <fields>', 'field descriptions as a JSON object or plain text')
      .addOption(new Option('--per-page <mode>', 'record count per page').choices(['one', 'many']));
  if (name === 'crawl' || name === 'scrape')
    cmd
      .option('--pattern <pattern>', 'target URL pattern')
      .option('--query <text>', 'describe URLs to find')
      .option('--max-visits <n>', 'visit budget', positive)
      .option('--max-depth <n>', 'maximum link depth', integer);
  if (name === 'scrape') cmd.option('--max-extracts <n>', 'extraction budget', positive);
  if (['visit', 'crawl', 'extract', 'scrape'].includes(name)) cmd.option('-p, --proxy <tier>', 'proxy tier');
  cmd.action(async (targets: string[], opts) => {
    const args = await jsonInput(opts.input);
    if ((name === 'visit' || name === 'extract') && targets.length) {
      if ('url' in args || 'urls' in args) throw new Error('Supply targets as arguments or in --input');
      if (targets.length === 1) args.url = targets[0];
      else args.urls = targets;
    }
    if (name === 'plan' && targets.length) {
      if (targets.length !== 1) throw new Error('Plan accepts one URL');
      args.url = targets[0];
    }
    if (name === 'agent' && targets.length) args.prompt = targets.join(' ');
    if ((name === 'crawl' || name === 'scrape') && targets.length) {
      if (targets.length === 1 && targets[0].includes('*') && !opts.pattern) args.pattern = targets[0];
      else args.startUrls = targets;
    }
    for (const field of [
      'detach',
      'perPage',
      'pattern',
      'query',
      'maxVisits',
      'maxDepth',
      'maxExtracts',
      'proxy',
    ])
      if (opts[field] !== undefined) args[field] = opts[field];
    if (opts.template !== undefined)
      args.template = opts.template.trimStart().startsWith('{') ? JSON.parse(opts.template) : opts.template;
    if (name === 'visit') {
      if (opts.format) args.include = [opts.format];
      else args.include ??= ['markdown'];
    }
    if (name === 'visit' || name === 'extract') assertTarget(args);
    if ((name === 'extract' || name === 'scrape') && !args.template)
      throw new Error('Supply --template or a template in --input');
    if ((name === 'crawl' || name === 'scrape') && !args.pattern && !args.query && !args.startUrls)
      throw new Error('Supply a start URL, pattern or query');
    if (name === 'agent' && !args.prompt) throw new Error('Supply a task description');
    if (name === 'plan' && !args.url) throw new Error('Supply a URL');
    if (opts.output && opts.output !== 'json' && (args.detach || program.opts().json))
      throw new Error('Raw output requires a synchronous visit without --json');
    const out = await client().call<any>('POST', '/api/' + name, args);
    if (opts.output === 'raw' || opts.output === 'pretty') {
      const format = opts.format ?? (args.include as Format[])[0];
      for (const page of out.results) {
        const value = page[format];
        if (value?.body !== undefined)
          stdout.write((typeof value.body === 'string' ? value.body : JSON.stringify(value.body)) + '\n');
        else if (value?.link) stdout.write(value.link + '\n');
        else if (value && format === 'meta') write(value);
        else throw new Error('Page has no ' + format + ' output');
      }
    } else write(out);
  });
}
program
  .command('schema [operation]')
  .description('Discover API methods and JSON input schemas (no API key required).')
  .action(async (name?: string) => {
    const catalog = await client().schema();
    if (!name) {
      write(catalog);
      return;
    }
    const op = catalog.operations.find((o: OperationSchema) => o.name === name);
    if (!op) throw new Error('Unknown operation: ' + name);
    write(op);
  });
program
  .command('balance')
  .description('Show remaining credits.')
  .action(async () => write(await client().credits.balance.get()));
program
  .command('jobs')
  .description('List recent jobs.')
  .option('--limit <n>', 'max records', positive)
  .option('--offset <n>', 'starting offset', integer)
  .action(async (opts) => write(await client().jobs.list(opts)));
program
  .command('job <id>')
  .description('Get a job or wait for its terminal state.')
  .option('--wait', 'poll until finished')
  .action(async (id, opts) => {
    const state = opts.wait
      ? await client().jobs.wait(id, { timeoutMs: program.opts().timeout })
      : await client().jobs.get(id);
    write(state);
    if (opts.wait && state.state !== 'completed') process.exitCode = 1;
  });
program
  .command('stop <id>')
  .description('Request cancellation of a job.')
  .action(async (id) => write(await client().jobs.stop(id)));
program
  .command('items <id>')
  .description('Read records from a job.')
  .option('--limit <n>', 'page size', positive)
  .option('--offset <n>', 'starting offset', integer)
  .option('--all', 'stream all accessible pages as JSON Lines')
  .action(async (id, opts) => {
    const fox = client(),
      page = { limit: opts.limit, offset: opts.offset };
    if (opts.all) {
      for await (const item of fox.jobs.iterateItems(id, page)) {
        if (!stdout.write(JSON.stringify(item) + '\n'))
          await new Promise((resolve) => stdout.once('drain', resolve));
      }
    } else write(await fox.jobs.items(id, page));
  });
program
  .command('export <id>')
  .description('Write a job export to stdout.')
  .addOption(new Option('--format <format>').choices(['csv', 'jsonl']).default('csv'))
  .action(async (id, opts) => {
    const content = await client().jobs.export(id, opts.format);
    stdout.write(content ?? '');
  });
stdout.on('error', (error) => {
  if ((error as NodeJS.ErrnoException).code === 'EPIPE') process.exit(0);
  throw error;
});
try {
  await program.parseAsync();
} catch (error) {
  if (error instanceof CommanderError && error.exitCode === 0) process.exitCode = 0;
  else {
    const message = error instanceof Error ? error.message : String(error);
    const status = error instanceof FetchFoxAPIError ? error.status : undefined;
    if (machine) stderr.write(JSON.stringify({ error: message, ...(status && { status }) }) + '\n');
    else if (!(error instanceof CommanderError)) stderr.write(message + '\n');
    process.exitCode = error instanceof FetchFoxAPIError ? 1 : 2;
  }
}
