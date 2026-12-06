import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  exportFullBackupPayload,
  fetchAllTransactions,
  fetchCategories,
  restoreFromBackupPayload,
} from '@/src/db/repositories';
import type { BackupPayload } from '@/src/types/finance';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function writeAndShareFile(
  filename: string,
  content: string,
  mimeType: string,
  dialogTitle: string
): Promise<void> {
  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create();
  await file.write(content);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('File sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle,
    UTI: mimeType,
  });
}

export async function exportTransactionsCsv(): Promise<number> {
  const [transactions, categories] = await Promise.all([
    fetchAllTransactions(),
    fetchCategories(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const header = [
    'Date',
    'Time',
    'Category',
    'PaymentMode',
    'AmountINR',
    'Reimbursable',
    'Note',
  ].join(',');

  const rows = transactions.map((txn) => {
    const dt = new Date(txn.createdAt);
    const dateStr = dt.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const timeStr = dt.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const amountInr = (txn.amountPaise / 100).toFixed(2);
    const categoryName = categoryMap.get(txn.categoryId) ?? txn.categoryId;

    return [
      escapeCsvCell(dateStr),
      escapeCsvCell(timeStr),
      escapeCsvCell(categoryName),
      escapeCsvCell(txn.paymentMode),
      escapeCsvCell(amountInr),
      escapeCsvCell(txn.isReimbursable ? 'Yes' : 'No'),
      escapeCsvCell(txn.note),
    ].join(',');
  });

  const stamp = new Date().toISOString().slice(0, 10);
  await writeAndShareFile(
    `ledger-export-${stamp}.csv`,
    [header, ...rows].join('\n'),
    'text/csv',
    'Export Expenses CSV'
  );

  return transactions.length;
}

export async function exportJsonBackup(): Promise<number> {
  const payload = await exportFullBackupPayload();
  const stamp = new Date().toISOString().slice(0, 10);
  await writeAndShareFile(
    `ledger-backup-${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
    'Export Full Backup JSON'
  );
  return payload.transactions.length;
}

function isValidBackupPayload(data: unknown): data is BackupPayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<BackupPayload>;
  return (
    candidate.schemaVersion === 1 &&
    typeof candidate.monthlyBudgetPaise === 'number' &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.presets) &&
    Array.isArray(candidate.recurringBills) &&
    Array.isArray(candidate.transactions)
  );
}

export async function importJsonBackup(): Promise<{
  canceled: boolean;
  transactionCount: number;
}> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.[0]) {
    return { canceled: true, transactionCount: 0 };
  }

  const file = new File(result.assets[0].uri);
  const raw = await file.text();
  const parsed: unknown = JSON.parse(raw);

  if (!isValidBackupPayload(parsed)) {
    throw new Error('Selected file is not a valid Ledger backup.');
  }

  await restoreFromBackupPayload(parsed);
  return { canceled: false, transactionCount: parsed.transactions.length };
}
