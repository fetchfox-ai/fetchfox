import {
  decodeInferenceEvent,
  decodeToolEvent,
  type InferenceEvent,
  type InferencePayload,
  type ToolEvent,
  type ToolPayload,
} from '../events.js';

type LifecycleEvent = { error?: { message: string } | null };
export type BuildStreamEvent = ToolEvent | InferenceEvent | LifecycleEvent;

type Envelope = {
  streamId?: string;
  status?: string;
  error?: string | { message?: string };
};

type BuildMessage<T, I> = Envelope &
  (
    | { type: 'toolCallStarted'; event: T }
    | { type: 'toolCallCompleted'; event: T }
    | { type: 'inferenceStarted'; event: I }
    | { type: 'inferenceCompleted'; event: I }
    | { type?: 'complete' | 'finally' | 'error'; event?: LifecycleEvent }
  );

export type BuildStreamMessage = BuildMessage<ToolEvent, InferenceEvent>;

export const decodeBuildMessage = (
  message: BuildMessage<ToolPayload, InferencePayload>
): BuildStreamMessage => {
  if (message.type === 'toolCallStarted' || message.type === 'toolCallCompleted') {
    return { ...message, event: decodeToolEvent(message.event) };
  }
  if (message.type === 'inferenceStarted' || message.type === 'inferenceCompleted') {
    return { ...message, event: decodeInferenceEvent(message.event) };
  }
  return message;
};

export const connectBuildStream = (
  stream: { id: string; url: string },
  options: {
    apiKey?: string;
    onMessage: (message: BuildStreamMessage) => void;
    onClose?: () => void;
    onError?: () => void;
  }
): WebSocket => {
  const url = new URL(stream.url);
  if (url.protocol !== 'ws:' && url.protocol !== 'wss:') {
    throw new Error('Invalid build stream URL');
  }
  const socket = new WebSocket(url);
  socket.addEventListener('open', () => {
    if (options.apiKey) socket.send(JSON.stringify({ apiKey: options.apiKey }));
  });
  socket.addEventListener('message', (event) => {
    try {
      options.onMessage(decodeBuildMessage(JSON.parse(String(event.data))));
    } catch {
      /* Ignore malformed stream data. */
    }
  });
  socket.addEventListener('close', () => options.onClose?.());
  socket.addEventListener('error', () => options.onError?.());
  return socket;
};
