import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { buildTimestampForLocalDay } from '@/src/services/format';
import { colors, radii, spacing, typography } from '@/src/theme/tokens';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DatePickerModalProps {
  visible: boolean;
  selectedMs: number;
  onClose: () => void;
  onSelectDate: (newMs: number) => void;
}

export function DatePickerModal({
  visible,
  selectedMs,
  onClose,
  onSelectDate,
}: DatePickerModalProps) {
  const initial = new Date(selectedMs);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  useEffect(() => {
    if (visible) {
      const dt = new Date(selectedMs);
      setViewYear(dt.getFullYear());
      setViewMonth(dt.getMonth());
    }
  }, [visible, selectedMs]);

  const now = new Date();
  const todayYear = now.getFullYear();
  const todayMonth = now.getMonth();
  const todayDay = now.getDate();

  const selectedDate = new Date(selectedMs);
  const selYear = selectedDate.getFullYear();
  const selMonth = selectedDate.getMonth();
  const selDay = selectedDate.getDate();

  const isAtCurrentMonth =
    viewYear > todayYear || (viewYear === todayYear && viewMonth >= todayMonth);

  const calendarCells = useMemo(() => {
    const firstDayJs = new Date(viewYear, viewMonth, 1).getDay();
    const leadingBlanks = (firstDayJs + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: (number | null)[] = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.dialog}>
          <View style={styles.header}>
            <Text style={styles.title}>Select Date</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={colors.indigo} />
            </Pressable>
          </View>

          <View style={styles.monthNav}>
            <Pressable onPress={() => shiftMonth(-1)} style={styles.navBtn}>
              <ChevronLeft size={18} color={colors.indigo} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthTitle}</Text>
            <Pressable
              disabled={isAtCurrentMonth}
              onPress={() => shiftMonth(1)}
              style={[styles.navBtn, isAtCurrentMonth && styles.navBtnDisabled]}
            >
              <ChevronRight
                size={18}
                color={isAtCurrentMonth ? colors.neutralGray : colors.indigo}
              />
            </Pressable>
          </View>

          <View style={styles.weekdayRow}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={styles.weekdayText}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return <View key={`blank-${idx}`} style={styles.cell} />;
              }

              const isFuture =
                viewYear > todayYear ||
                (viewYear === todayYear && viewMonth > todayMonth) ||
                (viewYear === todayYear && viewMonth === todayMonth && day > todayDay);

              const isSelected =
                viewYear === selYear && viewMonth === selMonth && day === selDay;
              const isToday =
                viewYear === todayYear && viewMonth === todayMonth && day === todayDay;

              return (
                <Pressable
                  key={`day-${day}`}
                  disabled={isFuture}
                  onPress={() => {
                    onSelectDate(
                      buildTimestampForLocalDay(viewYear, viewMonth, day, selectedMs)
                    );
                    onClose();
                  }}
                  style={[
                    styles.cell,
                    isToday && !isSelected && styles.cellToday,
                    isSelected && styles.cellSelected,
                    isFuture && styles.cellDisabled,
                  ]}
                >
                  <Text
                    style={[
                      styles.cellText,
                      typography.tabular,
                      isSelected && styles.cellTextSelected,
                      isFuture && styles.cellTextDisabled,
                    ]}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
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
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.indigo,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: 6,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.5,
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.indigo,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  cellToday: {
    backgroundColor: colors.salviaSoft,
    borderWidth: 1,
    borderColor: colors.salvia,
  },
  cellSelected: {
    backgroundColor: colors.indigo,
  },
  cellDisabled: {
    opacity: 0.35,
  },
  cellText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  cellTextSelected: {
    color: colors.textOnDark,
    fontWeight: '700',
  },
  cellTextDisabled: {
    color: colors.textMuted,
  },
});
