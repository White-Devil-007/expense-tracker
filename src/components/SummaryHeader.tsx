import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatInr, getMonthWindow } from '@/src/services/format';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';

interface SummaryHeaderProps {
  todayPaise: number;
  weekPaise: number;
  monthPaise: number;
  reimbursablePaise: number;
  weeklyBudgetPaise: number;
  monthlyBudgetPaise: number;
  selectedYearMonth: string;
}

export function SummaryHeader({
  todayPaise,
  weekPaise,
  monthPaise,
  reimbursablePaise,
  weeklyBudgetPaise,
  monthlyBudgetPaise,
  selectedYearMonth,
}: SummaryHeaderProps) {
  const monthWindow = getMonthWindow(selectedYearMonth);
  const hasMonthlyBudget = monthlyBudgetPaise > 0;
  const hasWeeklyBudget = weeklyBudgetPaise > 0;
  const remainingPaise = monthlyBudgetPaise - monthPaise;
  const safeDailyPaise =
    hasMonthlyBudget && monthWindow.isCurrentMonth
      ? Math.max(0, Math.floor(remainingPaise / monthWindow.daysRemaining))
      : 0;

  const monthlyRatio = hasMonthlyBudget ? Math.min(1, monthPaise / monthlyBudgetPaise) : 0;
  const weeklyRatio = hasWeeklyBudget ? Math.min(1, weekPaise / weeklyBudgetPaise) : 0;
  const isOverMonthly = hasMonthlyBudget && monthPaise > monthlyBudgetPaise;
  const isOverWeekly = hasWeeklyBudget && weekPaise > weeklyBudgetPaise;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>SPENT TODAY</Text>
          <Text style={[styles.heroAmount, typography.tabular]}>
            {formatInr(todayPaise)}
          </Text>
        </View>
        {monthWindow.isCurrentMonth && hasMonthlyBudget ? (
          <View style={styles.safeDailyBox}>
            <Text style={styles.eyebrowRight}>SAFE DAILY LIMIT</Text>
            <Text
              style={[
                styles.safeDailyValue,
                typography.tabular,
                isOverMonthly && styles.overBudgetText,
              ]}
            >
              {isOverMonthly ? 'Over Budget' : formatInr(safeDailyPaise)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.budgetBlock}>
        <View style={styles.monthRow}>
          <View>
            <Text style={styles.metaLabel}>THIS MONTH</Text>
            <Text style={[styles.metaValue, typography.tabular]}>
              {formatInr(monthPaise)}
              {hasMonthlyBudget ? (
                <Text style={styles.metaSubValue}> / {formatInr(monthlyBudgetPaise)}</Text>
              ) : null}
            </Text>
          </View>
          {reimbursablePaise > 0 ? (
            <View style={styles.reimbursableBadge}>
              <Text style={styles.reimbursableText}>
                Split: {formatInr(reimbursablePaise)}
              </Text>
            </View>
          ) : null}
        </View>

        {hasMonthlyBudget ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(monthlyRatio * 100)}%`,
                  backgroundColor: isOverMonthly ? '#e06c65' : colors.salvia,
                },
              ]}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.budgetBlock}>
        <View style={styles.monthRow}>
          <View>
            <Text style={styles.metaLabel}>THIS WEEK (MON–SUN)</Text>
            <Text style={[styles.metaValue, typography.tabular]}>
              {formatInr(weekPaise)}
              {hasWeeklyBudget ? (
                <Text style={styles.metaSubValue}> / {formatInr(weeklyBudgetPaise)}</Text>
              ) : null}
            </Text>
          </View>
          {hasWeeklyBudget ? (
            <Text
              style={[
                styles.weeklyRemaining,
                typography.tabular,
                isOverWeekly && styles.overBudgetText,
              ]}
            >
              {isOverWeekly
                ? `${formatInr(weekPaise - weeklyBudgetPaise)} over`
                : `${formatInr(weeklyBudgetPaise - weekPaise)} left`}
            </Text>
          ) : null}
        </View>

        {hasWeeklyBudget ? (
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(weeklyRatio * 100)}%`,
                  backgroundColor: isOverWeekly ? '#e06c65' : colors.salvia,
                },
              ]}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.indigo,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eyebrow: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 4,
  },
  eyebrowRight: {
    color: colors.textOnDarkMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    textAlign: 'right',
    marginBottom: 4,
  },
  heroAmount: {
    color: colors.textOnDark,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  safeDailyBox: {
    alignItems: 'flex-end',
  },
  safeDailyValue: {
    color: colors.textOnDark,
    fontSize: 17,
    fontWeight: '600',
  },
  overBudgetText: {
    color: '#f29b96',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(151, 172, 200, 0.25)',
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetBlock: {
    gap: 6,
  },
  weeklyRemaining: {
    color: colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  metaLabel: {
    color: colors.textOnDarkMuted,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  metaValue: {
    color: colors.textOnDark,
    fontSize: 16,
    fontWeight: '600',
  },
  metaSubValue: {
    color: colors.textOnDarkMuted,
    fontSize: 14,
    fontWeight: '400',
  },
  reimbursableBadge: {
    backgroundColor: colors.indigoMuted,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(151, 172, 200, 0.3)',
  },
  reimbursableText: {
    color: colors.textOnDarkMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(151, 172, 200, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
