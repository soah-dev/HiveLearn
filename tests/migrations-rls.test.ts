import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Supabase exposes every public table through its anon/PostgREST API unless
// Row-Level Security is on. Replay the migrations in order and check that
// every table they create ends up with RLS enabled.
const MIGRATIONS = path.resolve(__dirname, '../prisma/migrations');

function tablesWithoutRls(): string[] {
  const open = new Set<string>();
  const dirs = fs
    .readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const dir of dirs) {
    const sql = fs.readFileSync(path.join(MIGRATIONS, dir, 'migration.sql'), 'utf8');
    for (const [, table] of sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?"(\w+)"/gi)) open.add(table);
    for (const [, from, to] of sql.matchAll(/ALTER TABLE "(\w+)" RENAME TO "(\w+)"/gi)) {
      if (open.delete(from)) open.add(to);
    }
    for (const [, table] of sql.matchAll(/ALTER TABLE "(\w+)" ENABLE ROW LEVEL SECURITY/gi)) open.delete(table);
    for (const [, table] of sql.matchAll(/DROP TABLE (?:IF EXISTS )?"(\w+)"/gi)) open.delete(table);
    // A sweep over pg_tables (see 20261224120000_enable_rls_on_all_tables)
    // covers every table that exists at that point.
    if (/FROM pg_tables/i.test(sql) && /ENABLE ROW LEVEL SECURITY/i.test(sql)) open.clear();
  }
  return [...open];
}

describe('migrations', () => {
  it('enable Row-Level Security on every table they create', () => {
    expect(tablesWithoutRls()).toEqual([]);
  });
});
