export type PaymentMode = 'UPI' | 'CARD' | 'CASH';

export type CategoryIconName =
  | 'utensils'
  | 'car'
  | 'shopping-bag'
  | 'receipt'
  | 'shopping-cart'
  | 'heart-pulse'
  | 'film'
  | 'layers';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconName;
  sortOrder: number;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  note: string;
  isReimbursable: boolean;
  createdAt: number;
}

export interface NewTransactionInput {
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  note?: string;
  isReimbursable?: boolean;
  createdAt?: number;
}

export interface Preset {
  id: string;
  label: string;
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  sortOrder: number;
}

export interface RecurringBill {
  id: string;
  title: string;
  amountPaise: number;
  categoryId: string;
  paymentMode: PaymentMode;
  dayOfMonth: number;
  lastLoggedMonth: string | null;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  totalPaise: number;
  count: number;
}

export interface PaymentBreakdownItem {
  paymentMode: PaymentMode;
  totalPaise: number;
  count: number;
}

export type GoalPriority = 'low' | 'medium' | 'high';

export interface SavingsGoal {
  id: string;
  name: string;
  description: string;
  targetAmountPaise: number;
  savedAmountPaise: number;
  priority: GoalPriority;
  createdAt: number;
}

export interface NewSavingsGoalInput {
  name: string;
  description?: string;
  targetAmountPaise: number;
  savedAmountPaise?: number;
  priority: GoalPriority;
}

export interface SavingsWallet {
  id: string;
  name: string;
  description: string;
  savedAmountPaise: number;
  createdAt: number;
  updatedAt: number;
}

export interface NewSavingsWalletInput {
  name: string;
  description?: string;
  savedAmountPaise?: number;
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  monthlyBudgetPaise: number;
  weeklyBudgetPaise?: number;
  categories: Category[];
  presets: Preset[];
  recurringBills: RecurringBill[];
  transactions: Transaction[];
  savingsGoals?: SavingsGoal[];
  savingsWallets?: SavingsWallet[];
}
