import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { STORAGE_KEYS } from '../../constants/market';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { productService } from '../../services/products/productService';
import { colors, radius, spacing, typography } from '../../theme/tokens';
import { Product } from '../../types';
import { EmptyStateView, ErrorStateView } from '../../components/common/StateViews';
import { ProductCard } from '../../components/products/ProductCard';

const MAX_RECENT = 8;

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 350);

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEYS.RECENT_SEARCHES)
      .then((raw) => {
        if (!raw) return;
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.filter((item): item is string => typeof item === 'string'));
        }
      })
      .catch(() => undefined);
  }, []);

  const saveRecentSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recentSearches.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
      0,
      MAX_RECENT
    );
    setRecentSearches(next);
    await SecureStore.setItemAsync(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(next)).catch(
      () => undefined
    );
  };

  useEffect(() => {
    if (!debouncedQuery) {
      setResults([]);
      setErrorMessage('');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMessage('');

    productService
      .list({ search: debouncedQuery, limit: 25 }, controller.signal)
      .then((res) => {
        setResults(res.products || []);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setErrorMessage(error instanceof Error ? error.message : 'Search failed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, retryTick]);

  const openProduct = (product: Product) => {
    void saveRecentSearch(debouncedQuery);
    router.push(`/products/${product.slug}`);
  };

  const clearHistory = async () => {
    setRecentSearches([]);
    await SecureStore.deleteItemAsync(STORAGE_KEYS.RECENT_SEARCHES).catch(() => undefined);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.searchBarWrap}>
        <View style={styles.searchInputRow}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by product name, brand, or SKU..."
            placeholderTextColor={colors.textSubtle}
            style={styles.input}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => void saveRecentSearch(query)}
          />
          {query ? (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!debouncedQuery ? (
        <View style={styles.recentContainer}>
          <View style={styles.recentHeader}>
            <Text style={styles.recentTitle}>Recent Searches</Text>
            {recentSearches.length > 0 ? (
              <Pressable onPress={() => void clearHistory()}>
                <Text style={styles.clearText}>Clear history</Text>
              </Pressable>
            ) : null}
          </View>
          {recentSearches.length === 0 ? (
            <Text style={styles.hintText}>
              Try searching for &ldquo;detector pen&rdquo;, &ldquo;elastic bands&rdquo;, &ldquo;slip book&rdquo;, or &ldquo;deposit bag&rdquo;.
            </Text>
          ) : (
            <View style={styles.chipsWrap}>
              {recentSearches.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => setQuery(term)}
                  style={styles.recentChip}
                >
                  <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                  <Text style={styles.recentChipText}>{term}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.sky600} />
          <Text style={styles.hintText}>Searching catalogue...</Text>
        </View>
      ) : errorMessage ? (
        <ErrorStateView
          title="Search Failed"
          message={errorMessage}
          onRetry={() => setRetryTick((tick) => tick + 1)}
        />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.resultsContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Text style={styles.resultCount}>
              {results.length} result{results.length === 1 ? '' : 's'} for &ldquo;{debouncedQuery}&rdquo;
            </Text>
          }
          ListEmptyComponent={
            <EmptyStateView
              icon="search-outline"
              title="No Products Found"
              message={`No supplies matched "${debouncedQuery}". Try a broader term or browse categories.`}
              actionLabel="Browse All Supplies"
              onAction={() => router.push('/products')}
            />
          }
          renderItem={({ item }) => (
            <ProductCard product={item} onPress={() => openProduct(item)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchBarWrap: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  recentContainer: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  clearText: {
    ...typography.caption,
    color: colors.sky600,
    fontWeight: '700',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  recentChipText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  hintText: {
    ...typography.body,
    color: colors.textMuted,
  },
  resultsContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
    flexGrow: 1,
  },
  resultCount: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
