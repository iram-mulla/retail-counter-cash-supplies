import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { categoryService } from '../../services/categories/categoryService';
import { productService } from '../../services/products/productService';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { Category, Product, ProductQueryParams } from '../../types';
import { EmptyStateView, ErrorStateView, LoadingView } from '../../components/common/StateViews';
import { DEFAULT_FILTERS, FilterModal, FilterState } from '../../components/products/FilterModal';
import { ProductCard } from '../../components/products/ProductCard';

const PAGE_SIZE = 10;

export default function ProductListingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string; sortBy?: string; search?: string }>();

  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    category: typeof params.category === 'string' ? params.category : '',
    sortBy:
      typeof params.sortBy === 'string'
        ? (params.sortBy as NonNullable<ProductQueryParams['sortBy']>)
        : 'featured',
  }));
  const [searchQuery, setSearchQuery] = useState(
    typeof params.search === 'string' ? params.search : ''
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (typeof params.category === 'string') {
      setFilters((prev) =>
        prev.category === params.category ? prev : { ...prev, category: params.category as string }
      );
    }
  }, [params.category]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      categoryService.getAll(controller.signal),
      productService.getBrands(filters.category || undefined, controller.signal),
    ])
      .then(([catRes, brandRes]) => {
        setCategories(catRes.categories || []);
        setAvailableBrands(brandRes.brands || []);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [filters.category]);

  const fetchPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setErrorMessage('');

      try {
        const res = await productService.list({
          search: searchQuery || undefined,
          category: filters.category || undefined,
          brand: filters.brands.length ? filters.brands.join(',') : undefined,
          minPrice: filters.minPrice || undefined,
          maxPrice: filters.maxPrice || undefined,
          stockStatus: filters.stockStatus || undefined,
          specificationKey: filters.specificationKey || undefined,
          specificationValue: filters.specificationValue || undefined,
          sortBy: filters.sortBy,
          page: targetPage,
          limit: PAGE_SIZE,
        });

        setTotalPages(res.totalPages || 1);
        setTotalCount(res.total || 0);
        setPage(targetPage);
        setProducts((prev) =>
          targetPage === 1 ? res.products || [] : [...prev, ...(res.products || [])]
        );
      } catch (error) {
        if (mode !== 'more') {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load products.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [filters, searchQuery]
  );

  useEffect(() => {
    void fetchPage(1, 'initial');
  }, [fetchPage]);

  const handleLoadMore = () => {
    if (!loading && !loadingMore && page < totalPages) {
      void fetchPage(page + 1, 'more');
    }
  };

  const activeFilterCount =
    (filters.category ? 1 : 0) +
    filters.brands.length +
    (filters.minPrice || filters.maxPrice ? 1 : 0) +
    (filters.stockStatus ? 1 : 0) +
    (filters.specificationKey && filters.specificationValue ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <View style={styles.screen}>
      {/* Top Action Bar */}
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => router.push('/search')}
          style={styles.searchTrigger}
          accessibilityRole="search"
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <Text style={styles.searchTriggerText} numberOfLines={1}>
            {searchQuery || 'Search products, brands, SKU...'}
          </Text>
        </Pressable>

        {searchQuery ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear search query"
          >
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => setFilterOpen(true)}
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          accessibilityRole="button"
          accessibilityLabel="Open filters and sorting"
        >
          <Ionicons
            name="options-outline"
            size={18}
            color={activeFilterCount > 0 ? colors.white : colors.navy900}
          />
          <Text
            style={[
              styles.filterBtnText,
              activeFilterCount > 0 && styles.filterBtnTextActive,
            ]}
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </Pressable>
      </View>

      <View style={styles.summaryBar}>
        <Text style={styles.summaryText}>
          {totalCount} supply item{totalCount === 1 ? '' : 's'}
          {filters.category
            ? ` · ${categories.find((c) => c.slug === filters.category)?.name || filters.category}`
            : ''}
        </Text>
        {activeFilterCount > 0 ? (
          <Pressable
            onPress={() => {
              setFilters(DEFAULT_FILTERS);
              setSearchQuery('');
            }}
          >
            <Text style={styles.resetText}>Reset all</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <LoadingView message="Loading supplies..." />
      ) : errorMessage && products.length === 0 ? (
        <ErrorStateView
          title="Could Not Load Catalogue"
          message={errorMessage}
          onRetry={() => void fetchPage(1, 'initial')}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.35}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchPage(1, 'refresh')}
              tintColor={colors.sky600}
            />
          }
          ListEmptyComponent={
            <EmptyStateView
              icon="search-outline"
              title="No Matching Supplies"
              message="Try clearing one or more filters or searching with a different keyword."
              actionLabel="Reset Filters"
              onAction={() => {
                setFilters(DEFAULT_FILTERS);
                setSearchQuery('');
              }}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={{ paddingVertical: spacing.lg }}>
                <ActivityIndicator color={colors.sky600} />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => router.push(`/products/${item.slug}`)}
            />
          )}
        />
      )}

      <FilterModal
        visible={filterOpen}
        initialFilters={filters}
        categories={categories}
        availableBrands={availableBrands}
        onClose={() => setFilterOpen(false)}
        onApply={(next) => setFilters(next)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchTrigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
  },
  searchTriggerText: {
    flex: 1,
    ...typography.caption,
    color: colors.textMuted,
  },
  iconBtn: {
    padding: 6,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.navy50,
    borderWidth: 1,
    borderColor: colors.navy100,
  },
  filterBtnActive: {
    backgroundColor: colors.navy900,
    borderColor: colors.navy900,
  },
  filterBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.navy900,
  },
  filterBtnTextActive: {
    color: colors.white,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  summaryText: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
  },
  resetText: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  listContent: {
    padding: spacing.lg,
    paddingTop: spacing.xs,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
});
