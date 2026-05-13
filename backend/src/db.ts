import { Pool, PoolClient } from 'pg';
import { env } from './config/env';
import { logger } from './logger';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected PG pool error');
});

/**
 * Set the company context for RLS within the current transaction.
 * Call after `BEGIN` on a transaction client.
 */
export async function setCompanyContext(client: PoolClient, companyId: string): Promise<void> {
  await client.query("SELECT set_config('app.company_id', $1, true)", [companyId]);
}

/**
 * Verify DB connectivity. Call once on startup.
 * Throws if the DB is unreachable.
 */
export async function healthCheck(): Promise<void> {
  const res = await pool.query('SELECT 1 as ok');
  if (res.rows[0]?.ok !== 1) {
    throw new Error('DB health check returned unexpected result');
  }
}
