import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Calendar, Check } from 'lucide-react-native';
import { CategoryIcon } from './CategoryIcon';
import { DatePickerModal } from './DatePickerModal';
import {
  buildTimestampForLocalDay,
  formatShortDateChip,
  isSameLocalDay,
  parseRupeesToPaise,
} from '@/src/services/format';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { Category, NewTransactionInput, PaymentMode } from '@/src/types/finance';

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'CARD', 'CASH'];

interface QuickEntryCardProps {
  categories: Category[];
  initialAmount?: string;
  initialCategoryId?: string;
  initialPaymentMode?: PaymentMode;
  initialNote?: string;
  initialReimbursable?: boolean;
  initialCreatedAt?: number;
  submitLabel?: string;
  autoFocusAmount?: boolean;
  onSubmit: (input: NewTransactionInput) => Promise<void>;
}

export function QuickEntryCard({
  categories,
  initialAmount = '',
  initialCategoryId,
  initialPaymentMode = 'UPI',
  initialNote = '',
  initialReimbursable = false,
  initialCreatedAt,
  submitLabel = 'Log Expense',
  autoFocusAmount = false,
  onSubmit,
}: QuickEntryCardProps) {
  const [amountText, setAmountText] = useState(initialAmount);
  const [categoryId, setCategoryId] = useState(
    initialCategoryId ?? categories[0]?.id ?? 'food'
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(initialPaymentMode);
  const [note, setNote] = useState(initialNote);
  const [isReimbursable, setIsReimbursable] = useState(initialReimbursable);
  const [selectedDateMs, setSelectedDateMs] = useState<number>(
    () => initialCreatedAt ?? Date.now()
  );
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeCategoryId = categories.some((c) => c.id === categoryId)
    ? categoryId
    : categories[0]?.id ?? 'food';

  const nowMs = Date.now();
  const yesterdayRef = new Date(nowMs - 24 * 60 * 60 * 1000);
  const isTodaySelected = isSameLocalDay(selectedDateMs, nowMs);
  const isYesterdaySelected = isSameLocalDay(selectedDateMs, yesterdayRef.getTime());

  async function handleSubmit() {
    const amountPaise = parseRupeesToPaise(amountText);
    if (!amountPaise) {
      setErrorText('Enter a valid amount greater than ₹0.');
      return;
    }

    const createdAt =
      !initialCreatedAt && isTodaySelected ? Date.now() : selectedDateMs;

    setErrorText(null);
    setSubmitting(true);
    try {
      await onSubmit({
        amountPaise,
        categoryId: activeCategoryId,
        paymentMode,
        note,
        isReimbursable,
        createdAt,
      });
      if (!initialAmount) {
        setAmountText('');
        setNote('');
        setIsReimbursable(false);
        setSelectedDateMs(Date.now());
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.amountRow}>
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
          autoFocus={autoFocusAmount}
          style={[styles.amountInput, typography.tabular]}
          returnKeyType="done"
        />
        <View style={styles.modeGroup}>
          {PAYMENT_MODES.map((mode) => {
            const active = paymentMode === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => setPaymentMode(mode)}
                style={[styles.modePill, active && styles.modePillActive]}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {mode}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.categoryGrid}>
        {categories.map((cat) => {
          const selected = activeCategoryId === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setCategoryId(cat.id)}
              style={[styles.categoryChip, selected && styles.categoryChipSelected]}
            >
              <CategoryIcon
                name={cat.icon}
                size={14}
                color={selected ? colors.indigo : colors.textSecondary}
              />
              <Text
                style={[
                  styles.categoryLabel,
                  selected && styles.categoryLabelSelected,
                ]}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.bottomControls}>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a short note (optional)"
          placeholderTextColor={colors.textMuted}
          style={styles.noteInput}
          maxLength={60}
        />
        <Pressable
          onPress={() => setIsReimbursable((prev) => !prev)}
          style={[styles.splitToggle, isReimbursable && styles.splitToggleActive]}
        >
          {isReimbursable ? <Check size={13} color={colors.indigo} strokeWidth={2.5} /> : null}
          <Text
            style={[
              styles.splitToggleText,
              isReimbursable && styles.splitToggleTextActive,
            ]}
          >
            Split
          </Text>
        </Pressable>
      </View>

      <View style={styles.dateRow}>
        <Pressable
          onPress={() => {
            const now = new Date();
            setSelectedDateMs(
              buildTimestampForLocalDay(
                now.getFullYear(),
                now.getMonth(),
                now.getDate(),
                selectedDateMs
              )
            );
          }}
          style={[styles.dateChip, isTodaySelected && styles.dateChipActive]}
        >
          <Text
            style={[
              styles.dateChipText,
              isTodaySelected && styles.dateChipTextActive,
            ]}
          >
            Today
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            const yest = new Date(Date.now() - 24 * 60 * 60 * 1000);
            setSelectedDateMs(
              buildTimestampForLocalDay(
                yest.getFullYear(),
                yest.getMonth(),
                yest.getDate(),
                selectedDateMs
              )
            );
          }}
          style={[styles.dateChip, isYesterdaySelected && styles.dateChipActive]}
        >
          <Text
            style={[
              styles.dateChipText,
              isYesterdaySelected && styles.dateChipTextActive,
            ]}
          >
            Yesterday
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDateModalOpen(true)}
          style={[
            styles.dateChip,
            styles.calendarChip,
            !isTodaySelected && !isYesterdaySelected && styles.dateChipActive,
          ]}
        >
          <Calendar
            size={13}
            color={
              !isTodaySelected && !isYesterdaySelected
                ? colors.indigo
                : colors.textSecondary
            }
          />
          <Text
            style={[
              styles.dateChipText,
              !isTodaySelected &&
                !isYesterdaySelected &&
                styles.dateChipTextActive,
            ]}
          >
            {!isTodaySelected && !isYesterdaySelected
              ? formatShortDateChip(selectedDateMs)
              : 'Pick Date'}
          </Text>
        </Pressable>
      </View>

      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

      <Pressable
        onPress={handleSubmit}
        disabled={submitting}
        style={({ pressed }) => [
          styles.submitButton,
          (pressed || submitting) && styles.submitButtonPressed,
        ]}
      >
        <Text style={styles.submitText}>
          {submitting ? 'Saving...' : submitLabel}
        </Text>
      </Pressable>

      <DatePickerModal
        visible={dateModalOpen}
        selectedMs={selectedDateMs}
        onClose={() => setDateModalOpen(false)}
        onSelectDate={setSelectedDateMs}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  currencyPrefix: {
    color: colors.indigo,
    fontSize: 24,
    fontWeight: '700',
  },
  amountInput: {
    flex: 1,
    color: colors.indigo,
    fontSize: 28,
    fontWeight: '700',
    paddingVertical: 4,
    minWidth: 72,
  },
  modeGroup: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  modePill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  modePillActive: {
    backgroundColor: colors.indigo,
  },
  modeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeTextActive: {
    color: colors.textOnDark,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipSelected: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  categoryLabelSelected: {
    color: colors.indigo,
    fontWeight: '600',
  },
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  noteInput: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  splitToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  splitToggleActive: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  splitToggleText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  splitToggleTextActive: {
    color: colors.indigo,
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dateChipActive: {
    backgroundColor: colors.salviaSoft,
    borderColor: colors.salvia,
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  dateChipTextActive: {
    color: colors.indigo,
    fontWeight: '700',
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: colors.indigo,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitButtonPressed: {
    opacity: 0.88,
  },
  submitText: {
    color: colors.textOnDark,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
