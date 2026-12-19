const test = require('node:test');
const assert = require('node:assert/strict');

async function get(path, status = 200) {
  const response = await fetch('http://127.0.0.1:3000' + path, { signal: AbortSignal.timeout(40000) });
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
}

const delhi = '/api/hotels?city=delhi';
if (process.env.SUPPLIER_B_DOWN === 'true') {
  test('reports supplier outage and rejects incomplete comparisons', async () => {
    const health = await get('/health', 503);
    assert.deepEqual(health.suppliers, { 'Supplier A': 'up', 'Supplier B': 'down' });
    await get(delhi, 503);
  });
} else {
  test('both suppliers respond and respect city', async () => {
    assert.deepEqual((await get('/health')).suppliers, { 'Supplier A': 'up', 'Supplier B': 'up' });
    for (const path of ['/supplierA/hotels', '/supplierB/hotels']) {
      const rows = await get(path + '?city=delhi');
      assert.equal(rows.length, 3);
      assert.ok(rows.every(row => row.city === 'delhi' && row.hotelId));
    }
  });

  test('returns sorted winners and supplier-exclusive hotels', async () => {
    assert.deepEqual(await get(delhi), [
      { name: 'Holtin', price: 5340, supplier: 'Supplier B', commissionPct: 20 },
      { name: 'Radison', price: 5900, supplier: 'Supplier A', commissionPct: 13 },
      { name: 'Garden Suites', price: 6800, supplier: 'Supplier B', commissionPct: 11 },
      { name: 'Lotus Inn', price: 7200, supplier: 'Supplier A', commissionPct: 12 }
    ]);
  });

  test('concurrent ranges are inclusive and applied after deduplication', async () => {
    const prices = await Promise.all(['minPrice=5340&maxPrice=5900', 'minPrice=6000',
      'maxPrice=5340', 'minPrice=6000&maxPrice=6100', 'minPrice=5900&maxPrice=5900']
      .map(async range => (await get(delhi + '&' + range)).map(row => row.price)));
    assert.deepEqual(prices, [[5340, 5900], [6800, 7200], [5340], [], [5900]]);
  });

  test('empty and invalid queries', async () => {
    assert.deepEqual(await get('/api/hotels?city=unknown'), []);
    await get('/api/hotels', 400);
    await get(delhi + '&minPrice=10&maxPrice=9', 400);
  });
}
