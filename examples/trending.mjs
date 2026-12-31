import { FetchFox } from 'fetchfox-sdk';

const client = new FetchFox();
const { items, cost } = await client.fox.githubTrending.extract({
  trending: { language: 'python', since: 'weekly' },
  limit: 5,
});

console.table(items.map(({ fullName, stars }) => ({ fullName, stars })));
console.log(cost);
