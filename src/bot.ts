import type { UsesClient } from './client.js';
import {
  hasRunHandlers,
  type BotRunOptions,
  type ExtractionResult,
  type ExtractedItem,
  type Cost,
  type FingerprintResult,
} from './client/ExtractionStream.js';

type DynamicItem = Record<string, unknown>;
export type DynamicBot = Bot<DynamicItem, DynamicItem> &
  Record<
    string,
    (
      args: DynamicItem,
      options?: ExtractOptions<DynamicItem>
    ) => Promise<ExtractResult<DynamicItem>>
  >;
type Flat<K, V> = K extends 'urls'
  ? { urls: V }
  : Extract<keyof V, 'limit' | 'waitMs' | 'proxy' | 'onItems'> extends never
    ? V
    : { fields: V };
type Reserved =
  | 'then'
  | 'toJSON'
  | 'constructor'
  | 'prototype'
  | 'plan'
  | 'build'
  | 'runs'
  | 'invites'
  | 'heal'
  | 'regenerate-description'
  | 'get_run'
  | 'get_bot'
  | 'search_docs'
  | 'fetch_docs'
  | 'run'
  | 'rebuild'
  | 'refresh'
  | 'metadata'
  | 'input-help';
export type InputMethods<T, M> = {
  [K in Exclude<keyof M, keyof Bot | Reserved>]: (
    args: Flat<K, M[K]> & { limit?: number },
    options?: ExtractOptions<T>
  ) => Promise<ExtractResult<T>>;
};
const reserved = new Set<Reserved>([
  'then',
  'toJSON',
  'constructor',
  'prototype',
  'plan',
  'build',
  'runs',
  'invites',
  'heal',
  'regenerate-description',
  'get_run',
  'get_bot',
  'search_docs',
  'fetch_docs',
  'run',
  'rebuild',
  'refresh',
  'metadata',
  'input-help',
]);
export type ExtractOptions<T> = BotRunOptions & {
  onItems?: (items: T[]) => void | Promise<void>;
};
export type ExtractResult<T> = {
  items: T[];
  records: ExtractedItem<T>[];
  cost: Cost;
};
type RecordOptions<T> = BotRunOptions & {
  onItems?: (records: ExtractedItem<T>[]) => void | Promise<void>;
};
type BotOptions = UsesClient & { username: string; name: string; urls?: string[] };

export class Bot<T = Record<string, unknown>, Input extends object = Record<string, unknown>> {
  readonly username: string;
  readonly name: string;
  readonly #client: UsesClient['client'];
  readonly #urls?: string[];

  constructor(options: BotOptions) {
    this.username = options.username;
    this.name = options.name;
    this.#client = options.client;
    this.#urls = options.urls;
    return new Proxy(this, {
      get(target, key) {
        if (Reflect.has(target, key)) {
          const val = Reflect.get(target, key, target);
          return typeof val === 'function' && key !== 'constructor' ? val.bind(target) : val;
        }
        if (
          typeof key !== 'string' ||
          !/^[A-Za-z][\w-]{0,63}$/.test(key) ||
          key.startsWith('extract_') ||
          reserved.has(key as Reserved)
        ) {
          return;
        }
        return (args: Record<string, unknown>, options?: ExtractOptions<T>) =>
          target.#method(key, args, options);
      },
    });
  }

  async #method(name: string, args: Record<string, unknown>, options: ExtractOptions<T> = {}) {
    if (options.onItems || hasRunHandlers(options)) {
      const { limit, ...rest } = args;
      const nested =
        rest.fields &&
        typeof rest.fields === 'object' &&
        ['limit', 'waitMs', 'proxy', 'onItems'].some((key) =>
          Object.hasOwn(rest.fields as object, key)
        );
      const input = name === 'urls' ? args : { [name]: nested ? rest.fields : rest, limit };
      const run: (input: Input, options: ExtractOptions<T>) => Promise<ExtractResult<T>> =
        this.extract.bind(this);
      return run(input as Input, options);
    }
    const { result, cost } = await this.#client.call<ExtractionResult<T>>(
      'POST',
      this.path + '/' + name,
      args,
      options.signal
    );
    return { items: result.map((row) => row.data), records: result, cost };
  }

  get path() {
    return '/bots/' + encodeURIComponent(this.username) + '/' + encodeURIComponent(this.name);
  }

  async extract(
    ...args: {} extends Input
      ? [input?: Input, options?: ExtractOptions<T>]
      : [input: Input, options?: ExtractOptions<T>]
  ): Promise<ExtractResult<T>> {
    const [input, options = {}] = args;
    const output = await this.records(input ?? ({} as Input), {
      ...options,
      onItems:
        options.onItems &&
        (async (records) => {
          await options.onItems?.(records.map((r) => r.data));
        }),
    });
    return { items: output.result.map((r) => r.data), records: output.result, cost: output.cost };
  }

  /** Raw API records with timestamps, URLs, fingerprints and citations. */
  async records(input: Input, options: RecordOptions<T> = {}): Promise<ExtractionResult<T>> {
    const params =
      this.#urls && Object.keys(input).every((k) => k === 'limit')
        ? { ...input, urls: this.#urls }
        : input;
    if (options.onItems || hasRunHandlers(options)) {
      return this.#client.extract({
        ...options,
        username: this.username,
        name: this.name,
        input: params,
        onItems: options.onItems as RecordOptions<unknown>['onItems'],
      }) as Promise<ExtractionResult<T>>;
    }
    return this.#client.call('POST', this.path + '/extract', params, options.signal);
  }

  fingerprint(input: T, options: BotRunOptions = {}): Promise<FingerprintResult> {
    if (hasRunHandlers(options)) {
      return this.#client.fingerprint({
        ...options,
        username: this.username,
        name: this.name,
        input,
      });
    }
    return this.#client.call('POST', this.path + '/fingerprint', input, options.signal);
  }
}
