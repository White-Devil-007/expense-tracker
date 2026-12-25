import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { seedDefaultsIfNeeded } from './seed';

const DB_NAME = 'finance_ledger.db';

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function initializeSchema(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      amount_paise INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      payment_mode TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      is_reimbursable INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_created_at
      ON transactions (created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_transactions_category
      ON transactions (category_id);

    CREATE TABLE IF NOT EXISTS presets (
      id TEXT PRIMARY KEY NOT NULL,
      label TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      payment_mode TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS recurring_bills (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      amount_paise INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      payment_mode TEXT NOT NULL,
      day_of_month INTEGER NOT NULL,
      last_logged_month TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      target_amount_paise INTEGER NOT NULL,
      saved_amount_paise INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'medium',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS savings_wallets (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      saved_amount_paise INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  await seedDefaultsIfNeeded(db);
}

export async function getDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await openDatabaseAsync(DB_NAME);
      await initializeSchema(db);
      return db;
    })();
  }
  return dbPromise;
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}
