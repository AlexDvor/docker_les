import { Pool } from 'pg';

// pg reads the standard PG* connection variables from the environment.
export const pool = new Pool({ connectionTimeoutMillis: 3_000, statement_timeout: 5_000 });

pool.on('error', (error) => {
  console.error('Idle PostgreSQL connection failed:', error);
});
