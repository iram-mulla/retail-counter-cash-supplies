import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCompare } from '../../context/CompareContext';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { buildComparisonSpecRows, hasFieldDifference } from '../../utils/compare';
import { formatINR } from '../../utils/formatters';
import { EmptyStateView } from '../../components/common/StateViews';
import { StockBadge } from '../../components/products/StockBadge';
import { resolveApiAssetUrl } from '../../services/api/client';

const COL_WIDTH = 176;
const LABEL_WIDTH = 128;

export default function CompareScreen() {
  const router = useRouter();
  const { compareList, removeFromCompare, clearCompare } = useCompare();

  if (compareList.length === 0) {
    return (
      <EmptyStateView
        icon="git-compare-outline"
        title="No Supplies Selected"
        message="Tap Compare on up to 4 products across categories to inspect specifications, pack sizes, and indicative INR prices side by side."
        actionLabel="Browse Catalogue"
        onAction={() => router.push('/products')}
      />
    );
  }

  const specRows = buildComparisonSpecRows(compareList);
  const priceDiff = hasFieldDifference(compareList.map((p) => p.price ?? 'request'));
  const packDiff = hasFieldDifference(compareList.map((p) => p.packQuantity));
  const moqDiff = hasFieldDifference(compareList.map((p) => p.minOrderQuantity));
  const stockDiff = hasFieldDifference(compareList.map((p) => p.stockStatus));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.title}>Comparison Matrix</Text>
          <Text style={styles.subtitle}>
            Comparing {compareList.length} of 4 supplies · Differences highlighted
          </Text>
        </View>
        <Pressable onPress={clearCompare} style={styles.clearBtn} accessibilityRole="button">
          <Ionicons name="trash-outline" size={16} color={colors.dangerSolid} />
          <Text style={styles.clearText}>Clear</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={styles.table}>
          {/* Product Header Row */}
          <View style={[styles.row, styles.headerRow]}>
            <View style={styles.labelCell}>
              <Text style={styles.labelHeaderText}>Product</Text>
            </View>
            {compareList.map((product) => (
              <View key={product._id} style={styles.productHeaderCell}>
                <Pressable
                  onPress={() => removeFromCompare(product._id)}
                  hitSlop={8}
                  style={styles.removeBadge}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${product.name}`}
                >
                  <Ionicons name="close" size={14} color={colors.textSecondary} />
                </Pressable>
                <Pressable onPress={() => router.push(`/products/${product.slug}`)}>
                  <View style={styles.thumbBox}>
                    {product.images?.[0] ? (
                      <Image
                        source={{ uri: resolveApiAssetUrl(product.images[0]) }}
                        style={styles.thumb}
                        contentFit="cover"
                      />
                    ) : (
                      <Ionicons name="cube-outline" size={26} color={colors.textSubtle} />
                    )}
                  </View>
                  <Text style={styles.prodBrand}>{product.brand}</Text>
                  <Text style={styles.prodName} numberOfLines={2}>
                    {product.name}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>

          {/* Price Row */}
          <MatrixRow
            label="Indicative Price"
            highlight={priceDiff}
            values={compareList.map((p) =>
              p.priceAvailable === false ? 'Price on request' : formatINR(p.price)
            )}
            bold
          />

          {/* Pack Quantity */}
          <MatrixRow
            label="Pack Size"
            highlight={packDiff}
            values={compareList.map((p) => p.packQuantity)}
          />

          {/* MOQ */}
          <MatrixRow
            label="Min. Order (MOQ)"
            highlight={moqDiff}
            values={compareList.map((p) => `${p.minOrderQuantity} pack(s)`)}
          />

          {/* Availability */}
          <View style={[styles.row, stockDiff && styles.diffRow]}>
            <View style={styles.labelCell}>
              <Text style={styles.rowLabel}>Availability</Text>
              {stockDiff ? <Text style={styles.diffTag}>Differs</Text> : null}
            </View>
            {compareList.map((p) => (
              <View key={p._id} style={styles.valueCell}>
                <StockBadge status={p.stockStatus} />
              </View>
            ))}
          </View>

          {/* SKU */}
          <MatrixRow
            label="SKU"
            highlight={false}
            values={compareList.map((p) => p.sku)}
          />

          {/* Dynamic Specification Rows */}
          {specRows.map((spec) => (
            <MatrixRow
              key={spec.key}
              label={spec.key}
              highlight={spec.hasDifference}
              values={spec.values.map((v) => v ?? 'Not applicable')}
              mutedNulls={spec.values.map((v) => v === null)}
            />
          ))}

          {/* Enquire Row */}
          <View style={[styles.row, styles.actionRow]}>
            <View style={styles.labelCell}>
              <Text style={styles.rowLabel}>Quote Action</Text>
            </View>
            {compareList.map((p) => (
              <View key={p._id} style={styles.valueCell}>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/(tabs)/enquiry',
                      params: { productId: p._id, productName: p.name },
                    })
                  }
                  style={styles.enquireBtn}
                >
                  <Text style={styles.enquireBtnText}>Enquire</Text>
                  <Ionicons name="send" size={12} color={colors.white} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </ScrollView>
  );
}

function MatrixRow({
  label,
  values,
  highlight,
  bold,
  mutedNulls,
}: {
  label: string;
  values: string[];
  highlight: boolean;
  bold?: boolean;
  mutedNulls?: boolean[];
}) {
  return (
    <View style={[styles.row, highlight && styles.diffRow]}>
      <View style={styles.labelCell}>
        <Text style={styles.rowLabel}>{label}</Text>
        {highlight ? <Text style={styles.diffTag}>Differs</Text> : null}
      </View>
      {values.map((val, idx) => (
        <View key={`${label}-${idx}`} style={styles.valueCell}>
          <Text
            style={[
              styles.valueText,
              bold && styles.valueBold,
              mutedNulls?.[idx] && styles.valueMuted,
            ]}
          >
            {val}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.white,
  },
  clearText: {
    ...typography.caption,
    color: colors.dangerSolid,
    fontWeight: '700',
  },
  table: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  headerRow: {
    backgroundColor: colors.navy50,
    borderBottomColor: colors.border,
  },
  diffRow: {
    backgroundColor: '#FFFBEB',
  },
  actionRow: {
    backgroundColor: colors.navy50,
    borderBottomWidth: 0,
  },
  labelCell: {
    width: LABEL_WIDTH,
    padding: spacing.md,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: 'rgba(241, 245, 249, 0.55)',
    gap: 4,
  },
  labelHeaderText: {
    ...typography.label,
    color: colors.navy900,
    textTransform: 'uppercase',
  },
  rowLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  diffTag: {
    alignSelf: 'flex-start',
    fontSize: 10,
    fontWeight: '800',
    color: colors.warningText,
    backgroundColor: colors.warningBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  productHeaderCell: {
    width: COL_WIDTH,
    padding: spacing.md,
    borderRightWidth: 1,
    borderRightColor: colors.surfaceMuted,
    position: 'relative',
  },
  removeBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbBox: {
    height: 82,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  prodBrand: {
    ...typography.label,
    fontSize: 10,
    color: colors.sky600,
  },
  prodName: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  valueCell: {
    width: COL_WIDTH,
    padding: spacing.md,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.surfaceMuted,
  },
  valueText: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  valueBold: {
    fontWeight: '800',
    color: colors.navy900,
    fontSize: 14,
  },
  valueMuted: {
    color: colors.textSubtle,
    fontStyle: 'italic',
  },
  enquireBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.navy900,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  enquireBtnText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
});
