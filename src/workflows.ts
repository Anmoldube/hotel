import { log, proxyActivities, workflowInfo } from '@temporalio/workflow';
import type { activities } from './activities';
import { bestOffers, suppliers, type Offer, type Search } from './domain';

const { fetchOffers, saveAndFilter } = proxyActivities<ReturnType<typeof activities>>({
  startToCloseTimeout: '4 seconds',
  retry: { maximumAttempts: 3, initialInterval: '500 milliseconds' }
});

export async function searchHotels(search: Search): Promise<Offer[]> {
  try {
    const lists = await Promise.all(suppliers.map(s => fetchOffers(s, search.city)));
    const winners = bestOffers(lists.flat());
    const matches = await saveAndFilter(workflowInfo().workflowId, search, winners);
    log.info('Search complete', { city: search.city, total: winners.length, matches: matches.length });
    return matches;
  } catch (error) {
    log.error('Search failed', { city: search.city, error: String(error) });
    throw error;
  }
}
