import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Pool, type PoolConfig } from 'pg';

const require = createRequire(import.meta.url);

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}.`);
  return value;
}

function iamConfig(): PoolConfig {
  const { sign } = require('aws4') as {
    sign: (request: {
      host: string; path: string; service: string; region: string; signQuery: true;
    }, credentials: {
      accessKeyId: string; secretAccessKey: string; sessionToken: string;
    }) => { path: string };
  };
  const host = required('PGHOST');
  const user = required('PGUSER');
  const region = required('AWS_REGION');
  const port = Number(process.env.PGPORT ?? 5432);
  const max = Number(required('TASK_MANAGER_DB_POOL_MAX'));
  if (!Number.isInteger(port) || port < 1 || port > 65535 ||
      !Number.isSafeInteger(max) || max < 1) {
    throw new Error('Invalid PostgreSQL port or pool size.');
  }

  return {
    host, port, user, max,
    database: required('PGDATABASE'),
    ssl: { ca: readFileSync(required('RDS_CA_BUNDLE_PATH'), 'utf8'), rejectUnauthorized: true },
    // pg calls this callback for each new physical connection.
    password: () => {
      const authority = `${host}:${port}`;
      const query = new URLSearchParams({ Action: 'connect', DBUser: user, 'X-Amz-Expires': '900' });
      const request = sign({
        host: authority, path: `/?${query}`, service: 'rds-db', region, signQuery: true,
      }, {
        accessKeyId: required('AWS_ACCESS_KEY_ID'),
        secretAccessKey: required('AWS_SECRET_ACCESS_KEY'),
        sessionToken: required('AWS_SESSION_TOKEN'),
      });
      return authority + request.path;
    },
  };
}

const authMode = process.env.TASK_MANAGER_DB_AUTH ?? 'password';
if (authMode !== 'password' && authMode !== 'iam') {
  throw new Error('TASK_MANAGER_DB_AUTH must be password or iam.');
}

// In password mode pg uses the existing PG* environment variables.
export const pool = new Pool({
  connectionTimeoutMillis: 3_000,
  statement_timeout: 5_000,
  ...(authMode === 'iam' ? iamConfig() : {}),
});

pool.on('error', (error) => {
  console.error('Idle PostgreSQL connection failed:', error);
});
