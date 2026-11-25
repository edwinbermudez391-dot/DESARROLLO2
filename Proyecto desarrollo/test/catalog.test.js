const assert = require('node:assert/strict');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const { createApp, validateProduct } = require('../src/app');
const { createPool } = require('../src/db');

const product = { name: 'Cuaderno', price: '12.50', stock: 4 };

describe('Validación de productos', () => {
  it('acepta decimales de dos posiciones y precios en cero', () => {
    assert.deepEqual(validateProduct(product), ['Cuaderno', '', '12.50', 4]);
    assert.equal(validateProduct({ ...product, price: 0 })[2], 0);
  });

  it('rechaza nombres vacíos, precios inválidos y stock negativo', () => {
    for (const invalid of [{ name: ' ' }, { price: '12.501' }, { price: -1 }, { stock: -1 }]) {
      assert.equal(validateProduct({ ...product, ...invalid }), null);
    }
  });
});

const integration = process.env.CATALOG_INTEGRATION === '1' ? describe : describe.skip;
integration('Catálogo con MySQL', function () {
  this.timeout(10000);
  let db;
  let server;
  let base;
  let id;

  before(async () => {
    db = createPool();
    await db.query(await readFile('db/schema.sql', 'utf8'));
    server = createApp(db).listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    try {
      if (id) await db.execute('DELETE FROM products WHERE id = ?', [id]);
    } finally {
      if (server) await new Promise(resolve => server.close(resolve));
      await db?.end();
    }
  });

  const send = (path, method, data) => fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });

  it('crea, consulta, modifica y elimina un producto persistido', async () => {
    assert.equal((await fetch(base + '/health')).status, 200);
    const response = await send('/api/products', 'POST', product);
    assert.equal(response.status, 201);
    id = (await response.json()).id;
    const path = '/api/products/' + id;
    assert.equal(response.headers.get('location'), path);
    const products = await (await fetch(base + '/api/products')).json();
    assert.ok(products.some(row => row.id === id));
    assert.equal((await (await fetch(base + path)).json()).price, '12.50');
    assert.equal((await send(path, 'PUT', { ...product, stock: 9 })).status, 204);
    assert.equal((await (await fetch(base + path)).json()).stock, 9);
    assert.equal((await send(path, 'DELETE')).status, 204);
    assert.equal((await fetch(base + path)).status, 404);
    id = undefined;
  });

  it('devuelve 400 ante un ID o producto inválido', async () => {
    assert.equal((await fetch(base + '/api/products/0')).status, 400);
    assert.equal((await send('/api/products', 'POST', { ...product, stock: -1 })).status, 400);
  });
});
