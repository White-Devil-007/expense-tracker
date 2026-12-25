import { createId, getDb } from './client';
import type {
  BackupPayload,
  Category,
  CategoryBreakdownItem,
  CategoryIconName,
  GoalPriority,
  NewSavingsGoalInput,
  NewSavingsWalletInput,
  NewTransactionInput,
  PaymentBreakdownItem,
  PaymentMode,
  Preset,
  RecurringBill,
  SavingsGoal,
  SavingsWallet,
  Transaction,
} from '@/src/types/finance';

interface TransactionRow {
  id: string;
  amount_paise: number;
  category_id: string;
  payment_mode: string;
  note: string;
  is_reimbursable: number;
  created_at: number;
}

interface CategoryRow {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
  is_active: number;
}

interface PresetRow {
  id: string;
  label: string;
  amount_paise: number;
  category_id: string;
  payment_mode: string;
  sort_order: number;
}

interface RecurringRow {
  id: string;
  title: string;
  amount_paise: number;
  category_id: string;
  payment_mode: string;
  day_of_month: number;
  last_logged_month: string | null;
}

interface SavingsGoalRow {
  id: string;
  name: string;
  description: string;
  target_amount_paise: number;
  saved_amount_paise: number;
  priority: string;
  created_at: number;
}

interface SavingsWalletRow {
  id: string;
  name: string;
  description: string;
  saved_amount_paise: number;
  created_at: number;
  updated_at: number;
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    amountPaise: row.amount_paise,
    categoryId: row.category_id,
    paymentMode: row.payment_mode as PaymentMode,
    note: row.note,
    isReimbursable: row.is_reimbursable === 1,
    createdAt: row.created_at,
  };
}

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon as CategoryIconName,
    sortOrder: row.sort_order,
    isActive: row.is_active === 1,
  };
}

function mapPreset(row: PresetRow): Preset {
  return {
    id: row.id,
    label: row.label,
    amountPaise: row.amount_paise,
    categoryId: row.category_id,
    paymentMode: row.payment_mode as PaymentMode,
    sortOrder: row.sort_order,
  };
}

function mapRecurring(row: RecurringRow): RecurringBill {
  return {
    id: row.id,
    title: row.title,
    amountPaise: row.amount_paise,
    categoryId: row.category_id,
    paymentMode: row.payment_mode as PaymentMode,
    dayOfMonth: row.day_of_month,
    lastLoggedMonth: row.last_logged_month,
  };
}

export async function fetchCategories(): Promise<Category[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT id, name, icon, sort_order, is_active FROM categories WHERE is_active = 1 ORDER BY sort_order ASC'
  );
  return rows.map(mapCategory);
}

export async function fetchPresets(): Promise<Preset[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<PresetRow>(
    'SELECT id, label, amount_paise, category_id, payment_mode, sort_order FROM presets ORDER BY sort_order ASC'
  );
  return rows.map(mapPreset);
}

export async function createPreset(input: Omit<Preset, 'id' | 'sortOrder'>): Promise<Preset> {
  const db = await getDb();
  const maxRow = await db.getFirstAsync<{ max_order: number | null }>(
    'SELECT MAX(sort_order) AS max_order FROM presets'
  );
  const sortOrder = (maxRow?.max_order ?? 0) + 1;
  const id = createId('preset');

  await db.runAsync(
    `INSERT INTO presets (id, label, amount_paise, category_id, payment_mode, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.label.trim(), input.amountPaise, input.categoryId, input.paymentMode, sortOrder]
  );

  return {
    id,
    label: input.label.trim(),
    amountPaise: input.amountPaise,
    categoryId: input.categoryId,
    paymentMode: input.paymentMode,
    sortOrder,
  };
}

export async function removePreset(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM presets WHERE id = ?', [id]);
}

export async function fetchRecurringBills(): Promise<RecurringBill[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<RecurringRow>(
    'SELECT id, title, amount_paise, category_id, payment_mode, day_of_month, last_logged_month FROM recurring_bills ORDER BY day_of_month ASC'
  );
  return rows.map(mapRecurring);
}

export async function createRecurringBill(
  input: Omit<RecurringBill, 'id' | 'lastLoggedMonth'>
): Promise<RecurringBill> {
  const db = await getDb();
  const id = createId('rec');
  const day = Math.min(28, Math.max(1, Math.round(input.dayOfMonth)));

  await db.runAsync(
    `INSERT INTO recurring_bills (id, title, amount_paise, category_id, payment_mode, day_of_month, last_logged_month)
     VALUES (?, ?, ?, ?, ?, ?, NULL)`,
    [id, input.title.trim(), input.amountPaise, input.categoryId, input.paymentMode, day]
  );

  return {
    id,
    title: input.title.trim(),
    amountPaise: input.amountPaise,
    categoryId: input.categoryId,
    paymentMode: input.paymentMode,
    dayOfMonth: day,
    lastLoggedMonth: null,
  };
}

export async function removeRecurringBill(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recurring_bills WHERE id = ?', [id]);
}

export async function markRecurringLogged(id: string, yearMonth: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE recurring_bills SET last_logged_month = ? WHERE id = ?', [
    yearMonth,
    id,
  ]);
}

export async function fetchMonthlyBudgetPaise(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['monthly_budget_paise']
  );
  const parsed = row ? Number(row.value) : 2500000;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 2500000;
}

export async function saveMonthlyBudgetPaise(paise: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    'monthly_budget_paise',
    String(Math.max(0, Math.round(paise))),
  ]);
}

export async function fetchWeeklyBudgetPaise(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['weekly_budget_paise']
  );
  const parsed = row ? Number(row.value) : 600000;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 600000;
}

export async function saveWeeklyBudgetPaise(paise: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
    'weekly_budget_paise',
    String(Math.max(0, Math.round(paise))),
  ]);
}

function mapSavingsGoal(row: SavingsGoalRow): SavingsGoal {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    targetAmountPaise: row.target_amount_paise,
    savedAmountPaise: row.saved_amount_paise,
    priority: row.priority as GoalPriority,
    createdAt: row.created_at,
  };
}

export async function fetchSavingsGoals(): Promise<SavingsGoal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SavingsGoalRow>(
    `SELECT id, name, description, target_amount_paise, saved_amount_paise, priority, created_at
     FROM savings_goals
     ORDER BY
       CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC,
       created_at DESC`
  );
  return rows.map(mapSavingsGoal);
}

export async function createSavingsGoal(input: NewSavingsGoalInput): Promise<SavingsGoal> {
  const db = await getDb();
  const id = createId('goal');
  const createdAt = Date.now();
  const name = input.name.trim();
  const description = (input.description ?? '').trim();
  const targetAmountPaise = Math.max(100, Math.round(input.targetAmountPaise));
  const savedAmountPaise = Math.max(0, Math.round(input.savedAmountPaise ?? 0));

  await db.runAsync(
    `INSERT INTO savings_goals (id, name, description, target_amount_paise, saved_amount_paise, priority, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, name, description, targetAmountPaise, savedAmountPaise, input.priority, createdAt]
  );

  return {
    id,
    name,
    description,
    targetAmountPaise,
    savedAmountPaise,
    priority: input.priority,
    createdAt,
  };
}

export async function updateSavingsGoalRecord(
  id: string,
  patch: Partial<NewSavingsGoalInput>
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<SavingsGoalRow>(
    `SELECT id, name, description, target_amount_paise, saved_amount_paise, priority, created_at
     FROM savings_goals WHERE id = ?`,
    [id]
  );
  if (!existing) return;

  await db.runAsync(
    `UPDATE savings_goals
     SET name = ?, description = ?, target_amount_paise = ?, saved_amount_paise = ?, priority = ?
     WHERE id = ?`,
    [
      patch.name !== undefined ? patch.name.trim() : existing.name,
      patch.description !== undefined ? patch.description.trim() : existing.description,
      patch.targetAmountPaise !== undefined
        ? Math.max(100, Math.round(patch.targetAmountPaise))
        : existing.target_amount_paise,
      patch.savedAmountPaise !== undefined
        ? Math.max(0, Math.round(patch.savedAmountPaise))
        : existing.saved_amount_paise,
      patch.priority ?? existing.priority,
      id,
    ]
  );
}

export async function addSavingsToGoalRecord(id: string, deltaPaise: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE savings_goals
     SET saved_amount_paise = MAX(0, saved_amount_paise + ?)
     WHERE id = ?`,
    [Math.round(deltaPaise), id]
  );
}

export async function removeSavingsGoalRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', [id]);
}

function mapSavingsWallet(row: SavingsWalletRow): SavingsWallet {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    savedAmountPaise: row.saved_amount_paise,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchSavingsWallets(): Promise<SavingsWallet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SavingsWalletRow>(
    `SELECT id, name, description, saved_amount_paise, created_at, updated_at
     FROM savings_wallets
     ORDER BY updated_at DESC, created_at DESC`
  );
  return rows.map(mapSavingsWallet);
}

export async function createSavingsWallet(
  input: NewSavingsWalletInput
): Promise<SavingsWallet> {
  const db = await getDb();
  const id = createId('wallet');
  const now = Date.now();
  const name = input.name.trim();
  const description = (input.description ?? '').trim();
  const savedAmountPaise = Math.max(0, Math.round(input.savedAmountPaise ?? 0));

  await db.runAsync(
    `INSERT INTO savings_wallets (id, name, description, saved_amount_paise, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, name, description, savedAmountPaise, now, now]
  );

  return {
    id,
    name,
    description,
    savedAmountPaise,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateSavingsWalletRecord(
  id: string,
  patch: Partial<NewSavingsWalletInput>
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<SavingsWalletRow>(
    `SELECT id, name, description, saved_amount_paise, created_at, updated_at
     FROM savings_wallets WHERE id = ?`,
    [id]
  );
  if (!existing) return;

  await db.runAsync(
    `UPDATE savings_wallets
     SET name = ?, description = ?, saved_amount_paise = ?, updated_at = ?
     WHERE id = ?`,
    [
      patch.name !== undefined ? patch.name.trim() : existing.name,
      patch.description !== undefined ? patch.description.trim() : existing.description,
      patch.savedAmountPaise !== undefined
        ? Math.max(0, Math.round(patch.savedAmountPaise))
        : existing.saved_amount_paise,
      Date.now(),
      id,
    ]
  );
}

export async function adjustSavingsWalletBalanceRecord(
  id: string,
  deltaPaise: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE savings_wallets
     SET saved_amount_paise = MAX(0, saved_amount_paise + ?),
         updated_at = ?
     WHERE id = ?`,
    [Math.round(deltaPaise), Date.now(), id]
  );
}

export async function removeSavingsWalletRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM savings_wallets WHERE id = ?', [id]);
}

export async function insertTransaction(input: NewTransactionInput): Promise<Transaction> {
  const db = await getDb();
  const id = createId('txn');
  const createdAt = input.createdAt ?? Date.now();
  const note = (input.note ?? '').trim();
  const isReimbursable = input.isReimbursable ? 1 : 0;

  await db.runAsync(
    `INSERT INTO transactions (id, amount_paise, category_id, payment_mode, note, is_reimbursable, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.amountPaise, input.categoryId, input.paymentMode, note, isReimbursable, createdAt]
  );

  return {
    id,
    amountPaise: input.amountPaise,
    categoryId: input.categoryId,
    paymentMode: input.paymentMode,
    note,
    isReimbursable: isReimbursable === 1,
    createdAt,
  };
}

export async function updateTransactionRecord(
  id: string,
  patch: Partial<NewTransactionInput>
): Promise<void> {
  const db = await getDb();
  const existing = await db.getFirstAsync<TransactionRow>(
    'SELECT id, amount_paise, category_id, payment_mode, note, is_reimbursable, created_at FROM transactions WHERE id = ?',
    [id]
  );
  if (!existing) return;

  await db.runAsync(
    `UPDATE transactions
     SET amount_paise = ?, category_id = ?, payment_mode = ?, note = ?, is_reimbursable = ?, created_at = ?
     WHERE id = ?`,
    [
      patch.amountPaise ?? existing.amount_paise,
      patch.categoryId ?? existing.category_id,
      patch.paymentMode ?? existing.payment_mode,
      patch.note !== undefined ? patch.note.trim() : existing.note,
      patch.isReimbursable !== undefined
        ? patch.isReimbursable
          ? 1
          : 0
        : existing.is_reimbursable,
      patch.createdAt ?? existing.created_at,
      id,
    ]
  );
}

export async function deleteTransactionRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

export async function fetchTransactionsInRange(
  startMs: number,
  endMs: number
): Promise<Transaction[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT id, amount_paise, category_id, payment_mode, note, is_reimbursable, created_at
     FROM transactions
     WHERE created_at >= ? AND created_at < ?
     ORDER BY created_at DESC`,
    [startMs, endMs]
  );
  return rows.map(mapTransaction);
}

export async function fetchAllTransactions(): Promise<Transaction[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT id, amount_paise, category_id, payment_mode, note, is_reimbursable, created_at
     FROM transactions
     ORDER BY created_at DESC`
  );
  return rows.map(mapTransaction);
}

export interface PeriodMetrics {
  todayPersonalPaise: number;
  weekPersonalPaise: number;
  monthPersonalPaise: number;
  monthReimbursablePaise: number;
  categoryBreakdown: CategoryBreakdownItem[];
  paymentBreakdown: PaymentBreakdownItem[];
}

export async function fetchPeriodMetrics(
  todayStartMs: number,
  todayEndMs: number,
  weekStartMs: number,
  weekEndMs: number,
  monthStartMs: number,
  monthEndMs: number
): Promise<PeriodMetrics> {
  const db = await getDb();

  const todayRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount_paise), 0) AS total
     FROM transactions
     WHERE is_reimbursable = 0 AND created_at >= ? AND created_at < ?`,
    [todayStartMs, todayEndMs]
  );

  const weekRow = await db.getFirstAsync<{ total: number | null }>(
    `SELECT COALESCE(SUM(amount_paise), 0) AS total
     FROM transactions
     WHERE is_reimbursable = 0 AND created_at >= ? AND created_at < ?`,
    [weekStartMs, weekEndMs]
  );

  const monthTotalsRow = await db.getFirstAsync<{
    personal_total: number | null;
    reimbursable_total: number | null;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN is_reimbursable = 0 THEN amount_paise ELSE 0 END), 0) AS personal_total,
       COALESCE(SUM(CASE WHEN is_reimbursable = 1 THEN amount_paise ELSE 0 END), 0) AS reimbursable_total
     FROM transactions
     WHERE created_at >= ? AND created_at < ?`,
    [monthStartMs, monthEndMs]
  );

  const categoryRows = await db.getAllAsync<{
    category_id: string;
    total: number;
    cnt: number;
  }>(
    `SELECT category_id, COALESCE(SUM(amount_paise), 0) AS total, COUNT(*) AS cnt
     FROM transactions
     WHERE is_reimbursable = 0 AND created_at >= ? AND created_at < ?
     GROUP BY category_id
     ORDER BY total DESC`,
    [monthStartMs, monthEndMs]
  );

  const paymentRows = await db.getAllAsync<{
    payment_mode: string;
    total: number;
    cnt: number;
  }>(
    `SELECT payment_mode, COALESCE(SUM(amount_paise), 0) AS total, COUNT(*) AS cnt
     FROM transactions
     WHERE is_reimbursable = 0 AND created_at >= ? AND created_at < ?
     GROUP BY payment_mode
     ORDER BY total DESC`,
    [monthStartMs, monthEndMs]
  );

  return {
    todayPersonalPaise: todayRow?.total ?? 0,
    weekPersonalPaise: weekRow?.total ?? 0,
    monthPersonalPaise: monthTotalsRow?.personal_total ?? 0,
    monthReimbursablePaise: monthTotalsRow?.reimbursable_total ?? 0,
    categoryBreakdown: categoryRows.map((r) => ({
      categoryId: r.category_id,
      totalPaise: r.total,
      count: r.cnt,
    })),
    paymentBreakdown: paymentRows.map((r) => ({
      paymentMode: r.payment_mode as PaymentMode,
      totalPaise: r.total,
      count: r.cnt,
    })),
  };
}

export async function exportFullBackupPayload(): Promise<BackupPayload> {
  const [
    monthlyBudgetPaise,
    weeklyBudgetPaise,
    categories,
    presets,
    recurringBills,
    transactions,
    savingsGoals,
    savingsWallets,
  ] = await Promise.all([
    fetchMonthlyBudgetPaise(),
    fetchWeeklyBudgetPaise(),
    fetchCategories(),
    fetchPresets(),
    fetchRecurringBills(),
    fetchAllTransactions(),
    fetchSavingsGoals(),
    fetchSavingsWallets(),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    monthlyBudgetPaise,
    weeklyBudgetPaise,
    categories,
    presets,
    recurringBills,
    transactions,
    savingsGoals,
    savingsWallets,
  };
}

export async function restoreFromBackupPayload(payload: BackupPayload): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync('DELETE FROM transactions');
    await txn.runAsync('DELETE FROM presets');
    await txn.runAsync('DELETE FROM recurring_bills');
    await txn.runAsync('DELETE FROM savings_goals');
    await txn.runAsync('DELETE FROM savings_wallets');

    if (payload.categories.length > 0) {
      await txn.runAsync('DELETE FROM categories');
      for (const cat of payload.categories) {
        await txn.runAsync(
          `INSERT INTO categories (id, name, icon, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?)`,
          [cat.id, cat.name, cat.icon, cat.sortOrder, cat.isActive ? 1 : 0]
        );
      }
    }

    for (const preset of payload.presets) {
      await txn.runAsync(
        `INSERT INTO presets (id, label, amount_paise, category_id, payment_mode, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          preset.id,
          preset.label,
          preset.amountPaise,
          preset.categoryId,
          preset.paymentMode,
          preset.sortOrder,
        ]
      );
    }

    for (const bill of payload.recurringBills) {
      await txn.runAsync(
        `INSERT INTO recurring_bills (id, title, amount_paise, category_id, payment_mode, day_of_month, last_logged_month)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          bill.id,
          bill.title,
          bill.amountPaise,
          bill.categoryId,
          bill.paymentMode,
          bill.dayOfMonth,
          bill.lastLoggedMonth,
        ]
      );
    }

    for (const item of payload.transactions) {
      await txn.runAsync(
        `INSERT INTO transactions (id, amount_paise, category_id, payment_mode, note, is_reimbursable, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.amountPaise,
          item.categoryId,
          item.paymentMode,
          item.note,
          item.isReimbursable ? 1 : 0,
          item.createdAt,
        ]
      );
    }

    for (const goal of payload.savingsGoals ?? []) {
      await txn.runAsync(
        `INSERT INTO savings_goals (id, name, description, target_amount_paise, saved_amount_paise, priority, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          goal.id,
          goal.name,
          goal.description,
          goal.targetAmountPaise,
          goal.savedAmountPaise,
          goal.priority,
          goal.createdAt,
        ]
      );
    }

    for (const wallet of payload.savingsWallets ?? []) {
      await txn.runAsync(
        `INSERT INTO savings_wallets (id, name, description, saved_amount_paise, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          wallet.id,
          wallet.name,
          wallet.description,
          wallet.savedAmountPaise,
          wallet.createdAt,
          wallet.updatedAt,
        ]
      );
    }

    await txn.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
      'monthly_budget_paise',
      String(Math.max(0, Math.round(payload.monthlyBudgetPaise))),
    ]);

    if (typeof payload.weeklyBudgetPaise === 'number') {
      await txn.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [
        'weekly_budget_paise',
        String(Math.max(0, Math.round(payload.weeklyBudgetPaise))),
      ]);
    }
  });
}
