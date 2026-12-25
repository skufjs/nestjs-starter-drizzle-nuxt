// Миграции: один и тот же скрипт для разработки и production.
//   node scripts/migrate.mjs         — выполнить новые
//   node scripts/migrate.mjs status  — показать, какие выполнены
// Команда drizzle-kit migrate не подходит: при ошибке она не называет причину,
// а в production-образе drizzle-kit нет.
import { readFile } from 'node:fs/promises';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const { DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD } = process.env;

const db = drizzle({
  connection: {
    host: DB_HOST,
    port: Number(DB_PORT ?? 5432),
    database: DB_DATABASE,
    user: DB_USERNAME,
    password: DB_PASSWORD,
  },
});

async function status() {
  const { entries } = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'));
  const table = await db.$client.query(
    `select to_regclass('drizzle.__drizzle_migrations') as name`,
  );
  // Drizzle выполняет миграции новее последней выполненной, поэтому сравниваем так же
  const { rows } = table.rows[0].name
    ? await db.$client.query('select max(created_at) as last from drizzle.__drizzle_migrations')
    : { rows: [{ last: null }] };

  if (entries.length === 0) console.log('Миграций пока нет');
  for (const { tag, when } of entries) {
    console.log(`[${when <= Number(rows[0].last ?? 0) ? 'X' : ' '}] ${tag}`);
  }
}

try {
  if (process.argv[2] === 'status') {
    await status();
  } else {
    await migrate(db, { migrationsFolder: 'drizzle' });
    console.log('Миграции выполнены');
  }
} catch (error) {
  console.error(`Миграция не выполнена: ${error.cause?.message ?? error.message}`);
  if (error.query) console.error(`Запрос: ${error.query.trim()}`);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}
