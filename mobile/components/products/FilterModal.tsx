import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_SPEC_HINTS, STOCK_STATUS_LABELS } from '../../constants/market';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { Category, ProductQueryParams, StockStatus } from '../../types';
import { PrimaryButton } from '../common/PrimaryButton';

export interface FilterState {
  category: string;
  brands: string[];
  minPrice: string;
  maxPrice: string;
  stockStatus: StockStatus | '';
  specificationKey: string;
  specificationValue: string;
  sortBy: NonNullable<ProductQueryParams['sortBy']>;
}

export const DEFAULT_FILTERS: FilterState = {
  category: '',
  brands: [],
  minPrice: '',
  maxPrice: '',
  stockStatus: '',
  specificationKey: '',
  specificationValue: '',
  sortBy: 'featured',
};

const SORT_OPTIONS: { value: FilterState['sortBy']; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
];

export function FilterModal({
  visible,
  initialFilters,
  categories,
  availableBrands,
  onClose,
  onApply,
}: {
  visible: boolean;
  initialFilters: FilterState;
  categories: Category[];
  availableBrands: string[];
  onClose: () => void;
  onApply: (filters: FilterState) => void;
}) {
  const [draft, setDraft] = useState<FilterState>(initialFilters);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (visible) {
      setDraft(initialFilters);
      setValidationError('');
    }
  }, [visible, initialFilters]);

  const toggleBrand = (brand: string) => {
    setDraft((prev) => ({
      ...prev,
      brands: prev.brands.includes(brand)
        ? prev.brands.filter((b) => b !== brand)
        : [...prev.brands, brand],
    }));
  };

  const handleApply = () => {
    const hasKey = Boolean(draft.specificationKey.trim());
    const hasVal = Boolean(draft.specificationValue.trim());
    if (hasKey !== hasVal) {
      setValidationError('Enter both a specification field and value, or clear both.');
      return;
    }
    if (
      draft.minPrice.trim() &&
      draft.maxPrice.trim() &&
      Number(draft.minPrice) > Number(draft.maxPrice)
    ) {
      setValidationError('Minimum price cannot exceed maximum price.');
      return;
    }
    setValidationError('');
    onApply(draft);
    onClose();
  };

  const suggestedSpecKeys =
    CATEGORY_SPEC_HINTS[draft.category] ||
    Object.values(CATEGORY_SPEC_HINTS).flat().slice(0, 5);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Filter & Sort Supplies</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close filters">
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {validationError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{validationError}</Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Sort By</Text>
          <View style={styles.chipRow}>
            {SORT_OPTIONS.map((opt) => {
              const active = draft.sortBy === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setDraft((p) => ({ ...p, sortBy: opt.value }))}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Category</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setDraft((p) => ({ ...p, category: '' }))}
              style={[styles.chip, draft.category === '' && styles.chipActive]}
            >
              <Text style={[styles.chipText, draft.category === '' && styles.chipTextActive]}>
                All Categories
              </Text>
            </Pressable>
            {categories.map((cat) => {
              const active = draft.category === cat.slug;
              return (
                <Pressable
                  key={cat._id}
                  onPress={() => setDraft((p) => ({ ...p, category: cat.slug }))}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {availableBrands.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>Brand</Text>
              <View style={styles.chipRow}>
                {availableBrands.map((brand) => {
                  const active = draft.brands.includes(brand);
                  return (
                    <Pressable
                      key={brand}
                      onPress={() => toggleBrand(brand)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {brand}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          <Text style={styles.sectionTitle}>Price Range (INR ₹)</Text>
          <View style={styles.priceRow}>
            <TextInput
              value={draft.minPrice}
              onChangeText={(t) => setDraft((p) => ({ ...p, minPrice: t.replace(/[^0-9]/g, '') }))}
              placeholder="Min ₹"
              placeholderTextColor={colors.textSubtle}
              keyboardType="numeric"
              style={styles.priceInput}
            />
            <Text style={styles.dash}>–</Text>
            <TextInput
              value={draft.maxPrice}
              onChangeText={(t) => setDraft((p) => ({ ...p, maxPrice: t.replace(/[^0-9]/g, '') }))}
              placeholder="Max ₹"
              placeholderTextColor={colors.textSubtle}
              keyboardType="numeric"
              style={styles.priceInput}
            />
          </View>

          <Text style={styles.sectionTitle}>Availability</Text>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setDraft((p) => ({ ...p, stockStatus: '' }))}
              style={[styles.chip, draft.stockStatus === '' && styles.chipActive]}
            >
              <Text style={[styles.chipText, draft.stockStatus === '' && styles.chipTextActive]}>
                Any Status
              </Text>
            </Pressable>
            {(Object.keys(STOCK_STATUS_LABELS) as StockStatus[]).map((status) => {
              const active = draft.stockStatus === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => setDraft((p) => ({ ...p, stockStatus: status }))}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {STOCK_STATUS_LABELS[status]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>Technical Specification Filter</Text>
          <View style={styles.chipRow}>
            {suggestedSpecKeys.map((hintKey) => (
              <Pressable
                key={hintKey}
                onPress={() => setDraft((p) => ({ ...p, specificationKey: hintKey }))}
                style={[
                  styles.hintChip,
                  draft.specificationKey === hintKey && styles.chipActive,
                ]}
              >
                <Text
                  style={[
                    styles.hintChipText,
                    draft.specificationKey === hintKey && styles.chipTextActive,
                  ]}
                >
                  {hintKey}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.specInputs}>
            <TextInput
              value={draft.specificationKey}
              onChangeText={(t) => setDraft((p) => ({ ...p, specificationKey: t }))}
              placeholder="Specification field (e.g., Material)"
              placeholderTextColor={colors.textSubtle}
              style={styles.specInput}
            />
            <TextInput
              value={draft.specificationValue}
              onChangeText={(t) => setDraft((p) => ({ ...p, specificationValue: t }))}
              placeholder="Specification value (e.g., Carbonless)"
              placeholderTextColor={colors.textSubtle}
              style={styles.specInput}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            title="Reset"
            variant="outline"
            onPress={() => {
              setDraft(DEFAULT_FILTERS);
              setValidationError('');
            }}
            style={{ flex: 1 }}
          />
          <PrimaryButton title="Apply Filters" onPress={handleApply} style={{ flex: 2 }} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  errorText: {
    ...typography.caption,
    color: colors.dangerText,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  chipActive: {
    backgroundColor: colors.navy900,
    borderColor: colors.navy900,
  },
  chipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.white,
  },
  hintChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.navy100,
  },
  hintChipText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.navy800,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  priceInput: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    ...typography.body,
    color: colors.textPrimary,
  },
  dash: {
    ...typography.bodyMedium,
    color: colors.textMuted,
  },
  specInputs: {
    gap: spacing.sm,
  },
  specInput: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    ...typography.body,
    color: colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
