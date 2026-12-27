import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCompare } from '../../context/CompareContext';
import { productService } from '../../services/products/productService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Product } from '../../types';
import { formatINR } from '../../utils/formatters';
import { ErrorStateView, LoadingView } from '../../components/common/StateViews';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { StockBadge } from '../../components/products/StockBadge';
import { ProductArtwork } from '../../components/products/ProductArtwork';
import { resolveApiAssetUrl } from '../../services/api/client';

export default function ProductDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { width } = useWindowDimensions();
  const { isInCompare, toggleCompare } = useCompare();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const loadProduct = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await productService.getByIdOrSlug(String(slug));
      setProduct(res.product);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to load product details.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  if (loading) return <LoadingView message="Loading product details..." />;
  if (errorMessage || !product) {
    return (
      <ErrorStateView
        title="Product Details Unavailable"
        message={errorMessage || 'This supply item could not be found.'}
        onRetry={() => void loadProduct()}
      />
    );
  }

  const categoryObj = typeof product.category === 'object' ? product.category : null;
  const categoryName = categoryObj?.name || '';
  const categorySlug = categoryObj?.slug || '';
  const isDetectorPen =
    categorySlug === 'counterfeit-detector-pens' ||
    categoryName.toLowerCase().includes('detector pen');

  const compared = isInCompare(product._id);
  const specs = Object.entries(product.specifications || {});
  const images = product.images || [];
  const imageWidth = width - spacing.lg * 2;

  const handleCompare = () => {
    const res = toggleCompare(product);
    if (res.limitReached) {
      Alert.alert(
        'Comparison Limit',
        'You can compare up to 4 products at a time. Remove one from the Compare tab first.'
      );
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Image Gallery */}
        {images.length > 0 ? (
          <View style={styles.galleryWrap}>
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(uri, index) => `${uri}-${index}`}
              onMomentumScrollEnd={(e) => {
                setActiveImageIdx(Math.round(e.nativeEvent.contentOffset.x / imageWidth));
              }}
              renderItem={({ item }) => (
                <Image
                  source={{ uri: resolveApiAssetUrl(item) }}
                  style={[styles.heroImage, { width: imageWidth }]}
                  contentFit="cover"
                  transition={200}
                />
              )}
            />
            {images.length > 1 ? (
              <View style={styles.galleryDots}>
                {images.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.galleryDot,
                      idx === activeImageIdx && styles.galleryDotActive,
                    ]}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : (
          <ProductArtwork category={product.category} dataOrigin={product.dataOrigin} />
        )}

        {/* Badges & Header */}
        <View style={styles.headerBlock}>
          <View style={styles.badgesRow}>
            <View style={styles.brandChip}>
              <Text style={styles.brandChipText}>{product.brand}</Text>
            </View>
            {product.dataOrigin === 'demo' ? (
              <View style={styles.demoChip}>
                <Text style={styles.demoChipText}>MOCK DATA</Text>
              </View>
            ) : null}
            <StockBadge status={product.stockStatus} />
          </View>

          {categoryName ? (
            <Pressable
              onPress={() =>
                categorySlug
                  ? router.push({ pathname: '/products', params: { category: categorySlug } })
                  : undefined
              }
            >
              <Text style={styles.categoryLabel}>{categoryName}</Text>
            </Pressable>
          ) : null}

          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.skuText}>SKU: {product.sku}</Text>
        </View>

        {/* Indicative Pricing Card */}
        <View style={styles.priceCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.priceCaption}>Indicative Base Price (INR)</Text>
            <Text style={styles.priceValue}>
              {product.priceAvailable === false ? 'Price on request' : formatINR(product.price)}
            </Text>
            <Text style={styles.taxNote}>
              Excludes applicable GST, shipping, and handling charges.
            </Text>
          </View>
          <Pressable
            onPress={handleCompare}
            style={[styles.compareBtn, compared && styles.compareBtnActive]}
          >
            <Ionicons
              name={compared ? 'checkmark-circle' : 'git-compare-outline'}
              size={18}
              color={compared ? colors.white : colors.navy900}
            />
            <Text style={[styles.compareBtnText, compared && { color: colors.white }]}>
              {compared ? 'Comparing' : 'Compare'}
            </Text>
          </Pressable>
        </View>

        {/* Detector Pen Indian Currency Warning */}
        {isDetectorPen ? (
          <View style={styles.warningCard}>
            <Ionicons name="warning-outline" size={20} color={colors.warningText} />
            <Text style={styles.warningText}>
              Currency Compatibility Notice: Verify detection technology and suitability for Indian banknotes directly with the supplier. A detector pen must not be treated as conclusive counterfeit verification.
            </Text>
          </View>
        ) : null}

        {/* Commercial Order Quantities */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Packaging & Order Minimums</Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Pack Quantity</Text>
            <Text style={styles.kvVal}>{product.packQuantity}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvKey}>Minimum Order (MOQ)</Text>
            <Text style={styles.kvVal}>{product.minOrderQuantity} pack(s)</Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Description</Text>
          <Text style={styles.description}>{product.description}</Text>
        </View>

        {/* Category Specifications */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Technical Specifications</Text>
          {specs.length === 0 ? (
            <Text style={styles.emptySpecs}>
              Detailed specifications are pending supplier confirmation.
            </Text>
          ) : (
            specs.map(([key, value]) => (
              <View key={key} style={styles.kvRow}>
                <Text style={styles.kvKey}>{key}</Text>
                <Text style={styles.kvVal}>{value}</Text>
              </View>
            ))
          )}
        </View>

        {product.disclaimer ? (
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
            <Text style={styles.disclaimerText}>{product.disclaimer}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky Bottom CTA */}
      <View style={styles.stickyFooter}>
        <PrimaryButton
          title="Request Commercial Quote"
          onPress={() =>
            router.push({
              pathname: '/(tabs)/enquiry',
              params: { productId: product._id, productName: product.name },
            })
          }
          leftIcon={<Ionicons name="send" size={16} color={colors.white} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  galleryWrap: {
    gap: spacing.sm,
  },
  heroImage: {
    height: 240,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
  },
  galleryDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  galleryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  galleryDotActive: {
    width: 18,
    backgroundColor: colors.sky600,
  },
  imagePlaceholder: {
    height: 200,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  placeholderCaption: {
    ...typography.caption,
    color: colors.textMuted,
  },
  headerBlock: {
    gap: 6,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  brandChip: {
    backgroundColor: colors.sky100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  brandChipText: {
    ...typography.label,
    color: colors.infoText,
    textTransform: 'uppercase',
  },
  demoChip: {
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  demoChipText: {
    ...typography.label,
    color: colors.warningText,
    fontSize: 10,
  },
  categoryLabel: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  skuText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  priceCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.card,
  },
  priceCaption: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  priceValue: {
    ...typography.h1,
    color: colors.navy900,
    marginTop: 2,
  },
  taxNote: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.navy100,
    backgroundColor: colors.navy50,
  },
  compareBtnActive: {
    backgroundColor: colors.navy900,
    borderColor: colors.navy900,
  },
  compareBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.navy900,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  warningText: {
    flex: 1,
    ...typography.caption,
    color: colors.warningText,
    lineHeight: 19,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadows.card,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
  },
  emptySpecs: {
    ...typography.caption,
    color: colors.textMuted,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  kvKey: {
    flex: 1,
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  kvVal: {
    flex: 1,
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
    textAlign: 'right',
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xs,
  },
  disclaimerText: {
    flex: 1,
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
  },
  stickyFooter: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
