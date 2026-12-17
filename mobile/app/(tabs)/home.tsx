import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useNetwork } from '../../context/NetworkContext';
import { categoryService } from '../../services/categories/categoryService';
import { productService } from '../../services/products/productService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Category, Product } from '../../types';
import { ErrorStateView, LoadingView } from '../../components/common/StateViews';
import { ProductCard } from '../../components/products/ProductCard';

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'counterfeit-detector-pens': 'shield-checkmark-outline',
  'money-counting-bands': 'layers-outline',
  'duplicate-slip-books': 'document-text-outline',
  'tamper-evident-deposit-bags': 'lock-closed-outline',
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { reconnectedTick } = useNetwork();

  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage('');

    try {
      const [catRes, featRes, recentRes] = await Promise.all([
        categoryService.getAll(),
        productService.list({ isFeatured: true, limit: 6 }),
        productService.list({ sortBy: 'newest', limit: 4 }),
      ]);
      setCategories(catRes.categories || []);
      setFeatured(featRes.products || []);
      setRecent(recentRes.products || []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to load catalogue right now.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    if (reconnectedTick > 0 && errorMessage) {
      void loadData(false);
    }
  }, [reconnectedTick, errorMessage, loadData]);

  if (loading) {
    return <LoadingView message="Loading B2B cash-handling catalogue..." />;
  }

  if (errorMessage && categories.length === 0) {
    return (
      <ErrorStateView
        title="Catalogue Unavailable"
        message={errorMessage}
        onRetry={() => void loadData(false)}
      />
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          tintColor={colors.sky600}
        />
      }
    >
      {/* Welcome & Search Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>INDIA B2B PROCUREMENT</Text>
            <Text style={styles.heroTitle}>
              {user ? `Welcome, ${user.name}` : 'Cash-Handling Supplies'}
            </Text>
            <Text style={styles.heroSubtitle}>
              {user?.companyName
                ? `${user.companyName} · Commercial Catalogue`
                : 'Explore counter & deposit supplies. Sign in anytime to track quotes.'}
            </Text>
          </View>
          {!user ? (
            <Pressable
              onPress={() => router.push('/auth/login')}
              style={styles.signInPill}
              accessibilityRole="button"
            >
              <Text style={styles.signInPillText}>Sign In</Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => router.push('/search')}
          style={styles.searchBar}
          accessibilityRole="search"
          accessibilityLabel="Search products by name, brand, or SKU"
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <Text style={styles.searchPlaceholder}>Search detector pens, bands, slip books...</Text>
        </Pressable>
      </View>

      {/* Four Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Supply Categories</Text>
          <Pressable onPress={() => router.push('/(tabs)/categories')}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <Pressable
              key={cat._id}
              onPress={() =>
                router.push({ pathname: '/products', params: { category: cat.slug } })
              }
              style={({ pressed }) => [styles.categoryTile, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.categoryIconBox}>
                <Ionicons
                  name={CATEGORY_ICONS[cat.slug] || 'cube-outline'}
                  size={22}
                  color={colors.sky600}
                />
              </View>
              <Text style={styles.categoryName} numberOfLines={2}>
                {cat.name}
              </Text>
              <Text style={styles.categoryCount}>{cat.productCount ?? 0} item(s)</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Featured Supplies */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Featured Supplies</Text>
          <Pressable onPress={() => router.push('/products')}>
            <Text style={styles.sectionLink}>Browse catalogue</Text>
          </Pressable>
        </View>
        <View style={styles.cardsStack}>
          {featured.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onPress={() => router.push(`/products/${product.slug}`)}
            />
          ))}
        </View>
      </View>

      {/* Quick Bulk Quotation Card */}
      <View style={styles.quoteBanner}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.quoteTitle}>Need Bulk Commercial Pricing?</Text>
          <Text style={styles.quoteSubtitle}>
            Request wholesale quotations for branches, retail chains, and cash-in-transit teams.
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/enquiry')}
          style={styles.quoteButton}
          accessibilityRole="button"
        >
          <Text style={styles.quoteButtonText}>Request Quote</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.white} />
        </Pressable>
      </View>

      {/* Recently Added */}
      {recent.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recently Added</Text>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/products', params: { sortBy: 'newest' } })
              }
            >
              <Text style={styles.sectionLink}>See newest</Text>
            </Pressable>
          </View>
          <View style={styles.cardsStack}>
            {recent.map((product) => (
              <ProductCard
                key={`recent-${product._id}`}
                product={product}
                onPress={() => router.push(`/products/${product.slug}`)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <Text style={styles.disclaimer}>
        Demonstration Notice: Indicative INR prices exclude GST, shipping, and local levies. Confirm supplier specifications and currency compatibility before ordering.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  heroCard: {
    backgroundColor: colors.navy950,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...shadows.elevated,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  heroEyebrow: {
    ...typography.label,
    color: colors.sky500,
  },
  heroTitle: {
    ...typography.h1,
    color: colors.white,
    marginTop: 4,
  },
  heroSubtitle: {
    ...typography.caption,
    color: '#CBD5E1',
    marginTop: 4,
  },
  signInPill: {
    backgroundColor: colors.sky600,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  signInPillText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  searchPlaceholder: {
    ...typography.body,
    color: colors.textSubtle,
    fontSize: 14,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  sectionLink: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  categoryTile: {
    width: '47.8%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.card,
  },
  categoryIconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.sky50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    ...typography.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  categoryCount: {
    ...typography.caption,
    fontSize: 12,
    color: colors.sky600,
    fontWeight: '700',
  },
  cardsStack: {
    gap: spacing.md,
  },
  quoteBanner: {
    backgroundColor: colors.sky50,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  quoteTitle: {
    ...typography.h3,
    color: colors.navy900,
  },
  quoteSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  quoteButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.navy900,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  quoteButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  disclaimer: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
