import { FetchFox } from 'fetchfox-sdk';
import { z } from 'zod';

const client = new FetchFox();
const jobs = await client.build({
  name: 'python-jobs',
  sources: ['https://www.python.org/jobs/'],
  visibility: 'private',
  itemSchema: z.object({
    title: z.string(),
    company: z.string(),
    location: z.string(),
    url: z.string(),
  }),
});

try {
  const { items, cost } = await jobs.extract(
    { limit: 20 },
    { onItems: (batch) => console.table(batch) }
  );
  console.log(items.length, cost);
} finally {
  client.close();
}
