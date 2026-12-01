import { FetchFox } from './client.js';
import { defaults } from './transport.js';
export { FetchFox, FetchFox as default } from './client.js';
export { FetchFoxAPIError, configure, host, ws, apiKey } from './transport.js';
export { Job } from './jobs.js';
export type * from './types.js';

const client = new FetchFox(defaults);
export const {
  visit,
  extract,
  crawl,
  scrape,
  plan,
  agent,
  jobs,
  items,
  user,
  credits,
  proxy,
  urls,
  agents,
  call,
} = client;
