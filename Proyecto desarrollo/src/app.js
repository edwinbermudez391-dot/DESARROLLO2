const express = require('express');
const path = require('node:path');

function validateProduct(body) {
  const { name, description = '', price, stock } = body ?? {};
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 120 ||
      typeof description !== 'string' || description.length > 500 ||
      !['string', 'number'].includes(typeof price) ||
      !/^\d{1,8}(\.\d{1,2})?$/.test(String(price)) ||
      !Number.isSafeInteger(stock) || stock < 0 || stock > 4294967295) {
    return null;
  }
  return [name.trim(), description, price, stock];
}

function createApp(db) {
  const app = express();
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.json());
  app.get('/health', async (_req, res) => {
    await db.query('SELECT 1 FROM products LIMIT 1');
    res.json({ status: 'ok' });
  });

  app.param('id', (req, res, next, value) => {
    if (!/^[1-9]\d*$/.test(value) || Number(value) > 4294967295) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    next();
  });

  app.get('/api/products', async (_req, res) => {
    const [rows] = await db.query('SELECT * FROM products ORDER BY id');
    res.json(rows);
  });
  app.get('/api/products/:id', async (req, res) => {
    const [rows] = await db.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(rows[0]);
  });
  app.post('/api/products', async (req, res) => {
    const values = validateProduct(req.body);
    if (!values) return res.status(400).json({ error: 'Datos del producto inválidos' });
    const [result] = await db.execute(
      'INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)', values
    );
    res.location('/api/products/' + result.insertId).status(201).json({ id: result.insertId });
  });
  app.put('/api/products/:id', async (req, res) => {
    const values = validateProduct(req.body);
    if (!values) return res.status(400).json({ error: 'Datos del producto inválidos' });
    const [result] = await db.execute(
      'UPDATE products SET name = ?, description = ?, price = ?, stock = ? WHERE id = ?',
      [...values, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Producto no encontrado' });
    res.status(204).end();
  });
  app.delete('/api/products/:id', async (req, res) => {
    const [result] = await db.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Producto no encontrado' });
    res.status(204).end();
  });
  app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
  app.use((error, _req, res, _next) => {
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: 'Cuerpo JSON inválido o demasiado grande' });
    }
    console.error(error.code ?? error.name);
    res.status(500).json({ error: 'Error interno' });
  });
  return app;
}

module.exports = { createApp, validateProduct };
