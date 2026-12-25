import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Edit3,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react-native';
import {
  formatDateGroupLabel,
  formatInr,
  paiseToInputString,
  parseRupeesToPaise,
} from '@/src/services/format';
import {
  computePriorityGoalCoverage,
  type GoalCoverageStatus,
} from '@/src/services/goalAllocation';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { GoalPriority, SavingsWallet } from '@/src/types/finance';

type AdjustMode = 'deposit' | 'withdraw';

const QUICK_DEPOSIT_AMOUNTS = [50000, 100000, 200000]; // ₹500, ₹1,000, ₹2,000

const PRIORITY_STYLE: Record<
  GoalPriority,
  { label: string; bg: string; text: string }
> = {
  high: { label: 'HIGH', bg: colors.dangerSoft, text: colors.danger },
  medium: { label: 'MEDIUM', bg: colors.salviaSoft, text: colors.indigo },
  low: { label: 'LOW', bg: colors.surfaceMuted, text: colors.textSecondary },
};

const COVERAGE_STYLE: Record<
  GoalCoverageStatus,
  { label: string; bg: string; text: string; bar: string }
> = {
  satisfied: {
    label: 'Can Satisfy',
    bg: colors.successSoft,
    text: colors.success,
    bar: colors.success,
  },
  partial: {
    label: 'Partial',
    bg: colors.warningSoft,
    text: colors.warning,
    bar: colors.warning,
  },
  unfunded: {
    label: 'Waiting',
    bg: colors.surfaceMuted,
    text: colors.textMuted,
    bar: colors.neutralGray,
  },
  completed: {
    label: 'Already Funded',
    bg: colors.salviaSoft,
    text: colors.indigo,
    bar: colors.indigo,
  },
};

export default function SavingsScreen() {
  const router = useRouter();
  const {
    savingsWallets,
    savingsGoals,
    addSavingsWallet,
    editSavingsWallet,
    adjustSavingsWalletBalance,
    deleteSavingsWallet,
  } = useFinanceStore();

  const [showForm, setShowForm] = useState(false);
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [savedText, setSavedText] = useState('');

  const [activeAdjust, setActiveAdjust] = useState<{
    walletId: string;
    mode: AdjustMode;
  } | null>(null);
  const [adjustAmountText, setAdjustAmountText] = useState('');

  const totalSavedPaise = useMemo(
    () => savingsWallets.reduce((sum, w) => sum + w.savedAmountPaise, 0),
    [savingsWallets]
  );

  const goalCoverage = useMemo(
    () => computePriorityGoalCoverage(savingsGoals, totalSavedPaise),
    [savingsGoals, totalSavedPaise]
  );

  function resetForm() {
    setShowForm(false);
    setEditingWalletId(null);
    setName('');
    setDescription('');
    setSavedText('');
  }

  function startEdit(wallet: SavingsWallet) {
    setEditingWalletId(wallet.id);
    setName(wallet.name);
    setDescription(wallet.description);
    setSavedText(
      wallet.savedAmountPaise > 0 ? paiseToInputString(wallet.savedAmountPaise) : '0'
    );
    setShowForm(true);
  }

  async function handleSaveForm() {
    if (!name.trim()) {
      Alert.alert('Missing Name', 'Enter a name for this savings wallet or account.');
      return;
    }

    let savedPaise = 0;
    const cleaned = savedText.replace(/[₹,\s]/g, '').trim();
    if (cleaned && cleaned !== '0') {
      const parsed = parseRupeesToPaise(cleaned);
      if (!parsed) {
        Alert.alert('Invalid Amount', 'Enter a valid ₹ amount or 0.');
        return;
      }
      savedPaise = parsed;
    }

    if (editingWalletId) {
      await editSavingsWallet(editingWalletId, {
        name: name.trim(),
        description: description.trim(),
        savedAmountPaise: savedPaise,
      });
    } else {
      await addSavingsWallet({
        name: name.trim(),
        description: description.trim(),
        savedAmountPaise: savedPaise,
      });
    }

    resetForm();
  }

  function confirmDelete(wallet: SavingsWallet) {
    Alert.alert(
      'Delete Savings Entry',
      `Remove "${wallet.name}" from your wallet savings?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deleteSavingsWallet(wallet.id),
        },
      ]
    );
  }

  async function commitAdjustment(walletId: string, mode: AdjustMode, paise: number) {
    const delta = mode === 'deposit' ? paise : -paise;
    await adjustSavingsWalletBalance(walletId, delta);
    setActiveAdjust(null);
    setAdjustAmountText('');
  }

  async function handleAdjustSubmit() {
    if (!activeAdjust) return;
    const paise = parseRupeesToPaise(adjustAmountText);
    if (!paise) {
      Alert.alert('Invalid Amount', 'Enter a valid ₹ amount greater than 0.');
      return;
    }
    await commitAdjustment(activeAdjust.walletId, activeAdjust.mode, paise);
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroEyebrow}>SAVED TILL NOW</Text>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>NO LIMIT</Text>
            </View>
          </View>
          <Text style={[styles.heroAmount, typography.tabular]}>
            {formatInr(totalSavedPaise)}
          </Text>
          <Text style={styles.heroSubtitle}>
            Secondary e-wallet &amp; UPI reserves kept separate from daily spending across{' '}
            {savingsWallets.length} {savingsWallets.length === 1 ? 'account' : 'accounts'}.
          </Text>
        </View>

        {!showForm ? (
          <Pressable
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
            style={styles.newBtn}
          >
            <Plus size={17} color={colors.textOnDark} />
            <Text style={styles.newBtnText}>Add Savings Wallet</Text>
          </Pressable>
        ) : (
          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>
                {editingWalletId ? 'Edit Savings Wallet' : 'New Savings Wallet'}
              </Text>
              <Pressable onPress={resetForm} style={styles.iconBtn}>
                <X size={18} color={colors.indigo} />
              </Pressable>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Jupiter UPI Reserve"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={48}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="e.g. Transferred via GPay to restrict daily spending"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={140}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Amount Saved Till Now (₹)</Text>
              <TextInput
                value={savedText}
                onChangeText={setSavedText}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={[styles.input, typography.tabular]}
              />
            </View>

            <Pressable
              onPress={() => void handleSaveForm()}
              style={styles.saveFormBtn}
            >
              <Check size={16} color={colors.textOnDark} />
              <Text style={styles.saveFormBtnText}>
                {editingWalletId ? 'Update Saving' : 'Save Wallet'}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.listSection}>
          {savingsWallets.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No wallet savings added yet</Text>
              <Text style={styles.emptyBody}>
                Add your secondary UPI app (such as Jupiter) to track every transfer you park away from your main bank account.
              </Text>
            </View>
          ) : (
            savingsWallets.map((wallet) => {
              const isAdjusting = activeAdjust?.walletId === wallet.id;
              const adjustMode = isAdjusting ? activeAdjust.mode : null;

              return (
                <View key={wallet.id} style={styles.walletCard}>
                  <View style={styles.walletHeader}>
                    <View style={styles.walletTitleRow}>
                      <Text style={styles.walletName}>{wallet.name}</Text>
                      <View style={styles.savingTag}>
                        <Text style={styles.savingTagText}>SAVING</Text>
                      </View>
                    </View>
                    <View style={styles.walletIcons}>
                      <Pressable
                        onPress={() => startEdit(wallet)}
                        style={styles.iconBtn}
                      >
                        <Edit3 size={15} color={colors.indigo} />
                      </Pressable>
                      <Pressable
                        onPress={() => confirmDelete(wallet)}
                        style={styles.iconBtn}
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>

                  {wallet.description ? (
                    <Text style={styles.walletDesc}>{wallet.description}</Text>
                  ) : null}

                  <View style={styles.balanceBlock}>
                    <View>
                      <Text style={styles.balanceLabel}>SAVED TILL NOW</Text>
                      <Text style={[styles.balanceValue, typography.tabular]}>
                        {formatInr(wallet.savedAmountPaise)}
                      </Text>
                    </View>
                    <Text style={styles.updatedText}>
                      Updated {formatDateGroupLabel(wallet.updatedAt)}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => {
                        if (isAdjusting && adjustMode === 'deposit') {
                          setActiveAdjust(null);
                        } else {
                          setActiveAdjust({ walletId: wallet.id, mode: 'deposit' });
                          setAdjustAmountText('');
                        }
                      }}
                      style={[
                        styles.adjustToggleBtn,
                        adjustMode === 'deposit' && styles.adjustToggleActive,
                      ]}
                    >
                      <ArrowDownLeft
                        size={15}
                        color={
                          adjustMode === 'deposit' ? colors.textOnDark : colors.indigo
                        }
                      />
                      <Text
                        style={[
                          styles.adjustToggleText,
                          adjustMode === 'deposit' && styles.adjustToggleTextActive,
                        ]}
                      >
                        Add Deposit
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        if (isAdjusting && adjustMode === 'withdraw') {
                          setActiveAdjust(null);
                        } else {
                          setActiveAdjust({ walletId: wallet.id, mode: 'withdraw' });
                          setAdjustAmountText('');
                        }
                      }}
                      style={[
                        styles.adjustToggleBtn,
                        adjustMode === 'withdraw' && styles.adjustToggleActive,
                      ]}
                    >
                      <ArrowUpRight
                        size={15}
                        color={
                          adjustMode === 'withdraw'
                            ? colors.textOnDark
                            : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.adjustToggleText,
                          adjustMode === 'withdraw' && styles.adjustToggleTextActive,
                        ]}
                      >
                        Withdraw
                      </Text>
                    </Pressable>
                  </View>

                  {isAdjusting && adjustMode ? (
                    <View style={styles.adjustBox}>
                      <View style={styles.adjustInputRow}>
                        <Text style={styles.adjustPrefix}>₹</Text>
                        <TextInput
                          value={adjustAmountText}
                          onChangeText={setAdjustAmountText}
                          placeholder={
                            adjustMode === 'deposit'
                              ? 'Amount transferred in'
                              : 'Amount withdrawn'
                          }
                          placeholderTextColor={colors.textMuted}
                          keyboardType="decimal-pad"
                          autoFocus
                          returnKeyType="done"
                          onSubmitEditing={() => void handleAdjustSubmit()}
                          style={[styles.adjustInput, typography.tabular]}
                        />
                        <Pressable
                          onPress={() => void handleAdjustSubmit()}
                          style={styles.adjustCommitBtn}
                        >
                          <Text style={styles.adjustCommitText}>
                            {adjustMode === 'deposit' ? 'Add' : 'Deduct'}
                          </Text>
                        </Pressable>
                      </View>

                      {adjustMode === 'deposit' ? (
                        <View style={styles.quickChipRow}>
                          {QUICK_DEPOSIT_AMOUNTS.map((paise) => (
                            <Pressable
                              key={paise}
                              onPress={() =>
                                void commitAdjustment(wallet.id, 'deposit', paise)
                              }
                              style={styles.quickChip}
                            >
                              <Text style={[styles.quickChipText, typography.tabular]}>
                                +{formatInr(paise)}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.coverageCard}>
          <View style={styles.coverageHeader}>
            <View style={styles.coverageTitleRow}>
              <Target size={16} color={colors.indigo} />
              <Text style={styles.coverageTitle}>Goals Satisfied by Wallet</Text>
            </View>
            <Pressable onPress={() => router.push('/goals')}>
              <Text style={styles.manageGoalsLink}>Manage Goals</Text>
            </Pressable>
          </View>

          {goalCoverage.items.length === 0 ? (
            <Text style={styles.coverageEmptyText}>
              No savings goals created yet. Add goals with priorities to see which ones your wallet balance can satisfy.
            </Text>
          ) : (
            <>
              <View style={styles.coverageSummaryBox}>
                <Text style={[styles.coverageSummaryText, typography.tabular]}>
                  {goalCoverage.activeGoalsCount === 0
                    ? 'All existing goals are already fully funded.'
                    : `${goalCoverage.satisfiedCount} of ${goalCoverage.activeGoalsCount} active ${
                        goalCoverage.activeGoalsCount === 1 ? 'goal' : 'goals'
                      } can be satisfied in priority order (High to Low).`}
                </Text>
                {goalCoverage.unallocatedWalletPaise > 0 &&
                goalCoverage.activeGoalsCount > 0 ? (
                  <Text style={[styles.surplusText, typography.tabular]}>
                    Surplus remaining: {formatInr(goalCoverage.unallocatedWalletPaise)}
                  </Text>
                ) : null}
              </View>

              <View style={styles.coverageList}>
                {goalCoverage.items.map((item) => {
                  const priorityBadge = PRIORITY_STYLE[item.goal.priority];
                  const statusBadge = COVERAGE_STYLE[item.status];
                  const coveragePct =
                    item.status === 'completed' || item.status === 'satisfied'
                      ? 100
                      : item.neededPaise > 0
                        ? Math.round((item.coveredPaise / item.neededPaise) * 100)
                        : 0;

                  let detailText = 'Goal target already reached';
                  if (item.status === 'satisfied') {
                    detailText = `Needs ${formatInr(item.neededPaise)} · Covered in full`;
                  } else if (item.status === 'partial') {
                    detailText = `Covered ${formatInr(item.coveredPaise)} of ${formatInr(
                      item.neededPaise
                    )} · ${formatInr(item.shortfallPaise)} short`;
                  } else if (item.status === 'unfunded') {
                    detailText = `Needs ${formatInr(
                      item.neededPaise
                    )} · Waiting for higher priority`;
                  }

                  return (
                    <View key={item.goal.id} style={styles.coverageItem}>
                      <View style={styles.coverageItemTop}>
                        <View style={styles.coverageNameGroup}>
                          <View
                            style={[
                              styles.priorityPill,
                              { backgroundColor: priorityBadge.bg },
                            ]}
                          >
                            <Text
                              style={[
                                styles.priorityPillText,
                                { color: priorityBadge.text },
                              ]}
                            >
                              {priorityBadge.label}
                            </Text>
                          </View>
                          <Text style={styles.coverageGoalName} numberOfLines={1}>
                            {item.goal.name}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: statusBadge.bg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusPillText,
                              { color: statusBadge.text },
                            ]}
                          >
                            {statusBadge.label}
                          </Text>
                        </View>
                      </View>

                      <Text style={[styles.coverageDetail, typography.tabular]}>
                        {detailText}
                      </Text>

                      <View style={styles.coverageTrack}>
                        <View
                          style={[
                            styles.coverageFill,
                            {
                              width: `${coveragePct}%`,
                              backgroundColor: statusBadge.bar,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  heroCard: {
    backgroundColor: colors.indigo,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroEyebrow: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  heroBadge: {
    backgroundColor: colors.indigoMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(151, 172, 200, 0.35)',
  },
  heroBadgeText: {
    color: colors.textOnDarkMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroAmount: {
    color: colors.textOnDark,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    color: colors.textOnDarkMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingVertical: 13,
  },
  newBtnText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.indigo,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.textPrimary,
  },
  saveFormBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingVertical: 12,
  },
  saveFormBtnText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },
  listSection: {
    gap: spacing.md,
  },
  walletCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  walletTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.indigo,
    flexShrink: 1,
  },
  savingTag: {
    backgroundColor: colors.salviaSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  savingTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.indigo,
    letterSpacing: 0.5,
  },
  walletIcons: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  balanceBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    backgroundColor: colors.canvas,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  balanceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.indigo,
  },
  updatedText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  adjustToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adjustToggleActive: {
    backgroundColor: colors.indigo,
    borderColor: colors.indigo,
  },
  adjustToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.indigo,
  },
  adjustToggleTextActive: {
    color: colors.textOnDark,
  },
  adjustBox: {
    gap: spacing.sm,
    paddingTop: 2,
  },
  adjustInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    gap: 6,
  },
  adjustPrefix: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.indigo,
  },
  adjustInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.indigo,
    paddingVertical: 6,
  },
  adjustCommitBtn: {
    backgroundColor: colors.indigo,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  adjustCommitText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
  },
  quickChipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.salviaSoft,
    borderWidth: 1,
    borderColor: colors.salvia,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.indigo,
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
    fontWeight: '700',
    color: colors.indigo,
  },
  emptyBody: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  coverageCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  coverageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coverageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  coverageTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.indigo,
  },
  manageGoalsLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.indigo,
    textDecorationLine: 'underline',
  },
  coverageEmptyText: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
  },
  coverageSummaryBox: {
    backgroundColor: colors.salviaSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.salvia,
    padding: spacing.md,
    gap: 4,
  },
  coverageSummaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.indigo,
    lineHeight: 18,
  },
  surplusText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  coverageList: {
    gap: spacing.sm,
  },
  coverageItem: {
    backgroundColor: colors.canvas,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  coverageItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  coverageNameGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityPillText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  coverageGoalName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.indigo,
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  coverageDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  coverageTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  coverageFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
