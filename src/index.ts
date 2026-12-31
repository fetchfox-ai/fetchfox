export { FetchFox, type FetchFoxOptions, type UsesClient } from './client.js';
export { Bot, type ExtractOptions, type ExtractResult } from './bot.js';
export type { BuildOptions } from './build.js';
export { APIError } from './client/APIError.js';
export { connectBuildStream, type BuildStreamMessage } from './client/connectBuildStream.js';
export type {
  BotRunOptions,
  Cost,
  ExtractedItem,
  ExtractionResult,
} from './client/ExtractionStream.js';
export type { InferenceEvent, LogMessageEvent, ToolEvent } from './events.js';
