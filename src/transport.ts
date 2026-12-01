import type { ClientOptions, RequestOptions } from './types.js';

export const production = 'https://api.fetchfox.ai';
export const defaults: ClientOptions = {};
const env = (name: string) => (typeof process === 'undefined' ? undefined : process.env?.[name]);
export const host = (options: ClientOptions = defaults) => options.host ?? env('FETCHFOX_HOST') ?? production;
export const apiKey = (options: ClientOptions = defaults) =>
  options.apiKey === null ? undefined : (options.apiKey ?? env('FETCHFOX_API_KEY'));
export const ws = (options: ClientOptions = defaults) => host(options).replace(/^http/, 'ws');
export function configure(options: ClientOptions) {
  Object.assign(defaults, options);
}

export class FetchFoxAPIError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'FetchFoxAPIError';
  }
}

export function sleep(ms: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}

export function deadline(ms: number, outer?: AbortSignal) {
  if (!Number.isSafeInteger(ms) || ms < 1 || ms > 2147483647)
    throw new RangeError('timeoutMs must be between 1 and 2147483647');
  const timer = AbortSignal.timeout(ms);
  return outer ? AbortSignal.any([timer, outer]) : timer;
}

export function idPath(id: string) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id))
    throw new TypeError('Expected a FetchFox resource ID');
  return id;
}

function retryDelay(value: string | null, attempt: number) {
  if (value !== null) {
    const ms = /^\d+(\.\d+)?$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now();
    if (Number.isFinite(ms)) return Math.max(0, ms);
  }
  return 250 * 2 ** attempt + Math.random() * 100;
}

export async function request<T>(
  config: ClientOptions,
  method: string,
  path: string,
  input: object = {},
  options: RequestOptions = {},
  readLocation = false,
): Promise<T> {
  // Old call sites can pass transport options in the request object. Keep credentials out of URLs and bodies.
  const {
    apiKey: key,
    host: override,
    appHost,
    signal: inputSignal,
    timeoutMs,
    ...params
  } = input as Record<string, unknown> & ClientOptions & RequestOptions;
  if (override && new URL(override).origin !== new URL(host(config)).origin && !key && apiKey(config)) {
    throw new TypeError('Configure a separate client for another authenticated host');
  }
  const effective = {
    ...config,
    ...(override !== undefined ? { host: override } : {}),
    ...(key !== undefined ? { apiKey: key } : {}),
  };
  const base = new URL(host(effective));
  const url = new URL(path, base);
  if (
    !path.startsWith('/') ||
    url.origin !== base.origin ||
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new TypeError('Expected a path on the configured FetchFox host');
  const headers = new Headers(effective.headers);
  const token = apiKey(effective);
  if (token) headers.set('Authorization', 'Bearer ' + token);
  method = method.toUpperCase();
  let body: string | undefined;
  if (method === 'GET' || method === 'HEAD') {
    for (const [name, value] of Object.entries(params))
      if (value !== undefined && value !== null) url.searchParams.set(name, String(value));
  } else {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(params);
  }
  const duration = options.timeoutMs ?? timeoutMs ?? config.timeoutMs ?? 120000;
  const signal = deadline(duration, options.signal ?? inputSignal);
  const until = Date.now() + duration;
  const retries = method === 'GET' ? (config.maxRetries ?? 2) : 0;
  if (!Number.isSafeInteger(retries) || retries < 0 || retries > 10)
    throw new RangeError('maxRetries must be 0–10');
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    let response: Response;
    try {
      response = await (config.fetch ?? globalThis.fetch)(url, {
        method,
        headers,
        body,
        signal,
        redirect: readLocation ? 'manual' : 'error',
      });
    } catch (error) {
      if (signal.aborted || attempt >= retries) throw error;
      await sleep(retryDelay(null, attempt), signal);
      continue;
    }
    if (readLocation && response.status === 302) {
      const location = response.headers.get('location');
      await response.body?.cancel();
      if (!location || new URL(location).protocol !== 'https:')
        throw new Error('Invalid artifact download URL');
      return location as T;
    }
    if ([408, 429, 500, 502, 503, 504].includes(response.status) && attempt < retries) {
      const ms = retryDelay(response.headers.get('retry-after'), attempt);
      if (ms < until - Date.now()) {
        await response.body?.cancel();
        await sleep(ms, signal);
        continue;
      }
    }
    const text = await response.text();
    const contentType = response.headers.get('content-type') || '';
    let data: any = text;
    if (text && (contentType.includes('application/json') || (!contentType && /^[{[]/.test(text.trim())))) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new FetchFoxAPIError('FetchFox returned invalid JSON', response.status, undefined);
      }
    }
    if (!response.ok || data?.errors || data?.error) {
      const errors = data?.errors ?? data?.error ?? data;
      const detail = (typeof errors === 'string' ? errors : JSON.stringify(errors))?.slice(0, 500);
      throw new FetchFoxAPIError(
        'FetchFox HTTP ' + response.status + (detail ? ' — ' + detail : ''),
        response.status,
        errors,
        response.headers.get('x-request-id') ?? undefined,
      );
    }
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      // Keep the 1.0 top-level casing; preserve user-defined record keys verbatim.
      data = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]),
      );
    }
    if (readLocation) throw new Error('Expected an artifact download redirect');
    return (text ? data : undefined) as T;
  }
}
