import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronRight, Plus, X } from 'lucide-react-native';
import { formatInr, parseRupeesToPaise } from '@/src/services/format';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { GoalPriority, SavingsGoal } from '@/src/types/finance';

interface InstaSaveModalProps {
  visible: boolean;
  goals: SavingsGoal[];
  onClose: () => void;
  onInstaSave: (goalId: string, amountPaise: number) => Promise<void>;
  onOpenFullGoals: () => void;
}

const PRIORITY_STYLES: Record<
  GoalPriority,
  { label: string; bg: string; text: string }
> = {
  high: { label: 'HIGH', bg: colors.dangerSoft, text: colors.danger },
  medium: { label: 'MEDIUM', bg: colors.salviaSoft, text: colors.indigo },
  low: { label: 'LOW', bg: colors.surfaceMuted, text: colors.textSecondary },
};

const QUICK_AMOUNTS = [10000, 50000, 100000]; // ₹100, ₹500, ₹1000

export function InstaSaveModal({
  visible,
  goals,
  onClose,
  onInstaSave,
  onOpenFullGoals,
}: InstaSaveModalProps) {
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) {
      setSelectedGoalId(null);
      setAmountText('');
      setErrorText(null);
      setSaving(false);
    }
  }, [visible]);

  const selectedGoal = goals.find((g) => g.id === selectedGoalId) ?? null;

  async function commitSave(goalId: string, amountPaise: number) {
    setSaving(true);
    setErrorText(null);
    try {
      await onInstaSave(goalId, amountPaise);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmitAmount() {
    if (!selectedGoal) return;
    const paise = parseRupeesToPaise(amountText);
    if (!paise) {
      setErrorText('Enter a valid amount greater than ₹0.');
      return;
    }
    await commitSave(selectedGoal.id, paise);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.dialog}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {selectedGoal ? selectedGoal.name : 'Quick Save to Goal'}
              </Text>
              <Text style={styles.subtitle}>
                {selectedGoal
                  ? `${formatInr(selectedGoal.savedAmountPaise)} saved of ${formatInr(selectedGoal.targetAmountPaise)}`
                  : 'Tap a goal to add savings'}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.indigo} />
            </Pressable>
          </View>

          {goals.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No savings goals yet</Text>
              <Text style={styles.emptyBody}>
                Create a goal with a target amount and priority to start saving.
              </Text>
              <Pressable
                onPress={() => {
                  onClose();
                  onOpenFullGoals();
                }}
                style={styles.primaryBtn}
              >
                <Plus size={16} color={colors.textOnDark} />
                <Text style={styles.primaryBtnText}>Create Goal</Text>
              </Pressable>
            </View>
          ) : selectedGoal ? (
            <View style={styles.amountStep}>
              <View style={styles.amountInputWrap}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  value={amountText}
                  onChangeText={(text) => {
                    setAmountText(text);
                    if (errorText) setErrorText(null);
                  }}
                  placeholder="0"
                  placeholderTextColor={colors.neutralGray}
                  keyboardType="decimal-pad"
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSubmitAmount()}
                  style={[styles.amountInput, typography.tabular]}
                />
              </View>

              <View style={styles.quickChipRow}>
                {QUICK_AMOUNTS.map((paise) => (
                  <Pressable
                    key={paise}
                    disabled={saving}
                    onPress={() => void commitSave(selectedGoal.id, paise)}
                    style={({ pressed }) => [
                      styles.quickChip,
                      pressed && styles.quickChipPressed,
                    ]}
                  >
                    <Text style={[styles.quickChipText, typography.tabular]}>
                      +{formatInr(paise)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

              <View style={styles.stepActions}>
                <Pressable
                  onPress={() => {
                    setSelectedGoalId(null);
                    setAmountText('');
                    setErrorText(null);
                  }}
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>Back</Text>
                </Pressable>
                <Pressable
                  disabled={saving}
                  onPress={() => void handleSubmitAmount()}
                  style={[styles.primaryBtn, { flex: 1 }]}
                >
                  <Check size={16} color={colors.textOnDark} />
                  <Text style={styles.primaryBtnText}>
                    {saving ? 'Saving...' : 'Save Amount'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <ScrollView
              style={styles.goalList}
              contentContainerStyle={styles.goalListContent}
              keyboardShouldPersistTaps="handled"
            >
              {goals.map((goal) => {
                const badge = PRIORITY_STYLES[goal.priority];
                const pct =
                  goal.targetAmountPaise > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (goal.savedAmountPaise / goal.targetAmountPaise) * 100
                        )
                      )
                    : 0;
                return (
                  <Pressable
                    key={goal.id}
                    onPress={() => setSelectedGoalId(goal.id)}
                    style={({ pressed }) => [
                      styles.goalItem,
                      pressed && styles.goalItemPressed,
                    ]}
                  >
                    <View style={styles.goalItemBody}>
                      <View style={styles.goalTitleRow}>
                        <Text style={styles.goalName} numberOfLines={1}>
                          {goal.name}
                        </Text>
                        <View
                          style={[
                            styles.priorityPill,
                            { backgroundColor: badge.bg },
                          ]}
                        >
                          <Text
                            style={[styles.priorityText, { color: badge.text }]}
                          >
                            {badge.label}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.goalProgressText, typography.tabular]}>
                        {formatInr(goal.savedAmountPaise)} /{' '}
                        {formatInr(goal.targetAmountPaise)} ({pct}%)
                      </Text>
                      <View style={styles.miniTrack}>
                        <View
                          style={[styles.miniFill, { width: `${pct}%` }]}
                        />
                      </View>
                    </View>
                    <ChevronRight size={18} color={colors.textMuted} />
                  </Pressable>
                );
              })}

              <Pressable
                onPress={() => {
                  onClose();
                  onOpenFullGoals();
                }}
                style={styles.manageLink}
              >
                <Text style={styles.manageLinkText}>
                  Open Full Goals & Settings
                </Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 18, 48, 0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '78%',
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.indigo,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalList: {
    maxHeight: 340,
  },
  goalListContent: {
    gap: spacing.sm,
  },
  goalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.canvas,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  goalItemPressed: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  goalItemBody: {
    flex: 1,
    gap: 5,
  },
  goalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  goalName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.indigo,
    flexShrink: 1,
  },
  priorityPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  goalProgressText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  miniTrack: {
    height: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.indigo,
  },
  manageLink: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginTop: 4,
  },
  manageLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.indigo,
    textDecorationLine: 'underline',
  },
  amountStep: {
    gap: spacing.md,
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  currencyPrefix: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.indigo,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '700',
    color: colors.indigo,
    paddingVertical: 4,
  },
  quickChipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.salviaSoft,
    borderWidth: 1,
    borderColor: colors.salvia,
  },
  quickChipPressed: {
    opacity: 0.78,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.indigo,
  },
  errorText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '500',
  },
  stepActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryBtnText: {
    color: colors.textOnDark,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.sm,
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
