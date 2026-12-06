import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { CategoryIcon } from '@/src/components/CategoryIcon';
import { PaceBar } from '@/src/components/PaceBar';
import {
  formatInr,
  formatYearMonthLabel,
  getCurrentYearMonth,
  getMonthWindow,
  getWeekWindow,
  shiftYearMonth,
} from '@/src/services/format';
import { useFinanceStore } from '@/src/store/useFinanceStore';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';

export default function InsightsScreen() {
  const {
    selectedYearMonth,
    setSelectedYearMonth,
    weekPersonalPaise,
    monthPersonalPaise,
    monthReimbursablePaise,
    weeklyBudgetPaise,
    monthlyBudgetPaise,
    categoryBreakdown,
    paymentBreakdown,
    categories,
  } = useFinanceStore();

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const monthWindow = getMonthWindow(selectedYearMonth);
  const weekWindow = getWeekWindow();
  const isAtCurrentMonth = selectedYearMonth >= getCurrentYearMonth();
  const dailyAvgPaise =
    monthWindow.daysElapsed > 0
      ? Math.round(monthPersonalPaise / monthWindow.daysElapsed)
      : 0;

  const budgetUsedRatio =
    monthlyBudgetPaise > 0 ? monthPersonalPaise / monthlyBudgetPaise : 0;
  const monthElapsedRatio = monthWindow.daysElapsed / monthWindow.daysInMonth;
  const weeklyBudgetUsedRatio =
    weeklyBudgetPaise > 0 ? weekPersonalPaise / weeklyBudgetPaise : 0;
  const weekElapsedRatio = weekWindow.daysElapsed / 7;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.monthSelector}>
        <Pressable
          onPress={() => void setSelectedYearMonth(shiftYearMonth(selectedYearMonth, -1))}
          style={styles.navBtn}
        >
          <ChevronLeft size={18} color={colors.indigo} />
        </Pressable>
        <Text style={styles.monthLabel}>{formatYearMonthLabel(selectedYearMonth)}</Text>
        <Pressable
          onPress={() => {
            if (!isAtCurrentMonth) {
              void setSelectedYearMonth(shiftYearMonth(selectedYearMonth, 1));
            }
          }}
          disabled={isAtCurrentMonth}
          style={[styles.navBtn, isAtCurrentMonth && styles.navBtnDisabled]}
        >
          <ChevronRight
            size={18}
            color={isAtCurrentMonth ? colors.neutralGray : colors.indigo}
          />
        </Pressable>
      </View>

      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>PERSONAL SPEND</Text>
          <Text style={[styles.kpiValue, typography.tabular]}>
            {formatInr(monthPersonalPaise)}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>DAILY AVERAGE</Text>
          <Text style={[styles.kpiValue, typography.tabular]}>
            {formatInr(dailyAvgPaise)}
          </Text>
        </View>
      </View>

      {monthReimbursablePaise > 0 ? (
        <View style={styles.splitNotice}>
          <Text style={styles.splitNoticeText}>
            Excluded split / reimbursable spend this month
          </Text>
          <Text style={[styles.splitNoticeAmount, typography.tabular]}>
            {formatInr(monthReimbursablePaise)}
          </Text>
        </View>
      ) : null}

      {monthlyBudgetPaise > 0 ? (
        <PaceBar
          title="Monthly Spend Pace"
          elapsedLabel="Month Elapsed"
          budgetUsedRatio={budgetUsedRatio}
          periodElapsedRatio={monthElapsedRatio}
          isCurrentPeriod={monthWindow.isCurrentMonth}
        />
      ) : null}

      {monthWindow.isCurrentMonth && weeklyBudgetPaise > 0 ? (
        <PaceBar
          title={`Weekly Spend Pace (${formatInr(weekPersonalPaise)} / ${formatInr(weeklyBudgetPaise)})`}
          elapsedLabel="Week Elapsed (Mon–Sun)"
          budgetUsedRatio={weeklyBudgetUsedRatio}
          periodElapsedRatio={weekElapsedRatio}
          isCurrentPeriod
        />
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Spending by Category</Text>
        {categoryBreakdown.length === 0 ? (
          <Text style={styles.emptyText}>No personal expenses recorded in this month.</Text>
        ) : (
          categoryBreakdown.map((item) => {
            const cat = categoryMap.get(item.categoryId);
            const sharePct =
              monthPersonalPaise > 0
                ? Math.round((item.totalPaise / monthPersonalPaise) * 100)
                : 0;
            return (
              <View key={item.categoryId} style={styles.breakdownItem}>
                <View style={styles.breakdownTop}>
                  <View style={styles.breakdownLabelRow}>
                    <View style={styles.catIconWrap}>
                      <CategoryIcon
                        name={cat?.icon ?? 'layers'}
                        size={14}
                        color={colors.indigo}
                      />
                    </View>
                    <Text style={styles.breakdownName}>{cat?.name ?? item.categoryId}</Text>
                    <Text style={styles.breakdownCount}>({item.count})</Text>
                  </View>
                  <Text style={[styles.breakdownAmount, typography.tabular]}>
                    {formatInr(item.totalPaise)} · {sharePct}%
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${sharePct}%` }]} />
                </View>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Payment Modes</Text>
        {paymentBreakdown.length === 0 ? (
          <Text style={styles.emptyText}>No payment data for this month.</Text>
        ) : (
          paymentBreakdown.map((item) => {
            const sharePct =
              monthPersonalPaise > 0
                ? Math.round((item.totalPaise / monthPersonalPaise) * 100)
                : 0;
            return (
              <View key={item.paymentMode} style={styles.breakdownItem}>
                <View style={styles.breakdownTop}>
                  <View style={styles.breakdownLabelRow}>
                    <View style={styles.modeTag}>
                      <Text style={styles.modeTagText}>{item.paymentMode}</Text>
                    </View>
                    <Text style={styles.breakdownCount}>{item.count} entries</Text>
                  </View>
                  <Text style={[styles.breakdownAmount, typography.tabular]}>
                    {formatInr(item.totalPaise)} · {sharePct}%
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${sharePct}%`, backgroundColor: colors.salvia },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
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
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.5,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.indigo,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 6,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.indigo,
  },
  splitNotice: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.salviaSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.salvia,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  splitNoticeText: {
    fontSize: 13,
    color: colors.indigo,
    fontWeight: '500',
    flex: 1,
  },
  splitNoticeAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.indigo,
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
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  breakdownItem: {
    gap: 6,
  },
  breakdownTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: colors.salviaSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  breakdownCount: {
    fontSize: 12,
    color: colors.textMuted,
  },
  breakdownAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.indigo,
  },
  barTrack: {
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.indigo,
  },
  modeTag: {
    backgroundColor: colors.indigo,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  modeTagText: {
    color: colors.textOnDark,
    fontSize: 11,
    fontWeight: '700',
  },
});
