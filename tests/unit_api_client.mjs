import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const configFile = new URL('../public/assets/js/config.js', import.meta.url);
const apiFile = new URL('../public/assets/js/api.js', import.meta.url);
const moduleUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
// Los módulos del navegador se cargan como ESM incluso en Node con CommonJS por defecto.
const configSource = (await readFile(configFile, 'utf8'))
  .replace('import.meta.url', JSON.stringify(configFile.href));
const apiSource = (await readFile(apiFile, 'utf8'))
  .replace("'./config.js'", JSON.stringify(moduleUrl(configSource)));
const api = await import(moduleUrl(apiSource));
const base = new URL('../public/index.php?route=api', import.meta.url).href;

function mockResponse(context, body, status = 200) {
  return context.mock.method(globalThis, 'fetch', async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }));
}

function expectRequest(fetchMock, route, options = {}) {
  assert.equal(fetchMock.mock.callCount(), 1);
  assert.deepEqual(fetchMock.mock.calls[0].arguments, [
    base + route,
    { ...options, headers: { 'Content-Type': 'application/json' }, credentials: 'include' },
  ]);
}

test('A01 | Inicia sesión por POST con el JSON y la configuración de cookies correctos', async (context) => {
  const response = { success: true, user: { id_rol: 2 } };
  const fetchMock = mockResponse(context, response);
  const credentials = { username: 'operador_prueba', password: 'clave-ficticia' };
  assert.deepEqual(await api.login(credentials.username, credentials.password), response);
  expectRequest(fetchMock, '/login', { method: 'POST', body: JSON.stringify(credentials) });
});

test('A02 | Cierra la sesión por POST y conserva el envío de cookies', async (context) => {
  const fetchMock = mockResponse(context, { success: true });
  await api.logout();
  expectRequest(fetchMock, '/logout', { method: 'POST' });
});

test('A03 | Envía los datos de la solicitud como JSON y devuelve la respuesta', async (context) => {
  const input = { id_sede: 1, id_barrio: 10, nombres: 'Persona de prueba' };
  const response = { success: true, data: { numero_solicitud: 'PRUEBA-01' } };
  const fetchMock = mockResponse(context, response, 201);
  assert.deepEqual(await api.saveRequest(input), response);
  expectRequest(fetchMock, '/solicitudes', { method: 'POST', body: JSON.stringify(input) });
});

test('A04 | Conserva las coordenadas numéricas y el identificador al enviar la ubicación', async (context) => {
  const fetchMock = mockResponse(context, { success: true });
  await api.saveGeolocation(7, 3.45, -76.53);
  expectRequest(fetchMock, '/solicitudes/geolocalizacion', {
    method: 'POST',
    body: JSON.stringify({ solicitud_id: 7, latitud: 3.45, longitud: -76.53 }),
  });
});

test('A05 | Consulta la bitácora sin agregar filtros vacíos', async (context) => {
  const fetchMock = mockResponse(context, { data: [] });
  await api.getTodayRequests();
  expectRequest(fetchMock, '/solicitudes/hoy');
});

test('A06 | Codifica los filtros de comuna y estado en la consulta de bitácora', async (context) => {
  const fetchMock = mockResponse(context, { data: [] });
  await api.getTodayRequests(22, 'En visita & revisión');
  expectRequest(fetchMock, '/solicitudes/hoy&comuna=22&estado=En+visita+%26+revisi%C3%B3n');
});

test('A07 | Expone el mensaje, código HTTP y cuerpo al recibir un acceso denegado', async (context) => {
  const body = { success: false, message: 'Acceso denegado' };
  mockResponse(context, body, 403);
  await assert.rejects(api.getTerritory(), { message: body.message, status: 403, data: body });
});

test('A08 | Combina los mensajes de validación que devuelve la API', async (context) => {
  const body = { errors: ['Falta la sede', 'Barrio inválido'] };
  mockResponse(context, body, 422);
  await assert.rejects(api.saveRequest({}), {
    message: 'Falta la sede, Barrio inválido',
    status: 422,
    data: body,
  });
});

test('A09 | Informa el código HTTP cuando el servidor devuelve contenido no JSON', async (context) => {
  context.mock.method(console, 'error', () => {});
  context.mock.method(globalThis, 'fetch', async () => new Response('<html>Error</html>', { status: 502 }));
  await assert.rejects(api.getComunas(), /respuesta inválida \(HTTP 502\)/);
});

test('A10 | Propaga el error de red original al solicitante', async (context) => {
  const failure = new TypeError('Red no disponible');
  context.mock.method(globalThis, 'fetch', async () => { throw failure; });
  await assert.rejects(api.getComunas(), (error) => error === failure);
});
