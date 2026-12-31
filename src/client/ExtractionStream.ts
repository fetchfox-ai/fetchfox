import type { LogMessageEvent, ToolEvent } from '../events.js';
import {
  decodeLogMessage,
  decodeToolEvent,
  type LogMessagePayload,
  type ToolPayload,
} from '../events.js';

export type Logger = Pick<Console, 'info'>;
export type Cost = { usd: number | null };
export type ExtractionResult<T = unknown> = { result: ExtractedItem<T>[]; cost: Cost };
export type FingerprintResult = { result: unknown; cost: Cost };
type Handler<T> = (event: T) => void | Promise<void>;
export type BotRunOptions = {
  onLogMessage?: Handler<LogMessageEvent>;
  onToolStarted?: Handler<ToolEvent>;
  onToolCompleted?: Handler<ToolEvent>;
  onToolError?: Handler<ToolEvent>;
  signal?: AbortSignal;
};

const handlers = ['onLogMessage', 'onToolStarted', 'onToolCompleted', 'onToolError'] as const;
export const hasRunHandlers = (options: BotRunOptions) =>
  handlers.some((key) => typeof options[key] === 'function');

export type ExtractedItem<T = unknown> = {
  timestamp: string;
  url: string;
  fingerprint: unknown;
  data: T;
  citations: unknown;
};

export type RunOptions = BotRunOptions & {
  name: string;
  username?: string;
  className?: string;
  input: unknown;
  signal?: AbortSignal;
};

export type ExtractionOptions = RunOptions & {
  onItems?: (items: ExtractedItem[]) => void | Promise<void>;
};

type RunEvent =
  | { type: 'onLogMessage'; event: LogMessagePayload }
  | { type: 'onToolStarted' | 'onToolCompleted' | 'onToolError'; event: ToolPayload };

const deliverEvent = async (options: BotRunOptions, message: RunEvent) => {
  if (message.type === 'onLogMessage') {
    await options.onLogMessage?.(decodeLogMessage(message.event));
    return;
  }
  await options[message.type]?.(decodeToolEvent(message.event));
};

type Completion =
  | { type: 'complete'; count: number; cost?: Cost }
  | { type: 'runResult'; result: unknown; cost: Cost }
  | { type: 'fingerprintResult'; result: FingerprintResult['result']; cost: Cost };

type Reply =
  | RunEvent
  | Completion
  | { type: 'items'; items: ExtractedItem[] }
  | { type: 'error'; message: string };

type Frame = Reply | { type: 'chunk'; data: string; last: boolean };

type Pending = {
  start: () => void;
  receive: (message: Frame) => void;
  fail: (error: Error) => void;
};

// A single authenticated connection can carry several independent runs.
export class ExtractionStream {
  readonly #socket: WebSocket;
  readonly #logger: Logger;
  readonly #pending = new Map<string, Pending>();
  #ready = false;
  #nextId = 0;
  #error?: Error;

  constructor(socket: WebSocket, logger: Logger) {
    this.#socket = socket;
    this.#logger = logger;
    socket.addEventListener('close', (event) => {
      this.#error = new Error(event.reason || 'WebSocket closed before bot run completed');
      for (const request of this.#pending.values()) request.fail(this.#error);
    });
  }

  receive(message: Record<string, unknown>): boolean {
    if (message.type === 'ready') {
      if (!this.#ready) {
        this.#ready = true;
        for (const request of this.#pending.values()) request.start();
      }
      return true;
    }
    if (typeof message.requestId !== 'string') return false;
    this.#pending.get(message.requestId)?.receive(message as Frame);
    return true;
  }

  extract(options: ExtractionOptions): Promise<ExtractionResult> {
    return this.#run('extract', options, (message, items) => {
      if (message.type !== 'complete' || message.count !== items.length) {
        throw new Error('Incomplete extraction response');
      }
      return { result: items, cost: message.cost ?? { usd: null } };
    });
  }

  fingerprint(options: RunOptions): Promise<FingerprintResult> {
    return this.#run('fingerprint', options, (message) => {
      if (message.type !== 'fingerprintResult') throw new Error('Invalid fingerprint response');
      return { result: message.result, cost: message.cost };
    });
  }

  run(
    options: ExtractionOptions & { functionName: string }
  ): Promise<{ result: unknown; cost: Cost }> {
    if (options.functionName === 'extract') return this.extract(options);
    if (options.functionName === 'fingerprint') return this.fingerprint(options);
    return this.#run('run', options, (message) => {
      if (message.type !== 'runResult') throw new Error('Invalid function response');
      return { result: message.result, cost: message.cost };
    });
  }

  async #run<T>(
    type: 'extract' | 'fingerprint' | 'run',
    options: ExtractionOptions & { functionName?: string },
    finish: (message: Completion, items: ExtractedItem[]) => T
  ): Promise<T> {
    const { name, username, className, input, signal } = options;
    signal?.throwIfAborted();
    if (this.#error) throw this.#error;
    const requestId = String(++this.#nextId);
    const events = handlers.filter((key) => typeof options[key] === 'function');
    const payload = JSON.stringify({
      type,
      requestId,
      name,
      username,
      className,
      input,
      functionName: type === 'run' ? options.functionName : undefined,
      events: events.length ? events : undefined,
    });
    if (new TextEncoder().encode(payload).length > 65_536) {
      throw new Error('Bot request exceeds the 64 KiB WebSocket input limit');
    }

    return new Promise((resolve, reject) => {
      const items: ExtractedItem[] = [];
      let delivery = Promise.resolve();
      const timeout = setTimeout(
        () => fail(new Error('WebSocket authentication timed out')),
        10_000
      );
      const cleanup = () => {
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
        this.#pending.delete(requestId);
      };
      const fail = (error: unknown) => {
        if (!this.#pending.has(requestId)) return;
        cleanup();
        reject(error);
        if (this.#ready && this.#socket.readyState === WebSocket.OPEN) {
          this.#socket.send(JSON.stringify({ type: 'cancel', requestId }));
        }
      };
      const abort = () => fail(signal?.reason);
      const start = () => {
        clearTimeout(timeout);
        try {
          this.#socket.send(payload);
        } catch (e) {
          fail(e);
        }
      };
      const chunks: string[] = [];
      const receive = (frame: Frame) => {
        // WebSocket listeners don't await async callbacks. Serialize them per request.
        delivery = delivery
          .then(async () => {
            if (!this.#pending.has(requestId)) return;
            let message: Reply;
            if (frame.type === 'chunk') {
              chunks.push(frame.data);
              if (!frame.last) return;
              message = JSON.parse(chunks.join(''));
              chunks.length = 0;
            } else {
              message = frame;
            }
            if (message.type === 'error') throw new Error(message.message);
            if (message.type === 'items') {
              if (type !== 'extract' || !Array.isArray(message.items)) {
                throw new Error('Invalid extraction response');
              }
              items.push(...message.items);
              await options.onItems?.(message.items);
              return;
            }
            if (
              message.type === 'complete' ||
              message.type === 'fingerprintResult' ||
              message.type === 'runResult'
            ) {
              const result = finish(message, items);
              cleanup();
              resolve(result);
              return;
            }
            if (!events.includes(message.type)) throw new Error('Unexpected bot run event');
            try {
              await deliverEvent(options, message);
            } catch (e) {
              this.#logger.info('Bot run event handler failed', e);
            }
          })
          .catch(fail);
      };
      this.#pending.set(requestId, { start, receive, fail });
      signal?.addEventListener('abort', abort, { once: true });
      if (this.#ready) start();
    });
  }
}
