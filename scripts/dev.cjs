const { spawn, spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { createConnection } = require('node:net');
const { networkInterfaces } = require('node:os');
const { join, resolve } = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { parseArgs } = require('node:util');

const project = resolve(__dirname, '..');
const xampp = process.env.XAMPP_DIR || 'C:\\xampp';
const php = join(xampp, 'php', 'php.exe');
const mysql = join(xampp, 'mysql', 'bin', 'mysql.exe');
const mysqld = join(xampp, 'mysql', 'bin', 'mysqld.exe');
const mysqlConfig = join(xampp, 'mysql', 'bin', 'my.ini');
const database = process.env.DB_NAME || 'encuestas_cali_local';
const port = Number(process.env.APP_DEV_PORT ?? 18080);

function databasePortIsOpen() {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port: 3306 });
    const finish = (isOpen) => {
      socket.destroy();
      resolve(isOpen);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(500, () => finish(false));
  });
}

async function start() {
  const { values: { lan } } = parseArgs({ options: { lan: { type: 'boolean' } } });
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('APP_DEV_PORT debe ser un puerto entre 1 y 65535.');
  }
  for (const file of [php, mysql, mysqld, mysqlConfig]) {
    if (!existsSync(file)) throw new Error(`No se encuentra ${file}. Revisa XAMPP_DIR.`);
  }

  if (!(await databasePortIsOpen())) {
    console.log('Iniciando MariaDB de XAMPP...');
    const server = spawn(mysqld, [`--defaults-file=${mysqlConfig}`, '--standalone'], {
      cwd: xampp, detached: true, stdio: 'ignore', windowsHide: true
    });
    await new Promise((resolve, reject) => {
      server.once('spawn', resolve);
      server.once('error', reject);
    });
    server.unref();
    for (let attempt = 0; attempt < 60 && !(await databasePortIsOpen()); attempt++) {
      await delay(500);
    }
    if (!(await databasePortIsOpen())) throw new Error('MariaDB no abrió el puerto 3306.');
  }

  const check = spawnSync(mysql, [
    '--no-defaults', '--host=127.0.0.1', '--port=3306', '--user=root',
    '--connect-timeout=3', `--database=${database}`, '--execute=SELECT COUNT(*) FROM usuarios'
  ], { encoding: 'utf8', timeout: 5000, windowsHide: true });
  if (check.status !== 0) {
    throw new Error(check.error?.message || check.stderr.trim() || 'No se pudo consultar la base local.');
  }

  const host = lan ? '0.0.0.0' : '127.0.0.1';
  const server = spawn(php, ['-S', `${host}:${port}`, '-t', 'public'], {
    cwd: project,
    env: { ...process.env, DB_HOST: '127.0.0.1', DB_PORT: '3306', DB_NAME: database, DB_USER: 'root', DB_PASS: '' },
    stdio: 'inherit'
  });
  if (lan) {
    server.once('spawn', () => {
      for (const [name, addresses] of Object.entries(networkInterfaces())) {
        for (const { family, address, internal } of addresses) {
          if (family === 'IPv4' && !internal) {
            console.log(`${name}: http://${address}:${port}/index.php?route=login`);
          }
        }
      }
    });
  }
  server.once('error', reportError);
  server.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1);
  });
}

function reportError(error) {
  console.error(error.message);
  process.exitCode = 1;
}

start().catch(reportError);
