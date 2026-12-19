import express from 'express';
import { suppliers, type Search, type Offer } from './domain';
import { inventory } from './mocks';
import { paths, type supplierClient } from './suppliers';

function price(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'string' && /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
}

export function parseSearch(query: Record<string, unknown>): Search | null {
  const city = typeof query.city === 'string' && query.city.trim().toLowerCase();
  const minPrice = price(query.minPrice);
  const maxPrice = price(query.maxPrice);
  if (!city || city.length > 100 || !Number.isFinite(minPrice ?? 0) ||
      !Number.isFinite(maxPrice ?? 0) || (minPrice ?? 0) > (maxPrice ?? Infinity)) return null;
  return { city, minPrice, maxPrice };
}

export function createApp(
  search: (input: Search) => Promise<Offer[]>,
  probe: ReturnType<typeof supplierClient>,
  supplierBDown: boolean
) {
  const app = express();
  for (const supplier of suppliers) {
    app.get(paths[supplier], (req, res) => {
      if (supplierBDown && supplier === 'Supplier B') {
        res.status(503).json({ error: 'Supplier B unavailable' });
        return;
      }
      const city = req.query.city;
      const hotels = inventory[supplier];
      res.json(city === undefined ? hotels :
        hotels.filter(h => typeof city === 'string' && h.city === city.trim().toLowerCase()));
    });
  }

  app.get('/health', async (_req, res) => {
    const checks = await Promise.allSettled(suppliers.map(s => probe(s, 'delhi')));
    const healthy = checks.every(c => c.status === 'fulfilled');
    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      suppliers: Object.fromEntries(suppliers.map((s, i) =>
        [s, checks[i].status === 'fulfilled' ? 'up' : 'down']))
    });
  });

  app.get('/api/hotels', async (req, res) => {
    const input = parseSearch(req.query);
    if (!input) {
      res.status(400).json({ error: 'Provide a city and optional nonnegative prices with minPrice <= maxPrice' });
      return;
    }
    try {
      res.json(await search(input));
    } catch (error) {
      console.error('Hotel search failed', error);
      res.status(503).json({ error: 'Hotel comparison temporarily unavailable' });
    }
  });
  return app;
}
