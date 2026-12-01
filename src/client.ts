import { request, idPath } from './transport.js';
import { Job } from './jobs.js';
import type {
  ClientOptions,
  RequestOptions,
  WaitOptions,
  PageOptions,
  ItemPage,
  Fields,
  Extraction,
  VisitInput,
  ExtractInput,
  CrawlInput,
  ScrapeInput,
  AgentInput,
  PlanInput,
  Receipt,
  Run,
  JobState,
  OperationSchema,
  Page,
} from './types.js';

type Params<P> = P & { apiKey?: string; host?: string; detach?: boolean };
type Operation<P, R> = {
  (input: Params<P> & { detach: true }, options?: RequestOptions): Promise<Receipt>;
  (input: Params<P> & { detach?: false }, options?: RequestOptions): Promise<Run<R>>;
  (input: Params<P>, options?: RequestOptions): Promise<Run<R> | Receipt>;
  detach(input: P, options?: RequestOptions): Promise<Job<R>>;
};
type Visit = Operation<VisitInput, Page[]> & {
  (url: string, options?: Omit<VisitInput, 'url' | 'urls'> & RequestOptions): Promise<Run<Page[]>>;
  detach(url: string, options?: Omit<VisitInput, 'url' | 'urls'> & RequestOptions): Promise<Job<Page[]>>;
};
type Extract = Operation<ExtractInput, { items: Fields[] }> & {
  <T = Fields>(
    input: Params<ExtractInput> & { detach?: false },
    options?: RequestOptions,
  ): Promise<Run<{ items: T[] }>>;
  <T = Fields>(urls: string | string[], options: Extraction & RequestOptions): Promise<Run<{ items: T[] }>>;
};
function operation<P, R>(config: ClientOptions, name: string, normalize?: (arg: any) => object) {
  const params = (input: any, options: object) => ({
    ...((typeof input === 'string' || Array.isArray(input)) && normalize ? normalize(input) : input),
    ...options,
  });
  const run = (input: any, options: RequestOptions = {}) =>
    request<Run<R>>(config, 'POST', '/api/' + name, params(input, options));
  run.detach = async (input: any, options: RequestOptions = {}) => {
    const data = params(input, options) as ClientOptions;
    const out = await request<Receipt>(config, 'POST', '/api/' + name, { ...data, detach: true });
    return new Job<R>(out.jobId, {
      ...config,
      ...(data.host && { host: data.host }),
      ...(data.apiKey !== undefined && { apiKey: data.apiKey }),
      method: name,
    });
  };
  return run as Operation<P, R>;
}
export class FetchFox {
  readonly visit: Visit;
  readonly extract: Extract;
  readonly crawl: Operation<CrawlInput, { hits: string[] }>;
  readonly scrape: Operation<ScrapeInput, { items: Fields[] }>;
  readonly agent: Operation<AgentInput, unknown>;
  readonly plan: Operation<PlanInput, unknown>;
  readonly #config: ClientOptions;
  constructor(config: ClientOptions = {}) {
    this.#config = config;
    this.visit = operation<VisitInput, Page[]>(config, 'visit', (url) => ({
      url,
      include: ['markdown'],
    })) as Visit;
    this.extract = operation<ExtractInput, { items: Fields[] }>(config, 'extract', (target) =>
      Array.isArray(target) ? { urls: target } : { url: target },
    ) as Extract;
    this.crawl = operation(config, 'crawl');
    this.scrape = operation(config, 'scrape');
    this.agent = operation(config, 'agent');
    this.plan = operation(config, 'plan');
  }
  get apiKey() {
    return this.#config.apiKey;
  }
  get host() {
    return this.#config.host;
  }
  call = <T = Fields>(method: string, path: string, params: object = {}, options: RequestOptions = {}) =>
    request<T>(this.#config, method, path, params, options);

  jobs = {
    get: <R = unknown>(id: string, options?: RequestOptions) =>
      this.call<JobState<R>>('GET', '/api/jobs/' + idPath(id), {}, options),
    list: (args: PageOptions & { types?: string | string[] } = {}, options?: RequestOptions) =>
      this.call<{ results: JobState[]; offset: number; limit: number; total: number }>(
        'GET',
        '/api/jobs',
        args,
        options,
      ),
    stop: (id: string) => this.call<{ id: string }>('POST', '/api/jobs/' + idPath(id) + '/stop'),
    wait: <R = unknown>(id: string, options?: WaitOptions) => new Job<R>(id, this.#config).wait(options),
    items: <T = Fields>(id: string, args: PageOptions = {}, options?: RequestOptions) =>
      this.call<ItemPage<T>>('GET', '/api/jobs/' + idPath(id) + '/items', args, options),
    export: (id: string, format: 'csv' | 'jsonl', options?: RequestOptions) =>
      this.call<string>('GET', '/api/jobs/' + idPath(id) + '/items/' + idPath(format), {}, options),
    iterateItems: <T = Fields>(id: string, args: PageOptions = {}, options?: RequestOptions) =>
      this.iterate<T>(id, args, options),
  };
  private async *iterate<T>(id: string, args: PageOptions, options?: RequestOptions): AsyncGenerator<T> {
    let offset = args.offset ?? 0;
    for (;;) {
      const page = await this.jobs.items<T>(id, { ...args, offset }, options);
      const next =
        page.meta.next && Number(new URL(page.meta.next, 'https://fetchfox.ai').searchParams.get('offset'));
      // Some account tiers cap the page and repeat the same next offset.
      if (next !== undefined && typeof next === 'number' && next <= offset) return;
      yield* page.results;
      if (!page.results.length || typeof next !== 'number' || !Number.isSafeInteger(next)) return;
      offset = next;
    }
  }
  items = this.jobs.items;
  credits = {
    balance: {
      get: () =>
        this.call<{ credits: number; consumedCredits: number; remaining: number }>(
          'GET',
          '/api/credits/balance',
        ),
    },
  };
  user = { get: () => this.call<Fields>('GET', '/api/user') };
  proxy = { status: () => this.call<Fields>('GET', '/api/proxy/status') };
  urls = {
    list: (params: { job_id?: string; pattern?: string } & PageOptions = {}) =>
      this.call<{ results: string[]; offset: number; limit: number }>('GET', '/api/urls', params),
  };
  agents = {
    list: () => this.call<{ results: Fields[] }>('GET', '/api/agents'),
    get: (id: string) => this.call<Fields>('GET', '/api/agent/' + idPath(id)),
    create: (params: AgentInput & { detach?: boolean }) =>
      this.call<{ agentId: string; jobId: string }>('POST', '/api/agent/create', params),
    run: (id: string, params: Fields = {}) =>
      this.call<Run>('POST', '/api/agent/' + idPath(id) + '/run', params),
  };
  artifacts = {
    url: (id: string, options?: RequestOptions) =>
      request<string>(this.#config, 'GET', '/api/artifacts/' + idPath(id), {}, options, true),
  };
  schema = () => this.call<{ operations: OperationSchema[] }>('GET', '/docs/tools.json');
}
