const test = require('node:test');
const assert = require('node:assert/strict');
const { bestOffers } = require('../dist/domain');
const { parseSearch } = require('../dist/http');

test('keeps the cheapest complete offer and preserves unique hotels', () => {
  const a = { name: 'One', supplier: 'Supplier A', commissionPct: 10, price: 25 };
  const b = { ...a, supplier: 'Supplier B', commissionPct: 20, price: 24 };
  const unique = { ...a, name: 'Two' };
  assert.deepEqual(bestOffers([a, unique, b, a]), [b, unique]);
  assert.deepEqual(bestOffers([]), []);
});

test('first supplier wins a tie', () => {
  const a = { name: 'One', supplier: 'Supplier A', commissionPct: 10, price: 25 };
  assert.deepEqual(bestOffers([a, { ...a, supplier: 'Supplier B' }]), [a]);
});

test('normalizes city and accepts zero and decimal bounds', () => {
  assert.deepEqual(parseSearch({ city: ' Delhi ', minPrice: '0', maxPrice: '5.25' }),
    { city: 'delhi', minPrice: 0, maxPrice: 5.25 });
});

test('rejects missing cities, duplicate parameters and invalid bounds', () => {
  for (const query of [{}, { city: ' ' }, { city: ['delhi'] },
    { city: 'delhi', minPrice: '5', maxPrice: '4' }]) {
    assert.equal(parseSearch(query), null);
  }
  for (const minPrice of ['-1', 'Infinity', '', '0x55', ['5'], '3e4', '5x']) {
    assert.equal(parseSearch({ city: 'delhi', minPrice }), null);
  }
});
