import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarClock, PiggyBank, Zap } from 'lucide-react-native';
import { EditTransactionModal } from '@/src/components/EditTransactionModal';
import { InstaSaveModal } from '@/src/components/InstaSaveModal';
import { QuickEntryCard } from '@/src/components/QuickEntryCard';
import { SummaryHeader } from '@/src/components/SummaryHeader';
import { TransactionRow } from '@/src/components/TransactionRow';
import {
  formatDateGroupLabel,
  formatInr,
  getCurrentYearMonth,
} from '@/src/services/format';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { Transaction } from '@/src/types/finance';

interface DayGroup {
  label: string;
  totalPaise: number;
  items: Transaction[];
}

export default function TrackScreen() {
  const router = useRouter();
  const {
    categories,
    presets,
    recurringBills,
    savingsGoals,
    todayPersonalPaise,
    weekPersonalPaise,
    monthPersonalPaise,
    monthReimbursablePaise,
    weeklyBudgetPaise,
    monthlyBudgetPaise,
    selectedYearMonth,
    monthTransactions,
    addExpense,
    editExpense,
    deleteExpense,
    logPreset,
    logRecurringBill,
    instaSaveToGoal,
  } = useFinanceStore();

  const [editingTxn, setEditingTxn] = useState<Transaction | null>(null);
  const [instaSaveOpen, setInstaSaveOpen] = useState(false);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  function handleSaveButtonPress() {
    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
      router.push('/goals');
      return;
    }

    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      setInstaSaveOpen(true);
    }, 260);
  }

  const totalGoalSavedPaise = useMemo(
    () => savingsGoals.reduce((sum, g) => sum + g.savedAmountPaise, 0),
    [savingsGoals]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const currentYm = getCurrentYearMonth();
  const todayDay = new Date().getDate();

  const dueBills = useMemo(() => {
    return recurringBills.filter(
      (bill) => bill.lastLoggedMonth !== currentYm && todayDay >= bill.dayOfMonth
    );
  }, [recurringBills, currentYm, todayDay]);

  const groupedFeed = useMemo<DayGroup[]>(() => {
    const groups = new Map<string, DayGroup>();
    for (const txn of monthTransactions) {
      const label = formatDateGroupLabel(txn.createdAt);
      const existing = groups.get(label);
      const personalContribution = txn.isReimbursable ? 0 : txn.amountPaise;
      if (existing) {
        existing.items.push(txn);
        existing.totalPaise += personalContribution;
      } else {
        groups.set(label, {
          label,
          totalPaise: personalContribution,
          items: [txn],
        });
      }
    }
    return Array.from(groups.values());
  }, [monthTransactions]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SummaryHeader
          todayPaise={todayPersonalPaise}
          weekPaise={weekPersonalPaise}
          monthPaise={monthPersonalPaise}
          reimbursablePaise={monthReimbursablePaise}
          weeklyBudgetPaise={weeklyBudgetPaise}
          monthlyBudgetPaise={monthlyBudgetPaise}
          selectedYearMonth={selectedYearMonth}
        />

        {dueBills.length > 0 ? (
          <View style={styles.dueSection}>
            <View style={styles.sectionHeaderRow}>
              <CalendarClock size={15} color={colors.indigo} />
              <Text style={styles.sectionTitle}>Due Recurring Bills</Text>
            </View>
            {dueBills.map((bill) => (
              <View key={bill.id} style={styles.dueCard}>
                <View style={styles.dueInfo}>
                  <Text style={styles.dueTitle}>{bill.title}</Text>
                  <Text style={[styles.dueMeta, typography.tabular]}>
                    {formatInr(bill.amountPaise)} · {bill.paymentMode} · Day {bill.dayOfMonth}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void logRecurringBill(bill)}
                  style={({ pressed }) => [
                    styles.dueLogBtn,
                    pressed && styles.pressedOpacity,
                  ]}
                >
                  <Text style={styles.dueLogText}>Log Now</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}

        <QuickEntryCard categories={categories} onSubmit={addExpense} />

        {presets.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Zap size={14} color={colors.textSecondary} />
              <Text style={styles.sectionTitle}>Quick Log Presets</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetRow}
            >
              {presets.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => void logPreset(preset)}
                  style={({ pressed }) => [
                    styles.presetChip,
                    pressed && styles.presetChipPressed,
                  ]}
                >
                  <Text style={styles.presetLabel}>{preset.label}</Text>
                  <Text style={[styles.presetAmount, typography.tabular]}>
                    {formatInr(preset.amountPaise)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {groupedFeed.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No expenses recorded yet</Text>
              <Text style={styles.emptyBody}>
                Enter an amount above or tap a quick preset to log your first spend.
              </Text>
            </View>
          ) : (
            groupedFeed.map((group) => (
              <View key={group.label} style={styles.dayGroup}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayLabel}>{group.label}</Text>
                  <Text style={[styles.dayTotal, typography.tabular]}>
                    {formatInr(group.totalPaise)}
                  </Text>
                </View>
                <View style={styles.dayItems}>
                  {group.items.map((txn) => (
                    <TransactionRow
                      key={txn.id}
                      transaction={txn}
                      category={categoryMap.get(txn.categoryId)}
                      onPress={setEditingTxn}
                    />
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomSaveDock}>
        <Pressable
          onPress={handleSaveButtonPress}
          style={({ pressed }) => [
            styles.bottomSaveButton,
            pressed && styles.bottomSaveButtonPressed,
          ]}
        >
          <View style={styles.bottomSaveLeft}>
            <PiggyBank size={18} color={colors.textOnDark} strokeWidth={2} />
            <Text style={styles.bottomSaveTitle}>Save</Text>
            <Text style={styles.bottomSaveHint}>Tap: Quick Save · 2x: Goals</Text>
          </View>
          <Text style={[styles.bottomSaveTotal, typography.tabular]}>
            {formatInr(totalGoalSavedPaise)}
          </Text>
        </Pressable>
      </View>

      <InstaSaveModal
        visible={instaSaveOpen}
        goals={savingsGoals}
        onClose={() => setInstaSaveOpen(false)}
        onInstaSave={instaSaveToGoal}
        onOpenFullGoals={() => router.push('/goals')}
      />

      <EditTransactionModal
        transaction={editingTxn}
        categories={categories}
        onClose={() => setEditingTxn(null)}
        onSave={editExpense}
        onDelete={deleteExpense}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 96,
    gap: spacing.lg,
  },
  bottomSaveDock: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.md,
  },
  bottomSaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.indigo,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.salvia,
    shadowColor: colors.indigo,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  bottomSaveButtonPressed: {
    opacity: 0.9,
  },
  bottomSaveLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bottomSaveTitle: {
    color: colors.textOnDark,
    fontSize: 15,
    fontWeight: '700',
  },
  bottomSaveHint: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  bottomSaveTotal: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '700',
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  dueSection: {
    gap: spacing.sm,
  },
  dueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.salviaSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.salvia,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  dueInfo: {
    flex: 1,
    gap: 2,
  },
  dueTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.indigo,
  },
  dueMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  dueLogBtn: {
    backgroundColor: colors.indigo,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  dueLogText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '600',
  },
  pressedOpacity: {
    opacity: 0.85,
  },
  presetRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  presetChipPressed: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  presetLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  presetAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.indigo,
  },
  dayGroup: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  dayLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.indigo,
  },
  dayTotal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dayItems: {
    gap: spacing.sm,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.indigo,
  },
  emptyBody: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
});
