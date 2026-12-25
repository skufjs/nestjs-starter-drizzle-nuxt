/**
 * Таблицы проекта. После правки: make migration-generate NAME=... и make migrate
 *
 * import { integer, pgTable, text } from 'drizzle-orm/pg-core';
 *
 * export const users = pgTable('users', {
 *   id: integer().primaryKey().generatedAlwaysAsIdentity(),
 *   email: text().notNull().unique(),
 * });
 */
export {};
