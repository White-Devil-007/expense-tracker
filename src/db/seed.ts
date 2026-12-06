import type { SQLiteDatabase } from 'expo-sqlite';
import type { CategoryIconName, PaymentMode } from '@/src/types/finance';

interface SeedCategory {
  id: string;
  name: string;
  icon: CategoryIconName;
  sortOrder: number;
}

interface SeedPreset {
  id: string;
  label: string;
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: SeedCategory[] = [
  { id: 'food', name: 'Food', icon: 'utensils', sortOrder: 1 },
  { id: 'transport', name: 'Transport', icon: 'car', sortOrder: 2 },
  { id: 'groceries', name: 'Groceries', icon: 'shopping-cart', sortOrder: 3 },
  { id: 'bills', name: 'Bills', icon: 'receipt', sortOrder: 4 },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', sortOrder: 5 },
  { id: 'health', name: 'Health', icon: 'heart-pulse', sortOrder: 6 },
  { id: 'fun', name: 'Leisure', icon: 'film', sortOrder: 7 },
  { id: 'other', name: 'Other', icon: 'layers', sortOrder: 8 },
];

const DEFAULT_PRESETS: SeedPreset[] = [
  {
    id: 'preset_coffee',
    label: 'Tea / Coffee',
    amountPaise: 4000,
    categoryId: 'food',
    paymentMode: 'UPI',
    sortOrder: 1,
  },
  {
    id: 'preset_transit',
    label: 'Metro / Auto',
    amountPaise: 6000,
    categoryId: 'transport',
    paymentMode: 'UPI',
    sortOrder: 2,
  },
  {
    id: 'preset_lunch',
    label: 'Lunch',
    amountPaise: 18000,
    categoryId: 'food',
    paymentMode: 'UPI',
    sortOrder: 3,
  },
];

export async function seedDefaultsIfNeeded(db: SQLiteDatabase): Promise<void> {
  const seededFlag = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    ['seeded_v1']
  );

  if (seededFlag?.value === '1') {
    return;
  }

  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const cat of DEFAULT_CATEGORIES) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO categories (id, name, icon, sort_order, is_active)
         VALUES (?, ?, ?, ?, 1)`,
        [cat.id, cat.name, cat.icon, cat.sortOrder]
      );
    }

    for (const preset of DEFAULT_PRESETS) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO presets (id, label, amount_paise, category_id, payment_mode, sort_order)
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

    // Default monthly budget: ₹25,000 and weekly budget: ₹6,000 (editable in Settings)
    await txn.runAsync(
      `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`,
      ['monthly_budget_paise', '2500000']
    );

    await txn.runAsync(
      `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`,
      ['weekly_budget_paise', '600000']
    );

    await txn.runAsync(
      `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
      ['seeded_v1', '1']
    );
  });
}
