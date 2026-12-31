import { z } from 'zod';
import type { Client } from './client.js';
import { APIError } from './client/APIError.js';

type Json = Record<string, unknown>;
type Source = { url: string; scope?: string; pattern?: string };
type Definition = {
  name: string;
  sources: Source[];
  itemSchema: Json;
  fingerprintSchema?: Json;
  inputSchemas?: Record<string, Json>;
  fixedSource?: boolean;
  visibility?: string;
  guidelines?: string;
  newOnly?: boolean;
  forceRebuild?: boolean;
  targetItems?: number;
};
type Spec = {
  name: string;
  inputSchema: Json;
  outputSchema: Json;
  sampleInputs: { urls?: string[] }[];
};
type BuildResponse = {
  username: string;
  name: string;
  status: 'building' | 'idle';
  stream: { id: string; buildId: number } | null;
};
type Saved = BuildResponse & {
  visibility: string;
  code: string;
  template: {
    guidelines?: string;
    classSpecs: { name?: string; nameTemplate?: string; functionSpecs: Spec[] }[];
  };
};

function canonical(value: unknown) {
  return JSON.stringify(value, (key, val) => {
    if (Array.isArray(val) && key === 'required') return [...val].sort();
    if (!val || typeof val !== 'object' || Array.isArray(val)) return val;
    return Object.fromEntries(
      Object.keys(val)
        .sort()
        .map((k) => [k, val[k]])
    );
  });
}

// The service stores schemas after a JSON Schema -> Zod -> JSON Schema round trip.
function normalized(schema: Json, io: 'input' | 'output') {
  return z.toJSONSchema(z.fromJSONSchema(schema, { registry: z.registry() }), { io });
}

function compatible(saved: Saved, definition: Definition) {
  const classes = saved.template.classSpecs;
  const spec = (name: string, fn: string) =>
    classes
      .find((c) => (c.name ?? c.nameTemplate) === name)
      ?.functionSpecs.find((f) => f.name === fn);
  const fingerprint = spec('Fingerprint', 'fingerprint');
  const page = spec('ExtractPageType*', 'extract');
  const extract = spec('Extract', 'extract');
  if (!page || !extract || !fingerprint) return false;
  if (definition.visibility && definition.visibility !== saved.visibility) return false;
  if (Boolean(definition.fixedSource) !== !extract.sampleInputs[0]?.urls) return false;
  if (
    canonical(page.sampleInputs.flatMap((s) => s.urls)) !==
    canonical(definition.sources.map((s) => s.url))
  )
    return false;
  if (canonical(fingerprint.inputSchema) !== canonical(normalized(definition.itemSchema, 'input')))
    return false;
  if (
    definition.fingerprintSchema &&
    canonical(fingerprint.outputSchema) !==
      canonical(normalized(definition.fingerprintSchema, 'output'))
  )
    return false;
  const instructions = [definition.guidelines?.trim()];
  for (const source of definition.sources) {
    if (source.scope === 'url')
      instructions.push(
        'Only extract from the exact URL ' + source.url + '. Do not follow links or paginate.'
      );
    if (source.scope === 'pattern')
      instructions.push(
        'Start at ' +
          source.url +
          ' and extract only from same-origin paths matching ' +
          source.pattern +
          ' (* matches any substring).'
      );
  }
  if ((saved.template.guidelines ?? '') !== instructions.filter(Boolean).join('\n')) return false;
  for (const [key, schema] of Object.entries(definition.inputSchemas ?? {})) {
    const handler = spec('ExtractInput' + key[0].toUpperCase() + key.slice(1), 'extract');
    const model = z.fromJSONSchema(schema, { registry: z.registry() });
    if (!handler || !(model instanceof z.ZodObject)) return false;
    const expected = z.toJSONSchema(model.strict(), { io: 'input' });
    const actual = handler.inputSchema;
    const fields = { ...(actual.properties as Json) };
    delete fields.limit;
    delete fields.onItems;
    if (
      canonical(fields) !== canonical(expected.properties) ||
      canonical(actual.required ?? []) !== canonical(expected.required ?? [])
    )
      return false;
  }
  return true;
}

// A name-only build request can silently reuse a completely different saved template.
// Create atomically first, then inspect an existing definition before reusing its code.
export async function start(client: Client, definition: Definition, signal: AbortSignal) {
  try {
    return await client.call<BuildResponse>(
      'POST',
      '/bots/data/build',
      { ...definition, newOnly: true },
      signal
    );
  } catch (e) {
    if (definition.newOnly || !(e instanceof APIError) || e.status !== 409) throw e;
  }
  const user = await client.call<{ username: string }>('GET', '/users/me', undefined, signal);
  const path = client.bot(user.username + '/' + definition.name).path;
  const saved = await client.call<Saved>('GET', path, undefined, signal);
  if (!compatible(saved, definition)) {
    throw new APIError({
      status: 409,
      message:
        'A bot with a different definition already uses this name. Choose a new name or call client.bot() to run the saved bot.',
    });
  }
  if (saved.status === 'building') {
    if (!definition.forceRebuild && !definition.targetItems && saved.stream) return saved;
    throw new APIError({ status: 409, message: 'Bot is already building' });
  }
  if (saved.code && !definition.forceRebuild && !definition.targetItems) return saved;
  return client.call<BuildResponse>(
    'POST',
    path + '/build',
    {
      forceRebuild: definition.forceRebuild,
      targetItems: definition.targetItems,
    },
    signal
  );
}
