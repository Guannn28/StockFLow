import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from '../../prisma/contract.d.ts';
import contractJson from '../../prisma/contract.json' with { type: 'json' };
import { databaseUrl } from '../config/env.ts';
import { Pool, type PoolClient } from 'pg';

export const pool = new Pool({ connectionString: databaseUrl(), allowExitOnIdle: true });
export const db = postgres({
  contract: contractFromJson<Contract>(contractJson),
  pg: pool,
});

export async function withActor<T>(actorId: number, write: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('stockflow.actor_id', $1, true)", [String(actorId)]);
    const result = await write(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
