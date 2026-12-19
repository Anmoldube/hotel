export const suppliers = ['Supplier A', 'Supplier B'] as const;
export type Supplier = typeof suppliers[number];

export interface Hotel {
  hotelId: string;
  city: string;
  name: string;
  price: number;
  commissionPct: number;
}

export interface Offer extends Pick<Hotel, 'name' | 'price' | 'commissionPct'> {
  supplier: Supplier;
}

export interface Search {
  city: string;
  minPrice?: number;
  maxPrice?: number;
}

export function bestOffers(offers: Offer[]): Offer[] {
  const winners = new Map<string, Offer>();
  for (const offer of offers) {
    const current = winners.get(offer.name);
    if (!current || offer.price < current.price) winners.set(offer.name, offer);
  }
  return [...winners.values()];
}
