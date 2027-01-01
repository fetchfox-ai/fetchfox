import { Bot, type DynamicBot } from './bot.js';
import { build, type BuildOptions, type Schema, type InputSchemas } from './build.js';
import { APIError } from './client/APIError.js';
import {
  ExtractionStream,
  type ExtractionOptions,
  type RunOptions,
  type Logger,
} from './client/ExtractionStream.js';
import { aliases, type OfficialBots } from './generated.js';

export type FetchFoxOptions = {
  apiKey?: string;
  host?: string;
  basePath?: string;
  timeoutMs?: number;
  logger?: Logger;
};

export type UsesClient = { client: Client };
type Namespace = Record<string, DynamicBot>;

function namespace(client: Client, username: string): Namespace {
  return new Proxy(Object.create(null), {
    get(_, name) {
      if (typeof name !== 'string' || name === 'then' || name === 'toJSON') return;
      return client.bot(username + '/' + name);
    },
  });
}

export class Client {
  readonly #key: string;
  readonly #url: URL;
  readonly #timeout: number;
  readonly #logger: Logger;
  #socket?: WebSocket;
  #stream?: ExtractionStream;

  constructor(options: FetchFoxOptions = {}) {
    const env = typeof process === 'undefined' ? {} : process.env;
    this.#key = options.apiKey ?? env.FETCHFOX_API_KEY ?? env.BAB_BUILDER_API_KEY ?? '';
    if (!this.#key.trim()) throw new Error('Set FETCHFOX_API_KEY or pass { apiKey } to FetchFox.');
    this.#url = new URL(options.host ?? 'https://fetchfox.ai');
    if (!['http:', 'https:'].includes(this.#url.protocol)) throw new Error('Invalid API host');
    this.#url.pathname =
      (options.basePath ?? (options.host ? this.#url.pathname : '/api')).replace(/\/+$/, '') + '/';
    this.#timeout = options.timeoutMs ?? 900_000;
    this.#logger = options.logger ?? console;
  }

  get apiKey() {
    return this.#key;
  }

  signal(signal?: AbortSignal) {
    const timeout = AbortSignal.timeout(this.#timeout);
    return signal ? AbortSignal.any([signal, timeout]) : timeout;
  }

  bot<K extends keyof OfficialBots>(path: `fox/${K}`): OfficialBots[K];
  bot(path: string): DynamicBot;
  bot(path: string): DynamicBot {
    const [username, name, ...extra] = path.split('/');
    if (
      !username ||
      !name ||
      extra.length ||
      [username, name].some((s) => s === '.' || s === '..')
    ) {
      throw new Error('Expected a bot name in the form username/bot');
    }
    const slug = username === 'fox' && Object.hasOwn(aliases, name) ? aliases[name] : name;
    return new Bot({ client: this, username, name: slug }) as DynamicBot;
  }

  build<const S extends Schema, const I extends InputSchemas = {}, F extends boolean = false>(
    options: BuildOptions<S, I, F>
  ) {
    return build(this, options);
  }

  user() {
    return this.call<{ username: string }>('GET', '/users/me');
  }

  async call<T>(method: string, route: string, params?: unknown, signal?: AbortSignal): Promise<T> {
    if (!/^\/(?!\/)/.test(route) || route.includes('\\') || route.includes('..')) {
      throw new Error('Expected a path relative to the API.');
    }
    const url = new URL('.' + route, this.#url);
    const resp = await fetch(url, {
      method,
      signal: this.signal(signal),
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer ' + this.#key,
        ...(params !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: JSON.stringify(params),
    });
    if (!resp.ok) {
      const body = (await resp.json().catch(() => null)) as { error?: string } | null;
      throw new APIError({
        status: resp.status,
        message:
          typeof body?.error === 'string' ? body.error : 'API request failed (' + resp.status + ')',
      });
    }
    return resp.json() as Promise<T>;
  }

  streamUrl(id?: string) {
    const url = new URL(id ? 'streams/' + encodeURIComponent(id) : 'streams', this.#url);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.href;
  }

  get ws() {
    if (!this.#socket || this.#socket.readyState >= WebSocket.CLOSING) {
      const socket = new WebSocket(this.streamUrl());
      const stream = new ExtractionStream(socket, this.#logger);
      socket.addEventListener('open', () => socket.send(JSON.stringify({ apiKey: this.#key })));
      socket.addEventListener('message', ({ data }) => {
        try {
          stream.receive(JSON.parse(String(data)));
        } catch {
          socket.close(4000, 'Invalid stream response');
        }
      });
      this.#socket = socket;
      this.#stream = stream;
    }
    return this.#socket;
  }

  get #runs() {
    void this.ws;
    return this.#stream!;
  }

  extract(options: ExtractionOptions) {
    return this.#runs.extract({ ...options, signal: this.signal(options.signal) });
  }

  fingerprint(options: RunOptions) {
    return this.#runs.fingerprint({ ...options, signal: this.signal(options.signal) });
  }

  run(options: ExtractionOptions & { functionName: string }) {
    return this.#runs.run({ ...options, signal: this.signal(options.signal) });
  }

  close() {
    this.#socket?.close();
  }
}

export type FetchFox = Client & { readonly fox: OfficialBots & Namespace } & Record<
    string,
    Namespace
  >;

// Bind methods to the actual client so private fields work through the proxy.
export const FetchFox = class extends Client {
  constructor(options: FetchFoxOptions = {}) {
    super(options);
    return new Proxy(this, {
      get(target, key) {
        if (typeof key === 'string' && !(key in target)) {
          if (key === 'then' || key === 'toJSON') return;
          return namespace(target, key);
        }
        const value = Reflect.get(target, key);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
  }
} as new (options?: FetchFoxOptions) => FetchFox;
