import { defaults, deadline, host, idPath, request, sleep, ws } from './transport.js';
import type { ClientOptions, Fields, JobState, WaitOptions } from './types.js';

type EventName = 'update' | 'children' | 'progress' | 'item' | 'completed' | 'failed' | 'finished';
type Listener = (data: any) => void;
const terminal = (state?: string) =>
  ['completed', 'failed', 'stopped', 'cancelled', 'canceled'].includes(state ?? '');

export class Job<R = unknown> {
  readonly id: string;
  readonly method?: string;
  readonly #options: ClientOptions;
  private listeners = new Map<EventName, Set<Listener>>();
  private sockets = new Map<string, WebSocket>();
  private snapshot?: JobState<R>;
  private itemCount = 0;

  constructor(id: string, options: ClientOptions & { method?: string } = defaults) {
    this.id = idPath(id);
    this.#options = { ...options };
    this.method = options.method;
  }
  get state() {
    return this.snapshot?.state;
  }
  get results() {
    return this.snapshot?.results;
  }
  get progress() {
    return this.snapshot?.progress;
  }
  get _finished() {
    return terminal(this.state);
  }
  get appUrl() {
    const app =
      this.#options.appHost ??
      host(this.#options)
        .replace('staging.api.fetchfox.ai', 'staging.app.fetchfox.ai')
        .replace('api.fetchfox.ai', 'fetchfox.ai');
    return new URL('/' + (this.method === 'agent' ? 'agents' : 'jobs') + '/' + this.id, app).href;
  }
  get(options: WaitOptions = {}) {
    return request<JobState<R>>(this.#options, 'GET', '/api/jobs/' + this.id, {}, options);
  }
  stop() {
    return request<{ id: string }>(this.#options, 'POST', '/api/jobs/' + this.id + '/stop');
  }

  private emit(event: EventName, data: unknown) {
    for (const listener of this.listeners.get(event) ?? []) listener(data);
  }
  private update(data: JobState<R>) {
    const wasFinished = this._finished;
    this.snapshot = { ...this.snapshot, ...data };
    this.emit('update', data);
    if (data.progress) this.emit('progress', data.progress);
    const items = (data.results as Fields | undefined)?.items;
    if (Array.isArray(items)) {
      for (const item of items.slice(this.itemCount)) this.emit('item', item);
      this.itemCount = Math.max(items.length, this.itemCount);
    }
    if (!wasFinished && this._finished) {
      this.emit(this.state === 'completed' ? 'completed' : 'failed', this.snapshot);
      this.emit('finished', this.snapshot);
      this.close();
    }
  }
  /** Poll the authenticated jobs endpoint. Works even if the job finished before polling began. */
  async wait(options: WaitOptions = {}): Promise<JobState<R>> {
    const interval = options.intervalMs ?? 1000;
    if (!Number.isFinite(interval) || interval < 1) throw new RangeError('intervalMs must be positive');
    const signal = deadline(options.timeoutMs ?? 300000, options.signal);
    // Always get the authoritative final result, even after a partial WebSocket update.
    for (;;) {
      const data = await this.get({ signal });
      this.update(data);
      if (terminal(data.state)) return data;
      await sleep(interval, signal);
    }
  }
  finished(options?: WaitOptions) {
    return this.wait(options);
  }
  async completed(options?: WaitOptions) {
    const result = await this.wait(options);
    if (result.state !== 'completed') throw new Error('Job ' + this.id + ' ended in ' + result.state);
    return result;
  }
  async failed(options?: WaitOptions) {
    const result = await this.wait(options);
    if (result.state === 'completed') throw new Error('Job ' + this.id + ' completed successfully');
    return result;
  }
  /** Stream legacy live events in runtimes providing WebSocket. */
  on(event: EventName, cb: Listener) {
    const listeners = this.listeners.get(event) ?? new Set();
    this.listeners.set(event, listeners);
    listeners.add(cb);
    if (this._finished) {
      if (event === 'finished' || event === (this.state === 'completed' ? 'completed' : 'failed'))
        queueMicrotask(() => {
          if (listeners.has(cb)) cb(this.snapshot);
        });
      return this;
    }
    const channel = event === 'children' ? 'children' : 'jobs';
    if (!this.sockets.has(channel) && typeof WebSocket !== 'undefined') {
      const socket = new WebSocket(ws(this.#options) + '/ws/' + channel + '/' + this.id);
      this.sockets.set(channel, socket);
      socket.onmessage = ({ data }) => {
        let value;
        try {
          value = JSON.parse(String(data));
        } catch {
          return;
        }
        if (channel === 'children') this.emit('children', value);
        else this.update(value);
      };
      socket.onclose = () => {
        if (this.sockets.get(channel) === socket) this.sockets.delete(channel);
      };
    }
    return this;
  }
  off(event: EventName, cb: Listener) {
    this.listeners.get(event)?.delete(cb);
    for (const [channel, socket] of this.sockets) {
      const needed = [...this.listeners].some(
        ([event, set]) => set.size && (event === 'children' ? 'children' : 'jobs') === channel,
      );
      if (!needed) {
        socket.close();
        this.sockets.delete(channel);
      }
    }
    return this;
  }
  waitFor(event: EventName): Promise<any> {
    if (event === 'finished') return this.finished();
    if (event === 'completed') return this.completed();
    if (event === 'failed') return this.failed();
    if (typeof WebSocket === 'undefined')
      return Promise.reject(new Error('Live events require a WebSocket implementation'));
    return new Promise((resolve) => {
      const cb: Listener = (data) => {
        this.off(event, cb);
        resolve(data);
      };
      this.on(event, cb);
    });
  }
  close() {
    for (const socket of this.sockets.values()) socket.close();
    this.sockets.clear();
  }
}
