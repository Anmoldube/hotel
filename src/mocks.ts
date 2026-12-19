import type { Hotel, Supplier } from './domain';

export const inventory: Record<Supplier, Hotel[]> = {
  'Supplier A': [
    { hotelId: 'a1', name: 'Holtin', price: 6000, city: 'delhi', commissionPct: 10 },
    { hotelId: 'a2', name: 'Radison', price: 5900, city: 'delhi', commissionPct: 13 },
    { hotelId: 'a3', name: 'Lotus Inn', price: 7200, city: 'delhi', commissionPct: 12 },
    { hotelId: 'a4', name: 'Sea View', price: 4600, city: 'mumbai', commissionPct: 9 }
  ],
  'Supplier B': [
    { hotelId: 'b1', name: 'Holtin', price: 5340, city: 'delhi', commissionPct: 20 },
    { hotelId: 'b2', name: 'Radison', price: 6100, city: 'delhi', commissionPct: 15 },
    { hotelId: 'b3', name: 'Garden Suites', price: 6800, city: 'delhi', commissionPct: 11 },
    { hotelId: 'b4', name: 'Sea View', price: 4900, city: 'mumbai', commissionPct: 14 }
  ]
};
