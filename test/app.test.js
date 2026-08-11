const test = require('node:test');
const assert = require('node:assert/strict');
const { createOrder, getMenuItems } = require('../src/app');

test('getMenuItems returns all menu items without filters', () => {
  const items = getMenuItems(new URLSearchParams());

  assert.equal(items.length, 4);
  assert.equal(items[0].name, 'Paneer Butter Masala');
});

test('getMenuItems filters by category', () => {
  const items = getMenuItems(new URLSearchParams({ category: 'Rice' }));

  assert.equal(items.length, 1);
  assert.equal(items[0].name, 'Chicken Biryani');
});

test('createOrder creates an order with totals', () => {
  const result = createOrder({
    customerName: 'Ravi',
    phone: '9999999999',
    items: [{ menuItemId: 1, quantity: 2 }]
  });

  assert.equal(result.order.customerName, 'Ravi');
  assert.equal(result.order.total, 480);
  assert.equal(result.order.status, 'received');
});

test('createOrder validates request body', () => {
  const result = createOrder({});

  assert.match(result.error, /customerName/);
});

test('createServer serves the restaurant UI', async () => {
  const { createServer } = require('../src/app');
  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/`);
    const html = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(html, /Spice Garden/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
