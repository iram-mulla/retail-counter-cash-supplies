import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useCompare } from '../../context/CompareContext';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Product } from '../../types';
import { formatINR } from '../../utils/formatters';
import { StockBadge } from './StockBadge';
import { ProductArtwork } from './ProductArtwork';
import { resolveApiAssetUrl } from '../../services/api/client';

export function ProductCard({
  product,
  onPress,
}: {
  product: Product;
  onPress: () => void;
}) {
  const { isInCompare, toggleCompare } = useCompare();
  const compared = isInCompare(product._id);
  const categoryName = typeof product.category === 'object' ? product.category?.name : '';
  const specEntries = Object.entries(product.specifications || {}).slice(0, 2);

  const handleComparePress = () => {
    const res = toggleCompare(product);
    if (res.limitReached) {
      Alert.alert(
        'Comparison Limit',
        'You can compare up to 4 products at a time. Remove one from the Compare tab first.'
      );
    }
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${product.name}`}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}
    >
      <View style={styles.topRow}>
        <View style={styles.imageBox}>
          {product.images?.[0] ? (
            <Image
              source={{ uri: resolveApiAssetUrl(product.images[0]) }}
              style={styles.image}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <ProductArtwork category={product.category} dataOrigin={product.dataOrigin} compact />
          )}
        </View>

        <View style={styles.infoCol}>
          <View style={styles.metaRow}>
            <Text style={styles.brandText} numberOfLines={1}>
              {product.brand} · {product.sku}
            </Text>
          </View>
          {product.dataOrigin === 'demo' ? (
            <Text style={styles.demoLabel}>MOCK DATA — illustrative only</Text>
          ) : null}
          <Text style={styles.name} numberOfLines={2}>
            {product.name}
          </Text>
          {categoryName ? (
            <Text style={styles.categoryText} numberOfLines={1}>
              {categoryName}
            </Text>
          ) : null}
          <View style={styles.priceStockRow}>
            <Text style={styles.price}>
              {product.priceAvailable === false ? 'Price on request' : formatINR(product.price)}
            </Text>
            <StockBadge status={product.stockStatus} />
          </View>
        </View>
      </View>

      {specEntries.length > 0 ? (
        <View style={styles.specsWrap}>
          {specEntries.map(([key, val]) => (
            <View key={key} style={styles.specChip}>
              <Text style={styles.specText} numberOfLines={1}>
                {key}: {val}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <Text style={styles.packText} numberOfLines={1}>
          Pack: {product.packQuantity} · MOQ {product.minOrderQuantity}
        </Text>
        <Pressable
          onPress={handleComparePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={compared ? 'Remove from comparison' : 'Add to comparison'}
          style={[styles.comparePill, compared && styles.comparePillActive]}
        >
          <Ionicons
            name={compared ? 'checkmark-circle' : 'git-compare-outline'}
            size={15}
            color={compared ? colors.white : colors.navy900}
          />
          <Text style={[styles.compareText, compared && styles.compareTextActive]}>
            {compared ? 'Comparing' : 'Compare'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  imageBox: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandText: {
    ...typography.label,
    color: colors.sky600,
    textTransform: 'uppercase',
  },
  name: {
    ...typography.bodyMedium,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  demoLabel: {
    ...typography.label,
    color: colors.warningText,
    fontSize: 10,
  },
  categoryText: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 12,
  },
  priceStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: 4,
  },
  price: {
    ...typography.h3,
    fontSize: 16,
    color: colors.navy900,
  },
  specsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  specChip: {
    backgroundColor: colors.navy50,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: '100%',
  },
  specText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  packText: {
    flex: 1,
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  comparePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.navy100,
    backgroundColor: colors.navy50,
    minHeight: 32,
  },
  comparePillActive: {
    backgroundColor: colors.navy900,
    borderColor: colors.navy900,
  },
  compareText: {
    ...typography.caption,
    fontSize: 12,
    fontWeight: '700',
    color: colors.navy900,
  },
  compareTextActive: {
    color: colors.white,
  },
});
