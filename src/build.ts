import { z } from 'zod';
import { start } from './reuse.js';
import { Bot, type InputMethods } from './bot.js';
import type { Client } from './client.js';
import { connectBuildStream, type BuildStreamMessage } from './client/connectBuildStream.js';

export type Schema = z.ZodType | Record<string, unknown>;
export type InputSchemas = Record<string, Schema>;
type Output<S> = S extends z.ZodType ? z.output<S> : Record<string, unknown>;
type Modes<I extends InputSchemas, F extends boolean> = {
  [K in keyof I]: I[K] extends z.ZodType ? z.input<I[K]> : Record<string, unknown>;
} & (F extends true ? {} : { urls: string[] });

export type BotInput<M> = { limit?: number } & {
  [K in keyof M]: Pick<M, K> & Partial<Record<Exclude<keyof M, K>, never>>;
}[keyof M];
type BuiltInput<M> = string extends keyof M
  ? Record<string, unknown>
  : BotInput<M> | ({ limit?: number } & Partial<Record<keyof M, never>>);

type Source = string | { url: string; scope?: 'site' | 'url' | 'pattern'; pattern?: string };
export type BuildOptions<
  S extends Schema = Schema,
  I extends InputSchemas = InputSchemas,
  F extends boolean = boolean,
> = {
  name: string;
  sources: readonly Source[];
  itemSchema: S;
  inputSchemas?: I;
  fingerprintSchema?: Schema;
  fixedSource?: F;
  visibility?: 'public' | 'private';
  guidelines?: string;
  targetItems?: number;
  newOnly?: boolean;
  forceRebuild?: boolean;
  onProgress?: (event: BuildStreamMessage) => void | Promise<void>;
  signal?: AbortSignal;
};

function json(schema: Schema, io: 'input' | 'output' = 'output') {
  return schema instanceof z.ZodType ? z.toJSONSchema(schema, { io }) : schema;
}

// The stream can disappear before a fast build's first subscriber connects.
// The build number identifies that exact attempt, even during a later rebuild.
async function wait(
  client: Client,
  path: string,
  stream: { id: string; buildId: number },
  signal: AbortSignal,
  onProgress: BuildOptions['onProgress']
) {
  signal.throwIfAborted();
  let cleanup = () => {};
  const finished = await new Promise<boolean>((resolve, reject) => {
    let queue = Promise.resolve();
    const abort = () => reject(signal.reason);
    const socket = connectBuildStream(
      { id: stream.id, url: client.streamUrl(stream.id) },
      {
        apiKey: client.apiKey,
        onMessage(message) {
          queue = queue
            .then(async () => {
              signal.throwIfAborted();
              await onProgress?.(message);
              if (message.error) {
                throw new Error(
                  typeof message.error === 'string' ? message.error : message.error.message
                );
              }
              if (message.status === 'idle') resolve(true);
            })
            .catch(reject);
        },
        onClose() {
          void queue.then(() => resolve(false));
        },
        onError() {
          void queue.then(() => resolve(false));
        },
      }
    );
    signal.addEventListener('abort', abort, { once: true });
    cleanup = () => {
      signal.removeEventListener('abort', abort);
      socket.close();
    };
  }).finally(() => cleanup());
  if (finished) return;
  while (true) {
    const result = await client.call<{ status: string; error?: string }>(
      'GET',
      path + '/builds/' + stream.buildId,
      undefined,
      signal
    );
    if (result.status === 'done') return;
    if (result.status !== 'running') throw new Error(result.error || 'Build failed');
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

export async function build<S extends Schema, I extends InputSchemas, F extends boolean>(
  client: Client,
  options: BuildOptions<S, I, F>
) {
  const signal = client.signal(options.signal);
  const sources = options.sources.map((s) => (typeof s === 'string' ? { url: s } : s));
  if (!sources.length) throw new Error('Provide at least one example URL.');
  const response = await start(
    client,
    {
      name: options.name,
      sources,
      itemSchema: json(options.itemSchema),
      inputSchemas:
        options.inputSchemas &&
        Object.fromEntries(
          Object.entries(options.inputSchemas).map(([key, schema]) => [key, json(schema, 'input')])
        ),
      fingerprintSchema: options.fingerprintSchema && json(options.fingerprintSchema),
      fixedSource: options.fixedSource,
      visibility: options.visibility,
      guidelines: options.guidelines,
      targetItems: options.targetItems,
      newOnly: options.newOnly,
      forceRebuild: options.forceRebuild,
    },
    signal
  );
  const bot = new Bot<Output<S>, BuiltInput<Modes<I, F>>>({
    client,
    name: response.name,
    username: response.username,
    urls: options.fixedSource ? undefined : sources.map((s) => s.url),
  });
  if (response.stream) {
    await wait(client, bot.path, response.stream, signal, options.onProgress);
  } else if (response.status !== 'idle') {
    throw new Error('Missing build stream');
  }
  return bot as typeof bot & InputMethods<Output<S>, Modes<I, F>>;
}
