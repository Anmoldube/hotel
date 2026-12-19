import { log } from '@temporalio/activity';
import type { supplierClient } from './suppliers';
import type { offerStore } from './store';

function logged<Args extends unknown[], Result>(
  operation: string, run: (...args: Args) => Promise<Result>
) {
  return async (...args: Args) => {
    try {
      return await run(...args);
    } catch (error) {
      log.error(operation + ' failed', { error: String(error) });
      throw error;
    }
  };
}

export function activities(fetchOffers: ReturnType<typeof supplierClient>,
                           saveAndFilter: ReturnType<typeof offerStore>) {
  return {
    fetchOffers: logged('Supplier request', fetchOffers),
    saveAndFilter: logged('Redis transaction', saveAndFilter)
  };
}
