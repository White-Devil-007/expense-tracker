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
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react-native';
import {
  formatInr,
  paiseToInputString,
  parseRupeesToPaise,
} from '@/src/services/format';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { GoalPriority, SavingsGoal } from '@/src/types/finance';

const PRIORITIES: GoalPriority[] = ['high', 'medium', 'low'];

const PRIORITY_BADGE: Record<
  GoalPriority,
  { label: string; bg: string; text: string }
> = {
  high: { label: 'High', bg: colors.dangerSoft, text: colors.danger },
  medium: { label: 'Medium', bg: colors.salviaSoft, text: colors.indigo },
  low: { label: 'Low', bg: colors.surfaceMuted, text: colors.textSecondary },
};

export default function GoalsScreen() {
  const {
    savingsGoals,
    addSavingsGoal,
    editSavingsGoal,
    instaSaveToGoal,
    deleteSavingsGoal,
  } = useFinanceStore();

  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetText, setTargetText] = useState('');
  const [savedText, setSavedText] = useState('');
  const [priority, setPriority] = useState<GoalPriority>('medium');
  const [showForm, setShowForm] = useState(false);

  const [quickAddGoalId, setQuickAddGoalId] = useState<string | null>(null);
  const [quickAddText, setQuickAddText] = useState('');

  const totals = useMemo(() => {
    let saved = 0;
    let target = 0;
    for (const g of savingsGoals) {
      saved += g.savedAmountPaise;
      target += g.targetAmountPaise;
    }
    return { saved, target };
  }, [savingsGoals]);

  function resetForm() {
    setEditingGoalId(null);
    setName('');
    setDescription('');
    setTargetText('');
    setSavedText('');
    setPriority('medium');
    setShowForm(false);
  }

  function startEdit(goal: SavingsGoal) {
    setEditingGoalId(goal.id);
    setName(goal.name);
    setDescription(goal.description);
    setTargetText(paiseToInputString(goal.targetAmountPaise));
    setSavedText(
      goal.savedAmountPaise > 0 ? paiseToInputString(goal.savedAmountPaise) : '0'
    );
    setPriority(goal.priority);
    setShowForm(true);
  }

  async function handleSaveGoalForm() {
    const targetPaise = parseRupeesToPaise(targetText);
    if (!name.trim() || !targetPaise) {
      Alert.alert(
        'Incomplete Goal',
        'Provide a goal name and a target amount greater than ₹0.'
      );
      return;
    }

    let savedPaise = 0;
    const cleanedSaved = savedText.replace(/[₹,\s]/g, '').trim();
    if (cleanedSaved && cleanedSaved !== '0') {
      const parsed = parseRupeesToPaise(cleanedSaved);
      if (!parsed) {
        Alert.alert('Invalid Saved Amount', 'Enter a valid saved amount or 0.');
        return;
      }
      savedPaise = parsed;
    }

    if (editingGoalId) {
      await editSavingsGoal(editingGoalId, {
        name: name.trim(),
        description: description.trim(),
        targetAmountPaise: targetPaise,
        savedAmountPaise: savedPaise,
        priority,
      });
    } else {
      await addSavingsGoal({
        name: name.trim(),
        description: description.trim(),
        targetAmountPaise: targetPaise,
        savedAmountPaise: savedPaise,
        priority,
      });
    }

    resetForm();
  }

  function confirmDelete(goal: SavingsGoal) {
    Alert.alert(
      'Delete Savings Goal',
      `Remove "${goal.name}" permanently?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deleteSavingsGoal(goal.id),
        },
      ]
    );
  }

  async function handleInlineAdd(goalId: string) {
    const paise = parseRupeesToPaise(quickAddText);
    if (!paise) {
      Alert.alert('Invalid Amount', 'Enter a valid ₹ amount greater than 0.');
      return;
    }
    await instaSaveToGoal(goalId, paise);
    setQuickAddGoalId(null);
    setQuickAddText('');
  }

  const overallPct =
    totals.target > 0
      ? Math.min(100, Math.round((totals.saved / totals.target) * 100))
      : 0;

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
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroEyebrow}>TOTAL SAVED IN GOALS</Text>
              <Text style={[styles.heroAmount, typography.tabular]}>
                {formatInr(totals.saved)}
              </Text>
            </View>
            <View style={styles.heroRight}>
              <Text style={styles.heroEyebrowRight}>TOTAL TARGET</Text>
              <Text style={[styles.heroTarget, typography.tabular]}>
                {formatInr(totals.target)}
              </Text>
            </View>
          </View>
          <View style={styles.heroTrack}>
            <View style={[styles.heroFill, { width: `${overallPct}%` }]} />
          </View>
          <Text style={styles.heroSub}>
            {savingsGoals.length} active {savingsGoals.length === 1 ? 'goal' : 'goals'} · {overallPct}% funded
          </Text>
        </View>

        {!showForm ? (
          <Pressable
            onPress={() => {
              resetForm();
              setShowForm(true);
            }}
            style={styles.newGoalBtn}
          >
            <Plus size={17} color={colors.textOnDark} />
            <Text style={styles.newGoalBtnText}>Add New Savings Goal</Text>
          </Pressable>
        ) : (
          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>
                {editingGoalId ? 'Edit Savings Goal' : 'New Savings Goal'}
              </Text>
              <Pressable onPress={resetForm} style={styles.iconBtn}>
                <X size={18} color={colors.indigo} />
              </Pressable>
            </View>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Goal name (e.g. Emergency Fund)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={48}
            />

            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Description (optional)"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={120}
            />

            <View style={styles.rowInputs}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Target (₹)</Text>
                <TextInput
                  value={targetText}
                  onChangeText={setTargetText}
                  placeholder="10000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={[styles.input, typography.tabular]}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.fieldLabel}>Saved So Far (₹)</Text>
                <TextInput
                  value={savedText}
                  onChangeText={setSavedText}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={[styles.input, typography.tabular]}
                />
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={styles.fieldLabel}>Priority</Text>
              <View style={styles.priorityRow}>
                {PRIORITIES.map((p) => {
                  const active = priority === p;
                  return (
                    <Pressable
                      key={p}
                      onPress={() => setPriority(p)}
                      style={[
                        styles.priorityChoice,
                        active && styles.priorityChoiceActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.priorityChoiceText,
                          active && styles.priorityChoiceTextActive,
                        ]}
                      >
                        {PRIORITY_BADGE[p].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={() => void handleSaveGoalForm()}
              style={styles.saveGoalBtn}
            >
              <Check size={16} color={colors.textOnDark} />
              <Text style={styles.saveGoalBtnText}>
                {editingGoalId ? 'Update Goal' : 'Create Goal'}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.listSection}>
          {savingsGoals.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No savings goals configured</Text>
              <Text style={styles.emptyBody}>
                Tap &quot;Add New Savings Goal&quot; above to set a target, description, and priority.
              </Text>
            </View>
          ) : (
            savingsGoals.map((goal) => {
              const badge = PRIORITY_BADGE[goal.priority];
              const pct =
                goal.targetAmountPaise > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (goal.savedAmountPaise / goal.targetAmountPaise) * 100
                      )
                    )
                  : 0;
              const remaining = Math.max(
                0,
                goal.targetAmountPaise - goal.savedAmountPaise
              );
              const isQuickAdding = quickAddGoalId === goal.id;

              return (
                <View key={goal.id} style={styles.goalCard}>
                  <View style={styles.goalHeader}>
                    <View style={styles.goalTitleWrap}>
                      <Text style={styles.goalName}>{goal.name}</Text>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.text }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.goalActions}>
                      <Pressable
                        onPress={() => startEdit(goal)}
                        style={styles.iconBtn}
                      >
                        <Edit3 size={15} color={colors.indigo} />
                      </Pressable>
                      <Pressable
                        onPress={() => confirmDelete(goal)}
                        style={styles.iconBtn}
                      >
                        <Trash2 size={15} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>

                  {goal.description ? (
                    <Text style={styles.goalDescription}>{goal.description}</Text>
                  ) : null}

                  <View style={styles.amountsRow}>
                    <Text style={[styles.savedAmt, typography.tabular]}>
                      {formatInr(goal.savedAmountPaise)}
                      <Text style={styles.targetAmt}>
                        {' '}
                        / {formatInr(goal.targetAmountPaise)}
                      </Text>
                    </Text>
                    <Text style={[styles.pctLabel, typography.tabular]}>
                      {pct}%
                    </Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>

                  <View style={styles.goalFooter}>
                    <Text style={[styles.remainingText, typography.tabular]}>
                      {remaining === 0
                        ? 'Target reached'
                        : `${formatInr(remaining)} remaining`}
                    </Text>
                    <Pressable
                      onPress={() => {
                        setQuickAddGoalId(isQuickAdding ? null : goal.id);
                        setQuickAddText('');
                      }}
                      style={styles.inlineAddBtn}
                    >
                      <Plus size={14} color={colors.indigo} />
                      <Text style={styles.inlineAddBtnText}>Add Savings</Text>
                    </Pressable>
                  </View>

                  {isQuickAdding ? (
                    <View style={styles.inlineAddBox}>
                      <TextInput
                        value={quickAddText}
                        onChangeText={setQuickAddText}
                        placeholder="₹ Amount"
                        placeholderTextColor={colors.textMuted}
                        keyboardType="decimal-pad"
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={() => void handleInlineAdd(goal.id)}
                        style={[styles.inlineInput, typography.tabular]}
                      />
                      <Pressable
                        onPress={() => void handleInlineAdd(goal.id)}
                        style={styles.inlineSaveBtn}
                      >
                        <Text style={styles.inlineSaveBtnText}>Save</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })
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
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroEyebrow: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroEyebrowRight: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textAlign: 'right',
    marginBottom: 4,
  },
  heroAmount: {
    color: colors.textOnDark,
    fontSize: 30,
    fontWeight: '700',
  },
  heroRight: {
    alignItems: 'flex-end',
  },
  heroTarget: {
    color: colors.textOnDark,
    fontSize: 17,
    fontWeight: '600',
  },
  heroTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(151, 172, 200, 0.25)',
    overflow: 'hidden',
  },
  heroFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.salvia,
  },
  heroSub: {
    color: colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  newGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingVertical: 13,
  },
  newGoalBtnText: {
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
  input: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.textPrimary,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priorityChoice: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priorityChoiceActive: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  priorityChoiceText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  priorityChoiceTextActive: {
    color: colors.indigo,
    fontWeight: '700',
  },
  saveGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingVertical: 12,
  },
  saveGoalBtnText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },
  listSection: {
    gap: spacing.md,
  },
  goalCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  goalTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  goalName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.indigo,
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  goalActions: {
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
  goalDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  amountsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 2,
  },
  savedAmt: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.indigo,
  },
  targetAmt: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
  },
  pctLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.indigo,
  },
  progressTrack: {
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.indigo,
  },
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  remainingText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.salviaSoft,
    borderWidth: 1,
    borderColor: colors.salvia,
  },
  inlineAddBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.indigo,
  },
  inlineAddBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  inlineInput: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.indigo,
  },
  inlineSaveBtn: {
    backgroundColor: colors.indigo,
    borderRadius: radii.sm,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  inlineSaveBtnText: {
    color: colors.textOnDark,
    fontSize: 13,
    fontWeight: '600',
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
});
