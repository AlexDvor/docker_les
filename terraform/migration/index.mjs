import { readFileSync } from 'node:fs';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import pg from 'pg';

const secrets = new SecretsManagerClient({ requestHandler: { requestTimeout: 10_000 } });

export async function handler() {
  const { SecretString } = await secrets.send(new GetSecretValueCommand({
    SecretId: process.env.RDS_MASTER_SECRET_ARN,
  }));
  let credentials;
  try {
    credentials = JSON.parse(SecretString ?? '{}');
  } catch {
    throw new Error('RDS master secret is not valid JSON.');
  }
  const { username, password } = credentials ?? {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    throw new Error('RDS master secret has no database credentials.');
  }

  const { TASK_MANAGER_DB_USER: appUser, PGDATABASE: database } = process.env;
  if (!appUser || !database || appUser === username) {
    throw new Error('Invalid application database role or database name.');
  }

  const client = new pg.Client({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT ?? 5432),
    database, user: username, password,
    ssl: { ca: readFileSync(process.env.RDS_CA_BUNDLE_PATH, 'utf8'), rejectUnauthorized: true },
    connectionTimeoutMillis: 5_000,
    statement_timeout: 25_000,
  });
  const role = client.escapeIdentifier(appUser);
  const databaseName = client.escapeIdentifier(database);
  const schema = readFileSync(new URL('./init.sql', import.meta.url), 'utf8');

  try {
    await client.connect();
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('task-manager-schema'))");
    await client.query('SET LOCAL search_path TO public');
    await client.query(schema);
    const existing = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [appUser]);
    if (existing.rowCount === 0) await client.query(`CREATE ROLE ${role} LOGIN`);

    await client.query(`GRANT rds_iam TO ${role}`);
    await client.query(`GRANT CONNECT ON DATABASE ${databaseName} TO ${role}`);
    await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await client.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.tasks TO ${role}`);
    await client.query(`GRANT USAGE ON SEQUENCE public.tasks_id_seq TO ${role}`);
    await client.query('COMMIT');
    return { status: 'ok' };
  } finally {
    // Closing a session with an open transaction rolls back failed migrations.
    await client.end();
  }
}
