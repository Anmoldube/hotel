import type { createClient } from 'redis';
import type { Offer, Search } from './domain';

export function offerStore(redis: ReturnType<typeof createClient>) {
  return async (id: string, search: Search, offers: Offer[]): Promise<Offer[]> => {
    const key = `hotels:${search.city}:${id}`;
    const transaction = redis.multi().del(key);
    if (offers.length) {
      transaction.zAdd(key, offers.map(offer => ({
        score: offer.price, value: JSON.stringify(offer)
      }))).expire(key, 300);
    }
    // The workflow ID isolates concurrent searches and makes retries replace the same set.
    await transaction.exec();
    const rows = await redis.zRangeByScore(
      key, search.minPrice ?? '-inf', search.maxPrice ?? '+inf'
    );
    return rows.map(row => JSON.parse(row));
  };
}
