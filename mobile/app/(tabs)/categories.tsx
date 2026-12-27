import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { categoryService } from '../../services/categories/categoryService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Category } from '../../types';
import { EmptyStateView, ErrorStateView, LoadingView } from '../../components/common/StateViews';

const CATEGORY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'counterfeit-detector-pens': 'shield-checkmark',
  'money-counting-bands': 'layers',
  'duplicate-slip-books': 'document-text',
  'tamper-evident-deposit-bags': 'lock-closed',
};

export default function CategoriesScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadCategories = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage('');
    try {
      const res = await categoryService.getAll();
      setCategories(res.categories || []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to load product categories.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories(false);
  }, [loadCategories]);

  if (loading) return <LoadingView message="Loading supply categories..." />;
  if (errorMessage && categories.length === 0) {
    return (
      <ErrorStateView
        title="Categories Unavailable"
        message={errorMessage}
        onRetry={() => void loadCategories(false)}
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={categories}
      keyExtractor={(item) => item._id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadCategories(true)}
          tintColor={colors.sky600}
        />
      }
      ListHeaderComponent={
        <View style={styles.headerCard}>
          <Text style={styles.headerTitle}>Cash-Handling Divisions</Text>
          <Text style={styles.headerSubtitle}>
            Select a category to browse products, technical specifications, and wholesale pack sizes.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <EmptyStateView
          icon="grid-outline"
          title="No Categories Found"
          message="Active product categories will appear here once configured."
        />
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            router.push({ pathname: '/products', params: { category: item.slug } })
          }
          accessibilityRole="button"
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}
        >
          <View style={styles.cardTop}>
            {item.imageUrl ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.thumb}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <View style={styles.iconFallback}>
                <Ionicons
                  name={CATEGORY_ICONS[item.slug] || 'cube'}
                  size={28}
                  color={colors.sky600}
                />
              </View>
            )}
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.name}>{item.name}</Text>
              <View style={styles.countPill}>
                <Text style={styles.countText}>
                  {item.productCount ?? 0} Active Supply Item(s)
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          <Text style={styles.description}>{item.description}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  headerCard: {
    marginBottom: spacing.xs,
    gap: 4,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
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
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  iconFallback: {
    width: 60,
    height: 60,
    borderRadius: radius.md,
    backgroundColor: colors.sky50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  countPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.navy50,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  countText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.sky600,
    fontWeight: '700',
  },
  description: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
});
