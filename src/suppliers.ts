import type { Hotel, Offer, Supplier } from './domain';

export const paths: Record<Supplier, string> = {
  'Supplier A': '/supplierA/hotels',
  'Supplier B': '/supplierB/hotels'
};

export function supplierClient(baseUrl: string) {
  return async (supplier: Supplier, city: string): Promise<Offer[]> => {
    const url = new URL(paths[supplier], baseUrl);
    url.searchParams.set('city', city);
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error(`${supplier} returned ${response.status}`);
    const hotels: Hotel[] = await response.json();
    return hotels.map(({ name, price, commissionPct, city: location }) => {
      if (location !== city || typeof name !== 'string' || !name.trim() ||
          !Number.isFinite(price) || price < 0 || !Number.isFinite(commissionPct)) {
        throw new Error(`Invalid hotel from ${supplier}`);
      }
      return { name, price, supplier, commissionPct };
    });
  };
}
