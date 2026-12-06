import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CategoryIcon } from './CategoryIcon';
import { formatInr, formatTimeShort } from '@/src/services/format';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';
import type { Category, Transaction } from '@/src/types/finance';

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  onPress: (transaction: Transaction) => void;
}

export function TransactionRow({
  transaction,
  category,
  onPress,
}: TransactionRowProps) {
  const title = transaction.note || category?.name || 'Expense';
  const subtitleParts = [
    category?.name ?? 'Other',
    transaction.paymentMode,
    formatTimeShort(transaction.createdAt),
  ];

  return (
    <Pressable
      onPress={() => onPress(transaction)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.iconBox}>
        <CategoryIcon
          name={category?.icon ?? 'layers'}
          size={17}
          color={colors.indigo}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {transaction.isReimbursable ? (
            <View style={styles.splitBadge}>
              <Text style={styles.splitBadgeText}>Split</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitleParts.join(' · ')}
        </Text>
      </View>

      <Text
        style={[
          styles.amount,
          typography.tabular,
          transaction.isReimbursable && styles.amountMuted,
        ]}
      >
        {formatInr(transaction.amountPaise)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.salviaSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  splitBadge: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  splitBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.indigo,
  },
  amountMuted: {
    color: colors.textMuted,
  },
});
