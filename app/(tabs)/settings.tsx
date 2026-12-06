import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Download, FileSpreadsheet, Plus, Target, Trash2, Upload } from 'lucide-react-native';
import {
  exportJsonBackup,
  exportTransactionsCsv,
  importJsonBackup,
} from '@/src/services/backup';
import {
  formatInr,
  getCurrentYearMonth,
  paiseToInputString,
  parseRupeesToPaise,
} from '@/src/services/format';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { PaymentMode } from '@/src/types/finance';

const MODES: PaymentMode[] = ['UPI', 'CARD', 'CASH'];

export default function SettingsScreen() {
  const router = useRouter();
  const {
    monthlyBudgetPaise,
    weeklyBudgetPaise,
    updateMonthlyBudget,
    updateWeeklyBudget,
    savingsGoals,
    categories,
    presets,
    addPreset,
    deletePreset,
    recurringBills,
    addRecurringBill,
    deleteRecurringBill,
    logRecurringBill,
    initialize,
  } = useFinanceStore();

  const [budgetText, setBudgetText] = useState(
    paiseToInputString(monthlyBudgetPaise)
  );
  const [weeklyBudgetText, setWeeklyBudgetText] = useState(
    paiseToInputString(weeklyBudgetPaise)
  );

  useEffect(() => {
    setBudgetText(paiseToInputString(monthlyBudgetPaise));
  }, [monthlyBudgetPaise]);

  useEffect(() => {
    setWeeklyBudgetText(paiseToInputString(weeklyBudgetPaise));
  }, [weeklyBudgetPaise]);

  // New Preset form state
  const [presetLabel, setPresetLabel] = useState('');
  const [presetAmount, setPresetAmount] = useState('');
  const [presetCatId, setPresetCatId] = useState(categories[0]?.id ?? 'food');
  const [presetMode, setPresetMode] = useState<PaymentMode>('UPI');

  // New Recurring Bill form state
  const [billTitle, setBillTitle] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDay, setBillDay] = useState('1');
  const [billCatId, setBillCatId] = useState('bills');
  const [billMode, setBillMode] = useState<PaymentMode>('UPI');

  const currentYm = getCurrentYearMonth();

  async function handleSaveBudget() {
    const cleaned = budgetText.replace(/[₹,\s]/g, '').trim();
    if (cleaned === '0') {
      await updateMonthlyBudget(0);
      Alert.alert('Budget Updated', 'Monthly budget limit disabled.');
      return;
    }
    const paise = parseRupeesToPaise(budgetText);
    if (!paise) {
      Alert.alert('Invalid Amount', 'Enter a valid rupee amount or 0 to disable.');
      return;
    }
    await updateMonthlyBudget(paise);
    Alert.alert('Budget Updated', `Monthly budget set to ${formatInr(paise)}.`);
  }

  async function handleSaveWeeklyBudget() {
    const cleaned = weeklyBudgetText.replace(/[₹,\s]/g, '').trim();
    if (cleaned === '0') {
      await updateWeeklyBudget(0);
      Alert.alert('Budget Updated', 'Weekly budget limit disabled.');
      return;
    }
    const paise = parseRupeesToPaise(weeklyBudgetText);
    if (!paise) {
      Alert.alert('Invalid Amount', 'Enter a valid rupee amount or 0 to disable.');
      return;
    }
    await updateWeeklyBudget(paise);
    Alert.alert('Budget Updated', `Weekly budget set to ${formatInr(paise)}.`);
  }

  async function handleCreatePreset() {
    const paise = parseRupeesToPaise(presetAmount);
    if (!presetLabel.trim() || !paise) {
      Alert.alert('Incomplete Preset', 'Enter both a label and a valid ₹ amount.');
      return;
    }
    await addPreset({
      label: presetLabel.trim(),
      amountPaise: paise,
      categoryId: presetCatId,
      paymentMode: presetMode,
    });
    setPresetLabel('');
    setPresetAmount('');
  }

  async function handleCreateBill() {
    const paise = parseRupeesToPaise(billAmount);
    const day = Number(billDay);
    if (!billTitle.trim() || !paise || !Number.isInteger(day) || day < 1 || day > 28) {
      Alert.alert(
        'Incomplete Bill',
        'Enter a title, valid ₹ amount, and due day between 1 and 28.'
      );
      return;
    }
    await addRecurringBill({
      title: billTitle.trim(),
      amountPaise: paise,
      categoryId: billCatId,
      paymentMode: billMode,
      dayOfMonth: day,
    });
    setBillTitle('');
    setBillAmount('');
    setBillDay('1');
  }

  async function handleExportCsv() {
    try {
      const count = await exportTransactionsCsv();
      if (count === 0) {
        Alert.alert('Export Complete', 'Exported an empty CSV header.');
      }
    } catch (err) {
      Alert.alert('Export Failed', err instanceof Error ? err.message : 'Unable to export CSV.');
    }
  }

  async function handleExportJson() {
    try {
      await exportJsonBackup();
    } catch (err) {
      Alert.alert('Backup Failed', err instanceof Error ? err.message : 'Unable to export backup.');
    }
  }

  function handleRestoreJson() {
    Alert.alert(
      'Restore Backup',
      'Restoring a backup replaces all current local transactions, presets, and bills. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Select File',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await importJsonBackup();
              if (!res.canceled) {
                await initialize();
                Alert.alert(
                  'Restore Complete',
                  `Restored ${res.transactionCount} transactions.`
                );
              }
            } catch (err) {
              Alert.alert(
                'Restore Failed',
                err instanceof Error ? err.message : 'Invalid backup file.'
              );
            }
          },
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Spending Budgets (Monthly & Weekly) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Spending Budgets</Text>
        <Text style={styles.helperText}>
          Monthly and weekly limits power your Safe Daily Limit and Pace bars. Set either to 0 to hide.
        </Text>

        <Text style={styles.budgetFieldLabel}>Monthly Budget</Text>
        <View style={styles.inlineRow}>
          <View style={styles.inputBox}>
            <Text style={styles.prefix}>₹</Text>
            <TextInput
              value={budgetText}
              onChangeText={setBudgetText}
              keyboardType="decimal-pad"
              style={[styles.input, typography.tabular]}
              placeholder="25000"
              placeholderTextColor={colors.neutralGray}
            />
          </View>
          <Pressable onPress={() => void handleSaveBudget()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Save</Text>
          </Pressable>
        </View>

        <Text style={styles.budgetFieldLabel}>Weekly Budget (Mon–Sun)</Text>
        <View style={styles.inlineRow}>
          <View style={styles.inputBox}>
            <Text style={styles.prefix}>₹</Text>
            <TextInput
              value={weeklyBudgetText}
              onChangeText={setWeeklyBudgetText}
              keyboardType="decimal-pad"
              style={[styles.input, typography.tabular]}
              placeholder="6000"
              placeholderTextColor={colors.neutralGray}
            />
          </View>
          <Pressable onPress={() => void handleSaveWeeklyBudget()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Save</Text>
          </Pressable>
        </View>
      </View>

      {/* Savings Goals Shortcut */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Savings Goals</Text>
        <Text style={styles.helperText}>
          Manage goals, priorities, and saved balances. Tip: Double-press the bottom Save button on the Track screen anytime to jump straight here.
        </Text>
        <Pressable
          onPress={() => router.push('/goals')}
          style={styles.actionRowBtn}
        >
          <Target size={18} color={colors.indigo} />
          <Text style={styles.actionRowText}>
            Open Savings Goals ({savingsGoals.length})
          </Text>
        </Pressable>
      </View>

      {/* Quick Presets */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>1-Tap Quick Presets</Text>
        {presets.map((p) => (
          <View key={p.id} style={styles.listItem}>
            <View style={styles.listInfo}>
              <Text style={styles.listTitle}>{p.label}</Text>
              <Text style={[styles.listSub, typography.tabular]}>
                {formatInr(p.amountPaise)} · {p.paymentMode}
              </Text>
            </View>
            <Pressable onPress={() => void deletePreset(p.id)} style={styles.deleteBtn}>
              <Trash2 size={16} color={colors.danger} />
            </Pressable>
          </View>
        ))}

        <View style={styles.subForm}>
          <Text style={styles.subFormTitle}>Add Preset</Text>
          <View style={styles.inlineRow}>
            <TextInput
              value={presetLabel}
              onChangeText={setPresetLabel}
              placeholder="Label (e.g. Coffee)"
              placeholderTextColor={colors.textMuted}
              style={[styles.fieldInput, { flex: 1.3 }]}
            />
            <TextInput
              value={presetAmount}
              onChangeText={setPresetAmount}
              placeholder="₹ Amount"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={[styles.fieldInput, { flex: 1 }, typography.tabular]}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.pillRow}>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setPresetCatId(c.id)}
                  style={[styles.smallPill, presetCatId === c.id && styles.smallPillActive]}
                >
                  <Text
                    style={[
                      styles.smallPillText,
                      presetCatId === c.id && styles.smallPillTextActive,
                    ]}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <View style={styles.inlineRow}>
            <View style={styles.pillRow}>
              {MODES.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPresetMode(m)}
                  style={[styles.smallPill, presetMode === m && styles.smallPillActive]}
                >
                  <Text
                    style={[
                      styles.smallPillText,
                      presetMode === m && styles.smallPillTextActive,
                    ]}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => void handleCreatePreset()} style={styles.addBtn}>
              <Plus size={15} color={colors.textOnDark} />
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Recurring Bills */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Recurring Monthly Bills</Text>
        <Text style={styles.helperText}>
          Due bills appear on your Track screen for 1-tap logging each month.
        </Text>
        {recurringBills.map((b) => {
          const isLogged = b.lastLoggedMonth === currentYm;
          return (
            <View key={b.id} style={styles.listItem}>
              <View style={styles.listInfo}>
                <Text style={styles.listTitle}>{b.title}</Text>
                <Text style={[styles.listSub, typography.tabular]}>
                  {formatInr(b.amountPaise)} · Day {b.dayOfMonth} ·{' '}
                  {isLogged ? 'Logged this month' : 'Pending'}
                </Text>
              </View>
              {!isLogged ? (
                <Pressable
                  onPress={() => void logRecurringBill(b)}
                  style={styles.logMiniBtn}
                >
                  <Text style={styles.logMiniText}>Log</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void deleteRecurringBill(b.id)}
                style={styles.deleteBtn}
              >
                <Trash2 size={16} color={colors.danger} />
              </Pressable>
            </View>
          );
        })}

        <View style={styles.subForm}>
          <Text style={styles.subFormTitle}>Add Recurring Bill</Text>
          <View style={styles.inlineRow}>
            <TextInput
              value={billTitle}
              onChangeText={setBillTitle}
              placeholder="Title (e.g. Wi-Fi)"
              placeholderTextColor={colors.textMuted}
              style={[styles.fieldInput, { flex: 1.5 }]}
            />
            <TextInput
              value={billAmount}
              onChangeText={setBillAmount}
              placeholder="₹ Amount"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={[styles.fieldInput, { flex: 1 }, typography.tabular]}
            />
            <TextInput
              value={billDay}
              onChangeText={setBillDay}
              placeholder="Day"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={2}
              style={[styles.fieldInput, { width: 58 }, typography.tabular]}
            />
          </View>
          <View style={styles.inlineRow}>
            <View style={styles.pillRow}>
              {MODES.map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setBillMode(m)}
                  style={[styles.smallPill, billMode === m && styles.smallPillActive]}
                >
                  <Text
                    style={[
                      styles.smallPillText,
                      billMode === m && styles.smallPillTextActive,
                    ]}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => void handleCreateBill()} style={styles.addBtn}>
              <Plus size={15} color={colors.textOnDark} />
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Data & Backup */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Offline Data & Backups</Text>
        <Text style={styles.helperText}>
          All records are stored locally on your device. Export anytime for Excel or backup.
        </Text>
        <Pressable onPress={() => void handleExportCsv()} style={styles.actionRowBtn}>
          <FileSpreadsheet size={18} color={colors.indigo} />
          <Text style={styles.actionRowText}>Export Expenses as CSV</Text>
        </Pressable>
        <Pressable onPress={() => void handleExportJson()} style={styles.actionRowBtn}>
          <Download size={18} color={colors.indigo} />
          <Text style={styles.actionRowText}>Export Full Backup (JSON)</Text>
        </Pressable>
        <Pressable onPress={handleRestoreJson} style={styles.actionRowBtn}>
          <Upload size={18} color={colors.indigo} />
          <Text style={styles.actionRowText}>Restore from JSON Backup</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl * 2,
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.indigo,
  },
  helperText: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  budgetFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    gap: 6,
  },
  prefix: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.indigo,
  },
  input: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.indigo,
    paddingVertical: 10,
  },
  primaryBtn: {
    backgroundColor: colors.indigo,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radii.md,
  },
  primaryBtnText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: spacing.sm,
  },
  listInfo: {
    flex: 1,
    gap: 2,
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  listSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  deleteBtn: {
    padding: 6,
  },
  logMiniBtn: {
    backgroundColor: colors.indigo,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  logMiniText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '600',
  },
  subForm: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  subFormTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  fieldInput: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.textPrimary,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallPillActive: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  smallPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  smallPillTextActive: {
    color: colors.indigo,
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.indigo,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  addBtnText: {
    color: colors.textOnDark,
    fontSize: 12,
    fontWeight: '600',
  },
  actionRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  actionRowText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.indigo,
  },
});
