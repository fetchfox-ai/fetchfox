export type LogMessageEvent = {
  timestamp: Date;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
};

type OperationEvent = {
  startedAt: Date;
  finishedAt: Date | null;
  input: unknown;
  result: NonNullable<unknown> | null;
  error: Error | undefined;
};

export type ToolEvent = OperationEvent & {
  callId: string;
  name: string;
};

export type InferenceEvent = OperationEvent & {
  inferenceId: string;
};

export type LogMessagePayload = Omit<LogMessageEvent, 'timestamp'> & { timestamp: string };

type OperationPayload<T> = Omit<T, 'startedAt' | 'finishedAt' | 'error'> & {
  startedAt: string;
  finishedAt: string | null;
  error?: { name: string; message: string };
};

export type InferencePayload = OperationPayload<InferenceEvent>;
export type ToolPayload = OperationPayload<ToolEvent>;

export const decodeLogMessage = (event: LogMessagePayload): LogMessageEvent => ({
  ...event,
  timestamp: new Date(event.timestamp),
});

const decodeOperation = (event: ToolPayload | InferencePayload) => ({
  startedAt: new Date(event.startedAt),
  finishedAt: event.finishedAt === null ? null : new Date(event.finishedAt),
  input: event.input,
  result: event.result ?? null,
  error: event.error && Object.assign(new Error(event.error.message), { name: event.error.name }),
});

export const decodeToolEvent = (event: ToolPayload): ToolEvent => ({
  ...decodeOperation(event),
  callId: event.callId,
  name: event.name,
});

export const decodeInferenceEvent = (event: InferencePayload): InferenceEvent => ({
  ...decodeOperation(event),
  inferenceId: event.inferenceId,
});
