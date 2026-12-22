import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getPool, closePool } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const schemaPath = path.resolve(__dirname, '../schema.sql');
  const sql = await readFile(schemaPath, 'utf8');
  const pool = getPool();
  await pool.query(sql);
  console.log('Database schema applied successfully.');
  await closePool();
}

runMigration().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
