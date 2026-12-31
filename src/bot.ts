import type { UsesClient } from './client.js';
import {
  hasRunHandlers,
  type BotRunOptions,
  type ExtractionResult,
  type ExtractedItem,
  type Cost,
  type FingerprintResult,
} from './client/ExtractionStream.js';

export type DynamicBot = Bot<Record<string, unknown>, Record<string, unknown>>;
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
