import { defineConfig } from 'drizzle-kit';

const { DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD } = process.env;

/** Только для drizzle-kit в разработке. Само приложение этот файл не использует. */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: {
    host: DB_HOST ?? 'localhost',
    port: Number(DB_PORT ?? 5432),
    database: DB_DATABASE ?? '',
    user: DB_USERNAME,
    password: DB_PASSWORD,
    ssl: false,
  },
});
