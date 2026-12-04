import { app } from './app.js';
import { pool } from './config/database.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.');
}

const server = app.listen(port, host, () => {
  console.log(`Task Manager API listening on http://${host}:${port}`);
});

async function closePool() {
  try {
    await pool.end();
  } catch (error) {
    console.error('Could not close the PostgreSQL pool:', error);
    process.exitCode = 1;
  }
}

function shutdown() {
  process.off('SIGINT', shutdown);
  process.off('SIGTERM', shutdown);
  server.close((error) => {
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
    void closePool();
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
server.once('error', (error) => {
  console.error(error);
  process.exitCode = 1;
  void closePool();
});
