import { create } from 'zustand';
import {
  addSavingsToGoalRecord,
  adjustSavingsWalletBalanceRecord,
  createPreset,
  createRecurringBill,
  createSavingsGoal,
  createSavingsWallet,
  deleteTransactionRecord,
  fetchCategories,
  fetchMonthlyBudgetPaise,
  fetchPeriodMetrics,
  fetchPresets,
  fetchRecurringBills,
  fetchSavingsGoals,
  fetchSavingsWallets,
  fetchTransactionsInRange,
  fetchWeeklyBudgetPaise,
  insertTransaction,
  markRecurringLogged,
  removePreset,
  removeRecurringBill,
  removeSavingsGoalRecord,
  removeSavingsWalletRecord,
  saveMonthlyBudgetPaise,
  saveWeeklyBudgetPaise,
  updateSavingsGoalRecord,
  updateSavingsWalletRecord,
  updateTransactionRecord,
} from '@/src/db/repositories';
import {
  getCurrentYearMonth,
  getMonthWindow,
  getTodayRangeMs,
  getWeekWindow,
} from '@/src/services/format';
import type {
  Category,
  CategoryBreakdownItem,
  NewSavingsGoalInput,
  NewSavingsWalletInput,
  NewTransactionInput,
  PaymentBreakdownItem,
  Preset,
  RecurringBill,
  SavingsGoal,
  SavingsWallet,
  Transaction,
} from '@/src/types/finance';

interface FinanceState {
  initialized: boolean;
  isBusy: boolean;
  selectedYearMonth: string;
  monthlyBudgetPaise: number;
  weeklyBudgetPaise: number;
  categories: Category[];
  presets: Preset[];
  recurringBills: RecurringBill[];
  savingsGoals: SavingsGoal[];
  savingsWallets: SavingsWallet[];
  todayPersonalPaise: number;
  weekPersonalPaise: number;
  monthPersonalPaise: number;
  monthReimbursablePaise: number;
  monthTransactions: Transaction[];
  categoryBreakdown: CategoryBreakdownItem[];
  paymentBreakdown: PaymentBreakdownItem[];

  initialize: () => Promise<void>;
  refreshPeriodData: (yearMonth?: string) => Promise<void>;
  setSelectedYearMonth: (yearMonth: string) => Promise<void>;
  addExpense: (input: NewTransactionInput) => Promise<void>;
  editExpense: (id: string, patch: Partial<NewTransactionInput>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  logPreset: (preset: Preset) => Promise<void>;
  addPreset: (input: Omit<Preset, 'id' | 'sortOrder'>) => Promise<void>;
  deletePreset: (id: string) => Promise<void>;
  addRecurringBill: (input: Omit<RecurringBill, 'id' | 'lastLoggedMonth'>) => Promise<void>;
  deleteRecurringBill: (id: string) => Promise<void>;
  logRecurringBill: (bill: RecurringBill) => Promise<void>;
  updateMonthlyBudget: (paise: number) => Promise<void>;
  updateWeeklyBudget: (paise: number) => Promise<void>;
  addSavingsGoal: (input: NewSavingsGoalInput) => Promise<SavingsGoal>;
  editSavingsGoal: (id: string, patch: Partial<NewSavingsGoalInput>) => Promise<void>;
  instaSaveToGoal: (id: string, deltaPaise: number) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  addSavingsWallet: (input: NewSavingsWalletInput) => Promise<SavingsWallet>;
  editSavingsWallet: (id: string, patch: Partial<NewSavingsWalletInput>) => Promise<void>;
  adjustSavingsWalletBalance: (id: string, deltaPaise: number) => Promise<void>;
  deleteSavingsWallet: (id: string) => Promise<void>;
}

export const useFinanceStore = create<FinanceState>((set, get) => ({
  initialized: false,
  isBusy: false,
  selectedYearMonth: getCurrentYearMonth(),
  monthlyBudgetPaise: 2500000,
  weeklyBudgetPaise: 600000,
  categories: [],
  presets: [],
  recurringBills: [],
  savingsGoals: [],
  savingsWallets: [],
  todayPersonalPaise: 0,
  weekPersonalPaise: 0,
  monthPersonalPaise: 0,
  monthReimbursablePaise: 0,
  monthTransactions: [],
  categoryBreakdown: [],
  paymentBreakdown: [],

  initialize: async () => {
    set({ isBusy: true });
    try {
      const [
        categories,
        presets,
        recurringBills,
        monthlyBudgetPaise,
        weeklyBudgetPaise,
        savingsGoals,
        savingsWallets,
      ] = await Promise.all([
        fetchCategories(),
        fetchPresets(),
        fetchRecurringBills(),
        fetchMonthlyBudgetPaise(),
        fetchWeeklyBudgetPaise(),
        fetchSavingsGoals(),
        fetchSavingsWallets(),
      ]);

      set({
        categories,
        presets,
        recurringBills,
        monthlyBudgetPaise,
        weeklyBudgetPaise,
        savingsGoals,
        savingsWallets,
      });

      await get().refreshPeriodData(get().selectedYearMonth);
      set({ initialized: true });
    } finally {
      set({ isBusy: false });
    }
  },

  refreshPeriodData: async (yearMonth?: string) => {
    const targetYm = yearMonth ?? get().selectedYearMonth;
    const today = getTodayRangeMs();
    const week = getWeekWindow();
    const month = getMonthWindow(targetYm);

    const [metrics, monthTransactions] = await Promise.all([
      fetchPeriodMetrics(
        today.startMs,
        today.endMs,
        week.startMs,
        week.endMs,
        month.startMs,
        month.endMs
      ),
      fetchTransactionsInRange(month.startMs, month.endMs),
    ]);

    set({
      selectedYearMonth: targetYm,
      todayPersonalPaise: metrics.todayPersonalPaise,
      weekPersonalPaise: metrics.weekPersonalPaise,
      monthPersonalPaise: metrics.monthPersonalPaise,
      monthReimbursablePaise: metrics.monthReimbursablePaise,
      categoryBreakdown: metrics.categoryBreakdown,
      paymentBreakdown: metrics.paymentBreakdown,
      monthTransactions,
    });
  },

  setSelectedYearMonth: async (yearMonth: string) => {
    await get().refreshPeriodData(yearMonth);
  },

  addExpense: async (input: NewTransactionInput) => {
    await insertTransaction(input);
    await get().refreshPeriodData();
  },

  editExpense: async (id: string, patch: Partial<NewTransactionInput>) => {
    await updateTransactionRecord(id, patch);
    await get().refreshPeriodData();
  },

  deleteExpense: async (id: string) => {
    await deleteTransactionRecord(id);
    await get().refreshPeriodData();
  },

  logPreset: async (preset: Preset) => {
    await insertTransaction({
      amountPaise: preset.amountPaise,
      categoryId: preset.categoryId,
      paymentMode: preset.paymentMode,
      note: preset.label,
      isReimbursable: false,
    });
    await get().refreshPeriodData();
  },

  addPreset: async (input) => {
    const created = await createPreset(input);
    set((state) => ({ presets: [...state.presets, created] }));
  },

  deletePreset: async (id: string) => {
    await removePreset(id);
    set((state) => ({ presets: state.presets.filter((p) => p.id !== id) }));
  },

  addRecurringBill: async (input) => {
    const created = await createRecurringBill(input);
    set((state) => ({
      recurringBills: [...state.recurringBills, created].sort(
        (a, b) => a.dayOfMonth - b.dayOfMonth
      ),
    }));
  },

  deleteRecurringBill: async (id: string) => {
    await removeRecurringBill(id);
    set((state) => ({
      recurringBills: state.recurringBills.filter((b) => b.id !== id),
    }));
  },

  logRecurringBill: async (bill: RecurringBill) => {
    const currentYm = getCurrentYearMonth();
    await insertTransaction({
      amountPaise: bill.amountPaise,
      categoryId: bill.categoryId,
      paymentMode: bill.paymentMode,
      note: bill.title,
      isReimbursable: false,
    });
    await markRecurringLogged(bill.id, currentYm);
    set((state) => ({
      recurringBills: state.recurringBills.map((b) =>
        b.id === bill.id ? { ...b, lastLoggedMonth: currentYm } : b
      ),
    }));
    await get().refreshPeriodData();
  },

  updateMonthlyBudget: async (paise: number) => {
    await saveMonthlyBudgetPaise(paise);
    set({ monthlyBudgetPaise: Math.max(0, Math.round(paise)) });
  },

  updateWeeklyBudget: async (paise: number) => {
    await saveWeeklyBudgetPaise(paise);
    set({ weeklyBudgetPaise: Math.max(0, Math.round(paise)) });
  },

  addSavingsGoal: async (input: NewSavingsGoalInput) => {
    await createSavingsGoal(input);
    const goals = await fetchSavingsGoals();
    set({ savingsGoals: goals });
    const created = goals.find((g) => g.name === input.name.trim()) ?? goals[0];
    return created;
  },

  editSavingsGoal: async (id: string, patch: Partial<NewSavingsGoalInput>) => {
    await updateSavingsGoalRecord(id, patch);
    const goals = await fetchSavingsGoals();
    set({ savingsGoals: goals });
  },

  instaSaveToGoal: async (id: string, deltaPaise: number) => {
    await addSavingsToGoalRecord(id, deltaPaise);
    const goals = await fetchSavingsGoals();
    set({ savingsGoals: goals });
  },

  deleteSavingsGoal: async (id: string) => {
    await removeSavingsGoalRecord(id);
    set((state) => ({
      savingsGoals: state.savingsGoals.filter((g) => g.id !== id),
    }));
  },

  addSavingsWallet: async (input: NewSavingsWalletInput) => {
    const created = await createSavingsWallet(input);
    const wallets = await fetchSavingsWallets();
    set({ savingsWallets: wallets });
    return created;
  },

  editSavingsWallet: async (id: string, patch: Partial<NewSavingsWalletInput>) => {
    await updateSavingsWalletRecord(id, patch);
    const wallets = await fetchSavingsWallets();
    set({ savingsWallets: wallets });
  },

  adjustSavingsWalletBalance: async (id: string, deltaPaise: number) => {
    await adjustSavingsWalletBalanceRecord(id, deltaPaise);
    const wallets = await fetchSavingsWallets();
    set({ savingsWallets: wallets });
  },

  deleteSavingsWallet: async (id: string) => {
    await removeSavingsWalletRecord(id);
    set((state) => ({
      savingsWallets: state.savingsWallets.filter((w) => w.id !== id),
    }));
  },
}));
