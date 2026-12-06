import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';

interface PaceBarProps {
  title?: string;
  elapsedLabel?: string;
  budgetUsedRatio: number;
  periodElapsedRatio: number;
  isCurrentPeriod: boolean;
}

export function PaceBar({
  title = 'Monthly Spend Pace',
  elapsedLabel = 'Month Elapsed',
  budgetUsedRatio,
  periodElapsedRatio,
  isCurrentPeriod,
}: PaceBarProps) {
  const spentPct = Math.round(budgetUsedRatio * 100);
  const elapsedPct = Math.round(periodElapsedRatio * 100);
  const delta = spentPct - elapsedPct;

  let statusText = 'On Pace';
  let statusColor: string = colors.success;
  let statusBg: string = colors.successSoft;

  if (spentPct > 100) {
    statusText = 'Over Budget';
    statusColor = colors.danger;
    statusBg = colors.dangerSoft;
  } else if (isCurrentPeriod && delta > 10) {
    statusText = `${delta}% Ahead of Pace`;
    statusColor = colors.warning;
    statusBg = colors.warningSoft;
  } else if (isCurrentPeriod && delta < -10) {
    statusText = `${Math.abs(delta)}% Under Pace`;
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <View style={[styles.badge, { backgroundColor: statusBg }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>{statusText}</Text>
        </View>
      </View>

      <View style={styles.barGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Budget Used</Text>
          <Text style={[styles.pct, typography.tabular]}>{spentPct}%</Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.min(100, spentPct)}%`,
                backgroundColor: spentPct > 100 ? colors.danger : colors.indigo,
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.barGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>{elapsedLabel}</Text>
          <Text style={[styles.pct, typography.tabular]}>{elapsedPct}%</Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.min(100, elapsedPct)}%`,
                backgroundColor: colors.salvia,
              },
            ]}
          />
        </View>
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.indigo,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  barGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  pct: {
    fontSize: 13,
    color: colors.indigo,
    fontWeight: '600',
  },
  track: {
    height: 8,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.pill,
  },
});
