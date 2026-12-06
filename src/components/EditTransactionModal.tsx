import React from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Trash2, X } from 'lucide-react-native';
import { QuickEntryCard } from './QuickEntryCard';
import { paiseToInputString } from '@/src/services/format';
import { colors, radii, spacing } from '@/src/theme/tokens';
import type { Category, NewTransactionInput, Transaction } from '@/src/types/finance';

interface EditTransactionModalProps {
  transaction: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<NewTransactionInput>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EditTransactionModal({
  transaction,
  categories,
  onClose,
  onSave,
  onDelete,
}: EditTransactionModalProps) {
  if (!transaction) return null;

  function confirmDelete() {
    if (!transaction) return;
    Alert.alert(
      'Delete Expense',
      'Remove this entry permanently from your local ledger?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await onDelete(transaction.id);
            onClose();
          },
        },
      ]
    );
  }

  return (
    <Modal
      visible={Boolean(transaction)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Edit Expense</Text>
            <View style={styles.headerActions}>
              <Pressable onPress={confirmDelete} style={styles.iconBtn}>
                <Trash2 size={18} color={colors.danger} />
              </Pressable>
              <Pressable onPress={onClose} style={styles.iconBtn}>
                <X size={20} color={colors.indigo} />
              </Pressable>
            </View>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            <QuickEntryCard
              key={transaction.id}
              categories={categories}
              initialAmount={paiseToInputString(transaction.amountPaise)}
              initialCategoryId={transaction.categoryId}
              initialPaymentMode={transaction.paymentMode}
              initialNote={transaction.note}
              initialReimbursable={transaction.isReimbursable}
              initialCreatedAt={transaction.createdAt}
              submitLabel="Save Changes"
              onSubmit={async (updated) => {
                await onSave(transaction.id, updated);
                onClose();
              }}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 18, 48, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.canvas,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    maxHeight: '88%',
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.indigo,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
