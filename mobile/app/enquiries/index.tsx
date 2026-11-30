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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ENQUIRY_STATUS_LABELS } from '../../constants/market';
import { useAuth } from '../../context/AuthContext';
import { enquiryService } from '../../services/enquiries/enquiryService';
import { colors, radius, shadows, spacing, typography } from '../../theme/tokens';
import { Enquiry, EnquiryStatus } from '../../types';
import { formatIndianDateTime } from '../../utils/formatters';
import { EmptyStateView, ErrorStateView, LoadingView } from '../../components/common/StateViews';

const STATUS_BADGE: Record<EnquiryStatus, { bg: string; text: string }> = {
  pending: { bg: colors.warningBg, text: colors.warningText },
  reviewed: { bg: colors.infoBg, text: colors.infoText },
  quoted: { bg: colors.navy100, text: colors.navy900 },
  resolved: { bg: colors.successBg, text: colors.successText },
  cancelled: { bg: colors.dangerBg, text: colors.dangerText },
};

export default function MyEnquiriesScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadPage = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (!user) {
        setLoading(false);
        return;
      }
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setErrorMessage('');

      try {
        const res = await enquiryService.listMine(targetPage, 15);
        setTotalPages(res.totalPages || 1);
        setPage(targetPage);
        setEnquiries((prev) =>
          targetPage === 1 ? res.enquiries || [] : [...prev, ...(res.enquiries || [])]
        );
      } catch (error) {
        if (mode !== 'more') {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load your enquiries.'
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [user]
  );

  useEffect(() => {
    void loadPage(1, 'initial');
  }, [loadPage]);

  if (!user) {
    return (
      <EmptyStateView
        icon="lock-closed-outline"
        title="Sign In Required"
        message="Sign in to view your previously submitted quotation enquiries and status updates."
        actionLabel="Sign In"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  if (loading) return <LoadingView message="Loading your enquiries..." />;
  if (errorMessage && enquiries.length === 0) {
    return (
      <ErrorStateView
        title="Could Not Load Enquiries"
        message={errorMessage}
        onRetry={() => void loadPage(1, 'initial')}
      />
    );
  }

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={enquiries}
      keyExtractor={(item) => String(item._id || item.id)}
      onEndReached={() => {
        if (!loading && !loadingMore && page < totalPages) {
          void loadPage(page + 1, 'more');
        }
      }}
      onEndReachedThreshold={0.3}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadPage(1, 'refresh')}
          tintColor={colors.sky600}
        />
      }
      ListEmptyComponent={
        <EmptyStateView
          icon="chatbox-ellipses-outline"
          title="No Enquiries Submitted Yet"
          message="Request a commercial quote from any product page or the Enquiry tab to track it here."
          actionLabel="Request a Quote"
          onAction={() => router.push('/(tabs)/enquiry')}
        />
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={{ paddingVertical: spacing.lg }}>
            <ActivityIndicator color={colors.sky600} />
          </View>
        ) : undefined
      }
      renderItem={({ item }) => {
        const id = String(item._id || item.id);
        const badge = STATUS_BADGE[item.status] || STATUS_BADGE.pending;
        return (
          <Pressable
            onPress={() => router.push(`/enquiries/${id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}
            accessibilityRole="button"
          >
            <View style={styles.cardTop}>
              <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusText, { color: badge.text }]}>
                  {ENQUIRY_STATUS_LABELS[item.status] || item.status}
                </Text>
              </View>
              <Text style={styles.dateText}>{formatIndianDateTime(item.createdAt)}</Text>
            </View>

            <Text style={styles.productTitle} numberOfLines={2}>
              {item.productName || 'General Commercial Enquiry'}
            </Text>

            <View style={styles.metaRow}>
              <Text style={styles.metaText}>Qty: {item.requiredQuantity} pack(s)</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </Pressable>
        );
      }}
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
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  statusText: {
    ...typography.label,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  dateText: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
  },
  productTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
