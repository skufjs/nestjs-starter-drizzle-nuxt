import type { PoolConfig } from 'pg';
import type { Env } from '../config/env.js';

type DatabaseEnv = Pick<
  Env,
  'DB_HOST' | 'DB_PORT' | 'DB_DATABASE' | 'DB_USERNAME' | 'DB_PASSWORD'
>;

/** Подключение к базе для приложения и worker. */
export function databaseOptions(env: DatabaseEnv) {
  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_DATABASE,
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD,
  } satisfies PoolConfig;
}
