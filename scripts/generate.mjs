import { readFileSync, writeFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const quote = JSON.stringify;
const aliases = {};
const bots = [];
function type(schema) {
  if (schema.enum) return schema.enum.map((v) => quote(v)).join(' | ');
  if (schema.anyOf) return schema.anyOf.map(type).join(' | ');
  if (Array.isArray(schema.type))
    return schema.type.map((t) => type({ ...schema, type: t })).join(' | ');
  switch (schema.type) {
    case 'integer':
      return 'number';
    case 'number':
    case 'string':
    case 'null':
    case 'boolean':
      return schema.type;
    case 'array':
      return 'Array<' + type(schema.items) + '>';
    case 'object':
      return (
        '{ ' +
        Object.entries(schema.properties ?? {})
          .map(
            ([name, field]) =>
              quote(name) + (schema.required?.includes(name) ? '' : '?') + ': ' + type(field)
          )
          .join('; ') +
        ' }'
      );
    default:
      throw new Error('Unknown schema ' + quote(schema));
  }
}

for (const { name, description, inputSchemas, schema, url } of catalog) {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error('Invalid bot name');
  const alias = name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
  if (Object.hasOwn(aliases, alias)) throw new Error('Duplicate alias ' + alias);
  aliases[alias] = name;
  const modes = [
    'urls: string[]',
    ...Object.entries(inputSchemas ?? {}).map(([key, value]) => quote(key) + ': ' + type(value)),
  ];
  const doc = [
    description,
    '@see https://fetchfox.ai/bots/fox/' + name,
    '@example await client.fox.' + alias + '.extract({ urls: [' + quote(url) + '], limit: 5 })',
  ]
    .map((line) => '   * ' + line.replaceAll('*/', '* /').replaceAll('\n', ' '))
    .join('\n');
  bots.push(
    '  /**\n' +
      doc +
      '\n   */\n  ' +
      alias +
      ': MethodBot<' +
      type(schema) +
      ', { ' +
      modes.join('; ') +
      ' }>;'
  );
  if (alias !== name) bots.push('  ' + quote(name) + ': OfficialBots[' + quote(alias) + '];');
}
for (const [legacy, slug] of Object.entries({ 'x-posts': 'x-twitter', 'reddit-posts': 'reddit' })) {
  if (!catalog.some((bot) => bot.name === slug)) {
    continue;
  }
  for (const alias of [legacy, legacy.replace(/-([a-z])/g, (_, c) => c.toUpperCase())]) {
    aliases[alias] = slug;
    bots.push('  ' + quote(alias) + ': OfficialBots[' + quote(slug) + '];');
  }
}
writeFileSync(
  new URL('../src/generated.ts', import.meta.url),
  [
    '// Generated from the FetchFox bot catalog by scripts/generate.mjs.',
    "import type { Bot, InputMethods } from './bot.js';",
    "import type { BotInput } from './build.js';",
    '',
    'type MethodBot<T,M> = Bot<T,BotInput<M>> & InputMethods<T,M>;',
    'export const aliases: Record<string, string> = ' + JSON.stringify(aliases, null, 2) + ';',
    '',
    'export type OfficialBots = {',
    ...bots,
    '};',
    '',
  ].join('\n')
);
