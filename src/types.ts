export type Fields = Record<string, unknown>;
export interface ClientOptions {
  apiKey?: string | null;
  host?: string;
  appHost?: string;
  timeoutMs?: number;
  /** Number of retries for transient failures on GET requests. Default: 2. */
  maxRetries?: number;
  headers?: HeadersInit;
  fetch?: typeof globalThis.fetch;
}
export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}
export interface PageOptions {
  offset?: number;
  limit?: number;
}
export interface WaitOptions extends RequestOptions {
  intervalMs?: number;
}
export type Format = 'markdown' | 'text' | 'html' | 'raw' | 'slimHtml' | 'meta';
export type Target = { url: string; urls?: never } | { urls: string[]; url?: never };
export type VisitInput = Target & {
  include?: Format[];
  delivery?: 'inline' | 'artifact';
  proxy?: string;
  onlyLinks?: boolean;
};
export type Template = string | Record<string, string>;
export interface Extraction {
  template: Template;
  perPage?: 'one' | 'many';
  useBoost?: boolean;
  contentTransform?: 'raw' | 'html' | 'slim_html' | 'text' | 'markdown';
  proxy?: string;
}
export type ExtractInput = Target & Extraction & { extractExecution?: 'host' | 'lambda' };
export interface CrawlInput {
  startUrls?: string[];
  pattern?: string;
  query?: string;
  maxVisits?: number;
  maxDepth?: number;
  crawlStrategy?: 'bfs' | 'dfs' | 'random';
  proxy?: string;
}
export type ScrapeInput = CrawlInput & Extraction & { maxExtracts?: number };
export interface AgentInput {
  prompt: string;
  urls?: string[];
}
export interface PlanInput {
  url: string;
}
export interface Content {
  body?: string;
  link?: string;
}
export type Page = Partial<Record<Exclude<Format, 'meta'>, Content>> & {
  url?: string;
  meta?: Fields;
  error?: unknown;
};
export interface Metrics extends Fields {
  cost?: { total?: number; [key: string]: unknown };
}
export interface Run<R = unknown> {
  jobId: string;
  results: R;
  metrics?: Metrics;
  progress?: Fields;
  meta?: Fields;
}
export interface Receipt {
  jobId: string;
  url: string;
}
export interface JobState<R = unknown> extends Fields {
  jobId: string;
  state: string;
  results?: R;
  progress?: Fields;
  metrics?: Metrics;
  method?: string;
}
export interface ItemPage<T = Fields> {
  results: T[];
  meta: { total: number; count: number; next?: string };
}
export interface OperationSchema {
  name: string;
  description: string;
  method: string;
  path: string;
  inputSchema: Fields;
  [key: string]: unknown;
}
