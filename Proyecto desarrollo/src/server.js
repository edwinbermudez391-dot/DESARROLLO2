const { createApp } = require('./app');
const { createPool } = require('./db');

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
createApp(createPool()).listen(port, host, () => console.log(`Catálogo disponible en http://${host}:${port}`));
